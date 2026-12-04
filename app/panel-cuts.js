import * as THREE from '/vendor/three.module.js';
import {contourShapes, sample} from './contours.js';
import {sweepGeometry,sweepFrames} from './sweep.js';
import {contourBounds} from './panel-area.js';

const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.04;
// A milling record can contain several independent paths. Keep their source
// direction: reversing one also reverses the side on which the cutter runs.
export function cutPaths(trajectory){
  const pending=trajectory.map(element=>({element,points:sample(element)})),paths=[];
  while(pending.length){
    let first=pending.findIndex(a=>!pending.some(b=>a!==b&&near(b.points.at(-1),a.points[0])));
    if(first<0)first=0;
    const path=[pending.splice(first,1)[0]];
    while(!near(path[0].points[0],path.at(-1).points.at(-1))){
      const i=pending.findIndex(a=>near(path.at(-1).points.at(-1),a.points[0]));
      if(i<0)break;
      path.push(pending.splice(i,1)[0]);
    }
    paths.push(path.map(a=>a.element));
  }
  return paths;
}
export function pocketInterval(cut,panel){
  const offset=panel.extrusionOffset||0,depth=Math.min(panel.thickness,Math.abs(cut.depth));
  // BAZIS "Добавление пазов на панель": positive Thickness cuts from the
  // local Z minimum in +Z; negative Thickness cuts from the maximum in -Z.
  return cut.depth>0?[offset,offset+depth]:[offset+panel.thickness-depth,offset+panel.thickness];
}
// Coplanar mill caps can make a CSG splitter subdivide an already perforated
// face exponentially. Extend a cap outside the panel only if every incident
// side triangle is vertical, so its intersection with the panel is unchanged.
function extendMillCaps(geometry,panelBounds){
  geometry.computeBoundingBox();
  const positions=geometry.getAttribute('position'),index=geometry.index;
  const vertex=i=>index?index.getX(i):i;
  for(const [edge,sign] of [['min',-1],['max',1]]){
    const cap=geometry.boundingBox[edge].z;
    if(cap!==panelBounds[edge].z)continue;
    let flatCap=false,verticalSides=true;
    for(let i=0;i<(index?.count??positions.count);i+=3){
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
      const onCap=Number(positions.getZ(a)===cap)+Number(positions.getZ(b)===cap)+Number(positions.getZ(c)===cap);
      if(!onCap)continue;
      const abx=positions.getX(b)-positions.getX(a),aby=positions.getY(b)-positions.getY(a);
      const acx=positions.getX(c)-positions.getX(a),acy=positions.getY(c)-positions.getY(a);
      if(abx*acy===aby*acx)continue;
      if(onCap===3)flatCap=true;
      else{verticalSides=false;break;}
    }
    if(!flatCap||!verticalSides)continue;
    const outside=cap+sign*Math.max(.015,Math.abs(cap)*2**-22);
    for(let i=0;i<positions.count;i++)if(positions.getZ(i)===cap)positions.setZ(i,outside);
    positions.needsUpdate=true;
  }
  geometry.computeBoundingBox();
  if(geometry.boundingSphere)geometry.computeBoundingSphere();
  return geometry;
}
export function panelCutGeometries(cut,panel,{csgBounds}={}){
  const prepare=geometry=>csgBounds?extendMillCaps(geometry,csgBounds):geometry;
  if(cut.kind==='pocket'){
    const [low,high]=pocketInterval(cut,panel);
    const g=new THREE.ExtrudeGeometry(contourShapes(cut.contour),{depth:high-low,bevelEnabled:false,steps:1});
    g.translate(0,0,low);return [prepare(g)];
  }
  const geometries=[];
  try{for(const path of cutPaths(cut.trajectory))geometries.push(prepare(sweepGeometry(cut.contour,path)));return geometries;}
  catch(e){geometries.forEach(g=>g.dispose());throw e;}
}
export function cutFootprints(cut,panel){
  if(cut.kind==='pocket'){
    const [low,high]=pocketInterval(cut,panel),b=contourBounds(cut.contour);
    return contourShapes(cut.contour).map(shape=>{
      const points=shape.getPoints().map(p=>[p.x,p.y]);
      // Join inner loops with a doubled bridge, retaining the empty islands.
      for(const hole of shape.holes){const loop=hole.getPoints().map(p=>[p.x,p.y]);points.push(points[0],...loop,loop[0],points[0]);}
      return {low,high,points,width:b.width,length:b.height};
    });
  }
  const section=contourBounds(cut.contour),offset=panel.extrusionOffset||0;
  const low=Math.max(offset,section.min[1]),high=Math.min(offset+panel.thickness,section.max[1]);
  return cutPaths(cut.trajectory).map(path=>{
    const {points,frames}=sweepFrames(path);
    const side=u=>points.map((p,i)=>[p[0]+frames[i].x*u,p[1]+frames[i].y*u]);
    const footprint=[...side(section.min[0]),...side(section.max[0]).reverse()];
    const length=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
    return {low,high,width:section.width,length,points:footprint};
  });
}
