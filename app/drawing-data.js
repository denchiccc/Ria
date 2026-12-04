import {cutFootprints} from './panel-cuts.js';
import {edgeContourCutouts,contourFeature} from './drawing-cutouts.js';
import * as THREE from '/vendor/three.module.js';
import { sample, contourShapes } from './contours.js';
import {shapedHoleIntervals,shapedHoleDrawing} from './shaped-hole-drawing.js';

const EPS = .025;
export const GROOVE_DEPTH_WARNING = 'Центр отверстия попадает в паз. Глубина указана от исходной пласти; порядок обработки нужно сверить.';
const clean = n => Math.abs(n) < .00001 ? 0 : n;
const vector = a => new THREE.Vector3(...a);
const axisSide = (axis, sign) => [['left','right'],['bottom','top'],['B','A']][axis][sign > 0 ? 1 : 0];
export const SIDES = { A:'Сторона A', B:'Сторона B', left:'Торец X−', right:'Торец X+', bottom:'Торец Y−', top:'Торец Y+' };

// Intersect the actual un-drilled solid, not just its bounding box. Ray origins
// can lie outside the panel, so library depth is not automatically panel depth.
function rayIntervals(mesh,pos,dir,reach) {
  const hits = new THREE.Raycaster(pos.clone().addScaledVector(dir,-reach),dir).intersectObject(mesh,false);
  const unique = [];
  for (const hit of hits) {
    const dot = hit.face.normal.dot(dir);
    if (Math.abs(dot) < 1e-6) continue;
    const t = hit.distance - reach;
    if (unique.length && Math.abs(unique.at(-1).t-t) < .002) continue;
    unique.push({t,normal:hit.face.normal.toArray(),enter:dot<0});
  }
  const result = []; let entry = null;
  for (const hit of unique) {
    if (hit.enter) entry = hit;
    else if (entry) { result.push({start:entry.t,end:hit.t,normal:entry.normal,exitNormal:hit.normal}); entry = null; }
  }
  const closed=unique.length===result.length*2;
  return {result,closed};
}
export function solidIntervals(geometry, position, direction, recoverSeam=false) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox, dir = vector(direction).normalize(), pos = vector(position);
  const reach = box.getSize(new THREE.Vector3()).length() + pos.distanceTo(box.getCenter(new THREE.Vector3())) + 1;
  const material = new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const mesh = new THREE.Mesh(geometry,material); mesh.updateMatrixWorld(true);
  try {
    const center=rayIntervals(mesh,pos,dir,reach);
    if(!recoverSeam||center.closed)return center.result;
    // A float32 CSG triangle seam can drop one of the two crossings of a
    // closed solid. Require agreement on both sides of the drill axis so an
    // actual tangent, pocket edge or void cannot supply a missing interval.
    const offset=Math.abs(dir.z)<.9?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0);
    offset.addScaledVector(dir,-offset.dot(dir)).normalize().multiplyScalar(1e-6);
    const a=rayIntervals(mesh,pos.clone().add(offset),dir,reach);
    const b=rayIntervals(mesh,pos.clone().sub(offset),dir,reach);
    if(!a.closed||!b.closed||a.result.length!==b.result.length)return center.result;
    if(a.result.some((i,n)=>Math.abs(i.start-b.result[n].start)>1e-5||Math.abs(i.end-b.result[n].end)>1e-5))return center.result;
    return a.result.map((i,n)=>({...i,start:(i.start+b.result[n].start)/2,end:(i.end+b.result[n].end)/2}));
  } finally {material.dispose();}
}
const milledIntervals=(geometry,position,direction)=>solidIntervals(geometry,position,direction,true);
// A drill must travel inside the solid. Merely touching a start/end face is
// not an operation on this panel, even if a padded CSG cylinder overlaps it.
export function drillingIntervals(geometry,hole,afterMilling=geometry){
  const intervals=hole.contour?shapedHoleIntervals(geometry,hole,solidIntervals):
    solidIntervals(geometry,hole.position,hole.direction).filter(i=>Math.min(hole.depth,i.end)-Math.max(0,i.start)>EPS);
  if(geometry===afterMilling||!intervals.length)return intervals;
  // A neighbouring board can occupy the milled pocket. Keep the original
  // face datum for depth, but only for spans that penetrate remaining stock.
  const material=hole.contour?shapedHoleIntervals(afterMilling,hole,milledIntervals,intervals):milledIntervals(afterMilling,hole.position,hole.direction);
  return intervals.filter(i=>material.some(m=>Math.min(i.end,m.end,hole.depth)-Math.max(i.start,m.start,0)>EPS));
}
function sideFor(normal) {
  const axis = normal.findIndex(v=>Math.abs(v)>1-1e-5);
  return axis < 0 ? 'angled' : axisSide(axis,normal[axis]);
}
function contourBounds(contour) {
  const points = contour.flatMap(e=>{
    if(e.type==='line')return [e.a,e.b];
    const radius=e.type==='circle'?e.radius:Math.hypot(e.a[0]-e.c[0],e.a[1]-e.c[1]),result=e.type==='circle'?[]:[e.a,e.b];
    let start=0,sweep=Math.PI*2;
    if(e.type==='arc'){
      start=Math.atan2(e.a[1]-e.c[1],e.a[0]-e.c[0]);sweep=Math.atan2(e.b[1]-e.c[1],e.b[0]-e.c[0])-start;
      if(e.direction&&sweep<=0)sweep+=Math.PI*2;if(!e.direction&&sweep>=0)sweep-=Math.PI*2;
    }
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,travel=e.type==='circle'?0:((e.direction?a-start:start-a)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
      if(e.type==='circle'||travel<=Math.abs(sweep)+1e-9)result.push([e.c[0]+Math.cos(a)*radius,e.c[1]+Math.sin(a)*radius]);
    }
    return result;
  });
  return {min:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],max:[Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]};
}
export function createPartDrawing(n, geometry, candidates, confirmedIntervals) {
  const bounds = contourBounds(n.contour), warnings = [], holes = [], grooves = [];
  const zOffset = n.extrusionOffset || 0;
  if(n.readIssue)warnings.push(`Не все данные детали прочитаны: ${n.readIssue}`);
  const relative = point => { const p=point.isVector3?point.toArray():point; return [clean(p[0]-bounds.min[0]),clean(p[1]-bounds.min[1]),clean(p[2]-zOffset)]; };
  const dimensions = [bounds.max[0]-bounds.min[0],bounds.max[1]-bounds.min[1],n.thickness];
  const seen = new Map();
  for (const h of candidates) {
    if(h.contour){
      try{
        for(const interval of confirmedIntervals?.get(h)??drillingIntervals(geometry,h)){
          const op=shapedHoleDrawing(h,interval,geometry,{relative,zOffset,index:grooves.length+1});
          const key=JSON.stringify([op.points,op.z,op.side,op.section]);if(seen.has(key))continue;
          seen.set(key,op);grooves.push(op);
        }
      }catch(e){warnings.push(`${h.source||'Фигурная обработка'}: ${e.message}`);}
      continue;
    }
    const dir = vector(h.direction).normalize();
    const intervals = confirmedIntervals?.get(h)??drillingIntervals(geometry,h);
    if (!intervals.length) continue;
    for (const interval of intervals) {
      const start = Math.max(0,interval.start), end = Math.min(h.depth,interval.end);
      const entry = vector(h.position).addScaledVector(dir,start), exit = vector(h.position).addScaledVector(dir,interval.end);
      const side = sideFor(interval.normal), exitSide = sideFor(interval.exitNormal);
      const key = [...relative(entry),...dir.toArray(),h.radius].map(v=>Math.round(v*100)).join(':');
      const uncertain = [];
      if (interval.start < -EPS) uncertain.push('Начало сверления находится внутри детали; вход с поверхности не определён.');
      if (side==='angled' || !dir.toArray().some(v=>Math.abs(v)>1-1e-5)) uncertain.push('Наклонное сверление: привязки нужно сверить с исходным чертежом.');
      const record = {kind:'hole',name:h.source || 'Отверстие',side,exitSide,entry:relative(entry),exit:relative(exit),direction:dir.toArray().map(clean),diameter:h.radius*2,depth:end-start,sourceDepth:h.depth,mode:h.mode,through:h.depth>=interval.end-EPS,uncertain,
        ...(h.fastenerKey?{fastenerKey:h.fastenerKey,fastenerName:h.fastenerName,fastenerSourceId:h.fastenerSourceId}:{})};
      const previous = seen.get(key);
      if (previous) { if (record.depth>previous.depth) Object.assign(previous,record); continue; }
      seen.set(key,record); holes.push(record);
    }
  }
  holes.sort((a,b)=>a.side.localeCompare(b.side)||a.entry[1]-b.entry[1]||a.entry[0]-b.entry[0]||a.diameter-b.diameter);
  holes.forEach((h,i)=>{h.id=`H${i+1}`;h.label=`О${i+1}`;});
  for (const cut of n.cuts || []) {
    for(const footprint of cutFootprints(cut,n)){
      const {low,high,width,length,points:sourcePoints}=footprint;
      if(high-low<EPS)continue;
      const sides=[];if(low<zOffset+EPS)sides.push('B');if(high>zOffset+n.thickness-EPS)sides.push('A');
      const uncertain=[];
      if(!sides.length)uncertain.push('Паз внутри толщины: сторона входа не определена.');
      if(cut.kind!=='pocket'&&!(cut.contour.length===4&&cut.contour.every(s=>s.type==='line'&&(Math.abs(s.a[0]-s.b[0])<EPS||Math.abs(s.a[1]-s.b[1])<EPS))))uncertain.push('Профиль паза фигурный; ширина и глубина обозначают его габариты.');
      const index=grooves.length+1;
      grooves.push({id:`G${index}`,label:`${cut.kind==='pocket'?'У':'П'}${index}`,kind:'groove',sourceKind:cut.kind==='pocket'?'pocket':'path',name:cut.name,side:sides[0]||'internal',sides,points:sourcePoints.map(p=>relative([...p,low])),width,depth:high-low,length,z:[low-zOffset,high-zOffset],section:cut.contour,sectionOffset:zOffset,uncertain});
      if(cut.kind==='pocket')Object.assign(grooves.at(-1),contourFeature(grooves.at(-1).points,cut.contour.map(e=>({...e,a:e.a?relative([...e.a,0]).slice(0,2):undefined,b:e.b?relative([...e.b,0]).slice(0,2):undefined,c:e.c?relative([...e.c,0]).slice(0,2):undefined,points:sample(e).map(p=>relative([...p,0]).slice(0,2))}))));
    }
  }
  if(n.clipPlanes?.length)warnings.push('Есть подрезки плоскостями. Контур сторон показан с подрезками; габариты и ноль привязок относятся к исходному контуру.');
  const contour = n.contour.map((e,i)=>({...e,id:`C${i+1}`,label:`К${i+1}`,kind:'contour',name:e.type==='circle'?'Круглый вырез / контур':e.type==='arc'?'Дуга контура':'Отрезок контура',a:e.a?relative([...e.a,0]).slice(0,2):undefined,b:e.b?relative([...e.b,0]).slice(0,2):undefined,c:e.c?relative([...e.c,0]).slice(0,2):undefined,points:sample(e).map(p=>relative([...p,0]).slice(0,2))}));
  const shapes=contourShapes(n.contour),toPoints=path=>path.getPoints().map(p=>relative([p.x,p.y,0]).slice(0,2));
  const loops = shapes.flatMap(s=>[toPoints(s),...s.holes.map(toPoints)]);
  // Inner contour loops remove material through the full panel thickness.
  // Preserve them as whole selectable features instead of unrelated segments.
  const cutouts=shapes.flatMap(s=>s.holes).map((path,i)=>({id:`V${i+1}`,label:`В${i+1}`,kind:'cutout',name:'Сквозной вырез контура',points:toPoints(path),...contourFeature(toPoints(path),contour),depth:n.thickness,through:true,uncertain:[]}));
  for(const shape of shapes)for(const notch of edgeContourCutouts(toPoints(shape),dimensions)){
    const index=cutouts.length+1;
    cutouts.push({id:`V${index}`,label:`В${index}`,kind:'cutout',sourceKind:'edge-contour',name:notch.corner?'Угловой вырез контура':'Вырез с края контура',...notch,...contourFeature(notch.boundaryPoints,contour,{closed:false}),depth:n.thickness,through:true,uncertain:[]});
  }
  const clipPlanes = (n.clipPlanes||[]).map(p=>({...p,d:p.d+p.x*bounds.min[0]+p.y*bounds.min[1]+p.z*zOffset}));
  const edgeGeometry=new THREE.EdgesGeometry(geometry,25),p=edgeGeometry.attributes.position,sideOutline=[];
  for(let i=0;i<p.count;i++)sideOutline.push(relative([p.getX(i),p.getY(i),p.getZ(i)]));
  edgeGeometry.dispose();
  const openingsBySide=new Map();
  for(const hole of holes){
    if(!grooves.length)break;
    if(!openingsBySide.has(hole.side)){
      const outlines=grooves.filter(g=>g.sides.includes(hole.side)).map(g=>groovePoints(g,hole.side,dimensions));
      openingsBySide.set(hole.side,outlines);
    }
    const center=projectPoint(hole.entry,hole.side,dimensions);
    if(openingsBySide.get(hole.side).some(outline=>pointInPolygon(center,outline)))hole.uncertain.push(GROOVE_DEPTH_WARNING);
  }
  return {id:n.id,name:n.name,material:n.material,dimensions,textureDirection:n.textureDirection,textureAngle:n.textureAngle,origin:bounds.min,holes,grooves,cutouts,contour,loops,clipPlanes,sideOutline,butts:n.butts||[],warnings};
}
function pointInPolygon(p,points){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}

