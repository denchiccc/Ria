const joinTolerance=1e-4,directionTolerance=1e-10;
const positive=value=>Number.isFinite(value)&&value>0;
const point=value=>Array.isArray(value)&&value.length===2&&value.every(Number.isFinite);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const area=vertices=>vertices.reduce((sum,p,index)=>{const q=vertices[(index+1)%vertices.length];return sum+p[0]*q[1]-p[1]*q[0];},0)/2;
const bounds=vertices=>({min:[Math.min(...vertices.map(p=>p[0])),Math.min(...vertices.map(p=>p[1]))],max:[Math.max(...vertices.map(p=>p[0])),Math.max(...vertices.map(p=>p[1]))]});
function intersection(a,b){
  const determinant=a.normal[0]*b.normal[1]-a.normal[1]*b.normal[0];
  if(Math.abs(determinant)<directionTolerance)return null;
  const value=[(a.at*b.normal[1]-a.normal[1]*b.at)/determinant,(a.normal[0]*b.at-a.at*b.normal[0])/determinant];
  return point(value)?value:null;
}
function convex(vertices,sign){
  for(let index=0;index<vertices.length;index++){
    const [a,b,c]=[vertices[index],vertices[(index+1)%vertices.length],vertices[(index+2)%vertices.length]];
    const u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],length=Math.hypot(...u)*Math.hypot(...v);
    if(length<1e-12||sign*(u[0]*v[1]-u[1]*v[0])<=length*directionTolerance)return false;
  }
  return true;
}

/** Prove one complete convex straight boundary before offsetting its actual
 * supporting lines. Endpoint joins recover native segment order only; original
 * line coordinates (including intentional slopes) are never rounded or moved.
 * Anything unproved retains the caller's existing manual-check error. */
export function convexBlankAdjustment(part,width,height,settings={}){
  const d=part?.drawing,contour=d?.contour;
  if(!positive(width)||!positive(height)||!d||d.error||d.bent||part.node?.userData?.bentPanel||d.clipPlanes?.length)return null;
  if(d.loops!==undefined&&(!Array.isArray(d.loops)||d.loops.length!==1||!Array.isArray(d.loops[0])||d.loops[0].length<3||!d.loops[0].every(point)))return null;
  if(!Array.isArray(contour)||contour.length<3||contour.length>512||!Array.isArray(d.butts)||!settings||typeof settings!=='object')return null;
  const subtract=settings.subtractEdges===true,jointing=settings.jointing===true;
  if(jointing&&(!positive(settings.jointingAllowance)||settings.jointingAllowance>100))return null;
  const nodes=[],adjacent=[],edges=[];
  const vertex=p=>{
    const matches=nodes.flatMap((q,index)=>distance(p,q)<=joinTolerance?[index]:[]);
    if(matches.length>1)return -1;
    if(matches.length)return matches[0];
    nodes.push(p.slice());adjacent.push([]);return nodes.length-1;
  };
  for(const [index,segment] of contour.entries()){
    if(segment?.type!=='line'||!point(segment.a)||!point(segment.b)||distance(segment.a,segment.b)<=joinTolerance)return null;
    if(segment.points!==undefined&&(!Array.isArray(segment.points)||segment.points.length!==2||!segment.points.every(point)||distance(segment.points[0],segment.a)>joinTolerance||distance(segment.points[1],segment.b)>joinTolerance))return null;
    const a=vertex(segment.a),b=vertex(segment.b);if(a<0||b<0||a===b)return null;
    edges.push({index,a,b,start:segment.a,end:segment.b});adjacent[a].push(index);adjacent[b].push(index);
  }
  if(adjacent.some(edges=>edges.length!==2))return null;
  const ordered=[],seen=new Set(),start=edges[0].a;let at=start;
  for(let count=0;count<edges.length;count++){
    const index=adjacent[at].find(index=>!seen.has(index));if(index===undefined)return null;
    seen.add(index);const edge=edges[index],forward=edge.a===at;
    ordered.push({index,a:forward?edge.start:edge.end,b:forward?edge.end:edge.start});at=forward?edge.b:edge.a;
  }
  if(at!==start||seen.size!==edges.length)return null;
  const sign=Math.sign(area(ordered.map(edge=>edge.a)));if(!sign)return null;
  const lines=ordered.map(edge=>{
    const dx=edge.b[0]-edge.a[0],dy=edge.b[1]-edge.a[1],length=Math.hypot(dx,dy),normal=[sign*dy/length,-sign*dx/length];
    return {normal,at:dot(normal,edge.a),index:edge.index};
  });
  const original=lines.map((line,index)=>intersection(lines[(index+lines.length-1)%lines.length],line));
  if(original.some(p=>!p)||!convex(original,sign))return null;
  if(original.some((p,index)=>distance(p,ordered[index].a)>joinTolerance||distance(p,ordered[(index+ordered.length-1)%ordered.length].b)>joinTolerance))return null;
  if(original.some(p=>lines.some(line=>dot(line.normal,p)>line.at+joinTolerance)))return null;
  const source=bounds(original);
  if(Math.abs(source.min[0])>joinTolerance||Math.abs(source.min[1])>joinTolerance||Math.abs(source.max[0]-width)>joinTolerance||Math.abs(source.max[1]-height)>joinTolerance)return null;
  const banded=new Map();
  for(const band of d.butts){
    if(!Number.isInteger(band?.element)||band.element<0||band.element>=contour.length)return null;
    if(subtract&&(!positive(band.thickness)||banded.has(band.element)&&Math.abs(banded.get(band.element)-band.thickness)>1e-8))return null;
    banded.set(band.element,band.thickness);
  }
  const shifted=lines.map(line=>({...line,at:line.at+(banded.has(line.index)?(jointing?settings.jointingAllowance:0)-(subtract?banded.get(line.index):0):0)}));
  const vertices=shifted.map((line,index)=>intersection(shifted[(index+shifted.length-1)%shifted.length],line));
  if(vertices.some(p=>!p)||!convex(vertices,sign)||area(vertices)*sign<=1e-10)return null;
  if(vertices.some(p=>shifted.some(line=>dot(line.normal,p)>line.at+joinTolerance)))return null;
  const blank=bounds(vertices),newWidth=blank.max[0]-blank.min[0],newHeight=blank.max[1]-blank.min[1];
  if(!positive(newWidth)||!positive(newHeight))return null;
  const zero=value=>Math.abs(value)<1e-9?0:value;
  const offsets={left:zero(-blank.min[0]),right:zero(blank.max[0]-width),bottom:zero(-blank.min[1]),top:zero(blank.max[1]-height)};
  return {...settings,sourceWidth:width,sourceHeight:height,width:newWidth,height:newHeight,offsets,method:'convex-line-offset',blankBounds:blank};
}
