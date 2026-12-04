import {documentPDF} from './document-pdf.js';
import {wrapDocumentText} from './document-pages.js';
import {bandsInView} from './drawing-bands.js';
import {faceLoops,holeInView,groovePoints,clipOperations} from './drawing-data.js';
import {grooveProjection,holeProjection} from './drawing-xray.js';
import {mm} from './drawing-svg.js';
import {appendCenteredLabelQr,appendLabelQr} from './label-qr-vector.js';
import {partLabelFormats} from './part-label-format.js';
import {encodeQr} from './vendor/label-qr.js';
import {encodeLabelQrToken} from './label-qr-token.js';

const pointsPerMm=72/25.4;
const toPoints=millimeters=>millimeters*pointsPerMm;
const ink='#000000';
const solid={color:ink,width:.45};
const hidden={color:ink,width:.35,dash:[1.1,.8]};
const edge={color:ink,width:.5};
const edgeOffset=2.6,edgePadding=3.6;
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const finitePoint=(point,length=2)=>Array.isArray(point)&&point.length>=length&&point.slice(0,length).every(Number.isFinite);
const usableSize=dimensions=>Array.isArray(dimensions)&&dimensions.length===3&&dimensions.every(value=>Number.isFinite(value)&&value>0);
const array=value=>Array.isArray(value)?value:[];
const pause=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));

function nameLines(name,width,size){
  const lines=wrapDocumentText(name,width,size).map(line=>line.trimEnd());
  if(lines.length<=2)return lines;
  let second=lines[1];
  while(wrapDocumentText(second+'…',width,size).length>1)second=second.slice(0,-1);
  return [lines[0],second+'…'];
}