// Every face has its own visible lower-left datum. B is explicitly mirrored;
// top/bottom edge views use A as their thickness datum.
export function projectPoint(p, side, size) {
  const [x,y,z]=p,[w,h,t]=size;
  return ({A:[x,y],B:[w-x,y],left:[h-y,z],right:[y,z],bottom:[w-x,t-z],top:[x,t-z]})[side] || [x,y];
}
export function viewSize(side,[w,h,t]) { return side==='A'||side==='B'?[w,h]:side==='left'||side==='right'?[h,t]:[w,t]; }
export function pocketEndOutline(drawing,side) {
  const section=drawing.pocketSection;
  return (section?.ends?.[side]||[]).map(segment=>segment.map(([u,z])=>{
    const p=section.axis===0?[0,u,z]:[u,0,z];
    return projectPoint(p,side,drawing.dimensions);
  }));
}
export function pocketSectionTrace(drawing,side) {
  if(!drawing.pocketSection||!['A','B'].includes(side))return [];
  const {axis,position,breadth}=drawing.pocketSection;
  return [0,breadth].map(u=>projectPoint(axis===0?[position,u,0]:[u,position,0],side,drawing.dimensions));
}
export function unprojectPoint([u,v],side,[w,h,t]) { return ({A:[u,v,t],B:[w-u,v,0],left:[0,h-u,v],right:[w,u,v],bottom:[w-u,0,t-v],top:[u,h,t-v]})[side]; }
export function clipOperations(d,side){
  const [w,h]=viewSize(side,d.dimensions),corners=[[0,0],[w,0],[w,h],[0,h]];
  return d.clipPlanes.map((plane,i)=>{
    const value=p=>{const [x,y,z]=unprojectPoint(p,side,d.dimensions);return plane.x*x+plane.y*y+plane.z*z+plane.d;},points=[];
    for(let j=0;j<4;j++){
      const a=corners[j],b=corners[(j+1)%4],fa=value(a),fb=value(b);
      if(Math.abs(fa)<1e-5)points.push(a);
      if((fa<0)!==(fb<0)){const t=fa/(fa-fb);points.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
    }
    const unique=points.filter((p,i)=>points.findIndex(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-5)===i);
    if(unique.length!==2)return null;
    return {id:`T${i+1}`,label:`С${i+1}`,kind:'clip',name:'Линия подрезки',points:unique,angle:Math.acos(Math.min(1,Math.abs(plane.z)/Math.hypot(plane.x,plane.y,plane.z)))*180/Math.PI};
  }).filter(Boolean);
}
export function holeInView(h,side) { return h.side===side || (h.through&&h.exitSide===side); }
export function holePoint(h,side,size) { return projectPoint(h.side===side?h.entry:h.exit,side,size); }
export function groovePoints(g,side,size){
  if(g.sourceKind==='profile-hole'&&g.openings?.[side])return g.openings[side].map(p=>projectPoint(p,side,size));
  if(side==='A'||side==='B')return g.sides.includes(side)?g.points.map(p=>projectPoint(p,side,size)):[];
  const axis=side==='left'||side==='right'?0:1,other=1-axis,value=side==='right'?size[0]:side==='top'?size[1]:0,intersections=[];
  for(let i=0;i<g.points.length;i++){
    const a=g.points[i],b=g.points[(i+1)%g.points.length];
    if(Math.abs(a[axis]-value)<1e-5)intersections.push(a[other]);
    if((a[axis]<value)!==(b[axis]<value)){const t=(value-a[axis])/(b[axis]-a[axis]);intersections.push(a[other]+t*(b[other]-a[other]));}
  }
  if(intersections.length<2)return [];
  const min=Math.max(0,Math.min(...intersections)),max=Math.min(size[other],Math.max(...intersections));if(max-min<1e-5)return [];
  return [[min,g.z[0]],[max,g.z[0]],[max,g.z[1]],[min,g.z[1]]].map(([u,z])=>{const p=[0,0,z];p[axis]=value;p[other]=u;return projectPoint(p,side,size);});
}

export function faceLoops(drawing,side) {
  const z=side==='A'?drawing.dimensions[2]:0;
  return drawing.loops.map(loop=>{
    let points=loop.slice();
    for(const plane of drawing.clipPlanes){
      const input=points;points=[];
      for(let i=0;i<input.length;i++){
        const a=input[i],b=input[(i+1)%input.length],fa=plane.x*a[0]+plane.y*a[1]+plane.z*z+plane.d,fb=plane.x*b[0]+plane.y*b[1]+plane.z*z+plane.d;
        if(fa>=-1e-6)points.push(a);
        if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);points.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
      }
    }
    return points.map(p=>projectPoint([...p,z],side,drawing.dimensions));
  }).filter(p=>p.length>=3);
}
