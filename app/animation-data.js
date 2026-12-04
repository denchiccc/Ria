import * as THREE from '/vendor/three.module.js';
import {assignDrawerFrontOwners} from './drawer-front-animation.js';

// AxisStart/AxisEnd are in the animated block's own coordinate system.
export function animationTransform(basePosition,baseQuaternion,animation,amount,center=new THREE.Vector3()) {
  const progress=THREE.MathUtils.clamp(Number.isFinite(amount)?amount:0,0,1);
  const position=basePosition.clone(),quaternion=baseQuaternion.clone();
  const start=new THREE.Vector3(...animation.start),delta=new THREE.Vector3(...animation.end).sub(start);
  if(animation.type===2)position.add(delta.multiplyScalar(progress).applyQuaternion(baseQuaternion));
  else if(animation.type===1){
    const axis=delta.normalize(),turn=new THREE.Quaternion().setFromAxisAngle(axis,THREE.MathUtils.degToRad(animation.angle)*progress);
    // Native BAZIS motion first shifts toward the block's local bounds center,
    // perpendicular to the hinge, by Shift * position^0.65. Rotation then uses
    // the translated hinge. The shift itself must not be rotated again.
    const shift=center.clone().sub(start);
    shift.addScaledVector(axis,-shift.dot(axis));
    if(shift.lengthSq()>1e-12)position.add(shift.normalize().multiplyScalar((animation.shift??0)*progress**.65).applyQuaternion(baseQuaternion));
    position.add(start.clone().sub(start.clone().applyQuaternion(turn)).applyQuaternion(baseQuaternion));
    quaternion.multiply(turn);
  }
  return {position,quaternion};
}

function localBoundsCenter(node) {
  const bounds=new THREE.Box3();
  function visit(object,matrix) {
    if(object.isMesh){
      if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
      bounds.union(object.geometry.boundingBox.clone().applyMatrix4(matrix));
    }
    for(const child of object.children){child.updateMatrix();visit(child,matrix.clone().multiply(child.matrix));}
  }
  // Ignore the block's own transform: BAZIS GCenter is local to the block.
  // Include hidden meshes and cache before any parent or child starts moving.
  visit(node,new THREE.Matrix4());
  return bounds.getCenter(new THREE.Vector3());
}

export class ModelAnimations {
  constructor(root) {
    this.root=root;this.entries=[];this.tracks=new Map();
    root.traverse(node=>{
      if(!node.userData.animation)return;
      let body=false;node.traverse(n=>{if(n.isMesh)body=true;});if(!body)return;
      const names=[];for(let n=node;n&&n!==root;n=n.parent)if(n.name)names.unshift(n.name);
      this.entries.push({node,animation:node.userData.animation,position:node.position.clone(),quaternion:node.quaternion.clone(),center:localBoundsCenter(node),amount:0,path:names.join(' / ')});
    });
    this.entryByNode=new Map(this.entries.map(entry=>[entry.node,entry]));
    const slides=new Map(this.entries.filter(entry=>entry.animation.type===2).map(entry=>[entry.node.uuid,entry]));
    if(slides.size){
      assignDrawerFrontOwners(root);
      root.updateWorldMatrix(true,true);
      root.traverse(node=>{
        const owner=slides.get(node.userData.drawerAnimationOwner);
        if(!owner||!node.parent||this.entryForObject(node))return;
        const relative=node.parent.matrixWorld.clone().invert().multiply(owner.node.matrixWorld);
        const travel=new THREE.Vector3(...owner.animation.end).applyMatrix4(relative)
          .sub(new THREE.Vector3(...owner.animation.start).applyMatrix4(relative));
        (owner.fronts??=[]).push({node,position:node.position.clone(),travel});
        this.entryByNode.set(node,owner);
      });
    }
  }
  entryForObject(object) {
    for(let node=object;node;node=node.parent){
      const entry=this.entryByNode.get(node);
      if(entry)return entry;
      if(node===this.root)break;
    }
    return null;
  }
  get playing(){return this.tracks.size>0;}
  get moved(){return this.entries.some(e=>e.amount>0);}
  apply(entry,amount) {
    entry.amount=THREE.MathUtils.clamp(amount,0,1);
    const transform=animationTransform(entry.position,entry.quaternion,entry.animation,entry.amount,entry.center);
    entry.node.position.copy(transform.position);entry.node.quaternion.copy(transform.quaternion);
    for(const front of entry.fronts||[])front.node.position.copy(front.position).addScaledVector(front.travel,entry.amount);
  }
  set(entries,amount){this.pause();for(const e of entries)this.apply(e,amount);this.root.updateMatrixWorld(true);}
  play(entries,target,time=performance.now()) {
    this.update(time);this.pause();
    for(const entry of entries)this.startTrack(entry,target,time);
  }
  startTrack(entry,target,time) {
    this.tracks.delete(entry);
    const distance=Math.abs(target-entry.amount);
    if(distance<1e-6)return;
    this.tracks.set(entry,{from:entry.amount,target,start:time,duration:entry.animation.duration*1000*distance});
  }
  toggleEntry(entry,{instant=false,time=performance.now()}={}) {
    this.update(time);
    const previousTarget=this.tracks.get(entry)?.target??entry.amount;
    const target=previousTarget>.5?0:1;
    if(instant){
      this.tracks.delete(entry);
      this.apply(entry,target);
      this.root.updateMatrixWorld(true);
    }else{
      this.startTrack(entry,target,time);
    }
    return target;
  }
  update(time) {
    if(!this.playing)return false;
    for(const [entry,t] of this.tracks){const progress=THREE.MathUtils.clamp((time-t.start)/t.duration,0,1);this.apply(entry,t.from+(t.target-t.from)*progress);if(progress===1)this.tracks.delete(entry);}
    this.root.updateMatrixWorld(true);return true;
  }
  pause(){this.tracks.clear();}
  reset(){this.set(this.entries,0);}
}
