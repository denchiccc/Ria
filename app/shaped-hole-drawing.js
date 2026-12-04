import * as THREE from '/vendor/three.module.js';
import {shapedHoleProfile} from './shaped-hole.js';
import {clipPolygonByPlane} from './clip-polygon.js';

const EPS=.025,clean=value=>Math.abs(value)<1e-5?0:value;
const vector=a=>new THREE.Vector3(...a);
const axisSide=(axis,sign)=>[['left','right'],['bottom','top'],['B','A']][axis][sign>0?1:0];
const cache=new WeakMap();
function pathPoints(path){
  const points=path.getPoints().map(p=>[p.x,p.y]);
  if(points.length&&Math.hypot(...points[0].map((v,i)=>v-points.at(-1)[i]))<1e-7)points.pop();
  return points;
}
function profile(hole,single=false){
  const f=shapedHoleProfile(hole);
  if(single&&(f.shapes.length!==1||f.shapes[0].holes.length))throw Error('Несколько контуров фигурной обработки требуют отдельной проверки чертежа.');
  const points=pathPoints(f.shapes[0]);
  if(points.length>4096)throw Error('Слишком сложный профиль фигурной обработки.');
  return {...f,points,direction:f.normal,world:([u,v],t=0)=>f.position.clone().addScaledVector(f.x,u).addScaledVector(f.y,v).addScaledVector(f.normal,t)};
}
function clip(points,axis,limit,keepLow){
  const out=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],fa=(a[axis]-limit)*(keepLow?-1:1),fb=(b[axis]-limit)*(keepLow?-1:1);
    if(fa>=-1e-8)out.push(a);
    if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);out.push(a.map((v,j)=>v+t*(b[j]-v)));}
  }
  return out;
}
function clipBox(points,min,max,axes){
  for(const axis of axes){points=clip(points,axis,min[axis],false);points=clip(points,axis,max[axis],true);if(!points.length)break;}
  return points;
}
const turn=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const centroid=points=>points.reduce((sum,p)=>[sum[0]+p[0]/points.length,sum[1]+p[1]/points.length],[0,0]);

// After milling, a narrow strip of stock can lie between all the usual probe
// rays. Probe inside the common area of the tool and actual surface triangles.
// A shared vertex or edge has zero area and cannot establish a cut.
function* milledFaceProbes(geometry,frame,triangles,depth){
  const positions=geometry.getAttribute('position'),index=geometry.index;
  const limits=(points,axis)=>[Math.min(...points.map(p=>p[axis])),Math.max(...points.map(p=>p[axis]))];
  const tools=triangles.map(points=>({points,u:limits(points,0),v:limits(points,1)}));
  const point=new THREE.Vector3();
  const projected=Array.from({length:positions.count},(_,i)=>{
    point.fromBufferAttribute(positions,i).sub(frame.position);
    return [point.dot(frame.x),point.dot(frame.y),point.dot(frame.normal)];
  });
  for(let i=0;i<(index?.count??positions.count);i+=3){
    const face=[0,1,2].map(k=>projected[index?index.getX(i+k):i+k]);
    const area=turn(...face);if(Math.abs(area)<1e-8)continue;
    // This entry face lies beyond the tool tip, or this exit face is behind
    // its origin. Neither can bound a material span reached by the tool.
    if(area<0?face.every(p=>p[2]>=depth-EPS):face.every(p=>p[2]<=EPS))continue;
    const [u0,u1]=limits(face,0),[v0,v1]=limits(face,1);
    for(const tool of tools){
      if(u1<=tool.u[0]||u0>=tool.u[1]||v1<=tool.v[0]||v0>=tool.v[1])continue;
      let intersection=tool.points;
      for(let k=0;k<3&&intersection.length>=3;k++){
        const a=face[k],b=face[(k+1)%3];
        intersection=clipPolygonByPlane(intersection,p=>Math.sign(area)*turn(a,b,p));
      }
      if(intersection.length<3)continue;
      const doubleArea=intersection.slice(2).reduce((sum,p,j)=>sum+turn(intersection[0],intersection[j+1],p),0);
      if(Math.abs(doubleArea)>1e-7)yield centroid(intersection);
    }
  }
}
// Interior profile triangles are clipped to the solid's projected box before
// probing. Every accepted ray belongs to the source cutter profile; a large
// nominal Radius cannot create false drilling on a neighbouring panel.
// This is conservative for nonrectangular solids: boxes never prove a cut.
export function shapedHoleIntervals(geometry,hole,solidIntervals,blankIntervals){
  let byHole=cache.get(geometry);if(!byHole)cache.set(geometry,byHole=new WeakMap());
  if(!blankIntervals&&byHole.has(hole))return byHole.get(hole);
  const f=profile(hole);geometry.computeBoundingBox();const box=geometry.boundingBox,projected=[];
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new THREE.Vector3(x,y,z).sub(f.position);projected.push([p.dot(f.x),p.dot(f.y)]);}
  const min=[0,1].map(i=>Math.min(...projected.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...projected.map(p=>p[i])));
  const triangles=[],all=[];
  for(const shape of f.shapes){
    const outer=pathPoints(shape),holes=shape.holes.map(pathPoints),points=[...outer,...holes.flat()];
    for(const face of THREE.ShapeUtils.triangulateShape(outer.map(p=>new THREE.Vector2(...p)),holes.map(loop=>loop.map(p=>new THREE.Vector2(...p)))))triangles.push(face.map(i=>points[i]));
  }
  if(triangles.length>4096)throw Error('Слишком сложная фигурная обработка.');
  function probeAt(probe){
    for(const interval of solidIntervals(geometry,f.world(probe).toArray(),hole.direction)){
      if(Math.min(hole.depth,interval.end)-Math.max(0,interval.start)>EPS)all.push(interval);
    }
  }
  for(const triangle of triangles){
    const polygon=clipBox(triangle,min,max,[0,1]);if(polygon.length<3)continue;
    const center=centroid(polygon);
    // Clipped triangles are convex; these probes stay strictly in the profile.
    const probes=[center,...polygon.map(p=>p.map((v,i)=>v*.8+center[i]*.2))];
    for(const probe of probes)probeAt(probe);
  }
  if(blankIntervals){
    const reached=blank=>all.some(i=>Math.min(blank.end,i.end,hole.depth)-Math.max(blank.start,i.start,0)>EPS);
    const missing=blankIntervals.filter(blank=>!reached(blank));
    if(missing.length)for(const probe of milledFaceProbes(geometry,f,triangles,hole.depth)){
      probeAt(probe);if(missing.every(reached))break;
    }
  }
  all.sort((a,b)=>a.start-b.start||a.end-b.end);const intervals=[];
  for(const next of all){
    const prior=intervals.at(-1);
    if(prior&&next.start<=prior.end+1e-7){if(next.end>prior.end){prior.end=next.end;prior.exitNormal=next.exitNormal;}if(vector(prior.normal).dot(vector(next.normal))<1-1e-5)prior.shapedUncertain=true;}
    else intervals.push({...next});
  }
  if(!blankIntervals)byHole.set(hole,intervals);return intervals;
}

