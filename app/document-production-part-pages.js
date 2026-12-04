import {documentLabel,documentMessage,documentCutoutName} from './document-locale.js';
import {TechnicalDocumentPages} from './document-technical-pages.js';
import {projectPoint,viewSize,faceLoops,holeInView,holePoint,groovePoints,clipOperations,pocketEndOutline,pocketSectionTrace} from './drawing-data.js';
import {cutoutDimensionMask} from './document-cutout-annotations.js';
import {drawPocketSection} from './document-pocket-section.js';
import {bandsInView} from './drawing-bands.js';
import {machiningBounds,machiningRadii,analyticMachiningArcs,machiningType} from './drawing-machining.js';
import {partTextWidth,partTextBox,boxesOverlap,segmentHitsBox,leaderSegmentsCross} from './part-annotations.js';
import {mm} from './drawing-svg.js';
import {appendGolaPages} from './document-gola-pages.js';
import {orderPartDrawingRecords,partModuleLines} from './document-module-order.js';
import {createDocumentModelLocator,appendDocumentModelLocator,modelLocatorTargets} from './document-model-locator.js';
import {partDrawingGroupTitle,partDrawingInstancePosition,productionPanelKey} from './part-identity.js';
import {tagPartDimension} from './document-part-dimension-edits.js';

const INK='#000000',FINE='#555555',EPS=.025;
const clean=v=>String(v??'').replace(/\s+/gu,' ').trim();
const point=(p,n=2)=>Array.isArray(p)&&p.length>=n&&p.slice(0,n).every(Number.isFinite);
const keyNumber=n=>Math.round(n*10000)/10000;
const unique=a=>[...new Set(a.filter(v=>v!==undefined&&v!==null&&v!==''))];
const face=s=>s==='A'||s==='B';
const longitudinalAxis=([width,height])=>[width,height].every(value=>Number.isFinite(value)&&value>0)?(width>=height?0:1):null;
const axisName=axis=>axis===0?'X':'Y';
function machiningAxes(side,size,mode){
  if(mode==='all')return [0,1];
  if(mode==='none')return [];
  const axis=mode==='x'?0:mode==='y'?1:longitudinalAxis(size);
  if(axis===null)return [];
  if(face(side))return [axis];
  return ['left','right'].includes(side)?(axis===1?[0]:[]):(axis===0?[0]:[]);
}
const drawingSettings=(options,lengthOnly)=>({
  axes:lengthOnly?'length':['x','y','length','none'].includes(options?.axes)?options.axes:'all',
  compact:options?.density==='compact',
  holeTable:lengthOnly||options?.axes==='length'||options?.holeTable!==false,
  fontScale:[1.15,1.3].includes(options?.fontScale)?options.fontScale:1,
});
const sideText=s=>({A:'A',B:'B',left:'X−',right:'X+',bottom:'Y−',top:'Y+'}[s]||s||'?');
const rectangle=(w,h)=>[[0,0],[w,0],[w,h],[0,h]];
const validPath=p=>Array.isArray(p)&&p.length>1&&p.every(v=>point(v));
function stroke(book,points,{closed=false,width=.42,dash=false,kind,number,side}={}){
  if(!validPath(points))return;
  const all=closed?[...points,points[0]]:points;
  for(let i=1;i<all.length;i++){
    if(Math.hypot(all[i][0]-all[i-1][0],all[i][1]-all[i-1][1])<1e-7)continue;
    book.line(...all[i-1],...all[i],INK,width,dash);
    if(kind)Object.assign(book.current.items.at(-1),{machiningKind:kind,operationNumber:number,projectionSide:side});
  }
}
function ring(book,p,r,style={}){if(r>0&&point(p))stroke(book,Array.from({length:32},(_,i)=>[p[0]+Math.cos(i*Math.PI/16)*r,p[1]+Math.sin(i*Math.PI/16)*r]),{closed:true,width:.3,...style});}
function cross(book,p,r=2){book.line(p[0]-r,p[1],p[0]+r,p[1],FINE,.2);book.line(p[0],p[1]-r,p[0],p[1]+r,FINE,.2);}
function label(book,text,x,y,size,{angle=0,bold=false,kind,number,side}={}){
  book.text(text,x,y,size,bold,INK,{angle});Object.assign(book.current.items.at(-1),{...(kind?{annotationKind:kind}:{}),...(number?{operationNumber:number}:{}),...(side?{projectionSide:side}:{})});return book.current.items.at(-1);
}
function wrap(text,width,font){
  const lines=[];let line='';
  for(const word of clean(text).split(' ')){
    if(line&&partTextWidth(line+' '+word,font)>width){lines.push(line);line='';}
    let rest=word;
    while(rest&&partTextWidth(rest,font)>width){let n=1;while(n<rest.length&&partTextWidth(rest.slice(0,n+1),font)<=width)n++;if(line){lines.push(line);line='';}lines.push(rest.slice(0,n));rest=rest.slice(n);}
    line+=(line?' ':'')+rest;
  }
  if(line)lines.push(line);return lines.length?lines:[''];
}
const holeNumber=h=>h.number||h.label||'?';
const holeAliases=h=>unique(h.numbers||[holeNumber(h)]);
function holeClass(h){
  return JSON.stringify([h.side,h.exitSide||'',keyNumber(h.diameter),keyNumber(h.depth),!!h.through,(h.direction||[]).map(keyNumber),clean((h.sources||[h.name||'']).join(' · '))]);
}
function holeClasses(record){
  const map=new Map();
  for(const hole of record.holes||[]){if(hole.kind!=='hole')continue;const key=holeClass(hole);if(!map.has(key))map.set(key,{key,holes:[],sources:[],side:hole.side,diameter:hole.diameter,depth:hole.depth,through:hole.through});const group=map.get(key);group.holes.push(hole);group.sources.push(...hole.sources||[hole.name]);}
  return [...map.values()].map((group,index)=>({...group,label:'С'+(index+1),sources:unique(group.sources.map(clean))}));
}

/** Chains follow actual physical rows within one machining class. Parallel
 * rows with the same positions share a chain; unrelated coordinates never
 * become a short, fictitious pitch. Every node retains its source identities. */