function containsMaterial([x,y],loops){
  let inside=false;
  for(const loop of loops)for(let index=0;index<loop.length;index++){
    const [ax,ay]=loop[index],[bx,by]=loop[(index+1)%loop.length];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

function edgeBars(points,loops){
  const segments=[];
  for(let index=1;index<points.length;index++){
    const a=points[index-1],b=points[index],dx=b[0]-a[0],dy=b[1]-a[1];
    const length=Math.hypot(dx,dy);
    if(length<1e-6)continue;
    const normal=[-dy/length,dx/length],middle=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    let outside;
    // Sample on both sides of the physical contour, including the walls of
    // cutouts. Use paper units so near probes survive label-scale drawings.
    for(const probe of [.025,.1,.35]){
      const positive=containsMaterial([middle[0]+normal[0]*probe,middle[1]+normal[1]*probe],loops);
      const negative=containsMaterial([middle[0]-normal[0]*probe,middle[1]-normal[1]*probe],loops);
      if(positive!==negative){outside=positive?normal.map(value=>-value):normal;break;}
    }
    if(!outside){segments.push(null);continue;}
    segments.push({a,b,normal:outside});
  }
  const close=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6;
  const offset=(point,normal)=>[point[0]+normal[0]*edgeOffset,point[1]+normal[1]*edgeOffset];
  const join=(point,a,b)=>{
    const [nx,ny]=[a[0]+b[0],a[1]+b[1]];
    const denominator=1+a[0]*b[0]+a[1]*b[1];
    return denominator>.55?offset(point,[nx/denominator,ny/denominator]):null;
  };
  const bars=[];
  let current,previous;
  for(const segment of segments){
    const corner=segment&&previous&&close(previous.b,segment.a)?join(segment.a,previous.normal,segment.normal):null;
    if(corner){current[current.length-1]=corner;current.push(offset(segment.b,segment.normal));}
    else if(segment){current=[offset(segment.a,segment.normal),offset(segment.b,segment.normal)];bars.push(current);}
    previous=segment;
  }
  if(bars.length===1&&segments.length>1&&segments[0]&&segments.at(-1)&&close(segments[0].a,segments.at(-1).b)){
    const corner=join(segments[0].a,segments[0].normal,segments.at(-1).normal);
    if(corner){bars[0][0]=corner;bars[0][bars[0].length-1]=corner;}
  }
  return bars;
}

function panelProjection(items,drawing,box){
  if(!usableSize(drawing?.dimensions)||drawing.error)return false;
  const [width,height]=drawing.dimensions;
  const source={...drawing,loops:array(drawing.loops).filter(loop=>Array.isArray(loop)&&loop.length>2&&loop.every(point=>finitePoint(point))),
    clipPlanes:array(drawing.clipPlanes),contour:array(drawing.contour),butts:array(drawing.butts)};
  const contour=faceLoops(source,'A'),bands=bandsInView(source,'A');
  if(!contour.length)return false;
  if(bands.length)box={x:box.x+edgePadding,y:box.y+edgePadding,width:box.width-2*edgePadding,height:box.height-2*edgePadding};
  if(box.width<1||box.height<1)return false;
  const straightScale=Math.min(box.width/width,box.height/height);
  const rotatedScale=Math.min(box.width/height,box.height/width);
  const rotated=rotatedScale>straightScale;
  const scale=rotated?rotatedScale:straightScale;
  const plotWidth=rotated?height:width,plotHeight=rotated?width:height;
  const x=box.x+(box.width-plotWidth*scale)/2;
  const y=box.y+(box.height+plotHeight*scale)/2;
  const paper=([px,py])=>rotated?[x+py*scale,y-(width-px)*scale]:[x+px*scale,y-py*scale];
  const path=(points,style,closed=false)=>{
    if(points.length>1&&points.every(point=>finitePoint(point)))items.push({kind:'path',points:points.map(paper),closed,...style});
  };
  for(const loop of contour)path(loop,solid,true);
  for(const clip of clipOperations(source,'A'))path(clip.points,hidden);
  for(const groove of array(drawing.grooves)){
    if(!Array.isArray(groove.points)||!groove.points.length||!groove.points.every(point=>finitePoint(point)))continue;
    path(grooveProjection(groove,'A',source.dimensions),groovePoints({...groove,sides:array(groove.sides)},'A',source.dimensions).length?solid:hidden,true);
  }
  for(const hole of array(drawing.holes)){
    if(!finitePoint(hole.entry,3)||!finitePoint(hole.direction,3)||!Number.isFinite(hole.diameter)||hole.diameter<=0||!Number.isFinite(hole.depth)||hole.depth<=0)continue;
    const projection=holeProjection(hole,'A',source.dimensions);
    const style=holeInView(hole,'A')?solid:hidden;
    if(!projection.circle){path(projection.outline,style,true);continue;}
    const [cx,cy]=projection.point,radius=Math.max(hole.diameter/2,.55/scale);
    const points=Array.from({length:20},(_,index)=>{
      const angle=index*Math.PI/10;
      return [cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)];
    });
    path(points,style,true);
  }
  const paperContour=contour.map(loop=>loop.map(paper));
  for(const band of bands)for(const points of band.paths){
    for(const bar of edgeBars(points.map(paper),paperContour))items.push({kind:'path',points:bar,closed:false,...edge});
  }
  return true;
}

function labelPage(part,width,height,qr){
  const margin=toPoints(2.5),innerWidth=width-margin*2,items=[];
  const text=(value,x,y,size,bold=false)=>items.push({kind:'text',text:value,x,y,size,bold,color:ink});
  const node=part.node,drawing=part.drawing??node?.userData?.drawing;
  const number=clean(part.number),name=clean(part.name??node?.name)||'Деталь';
  const compact=width<toPoints(55)||height<toPoints(42);
  const numberSize=compact?10:12,nameSize=compact?7.5:9;
  const contentBottom=height-margin-8;
  const headerWidth=compact?innerWidth*.52:innerWidth;
  const positionLines=nameLines('Поз. '+number,headerWidth,numberSize);
  let y=margin+numberSize-1;
  for(const line of positionLines){text(line,margin,y,numberSize,true);y+=numberSize+1;}
  for(const line of nameLines(name,headerWidth,nameSize)){text(line,margin,y,nameSize,true);y+=nameSize+1;}
  if(usableSize(drawing?.dimensions)){
    for(const line of wrapDocumentText(drawing.dimensions.map(mm).join(' × ')+' мм',headerWidth,6.5)){
      text(line.trimEnd(),margin,y,6.5);y+=7.5;
    }
  }
  const contentTop=y-3,bodyHeight=contentBottom-contentTop;
  const qrTop=compact?margin:Math.min(contentTop,contentBottom-toPoints(13));
  const qrSpace=contentBottom-qrTop;
  const qrWidth=Math.min(toPoints(27),innerWidth*(compact?.45:.49),qrSpace);
  if(qrWidth<toPoints(11))throw new Error('Для этой позиции требуется этикетка большего размера.');
  const qrX=width-margin-qrWidth,qrY=qrTop+(qrSpace-qrWidth)/2;
  const sketchWidth=qrX-margin-3;
  const shown=bodyHeight>=7&&panelProjection(items,drawing,{x:margin+1,y:contentTop+1,width:sketchWidth-2,height:bodyHeight-2});
  const legend=shown?'Пунктир — скрытое · полосы — кромка':bodyHeight<7?'Для схемы нужна этикетка больше':'Схема недоступна';
  text(legend,margin,height-margin,Math.min(6,innerWidth/26));
  appendLabelQr(items,qr,qrX,qrY,qrWidth);
  return {width,height,items};
}

export async function createPartLabelPdf(parts,{layout='full',sourceSha256,signal,onProgress=()=>{},...size}={}){
  if(!Object.hasOwn(partLabelFormats,layout))throw new Error('Выберите вид наклейки.');
  const format=partLabelFormats[layout];
  const {widthMm=format.width,heightMm=format.height}=size;
  if(!Number.isFinite(widthMm)||widthMm<format.minWidth||widthMm>150||!Number.isFinite(heightMm)||heightMm<format.minHeight||heightMm>150)throw new Error(`Ширина этикетки: ${format.minWidth}–150 мм. Высота: ${format.minHeight}–150 мм.`);
  if(!Array.isArray(parts)||!parts.length)throw new Error('Нет деталей для этикеток.');
  const width=toPoints(widthMm),height=toPoints(heightMm),pages=[];
  const check=()=>{if(signal?.aborted)throw new DOMException('Отменено','AbortError');};
  let deadline=performance.now()+12;
  for(const part of parts){
    check();
    if(performance.now()>=deadline){await pause();check();deadline=performance.now()+12;}
    const qr=await encodeQr(encodeLabelQrToken(sourceSha256,part.node));
    if(layout==='qr'){
      const items=[];
      appendCenteredLabelQr(items,qr,width,height);
      pages.push({width,height,items});
    }else pages.push(labelPage(part,width,height,qr));
  }
  check();
  return documentPDF(pages,'Этикетки деталей',{onProgress,cancelled:()=>!!signal?.aborted});
}
