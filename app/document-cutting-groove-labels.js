import {documentLabel} from './document-locale.js';
// All coordinates are page points. This module only arranges annotations: it
// never changes a cutting placement or estimates machining from its footprint.
import {cuttingMachiningKind} from './document-cutting-contours.js';
const EPS=1e-6;
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const finitePoint=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
const positive=value=>Number.isFinite(value)&&value>0;
const number=value=>Number(value).toLocaleString('ru-RU',{maximumFractionDigits:3});
const edgeNames={get left(){return documentLabel('левого');},get right(){return documentLabel('правого');},get top(){return documentLabel('верхнего');},get bottom(){return documentLabel('нижнего');}};
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя';
const advances=[.667,.667,.7222,.7222,.667,.6108,.7778,.7222,.2778,.5,.667,.5562,.833,.7222,.7778,.667,.7778,.7222,.667,.6108,.7222,.667,.9438,.667,.667,.6108,.5562,.5562,.5,.5562,.5562,.2778,.5562,.5562,.2222,.2222,.5,.2222,.833,.5562,.5562,.5562,.5562,.333,.5,.2778,.5562,.5,.7222,.5,.5,.5,.667,.6563,.667,.5415,.6772,.667,.6675,.9233,.604,.7188,.7188,.5825,.6563,.833,.7222,.7778,.7188,.667,.7222,.6108,.6353,.7603,.667,.7397,.6665,.9165,.9375,.7915,.8853,.6563,.7188,1.0103,.7222,.5562,.5728,.5313,.3647,.5835,.5562,.5562,.6689,.4585,.5586,.5586,.4375,.5835,.6875,.5522,.5562,.5415,.5562,.5,.458,.5,.8228,.5,.5728,.521,.8022,.8228,.625,.7188,.521,.5103,.75,.5415];
const widths=Object.fromEntries([...letters].map((letter,i)=>[letter,advances[i]]));
Object.assign(widths,{' ':.2778,'№':1.0728,',':.2778,'.':.2778,'-':.333,'—':1,'–':.5562,'(': .333,')':.333,'=':.584,'/':.2778,'×':.584,'°':.3999,':':.2778,'%':.8892,'·':.2778});

/** Widths of the Liberation Sans font embedded by the document PDF writer. */
export const cuttingGrooveTextWidth=(value,size=7)=>[...String(value)].reduce((sum,c)=>sum+(widths[c]??(/\d/u.test(c)?.5562:.65))*size,0);

function rectangle(value){
  if(!value)return null;
  const x=value.x??value.left,y=value.y??value.top,w=value.w??(value.right-x),h=value.h??(value.bottom-y);
  return [x,y,w,h].every(Number.isFinite)&&w>=0&&h>=0?{x,y,w,h,left:x,top:y,right:x+w,bottom:y+h}:null;
}
const expanded=(r,padding)=>rectangle({x:r.x-padding,y:r.y-padding,w:r.w+padding*2,h:r.h+padding*2});
const overlap=(a,b)=>a.left<b.right-EPS&&a.right>b.left+EPS&&a.top<b.bottom-EPS&&a.bottom>b.top+EPS;
const inside=(a,b)=>a.left>=b.left-EPS&&a.right<=b.right+EPS&&a.top>=b.top-EPS&&a.bottom<=b.bottom+EPS;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

function segmentHitsRectangle(a,b,r){
  let lo=0,hi=1;const dx=b[0]-a[0],dy=b[1]-a[1];
  for(const [p,q]of [[-dx,a[0]-r.left],[dx,r.right-a[0]],[-dy,a[1]-r.top],[dy,r.bottom-a[1]]]){
    if(Math.abs(p)<EPS){if(q<0)return false;continue;}
    if(p<0)lo=Math.max(lo,q/p);else hi=Math.min(hi,q/p);
    if(lo>hi)return false;
  }
  return true;
}
function pointSegmentDistance(p,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
  const t=length?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length,0,1):0;
  return distance(p,[a[0]+t*dx,a[1]+t*dy]);
}
function segmentDistance(a,b,c,d){
  const cross=(u,v,w)=>(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]);
  if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
  return Math.min(pointSegmentDistance(a,c,d),pointSegmentDistance(b,c,d),pointSegmentDistance(c,a,b),pointSegmentDistance(d,a,b));
}
function normalizeObstacle(value){
  if(finitePoint(value?.a)&&finitePoint(value?.b))return {a:value.a.slice(0,2),b:value.b.slice(0,2),padding:Math.max(0,value.padding??0)};
  const r=rectangle(value?.bounds??value);return r?{bounds:r}:null;
}
function collidesBox(box,obstacles,gap){
  return obstacles.some(o=>o.bounds?overlap(expanded(box,gap),o.bounds):segmentHitsRectangle(o.a,o.b,expanded(box,gap+o.padding)));
}
function collidesSegment(a,b,obstacles,gap){
  return obstacles.some(o=>o.bounds?segmentHitsRectangle(a,b,expanded(o.bounds,gap)):segmentDistance(a,b,o.a,o.b)<gap+o.padding);
}

