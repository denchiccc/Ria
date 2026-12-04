import * as THREE from '/vendor/three.module.js';
import {visibleInHierarchy,PanelVisibility} from './panel-visibility.js';
import {createExplosionPlan,originalWorldMatrix} from './explosion.js';
import {roomObjects} from './scene-visibility.js';
export {originalWorldMatrix} from './explosion.js';
import {configureContourMaterial} from './hardware-contours.js';
import {isDrawingFloor} from './room-names.js';
import {isDocumentAssemblyModule,isPurchasedDocumentPart} from './document-module-filter.js';
import {documentInventoryPart} from './document-inventory-part.js';

// BZ85 type 1005 is the explicit block container. Type 4001 is a compound
// fitting: keep its manufactured body together when exploding its parent.
const physical = n => n.isGroup && (['part','hardware','object'].includes(n.userData.category) || n.userData.type === 4001);
const drawable = n => (n.isMesh && ['panel','edge','hardware','object'].includes(n.userData.category)) || n.userData.category === 'outline';
function hasBody(n) { let found=false;n.traverse(c=>{if(c.isMesh&&drawable(c)&&!isDrawingFloor(c))found=true;});return found; }
export function blockComponents(block) {
  const result=[];
  function visit(n) {
    if(isDrawingFloor(n))return;
    if(n!==block&&physical(n)&&hasBody(n)){result.push(n);if([4001,10001].includes(n.userData.type))return;}
    n.children.forEach(visit);
  }
  visit(block);return result;
}
export function assemblyBlocks(root) {
  const result=[];
  const meshes=[];root.traverse(node=>{if(node.isMesh)meshes.push(node);});
  const visibility=new PanelVisibility(root,meshes,{includeProfiles:true});
  let frames;
  try{frames=new Set([...visibility.frameFacades,...visibility.frameParts]);}finally{visibility.dispose();}
  root.traverse(n=>{
    if(isDrawingFloor(n))return;
    if(n.userData.type!==1005)return;
    const components=blockComponents(n);if(components.length<2)return;
    if(!isDocumentAssemblyModule({parts:components.map(documentInventoryPart)},{frameFacades:frames}))return;
    const names=[];for(let p=n;p&&p!==root;p=p.parent)if(p.userData.type===1005)names.unshift(p.name);
    result.push({node:n,components,path:names.join(' / '),depth:names.length-1});
  });
  const withParts=b=>b.components.some(n=>n.userData.category==='part');
  return result.sort((a,b)=>Number(withParts(b))-Number(withParts(a)) || a.path.localeCompare(b.path,'ru',{numeric:true}) || (a.node.userData.objectId-b.node.userData.objectId));
}
// A separate render graph shares immutable geometry/textures, owns materials,
// and never inherits temporary hide/explode/highlight state from the main view.
export function createAssembly(block,partNumbers=new Map()) {
  let modelRoot=block;while(modelRoot.parent&&!modelRoot.parent.isScene)modelRoot=modelRoot.parent;
  const meshes=[];modelRoot.traverse(n=>{if(n.isMesh)meshes.push(n);});
  const plan=createExplosionPlan(modelRoot,{rooms:roomObjects(modelRoot,meshes)}),fittings=plan.fittings;
  const hardware=n=>n.userData.type===4001||n.userData.category==='hardware'||fittings.has(n)||isPurchasedDocumentPart(documentInventoryPart(n));
  const root=new THREE.Group(), materials=new Map(), sourceComponents=blockComponents(block).sort((a,b)=>Number(hardware(a))-Number(hardware(b))), items=[];
  const sourceSet=new Set(sourceComponents),labelKey=value=>value.normalize('NFKC').toLocaleLowerCase('ru-RU');
  const usedLabels=new Set([...partNumbers.values()].map(part=>part.displayNumber).filter(Boolean).map(labelKey));
  const localLabel=base=>{
    let label=base,suffix=2;
    while(usedLabels.has(labelKey(label)))label=base+'-'+suffix++;
    usedLabels.add(labelKey(label));return label;
  };
  function material(m){if(!materials.has(m)){const copy=m.clone();if(copy.userData.contourShader)configureContourMaterial(copy);materials.set(m,copy);}return materials.get(m);}
  function copyVisuals(source,parent,inverse,atomic=false){
    if(isDrawingFloor(source))return;
    if(source.userData.category==='helper'||source.userData.category==='selection-highlight')return;
    if(drawable(source)){
      const copy=source.isMesh?new THREE.Mesh(source.geometry,Array.isArray(source.material)?source.material.map(material):material(source.material)):new THREE.LineSegments(source.geometry,material(source.material));
      copy.renderOrder=source.renderOrder;
      copy.matrix.copy(inverse.clone().multiply(originalWorldMatrix(source)));copy.matrixAutoUpdate=false;copy.userData.category=source.userData.category;parent.add(copy);
    }
    for(const child of source.children)if(atomic||!sourceSet.has(child))copyVisuals(child,parent,inverse,atomic);
  }
  for(const source of sourceComponents){
    const group=new THREE.Group(),world=originalWorldMatrix(source);
    const kind=hardware(source)?'hardware':source.userData.category==='object'?'object':'part';
    group.userData={category:kind,type:source.userData.type,objectId:source.userData.objectId};
    group.name=source.name;
    world.decompose(group.position,group.quaternion,group.scale);
    copyVisuals(source,group,world.clone().invert(),[4001,10001].includes(source.userData.type));
    const number=items.length+1;
    const displayNumber=kind==='hardware'?localLabel(`Ф${number}`):partNumbers.get(source)?.displayNumber||(kind==='object'?localLabel(`Об. ${number}`):'');
    root.add(group);items.push({source,group,number,displayNumber,name:source.name,id:source.userData.objectId,kind});
  }
  root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(root),center=bounds.getCenter(new THREE.Vector3()),span=Math.max(...bounds.getSize(new THREE.Vector3()));
  for(const item of items){
    item.group.position.sub(center);item.base=item.group.position.clone();
  }
  root.updateMatrixWorld(true);
  for(const item of items){
    item.bounds=new THREE.Box3().setFromObject(item.group);item.center=item.bounds.getCenter(new THREE.Vector3());
    item.delta=plan.deltaFor(item.source).clone();
  }
  const assembly={root,items,span,bounds:bounds.clone().translate(center.clone().negate()),materials:[...materials.values()],setAmount(amount){
    const value=THREE.MathUtils.clamp(Number.isFinite(amount)?amount:0,0,2);
    for(const item of items)item.group.position.copy(item.base).addScaledVector(item.delta,value);
    root.updateMatrixWorld(true);
  },dispose(){root.removeFromParent();root.clear();for(const m of materials.values())m.dispose();materials.clear();}};
  return assembly;
}

