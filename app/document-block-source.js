import * as THREE from '/vendor/three.module.js';
import {documentData} from './document-data.js';
import {sourceDimensionsForModule} from './document-source-dimensions.js';

const blockTypes=new Set([1002,1005]);
const within=(node,ancestor)=>{
  for(let current=node;current;current=current.parent)if(current===ancestor)return true;
  return false;
};

function copyPose(source,target){
  const {originalPosition,originalQuaternion}=source.userData;
  if(originalPosition)target.position.fromArray(originalPosition);else target.position.copy(source.position);
  if(originalQuaternion)target.quaternion.fromArray(originalQuaternion);else target.quaternion.copy(source.quaternion);
  target.scale.copy(source.scale);
}

// BAZIS can reuse both names and object IDs. Keep the native tree address as
// well as the ID, and fall back to a child path on older prepared scenes.
function instanceKey(block,model){
  const path=[];
  for(let node=block;node&&node!==model;node=node.parent)path.unshift(node.parent.children.indexOf(node));
  return JSON.stringify([block.userData.analysisKey??path.join('.'),block.userData.objectId??null]);
}

export function createDocumentBlockSource(modelRoot,blockNode,{rooms=new Set(),title='',report}={}){
  if(!modelRoot||!blockNode?.isGroup||!blockTypes.has(blockNode.userData.type)||!within(blockNode,modelRoot)){
    throw new Error('Выберите блок в текущей модели.');
  }
  const root=new THREE.Group(),scopedRooms=new Set(),sceneNodes=new WeakMap(),copies=new Map(),frames=new Map();
  if(modelRoot.userData.sourceFormat)root.userData.sourceFormat=modelRoot.userData.sourceFormat;

  // Preserve the full assembled transform chain (including scaled/rotated
  // parents) while leaving every outside component and its metadata behind.
  function parentFrame(node){
    if(!node)return root;
    if(frames.has(node))return frames.get(node);
    const frame=new THREE.Group();
    copyPose(node,frame);parentFrame(node.parent).add(frame);frames.set(node,frame);
    return frame;
  }
  function copyTree(node,parent){
    let copy;
    if(node.isMesh)copy=new THREE.Mesh(node.geometry,node.material);
    else if(node.isLineSegments)copy=new THREE.LineSegments(node.geometry,node.material);
    else if(node.isLine)copy=new THREE.Line(node.geometry,node.material);
    else copy=node.isGroup?new THREE.Group():new THREE.Object3D();
    copy.name=node.name;copy.renderOrder=node.renderOrder;copy.userData={...node.userData};
    copyPose(node,copy);parent.add(copy);
    copies.set(node,copy);sceneNodes.set(copy,node);
    if(rooms.has(node))scopedRooms.add(copy);
    for(const child of node.children)copyTree(child,copy);
    return copy;
  }
  copyTree(blockNode,parentFrame(blockNode.parent));
  const full=report?.root===modelRoot?report:documentData(modelRoot,{rooms});
  const partNumbers=new WeakMap(),documentOwners=new WeakMap(),bounds=new THREE.Box3();
  for(const part of full.parts){
    const copy=copies.get(part.node);
    if(copy){
      const {number,inventoryKey,displayNumber,displayNumberKind}=part;
      partNumbers.set(copy,{number,inventoryKey,displayNumber,displayNumberKind});
      bounds.union(part.bounds);
    }
  }
  const dimensions=full.sourceDimensions,scope={node:blockNode,bounds};
  if(dimensions.length){
    // Authored whole-product dimensions are sometimes stored under a cabinet.
    // Both measured anchors must fit in the projection of the selected block.
    const inside=dimensions.filter(d=>copies.has(d.node));
    const local=new Set(sourceDimensionsForModule(inside,scope,{modules:[scope]}));
    for(const d of inside)if(!local.has(d))delete copies.get(d.node).userData.modelDimension;
    // Conversely, a cabinet dimension may sit at the root of the model. Keep
    // it only when the original full drawing resolves its owner unambiguously.
    const outside=dimensions.filter(d=>!copies.has(d.node));
    for(const module of full.modules){
      if(!copies.has(module.node))continue;
      for(const d of sourceDimensionsForModule(outside,module,{modules:full.modules})){
        if(copies.has(d.node))continue;
        const copy=new THREE.Group(),{category,objectId,analysisKey,modelDimension}=d.node.userData;
        copy.name=d.node.name;copy.userData={category,objectId,analysisKey,modelDimension};
        copyPose(d.node,copy);parentFrame(d.node.parent).add(copy);
        copies.set(d.node,copy);sceneNodes.set(copy,d.node);
      }
    }
  }
  // Loose fittings can live outside their cabinet in the source. Consult the
  // ownership computed with *all* neighbours present, so shared contacts cannot
  // become exclusive simply because a neighbouring cabinet was cropped away.
  for(const item of full.hardware){
    const owner=copies.get(item.module?.node);
    if(!owner||copies.has(item.node))continue;
    const copy=copyTree(item.node,parentFrame(item.node.parent));
    documentOwners.set(copy,owner);
  }
  // A source folder beside a purchased fitting can carry extra consumption.
  // Bring only its attributed rows, without importing the folder's contents.
  for(const item of full.additionalMaterials){
    const owner=copies.get(item.module?.node);
    if(!owner||copies.has(item.node))continue;
    const copy=new THREE.Group();
    copy.name=item.node.name;
    const {objectId,analysisKey,additionalMaterials}=item.node.userData;
    copy.userData={objectId,analysisKey,additionalMaterials};
    root.add(copy);copies.set(item.node,copy);sceneNodes.set(copy,item.node);documentOwners.set(copy,owner);
  }
  root.updateMatrixWorld(true);
  return {root,rooms:scopedRooms,title:blockNode.name?.trim()||title||'Блок',
    blockNode,blockKey:instanceKey(blockNode,modelRoot),sceneNodes,partNumbers,documentOwners,
    locatorSource:{report:full,sceneNodes}};
}
