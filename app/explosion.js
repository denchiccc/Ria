import * as THREE from '/vendor/three.module.js';
import {importedFittings} from './imported-fittings.js';

export function originalWorldMatrix(node) {
  const chain=[];for(let n=node;n;n=n.parent)chain.unshift(n);
  const matrix=new THREE.Matrix4();
  for(const n of chain)matrix.multiply(new THREE.Matrix4().compose(n.userData.originalPosition?new THREE.Vector3(...n.userData.originalPosition):n.position,n.userData.originalQuaternion?new THREE.Quaternion(...n.userData.originalQuaternion):n.quaternion,n.scale));
  return matrix;
}

// One world-space displacement for each component, shared by the viewer, the
// assembly window and PDF. Saved transforms make the plan independent of the
// current animation, selection and explosion. Compound fittings stay rigid.
export function createExplosionPlan(root,{rooms=new Set()}={}) {
  const boxes=new Map(),worlds=new Map(),excluded=new Set();
  function measure(node,parentWorld,skip=false){
    const world=parentWorld.clone().multiply(new THREE.Matrix4().compose(node.userData.originalPosition?new THREE.Vector3(...node.userData.originalPosition):node.position,node.userData.originalQuaternion?new THREE.Quaternion(...node.userData.originalQuaternion):node.quaternion,node.scale));
    worlds.set(node,world);
    skip ||= rooms.has(node)||['helper','dimension','selection-highlight'].includes(node.userData.category);
    if(skip)excluded.add(node);
    const box=new THREE.Box3();
    if(!skip&&node.isMesh&&['panel','edge','hardware','object'].includes(node.userData.category)){
      node.geometry.computeBoundingBox();box.copy(node.geometry.boundingBox).applyMatrix4(world);
    }
    for(const child of node.children)box.union(measure(child,world,skip));
    boxes.set(node,box);return box;
  }
  measure(root,root.parent?originalWorldMatrix(root.parent):new THREE.Matrix4());
  const fittings=importedFittings(root,{rooms,bounds:n=>boxes.get(n)}),nodes=[],bounds=new THREE.Box3();
  function collect(node){
    if(excluded.has(node))return;
    const imported=node.userData.category==='object';
    if(imported&&!fittings.has(node))return;
    const physical=node.isGroup&&(['part','hardware'].includes(node.userData.category)||node.userData.type===4001||fittings.has(node));
    if(physical&&!boxes.get(node).isEmpty()){nodes.push(node);bounds.union(boxes.get(node));}
    if(imported||node.userData.type===4001)return;
    node.children.forEach(collect);
  }
  collect(root);
  const center=bounds.getCenter(new THREE.Vector3()),deltas=new Map(),positions=new Map();
  for(const node of nodes){
    positions.set(node,new THREE.Vector3().setFromMatrixPosition(worlds.get(node)));
    deltas.set(node,boxes.get(node).getCenter(new THREE.Vector3()).sub(center).multiplyScalar(.7));
  }
  const deltaFor=node=>{for(let n=node;n;n=n.parent)if(deltas.has(n))return deltas.get(n);return new THREE.Vector3();};
  for(const [node,owner] of fittings)if(owner&&deltas.has(node))deltas.set(node,deltaFor(owner).clone());
  return {deltas,positions,bounds,fittings,deltaFor};
}
