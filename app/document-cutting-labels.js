import {wrapDocumentText} from './document-pages.js';
import {mm} from './drawing-svg.js';
import {encodeLabelQrToken} from './label-qr-token.js';
import {appendCenteredLabelQr,appendLabelQr,checkLabelQrSize} from './label-qr-vector.js';
import {cuttingPartNumber} from './document-cutting-data.js';

const pointsPerMm=72/25.4;
const toPoints=length=>length*pointsPerMm;
export const DEFAULT_CUTTING_LABEL_FORMAT=Object.freeze({width:70,height:50,gap:3,media:'gapped',content:'info'});
export const CUTTING_LABEL_LIMITS=Object.freeze({width:[40,150],height:[30,150],gap:[0,20]});
const ink='#000000';
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const size=(width,height,thickness)=>[width,height,thickness].map(mm).join(' × ')+' мм';

function labelLines(value,width,font,maxLines){
  const lines=wrapDocumentText(clean(value),width,font);
  if(lines.length>maxLines){
    let last=lines[maxLines-1];
    while(wrapDocumentText(last+'…',width,font).length>1)last=last.slice(0,-1).trimEnd();
    lines[maxLines-1]=last+'…';
  }
  return lines.slice(0,maxLines);
}

function thermalPage(title,section,label,format,qr){
  const width=toPoints(format.width),labelHeight=toPoints(format.height);
  const height=labelHeight+(format.media==='continuous'?toPoints(format.gap):0);
  const margin=toPoints(2.3),inner=width-margin*2,items=[];
  const page={title,section,width,height,items,labelFormat:format};
  if(qr&&format.content==='qr'){
    appendCenteredLabelQr(items,qr,width,labelHeight);
    return page;
  }
  const compact=format.height<40||format.width<55;
  const headerSize=compact?7:8,numberSize=compact?10:12,bodySize=compact?7.5:9;
  const idealQrWidth=qr&&compact?Math.max(toPoints(14),(qr.size+8)*3*72/203):toPoints(25);
  const qrWidth=qr?Math.min(idealQrWidth,inner*.47,(labelHeight-2*margin)*.7):0;
  if(qr)checkLabelQrSize(qr,qrWidth);
  const textWidth=y=>qr&&y<margin+qrWidth+1?inner-qrWidth-toPoints(1.3):inner;
  const lineGap=qr&&compact?1:1.6;
  let y=margin;
  const text=(value,font,maxLines,bold=false)=>{
    for(const line of labelLines(value,textWidth(y),font,maxLines)){
      y+=font;
      items.push({kind:'text',text:line,x:margin,y,size:font,bold,color:ink});
      y+=lineGap;
    }
  };
  text(label.header,headerSize,qr&&compact?2:1,true);
  y+=compact?2:5;
  text(label.title,numberSize,2,true);
  if(label.name)text(label.name,bodySize,compact?1:2);
  y+=compact?2:4;
  if(qr&&wrapDocumentText(label.size,textWidth(y),numberSize).length>1)y=Math.max(y,margin+qrWidth+1);
  let sizeFont=numberSize;
  while(sizeFont>8&&wrapDocumentText(label.size,textWidth(y),sizeFont).length>1)sizeFont-=.5;
  text(label.size,sizeFont,2,true);
  const footer=label.detail?headerSize+3:0;
  const materialLines=Math.floor((labelHeight-margin-footer-y)/(bodySize+lineGap));
  if(materialLines>0)text(label.material,bodySize,Math.min(3,materialLines));
  if(label.detail&&y+headerSize<=labelHeight-margin){
    y=labelHeight-margin-headerSize;
    text(label.detail,headerSize,1);
  }
  if(qr)appendLabelQr(items,qr,width-margin-qrWidth,margin,qrWidth);
  return page;
}

function labelFormat(settings){
  const format={...DEFAULT_CUTTING_LABEL_FORMAT,...settings};
  if(Object.entries(CUTTING_LABEL_LIMITS).some(([key,[min,max]])=>
    !Number.isFinite(format[key])||format[key]<min||format[key]>max)){
    throw Error('Размеры этикеток: ширина 40–150 мм, высота 30–150 мм, зазор 0–20 мм.');
  }
  return {...format,media:format.media==='continuous'?'continuous':'gapped',content:['info-qr','qr'].includes(format.content)?format.content:'info'};
}

export async function cuttingLabelFiles(plan,stamp={},{cancelled,labelSettings,sourceSha256}={}){
  const format=labelFormat(labelSettings);
  const parts=[],remnants=[],symbols=new Map();
  const encodeQr=format.content!=='info'?(await import('./vendor/label-qr.js')).encodeQr:null;
  const check=()=>{if(cancelled?.())throw new DOMException('Отменено','AbortError');};
  let deadline=performance.now()+16;
  const order=clean(stamp.order);
  for(const group of plan.groups){
    for(const sheet of group.sheets){
      if(!sheet.placements.length)continue;
      const header=['Карта '+sheet.number,order&&'Заказ '+order].filter(Boolean).join(' · ');
      for(const placement of sheet.placements){
        const {part,width,height,rotation,copyNumber}=placement;
        const module=clean(part.module?.number||part.moduleNumber);
        const detail=[module&&'Модуль '+module,plan.quantity>1&&'Изделие '+(copyNumber??1),'Поворот '+rotation+'°'].filter(Boolean).join(' · ');
        check();
        let qr;
        if(encodeQr){
          if(performance.now()>=deadline){
            await (globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0)));
            check();deadline=performance.now()+16;
          }
          const token=encodeLabelQrToken(sourceSha256,part.node);
          if(!symbols.has(token))symbols.set(token,await encodeQr(token));
          qr=symbols.get(token);
        }
        const label={header,title:'Поз. '+cuttingPartNumber(part),name:part.name,size:size(width,height,group.thickness),material:group.material,detail};
        parts.push(thermalPage('Этикетки деталей','cutting-part-labels',label,format,qr));
      }
      for(const rect of sheet.leftovers){
        if(rect.scrap)continue;
        const label={header,title:'Остаток '+sheet.number+' / '+rect.id,name:'',
          size:size(rect.width,rect.height,group.thickness),material:group.material,
          detail:sheet.stock.grainAxis?'Текстура по '+sheet.stock.grainAxis.toUpperCase():''};
        remnants.push(thermalPage('Этикетки остатков','cutting-remnant-labels',label,format));
      }
    }
  }
  check();
  return [
    {id:'production-cutting-part-labels',title:'Этикетки деталей',pages:parts},
    {id:'production-cutting-remnant-labels',title:'Этикетки остатков',pages:remnants}
  ].filter(file=>file.pages.length);
}