export function productionPartPitchChains(targets,size,axes=[0,1]){
  const output=[];
  for(const axis of axes){
    const rows=new Map();
    for(const target of targets){
      if(!point(target.point)||target.extentAxis!==undefined&&target.extentAxis!==axis)continue;
      // Both limits of one operation describe a single span. Drill centres
      // still form a pitch only when they belong to the same physical row.
      const cross=target.extentAxis===axis?'extent':keyNumber(target.point[1-axis]);
      const key=JSON.stringify([target.group||target.number,cross]);
      if(!rows.has(key))rows.set(key,[]);
      rows.get(key).push(target);
    }
    const patterns=new Map();
    for(const row of rows.values()){
      const positions=unique(row.map(t=>keyNumber(t.point[axis]))).sort((a,b)=>a-b),key=JSON.stringify([row[0].group||row[0].number,axis,positions]);
      // A chain containing only panel boundaries is already given by the overall dimension.
      if(positions.every(value=>value===0||value===keyNumber(size[axis])))continue;
      if(!patterns.has(key))patterns.set(key,{key,group:row[0].group||row[0].number,description:row[0].description||'',axis,extent:row[0].extentAxis===axis,nodes:positions.map(position=>({position,targets:[]})),size:size[axis]});
      const chain=patterns.get(key);for(const node of chain.nodes)node.targets.push(...row.filter(t=>Math.abs(t.point[axis]-node.position)<.0001));
    }
    output.push(...patterns.values());
  }
  return output;
}
function operationTargets(record,side,classes){
  const d=record.drawing,targets=[];
  for(const group of classes)for(const h of group.holes){
    if(!h.axial||!h.knownSide||!holeInView(h,side)||h.side!==side&&!point(h.exit,3))continue;
    targets.push({number:holeNumber(h),numbers:holeAliases(h),point:holePoint(h,side,d.dimensions),sourcePoint:(h.side===side?h.entry:h.exit).slice(),group:group.key,description:documentMessage`${group.holes.length} отв. Ø${mm(h.diameter)}${h.through?documentLabel(' скв.'):' × '+mm(h.depth)}`});
  }
  const addArea=(op,kind,index)=>{
    let points=[];
    if(kind==='groove')points=groovePoints(op,side,d.dimensions);
    else if(face(side)&&(op.through||op.side===side||(op.sides||[]).includes(side)))points=(op.boundaryPoints||op.points||[]).map(p=>projectPoint([...p,0],side,d.dimensions));
    if(!validPath(points))return;
    const b=machiningBounds(points),number=op.label||`${kind==='groove'?'П':'В'}${index+1}`;
    const description=`${number}: ${mm(b.width)} × ${mm(b.height)}${Number.isFinite(op.depth)?documentLabel('; гл. ')+mm(op.depth):''}`;
    for(const axis of [0,1]){
      const min=points.reduce((a,p)=>p[axis]<a[axis]?p:a),max=points.reduce((a,p)=>p[axis]>a[axis]?p:a);
      for(const p of [min,max])targets.push({number,point:p,group:kind+number,description,extentAxis:axis});
    }
  };
  for(const [i,g]of(d.grooves||[]).entries())if(validPath(g.points)&&Array.isArray(g.sides)&&point(g.z))addArea(g,'groove',i);
  for(const [i,c]of(d.cutouts||[]).entries())if(!record.hiddenCutoutDimensions?.has(c))addArea(c,'cutout',i);
  if(face(side))for(const [i,c]of(d.contour||[]).entries())if(!record.hiddenCutoutDimensions?.has(c)&&(c.type==='arc'||c.type==='circle')){
    const number=c.label||'К'+(i+1),center=c.c||c.circle?.center;if(point(center))targets.push({number,point:projectPoint([...center,0],side,d.dimensions),group:number,description:`${number}: ${c.type==='circle'?'Ø'+mm(c.radius*2):'R'+mm(Math.hypot(c.a[0]-center[0],c.a[1]-center[1]))}`});
  }
  for(const clip of clipOperations(d,side))for(const p of clip.points)targets.push({number:clip.label,point:p,group:'clip-'+clip.label,description:documentLabel('Линия среза ')+clip.label});
  return targets;
}
function selectedSides(record){
  const d=record.drawing,holes=(record.holes||[]).filter(h=>h.kind==='hole'),own=new Set(holes.filter(h=>face(h.side)&&!h.through).map(h=>h.side));
  for(const g of d.grooves||[])for(const side of g.sides||[])if(face(side))own.add(side);
  for(const c of d.cutouts||[])if(!c.through)own.add(c.side==='B'?'B':'A');
  if((d.clipPlanes||[]).some(p=>Math.abs(p.z)>1e-8)){own.add('A');own.add('B');}
  if(!own.size){const entry=holes.find(h=>face(h.side));own.add(entry?.side||'A');}
  const faces=['A','B'].filter(side=>own.has(side)),ends=['left','right','bottom','top'].filter(side=>holes.some(h=>h.side===side||h.through&&h.exitSide===side&&point(h.exit,3))||(d.grooves||[]).some(g=>validPath(g.points)&&point(g.z)&&groovePoints(g,side,d.dimensions).length)||(d.clipPlanes||[]).length&&clipOperations(d,side).length);
  const pocketEnds=Object.keys(d.pocketSection?.ends||{}).filter(side=>d.pocketSection.ends[side].length);
  if(pocketEnds.length&&!ends.some(side=>pocketEnds.includes(side)))ends.push(pocketEnds[0]);
  return {faces,ends};
}
function baseProjection(size,left,top,scale,{vertical=false,flipU=false,flipV=false}={}){
  const displaySize=vertical?[size[1],size[0]]:size.slice(),width=displaySize[0]*scale,height=displaySize[1]*scale;
  const project=([u,v])=>{if(flipU)u=size[0]-u;if(flipV)v=size[1]-v;return vertical?[left+v*scale,top+u*scale]:[left+u*scale,top+height-v*scale];};
  const origin=project([0,0]),u=project([1,0]),v=project([0,1]);
  return {sourceSize:size.slice(),displaySize,rotation:vertical?90:0,scale,left,top,right:left+width,bottom:top+height,project,sourceToPage:{origin,u:u.map((n,i)=>n-origin[i]),v:v.map((n,i)=>n-origin[i])}};
}
function railFor(chain,projection){
  if(projection.railOverrides)return projection.railOverrides[chain.axis];
  const p=chain.nodes.flatMap(n=>n.targets).map(t=>projection.project(t.point));
  const horizontalAxis=chain.axis===0?Math.abs(projection.sourceToPage.u[0])>.00001:Math.abs(projection.sourceToPage.v[0])>.00001;
  return horizontalAxis?(p.reduce((s,q)=>s+q[1],0)/p.length<(projection.top+projection.bottom)/2?'top':'bottom'):(p.reduce((s,q)=>s+q[0],0)/p.length<(projection.left+projection.right)/2?'left':'right');
}
function chainCounts(chains,projection){const n={left:0,right:0,top:0,bottom:0};for(const c of chains)n[railFor(c,projection)]++;return n;}
function shareCoincidentChains(chains,projection){
  const groups=new Map();for(const chain of chains){const key=JSON.stringify([chain.axis,chain.nodes.map(n=>n.position),railFor(chain,projection)]);if(!groups.has(key)){groups.set(key,{...chain,groups:[chain.group],nodes:chain.nodes.map(node=>({...node,targets:node.targets.slice()}))});continue;}const shared=groups.get(key);shared.groups.push(chain.group);shared.extent ||= chain.extent;shared.description=unique([shared.description,chain.description]).join(' · ');for(const [i,node]of chain.nodes.entries()){const seen=new Set(shared.nodes[i].targets.map(t=>JSON.stringify([t.number,t.point])));shared.nodes[i].targets.push(...node.targets.filter(t=>!seen.has(JSON.stringify([t.number,t.point]))));}}
  return [...groups.values()];
}
function viewChains(targets,size,axes,projection,settings){
  const displayedTargets=settings.holesInTable?targets.filter(target=>!target.sourcePoint):targets;
  const chains=shareCoincidentChains(productionPartPitchChains(displayedTargets,size,axes),projection);
  if(!settings.compact)return chains;
  // Keep one edge offset for coincident coordinates on each rail. Independent
  // ordinate dimensions never imply a pitch between unrelated hole rows.
  const offsets=new Map(),extents=[];
  for(const chain of chains){
    if(chain.extent){extents.push(chain);continue;}
    const rail=railFor(chain,projection);
    for(const node of chain.nodes){
      if(node.position===0||node.position===keyNumber(chain.size))continue;
      const key=JSON.stringify([rail,chain.axis,node.position]);
      if(!offsets.has(key))offsets.set(key,{...chain,key,rail,ordinate:true,nodes:[{...node,targets:[]}]});
      const selected=offsets.get(key).nodes[0].targets,seen=new Set(selected.map(target=>JSON.stringify([target.number,target.point])));
      selected.push(...node.targets.filter(target=>!seen.has(JSON.stringify([target.number,target.point]))));
    }
  }
  return [...extents,...[...offsets.values()].sort((a,b)=>a.nodes[0].position-b.nodes[0].position)];
}
function planGraph(record,classes,rect,font,settings,line=font*1.8+1){
  const [w,h,t]=record.drawing.dimensions,sides=selectedSides(record);
  const definitions=[...sides.faces,...sides.ends].map(side=>({side,targets:operationTargets(record,side,classes),size:viewSize(side,record.drawing.dimensions)}));
  for(const def of definitions){const p=baseProjection(def.size,0,0,1,{vertical:!face(def.side)&&['left','right'].includes(def.side),flipU:def.side==='right',flipV:def.side==='top'});if(!face(def.side)){const vertical=['left','right'].includes(def.side),displayLeft=sides.faces[0]==='B'?def.side==='right':def.side==='left';def.railOverrides=vertical?[displayLeft?'left':'right','bottom']:[def.side==='top'?'top':'bottom','right'];p.railOverrides=def.railOverrides;}def.chains=viewChains(def.targets,def.size,machiningAxes(def.side,record.drawing.dimensions,settings.axes),p,settings);def.counts=chainCounts(def.chains,p);}
  const primary=definitions[0],second=definitions.find(d=>face(d.side)&&d!==primary),faceCounts=primary.counts;
  // Physical end outlines have the same metric scale and registration as the
  // primary face; only their thickness direction occupies another strip.
  const leftDef=definitions.find(d=>d.side===(primary.side==='B'?'right':'left')),rightDef=definitions.find(d=>d.side===(primary.side==='B'?'left':'right')),bottomDef=definitions.find(d=>d.side==='bottom'),topDef=definitions.find(d=>d.side==='top');
  // The thickness dimensions of a vertical end leave the graph at its bottom;
  // those of a horizontal end leave it at its right. These rails are anchored
  // to the primary face's corner, even when no bottom/right end is present.
  // Reserve their real lane count as well as the face lanes before scaling.
  const cornerCounts={right:Math.max(faceCounts.right,topDef?.counts.right||0,bottomDef?.counts.right||0),bottom:Math.max(faceCounts.bottom,leftDef?.counts.bottom||0,rightDef?.counts.bottom||0)};
  const reserve={left:20+line*((leftDef?leftDef.counts.left:faceCounts.left)+2),right:20+line*((second?second.counts.right:rightDef?rightDef.counts.right:cornerCounts.right)+2),top:20+line*((topDef?topDef.counts.top:Math.max(faceCounts.top,second?.counts.top||0))+2),bottom:20+line*((bottomDef?bottomDef.counts.bottom:Math.max(cornerCounts.bottom,second?.counts.bottom||0))+2)};
  const gaps={left:leftDef?24+line*(faceCounts.left+2):0,right:rightDef?24+line*(cornerCounts.right+2):0,top:topDef?24+line*(faceCounts.top+2):0,bottom:bottomDef?24+line*(cornerCounts.bottom+2):0};
  if(second){reserve.top=Math.max(reserve.top,20+line*(second.counts.top+2));reserve.bottom=Math.max(reserve.bottom,20+line*(second.counts.bottom+2));}
  const between=second?24+line*(second.counts.left+2)+(rightDef?20+line*(rightDef.counts.right+2):line*(cornerCounts.right+2)):0;
  const sourceWidth=w*(second?2:1)+(leftDef?t:0)+(rightDef?t:0),sourceHeight=h+(topDef?t:0)+(bottomDef?t:0),fixedWidth=reserve.left+reserve.right+between+gaps.left+gaps.right,fixedHeight=reserve.top+reserve.bottom+gaps.top+gaps.bottom;
  const scale=Math.min((rect.w-fixedWidth)/sourceWidth,(rect.h-fixedHeight)/sourceHeight);
  if(!(scale>0))return null;
  const totalW=sourceWidth*scale+fixedWidth,totalH=sourceHeight*scale+fixedHeight,x=rect.x+(rect.w-totalW)/2,y=rect.y+(rect.h-totalH)/2;
  const left=x+reserve.left+(leftDef?t*scale+gaps.left:0),top=y+reserve.top+(topDef?t*scale+gaps.top:0);
  const out=[];
  for(const def of definitions){let p;
    if(face(def.side))p=baseProjection(def.size,def===primary?left:left+w*scale+(rightDef?t*scale+gaps.right:0)+between,top,scale);
    else if(def.side==='left'||def.side==='right'){
      const displayLeft=primary.side==='B'?def.side==='right':def.side==='left',edgeX=displayLeft?left-gaps.left-t*scale:left+w*scale+gaps.right;
      p=baseProjection(def.size,edgeX,top,scale,{vertical:true,flipU:def.side==='right',flipV:def.side==='right'});
    }else p=baseProjection(def.size,left,def.side==='top'?top-gaps.top-t*scale:top+h*scale+gaps.bottom,scale,{flipU:(def.side==='bottom')!==(primary.side==='B'),flipV:def.side==='bottom'});
    p.railOverrides=def.railOverrides;
    out.push({...def,projection:p,dimensionLaneStep:line});
  }
  return {views:out,scale,font,line,primarySide:primary.side,sourceWidth,sourceHeight,bounds:{left:x,top:y,right:x+totalW,bottom:y+totalH}};
}
// A positive scale alone is not a usable shop drawing: dimension lanes can
// consume almost the entire viewport. Keep small parts at least 1:10, and a
// large part's long side at least 180 points, before moving views to more paper.
function readableGraph(graph,record){
  const longest=Math.max(...record.drawing.dimensions.slice(0,2));
  return !!graph&&graph.scale>=Math.min(72/25.4/10,180/longest)-1e-8;
}
function preferRotatedGraph(normal,rotated,record){
  if(readableGraph(normal,record)!==readableGraph(rotated,record))return readableGraph(rotated,record);
  return !!rotated&&(!normal||rotated.scale>normal.scale*1.025);
}
function shouldCompareRotatedGraph(normal,record,settings){
  const [width,height]=record.drawing.dimensions;
  return height>=width*2||!['x','y','length'].includes(settings.axes)||!readableGraph(normal,record);
}
function singleViewGraph(record,classes,rect,font,side,selectedNumbers,settings){
  // projectPoint already gives each standalone side its own visible datum.
  // Registered end strips need alignment flips; independent views do not.
  const size=viewSize(side,record.drawing.dimensions),options={},line=font*1.8+1;
  const targets=operationTargets(record,side,classes).filter(target=>!selectedNumbers||selectedNumbers.has(target.number));
  const probe=baseProjection(size,0,0,1,options),chains=viewChains(targets,size,machiningAxes(side,record.drawing.dimensions,settings.axes),probe,settings),counts=chainCounts(chains,probe);
  const reserve=Object.fromEntries(Object.entries(counts).map(([side,count])=>[side,20+line*(count+2)]));
  const scale=Math.min((rect.w-reserve.left-reserve.right)/size[0],(rect.h-reserve.top-reserve.bottom)/size[1]);
  if(!(scale>0))return null;
  const width=size[0]*scale+reserve.left+reserve.right,height=size[1]*scale+reserve.top+reserve.bottom,x=rect.x+(rect.w-width)/2,y=rect.y+(rect.h-height)/2;
  const projection=baseProjection(size,x+reserve.left,y+reserve.top,scale,options);
  return {views:[{side,targets,size,chains,counts,projection}],scale,font,line,primarySide:side,sourceWidth:size[0],sourceHeight:size[1],bounds:{left:x,top:y,right:x+width,bottom:y+height}};
}
function drawingNotes(record,lengthOnly){
  const d=record.drawing,notes=[...partModuleLines({...record,quantity:1})],axis=longitudinalAxis(d.dimensions),coordinate=axisName(axis);
  const location=b=>lengthOnly&&b?'; '+coordinate+' '+mm(axis===0?b.x:b.y)+'–'+mm(axis===0?b.right:b.top):'';
  for(const [i,g]of(d.grooves||[]).entries()){const b=validPath(g.points)?machiningBounds(g.points):null;notes.push(`${g.label||'П'+(i+1)} ${machiningType(g)}; ${b?mm(b.width)+' × '+mm(b.height)+location(b):documentLabel('координаты не прочитаны')}; ${Number.isFinite(g.depth)?documentLabel('гл. ')+mm(g.depth):documentLabel('глубина не прочитана')}; ${(g.sides||[]).map(sideText).join('/')}; ${machiningRadii(g).map(r=>'R'+mm(r)).join('; ')} ${clean(g.name)}`);}
  for(const [i,c]of(d.cutouts||[]).entries()){if(record.hiddenCutoutDimensions?.has(c))continue;const b=validPath(c.points)?machiningBounds(c.points):null,circle=c.circle||(c.type==='circle'&&point(c.c)?{center:c.c,radius:c.radius}:null);notes.push(documentMessage`${c.label||'В'+(i+1)} Вырез ${circle?'Ø'+mm(circle.radius*2):b?mm(b.width)+' × '+mm(b.height):documentLabel('координаты не прочитаны')}${location(b)}; ${c.through?documentLabel('скв.'):documentLabel('гл. ')+mm(c.depth)}; ${c.side||'A/B'}; ${machiningRadii(c).map(r=>'R'+mm(r)).join('; ')} ${clean(documentCutoutName(c))}`);}
  for(const [i,c]of(d.contour||[]).entries())if(!record.hiddenCutoutDimensions?.has(c)&&(c.type==='arc'||c.type==='circle')){const r=c.type==='circle'?c.radius:point(c.a)&&point(c.c)?Math.hypot(c.a[0]-c.c[0],c.a[1]-c.c[1]):null;notes.push(documentMessage`${c.label||'К'+(i+1)} ${c.type==='circle'?'Ø'+mm(r*2):'R'+mm(r)}; центр ${lengthOnly?coordinate:'XY'} ${point(c.c)?lengthOnly?mm(c.c[axis]):c.c.map(mm).join('; '):documentLabel('не прочитан')}`);}
  for(const [i,c]of(d.clipPlanes||[]).entries()){
    const number='С'+(i+1),views=['A','B'].flatMap(side=>clipOperations(d,side).filter(clip=>clip.label===number).map(clip=>{const [a,b]=clip.points,angle=Math.atan2(Math.abs(b[1]-a[1]),Math.abs(b[0]-a[0]))*180/Math.PI;return documentMessage`${side}: ${lengthOnly?coordinate:'XY'} ${lengthOnly?mm(a[axis]):a.map(mm).join('; ')} → ${lengthOnly?mm(b[axis]):b.map(mm).join('; ')}; угол линии ${mm(angle)}°`;}));notes.push(documentMessage`${number} Срез. ${views.join(' / ')||documentLabel('Линия на пласти не определяется однозначно; см. сечение / вид стороны.')}`);
  }
  for(const [i,b]of(d.butts||[]).entries()){const edge=bandsInView(d,'A').find(e=>e.label==='Кр'+(i+1));notes.push(`КР${i+1} ${clean(b.material)||documentLabel('материал не прочитан')}; ${Number.isFinite(b.thickness)?mm(b.thickness)+documentLabel(' мм'):documentLabel('толщина не прочитана')}; A: ${documentLabel(edge?.location)||documentLabel('связь с контуром не прочитана')}`);}
  for(const h of record.holes||[])if(h.kind!=='hole')notes.push(`${holeNumber(h)}: ${clean(record.rows?.find(r=>r[0]===holeNumber(h))?.join(' · '))||documentLabel('Сверление не прочитано')}`);
  if((record.instances?.length||0)>1)for(const instance of record.instances)notes.push(`${partDrawingInstancePosition(instance)}: ${clean(instance.name)}${instance.moduleNumber||instance.moduleName?' · '+[instance.moduleNumber,instance.moduleName].filter(Boolean).map(clean).join(' '):''}`);
  if((record.quantity||1)===1&&record.name.length>100)notes.push(documentMessage`Наименование: ${record.name}`);
  for(const warning of unique([...(record.warnings||[]),...(record.holes||[]).flatMap(h=>h.notes||[])]))notes.push(warning);
  return notes;
}
function tablePlan(record,classes,width,font,settings){
  const lengthOnly=settings.axes==='length';
  const widths=(!settings.holeTable?[1]:lengthOnly?[.17,.14,.13,.14,.21,.21]:[.12,.12,.11,.12,.18,.18,.17]).map(v=>v*width);
  const leading=font*1.4+1,header=!settings.holeTable?[documentLabel('Обработки')]:lengthOnly?['№',documentLabel('Ст.'),'D','H',documentLabel('X от 0'),documentLabel('Y от 0')]:['№',documentLabel('Ст.'),'D','H','X','Y','Z'];
  const rows=[{kind:'header',cells:header,height:leading+2}];
  for(const group of classes){const ids=settings.holeTable?'':group.holes.flatMap(holeAliases).join(', ')+' · '+sideText(group.side)+' · ',text=documentMessage`${ids}${group.holes.length} отв. Ø${mm(group.diameter)}${group.through?documentLabel(' скв.'):' × '+mm(group.depth)}${group.sources.length?'; '+group.sources.join(' · '):''}`;const lines=wrap(text,width-4,font);rows.push({kind:'group',text,lines,height:lines.length*leading+2,group});
    if(!settings.holeTable)continue;
    // The table uses one part datum for every entry, even when the drawing mirrors side B.
    for(const hole of group.holes){const p=hole.entry||[],cells=[holeAliases(hole).join('/'),sideText(hole.side),mm(hole.diameter),hole.through?documentLabel('скв.'):mm(hole.depth),...(lengthOnly?[mm(p[0]),mm(p[1])]:p.map(mm))];const lines=cells.map((v,i)=>wrap(v,widths[i]-3,font));rows.push({kind:'hole',hole,cells,lines,height:Math.max(...lines.map(v=>v.length))*leading+1});}
  }
  for(const text of drawingNotes(record,lengthOnly)){const lines=wrap(text,width-4,font);rows.push({kind:'note',text,lines,height:lines.length*leading+2});}
  return {width,font,widths,leading,rows,height:rows.reduce((sum,row)=>sum+row.height,0)};
}
function drawTable(book,record,plan,x,y){
  const p=book.current;
  for(const row of plan.rows){
    book.line(x,y,x+plan.width,y,INK,.2);book.line(x,y,x,y+row.height,INK,.2);book.line(x+plan.width,y,x+plan.width,y+row.height,INK,.2);
    if(row.cells){let left=x;for(const [i,cell]of row.cells.entries()){if(i)book.line(left,y,left,y+row.height,INK,.18);for(const [j,text]of(row.lines?.[i]||[cell]).entries()){label(book,text,left+1.5,y+plan.font+1+j*plan.leading,plan.font,{bold:row.kind==='header',kind:'production-operation-table'});Object.assign(p.items.at(-1),{tableKind:'production-part-operations',tableColumn:i,tableCell:{left,right:left+plan.widths[i],top:y,bottom:y+row.height},operationNumber:row.hole?holeNumber(row.hole):undefined});}left+=plan.widths[i];}}
    else for(const [i,text]of row.lines.entries()){label(book,text,x+2,y+plan.font+1+i*plan.leading,plan.font,{bold:row.kind==='group',kind:'production-operation-table'});Object.assign(p.items.at(-1),{tableKind:'production-part-notes',tableCell:{left:x,right:x+plan.width,top:y,bottom:y+row.height}});}
    y+=row.height;
  }
  book.line(x,y,x+plan.width,y,INK,.2);p.productionOperationTable={x,y:y-plan.height,width:plan.width,height:plan.height,font:plan.font,rows:plan.rows.map(r=>({kind:r.kind,number:r.hole?holeNumber(r.hole):undefined,text:r.text,cells:r.cells}))};
}
function removeOverprintedLines(page,viewStart){
  const epsilon=1e-6,painted=new Map(),visible=new Map();
  const items=page.items.slice(viewStart);
  const strokes=items.filter(item=>item.kind==='line');
  // A band mark replaces the contour beneath it. A solid stroke also takes
  // precedence over a dashed guide along the same projected line.
  strokes.sort((a,b)=>Number(!!a.dash)-Number(!!b.dash)||b.width-a.width);
  for(const item of strokes){
    const {x1,y1,x2,y2}=item,length=Math.hypot(x2-x1,y2-y1);
    const fragments=[];
    visible.set(item,fragments);
    if(length<=epsilon)continue;
    let ux=(x2-x1)/length,uy=(y2-y1)/length;
    if(ux<-epsilon||Math.abs(ux)<=epsilon&&uy<0){ux=-ux;uy=-uy;}
    const key=[ux,uy,ux*y1-uy*x1].map(keyNumber).join(',');
    const origin=ux*x1+uy*y1,target=ux*x2+uy*y2;
    const start=Math.min(origin,target),end=Math.max(origin,target),covered=painted.get(key)||[];
    const keep=(from,to)=>{
      if(to-from<=epsilon)return;
      if(to-from>=length-epsilon){fragments.push(item);return;}
      const [first,last]=target>=origin?[from,to]:[to,from];
      fragments.push({...item,x1:x1+(first-origin)*ux,y1:y1+(first-origin)*uy,
        x2:x1+(last-origin)*ux,y2:y1+(last-origin)*uy});
    };
    let cursor=start;
    for(const [from,to] of covered){
      if(to<=cursor+epsilon)continue;
      if(from>=end-epsilon)break;
      keep(cursor,from);
      cursor=to;
    }
    keep(cursor,end);
    const intervals=[...covered,[start,end]].sort((a,b)=>a[0]-b[0]);
    const merged=[];
    for(const interval of intervals){
      const last=merged.at(-1);
      if(last&&interval[0]<=last[1]+epsilon)last[1]=Math.max(last[1],interval[1]);
      else merged.push(interval.slice());
    }
    painted.set(key,merged);
  }
  page.items.length=viewStart;
  for(const item of items)page.items.push(...(visible.get(item)??[item]));
}
function narrowEnd(side,box){
  // Below two rows of printed type there is no channel for annotations
  // between the two physical edges of the panel.
  return !face(side)&&Math.min(box.right-box.left,box.bottom-box.top)<13;
}
function dimensionSegment(book,pen,record,view,chain,a,b,value,rail,lane,font,from,to,targets,kind){
  const start=book.current.items.length;
  const p=view.projection,thin=narrowEnd(view.side,p),horizontal=rail==='top'||rail==='bottom',offset=(thin?16:10)+lane*(view.dimensionLaneStep??(font*1.8+1)),base=rail==='top'?p.top-offset:rail==='bottom'?p.bottom+offset:rail==='left'?p.left-offset:p.right+offset;
  const aa=horizontal?[a[0],base]:[base,a[1]],bb=horizontal?[b[0],base]:[base,b[1]];
  pen(aa,bb,INK,.22);
  for(const [src,dst]of[[a,aa],[b,bb]]){
    // On a thin end a solid witness from a bore to the far edge can hide
    // an entire row of centres. Keep the projected coordinate on the rail.
    let start=src;
    if(thin)start=horizontal?[src[0],rail==='top'?p.top-1:p.bottom+1]:[rail==='left'?p.left-1:p.right+1,src[1]];
    pen(start,dst,FINE,.18);pen([dst[0]-1.6,dst[1]+1.6],[dst[0]+1.6,dst[1]-1.6],INK,.25);
  }
  const text=mm(value),extent=partTextWidth(text,font),short=Math.hypot(aa[0]-bb[0],aa[1]-bb[1])<extent+2,stagger=short?(Math.round(to*100)%2?font*.9:-font*.15):0;
  const initial=horizontal?{x:(aa[0]+bb[0])/2-extent/2,y:base-2-stagger}:{x:base-2-stagger,y:(aa[1]+bb[1])/2+extent/2},angle=horizontal?0:90,oldBoxes=book.current.items.filter(i=>i.kind==='text').map(i=>partTextBox(i,.2));let placed=initial;
  if(thin)oldBoxes.push(p);
  const candidates=[];
  for(const normal of [0,-font*.75,font*.75,-font*1.5,font*1.5])for(const parallel of [0,-font*1.5,font*1.5,-font*3,font*3]){const candidate={text,size:font,angle,x:initial.x+(horizontal?parallel:normal),y:initial.y+(horizontal?normal:parallel)};if(!oldBoxes.some(box=>boxesOverlap(box,partTextBox(candidate,.2)))){placed=candidate;candidates.push(candidate);break;}if(candidates.length)break;}
  const dimensionIndex=book.current.machiningDimensions?.length??0;
  if(Math.abs(placed.x-initial.x)+Math.abs(placed.y-initial.y)>font){const center=horizontal?[placed.x+extent/2,placed.y+1]:[placed.x+1,placed.y-extent/2];pen(center,[(aa[0]+bb[0])/2,(aa[1]+bb[1])/2],FINE,.16);book.current.items.at(-1).dimensionLeader=dimensionIndex;}
  const item=label(book,text,placed.x,placed.y,font,{angle,kind:'dimension'});
  item.dimensionIndex=dimensionIndex;
  item.dimensionSegment=[aa,bb];
  tagPartDimension(book,start,view.side,[record.number,view.side,chain.key,from,to,dimensionIndex]);
  (book.current.machiningDimensions??=[]).push({partNumber:record.number,side:view.side,key:JSON.stringify([chain.key,from,to]),chainId:chain.key,axis:chain.axis===0?'x':'y',distance:value,chainFrom:from,chainTo:to,fromEdge:kind==='edge-to-center',kind,targets:targets.map(t=>({number:t.number,point:t.point})),box:partTextBox(item),manual:true,production:true});
}
function drawChains(book,pen,record,view,font){
  const p=view.projection,used={left:0,right:0,top:0,bottom:0},guides=[];
  for(const chain of view.chains){const rail=railFor(chain,p),lane=used[rail]++,crossCoordinate=chain.nodes[0].targets[0].point[1-chain.axis];let previous=0,previousPoint=chain.axis===0?[0,crossCoordinate]:[crossCoordinate,0];
    const nodes=chain.nodes.map(node=>({...node}));
    if(!chain.ordinate&&nodes.at(-1)?.position<chain.size-.0001)nodes.push({position:chain.size,targets:[]});
    for(const node of nodes){
      const cross=chain.extent?(node.targets[0]?.point||previousPoint)[1-chain.axis]:crossCoordinate;
      const currentPoint=chain.axis===0?[node.position,cross]:[cross,node.position],distance=node.position-previous;
      const targets=node.targets.length?node.targets:chain.nodes.at(-1).targets;
      if(distance>.0001)dimensionSegment(book,pen,record,view,chain,p.project(previousPoint),p.project(currentPoint),distance,rail,lane,font,previous,node.position,targets,previous===0?'edge-to-center':node.targets.length?'center-to-center':'center-to-edge');
      if(chain.ordinate&&node.targets.length>1){
        const offsets=node.targets.map(target=>p.project(target.point)[rail==='left'||rail==='right'?0:1]),near=Math.min(...offsets),far=Math.max(...offsets);
        if(far-near>.0001){
          const [x,y]=p.project(currentPoint);
          guides.push(rail==='left'||rail==='right'?[[near,y],[far,y]]:[[x,near],[x,far]]);
        }
      }
      previous=node.position;previousPoint=currentPoint;
    }
    (book.current.productionChains??=[]).push({partNumber:record.number,side:view.side,key:chain.key,group:chain.group,axis:chain.axis===0?'x':'y',nodes:chain.nodes.map(n=>({position:n.position,targets:n.targets.map(t=>({number:t.number,numbers:t.numbers,point:t.point}))})),rail});
  }
  return guides;
}
function drawOverall(book,pen,record,view,font){
  const p=view.projection,size=p.sourceSize;
  for(const axis of [0,1]){
    const a=p.project([0,0]),b=p.project(axis===0?[size[0],0]:[0,size[1]]),horizontal=Math.abs(a[1]-b[1])<1e-6,rail=p.railOverrides?.[axis]||(horizontal?'bottom':'left'),used=view.chains.filter(c=>railFor(c,p)===rail).length;
    dimensionSegment(book,pen,record,view,{key:'overall-'+axis,axis},a,b,size[axis],rail,used+1,font,0,size[axis],[],'overall');
  }
}
function drawViewDimensions(book,record,view,font,viewStart){
  const pen=(a,b,color,width,dash)=>{
    book.line(...a,...b,color,width,dash);
    book.current.items.at(-1).annotationKind='dimension-line';
  };
  const guides=drawChains(book,pen,record,view,font);
  drawOverall(book,pen,record,view,font);
  for(const [a,b] of guides)pen(a,b,FINE,.18,true);
  removeOverprintedLines(book.current,viewStart);
}
function rotateGraphDrawing(page,start,rect){
  const transform=([x,y])=>[rect.x+rect.w-(y-rect.y),rect.y+(x-rect.x)],boxTransform=box=>{const corners=[[box.left,box.top],[box.right,box.top],[box.right,box.bottom],[box.left,box.bottom]].map(transform);return {left:Math.min(...corners.map(p=>p[0])),right:Math.max(...corners.map(p=>p[0])),top:Math.min(...corners.map(p=>p[1])),bottom:Math.max(...corners.map(p=>p[1]))};};
  for(const item of page.items.slice(start)){
    if(item.kind==='line'){const a=transform([item.x1,item.y1]),b=transform([item.x2,item.y2]);[item.x1,item.y1]=a;[item.x2,item.y2]=b;}
    else if(item.kind==='text'){
      const box=boxTransform(partTextBox(item,0)),center=[(box.left+box.right)/2,(box.top+box.bottom)/2],extent=partTextWidth(item.text,item.size),angle=item.annotationKind==='dimension'?((item.angle||0)+90)%180:0;
      item.angle=angle;item.x=angle===90?center[0]+item.size*.325:center[0]-extent/2;item.y=angle===90?center[1]+extent/2:center[1]+item.size*.325;
      if(item.dimensionSegment)item.dimensionSegment=item.dimensionSegment.map(transform);
      if(item.holeLabelAnchor)item.holeLabelAnchor=transform(item.holeLabelAnchor);
    }
  }
  for(const view of page.partViews||[]){view.box=boxTransform(view.box);view.displaySize=view.displaySize.slice().reverse();view.rotation=(view.rotation+90)%360;const m=view.sourceToPage,origin=transform(m.origin),u=transform(m.origin.map((v,i)=>v+m.u[i])),v=transform(m.origin.map((n,i)=>n+m.v[i]));view.sourceToPage={origin,u:u.map((n,i)=>n-origin[i]),v:v.map((n,i)=>n-origin[i])};}
  for(const projection of page.machiningProjections||[]){if(projection.center)projection.center=transform(projection.center);if(projection.points)projection.points=projection.points.map(transform);}
  for(const dimension of page.machiningDimensions||[])dimension.box=boxTransform(dimension.box);
  const rails={left:'top',top:'right',right:'bottom',bottom:'left'};
  for(const chain of page.productionChains||[])chain.rail=rails[chain.rail];
  if(page.productionGraph)page.productionGraph.bounds=boxTransform(page.productionGraph.bounds);
}
function enlargeDimensionLabels(texts,dimensions,lines,rect,protectedEnds,sizes=()=>[10,9,8,7,6,5],enlarged=new Set()){
  const padding=.45,boxes=new Map(texts.map(item=>[item,partTextBox(item,padding)]));
  const inside=box=>box.left>=rect.x&&box.right<=rect.x+rect.w&&box.top>=rect.y&&box.bottom<=rect.y+rect.h;
  const segments=lines.map(item=>({line:[[item.x1,item.y1],[item.x2,item.y2]],owner:item.dimensionLeader}));
  for(const item of dimensions){
    const others=[...boxes.entries()].filter(([text])=>text!==item).map(([,box])=>box);
    const vertical=Math.abs(item.angle||0)%180===90;
    const [a,b]=item.dimensionSegment,axis=vertical?1:0,rail=a[1-axis],middle=(a[axis]+b[axis])/2;
    const current=boxes.get(item),normal=vertical?(current.left+current.right)/2:(current.top+current.bottom)/2;
    const preferred=normal<rail?-1:1,low=Math.min(a[axis],b[axis]),high=Math.max(a[axis],b[axis]);
    const obstacles=segments.filter(segment=>segment.owner!==item.dimensionIndex&&!enlarged.has(segment.owner));
    sizes:for(const size of sizes(item)){
      if(size<=item.size)break;
      const half=partTextWidth(item.text,size)/2;
      for(const side of [preferred,-preferred])for(const gap of [1,2,3])for(const shift of [0,-2,2,-4,4,-7,7]){
        const center=middle+shift;
        if(center<low||center>high)continue;
        const baseline=side<0?rail-gap-size*.28:rail+gap+size*.93;
        const candidate={...item,size,x:vertical?baseline:center-half,y:vertical?center+half:baseline};
        const box=partTextBox(candidate,padding);
        if(!inside(box)||protectedEnds.some(end=>boxesOverlap(end,box))||others.some(other=>boxesOverlap(other,box))||obstacles.some(({line})=>segmentHitsBox(line,box)))continue;
        Object.assign(item,candidate);
        boxes.set(item,box);
        enlarged.add(item.dimensionIndex);
        break sizes;
      }
    }
  }
  return enlarged;
}
function bridgeDimensionRails(points,rails,anchor){
  const [[x,y],[endX,endY]]=points,dx=endX-x,dy=endY-y,length=Math.hypot(dx,dy);
  const gaps=[];
  for(const rail of rails){
    if(!leaderSegmentsCross(points,rail,anchor))continue;
    const [[u,v],[railX,railY]]=rail,sx=railX-u,sy=railY-v,den=dx*sy-dy*sx;
    if(Math.abs(den)<1e-8)return null;
    const distance=((u-x)*sy-(v-y)*sx)/den*length;
    if(distance<1.8||distance>length-1.8)return null;
    gaps.push([distance-1,distance+1]);
  }
  if(!gaps.length)return [points];
  const at=distance=>[x+dx*distance/length,y+dy*distance/length];
  const parts=[];
  let start=0;
  for(const [low,high] of gaps.sort(([a],[b])=>a-b)){
    if(low-start>1)parts.push([at(start),at(low)]);
    start=Math.max(start,high);
  }
  if(length-start>1)parts.push([at(start),points[1]]);
  return parts.reduce((sum,[a,b])=>sum+Math.hypot(a[0]-b[0],a[1]-b[1]),0)>length/2?parts:null;
}
function callOutCrowdedDimensions(texts,dimensions,lines,rect,scale,enlarged,protectedEnds){
  const boxes=new Map(texts.map(item=>[item,partTextBox(item,.45)])),leaders=[];
  const segments=lines.map(item=>({points:[[item.x1,item.y1],[item.x2,item.y2]],owner:item.dimensionLeader,rail:item.annotationKind==='dimension-line'}));
  const gaps=[4,7,11,17,25,36,50,68],shifts=[0,6,-6,12,-12,20,-20,30,-30,44,-44,60,-60];
  const ordered=dimensions.slice().sort((a,b)=>a.size-b.size);
  for(const item of ordered){
    if(item.size>=8*scale&&!protectedEnds.some(end=>boxesOverlap(end,boxes.get(item))))continue;
    const [a,b]=item.dimensionSegment,from=a.map((coord,i)=>(coord+b[i])/2);
    const axis=Math.abs(a[0]-b[0])>=Math.abs(a[1]-b[1])?0:1,cross=1-axis,rail=from[cross];
    const reach=74+partTextWidth(item.text,9*scale);
    const vicinity={left:from[0]-reach,right:from[0]+reach,top:from[1]-reach,bottom:from[1]+reach};
    const others=[...boxes].filter(([text,box])=>text!==item&&boxesOverlap(box,vicinity)).map(([,box])=>box);
    const obstacles=segments.filter(({points,owner})=>owner!==item.dimensionIndex&&!enlarged.has(owner)&&segmentHitsBox(points,vicinity));
    const rails=obstacles.filter(segment=>segment.rail).map(({points})=>points);
    const strokes=obstacles.filter(segment=>!segment.rail).map(({points})=>points);
    const clear=box=>!protectedEnds.some(end=>boxesOverlap(box,end))&&!others.some(other=>boxesOverlap(box,other))&&!obstacles.some(({points})=>segmentHitsBox(points,box));
    const current=boxes.get(item),alreadyClear=clear(current);
    const anchors=[.5,.35,.65,.2,.8].map(fraction=>a.map((value,i)=>value+(b[i]-value)*fraction))
      .filter(anchor=>!others.some(({left,right,top,bottom})=>anchor[0]>=left&&anchor[0]<=right&&anchor[1]>=top&&anchor[1]<=bottom));
    if(!anchors.length)continue;
    const preferred=(cross===0?(current.left+current.right)/2:(current.top+current.bottom)/2)<rail?-1:1;
    const sizes=unique([9*scale,8*scale,7*scale,6*scale,item.size]);
    fit:for(const size of sizes){
      if(size<item.size||size===item.size&&alreadyClear)continue;
      const half=partTextWidth(item.text,size)/2;
      // Bound the route search for a dense part; skip blocked positions before
      // spending the route budget.
      let tested=0;
      positions:for(const gap of gaps)for(const side of [preferred,-preferred])for(const shift of shifts){
        const center=from.slice();
        center[axis]+=shift;
        center[cross]+=side*(gap+(cross===0?half:size*.605));
        const candidate={...item,size,x:center[0]-half,y:center[1]+size*.325,angle:0};
        const box=partTextBox(candidate,.65);
        if(box.left<rect.x||box.right>rect.x+rect.w||box.top<rect.y||box.bottom>rect.y+rect.h||!clear(box))continue;
        if(tested++>=30)break positions;
        for(const anchor of anchors){
          const end=[Math.max(box.left,Math.min(anchor[0],box.right)),Math.max(box.top,Math.min(anchor[1],box.bottom))];
          const elbow=anchor.slice();elbow[cross]=end[cross];
          const routes=[[[anchor,end]],[[anchor,elbow],[elbow,end]].filter(([first,last])=>Math.hypot(first[0]-last[0],first[1]-last[1])>.1)];
          for(const parts of routes){
            if(parts.some(points=>protectedEnds.some(end=>segmentHitsBox(points,end))||others.some(other=>segmentHitsBox(points,other))||strokes.some(line=>leaderSegmentsCross(points,line,anchor))))continue;
            const bridged=parts.map(points=>bridgeDimensionRails(points,rails,anchor));
            if(bridged.some(part=>!part))continue;
            Object.assign(item,candidate);boxes.set(item,box);
            enlarged.add(item.dimensionIndex);
            for(const points of bridged.flat()){
              segments.push({points});
              leaders.push({points,index:item.dimensionIndex});
            }
            break fit;
          }
        }
      }
    }
  }
  return leaders;
}
function enlargeOperationLabels(texts,lines,rect,scale){
  const kinds=new Set(['operation-label','radius','band-index','hinge-center']);
  const boxes=new Map(texts.map(item=>[item,partTextBox(item,.45)]));
  for(const item of texts){
    if(!kinds.has(item.annotationKind))continue;
    const others=[...boxes].filter(([text])=>text!==item).map(([,box])=>box);
    const isOwnLeader=line=>line.annotationKind==='index-leader'&&line.x2===item.x&&line.y2===item.y;
    const shifts=lines.some(isOwnLeader)?[[0,0]]:[[0,0],[0,-2],[2,0],[-2,0],[0,2],[2,-2],[0,-4],[4,0],[-4,0],[0,4],[4,-4],[0,-6],[6,0]];
    const obstacles=lines.filter(line=>!isOwnLeader(line)).map(({x1,y1,x2,y2})=>[[x1,y1],[x2,y2]]);
    sizes:for(const factor of [scale,1+(scale-1)/2])for(const [dx,dy]of shifts){
      const candidate={...item,x:item.x+dx,y:item.y+dy,size:item.size*factor};
      const box=partTextBox(candidate,.45);
      if(box.left<rect.x||box.right>rect.x+rect.w||box.top<rect.y||box.bottom>rect.y+rect.h||
        others.some(other=>boxesOverlap(other,box))||obstacles.some(line=>segmentHitsBox(line,box)))continue;
      Object.assign(item,candidate);boxes.set(item,box);break sizes;
    }
  }
}