/** Convert the existing text and arrow items to obstacles before adding labels.
 * Pass the items to reserve, without blank/background rectangles or groove
 * strokes. Text bounds account for the PDF's real counterclockwise rotation. */
export function cuttingGrooveLabelObstacles(items,{padding=.65,measureText=cuttingGrooveTextWidth}={}){
  const result=[];
  for(const item of items||[]){
    if(item.kind==='text'&&[item.x,item.y,item.size].every(Number.isFinite)){
      const width=measureText(item.text,item.size),radians=-(item.angle||0)*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians);
      const points=[[0,-item.size*.93],[width,-item.size*.93],[width,item.size*.28],[0,item.size*.28]].map(([x,y])=>[item.x+x*c-y*s,item.y+x*s+y*c]);
      result.push(expanded(rectangle({left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0])),top:Math.min(...points.map(p=>p[1])),bottom:Math.max(...points.map(p=>p[1]))}),padding));
    }else if(item.kind==='line'&&[item.x1,item.y1,item.x2,item.y2].every(Number.isFinite)){
      result.push({a:[item.x1,item.y1],b:[item.x2,item.y2],padding:padding+(item.width||0)/2});
    }
  }
  return result;
}

function segments(paths){
  const result=[];
  for(const path of paths){
    const points=path.points;if(!Array.isArray(points)||!points.every(finitePoint))continue;
    const count=path.closed?points.length:points.length-1;
    for(let i=0;i<count;i++){const a=points[i],b=points[(i+1)%points.length];if(distance(a,b)>EPS)result.push({a:a.slice(0,2),b:b.slice(0,2)});}
  }
  return result;
}
function anchorsFor(paths){
  // Three points on each longest real edge also work for clipped open grooves;
  // there is deliberately no bbox centre or invented closing edge here.
  return segments(paths).sort((a,b)=>distance(b.a,b.b)-distance(a.a,a.b)).slice(0,12).flatMap(({a,b})=>[.5,.25,.75].map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]));
}
function operationsFor(entries,startIndex){
  const result=[];let next=startIndex;
  for(const [entryIndex,entry]of entries.entries()){
    const rect=rectangle(entry.rect);if(!rect||rect.w<=0||rect.h<=0)continue;
    const groups=new Map();
    for(const [pathIndex,path]of (entry.paths||[]).entries()){
      if(!Array.isArray(path.points)||path.points.length<2||!path.points.every(finitePoint))continue;
      const sourceIndex=path.sourceOperationIndex,sourceId=path.sourceOperationId??path.id;
      const identity=sourceIndex!==undefined?['index',sourceIndex]:sourceId!==undefined?['id',sourceId]:['path',pathIndex];
      const groupKey=JSON.stringify([identity,path.side,path.z,path.depth,path.width,path.edgeOffsets]);
      if(!groups.has(groupKey))groups.set(groupKey,{path,paths:[]});groups.get(groupKey).paths.push(path);
    }
    for(const {path,paths}of groups.values()){
      const machiningKind=cuttingMachiningKind(path),cutout=machiningKind==='cutout',key=(cutout?'В':'П')+next++,width=positive(path.width)?path.width:null,depth=positive(path.depth)?path.depth:null;
      const cutoutSize=positive(path.length)&&width!==null?number(path.length)+' × '+number(width)+documentLabel(' мм'):documentLabel('размеры не заданы');
      const widthText=cutout?(path.widthKind==='profile-bounds'?documentLabel('габарит выреза '):documentLabel('вырез '))+cutoutSize:path.widthKind==='profile-bounds'&&width!==null?documentLabel('габарит профиля ')+(positive(path.length)?number(path.length)+' × ':'')+number(width)+documentLabel(' мм'):width!==null?documentLabel('ширина ')+number(width)+documentLabel(' мм'):documentLabel('ширина не задана');
      const edgeOffsets=(path.edgeOffsets||[]).filter(edge=>edgeNames[edge.side]&&Number.isFinite(edge.distance)&&edge.distance>=0&&edge.reference==='groove-boundary').map(edge=>({...edge}));
      const offsetText=edgeOffsets.map(edge=>documentLabel('от ')+edgeNames[edge.side]+documentLabel(' края ')+number(edge.distance)+documentLabel(' мм'));
      const depthText=depth!==null?documentLabel('глубина ')+number(depth)+documentLabel(' мм'):documentLabel('глубина не задана');
      const sideText=path.side==='through'?documentLabel(' (сквозной)'):path.side==='internal'?documentLabel(' (внутри детали)'):edgeNames[path.side]?documentLabel(' (торец)'):'';
      const dimensions=[widthText,cutout?documentLabel('сквозной')+(depth!==null?', '+depthText:''):depthText+sideText,...offsetText].join(' · ');
      const partNumber=clean(entry.partNumber??entry.placement?.part?.number),partOccurrence=entry.partOccurrence??entryIndex+1;
      const operation={key,text:key+' · '+dimensions,legendText:key+' · №'+partNumber+' · '+dimensions,partNumber,partOccurrence,partName:clean(entry.partName),blankWidth:entry.blankWidth,blankHeight:entry.blankHeight,locationText:entry.locationText,
        sourceOperationId:path.sourceOperationId??path.id??null,sourceOperationIndex:path.sourceOperationIndex??null,grooveId:path.id??null,
        sourceOperationLabel:clean(path.label),sourceKind:path.sourceKind,machiningKind,side:path.side,through:path.through===true,width,widthKind:path.widthKind,length:path.length,depth,
        edgeOffsets,rect,paths,anchors:anchorsFor(paths)};
      result.push(operation);
    }
  }
  return result;
}
function candidates(operation,text,size,measureText,gap){
  const lines=text.split('\n'),lineHeight=size*1.3;
  const {rect,anchors}=operation,padding=1,w=Math.max(...lines.map(line=>measureText(line,size)))+padding*2,h=size*1.21+(lines.length-1)*lineHeight+padding*2,inset=2,result=[];
  if(w>rect.w-inset*2||h>rect.h-inset*2)return result;
  for(const anchor of anchors){
    const xs=[anchor[0]+gap+3,anchor[0]-w-gap-3,rect.left+inset,rect.right-inset-w,rect.left+(rect.w-w)/2];
    const ys=[anchor[1]-h-gap-3,anchor[1]+gap+3,rect.top+inset,rect.bottom-inset-h,rect.top+(rect.h-h)/2];
    for(const x of xs)for(const y of ys){
      const bounds=rectangle({x,y,w,h});if(!inside(bounds,rect))continue;
      const end=[clamp(anchor[0],bounds.left,bounds.right),clamp(anchor[1],bounds.top,bounds.bottom)];
      if(distance(anchor,end)<gap+1)continue;
      result.push({text,lines,lineHeight,size,x:x+padding,y:y+padding+size*.93,bounds,anchor:anchor.slice(),leader:[anchor.slice(),end],score:distance(anchor,end)});
    }
  }
  return result.sort((a,b)=>a.score-b.score||a.bounds.top-b.bounds.top||a.bounds.left-b.bounds.left);
}

