import {documentLabel,documentMessage} from './document-locale.js';
import {specialPanelKind} from './document-panel-kinds.js';
import {cuttingContourPaths} from './document-cutting-contours.js';
import {edgeContourCutouts,contourFeature} from './drawing-cutouts.js';
import {wrapDocumentText} from './document-pages.js';
import {mm} from './drawing-svg.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const point=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
const positive=n=>Number.isFinite(n)&&n>0;
const round=n=>Math.round(n*1000)/1000;
const EPS=.04,ink='#293e35',muted='#627169';
const kinds={countertop:'Столешница',backsplash:'Пристенок'};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function bounds(points){return {min:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],max:[Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]};}
function pathKey(points){
  const items=points.map(p=>p.slice(0,2).map(round).join(','));
  if(items.length>1&&items[0]===items.at(-1))items.pop();
  // Vertex start and direction do not change a source contour.
  const first=items.reduce((a,b)=>a<b?a:b,'~');let best='';
  for(const list of [items,items.slice().reverse()])for(let i=0;i<list.length;i++)if(list[i]===first){const key=list.slice(i).concat(list.slice(0,i)).join(';');if(!best||key<best)best=key;}
  return best;
}
function sameBounds(a,b){return ['min','max'].every(k=>a[k].every((n,i)=>Math.abs(n-b[k][i])<EPS));}
function validCircle(circle){return circle&&point(circle.center)&&positive(circle.radius);}
function circlePoints(circle){return Array.from({length:64},(_,i)=>{const angle=i*Math.PI/32;return [circle.center[0]+Math.cos(angle)*circle.radius,circle.center[1]+Math.sin(angle)*circle.radius];});}
function throughHole(h){return h.through===true&&['A','B'].includes(h.side)&&['A','B'].includes(h.exitSide)&&h.side!==h.exitSide&&point(h.entry)&&positive(h.diameter)&&Array.isArray(h.direction)&&h.direction.length===3&&h.direction.every(Number.isFinite)&&Math.abs(h.direction[2])>=.99999&&!h.uncertain?.length;}
function throughGroove(g,thickness){return g.sides?.includes('A')&&g.sides?.includes('B')&&Array.isArray(g.z)&&g.z[0]<=.025&&g.z[1]>=thickness-.025&&!g.uncertain?.length;}

