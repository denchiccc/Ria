import * as THREE from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';
import {createExplosionPlan} from './explosion.js';
import {namedRoomKind} from './room-names.js';

function hasAncestor(node,predicate){for(let p=node;p;p=p.parent)if(predicate(p))return true;return false;}
const imported=node=>node.userData.category==='object';
const physical=node=>node.isGroup&&['part','hardware'].includes(node.userData.category);

// B3D can store room walls and floors as anonymous extruded profiles. Only
// recognize profiles outside cabinet blocks that enclose the furniture footprint
// and extend beyond it. Long rails, mirrors and cabinet panels stay independent.
export function roomObjects(root,meshes){
  root.updateMatrixWorld(true);
  const furniture=new THREE.Box3(),groups=[];
  root.traverse(n=>{if(n.isGroup)groups.push(n);});
  // An explicit name also applies to a block containing several wall pieces.
  // Only its outermost named ancestor controls the subtree. Avoid fuzzy words
  // such as "Полка", "Полкодержатель" or "Задняя стенка".
  const result=new Set();
  for(const node of groups){
    if(node===root||!namedRoomKind(node)||hasAncestor(node.parent,n=>result.has(n)))continue;
    let hasGeometry=false;node.traverse(n=>{if(n.isMesh&&['panel','edge','object'].includes(n.userData.category))hasGeometry=true;});
    if(hasGeometry)result.add(node);
  }
  for(const mesh of meshes){
    const part=mesh.parent;
    if(part?.userData.type!==4002||hasAncestor(part,n=>result.has(n)||imported(n)||n.userData.type===4001))continue;
    mesh.geometry.computeBoundingBox();furniture.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
  }
  for(const node of groups){
    if(!physical(node)||hasAncestor(node,n=>result.has(n)||imported(n)||n.userData.type===4001))continue;
    if(node.userData.type!==2004||furniture.isEmpty()||hasAncestor(node.parent,n=>n.userData.type===1005))continue;
    const bounds=new THREE.Box3().setFromObject(node),size=bounds.getSize(new THREE.Vector3());
    const encloses=['x','z'].every(a=>bounds.min[a]<=furniture.min[a]+100&&bounds.max[a]>=furniture.max[a]-100);
    const beyond=['x','z'].some(a=>bounds.min[a]<furniture.min[a]-500||bounds.max[a]>furniture.max[a]+500);
    const floor=bounds.max.y<=furniture.min.y+50;
    const wall=bounds.min.y<=furniture.min.y+100&&bounds.max.y>=furniture.max.y-100;
    if(size.x>=1500&&size.z>=1500&&encloses&&beyond&&(floor||wall))result.add(node);
  }
  return result;
}

export class SceneVisibility {
  constructor(root,meshes){
    this.root=root;this.meshes=meshes;this.rooms=roomObjects(root,meshes);this.groups=[];
    root.traverse(n=>{if(n.isGroup)this.groups.push(n);});
    this.explosion=createExplosionPlan(root,{rooms:this.rooms});this.fittings=this.explosion.fittings;
    this.objectCount=this.groups.filter(n=>imported(n)&&!hasAncestor(n,p=>this.fittings.has(p))).length;
    this.baseBounds=this.bounds({visibleOnly:false, furnitureOnly:true});
    if(this.baseBounds.isEmpty())this.baseBounds=this.bounds({visibleOnly:false});
  }
  apply({room=true,objects=true,hardware=true,helpers=false}={},hidden=new Set()){
    for(const group of this.groups){
      const category=group.userData.category;
      if(hidden.has(group)){group.visible=false;continue;}
      if(this.rooms.has(group))group.visible=room;
      else if(hasAncestor(group.parent,n=>this.rooms.has(n)))continue;
      else if(this.fittings.has(group))group.visible=hardware;
      else if(hasAncestor(group.parent,n=>this.fittings.has(n)))continue;
      else if(category==='object')group.visible=objects;
      else if(category==='hardware')group.visible=hardware;
      else if(category==='helper')group.visible=helpers;
    }
  }
  bounds({visibleOnly=true,furnitureOnly=false}={}){
    this.root.updateMatrixWorld(true);const bounds=new THREE.Box3();
    for(const mesh of this.meshes){
      if(visibleOnly&&!visibleInHierarchy(mesh))continue;
      if(furnitureOnly&&hasAncestor(mesh,n=>this.rooms.has(n)||(imported(n)&&!hasAncestor(n,p=>this.fittings.has(p)))||n.userData.category==='helper'))continue;
      mesh.geometry.computeBoundingBox();bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
    }
    return bounds;
  }
  explode(amount){
    const value=THREE.MathUtils.clamp(Number.isFinite(amount)?amount:0,0,1);
    this.root.traverse(n=>{if(n.userData.originalPosition)n.position.fromArray(n.userData.originalPosition);});
    this.root.updateMatrixWorld(true);
    if(!value)return;
    for(const [node,delta] of this.explosion.deltas){
      const target=this.explosion.positions.get(node).clone().addScaledVector(delta,value);
      node.position.copy(node.parent?node.parent.worldToLocal(target):target);
      node.updateWorldMatrix(false,true);
    }
    this.root.updateMatrixWorld(true);
  }
}