/** Custom hardware contours become milling records, never Ø-sized bores.
 * Resolve the section frame in hardware space before owner/panel transforms. */
export function shapedHoleDrawing(hole,interval,geometry,{relative,zOffset=0,index=1}){
  const f=profile(hole,true),axis=hole.direction.findIndex(v=>Math.abs(v)>1-1e-5);
  if(axis<0)throw Error('Наклонная фигурная обработка: форма в чертеже требует отдельной проверки.');
  const start=Math.max(0,interval.start),end=Math.min(hole.depth,interval.end),side=axisSide(axis,-Math.sign(hole.direction[axis])),exitSide=axisSide(axis,Math.sign(hole.direction[axis]));
  geometry.computeBoundingBox();const box=geometry.boundingBox,min=box.min.toArray(),max=box.max.toArray(),other=[0,1,2].filter(i=>i!==axis);
  const entry=f.points.map(p=>f.world(p,start).toArray()),exit=f.points.map(p=>f.world(p,end).toArray());
  const opening=clipBox(entry,min,max,other),through=hole.depth>=interval.end-EPS;
  if(opening.length<3)throw Error('Фигурная обработка не имеет подтверждённого входного контура.');
  const prism=[...entry,...exit],low=Math.max(min[2],Math.min(...prism.map(p=>p[2]))),high=Math.min(max[2],Math.max(...prism.map(p=>p[2])));
  if(high-low<EPS)throw Error('Фигурная обработка касается детали без глубины.');
  let points;
  if(axis===2)points=opening;
  else{
    const xyMin=[0,1].map(i=>Math.max(min[i],Math.min(...prism.map(p=>p[i])))),xyMax=[0,1].map(i=>Math.min(max[i],Math.max(...prism.map(p=>p[i]))));
    points=[[xyMin[0],xyMin[1],low],[xyMax[0],xyMin[1],low],[xyMax[0],xyMax[1],low],[xyMin[0],xyMax[1],low]];
  }
  const extents=[0,1].map(i=>Math.max(...f.points.map(p=>p[i]))-Math.min(...f.points.map(p=>p[i]))),uncertain=[];
  if(interval.start<-EPS)uncertain.push('Начало фигурной обработки находится внутри детали; сторону входа нужно сверить.');
  if(interval.shapedUncertain)uncertain.push('Вход фигурной обработки пересекает разные поверхности; форму нужно сверить.');
  const openings={[side]:opening.map(relative)};
  if(through)openings[exitSide]=clipBox(f.points.map(p=>f.world(p,interval.end).toArray()),min,max,other).map(relative);
  return {id:`G${index}`,label:`П${index}`,kind:'groove',sourceKind:'profile-hole',name:hole.source||'Фигурная обработка',side,sides:through?[side,exitSide]:[side],points:points.map(relative),width:Math.min(...extents),length:Math.max(...extents),depth:end-start,sourceDepth:hole.depth,z:[clean(low-zOffset),clean(high-zOffset)],section:hole.contour,sectionOffset:0,openings,uncertain,
    ...(hole.fastenerKey?{fastenerKey:hole.fastenerKey,fastenerName:hole.fastenerName,fastenerSourceId:hole.fastenerSourceId}:{})};
}