function sourceGeometry(part,width,height,thickness){
  const d=part.drawing,warnings=[],features=[],paths=[];
  if(!d||d.error||d.bent)return {paths,features,warnings:[d?.bent?documentLabel('Гнутая деталь: плоский контур не построен.'):documentLabel('Исходный контур не прочитан; показан только габарит.')]};
  const inside=points=>points.length>=3&&points.every(p=>point(p)&&p[0]>=-EPS&&p[1]>=-EPS&&p[0]<=width+EPS&&p[1]<=height+EPS);
  for(const path of cuttingContourPaths({part,width,height,rotation:0}))paths.push({...path,points:path.points.map(([x,y])=>[x,height-y])});
  const addFeature=(points,{circle,source='contour',boundaryPoints=null,name=''}={})=>{
    if(!inside(points)){warnings.push(documentLabel('Часть вырезов выходит за исходный габарит или не прочитана; см. чертёж детали.'));return;}
    if(!validCircle(circle))circle=null;
    const box=circle?{min:circle.center.map(n=>n-circle.radius),max:circle.center.map(n=>n+circle.radius)}:bounds(points);
    const key=pathKey(points);
    const duplicate=features.find(f=>f.key===key||(circle&&f.circle&&distance(circle.center,f.circle.center)<EPS&&Math.abs(circle.radius-f.circle.radius)<EPS));
    if(duplicate){if(circle&&!duplicate.circle)duplicate.circle=circle;return;}
    // The explicit operation and an inner loop can have different sampling.
    // Only collapse a fallback loop when its actual contour matches the source.
    const feature={key,name:clean(name),source,points,boundaryPoints,circle,bounds:box,width:box.max[0]-box.min[0],height:box.max[1]-box.min[1],left:box.min[0],right:width-box.max[0],bottom:box.min[1],top:height-box.max[1]};
    if(circle){feature.diameter=circle.radius*2;feature.center=circle.center.slice(0,2);feature.centerLeft=circle.center[0];feature.centerRight=width-circle.center[0];feature.centerBottom=circle.center[1];feature.centerTop=height-circle.center[1];}
    features.push(feature);
  };
  const addPath=(points,source)=>{if(!inside(points))return;const key=pathKey(points);if(!paths.some(p=>pathKey(p.points)===key))paths.push({points,closed:true,kind:'through-cutout',source});};
  for(const cutout of d.cutouts||[]){
    if(cutout.through!==true||cutout.uncertain?.length)continue;
    const points=cutout.points||[];addFeature(points,{...cutout,source:cutout.sourceKind||'cutout'});
    // Open notches already belong to the outer loop. Their synthetic closing
    // edge is useful for measurements, but is never a physical cut line.
    if(cutout.sourceKind!=='edge-contour')addPath(points,'cutout');
  }
  for(const g of d.grooves||[])if(throughGroove(g,thickness)){addFeature(g.points||[],{...g,source:'groove'});addPath(g.points||[],'groove');}
  for(const h of d.holes||[])if(throughHole(h)){
    const circle={center:h.entry.slice(0,2),radius:h.diameter/2},points=circlePoints(circle);
    if(!inside(points))continue;
    // Remove the same circular bore rendered by the shared contour helper;
    // use this analytic circle for exact diameter and centre dimensions.
    const box=bounds(points);
    for(let i=paths.length-1;i>=0;i--)if(paths[i].source==='hole'&&sameBounds(bounds(paths[i].points),box))paths.splice(i,1);
    addFeature(points,{circle,source:'hole',name:h.name});addPath(points,'hole');
  }
  for(const path of paths){
    if(path.kind==='through-cutout'){
      const key=pathKey(path.points),analytic=contourFeature(path.points,d.contour||[]);
      if(!features.some(f=>f.key===key||validCircle(f.circle)&&path.points.every(p=>Math.abs(distance(p,f.circle.center)-f.circle.radius)<EPS)&&sameBounds(bounds(path.points),f.bounds)))addFeature(path.points,{...analytic,source:path.source});
    }else for(const cutout of edgeContourCutouts(path.points,[width,height]))addFeature(cutout.points,{...cutout,source:'edge-contour'});
  }
  if(!paths.some(p=>p.kind==='outline'))warnings.push(documentLabel('Внешний контур не прочитан; габарит показан пунктиром.'));
  if((d.holes||[]).some(h=>!throughHole(h))||(d.grooves||[]).some(g=>!throughGroove(g,thickness)))warnings.push(documentLabel('Глухие и наклонные обработки — в чертеже детали.'));
  if((d.cutouts||[]).some(c=>c.uncertain?.length))warnings.push(documentLabel('Есть вырезы с неполными данными; см. чертёж детали.'));
  features.sort((a,b)=>a.bottom-b.bottom||a.left-b.left);features.forEach((f,i)=>f.number=`В${i+1}`);
  return {paths,features,warnings:[...new Set(warnings)]};
}

/** Local side-A geometry, without edge deductions or world/animated bounds.
 * Repeated physical instances are grouped only when their geometry and cuts
 * coincide. Missing machining data is never replaced with a guessed opening. */
export function collectSpecialPanels(report,{module='all'}={}){
  const source=module&&typeof module==='object'?module.parts:(report.parts||[]).filter(p=>module==='all'||!module||(p.module?.number||p.moduleNumber)===module);
  const groups=new Map();
  for(const part of source||[]){
    const kind=specialPanelKind(part);if(!kind)continue;
    const dimensions=part.drawing?.dimensions||part.dimensions||[],valid=dimensions.length===3&&dimensions.every(positive);
    const [width,height,thickness]=valid?dimensions:[null,null,null];
    const geometry=valid?sourceGeometry(part,width,height,thickness):{paths:[],features:[],warnings:[documentLabel('Исходные габариты не прочитаны.')]};
    const material=clean(part.material||part.drawing?.material)||documentLabel('Материал не указан'),name=clean(part.name)||kinds[kind];
    const key=JSON.stringify([kind,name,material,...dimensions.map(round),geometry.paths.map(p=>[p.kind,pathKey(p.points)]).sort(),geometry.features.map(f=>[pathKey(f.points),f.circle||null]),geometry.warnings]);
    let record=groups.get(key);
    if(!record){record={kind,name,material,width,height,thickness,parts:[],numbers:[],quantity:0,...geometry};groups.set(key,record);}
    record.parts.push(part);record.numbers.push(clean(part.number)||documentLabel('Без номера'));record.quantity++;
  }
  return [...groups.values()];
}

