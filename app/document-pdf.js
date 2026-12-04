import {documentLabel} from './document-locale.js';
import {PAGE_WIDTH,PAGE_HEIGHT} from './document-pages.js';
let resources;
async function dependencies(){
  if(!resources)resources=Promise.all([
    import('./vendor/jspdf.js'),
    import('./vendor/document-fonts.js')
  ]).then(([pdf,fonts])=>[pdf,fonts.regular,fonts.bold]).catch(e=>{resources=null;throw e;});return resources;
}
export function preloadDocumentPDF(){return dependencies();}
const yieldPDF=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
let cuttingFont;
const loadCuttingFont=()=>cuttingFont??=(import('./vendor/document-cutting-font.js').then(module=>module.regular).catch(error=>{cuttingFont=null;throw error;}));

function rotateCuttingItem(item,width){
  const rotate=([x,y])=>[y,width-x];
  if(item.kind==='text')return {...item,x:item.y,y:width-item.x,angle:(item.angle??0)+90};
  if(item.kind==='line')return {...item,x1:item.y1,y1:width-item.x1,x2:item.y2,y2:width-item.x2};
  if(item.kind==='rect')return {...item,x:item.y,y:width-item.x-item.w,w:item.h,h:item.w};
  if(item.kind==='path')return {...item,points:item.points.map(rotate)};
  throw Error('На повёрнутой карте раскроя обнаружен неподдерживаемый элемент.');
}

export async function documentPDF(pages,title,{onProgress=()=>{},cancelled=()=>false,dependencies:provide=dependencies,now=()=>performance.now(),yieldControl=yieldPDF}={}){
  const [{jsPDF},regular,bold]=await provide();
  const check=()=>{if(cancelled())throw new DOMException('Отменено','AbortError');};
  check();
  const dimensions=page=>page?.pdfRotation===90?[page.height,page.width]:[page?.width||PAGE_WIDTH,page?.height||PAGE_HEIGHT];
  const orientation=([width,height])=>width>=height?'landscape':'portrait';
  const first=dimensions(pages[0]);
  const pdf=new jsPDF({orientation:orientation(first),unit:'pt',format:first,compress:true,putOnlyUsedFonts:true});
  pdf.addFileToVFS('Regular.ttf',regular);pdf.addFont('Regular.ttf','Document','normal');pdf.addFileToVFS('Bold.ttf',bold);pdf.addFont('Bold.ttf','Document','bold');
  if(pages.some(page=>page.productionCuttingTemplate==='sketchcut-reference')){
    const font=await loadCuttingFont();
    check();pdf.addFileToVFS('OpenSans-Regular.ttf',font);pdf.addFont('OpenSans-Regular.ttf','OpenSans','normal');
  }
  pdf.setProperties({title,author:documentLabel('МЕБЕЛЬ VIEW'),subject:documentLabel('Чертежи, состав модулей и спецификация фурнитуры')});
  const images=new Map(),forms=new Map();let deadline=now()+12,operations=0;
  const pause=async()=>{await yieldControl();check();deadline=now()+12;};
  const draw=item=>{
      if(item.kind==='form'){
        pdf.advancedAPI(p=>{
          let name=forms.get(item.form);
          if(!name){name='locator-form-'+forms.size;forms.set(item.form,name);p.beginFormObject(0,0,item.form.width,item.form.height,new p.Matrix(1,0,0,1,0,0));for(const child of item.form.items)draw(child);p.endFormObject(name);}
          p.doFormObject(name,new p.Matrix(1,0,0,1,item.x,item.y));
        });return;
      }
      if(item.kind==='text'){pdf.setFont(item.font==='cutting'?'OpenSans':'Document',item.font==='cutting'||!item.bold?'normal':'bold');pdf.setFontSize(item.size);pdf.setTextColor(item.color);if(Number.isFinite(item.angle)&&item.angle!==0)pdf.text(item.text,item.x,item.y,{angle:item.angle});else pdf.text(item.text,item.x,item.y);}
      else if(item.kind==='line'){pdf.setDrawColor(item.color);pdf.setLineWidth(item.width);pdf.setLineDashPattern(item.dash?[3,3]:[],0);pdf.line(item.x1,item.y1,item.x2,item.y2);pdf.setLineDashPattern([],0);}
      else if(item.kind==='rect'){
        if(item.stroke!=='none'){pdf.setDrawColor(item.stroke);pdf.setLineWidth(.5);}
        if(item.fill!=='none')pdf.setFillColor(item.fill);
        pdf.rect(item.x,item.y,item.w,item.h,item.fill==='none'?'S':item.stroke==='none'?'F':'FD');
      }else if(item.kind==='path'){
        const [[x,y],...points]=item.points;
        const segments=points.map(([px,py],index)=>[px-item.points[index][0],py-item.points[index][1]]);
        const fill=item.fill&&item.fill!=='none',stroke=item.color!=='none';
        const translucent=fill&&Number.isFinite(item.fillOpacity);
        if(translucent){
          pdf.saveGraphicsState();
          pdf.setGState(new pdf.GState({opacity:item.fillOpacity}));
        }
        if(stroke){pdf.setDrawColor(item.color);pdf.setLineWidth(item.width);pdf.setLineDashPattern(item.dash||[],0);}
        if(fill)pdf.setFillColor(item.fill);
        pdf.lines(segments,x,y,[1,1],fill?(stroke?'FD':'F'):'S',item.closed);
        if(stroke)pdf.setLineDashPattern([],0);
        if(translucent)pdf.restoreGraphicsState();
      }
      else if(item.kind==='image'){if(!images.has(item.image))images.set(item.image,'image-'+images.size);pdf.addImage(item.image,'PNG',item.x,item.y,item.w,item.h,images.get(item.image),'FAST');}
  };
  // A task per page incurs timer clamping on long books. Yield by elapsed work
  // instead, including within a dense page, without changing any PDF commands.
  for(let index=0;index<pages.length;index++){
    check();onProgress(`Собираем PDF: лист ${index+1} из ${pages.length}`);
    if(index===0||now()>=deadline)await pause();
    if(index){const size=dimensions(pages[index]);pdf.addPage(size,orientation(size));}
    const page=pages[index];
    for(const item of page.items){
      draw(page.pdfRotation===90?rotateCuttingItem(item,page.width):item);
      if(++operations%64===0&&now()>=deadline)await pause();
    }
  }
  check();
  return pdf.output('blob');
}
