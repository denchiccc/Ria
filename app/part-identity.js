import {originalWorldMatrix} from './assembly-data.js';
import {sourceTextureAngle} from './texture-coordinates.js';

const point=(value,n=2)=>Array.isArray(value)&&value.length>=n&&value.slice(0,n).every(Number.isFinite);
const positive=n=>Number.isFinite(n)&&n>0;
const sides=new Set(['A','B','left','right','top','bottom']);
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const identities=new Set(['id','label','number','sourceId','sourceHoleId','fastenerKey','fastenerSourceId','partNumber','contourId']);
const descriptive=new Set(['name','description','comment','notes','fastenerName','sourceName']);
// Only known millimetre geometry may lose sub-nanometre transform residue.
// Directions/angles/matrices need a separate, stricter precision; unknown
// numeric metadata (tool modes, quantities, etc.) remains exact.
const linearFields=new Set(['a','b','c','center','entry','exit','point','points','boundaryPoints','dimensions','origin','nativeOrigin','z','x','y','zOffset','sectionOffset','width','height','length','depth','sourceDepth','diameter','radius','thickness','spacing','toolDiameter','toolDepth']);
const directional=field=>field==='strictCoordinates'||/angle|rotation|quaternion|matrix|normal|direction|scale/iu.test(field);
function roundedGeometry(value,field){const precision=directional(field)?1e12:field==='linearCoordinates'||linearFields.has(field)?1e8:0;return precision&&Number.isFinite(value)&&Math.abs(value)*precision<=Number.MAX_SAFE_INTEGER?Math.round(value*precision)/precision:value;}
const canonical=(value,field='')=>{
  if(Array.isArray(value))return value.map(item=>canonical(item,field));
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(key=>!identities.has(key)&&value[key]!==undefined).map(key=>[key,canonical(value[key],directional(field)?'strictCoordinates':field==='linearCoordinates'?'linearCoordinates':field==='clip-plane'&&['x','y','z'].includes(key)?'normal':key)]));
  if(typeof value==='number')value=roundedGeometry(value,field);
  return Object.is(value,-0)?0:value;
};
const key=(value,field='')=>JSON.stringify(canonical(value,field));
// Operation names and comments explain the source but do not change a cut or a
// drilling program. Material, dimensions, tool settings and geometry remain.
const machining=value=>{
  if(Array.isArray(value))return value.map(machining);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).filter(k=>!descriptive.has(k)).map(k=>[k,machining(value[k])]));
  return value;
};
const sorted=(values,field='')=>values.map(value=>key(value,field)).sort();
function ring(points){
  if(!Array.isArray(points)||points.length<3||points.some(p=>!point(p)))return null;
  const values=points.map(p=>key(p.slice(0,2),'linearCoordinates'));
  if(values[0]===values.at(-1))values.pop();
  if(values.length<3)return null;
  const area=points.reduce((sum,a,i)=>{const b=points[(i+1)%points.length];return sum+a[0]*b[1]-b[0]*a[1];},0);
  if(!Number.isFinite(area)||Math.abs(area)<1e-10)return null;
  // Starting vertex and traversal order are representation details. Reflection,
  // rotation and translation are deliberately NOT canonicalized.
  const first=[...values].sort()[0],variants=[];
  for(const order of [values,values.slice().reverse()])for(let i=0;i<order.length;i++)if(order[i]===first)variants.push(order.slice(i).concat(order.slice(0,i)).join('|'));
  return variants.sort()[0];
}
function element(e){
  if(e?.type==='line')return point(e.a)&&point(e.b)&&Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])>0?{type:'line',ends:sorted([e.a,e.b],'linearCoordinates')}:null;
  if(e?.type==='circle')return point(e.c)&&positive(e.radius)?{type:'circle',center:e.c,radius:e.radius}:null;
  if(e?.type==='arc'&&point(e.a)&&point(e.b)&&point(e.c)&&[0,1].includes(e.direction)){
    const r=Math.hypot(e.a[0]-e.c[0],e.a[1]-e.c[1]),other=Math.hypot(e.b[0]-e.c[0],e.b[1]-e.c[1]);
    if(!positive(r)||Math.abs(r-other)>.04)return null;
    const reverse=key(e.a,'linearCoordinates')>key(e.b,'linearCoordinates');
    return {type:'arc',a:reverse?e.b:e.a,b:reverse?e.a:e.b,c:e.c,direction:reverse?1-e.direction:e.direction};
  }
  return null;
}
const fullHole=h=>point(h.entry,3)&&point(h.direction,3)&&Math.abs(Math.hypot(...h.direction)-1)<.00001&&typeof h.through==='boolean'&&positive(h.diameter)&&positive(h.depth)&&sides.has(h.side)&&Array.isArray(h.uncertain)&&!h.uncertain.length&&(!h.through||point(h.exit,3)&&sides.has(h.exitSide));
function originalSurface(part,d,reflectX){
  let valid=true;const mappings=[];
  const angle=sourceTextureAngle(d),cos=Math.cos(angle),sin=Math.sin(angle);
  const visit=node=>{
    if(node!==part.node&&['part','hardware','object'].includes(node.userData?.category))return;
    if(node.userData?.coating||node.userData?.panelSurface||node.userData?.closedPanelReference){valid=false;return;}
    if(node.isMesh&&node.userData?.category==='panel'){
      const {position:p,normal,uv}=node.geometry?.attributes||{};
      if(!p||!normal||!uv||p.count!==uv.count){valid=false;return;}
      let minZ=Infinity,maxZ=-Infinity;
      for(let i=0;i<p.count&&valid;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i),face=Math.abs(normal.getZ(i))>.5,u=face?x:Math.abs(normal.getX(i))>.5?y:x,v=face?y:z,a=u*cos-v*sin,b=u*sin+v*cos;
        minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
        // Reject altered/mirrored UVs; only the source affine map is proven by
        // textureAngle + native contour origin in the identity below.
        if(![a,b,uv.getX(i),uv.getY(i)].every(Number.isFinite)||Math.abs(uv.getX(i)-a)>Math.max(.0001,Math.abs(a)*.000001)||Math.abs(uv.getY(i)-b)>Math.max(.0001,Math.abs(b)*.000001))valid=false;
      }
      let bounds=node.geometry.userData?.textureBounds||null;
      if(reflectX&&bounds)bounds=[-bounds[2],bounds[1],-bounds[0],bounds[3]];
      mappings.push([bounds,minZ,maxZ,node.material?.userData?.bazisMaterial||'']);
    }
    for(const child of node.children||[])visit(child);
  };
  if(part.node)visit(part.node);return valid?sorted(mappings,'linearCoordinates'):null;
}
function fullArea(op,{groove=false}={}){
  if(!ring(op?.points)||!Array.isArray(op.uncertain)||op.uncertain.length||!positive(op.depth))return false;
  if(op.circle&&(!point(op.circle.center)||!positive(op.circle.radius)))return false;
  if(op.segments&&(!Array.isArray(op.segments)||op.segments.some(e=>!element(e))))return false;
  if(!groove)return typeof op.through==='boolean';
  if(!Array.isArray(op.sides)||!op.sides.length||op.sides.some(side=>!sides.has(side))||!point(op.z)||!(op.z[1]>op.z[0])||!positive(op.width))return false;
  return op.sourceKind==='pocket'||Array.isArray(op.section)&&op.section.length>0&&op.section.every(e=>element(e));
}