export function pickAssemblyItem(assembly,raycaster,{panelsOnly=false}={}) {
  assembly.root.updateWorldMatrix(true,true);
  const items=assembly.items.filter(i=>(!panelsOnly||i.kind==='part')&&visibleInHierarchy(i.group));
  const meshes=items.flatMap(i=>i.group.children.filter(n=>n.isMesh&&visibleInHierarchy(n)));
  const hit=raycaster.intersectObjects(meshes,false)[0];
  return hit?items.find(i=>i.group===hit.object.parent):null;
}

export function assemblyViewBounds(assembly) {
  const bounds=new THREE.Box3();
  for(const item of assembly.items)if(visibleInHierarchy(item.group))bounds.union(new THREE.Box3().setFromObject(item.group));
  return bounds.isEmpty()?assembly.bounds.clone():bounds;
}

export class BlockSelection {
  constructor(root,meshes,blocks=assemblyBlocks(root)){this.root=root;this.meshes=meshes;this.blocks=blocks;this.nodes=new Set(this.blocks.map(b=>b.node));this.selected=null;this.overlays=[];this.material=new THREE.MeshBasicMaterial({color:0xe7a13c,transparent:true,opacity:.34,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});}
  pick(raycaster,{nearestBlock=false}={}){
    this.root.updateWorldMatrix(true,true);
    const hit=raycaster.intersectObjects(this.meshes.filter(visibleInHierarchy),false)[0];
    if(!hit)return null;
    let candidate=null;
    for(let p=hit.object;p&&p!==this.root;p=p.parent){
      if(!this.nodes.has(p))continue;
      if(nearestBlock&&p.userData.type===1005)return p;
      if(!nearestBlock||!candidate)candidate=p;
    }
    return candidate;
  }
  select(node){
    this.clear();if(!this.nodes.has(node))return;this.selected=node;
    for(const mesh of this.meshes){let inside=false;for(let p=mesh;p;p=p.parent)if(p===node){inside=true;break;}
      if(!inside)continue;const overlay=new THREE.Mesh(mesh.geometry,this.material);overlay.userData.category='selection-highlight';overlay.renderOrder=5;overlay.raycast=()=>{};mesh.add(overlay);this.overlays.push(overlay);
    }
  }
  clearHighlights(){this.overlays.forEach(o=>o.removeFromParent());this.overlays=[];}
  clear(){this.clearHighlights();this.selected=null;}
  dispose(){this.clear();this.material.dispose();}
}
