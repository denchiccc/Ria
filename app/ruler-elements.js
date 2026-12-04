import {Vector3,Mesh,MeshBasicMaterial,DoubleSide} from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';

const categories=['panel','edge','hardware','object'];
export function rulerElementOwner(mesh){
  let owner=mesh;
  for(let node=mesh.parent;node;node=node.parent){
    const category=node.userData.category;
    if(category==='part')return owner===mesh?node:owner;
    if(['hardware','object'].includes(category))owner=node;
  }
  return owner;
}
export function pickRulerElement(meshes,raycaster){
  const candidates=meshes.filter(m=>m.isMesh&&categories.includes(m.userData.category)&&visibleInHierarchy(m));
  candidates.forEach(m=>m.updateWorldMatrix(true,false));
  const hit=raycaster.intersectObjects(candidates,false)[0];
  if(!hit)return null;
  const object=rulerElementOwner(hit.object);
  // Edge-band meshes duplicate panel faces. Use them for picking, not geometry.
  const parts=meshes.filter(m=>m.isMesh&&categories.includes(m.userData.category)&&m.userData.category!=='edge'&&rulerElementOwner(m)===object);
  return parts.length?{object,meshes:parts,local:object.worldToLocal(hit.point.clone()),kind:'element'}:null;
}
export function elementPose(elements){
  return elements.flatMap(element=>element.meshes.flatMap(mesh=>{mesh.updateWorldMatrix(true,false);return [...mesh.matrixWorld.elements];}));
}
export function sameElementPose(a,b){return a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-7);}
export function packRulerElement(element){
  return element.meshes.map(mesh=>{
    mesh.updateWorldMatrix(true,false);
    const attribute=mesh.geometry.getAttribute('position'),positions=new Float32Array(attribute.count*3);
    for(let i=0;i<attribute.count;i++){positions[i*3]=attribute.getX(i);positions[i*3+1]=attribute.getY(i);positions[i*3+2]=attribute.getZ(i);}
    const source=mesh.geometry.index,index=source?new Uint32Array(source.count):null;
    if(source)for(let i=0;i<source.count;i++)index[i]=source.getX(i);
    return {positions,index,matrix:[...mesh.matrixWorld.elements]};
  });
}
export function elementAnchors(elements,result){
  return elements.map((element,i)=>({object:element.object,kind:'element',local:element.object.worldToLocal(new Vector3(...result.points[i]))}));
}
export function highlightRulerElement(element,index){
  const material=new MeshBasicMaterial({color:index?0x1486b8:0xe5a12b,transparent:true,opacity:.28,depthWrite:false,depthTest:false,side:DoubleSide});
  const overlays=element.meshes.map(mesh=>{
    const overlay=new Mesh(mesh.geometry,material);overlay.userData.category='selection-highlight';overlay.renderOrder=8;overlay.raycast=()=>{};mesh.add(overlay);return overlay;
  });
  return ()=>{overlays.forEach(o=>o.removeFromParent());material.dispose();};
}

// One cancellable worker per measurement: large fittings never block orbiting.
// Only private attribute copies are transferred, never the viewer's buffers.
export class ElementDistanceJob {
  constructor(){this.worker=null;this.version=0;}
  cancel(){this.version++;this.worker?.terminate();this.worker=null;}
  run(elements,onResult,onError){
    this.cancel();const version=this.version;
    try{
      const worker=new Worker(new URL('./vendor/ruler-elements-worker.js',import.meta.url),{type:'module'});this.worker=worker;
      const finish=(callback,value)=>{if(version!==this.version)return;this.cancel();callback(value);};
      worker.onmessage=e=>e.data.error?finish(onError,new Error(e.data.error)):finish(onResult,e.data);
      worker.onerror=e=>{e.preventDefault();finish(onError,new Error('Не удалось выполнить измерение.'));};
      const data=elements.map(packRulerElement),transfers=data.flatMap(parts=>parts.flatMap(p=>p.index?[p.positions.buffer,p.index.buffer]:[p.positions.buffer]));
      worker.postMessage(data,transfers);
    }catch(error){this.cancel();onError(error);}
  }
}