const reflectPoint=(p,sum)=>[sum-p[0],...p.slice(1)];
const reflectLine=(line,sum)=>({...line,a:reflectPoint(line.a,sum),b:reflectPoint(line.b,sum)});
const polygonLines=points=>points.map((a,i)=>({type:'line',a,b:points[(i+1)%points.length]}));
const pocketFields=new Set([...identities,...descriptive,'kind','sourceKind','side','sides','points','width','depth','length','z','section','sectionOffset','uncertain','segments']);
// Some BAZIS copies use X=0 as the opposite edge of the blank. Folding that
// source frame is safe only if every edge of the machining stays in place
// on the same face. A native section can skew by a few nanometres, even for
// a straight pocket. This bound only proves symmetry within ONE feature;
// comparing two parts still uses the normal precision for all dimensions.
function symmetricLines(lines,sum){
  if(!Array.isArray(lines)||lines.length!==4||lines.some(e=>e?.type!=='line'||!point(e.a)||!point(e.b)))return false;
  const close=(p,q)=>Math.abs(sum-p[0]-q[0])<=.000005&&Math.abs(p[1]-q[1])<=.000005;
  const remaining=lines.slice();
  for(const e of lines){
    const index=remaining.findIndex(f=>(close(e.a,f.a)&&close(e.b,f.b))||(close(e.a,f.b)&&close(e.b,f.a)));
    if(index===-1)return false;
    remaining.splice(index,1);
  }
  return true;
}
function canFoldPocketFrame(d){
  const width=d.dimensions[0];
  if(roundedGeometry(d.origin[0]+width,'x')!==0||d.textureDirection!==2||sourceTextureAngle(d)!==0||
    d.holes.length||d.butts.length||d.cutouts.length||d.clipPlanes.length||!d.grooves.length)return false;
  return symmetricLines(d.contour,width)&&d.loops.every(loop=>symmetricLines(polygonLines(loop),width))&&d.grooves.every(g=>
    g.sourceKind==='pocket'&&Object.keys(g).every(field=>pocketFields.has(field))&&g.side===g.sides[0]&&g.sides.every(side=>side==='A'||side==='B')&&
    symmetricLines(g.section,-width)&&symmetricLines(g.segments,width)&&symmetricLines(polygonLines(g.points),width));
}