/** Pure annotation plan. entries: [{paths,rect:{x,y,w,h},partNumber,
 * partOccurrence}]. Rectangles belong to physical part occurrences on the page.
 * Full dimensions are preferred. Small parts use a unique map key with a
 * legend row. If even the key does not fit, the legend identifies the part.
 * All text and leaders stay inside their own blank and clear reserved content. */
export function cuttingGrooveCallouts(entries,{obstacles=[],fontSize=7,gap=1.5,measureText=cuttingGrooveTextWidth,startIndex=1}={}){
  const size=clamp(Number.isFinite(fontSize)?fontSize:7,7,8),operations=operationsFor(entries||[],Number.isSafeInteger(startIndex)&&startIndex>0?startIndex:1);
  const reserved=obstacles.map(normalizeObstacle).filter(Boolean),labels=[],legend=[],unplaced=[];
  const grooveSegments=operations.flatMap(operation=>segments(operation.paths).map(segment=>({...segment,operation,padding:.4})));
  // Tight blanks get first choice; this does not change stable map-wide keys.
  for(const operation of operations.slice().sort((a,b)=>a.rect.w*a.rect.h-b.rect.w*b.rect.h)){
    let label;
    const [key,widthText,depthText,...offsetText]=operation.text.split(' · '),stacked=key+' · '+widthText+'\n'+[depthText,...offsetText].join(' · ');
    const multiline=[key+' · '+widthText,depthText,...offsetText].join('\n');
    const variants=[['full',operation.text],['full',stacked],['full',multiline],['key',operation.key]];
    for(const [mode,value]of variants){
      const candidate=candidates(operation,value,size,measureText,gap).find(candidate=>{
        if(collidesBox(candidate.bounds,[...reserved,...grooveSegments],gap))return false;
        if(collidesSegment(...candidate.leader,reserved,gap))return false;
        // The leader touches its actual source edge once. Crossing the opposite
        // edge or another operation on the way to the text is ambiguous.
        const otherGrooves=grooveSegments.filter(segment=>segment.operation!==operation||pointSegmentDistance(candidate.anchor,segment.a,segment.b)>.01);
        return !collidesSegment(...candidate.leader,otherGrooves,.25);
      });
      if(candidate){label={...operation,...candidate,mode};break;}
    }
    if(label){
      labels.push(label);reserved.push({bounds:expanded(label.bounds,gap)},...label.leader.slice(1).map((b,i)=>({a:label.leader[i],b,padding:gap})));
      if(label.mode==='key')legend.push({...operation,mode:'key',anchor:label.anchor});
    }else{
      const missing={...operation,mode:'unplaced',anchor:operation.anchors[0]?.slice()??null,reason:documentLabel('Нет свободного места для читаемой подписи внутри заготовки.')};
      unplaced.push(missing);legend.push(missing);
    }
  }
  const order=(a,b)=>Number(a.key.slice(1))-Number(b.key.slice(1));
  return {labels:labels.sort(order),legend:legend.sort(order),unplaced:unplaced.sort(order),operations};
}

