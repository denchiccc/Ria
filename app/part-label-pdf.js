import {documentPDF} from './document-pdf.js';
import {wrapDocumentText} from './document-pages.js';
import {appendPartLabelProjection} from './part-label-projection.js';
import {mm} from './drawing-svg.js';
import {appendCenteredLabelQr,appendLabelQr} from './label-qr-vector.js';
import {partLabelFormats} from './part-label-format.js';
import {encodeQr} from './vendor/label-qr.js';
import {encodeLabelQrToken} from './label-qr-token.js';
import {encodeProductionQr} from './production-qr.js';

const pointsPerMm=72/25.4;
const toPoints=millimeters=>millimeters*pointsPerMm;
const ink='#000000';
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const usableSize=dimensions=>Array.isArray(dimensions)&&dimensions.length===3&&dimensions.every(value=>Number.isFinite(value)&&value>0);
const pause=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));

function nameLines(name,width,size){
  const lines=wrapDocumentText(name,width,size).map(line=>line.trimEnd());
  if(lines.length<=2)return lines;
  let second=lines[1];
  while(wrapDocumentText(second+'…',width,size).length>1)second=second.slice(0,-1);
  return [lines[0],second+'…'];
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
  const shown=bodyHeight>=7&&appendPartLabelProjection(items,drawing,{x:margin+1,y:contentTop+1,width:sketchWidth-2,height:bodyHeight-2});
  const legend=shown?'Пунктир — скрытое · полосы — кромка':bodyHeight<7?'Для схемы нужна этикетка больше':'Схема недоступна';
  text(legend,margin,height-margin,Math.min(6,innerWidth/26));
  appendLabelQr(items,qr,qrX,qrY,qrWidth);
  return {width,height,items};
}

export async function createPartLabelPdf(parts,{layout='full',sourceSha256,productionQr,signal,onProgress=()=>{},...size}={}){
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
    const qr=await encodeQr(encodeProductionQr(part.node,productionQr)??encodeLabelQrToken(sourceSha256,part.node));
    if(layout==='qr'){
      const items=[];
      appendCenteredLabelQr(items,qr,width,height);
      pages.push({width,height,items});
    }else pages.push(labelPage(part,width,height,qr));
  }
  check();
  return documentPDF(pages,'Этикетки деталей',{onProgress,cancelled:()=>!!signal?.aborted});
}
