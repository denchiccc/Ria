import * as THREE from '/vendor/three.module.js';
import {MeshBVH} from './vendor/bvh.js';
import {originalWorldMatrix} from './explosion.js';

const identity=new THREE.Matrix4();

/** Detached triangle soups use saved world transforms. Source geometries,
 * indices, material groups, visibility and current animations stay untouched. */
export function geometryCache(records){
  const cache=new Map(),owners=new Set(records.map(r=>r.node));
  function get(record){
    if(cache.has(record))return cache.get(record);
    const positions=[],point=new THREE.Vector3();
    function visit(node){
      if(node!==record.node&&owners.has(node))return;
      if(['helper','dimension','selection-highlight'].includes(node.userData?.category))return;
      if(node.isMesh&&['panel','hardware','object'].includes(node.userData?.category)){
        const attr=node.geometry.getAttribute('position'),index=node.geometry.index,world=originalWorldMatrix(node);
        for(let i=0;i<(index?.count??attr?.count??0);i++){
          point.fromBufferAttribute(attr,index?index.getX(i):i).applyMatrix4(world);
          if(!Number.isFinite(point.x+point.y+point.z)){cache.set(record,null);return;}
          positions.push(point.x,point.y,point.z);
        }
      }
      node.children.forEach(visit);
    }
    if(record.node)visit(record.node);
    if(positions.length<9){cache.set(record,null);return null;}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeBoundingBox();
    geometry.boundsTree=new MeshBVH(geometry,{indirect:true,setBoundingBox:false});
    const entry={geometry,box:geometry.boundingBox};cache.set(record,entry);return entry;
  }
  return {get,dispose(){for(const value of cache.values())value?.geometry.dispose();cache.clear();}};
}

export function touches(a,b,cache,tolerance){
  const ga=cache.get(a),gb=cache.get(b);if(!ga||!gb||!ga.box.clone().expandByScalar(tolerance).intersectsBox(gb.box))return false;
  // A broad-phase envelope is not evidence of a joint: a panel can be inside
  // a cutout or a rotated board's box without touching the physical surface.
  // The boolean query also handles coplanar joints without asking the BVH
  // library for an undefined intersection line between coplanar triangles.
  if(ga.geometry.boundsTree.intersectsGeometry(gb.geometry,identity))return true;
  const nearest=ga.geometry.boundsTree.closestPointToGeometry(gb.geometry,identity,{}, {},0,tolerance+.001);
  return !!nearest&&nearest.distance<=tolerance+.001;
}
