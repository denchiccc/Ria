import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix} from './explosion.js';
import {GROOVE_DEPTH_WARNING} from './drawing-data.js';
import {contourShapes} from './contours.js';
import {genericBlindCup,hingeBodies,matchingHingeBody} from './document-hinge-body.js';

const hingeName=/петл|hinge/iu;
const finitePoint=p=>Array.isArray(p)&&p.length>=3&&p.slice(0,3).every(Number.isFinite);
const up=new THREE.Vector3(0,1,0);

function cupBore(hole){
  // A library hinge can be either a single named drilling object or a
  // compound with unnamed children. A diameter on its own is ambiguous.
  return (!hole.kind||hole.kind==='hole')&&(hole.side==='A'||hole.side==='B')&&finitePoint(hole.entry)&&
    finitePoint(hole.direction)&&Math.abs(hole.direction[2])>.999&&
    hole.diameter>=25&&hole.diameter<=40.5&&hole.depth>0&&
    !(hole.uncertain||[]).some(w=>w!==GROOVE_DEPTH_WARNING);
}

function verticalCrossings(points,x,closed){
  const heights=[];
  const segments=closed?points.length:points.length-1;
  for(let i=0;i<segments;i++){
    const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length];
    if((ax>x)===(bx>x))continue;
    heights.push(ay+(by-ay)*(x-ax)/(bx-ax));
  }
  return heights.sort((a,b)=>a-b);
}

function panelLimits(outlines,x,y){
  for(const points of outlines){
    const heights=verticalCrossings(points,x,true);
    // For a notched perimeter, use the pair of edges enclosing this cup
    // at its actual horizontal position on the facade.
    for(let i=0;i+1<heights.length;i+=2){
      if(heights[i]<y&&y<heights[i+1])return [heights[i],heights[i+1]];
    }
  }
  return null;
}

function framedLimits(frame,part,hole,centerHeight){
  // Dimensions of a stile alone cannot locate a hinge on the assembled door.
  const matches=(frame.holes||[]).filter(h=>h.partSourceId===part.sourceId&&h.sourceHoleId===hole.id);
  if(matches.length!==1)return null;
  const h=matches[0];
  let low=Infinity,high=-Infinity;
  for(const path of frame.outlines||[]){
    const heights=verticalCrossings(path.points,h.x,path.closed);
    if(heights.length){low=Math.min(low,heights[0]);high=Math.max(high,heights.at(-1));}
  }
  if(!(low<h.y&&h.y<high))return null;
  return [centerHeight+low-h.y,centerHeight+high-h.y];
}

// A saved mitre or trimming plane can shorten the finished edge compared
// with the source outline. Plane equations use drawing-relative coordinates.
function trimLimits(limits,planes,hole,center,localUp){
  for(const plane of planes){
    const n=new THREE.Vector3(plane.x,plane.y,plane.z);
    const offset=n.dot(new THREE.Vector3(...hole.entry))+plane.d,rate=n.dot(localUp);
    if(!Number.isFinite(offset+rate)||offset<-.001)return null;
    if(Math.abs(rate)<1e-8)continue;
    const height=center.y-offset/rate;
    if(rate>0)limits[0]=Math.max(limits[0],height);
    else limits[1]=Math.min(limits[1],height);
  }
  return limits[0]<center.y&&center.y<limits[1]?limits:null;
}

/** Confirmed cup centres and the vertical dimensions from the finished leaf.
 * Points use the original assembled world space, before cabinet orientation. */
