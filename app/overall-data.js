import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix} from './assembly-data.js';
import {drawingRooms,isDrawingFloor} from './room-names.js';
import {appendDrawingRooms} from './document-wall-hatch.js';
import {isPurchasedDocumentPart,isDocumentAssemblyModule} from './document-module-filter.js';
import {documentInventoryPart} from './document-inventory-part.js';
import {isGolaPart} from './document-production-kinds.js';
import {PanelVisibility} from './panel-visibility.js';

export const OVERALL_VIEWS={
  front:{name:'Спереди',horizontal:'x',vertical:'y',horizontalSign:1,verticalSign:1,direction:[0,0,1],up:[0,1,0]},
  top:{name:'Сверху',horizontal:'x',vertical:'z',horizontalSign:1,verticalSign:-1,direction:[0,1,0],up:[0,0,-1]},
  right:{name:'Справа',horizontal:'z',vertical:'y',horizontalSign:-1,verticalSign:1,direction:[1,0,0],up:[0,1,0]}
};
const body=n=>n.isMesh&&['panel','edge'].includes(n.userData.category);
const drawable=n=>n.isMesh&&['panel','edge','hardware'].includes(n.userData.category)||n.isLine&&n.userData.category==='outline';
const rejected=(n,rooms)=>rooms.has(n)||['object','helper','dimension','selection-highlight'].includes(n.userData.category);

// Use the actual vertices in the saved, assembled coordinate system. Rotating
// a local bounding box can overestimate a nonrectangular panel's dimensions.
function meshBounds(node,matrix){
  const result=new THREE.Box3(),point=new THREE.Vector3(),positions=node.geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++){
    point.fromBufferAttribute(positions,i).applyMatrix4(matrix);
    if(Number.isFinite(point.x+point.y+point.z))result.expandByPoint(point);
  }
  return result;
}

export function createOverallModel(source,{rooms=new Set(),includeRooms=false}={}){
  const context=drawingRooms(source,rooms);rooms=context.excluded;
  const root=new THREE.Group(),bounds=new THREE.Box3(),visualBounds=new THREE.Box3(),candidates=new Map();
  let meshCount=0;
  function visit(node,blocks=[],animated=false,fitting=false,purchased=false){
    if(rejected(node,rooms)||isDrawingFloor(node))return;
    animated ||= !!node.userData.animation;
    fitting ||= [3001,4001].includes(node.userData.type)||node.isGroup&&node.userData.category==='hardware';
    if(node.userData.type===1005&&!animated&&!fitting){
      const entry={node,bounds:new THREE.Box3(),inventoryBounds:new THREE.Box3(),parts:[],direct:false,inventoryDirect:false,hasFixedPanels:false,unassignedMovingPanels:false,parent:blocks.at(-1)||null};
      candidates.set(node,entry);blocks=[...blocks,entry];
    }
    if(node.isGroup&&node.userData.category==='part'&&!fitting){
      const part=documentInventoryPart(node);
      for(const entry of blocks)entry.parts.push(part);
      purchased ||= isPurchasedDocumentPart(part)||isGolaPart(part);
    }
    if(drawable(node)){
      const matrix=originalWorldMatrix(node);
      const copy=node.isMesh?new THREE.Mesh(node.geometry,node.material):new THREE.LineSegments(node.geometry,node.material);
      copy.matrix.copy(matrix);copy.matrixAutoUpdate=false;copy.renderOrder=node.renderOrder;
      copy.userData.category=node.userData.category;root.add(copy);
      if(node.isMesh){
        meshCount++;const box=meshBounds(node,matrix);visualBounds.union(box);
        if(body(node)&&!fitting){
          for(const entry of blocks)entry.inventoryBounds.union(box);
          if(!animated&&blocks.length)blocks.at(-1).inventoryDirect=true;
          if(!purchased){
            bounds.union(box);for(const entry of blocks)entry.bounds.union(box);
            const owner=blocks.at(-1);
            if(owner){
              if(animated)owner.unassignedMovingPanels=true;
              else{
                owner.direct=true;
                owner.hasFixedPanels=true;
              }
            }
          }
        }
      }
    }
    for(const child of node.children)visit(child,blocks,animated,fitting,purchased);
  }
  visit(source);
  if(includeRooms===true){appendDrawingRooms(root,context.roomObjects);for(const mesh of root.children)if(mesh.isMesh&&mesh.userData.drawingRoom)visualBounds.union(meshBounds(mesh,mesh.matrix));}
  root.updateMatrixWorld(true);
  // Resolve moving panels that had no fixed cabinet in their own branch.
  // Search along source ancestry only, and stop once the panel has an owner.
  // A wrapper around complete cabinets therefore keeps its separate modules.
  for(const entry of [...candidates.values()].reverse()){
    entry.isAssembly=entry.direct||entry.hasFixedPanels&&entry.unassignedMovingPanels;
    if(entry.parent){
      entry.parent.hasFixedPanels ||= entry.hasFixedPanels;
      if(!entry.isAssembly)entry.parent.unassignedMovingPanels ||= entry.unassignedMovingPanels;
    }
  }
  const inventoryModules=[...candidates.values()].filter(entry=>{
    if(entry.inventoryBounds.isEmpty()||!(entry.inventoryDirect||entry.isAssembly))return false;
    for(let p=entry.parent;p;p=p.parent)if(p.isAssembly)return false;
    return true;
  }).sort((a,b)=>a.inventoryBounds.min.x-b.inventoryBounds.min.x||a.inventoryBounds.min.z-b.inventoryBounds.min.z||a.inventoryBounds.min.y-b.inventoryBounds.min.y);
  // Reuse the viewer's confirmed frame boundaries. Profile-only facade frames
  // remain assemblies, while a bought rail or Gola piece is only inventory.
  const meshes=[];source.traverse(node=>{if(node.isMesh)meshes.push(node);});
  const visibility=new PanelVisibility(source,meshes,{includeProfiles:true});
  let frames;
  try{frames=new Set([...visibility.frameFacades,...visibility.frameParts]);}finally{visibility.dispose();}
  const modules=inventoryModules.filter(entry=>entry.isAssembly&&!entry.bounds.isEmpty()&&isDocumentAssemblyModule(entry,{frameFacades:frames}))
    .sort((a,b)=>a.bounds.min.x-b.bounds.min.x||a.bounds.min.z-b.bounds.min.z||a.bounds.min.y-b.bounds.min.y);
  modules.forEach((entry,i)=>{entry.number=i+1;entry.name=entry.node.name||`Блок ${entry.node.userData.objectId}`;entry.id=entry.node.userData.objectId;entry.size=entry.bounds.getSize(new THREE.Vector3());});
  return {root,bounds,visualBounds,modules,inventoryModules,meshCount,roomObjects:context.roomObjects,includeRooms:includeRooms===true,dispose(){root.clear();}};
}

export function projectOverallBox(box,view){
  const v=typeof view==='string'?OVERALL_VIEWS[view]:view;
  const h=[box.min[v.horizontal]*v.horizontalSign,box.max[v.horizontal]*v.horizontalSign].sort((a,b)=>a-b);
  const y=[box.min[v.vertical]*v.verticalSign,box.max[v.vertical]*v.verticalSign].sort((a,b)=>a-b);
  return {left:h[0],right:h[1],bottom:y[0],top:y[1],width:h[1]-h[0],height:y[1]-y[0]};
}