function placeReadableHoleLabels(book,texts,lines,rect,scale,indexLeaders,protectedEnds){
  const holes=texts.filter(item=>item.annotationKind==='hole-index');
  const removed=new Set(),added=[];
  if(!holes.length)return {removed,added};
  const boxes=new Map(texts.map(item=>[item,partTextBox(item,.45)]));
  const segments=lines.map(item=>({item,points:[[item.x1,item.y1],[item.x2,item.y2]]}));
  const leaders=new Map(indexLeaders);
  // Set our print sizes independently of how much the view had to shrink.
  // Lock in the 115% fit before attempting 130%, so extra size cannot undo it.
  const sizes=[unique([6.5*Math.min(scale,1.15),6.5,5.5,4.8])];
  if(scale===1.3)sizes.push([6.5*scale,8]);
  for(const attempt of sizes)for(const item of holes){
    const [x,y]=item.holeLabelAnchor,radius=item.holeLabelRadius,leader=leaders.get(item);
    const reach=radius+34+partTextWidth(item.text,attempt[0]);
    const obstacles=segments.filter(entry=>entry.item!==leader&&!removed.has(entry.item)&&segmentHitsBox(entry.points,{left:x-reach,right:x+reach,top:y-reach,bottom:y+reach}));
    const otherBoxes=[...boxes].filter(([other])=>other!==item).map(([,box])=>box);
    const preferredX=item.x>=x?1:-1,preferredY=item.y<=y?-1:1;
    const positions=[[preferredX,preferredY],[0,preferredY],[-preferredX,preferredY],[preferredX,0],[-preferredX,0],[preferredX,-preferredY],[0,-preferredY],[-preferredX,-preferredY]];
    fit:for(const size of attempt){
      if(size<=item.size)continue;
      const width=partTextWidth(item.text,size);
      for(const gap of [2,4,6,9,13,18,23])for(const [horizontal,vertical] of positions){
        const candidate={...item,size,x:x+horizontal*(radius+gap+width/2)-width/2,y:y+vertical*(radius+gap+size*.605)+size*.325};
        const box=partTextBox(candidate,.45);
        if(box.left<rect.x||box.right>rect.x+rect.w||box.top<rect.y||box.bottom>rect.y+rect.h||
          protectedEnds.some(end=>boxesOverlap(box,end))||otherBoxes.some(other=>boxesOverlap(box,other))||obstacles.some(({points})=>segmentHitsBox(points,box)))continue;
        const end=[Math.max(box.left,Math.min(x,box.right)),Math.max(box.top,Math.min(y,box.bottom))];
        const dx=end[0]-x,dy=end[1]-y,distance=Math.hypot(dx,dy);
        let replacement=null;
        if(distance-radius>6){
          const from=radius+.35,segment=[[x+dx*from/distance,y+dy*from/distance],end];
          if(otherBoxes.some(other=>segmentHitsBox(segment,other))||obstacles.some(({points})=>leaderSegmentsCross(segment,points)))continue;
          book.line(...segment[0],...segment[1],FINE,.18);
          replacement=book.current.items.at(-1);
          Object.assign(replacement,{annotationKind:'index-leader',operationNumber:item.operationNumber,projectionSide:item.projectionSide});
          added.push(replacement);segments.push({item:replacement,points:segment});
        }
        if(leader)removed.add(leader);
        leaders.set(item,replacement);
        Object.assign(item,candidate);boxes.set(item,box);
        break fit;
      }
    }
  }
  return {removed,added:added.filter(line=>!removed.has(line))};
}