function featureText(f){
  if(f.circle)return documentMessage`${f.number} · Ø${mm(f.diameter)}; центр: слева ${mm(f.centerLeft)}, снизу ${mm(f.centerBottom)} мм; справа ${mm(f.centerRight)}, сверху ${mm(f.centerTop)} мм.`;
  return documentMessage`${f.number} · ${mm(f.width)} × ${mm(f.height)} мм; до габарита выреза: слева ${mm(f.left)}, снизу ${mm(f.bottom)}, справа ${mm(f.right)}, сверху ${mm(f.top)} мм.`;
}
function linePath(book,points,{closed=true,color=ink,width=.65,dash=false}={}){
  for(let i=1;i<points.length;i++)book.line(...points[i-1],...points[i],color,width,dash);
  if(closed&&points.length>2)book.line(...points.at(-1),...points[0],color,width,dash);
}
function drawPanel(book,record,{x,y,w,h,features=record.features}){
  if(!positive(record.width)||!positive(record.height)){book.text(documentLabel('Габариты недоступны'),x+8,y+h/2,8,false,muted);return;}
  const scale=Math.min((w-68)/record.width,(h-31)/record.height),pw=record.width*scale,ph=record.height*scale;
  const left=x+18+(w-68-pw)/2,top=y+3+(h-31-ph)/2,bottom=top+ph,right=left+pw;
  const project=([u,v])=>[left+u*scale,bottom-v*scale];
  if(!record.paths.some(p=>p.kind==='outline'))linePath(book,[[left,top],[right,top],[right,bottom],[left,bottom]],{color:muted,dash:true});
  for(const p of record.paths)linePath(book,p.points.map(project),{closed:p.closed,color:p.kind==='outline'?ink:muted,width:p.kind==='outline'?.8:.65});
  book.line(left,bottom+2,left,bottom+14,muted,.4);book.line(right,bottom+2,right,bottom+14,muted,.4);book.line(left,bottom+11,right,bottom+11,muted,.4);
  for(const v of [left,right])book.line(v-2,bottom+13,v+2,bottom+9,muted,.4);
  const label=mm(record.width);book.text(label,(left+right)/2-label.length*1.9,bottom+22,7,false,ink);
  book.line(right+2,top,right+12,top,muted,.4);book.line(right+2,bottom,right+12,bottom,muted,.4);book.line(right+10,top,right+10,bottom,muted,.4);
  for(const v of [top,bottom])book.line(right+8,v+2,right+12,v-2,muted,.4);
  book.text(mm(record.height),right+15,(top+bottom)/2+2,7,false,ink);
  book.text('0',left-10,bottom+3,6,false,muted);
  // Numbered leaders connect each contour with its dimension/offset row.
  const labels=features.map(f=>({f,p:project(f.circle?.center||[(f.bounds.min[0]+f.bounds.max[0])/2,(f.bounds.min[1]+f.bounds.max[1])/2])})).sort((a,b)=>a.p[1]-b.p[1]);
  const step=Math.min(10,Math.max(1,(h-25)/Math.max(1,labels.length)));
  labels.forEach(({f,p},i)=>{const ty=y+8+i*step;book.line(...p,x+4,ty-2,muted,.35);book.text(f.number,x+1,ty,6,true,ink);});
}
const content=page=>page.content||{x:28,y:78,width:(page.width||1191)-56,bottom:(page.height||842)-64};

/** Separate A3 source drawings. Every card keeps its dimensions, quantities,
 * contour and cutout offsets together; long machining lists continue explicitly. */
