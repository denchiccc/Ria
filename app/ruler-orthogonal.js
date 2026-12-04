import {Vector3} from '/vendor/three.module.js';
import {rulerPointWorld} from './ruler.js';
import {createRulerDimension} from './ruler-dimension.js';

const axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)];
const names=['x','y','z'],positionTolerance=.001,directionTolerance=1e-6;
const finite=point=>point?.isVector3&&point.toArray().every(Number.isFinite);
const valid=anchor=>!!anchor?.object&&finite(anchor.local);

function viewPlane(camera){
  if(!camera?.isOrthographicCamera)return null;
  camera.updateMatrixWorld(true);
  const direction=camera.getWorldDirection(new Vector3()),axis=axes.find(candidate=>Math.abs(candidate.dot(direction))>1-1e-4);
  return axis?axis.clone().multiplyScalar(axis.dot(direction)<0?1:-1):null;
}

function spatialNormal(axis,camera){
  let normal=camera?.getWorldDirection?.(new Vector3()).negate()||new Vector3(0,0,1);
  normal.addScaledVector(axis,-normal.dot(axis));
  if(normal.lengthSq()<1e-8)normal=axes.find(candidate=>Math.abs(candidate.dot(axis))<.5).clone();
  return normal.normalize();
}

function edgeIntersection(origin,a,b,axis,normal){
  const direction=b.clone().sub(a),length=direction.length();
  if(!Number.isFinite(length)||length<positionTolerance)return null;
  // The constructed axis must be perpendicular to the chosen edge (in the
  // current cardinal projection, or in world space for a free 3D camera).
  const visible=normal?direction.clone().addScaledVector(normal,-direction.dot(normal)):direction;
  if(visible.length()<positionTolerance||Math.abs(visible.dot(axis))>visible.length()*directionTolerance)return null;
  let parameter;
  if(normal){
    const across=new Vector3().crossVectors(normal,axis).normalize(),denominator=direction.dot(across);
    if(Math.abs(denominator)<positionTolerance)return null;
    parameter=origin.clone().sub(a).dot(across)/denominator;
  }else{
    // Solve the two coordinates perpendicular to this XYZ axis. Both must
    // meet the same actual segment point; do not project to a fictional edge.
    for(let index=0;index<3;index++)if(Math.abs(axis.getComponent(index))<.5){
      const delta=direction.getComponent(index),gap=origin.getComponent(index)-a.getComponent(index);
      if(Math.abs(delta)<=length*directionTolerance){if(Math.abs(gap)>positionTolerance)return null;}
      else{
        const current=gap/delta;
        if(parameter!==undefined&&Math.abs((current-parameter)*length)>positionTolerance)return null;
        parameter=current;
      }
    }
  }
  if(!Number.isFinite(parameter)||parameter<-positionTolerance/length||parameter>1+positionTolerance/length)return null;
  const point=a.clone().addScaledVector(direction,Math.max(0,Math.min(1,parameter)));
  if(!normal){
    const residual=point.clone().sub(origin);residual.addScaledVector(axis,-residual.dot(axis));
    if(residual.length()>positionTolerance)return null;
  }
  return point;
}

/** Lock a new point measurement to one world axis. Clicking anywhere along a
 * straight edge selects that edge, then its actual perpendicular intersection
 * is recovered from A; the pointer's position along the edge is irrelevant.
 * Cardinal views ignore source depth exactly as normal view dimensions do.
 * When no exact intersection is available, retain the real selected point
 * and measure its visible axis component with a witness line.
 */
export function constrainRulerPoint(first,target,camera,options={}){
  if(!valid(first)||!valid(target))return null;
  const origin=rulerPointWorld(first),selected=rulerPointWorld(target);
  if(!finite(origin)||!finite(selected))return null;
  const normal=viewPlane(camera),candidates=axes.filter(axis=>!normal||Math.abs(axis.dot(normal))<.5);
  let chosen=null,point;
  if(target.kind==='edge'){
    if(!finite(target.edge?.a)||!finite(target.edge?.b))return null;
    target.object.updateWorldMatrix(true,false);
    const a=target.object.localToWorld(target.edge.a.clone()),b=target.object.localToWorld(target.edge.b.clone());
    if(a.distanceToSquared(b)<positionTolerance**2)return null;
    for(const axis of candidates){
      const intersection=edgeIntersection(origin,a,b,axis,normal);if(!intersection)continue;
      const distance=Math.abs(intersection.clone().sub(origin).dot(axis));
      if(distance>=positionTolerance&&(!chosen||distance<chosen.distance))chosen={axis,distance,intersection};
    }
    if(chosen)point={...target,local:target.object.worldToLocal(chosen.intersection.clone()),edge:{a:target.edge.a.clone(),b:target.edge.b.clone()}};
  }
  const projected=!chosen;
  if(projected){
    const delta=selected.clone().sub(origin),axis=candidates.reduce((best,next)=>Math.abs(next.dot(delta))>Math.abs(best.dot(delta))?next:best);
    chosen={axis};point={...target,local:target.local.clone()};
  }
  const dimension=createRulerDimension([first,point],camera,options)||{normal:normal||spatialNormal(chosen.axis,camera)};
  dimension.axis=chosen.axis.clone();
  if(projected)dimension.projected=true;
  return {point,dimension,axis:chosen.axis.clone(),axisName:names[axes.indexOf(chosen.axis)]};
}