function liftDimensionLabels(book,start,rect,fontScale,indexLeaders){
  const page=book.current,area=page.content;
  const tail=page.items.slice(start),texts=tail.filter(item=>item.kind==='text');
  for(const item of texts){const b=partTextBox(item,.3),dx=b.left<area.x?area.x-b.left:b.right>area.x+area.width?area.x+area.width-b.right:0,dy=b.top<area.y?area.y-b.top:b.bottom>area.bottom?area.bottom-b.bottom:0;item.x+=dx;item.y+=dy;}
  const labels=texts.filter(item=>item.annotationKind==='dimension');
  const lines=tail.filter(item=>item.kind==='line');
  const protectedEnds=(page.partViews||[]).filter(view=>narrowEnd(view.side,view.box)).map(view=>view.box);
  const enlarged=enlargeDimensionLabels(texts,labels,lines,rect,protectedEnds);
  const visibleLines=lines.filter(item=>!enlarged.has(item.dimensionLeader));
  const holeLeaders=placeReadableHoleLabels(book,texts,visibleLines,rect,fontScale,indexLeaders,protectedEnds);
  if(fontScale>1){
    // Preserve the standard layout when adjacent dimensions are too dense to enlarge.
    const drawingLines=[...visibleLines.filter(item=>!holeLeaders.removed.has(item)),...holeLeaders.added];
    enlargeDimensionLabels(texts,labels,drawingLines,rect,protectedEnds,item=>[item.size*fontScale,item.size*(1+(fontScale-1)/2)],enlarged);
    enlargeOperationLabels(texts,drawingLines.filter(item=>!enlarged.has(item.dimensionLeader)),rect,fontScale);
  }
  const dimensionCallouts=callOutCrowdedDimensions(texts,labels,[...lines.filter(item=>!holeLeaders.removed.has(item)),...holeLeaders.added],rect,fontScale,enlarged,protectedEnds);
  page.items.splice(start);
  page.items.push(...tail.filter(item=>!labels.includes(item)&&!enlarged.has(item.dimensionLeader)&&!holeLeaders.removed.has(item)),...holeLeaders.added);
  for(const {points:[a,b],index} of dimensionCallouts){
    book.line(...a,...b,FINE,.22);
    Object.assign(page.items.at(-1),{annotationKind:'dimension-callout',dimensionCallout:index});
  }
  const dimensions=page.machiningDimensions?.slice(-labels.length);
  for(const [i,item]of labels.entries())if(dimensions?.[i])dimensions[i].box=partTextBox(item);
  for(const item of labels){const box=partTextBox(item,.4);book.rect(box.left,box.top,box.right-box.left,box.bottom-box.top,'#ffffff','#ffffff');book.current.items.at(-1).annotationKind='dimension-clearance';book.current.items.push(item);}
}
function separateGraphAnnotations(book,start){
  const leaders=new Map();
  const page=book.current,area=page.content,texts=page.items.slice(start).filter(item=>item.kind==='text'),movable=texts.filter(item=>['band-index','operation-label','hole-index'].includes(item.annotationKind));
  for(const item of movable){const others=texts.filter(other=>other!==item),initial={x:item.x,y:item.y},b=partTextBox(item,.2);if(!others.some(other=>boxesOverlap(b,partTextBox(other,.2))))continue;
    let placed=false;
    for(const radius of [3,6,10,15,22,30]){for(const [dx,dy]of[[radius,0],[-radius,0],[0,-radius],[0,radius],[radius,-radius],[-radius,radius],[radius,radius],[-radius,-radius]]){const candidate={...item,x:initial.x+dx,y:initial.y+dy},box=partTextBox(candidate,.2);if(box.left<area.x||box.right>area.x+area.width||box.top<area.y||box.bottom>area.bottom||others.some(other=>boxesOverlap(box,partTextBox(other,.2))))continue;item.x=candidate.x;item.y=candidate.y;placed=true;break;}if(placed)break;}
    if(placed){
      book.line(initial.x,initial.y,item.x,item.y,FINE,.15);
      const leader=book.current.items.at(-1);leader.annotationKind='index-leader';leaders.set(item,leader);
    }
  }
  return leaders;
}
function placeViewLabels(page,start,rect,views){
  const items=page.items.slice(start),texts=items.filter(item=>item.kind==='text');
  const segments=items.filter(item=>item.kind==='line').map(item=>[[item.x1,item.y1],[item.x2,item.y2]]);
  for(const item of texts.filter(text=>text.annotationKind==='view-label')){
    const view=views.find(view=>view.side===item.projectionSide);
    if(!view)continue;
    const {left,right,top,bottom}=view.box,width=partTextWidth(item.text,item.size);
    const first=Math.min(left+4,rect.x+rect.w-width-2),last=Math.max(first,right-width-4),run=last-first;
    const columns=unique([first,first+Math.min(12,run),first+Math.min(24,run),first+run*.25,first+run*.5,first+run*.75,last,(left+right-width)/2,right-width,left-width-3,right+3]);
    const others=texts.filter(other=>other!==item).map(other=>partTextBox(other,.4));
    fit:for(const gap of [4,7,12,18,25,32,42,56,72])for(const y of [top-gap,bottom+item.size+gap])for(const x of columns){
      const box=partTextBox({...item,x,y},.65);
      if(box.left<rect.x||box.right>rect.x+rect.w||box.top<rect.y||box.bottom>rect.y+rect.h||
        views.some(other=>boxesOverlap(box,other.box))||others.some(other=>boxesOverlap(box,other))||segments.some(segment=>segmentHitsBox(segment,box)))continue;
      item.x=x;item.y=y;
      break fit;
    }
  }
}
function continuationPage(book,record,title,section='part-native-views'){
  const {longitudinalAxis,includeHoleTable}=book.current;
  const page=book.page(`${record.number} · ${record.name} · ${title}`,section,{width:842,height:595,moduleNumber:(record.moduleNumbers||[record.moduleNumber]).filter(Boolean).join(', '),quantity:record.quantity||1});
  Object.assign(page,{productionRecord:record,partNumber:record.number,partNumbers:record.numbers||[record.number],partRecords:[],productionPartDrawing:true,productionContinuation:true,viewMode:'normal',includeHoleTable});partSheetHeading(book,record,page);
  if(longitudinalAxis)lengthHeading(book,page,record.kind==='frame'?[record.frame.width,record.frame.height]:record.drawing.dimensions);
  return page;
}
function partSheetHeading(book,record,page){
  const area=page.content;let y=area.y+10;book.area='header';
  const groupTitle=partDrawingGroupTitle(record);
  if(groupTitle){
    const lines=wrap(groupTitle,area.width,9);
    for(const text of lines.slice(0,2)){label(book,text,area.x,y,9,{bold:true,kind:'part-sheet-title'});y+=11;}
    if(lines.length>2){label(book,documentLabel('Все позиции — в таблице состава детали.'),area.x,y,7,{kind:'part-sheet-title'});y+=9;}
  }
  const names=wrap(documentMessage`${record.number} · ${record.name} · ${record.quantity||1} шт.`,area.width,9);
  for(const text of names.slice(0,2)){label(book,text,area.x,y,9,{bold:!groupTitle,kind:'part-sheet-title'});y+=11;}
  if(names.length>2){label(book,documentLabel('Полное наименование — в таблице обработок.'),area.x,y,7,{kind:'part-sheet-title'});y+=9;}
  const lines=partModuleLines({...record,quantity:1}).flatMap(text=>wrap(text,area.width,7));
  for(const text of lines.slice(0,2)){label(book,text,area.x,y,7,{kind:'part-module-name'});y+=9;}
  if(lines.length>2){label(book,documentLabel('Все модули и позиции — в таблице состава детали.'),area.x,y,7,{kind:'part-module-name'});y+=9;}
  page.primaryModule=record.primaryModule;page.moduleMemberships=record.moduleMemberships;
  area.y=y+4;area.height=area.bottom-area.y;book.area='content';
}
function paginateOperationTable(book,record,plan){
  const header=plan.rows.find(row=>row.kind==='header'),pending=plan.rows.filter(row=>row!==header).slice();
  while(pending.length){const page=continuationPage(book,record,documentLabel('таблица обработок · продолжение'),'part-compact-table'),area=page.content,rows=[header],limit=area.height;let used=header.height;
    while(pending.length){let row=pending[0];if(used+row.height<=limit){rows.push(pending.shift());used+=row.height;continue;}
      if(rows.length>1)break;
      const count=Math.max(1,Math.floor((limit-used-2)/plan.leading));
      if(row.cells){const lines=row.lines||row.cells.map(cell=>[cell]),take=lines.map(values=>values.slice(0,count)),rest=lines.map(values=>values.slice(count));rows.push({...row,lines:take,height:Math.max(...take.map(v=>v.length))*plan.leading+2});if(rest.some(v=>v.length))pending[0]={...row,lines:rest,height:Math.max(...rest.map(v=>v.length))*plan.leading+2};else pending.shift();}
      else {rows.push({...row,lines:row.lines.slice(0,count),height:count*plan.leading+2});if(row.lines.length>count)pending[0]={...row,lines:row.lines.slice(count),height:(row.lines.length-count)*plan.leading+2};else pending.shift();}break;
    }
    const chunk={...plan,width:area.width,widths:plan.widths.map(w=>w/plan.width*area.width),rows,height:rows.reduce((sum,row)=>sum+row.height,0)};drawTable(book,record,chunk,area.x,area.y);
  }
}
function renderGraph(book,record,graph,rect,font,turned,options={}){
  const page=book.current;page.productionGraph={scale:graph.scale,font,primarySide:graph.primarySide,bounds:graph.bounds,wholeGraphRotation:turned?90:0};const start=page.items.length;
  for(const view of graph.views)drawPanelView(book,record,view,font,options);
  if(turned)rotateGraphDrawing(page,start,rect);
  // View names describe the final sheet direction, while all coordinate data
  // keeps the exact source-to-page affine mapping.
  for(const item of page.items.slice(start).filter(item=>item.annotationKind==='view-label')){const view=page.partViews.find(view=>view.side===item.projectionSide);if(view){item.angle=0;item.x=view.box.left;item.y=view.box.top-4;}}
  const indexLeaders=separateGraphAnnotations(book,start);
  placeViewLabels(page,start,rect,page.partViews);
  liftDimensionLabels(book,start,rect,options.fontScale,indexLeaders);
}
function graphLayout(record,classes,rect,font,settings){
  const turnedRect={...rect,w:rect.h,h:rect.w};
  const normal=planGraph(record,classes,rect,font,settings);
  const turned=shouldCompareRotatedGraph(normal,record,settings)?planGraph(record,classes,turnedRect,font,settings):null;
  const rotated=preferRotatedGraph(normal,turned,record);
  const graph=rotated?turned:normal;
  // Only expand dense rails on an already usable sheet and keep the view at
  // essentially the same scale. The original graph remains the fallback.
  if(font>5.64||!readableGraph(graph,record)||!graph.views.some(view=>view.chains.length>=3))return {graph,rotated};
  const spaced=planGraph(record,classes,rotated?turnedRect:rect,font,settings,12.5);
  return {graph:readableGraph(spaced,record)&&spaced.scale>=graph.scale*.97?spaced:graph,rotated};
}
function compactGraphFallback(record,classes,rect,font,settings){
  if(!settings.compact||!settings.holeTable||['length','none'].includes(settings.axes)||!classes.length)return null;
  const layout=graphLayout(record,classes,rect,font,{...settings,holesInTable:true});
  return readableGraph(layout.graph,record)?layout:null;
}
function noteCompactGraph(book,rect){
  label(book,documentLabel('Привязки сверлений вынесены в таблицу.'),rect.x+2,rect.y+2,6.5,{kind:'compact-coordinate-note'});
}
function exceptionalPanelPages(book,record,classes,table,settings){
  let page=book.current,area=page.content,rect={x:area.x+2,y:area.y+8,w:area.width-4,h:area.height-16};
  const font=4.32,layout=graphLayout(record,classes,rect,font,settings);
  const compact=readableGraph(layout.graph,record)?null:compactGraphFallback(record,classes,rect,font,settings);
  if(compact){renderGraph(book,record,compact.graph,rect,font,compact.rotated,settings);noteCompactGraph(book,rect);}
  else if(readableGraph(layout.graph,record))renderGraph(book,record,layout.graph,rect,font,layout.rotated,settings);
  else {
    const sides=selectedSides(record);let first=true;
    const drawSide=(side,selectedNumbers)=>{
      const currentRect={x:area.x+2,y:area.y+8,w:area.width-4,h:area.height-16},font=4.92;
      const normal=singleViewGraph(record,classes,currentRect,font,side,selectedNumbers,settings);
      const turned=shouldCompareRotatedGraph(normal,record,settings)?singleViewGraph(record,classes,{...currentRect,w:currentRect.h,h:currentRect.w},font,side,selectedNumbers,settings):null;
      const rotate=preferRotatedGraph(normal,turned,record),graph=rotate?turned:normal;
      if(!readableGraph(graph,record)){
        const numbers=selectedNumbers?[...selectedNumbers]:unique(operationTargets(record,side,classes).map(target=>target.number));
        if(numbers.length<=1)throw Error(documentMessage`${record.number}: вид ${sideText(side)} не помещается в читаемом масштабе.`);
        const middle=Math.ceil(numbers.length/2);drawSide(side,new Set(numbers.slice(0,middle)));drawSide(side,new Set(numbers.slice(middle)));return;
      }
      if(!first){page=continuationPage(book,record,documentMessage`${face(side)?documentLabel('пласть'):documentLabel('торец')} ${sideText(side)} · привязки обработок`,'part-native-views');area=page.content;}first=false;
      renderGraph(book,record,graph,currentRect,font,rotate,{selectedNumbers,fontScale:settings.fontScale});
      page.productionGraph.separateView=true;
    };
    for(const side of [...sides.faces,...sides.ends])drawSide(side);
  }
  paginateOperationTable(book,record,table);
}
function onPlane(point3,side,size){const a=side==='left'?0:side==='right'?size[0]:side==='bottom'?0:size[1],index=side==='left'||side==='right'?0:1;return Math.abs(point3[index]-a)<EPS;}
function drawPanelView(book,record,view,font,{selectedNumbers,showIndices=true}={}){
  const d=record.drawing,p=view.projection,size=d.dimensions,side=view.side,start=book.current.items.length,outline=[];
  const machinedEnd=pocketEndOutline(d,side);
  if(face(side))outline.push(...faceLoops(d,side));
  else if(machinedEnd.length)outline.push(...machinedEnd);
  else for(let i=0;i+1<(d.sideOutline||[]).length;i+=2){const a=d.sideOutline[i],b=d.sideOutline[i+1];if(point(a,3)&&point(b,3)&&onPlane(a,side,size)&&onPlane(b,side,size))outline.push([projectPoint(a,side,size),projectPoint(b,side,size)]);}
  if(!outline.length)outline.push(rectangle(...viewSize(side,size)));
  for(const points of outline)stroke(book,points.map(p.project),{closed:face(side)||points.length>2,width:.6});
  if(face(side)&&d.pocketSection){
    const marks=pocketSectionTrace(d,side).map(p.project);
    stroke(book,marks,{dash:true,width:.35,kind:'section-plane',side});
    const dx=marks[1][0]-marks[0][0],dy=marks[1][1]-marks[0][1],length=Math.hypot(dx,dy);
    if(length>0)for(const [i,[x,y]] of marks.entries()){
      const inset=(i?-1:1)*Math.min(12,length/4);
      label(book,'А',x+(dx*inset-dy*8)/length,y+(dy*inset+dx*8)/length,7,{kind:'section-mark',side});
    }
  }
  label(book,face(side)?documentLabel('Пласть ')+side:documentLabel('Торец ')+sideText(side),p.left,p.top-4,font,{kind:'view-label',side});
  const occupied=[];
  for(const h of record.holes||[]){
    if(h.kind!=='hole'||selectedNumbers&&!selectedNumbers.has(holeNumber(h))||!h.knownSide||!h.axial||!holeInView(h,side)||h.side!==side&&!point(h.exit,3))continue;
    const sourcePoint=(h.side===side?h.entry:h.exit).slice(),projected=holePoint(h,side,size),center=p.project(projected);
    const radius=h.diameter*p.scale/2,crossRadius=Math.min(2,Math.max(.7,radius+1));
    ring(book,center,radius,{kind:'bore',number:holeNumber(h),side});cross(book,center,crossRadius);
    const number=holeAliases(h).join('/'),idFont=Math.min(5,Math.max(2.88,font*.66));let item;
    if(showIndices)for(const [dx,dy]of[[2,-2],[2,idFont+2],[-partTextWidth(number,idFont)-2,-2],[-partTextWidth(number,idFont)-2,idFont+2]]){const candidate={text:number,x:center[0]+dx,y:center[1]+dy,size:idFont},box=partTextBox(candidate,.25);if(occupied.some(b=>boxesOverlap(b,box)))continue;item=label(book,number,candidate.x,candidate.y,idFont,{kind:'hole-index',number:holeNumber(h),side});occupied.push(box);break;}
    if(showIndices&&!item)item=label(book,number,center[0]+2,center[1]-2,idFont,{kind:'hole-index',number:holeNumber(h),side});
    if(item)Object.assign(item,{holeLabelAnchor:center,holeLabelRadius:Math.max(radius,crossRadius)});
    (book.current.machiningProjections??=[]).push({number:holeNumber(h),numbers:holeAliases(h),side,kind:'circle',hidden:false,sourcePoint,viewPoint:projected,center,diameter:h.diameter,depth:h.depth,through:h.through,entry:h.side===side,partNumber:record.number});
  }
  for(const [kind,ops]of[['groove',d.grooves||[]],['cutout',d.cutouts||[]]])for(const [index,op]of ops.entries()){
    let points=[];
    if(kind==='groove'&&validPath(op.points)&&point(op.z)&&Array.isArray(op.sides))points=groovePoints(op,side,size);
    else if(kind==='cutout'&&face(side)&&(op.through||op.side===side||(op.sides||[]).includes(side)))points=(op.sourceKind==='edge-contour'?op.boundaryPoints||op.points:op.points||[]).map(q=>projectPoint([...q,0],side,size));
    if(!validPath(points))continue;const number=op.label||(kind==='groove'?'П':'В')+(index+1),pixels=points.map(p.project);
    if(!(machinedEnd.length&&op.sourceKind==='pocket'))stroke(book,pixels,{closed:op.sourceKind!=='edge-contour',width:.38,kind,number,side});
    const center=pixels.reduce((s,q)=>s.map((n,i)=>n+q[i]/pixels.length),[0,0]),labelAt=[center[0]+2,center[1]-2];
    if(face(side)&&number===d.pocketSection?.label){
      const marks=pocketSectionTrace(d,side).map(p.project),dx=marks[1][0]-marks[0][0],dy=marks[1][1]-marks[0][1],length=Math.hypot(dx,dy);
      if(length>0){labelAt[0]-=dy*15/length;labelAt[1]+=dx*15/length;}
    }
    label(book,number,...labelAt,font,{kind:'operation-label',number,side});
    (book.current.machiningProjections??=[]).push({number,side,kind,hidden:false,sourcePoints:points,points:pixels,center,partNumber:record.number});
    if(!record.hiddenCutoutDimensions?.has(op))for(const arc of analyticMachiningArcs(op)){const centerPoint=p.project(projectPoint([...arc.c,0],side,size));label(book,'R'+mm(arc.radius),centerPoint[0]+3,centerPoint[1]-3,font,{kind:'radius',number,side});}
  }
  if(face(side)){
    for(const clip of clipOperations(d,side)){const points=clip.points.map(p.project);stroke(book,points,{dash:true,width:.3,kind:'clip',number:clip.label,side});label(book,clip.label,points[0][0]+2,points[0][1]-2,font,{kind:'operation-label',number:clip.label,side});(book.current.machiningProjections??=[]).push({number:clip.label,kind:'clip',side,sourcePoints:clip.points,points,partNumber:record.number});}
    for(const [index,c]of(d.contour||[]).entries()){if(record.hiddenCutoutDimensions?.has(c))continue;const r=c.type==='circle'?c.radius:analyticMachiningArcs({...c,kind:'contour'})[0]?.radius;if(!(r>0))continue;const center=p.project(projectPoint([...(c.c||c.circle?.center),0],side,size));label(book,(c.type==='circle'?'Ø'+mm(r*2):'R'+mm(r)),center[0]+3,center[1]-3,font,{kind:'radius',number:c.label||'К'+(index+1),side});}
    for(const band of bandsInView(d,side)){const number=band.label.replace('Кр','КР');for(const points of band.paths){const pixels=points.map(p.project),middle=pixels.reduce((s,q)=>s.map((n,i)=>n+q[i]/pixels.length),[0,0]);stroke(book,pixels,{width:.85,kind:'band',number,side});label(book,number,middle[0]+2,middle[1]-3,Math.max(4.32,font*.8),{kind:'band-index',number,side});}(book.current.externalBandMarks??=[]).push({number,side,material:band.material,thickness:band.thickness,sourcePaths:band.paths,partNumber:record.number});}
  }
  drawViewDimensions(book,record,view,font,start);
  (book.current.partViews??=[]).push({partNumber:record.number,side,viewMode:'normal',sourceSize:p.sourceSize,displaySize:p.displaySize,rotation:p.rotation,scale:p.scale,sourceToPage:p.sourceToPage,box:{left:p.left,right:p.right,top:p.top,bottom:p.bottom},sourceOutline:outline,manualTargets:view.targets.map(t=>({number:t.number,point:t.point})),layoutRole:face(side)?'primary':'native-end',itemRange:[start,book.current.items.length]});
}
function lengthHeading(book,page,dimensions){
  const axis=longitudinalAxis(dimensions);
  const datum=page.productionRecord.kind==='frame'?documentLabel('на эскизе'):documentLabel('пласти A');
  const area=page.content;
  book.area='header';
  const note=axis===null?documentLabel('Длина детали не прочитана. Продольная привязка не определена.'):documentMessage`На чертеже — привязки вдоль длины (${axisName(axis)}).${page.includeHoleTable===false?'':documentMessage` В таблице — X и Y от 0 ${datum}.`} Все размеры в мм.`;
  label(book,note,area.x,area.y+7,7,{kind:'longitudinal-heading'});
  book.area='content';
  page.longitudinalAxis=axis===null?'unknown':axisName(axis).toLowerCase();
  area.y+=13;area.height=area.bottom-area.y;
}
function xyOffsets(x,y){return documentMessage`X от 0 ${mm(x)} / Y от 0 ${mm(y)}`;}
function unreadLengthNote(operation,dimensions){
  const source=operation.source,[x,y]=source.entry||[];
  const size=Number.isFinite(source.diameter)?'Ø'+mm(source.diameter):'';
  const depth=source.through?documentLabel('сквозное'):Number.isFinite(source.depth)?documentLabel('гл. ')+mm(source.depth):'';
  const position=longitudinalAxis(dimensions)!==null&&(Number.isFinite(x)||Number.isFinite(y))?xyOffsets(x,y):documentLabel('привязка не прочитана');
  return [operation.number,documentLabel('Ст. ')+sideText(source.side),size,depth,position].filter(Boolean).join(' · ');
}
function panelPage(book,record,{plainFacadeNote,settings}){
  const lengthOnly=settings.axes==='length';
  const d=record.drawing,page=book.page(`${record.number} · ${record.name}`,'part-drawing',{width:842,height:595,moduleNumber:(record.moduleNumbers||[record.moduleNumber]).filter(Boolean).join(', '),quantity:record.quantity||1});
  Object.assign(page,{productionRecord:record,partNumber:record.number,partNumbers:record.numbers||[record.number],partRecords:[{number:record.number,numbers:record.numbers||[record.number],quantity:record.quantity||1,identityComplete:record.identityComplete}],compactParts:true,viewMode:'normal',productionPartDrawing:true,includeHoleTable:settings.holeTable});
  partSheetHeading(book,record,page);
  const classes=holeClasses(record),area=page.content;
  if(lengthOnly)lengthHeading(book,page,d.dimensions);
  page.productionOperations=(record.holes||[]).map(h=>({kind:h.kind==='hole'?'hole':'unread',number:holeNumber(h),numbers:holeAliases(h),side:h.side,entry:h.entry?.slice(),direction:h.direction?.slice(),exit:h.exit?.slice(),exitSide:h.exitSide,diameter:h.diameter,depth:h.depth,through:h.through,sources:h.sources,notes:h.notes}));
  page.productionOperations.push(...['grooves','cutouts','clipPlanes','butts','contour'].flatMap(kind=>(d[kind]||[]).flatMap((operation,index)=>kind==='contour'&&d.contour.length===4&&d.contour.every(e=>e.type==='line'&&point(e.a)&&point(e.b)&&(Math.abs(e.a[0]-e.b[0])<EPS||Math.abs(e.a[1]-e.b[1])<EPS))?[]:[{kind,number:operation.label||`${kind==='grooves'?'П':kind==='cutouts'?'В':kind==='butts'?'КР':kind==='clipPlanes'?'С':'К'}${index+1}`,source:operation}])));
  page.compactHoleGroups=classes.map(group=>({partNumber:record.number,side:group.side,diameter:group.diameter,depth:group.depth,through:group.through,numbers:group.holes.flatMap(holeAliases),coordinates:group.holes.map(h=>({number:holeNumber(h),numbers:holeAliases(h),entry:h.entry.slice(),point:projectPoint(h.entry,h.side,d.dimensions)}))}));
  if(!record.usable){
    page.productionUnreadOperations=(d.holes||[]).map((source,index)=>({kind:'unread',number:source.label||'О'+(index+1),source}));
    label(book,documentLabel('Геометрия детали не прочитана.'),area.x,area.y+15,8);let y=area.y+30;
    const notes=[...(record.warnings||[]),...(record.rows||[]).map(row=>row.join(' · ')),...page.productionUnreadOperations.map(op=>lengthOnly?unreadLengthNote(op,d.dimensions):documentMessage`${op.number}: исходная запись сверления ${JSON.stringify(op.source)}`)];
    for(const note of notes)for(const text of wrap(note,area.width,6)){if(y+8>book.current.content.bottom){continuationPage(book,record,documentLabel('непрочитанные данные · продолжение'),'part-compact-table');y=book.current.content.y+10;}label(book,text,book.current.content.x,y,6);y+=8.5;}return;
  }
  const font=(record.holes?.length||0)>24?4.32:(record.holes?.length||0)>12?5.64:7.44;
  const findLayout=fallback=>{
    for(const candidate of unique([font,5.64,4.92,4.32]).filter(n=>n<=font)){
      for(const width of [Math.max(145,candidate*23),Math.max(175,candidate*26),220]){
        const table=tablePlan(record,classes,width,candidate,settings);
        if(table.height>area.height-2)continue;
        const rect={x:area.x+2,y:area.y+8,w:area.width-width-18,h:area.height-16-(d.pocketSection?101:0)};
        const layout=fallback?compactGraphFallback(record,classes,rect,candidate,settings):graphLayout(record,classes,rect,candidate,settings);
        if(readableGraph(layout?.graph,record))return {...layout,table,rect,font:candidate,fallback};
      }
    }
    return null;
  };
  const layout=findLayout(false)||(settings.compact&&settings.holeTable&&findLayout(true));
  if(!layout){
    exceptionalPanelPages(book,record,classes,tablePlan(record,classes,area.width,4.92,settings),settings);
    if(d.pocketSection){
      const a=continuationPage(book,record,documentLabel('Разрез А–А')).content;
      drawPocketSection(book,d.pocketSection,{x:a.x,y:a.y+10,w:a.width,h:Math.min(180,a.height-20)},mm);
    }
    return;
  }
  renderGraph(book,record,layout.graph,layout.rect,layout.font,layout.rotated,settings);
  if(layout.fallback)noteCompactGraph(book,layout.rect);
  if(d.pocketSection)drawPocketSection(book,d.pocketSection,{x:layout.rect.x,y:area.bottom-99,w:layout.rect.w,h:91},mm);
  drawTable(book,record,layout.table,area.x+area.width-layout.table.width,area.y+Math.max(0,(area.height-layout.table.height)/2));
  if(plainFacadeNote&&!page.productionOperations.some(op=>['hole','grooves','cutouts','clipPlanes'].includes(op.kind))){label(book,documentLabel('Присадка не задана в исходной модели'),area.x+3,area.bottom-3,7,{kind:'plain-facade-note'});book.current.items.at(-1).partNumber=record.number;}
}
function framePage(book,record,settings){
  const lengthOnly=settings.axes==='length';
  const f=record.frame,page=book.page(`${record.number} · ${record.name}`,'part-drawing',{width:842,height:595,moduleNumber:record.moduleNumber,quantity:record.quantity||1});
  Object.assign(page,{productionRecord:record,partNumber:record.number,partNumbers:record.numbers||[record.number],partRecords:[{number:record.number,numbers:record.numbers||[record.number],quantity:record.quantity||1,identityComplete:record.identityComplete}],productionPartDrawing:true,viewMode:'normal',includeHoleTable:settings.holeTable});
  partSheetHeading(book,record,page);
  const w=f.width,h=f.height;
  if(lengthOnly)lengthHeading(book,page,[w,h]);
  const area=page.content,font=5.64,tableWidth=215,scale=Math.min((area.width-tableWidth-110)/w,(area.height-120)/h),p=baseProjection([w,h],area.x+50,area.y+50,scale),start=page.items.length;
  for(const outline of f.outlines||[])stroke(book,(outline.points||[]).map(p.project),{closed:outline.closed,width:.6});
  page.productionOperations=(f.holes||[]).map(hole=>({kind:'hole',number:hole.number,numbers:[hole.number],side:hole.side||hole.face,diameter:hole.diameter,depth:hole.depth,through:hole.through,source:hole}));
  const targets=[];
  for(const hinge of f.hingeCenters||[]){const center=p.project([hinge.x,hinge.y]);ring(book,center,3);cross(book,center,5);label(book,hinge.number,center[0]+5,center[1]-5,font,{kind:'hinge-center',number:hinge.number});targets.push({number:hinge.number,point:[hinge.x,hinge.y],group:'hinge-center',description:documentLabel('Центры петель')});(page.hingeCenters??=[]).push({...hinge,center,sourcePoint:[hinge.x,hinge.y]});}
  for(const hole of f.holes||[]){if(hole.face!=='Видимая'||!point([hole.x,hole.y])||!(hole.diameter>0))continue;const center=p.project([hole.x,hole.y]);ring(book,center,hole.diameter*scale/2,{kind:'bore',number:hole.number,side:f.side});(page.machiningProjections??=[]).push({number:hole.number,kind:'circle',side:f.side,hidden:false,sourcePoint:[hole.x,hole.y],center,partNumber:record.number});}
  const view={side:f.side||'A',projection:p,targets,chains:viewChains(targets,[w,h],machiningAxes(f.side||'A',[w,h],settings.axes),p,settings)};drawViewDimensions(book,record,view,font,start);
  liftDimensionLabels(book,start,{x:area.x,y:area.y,w:area.width-tableWidth-8,h:area.height},settings.fontScale);
  page.partViews=[{partNumber:record.number,frame:true,side:f.side,exterior:true,sourceSize:[w,h],displaySize:[w,h],rotation:0,scale,sourceToPage:p.sourceToPage,box:{left:p.left,right:p.right,top:p.top,bottom:p.bottom},manualTargets:targets,snapSourcePaths:(f.outlines||[]).map(o=>({points:o.points??[],closed:o.closed}))}];
  const coordinates=hole=>lengthOnly?xyOffsets(hole.x,hole.y):`XY ${mm(hole.x)}; ${mm(hole.y)}`;
  const notes=[...f.hingeCenters||[]].map(h=>documentMessage`${h.number}: центр петли${settings.holeTable?' '+coordinates(h):''}; отверстия ${(h.holeNumbers||[]).join(', ')}`);
  for(const h of f.holes||[])notes.push(`${h.number}: Ø${mm(h.diameter)} ${h.through?documentLabel('скв.'):documentLabel('гл. ')+mm(h.depth)}; ${h.face}; ${settings.holeTable?coordinates(h)+'; ':''}${clean(h.sourceName||h.name)}`);
  notes.push(...partModuleLines({...record,quantity:1}),...(record.warnings||[]));let y=area.y;
  if((record.quantity||1)===1&&record.name.length>100)notes.push(documentMessage`Наименование: ${record.name}`);
  if(f.parts?.length){
    notes.push(documentLabel('Состав одного фасада (позиции БАЗИС):'));
    const components=new Map();
    for(const part of f.parts){
      const caption=documentMessage`Поз. ${part.displayNumber||part.number} · ${clean(part.name)}`;
      if(!components.has(caption))components.set(caption,new Map());
      const variants=components.get(caption);
      // Older component lists contain only BOM dimensions, with no geometry record.
      // Restrict that grouping to the exact legacy summary format.
      const legacySummary=part.dimensions?.length===3&&part.dimensions.every(n=>Number.isFinite(n)&&n>0)
        &&Object.keys(part).every(k=>['number','name','dimensions'].includes(k));
      const identity=productionPanelKey(part)??(legacySummary?JSON.stringify(part.dimensions):Symbol());
      if(!variants.has(identity))variants.set(identity,[]);
      variants.get(identity).push(part);
    }
    for(const [caption,variants] of components)for(const parts of variants.values()){
      const refs=variants.size>1?parts.map(part=>part.sourceId!=null?`№${part.sourceId}`:part.inventoryKey).filter(Boolean):[];
      notes.push([caption,documentMessage`${parts.length} шт.`,refs.join(', ')].filter(Boolean).join(' · '));
    }
  }
  if((record.instances?.length||0)>1)for(const instance of record.instances)notes.push(`${partDrawingInstancePosition(instance)}: ${clean(instance.name)} · ${[instance.moduleNumber,instance.moduleName].filter(Boolean).join(' ')}`);
  for(const note of notes)for(const line of wrap(note,tableWidth,font)){if(y+font*1.5>book.current.content.bottom){continuationPage(book,record,documentLabel('рамка: обработки · продолжение'),'part-compact-table');y=book.current.content.y;}label(book,line,book.current.content.x+book.current.content.width-tableWidth,y+font,font,{kind:'production-operation-table'});y+=font*1.5;}
}