/** Exact manufacturing identity. Missing source fields, uncertain machining,
 * bent developments and unread band assignments never become duplicate proof. */
export function productionPanelKey(part){
  const d=part?.drawing;
  if(!d||d.error||d.bent||!point(d.dimensions,3)||!d.dimensions.every(positive)||!clean(part.material||d.material))return null;
  if(!point(d.origin)||d.zOffset!==undefined&&!Number.isFinite(d.zOffset)||d.textureAngle!==undefined&&!Number.isFinite(d.textureAngle)||d.textureDirection!==undefined&&![0,1,2].includes(d.textureDirection))return null;
  for(const name of ['loops','contour','holes','grooves','cutouts','clipPlanes','butts','warnings'])if(!Array.isArray(d[name]))return null;
  if(d.warnings.length||!d.loops.length||!d.contour.length)return null;
  const loops=d.loops.map(ring),contour=d.contour.map(element);
  if(loops.some(v=>!v)||contour.some(v=>!v)||!d.holes.every(fullHole)||!d.grooves.every(g=>fullArea(g,{groove:true}))||!d.cutouts.every(c=>fullArea(c)))return null;
  if(d.clipPlanes.some(p=>![p.x,p.y,p.z,p.d].every(Number.isFinite)||Math.hypot(p.x,p.y,p.z)===0))return null;
  const bands=[];
  for(const butt of d.butts){
    if(!Number.isInteger(butt.element)||!contour[butt.element]||!clean(butt.material)||!positive(butt.thickness))return null;
    const {element:ignored,...rest}=butt;bands.push({contour:contour[butt.element],band:rest});
  }
  // Scale/reflection metadata, when present, cannot be discarded as a mere
  // placement. Ordinary rotation/translation of a cabinet does not affect cuts.
  for(let node=part.node;node;node=node.parent)for(const scale of [node.userData?.originalScale||[1,1,1],node.scale?.toArray?.()||[1,1,1]])if(!point(scale,3)||scale.some(n=>n!==1))return null;
  const reflectX=canFoldPocketFrame(d),width=d.dimensions[0];
  const surfaces=originalSurface(part,d,reflectX);if(!surfaces)return null;
  const nativeOrigin=reflectX?[-d.origin[0]-width,d.origin[1]]:d.origin;
  const grooves=reflectX?d.grooves.map(g=>({...g,points:g.points.map(p=>reflectPoint(p,width)),segments:g.segments.map(e=>reflectLine(e,width)),section:g.section.map(e=>reflectLine(e,0))})):d.grooves;
  const faceLoops=reflectX?d.loops.map(loop=>ring(loop.map(p=>reflectPoint(p,width)))):loops;
  const faceContour=reflectX?d.contour.map(e=>element(reflectLine(e,width))):contour;
  const area=op=>({...canonical(machining(op)),points:ring(op.points),...(op.boundaryPoints?{boundaryPoints:op.boundaryPoints}:{}),...(op.segments?{segments:sorted(op.segments.map(element))}:{})});
  return key({material:clean(part.material||d.material),dimensions:d.dimensions,nativeOrigin,zOffset:d.zOffset??0,surfaces,textureDirection:d.textureDirection??null,textureAngle:d.textureAngle??null,loops:faceLoops.sort(),contour:sorted(faceContour),holes:sorted(d.holes.map(h=>canonical(machining(h)))),grooves:sorted(grooves.map(area)),cutouts:sorted(d.cutouts.map(area)),clipPlanes:sorted(d.clipPlanes,'clip-plane'),bands:sorted(bands)});
}

/** A frame needs complete component machining and the complete collector
 * geometry. Incomplete extruded profiles stay separate, even if envelopes match. */
