import * as THREE from '/vendor/three.module.js';
import {ModelAnimations} from './animation-data.js';
import {originalWorldMatrix} from './assembly-data.js';

// A transform-only snapshot shares immutable geometry for native hinge bounds.
// Neither sampling nor disposal may change the live viewer's pose/resources.
export function arAnimationSnapshot(source){
  const copies=new Map();
  function copy(node){
    const clone=node.isMesh?new THREE.Mesh(node.geometry,node.material):new THREE.Group();
    clone.name=node.name;clone.uuid=node.uuid;clone.userData={...node.userData};
    clone.position.fromArray(node.userData.originalPosition||node.position.toArray());
    clone.quaternion.fromArray(node.userData.originalQuaternion||node.quaternion.toArray());
    clone.scale.copy(node.scale);copies.set(node,clone);
    for(const child of node.children)clone.add(copy(child));return clone;
  }
  const root=copy(source),controller=new ModelAnimations(root);
  const originals=new Map([...copies].filter(([node])=>node.userData.animation).map(([node,clone])=>[clone,node]));
  const owner=node=>originals.get(controller.entryForObject(copies.get(node))?.node)||null;
  return {root,copies,controller,owner};
}

export function buildARAnimation(snapshot,carriers,offset){
  if(!carriers.size)return {animations:[],setPose:()=>{},animatedBlocks:0};
  const inverse=new Map([...carriers.keys()].map(node=>[node,originalWorldMatrix(node).invert()]));
  const delta=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3();
  const setPose=amount=>{
    snapshot.controller.set(snapshot.controller.entries,amount);
    for(const [node,group] of carriers){
      delta.multiplyMatrices(snapshot.copies.get(node).matrixWorld,inverse.get(node));
      delta.decompose(position,quaternion,scale);
      // Convert the world-space motion to metres about the fixed floor anchor.
      group.position.copy(position).multiplyScalar(.001).add(offset).sub(offset.clone().multiply(scale).applyQuaternion(quaternion));
      group.quaternion.copy(quaternion);group.scale.copy(scale);group.updateMatrix();
    }
  };
  const duration=Math.max(.1,...snapshot.controller.entries.map(e=>Math.min(8,e.animation.duration||1.2)));
  const samples=64,times=[],values=new Map([...carriers.values()].map(group=>[group,{position:[],quaternion:[]}]));
  for(let i=0;i<=samples;i++){
    times.push(duration*i/samples);setPose(i/samples);
    for(const [group,value] of values){value.position.push(...group.position);value.quaternion.push(...group.quaternion);}
  }
  setPose(0);
  const tracks=[];
  for(const [group,value] of values)tracks.push(new THREE.VectorKeyframeTrack(group.uuid+'.position',times,value.position),new THREE.QuaternionKeyframeTrack(group.uuid+'.quaternion',times,value.quaternion));
  return {animations:[new THREE.AnimationClip('Открывание',duration,tracks)],setPose,animatedBlocks:carriers.size};
}
