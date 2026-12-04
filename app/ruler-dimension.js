import {Vector3} from '/vendor/three.module.js';
import {rulerPointWorld} from './ruler.js';
import {visibleInHierarchy} from './panel-visibility.js';

const axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)];

// A view dimension retains its construction plane when the camera later orbits.
// Free 3D and isometric views continue to measure the spatial point-to-point gap.
export function createRulerDimension(points,camera,{meshes=[],rooms=new Set()}={}){
  if(!camera?.isOrthographicCamera||points.length!==2)return null;
  camera.updateMatrixWorld(true);
  const direction=camera.getWorldDirection(new Vector3());
  const normal=axes.find(axis=>Math.abs(axis.dot(direction))>1-1e-4);
  if(!normal)return null;
  const outward=normal.clone().multiplyScalar(normal.dot(direction)<0?1:-1);
  const delta=rulerPointWorld(points[1]).sub(rulerPointWorld(points[0]));
  const candidates=axes.filter(axis=>Math.abs(axis.dot(outward))<.5);
  const axis=candidates.reduce((chosen,candidate)=>Math.abs(candidate.dot(delta))>Math.abs(chosen.dot(delta))?candidate:chosen);
  const owners=new Set(points.map(point=>panelOwner(point.object)).filter(Boolean));
  const planeAnchor=frontPlaneAnchor(meshes,outward,rooms,owners);
  return {axis:axis.clone(),normal:outward,...(planeAnchor?{planeAnchor}:{})};
}

function panelOwner(object){
  for(let node=object;node;node=node.parent){
    if(['hardware','object'].includes(node.userData.category))return null;
    if(node.userData.category==='part'||!node.isMesh&&node.userData.type===4002)return node;
  }
  return object.isMesh&&object.userData.category==='panel'?object:null;
}

function frontPlaneAnchor(meshes,normal,rooms,owners){
  let anchor=null,depth=-Infinity;
  for(const mesh of meshes){
    if(!visibleInHierarchy(mesh)||mesh.userData.category!=='panel'||!owners.has(panelOwner(mesh)))continue;
    let room=false;
    for(let node=mesh;node;node=node.parent)if(rooms.has(node)){room=true;break;}
    if(room)continue;
    const box=mesh.geometry?.boundingBox;
    if(!box||box.isEmpty())continue;
    mesh.updateWorldMatrix(true,false);
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const local=new Vector3(x,y,z),candidate=local.clone().applyMatrix4(mesh.matrixWorld).dot(normal);
      if(Number.isFinite(candidate)&&candidate>depth){depth=candidate;anchor={object:mesh,local};}
    }
  }
  return anchor;
}

export function rulerDimensionGeometry(points,dimension,offset=new Vector3()){
  const source=points.map(rulerPointWorld);
  if(!dimension)return {source,points:source.map(point=>point.clone().add(offset)),distance:source[0].distanceTo(source[1])};
  const {axis,normal}=dimension,across=new Vector3().crossVectors(normal,axis).normalize();
  let depth=Math.max(...source.map(point=>point.dot(normal)));
  if(dimension.planeAnchor)depth=rulerPointWorld(dimension.planeAnchor).dot(normal);
  const baseline=source[0].dot(across);
  const aligned=source.map(point=>axis.clone().multiplyScalar(point.dot(axis)).addScaledVector(across,baseline).addScaledVector(normal,depth).add(offset));
  return {source,points:aligned,distance:Math.abs(source[1].clone().sub(source[0]).dot(axis))};
}