export function assemblyHingeCups(report,module=null){
  const result=[],frameByPart=new Map(),bodiesByOwner=new Map();
  const selected=new Set(module?.parts??report.parts??[]);
  for(const frame of report.frameFacades||[]){
    for(const part of frame.parts||[])frameByPart.set(part,frame);
    if(!frame.parts?.some(part=>selected.has(part)))continue;
    // Aluminium frame hinges often have two screw bores and no round cup.
    // The frame drawing has already identified their common fitting instance.
    for(const mount of frame.hingeCenters||[]){
      if(mount.source!=='mounting-pair')continue;
      const holes=mount.holeNumbers.map(number=>frame.holes.find(h=>h.number===number));
      if(holes.length!==2||holes.some(h=>!h||!finitePoint(h.worldEntry)))continue;
      const normal=new THREE.Vector3(...holes[0].worldDirection).normalize();
      if(Math.abs(normal.y)>.0001)continue;
      const mountingPair=holes.map(hole=>({center:new THREE.Vector3(...hole.worldEntry),diameter:hole.diameter,depth:hole.depth}));
      const center=mountingPair[0].center.clone().lerp(mountingPair[1].center,.5);
      const edge=mount.top<mount.bottom?'top':'bottom',value=mount[edge],edgePoint=center.clone();
      edgePoint.y+=edge==='top'?value:-value;
      result.push({partNumber:frame.displayNumber||mount.partNumber||frame.number,partSourceId:holes[0].partSourceId,
        fastenerKey:mount.fastenerKey,center,edgePoint,normal,value,edge,mountingPair});
    }
  }
  for(const part of module?.parts??report.parts??[]){
    const d=part.drawing;
    if(!part.node||!d||d.error)continue;
    const cups=(d.holes||[]).filter(cupBore);
    if(!cups.length)continue;
    const world=originalWorldMatrix(part.node);
    const normal=new THREE.Vector3(0,0,1).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(world));
    if(Math.abs(normal.y)>.0001)continue;
    const horizontal=new THREE.Vector3().crossVectors(up,normal).normalize();
    const localUp=up.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(world.clone().invert()));
    const [ox,oy]=d.origin||[0,0],oz=d.zOffset||0;
    const worldPoint=([x,y,z=0])=>new THREE.Vector3(x+ox,y+oy,z+oz).applyMatrix4(world);
    const frame=frameByPart.get(part);
    const loops=d.loops?.length?d.loops:contourShapes(d.contour||[]).map(s=>s.getPoints().map(p=>[p.x,p.y]));
    const outlines=loops.map(path=>path.map(p=>{const q=worldPoint(p);return [q.dot(horizontal),q.y];}));
    const seen=new Set();
    for(const hole of cups){
      const center=worldPoint(hole.entry);
      let fittingKey=hole.fastenerKey;
      if(!hingeName.test(hole.fastenerName||hole.name||'')){
        if(!genericBlindCup(hole,d))continue;
        const owner=module??part.module??report;
        if(!bodiesByOwner.has(owner))bodiesByOwner.set(owner,hingeBodies(owner.hardware));
        const fitting=matchingHingeBody(bodiesByOwner.get(owner),hole,center,world);
        if(!fitting)continue;
        fittingKey=fitting.uuid;
      }
      let limits=frame?framedLimits(frame,part,hole,center.y):panelLimits(outlines,center.dot(horizontal),center.y);
      if(limits&&!frame&&d.clipPlanes?.length)limits=trimLimits(limits,d.clipPlanes,hole,center,localUp);
      if(!limits)continue;
      const bottom=center.y-limits[0],top=limits[1]-center.y;
      const edge=top<bottom?'top':'bottom',value=Math.min(top,bottom);
      const edgePoint=center.clone();edgePoint.y=edge==='top'?limits[1]:limits[0];
      const key=center.toArray().map(n=>Math.round(n*1000)).join(',');
      if(seen.has(key))continue;
      seen.add(key);
      // A grouped hardware record can describe several hinges on this leaf.
      const fastenerKey=(fittingKey||part.node.uuid)+':cup:'+key;
      result.push({partNumber:frame?.displayNumber||frame?.number||part.displayNumber||part.number,partSourceId:part.sourceId,
        fastenerKey,center,edgePoint,normal,value,edge,diameter:hole.diameter});
    }
  }
  return result;
}
