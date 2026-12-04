import * as THREE from '/vendor/three.module.js';
import {MeshBVH} from './vendor/bvh.js';

const trees=new WeakMap();
const inverse=new THREE.Matrix4(),point=new THREE.Vector3(),triangle=new THREE.Triangle(),closest=new THREE.Vector3();
const hit={point:new THREE.Vector3()};

// A box is only a broad-phase bound: the camera can be inside a rotated door's
// world box, or the empty space of a bed/room mesh, while far from its surfaces.
// Return a conservative world-space distance, bounded by the requested range.
export function surfaceDistance(mesh,worldPoint,limit=Infinity){
  const geometry=mesh.geometry,positions=geometry.getAttribute('position');
  if(!positions?.count)return Infinity;
  const m=mesh.matrixWorld.elements;
  inverse.copy(mesh.matrixWorld).invert();point.copy(worldPoint).applyMatrix4(inverse);
  const lengths=[Math.hypot(m[0],m[1],m[2]),Math.hypot(m[4],m[5],m[6]),Math.hypot(m[8],m[9],m[10])];
  if(Math.min(...lengths)<1e-12)return 0;
  const dot=(a,b)=>m[a]*m[b]+m[a+1]*m[b+1]+m[a+2]*m[b+2];
  const orthogonal=Math.abs(dot(0,4))<1e-8*lengths[0]*lengths[1]&&Math.abs(dot(0,8))<1e-8*lengths[0]*lengths[2]&&Math.abs(dot(4,8))<1e-8*lengths[1]*lengths[2];
  const inv=inverse.elements;
  // The reciprocal Frobenius norm also bounds the least stretch under shear.
  const stretch=orthogonal?Math.min(...lengths):1/Math.hypot(inv[0],inv[1],inv[2],inv[4],inv[5],inv[6],inv[8],inv[9],inv[10]);
  const localLimit=limit/stretch;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  if(geometry.boundingBox.distanceToPoint(point)>=localLimit)return Infinity;
  const index=geometry.index,count=index?index.count:positions.count;
  let distance=Infinity;
  if(count<=384){
    for(let i=0;i<count;i+=3){
      triangle.a.fromBufferAttribute(positions,index?index.getX(i):i);
      triangle.b.fromBufferAttribute(positions,index?index.getX(i+1):i+1);
      triangle.c.fromBufferAttribute(positions,index?index.getX(i+2):i+2);
      triangle.closestPointToPoint(point,closest);distance=Math.min(distance,closest.distanceTo(point));
    }
  }else{
    // Indirect indexing keeps original triangles, materials and picking intact.
    // Lazy weak caching avoids building trees for distant meshes and releases
    // them with their model, including shared assembly geometry.
    let tree=trees.get(geometry);
    if(!tree){tree=new MeshBVH(geometry,{indirect:true,setBoundingBox:false});trees.set(geometry,tree);}
    distance=tree.closestPointToPoint(point,hit,0,localLimit)?.distance??Infinity;
  }
  return distance*stretch;
}