function metadata(label){return {partNumber:label.partNumber,partOccurrence:label.partOccurrence,grooveKey:label.key,grooveId:label.grooveId,
  sourceOperationId:label.sourceOperationId,sourceOperationIndex:label.sourceOperationIndex,grooveSourceKind:label.sourceKind,grooveMachiningKind:label.machiningKind,
  grooveWidth:label.width,grooveDepth:label.depth,grooveSide:label.side,grooveEdgeOffsets:label.edgeOffsets,grooveLabelMode:label.mode,grooveKeys:label.keys||[label.key],grooveSourceOperations:label.sourceOperations};}

/** Paint a previously computed plan without measuring or moving any source. */
export function drawCuttingGrooveCallouts(book,layout,{color='#444444'}={}){
  for(const label of layout.labels||[]){
    const data=metadata(label),[anchor,end]=label.leader,dx=end[0]-anchor[0],dy=end[1]-anchor[1],length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length;
    for(const [a,b]of [[anchor,end],[anchor,[anchor[0]+ux*2.6-uy*1.1,anchor[1]+uy*2.6+ux*1.1]],[anchor,[anchor[0]+ux*2.6+uy*1.1,anchor[1]+uy*2.6-ux*1.1]]]){
      book.line(...a,...b,color,.4);Object.assign(book.current.items.at(-1),data,{annotationKind:'cutting-groove-leader'});
    }
    for(const [index,line]of (label.lines||[label.text]).entries()){
      book.text(line,label.x,label.y+index*(label.lineHeight||label.size*1.3),label.size,false,color);
      Object.assign(book.current.items.at(-1),data,{annotationKind:'cutting-groove-callout',annotationBounds:{...label.bounds},grooveAnchor:anchor.slice()});
    }
  }
}

/** Outside-map rows are returned separately so each PDF route can paginate its
 * real legend at the same readable size without squeezing the map or table. */
export function cuttingGrooveLegendRows(legend,{x=0,y=0,w=500,fontSize=7,lineHeight=9,measureText=cuttingGrooveTextWidth}={}){
  const size=clamp(Number.isFinite(fontSize)?fontSize:7,7,8),rows=[];let top=y;
  for(const operation of legend||[]){
    const lines=[];let line='';
    for(const word of operation.legendText.split(' ')){
      if(line&&measureText(line+' '+word,size)>w){lines.push(line);line='';}
      for(const character of word){if(line&&measureText(line+character,size)>w){lines.push(line);line='';}line+=character;}
      line+=' ';
    }
    if(line.trim())lines.push(line.trimEnd());
    const h=Math.max(size*1.21,lines.length*lineHeight);
    rows.push({...operation,lines:lines.map(line=>line.trimEnd()),x,y:top+size*.93,size,lineHeight,bounds:rectangle({x,y:top,w,h})});top+=h+2;
  }
  return {rows,height:top-y};
}

export function drawCuttingGrooveLegend(book,legend,options={}){
  const layout=cuttingGrooveLegendRows(legend,options);
  for(const row of layout.rows)for(const [index,line]of row.lines.entries()){
    book.text(line,row.x,row.y+index*row.lineHeight,row.size,false,options.color||'#444444');
    Object.assign(book.current.items.at(-1),metadata(row),{annotationKind:'cutting-groove-key-legend'});
  }
  return layout;
}
