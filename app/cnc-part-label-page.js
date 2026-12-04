import {documentLabel} from './document-locale.js';
import {wrapDocumentText} from './document-pages.js';
import {mm} from './drawing-svg.js';
import {appendLabelQr,checkLabelQrSize} from './label-qr-vector.js';
import {appendPartLabelProjection} from './part-label-projection.js';

const pt=72/25.4;

// Blank dimensions follow the placement, just as on the nesting map. If the
// finished part differs, compare like axes before adding the second size.
function finishedSize(drawing,placement){
  if(!drawing?.dimensions?.every(Number.isFinite))return '';
  const [x,y,t]=drawing.dimensions;
  const turned=Math.abs(placement.rotation%180)===90;
  const [w,h]=turned?[y,x]:[x,y];
  if(Math.abs(w-placement.width)<.01&&Math.abs(h-placement.height)<.01)return '';
  return [w,h,t].map(mm).join(' × ')+documentLabel(' мм');
}

export function nestingPartLabelPage(label,placement,format,qr){
  const width=format.width*pt,labelHeight=format.height*pt;
  const small=format.width<60||format.height<44;
  const margin=(small?1.5:2.3)*pt,inner=width-2*margin;
  const items=[],legendSize=small?5:6,bodyBottom=labelHeight-margin-legendSize-2;
  const part=placement.part,drawing=part.drawing??part.node?.userData?.drawing;
  const finished=finishedSize(drawing,placement);
  // On 40 × 30 mm stock the sizes span the full width below the graphic
  // and QR. Reserving this strip keeps both dimensions and bores legible.
  const sizeStrip=small?(finished?14:7):0;
  const materialFont=small?5.5:7;
  const materialRows=label.material?Math.min(2,wrapDocumentText(label.material,inner,materialFont).length):0;
  const diagramBottom=bodyBottom-sizeStrip-materialRows*(materialFont+(small?1:1.5));
  const minQr=qr?(qr.size+8)*3*72/203:0;
  const qrWidth=qr?Math.min(inner*.48,diagramBottom-margin,Math.max(minQr,(small?16:25)*pt)):0;
  if(qr)checkLabelQrSize(qr,qrWidth);
  const qrX=width-margin-qrWidth,qrY=diagramBottom-qrWidth;
  const leftWidth=qr?qrX-margin-3:inner;
  let y=margin;
  const available=baseline=>qr&&baseline>qrY-2?leftWidth:inner;
  const write=(value,font,{bold=false,lines=1,fit=false,full=false}={})=>{
    let rest=String(value??'').trim();
    for(let i=0;i<lines&&rest;i++){
      const limit=full?inner:available(y+font);
      if(fit)while(font>5&&wrapDocumentText(rest,limit,font).length>1)font-=.25;
      const wrapped=wrapDocumentText(rest,limit,font);
      let line=wrapped[0].trimEnd();
      if(wrapped.length>1&&i===lines-1){
        while(line&&wrapDocumentText(line+'…',limit,font).length>1)line=line.slice(0,-1).trimEnd();
        line+='…';
      }
      y+=font;
      items.push({kind:'text',text:line,x:margin,y,size:font,bold,color:'#000000'});
      y+=small?1:1.5;
      rest=rest.slice(wrapped[0].trimEnd().length).trimStart();
    }
  };
  write(label.header,small?6:7,{bold:true,fit:small});
  const compactPosition=label.title+' · '+label.compactDetail;
  const combinedFont=format.height<35?6:7;
  const oneLine=small&&wrapDocumentText(compactPosition,available(y+combinedFont),combinedFont).length===1;
  write(oneLine?compactPosition:label.title,oneLine?combinedFont:small?9:12,{bold:true,fit:true});
  const name=[label.name,!small&&part.module?.name].filter(Boolean).join(' / ');
  write(name,small?6.5:8.5,{bold:true,lines:small?1:2});
  const sizes=()=>{
    write(documentLabel('Заготовка ')+label.size,small?6:8,{fit:true,lines:small?1:2,full:small});
    if(finished)write(documentLabel('Деталь ')+finished,small?6:7,{fit:true,lines:small?1:2,full:small});
  };
  if(!small)sizes();
  if(!oneLine)write(small?label.compactDetail:label.detail,small?5.5:6.5,{fit:true});
  const top=y+1;
  const face=placement.topFace;
  const shown=appendPartLabelProjection(items,drawing,{x:margin,y:top,width:leftWidth,height:diagramBottom-top},
    {side:face??'A',showHidden:!face});
  y=diagramBottom;
  if(small)sizes();
  if(materialRows)write(label.material,materialFont,{lines:materialRows,full:true});
  const plain=drawing?.holes?.length===0&&drawing?.butts?.length===0&&drawing?.grooves?.length===0&&!drawing?.cutouts?.length&&!drawing?.clipPlanes?.length;
  const legend=documentLabel(!shown?'Схема недоступна':face==='B'?'Пласть B сверху · полосы — кромка':
    face==='A'?'Пласть A сверху · полосы — кромка':plain?'Без кромки и присадки':'Пунктир — скрытое · полосы — кромка');
  items.push({kind:'text',text:legend,x:margin,y:labelHeight-margin,size:legendSize,color:'#000000'});
  if(qr)appendLabelQr(items,qr,qrX,qrY,qrWidth);
  return {title:documentLabel('Этикетки деталей'),section:'cutting-part-labels',width,
    height:labelHeight+(format.media==='continuous'?pt*format.gap:0),items,labelFormat:format};
}