function compactPairCandidate(record){
  if(record.kind!=='panel'||!record.usable||record.quantity!==1||record.warnings?.length)return false;
  const d=record.drawing;
  const [width,height]=d.dimensions;
  const corners=new Set(rectangle(width,height).map(([x,y])=>JSON.stringify([keyNumber(x),keyNumber(y)])));
  return !record.holes.length&&['grooves','cutouts','clipPlanes'].every(key=>!d[key]?.length)&&d.loops.length===1
    &&d.contour.length===4&&d.contour.every(segment=>segment.type==='line'&&[segment.a,segment.b].every(p=>point(p)&&corners.has(JSON.stringify(p.slice(0,2).map(keyNumber)))))
    &&d.butts.every(band=>Number.isInteger(band.element)&&band.element>=0&&band.element<d.contour.length&&Number.isFinite(band.thickness));
}

function compactPanelPair(book,records,settings){
  if(records.length!==2||records.some(record=>!compactPairCandidate(record)))return null;
  const [first,second]=records;
  if(first.primaryModule.number!==second.primaryModule.number)return null;
  const previous=book.current;
  const page=book.page(documentLabel('Детали · компактная компоновка'),'part-drawing',{width:842,height:595,moduleNumber:first.primaryModule.number});
  const area=page.content,width=(area.width-18)/2,font=7.44;
  const cards=records.map((record,index)=>{
    const x=area.x+index*(width+18),y=area.y;
    const heading=[documentMessage`${record.number} · ${record.name} · ${record.quantity} шт.`,record.material,
      documentMessage`Толщина ${mm(record.drawing.dimensions[2])} мм`,...drawingNotes(record,false)].flatMap(value=>wrap(value,width-12,8));
    const top=y+heading.length*11+19,rect={x:x+6,y:top,w:width-12,h:area.bottom-top-10};
    const graph=singleViewGraph(record,[],rect,font,'A',null,settings);
    return {record,x,y,heading,graph,rect};
  });
  if(cards.some(({record,graph})=>!readableGraph(graph,record))){
    book.pages.pop();book.current=previous;
    return null;
  }
  Object.assign(page,{productionPartDrawing:true,viewMode:'normal',compactParts:true,partNumbers:records.map(record=>record.number),
    productionRecord:{name:documentLabel('Детали ')+records.map(record=>record.number).join(', '),material:first.material===second.material?first.material:documentLabel('Материалы указаны у деталей')},
    partRecords:records.map(record=>({number:record.number,numbers:record.numbers,quantity:record.quantity,identityComplete:record.identityComplete}))});
  const originalArea=page.content;
  for(const {record,x,y,heading,graph,rect}of cards){
    for(const [index,line]of heading.entries())label(book,line,x+6,y+12+index*11,8,{bold:index===0,kind:'part-sheet-title'});
    page.content={x:rect.x,y:rect.y,width:rect.w,bottom:rect.y+rect.h,height:rect.h};
    const start=page.items.length;
    drawPanelView(book,record,graph.views[0],font);
    const indexLeaders=separateGraphAnnotations(book,start);
    placeViewLabels(page,start,rect,[page.partViews.at(-1)]);
    liftDimensionLabels(book,start,rect,settings.fontScale,indexLeaders);
  }
  page.content=originalArea;
  book.line(area.x+width+9,area.y,area.x+width+9,area.bottom,FINE,.35);
  return page;
}