export function appendSpecialPanelPages(book,report,{module='all'}={}){
  const records=collectSpecialPanels(report,{module});if(!records.length)return records;
  const pageOptions={width:1191,height:842,moduleNumber:typeof module==='string'&&module!=='all'?module:module?.number||''};
  let page,area,cursor,column=0,rowHeight=0,pageIndex=0;
  const begin=()=>{
    page=book.page(documentLabel('Столешницы и пристенки')+(pageIndex++?documentLabel(' · продолжение'):''),'special-panels',pageOptions);area=content(page);
    const note=documentLabel('Размеры исходных деталей, без вычета кромки. Вид со стороны A; начало координат — слева снизу. В… — сквозные вырезы; привязки в мм.');
    cursor=book.paragraph(note,area.x,area.y+8,area.width,7,muted)+7;column=0;rowHeight=0;
  };
  begin();
  const gap=10,cols=Math.min(3,records.length),cardWidth=(area.width-gap*(cols-1))/cols,diagramHeight=records.length===1?260:records.length===2?180:108,leading=9;
  for(const record of records){
    const title=`${record.numbers.join(', ')} · ${kinds[record.kind]}${clean(record.name).toLowerCase()===kinds[record.kind].toLowerCase()?'':' · '+record.name}`;
    const head=[...wrapDocumentText(title,cardWidth-16,8),...wrapDocumentText(documentMessage`${positive(record.width)?[record.width,record.height,record.thickness].map(mm).join(' × ')+documentLabel(' мм'):documentLabel('Габариты недоступны')} · ${record.quantity} шт.`,cardWidth-16,7.5),...wrapDocumentText(record.material,cardWidth-16,7)];
    const detail=(record.features.length?record.features.map(f=>({text:featureText(f),feature:f.number})):[{text:record.warnings.length?documentLabel('Доступные данные о сквозных вырезах отсутствуют.'):documentLabel('Сквозные вырезы не заданы в модели.')}]).concat(record.warnings.map(text=>({text}))).flatMap(row=>wrapDocumentText(row.text,cardWidth-16,6.8).map(text=>({...row,text})));
    let headOffset=0,detailOffset=0,continued=false;
    do{
      // The full heading is retained even for unusually long names. Header-
      // only continuation cards are allowed rather than truncating source data.
      const maxHeight=area.bottom-(area.y+35),maxHead=Math.max(1,Math.floor((maxHeight-diagramHeight-45)/leading));
      const shownHead=head.slice(headOffset,headOffset+maxHead);headOffset+=shownHead.length;
      const fixed=20+(shownHead.length+(continued?1:0))*leading+diagramHeight,capacity=Math.max(1,Math.floor((maxHeight-fixed-8)/leading));
      let take=headOffset<head.length?0:Math.min(detail.length-detailOffset,capacity);
      const visibleFeatures=new Set();
      for(let i=0;i<take;i++){const number=detail[detailOffset+i].feature;if(number)visibleFeatures.add(number);if(visibleFeatures.size>10){take=i;visibleFeatures.delete(number);break;}}
      const shownDetail=detail.slice(detailOffset,detailOffset+take);detailOffset+=take;
      const cardHeight=Math.max(184,fixed+shownDetail.length*leading+9);
      if(column===cols){cursor+=rowHeight+gap;column=0;rowHeight=0;}
      if(cursor+Math.max(rowHeight,cardHeight)>area.bottom){begin();}
      const x=area.x+column*(cardWidth+gap),y=cursor;
      book.rect(x,y,cardWidth,cardHeight,'#fff','#bac4bd');
      let textY=y+12;
      if(continued){book.text(documentLabel('Продолжение · ')+record.numbers.join(', '),x+8,textY,6.7,true,muted);textY+=leading;}
      shownHead.forEach((t,i)=>{book.text(t,x+8,textY, i===0?8:7,i===0,ink);textY+=leading;});
      drawPanel(book,record,{x:x+8,y:textY+2,w:cardWidth-16,h:diagramHeight,features:record.features.filter(f=>visibleFeatures.has(f.number))});
      let detailY=textY+diagramHeight+12;
      shownDetail.forEach(row=>{book.text(row.text,x+8,detailY,6.8,false,muted);detailY+=leading;});
      rowHeight=Math.max(rowHeight,cardHeight);column++;continued=true;
      // Repeat a compact identity for machining continuation; the original long
      // heading has already been fully printed above.
      if(headOffset>=head.length&&detailOffset<detail.length){head.splice(0,head.length,record.numbers.join(', ')+' · '+kinds[record.kind],documentMessage`${[record.width,record.height,record.thickness].map(mm).join(' × ')} мм · ${record.quantity} шт.`);headOffset=0;}
    }while(headOffset<head.length||detailOffset<detail.length);
  }
  return records;
}