export function productionFrameKey(frame){
  if(!frame||!positive(frame.width)||!positive(frame.height)||!['A','B'].includes(frame.side)||!Array.isArray(frame.parts)||!frame.parts.length||!Array.isArray(frame.outlines)||!frame.outlines.length||!Array.isArray(frame.holes)||!Array.isArray(frame.hingeCenters))return null;
  if((frame.warnings||[]).some(w=>/не\s*(?:прочитан|определ|показан)|недоступ|отсутств|неоднознач|нельзя|непол|неточ|развёртк|развертк/iu.test(w)))return null;
  const parts=frame.parts.map(productionPanelKey);if(parts.some(p=>!p))return null;
  if(frame.outlines.some(path=>!Array.isArray(path.points)||path.points.length<2||path.points.some(p=>!point(p))))return null;
  if(frame.holes.some(h=>![h.x,h.y,h.left,h.right,h.bottom,h.top,h.diameter,h.depth].every(Number.isFinite)||!positive(h.diameter)||!positive(h.depth)||!Array.isArray(h.uncertain)||h.uncertain.length||h.face==='Торец / наклонное'))return null;
  if(frame.hingeCenters.some(h=>![h.x,h.y,h.left,h.right,h.bottom,h.top].every(Number.isFinite)||!['cup','mounting-pair'].includes(h.source)||!Array.isArray(h.holeNumbers)||!h.holeNumbers.length||h.holeNumbers.some(number=>!frame.holes.some(hole=>hole.number===number))))return null;
  let inverse;
  try{inverse=originalWorldMatrix(frame.node).invert();}catch{return null;}
  const components=[];
  for(const [i,part] of frame.parts.entries()){
    let matrix;try{matrix=inverse.clone().multiply(originalWorldMatrix(part.node)).elements;}catch{return null;}
    if(!matrix.every(Number.isFinite))return null;components.push({key:parts[i],matrix});
  }
  const paths=frame.outlines.map(p=>({closed:!!p.closed,points:p.closed?ring(p.points):p.points}));if(paths.some(p=>!p.points))return null;
  const hole=h=>({x:h.x,y:h.y,diameter:h.diameter,depth:h.depth,through:!!h.through,face:h.face,side:h.side,hinge:!!h.hinge});
  const hinge=h=>({x:h.x,y:h.y,face:h.face,side:h.side,source:h.source,diameter:h.diameter??null,spacing:h.spacing??null,holes:sorted(h.holeNumbers.map(number=>hole(frame.holes.find(p=>p.number===number))))});
  return key({width:frame.width,height:frame.height,side:frame.side,material:clean(frame.material),components:sorted(components),paths:sorted(paths),holes:sorted(frame.holes.map(hole)),hinges:sorted(frame.hingeCenters.map(hinge))});
}

export function groupProductionRecords(records,{mergeIdentical=true}={}){
  const groups=new Map(),result=[];
  for(const record of records){
    const identity=record.kind==='frame'?productionFrameKey(record.frame):productionPanelKey(record.part);
    const source=record.kind==='frame'?record.frame:record.part;
    const designation=clean(source.designation||source.node?.userData?.bazisDesignation);
    const instance={number:record.number,displayNumber:source.displayNumber,nativePosition:source.number,inventoryKey:record.part?.inventoryKey,name:record.name,moduleNumber:record.moduleNumber,moduleName:record.kind==='frame'?record.frame.moduleName||'':record.part.module?.name||'',sourceId:source.sourceId,...(designation?{designation}:{})};
    const mergeKey=mergeIdentical&&identity?record.kind+identity:null;
    let group=mergeKey?groups.get(mergeKey):null;
    if(!group){group={...record,quantity:0,instances:[],numbers:[],moduleNumbers:[],names:[],identityComplete:!!identity};result.push(group);if(mergeKey)groups.set(mergeKey,group);}
    group.quantity++;group.instances.push(instance);group.numbers.push(instance.number);
    if(instance.moduleNumber&&!group.moduleNumbers.includes(instance.moduleNumber))group.moduleNumbers.push(instance.moduleNumber);
    if(instance.name&&!group.names.includes(instance.name))group.names.push(instance.name);
  }
  return result;
}

export function partDrawingInstancePosition({number,designation,displayNumber}){
  if(displayNumber)return displayNumber;
  return designation&&designation!==number?`${number} (${designation})`:number;
}

export function partDrawingGroupTitle(record){
  if((record.quantity||1)<2)return '';
  const positions=record.instances?.length?record.instances.map(partDrawingInstancePosition):record.numbers||[record.number];
  const counts=new Map();
  for(const position of positions)counts.set(position,(counts.get(position)||0)+1);
  return `Присадка для деталей ${[...counts].map(([position,count])=>count>1?`${position} × ${count}`:position).join(', ')}`;
}
