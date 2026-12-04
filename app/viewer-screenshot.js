const SVG_NS='http://www.w3.org/2000/svg';
const SVG_STYLES=[
  'color','fill','fill-opacity','fill-rule','stroke','stroke-width','stroke-opacity',
  'stroke-linecap','stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset',
  'opacity','visibility','display','font-family','font-size','font-weight','font-style',
  'letter-spacing','text-anchor','dominant-baseline','paint-order','vector-effect',
  'marker-start','marker-mid','marker-end',
];

function visible(element){
  const style=getComputedStyle(element);
  return !element.hidden&&style.display!=='none'&&style.visibility!=='hidden';
}

function styledSVG(source,width,height){
  const clone=source.cloneNode(true);
  const originals=[source,...source.querySelectorAll('*')];
  const copies=[clone,...clone.querySelectorAll('*')];
  for(let i=0;i<originals.length;i++){
    const style=getComputedStyle(originals[i]);
    for(const property of SVG_STYLES)copies[i].style.setProperty(property,style.getPropertyValue(property));
    if(originals[i].hasAttribute('hidden'))copies[i].style.display='none';
  }
  clone.querySelectorAll('.ruler-preview,.ruler-pending').forEach(node=>node.remove());
  clone.setAttribute('xmlns',SVG_NS);
  clone.setAttribute('width',width);
  clone.setAttribute('height',height);
  clone.style.width=width+'px';
  clone.style.height=height+'px';
  return new XMLSerializer().serializeToString(clone);
}

function svgImage(svg,errorMessage='Не удалось добавить размеры на снимок. Попробуйте ещё раз.'){
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
    const image=new Image();
    image.onload=()=>{URL.revokeObjectURL(url);resolve(image);};
    image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error(errorMessage));};
    image.src=url;
  });
}

function canvasPng(canvas){
  return new Promise((resolve,reject)=>{
    try{canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Браузер не смог сохранить снимок.')),'image/png');}
    catch{reject(new Error('Не удалось сохранить снимок. Обновите модель и повторите попытку.'));}
  });
}

export async function partDrawingPng(svgMarkup){
  const svg=new DOMParser().parseFromString(svgMarkup,'image/svg+xml').documentElement;
  const box=svg.viewBox?.baseVal;
  if(svg.namespaceURI!==SVG_NS||!box||!(box.width>0&&box.height>0)){
    throw new Error('Не удалось определить размеры чертежа.');
  }
  const scale=3000/Math.max(box.width,box.height);
  const width=Math.max(1,Math.round(box.width*scale)),height=Math.max(1,Math.round(box.height*scale));
  svg.setAttribute('width',width);
  svg.setAttribute('height',height);
  // The interactive view holds strokes at one screen pixel during zoom. In the
  // full-sheet image they need to grow with the text to survive downsampling.
  const style=svg.querySelector('style');
  if(style)style.textContent+='\n.part-drawing *{vector-effect:none}';
  const image=await svgImage(new XMLSerializer().serializeToString(svg),'Не удалось подготовить чертёж для сохранения.');
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  try{
    const context=canvas.getContext('2d',{alpha:false});
    if(!context)throw new Error('Браузер не смог подготовить изображение чертежа.');
    context.fillStyle='#fff';
    context.fillRect(0,0,width,height);
    context.drawImage(image,0,0,width,height);
    return await canvasPng(canvas);
  }finally{
    canvas.width=0;
    canvas.height=0;
  }
}

// The source WebGL drawing buffer can be cleared after the current browser
// frame. Copy it synchronously, before loading any SVG overlay images.
export async function captureViewerImage(host,{background='#f4f5ef'}={}){
  const source=host.querySelector('canvas'),width=host.clientWidth,height=host.clientHeight;
  if(!source||!width||!height||!source.width||!source.height)throw new Error('Сначала откройте модель для снимка.');
  const output=document.createElement('canvas');
  output.width=source.width;output.height=source.height;
  const context=output.getContext('2d');
  if(!context)throw new Error('Браузер не смог подготовить снимок.');
  context.fillStyle=background;context.fillRect(0,0,output.width,output.height);
  try{context.drawImage(source,0,0,output.width,output.height);}
  catch{throw new Error('Не удалось получить изображение модели. Обновите модель и повторите попытку.');}
  context.scale(output.width/width,output.height/height);

  const overlays=[...host.querySelectorAll('.model-dimensions,.model-ruler')]
    .filter(visible)
    .map((element,index)=>({element,index,zIndex:Number(getComputedStyle(element).zIndex)||0}))
    .sort((a,b)=>a.zIndex-b.zIndex||a.index-b.index);
  // Snapshot the overlay geometry and styles before asynchronous image decoding.
  const layers=overlays.map(({element})=>styledSVG(element,width,height));
  for(const layer of layers)context.drawImage(await svgImage(layer),0,0,width,height);
  return canvasPng(output);
}