/** Dedicated production form. Records are already strictly deduplicated by
 * manufacturing identity; display planning never mutates source geometry. */
export async function generateProductionPartDocuments(report,records,{module='all',stamp={},includeStamp=true,onProgress=()=>{},cancelled=()=>false,drawingStyle={},plainFacadeNote=false,lengthOnly=false,partDrawing}={}){
  const book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle,factoryTemplate:'production-bazis'});
  const locator=createDocumentModelLocator(report);
  const settings=drawingSettings(partDrawing,lengthOnly);
  const ordered=orderPartDrawingRecords(report,records).map(record=>
    record.kind==='panel'&&partDrawing?.showCutoutDimensions===false&&!record.hiddenCutoutDimensions
      ?{...record,hiddenCutoutDimensions:cutoutDimensionMask(record.drawing)}:record);
  for(let index=0;index<ordered.length;index++){
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    const record=ordered[index],next=ordered[index+1];
    onProgress(documentMessage`Производственный лист · ${record.number} · ${record.name}`);
    await new Promise(resolve=>setTimeout(resolve,0));
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    if(settings.compact&&!plainFacadeNote&&settings.axes!=='length'&&next){
      const pair=compactPanelPair(book,[record,next],settings);
      if(pair){
        const targets=[record,next].flatMap(item=>modelLocatorTargets(report,item).partNodes);
        appendDocumentModelLocator(book,locator,{page:pair,targetNodes:targets,partNodes:targets});
        index++;
        continue;
      }
    }
    const start=book.pages.length;
    if(record.kind==='frame')framePage(book,record,settings);
    else panelPage(book,record,{plainFacadeNote,settings});
    for(const page of book.pages.slice(start))appendDocumentModelLocator(book,locator,{page,record});
  }
  if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');if(!lengthOnly&&!partDrawing?.onlyMachined)appendGolaPages(book,report,{module});return book.finish({includeContents:false});
}
