import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix} from './explosion.js';
import {drawingRooms} from './room-names.js';
import {importedFittings} from './imported-fittings.js';
import {componentName} from './model-components.js';
import {documentHardwareIdentity,isDocumentDrillingPlaceholder} from './document-hardware-inventory.js';
import {documentInventoryPart,purchasedPartIdentity} from './document-inventory-part.js';
import {isPurchasedDocumentPart} from './document-module-filter.js';
import {isProductionTechnicalRow} from './document-production-inventory.js';
import {geometryCache,touches} from './document-surface-contact.js';

const hardwareType=node=>[3001,4001].includes(node.userData.type)||node.userData.category==='hardware';
const ignored=new Set(['helper','dimension','selection-highlight']);
const solid=new Set(['panel','hardware','object']);
const identityKey=({name,code})=>JSON.stringify([name.toLocaleLowerCase('ru'),code.toLocaleLowerCase('ru')]);
const article=code=>/^[-–—](?:\s*отв\.?)?$/iu.test(code)?'':code;
const product=value=>{
  const {name,code}=componentName(value);
  return {name,code:article(code)};
};
const partOperations=({userData:{drawing}})=>[...(drawing?.holes||[]),...(drawing?.grooves||[]).filter(operation=>operation.sourceKind==='profile-hole')];
function knownIdentity(source,candidates){
  const first=candidates[0];
  return first&&candidates.every(record=>record.key===first.key)?first:source;
}

function savedBounds(node,owners,rooms){
  const bounds=new THREE.Box3();
  function visit(current){
    if(rooms.has(current)||ignored.has(current.userData.category)||current!==node&&owners.has(current))return;
    if(current.isMesh&&solid.has(current.userData.category)&&current.geometry.hasAttribute('position')){
      if(!current.geometry.boundingBox)current.geometry.computeBoundingBox();
      bounds.union(current.geometry.boundingBox.clone().applyMatrix4(originalWorldMatrix(current)));
    }
    current.children.forEach(visit);
  }
  visit(node);
  return bounds;
}

export function createPartHardwareLookup(root,{rooms,fittings}={}){
  rooms=drawingRooms(root,rooms).excluded;
  const byPart=new WeakMap(),bySource=new Map(),byName=new Map(),records=[],owners=new Set();
  if(root.userData.sourceFormat==='pro100')return ()=>[];
  fittings??=importedFittings(root,{rooms});
  function visit(node,insideHardware=false){
    if(rooms.has(node)||ignored.has(node.userData.category))return;
    const native=node.isGroup&&(hardwareType(node)||fittings.has(node));
    const metadata=!insideHardware&&!native&&node.isGroup&&node.userData.category==='part'?documentInventoryPart(node):null;
    const purchased=metadata&&isPurchasedDocumentPart(metadata);
    if(native||purchased){
      if(!insideHardware)owners.add(node);
      if(isDocumentDrillingPlaceholder(node))return;
      const source=product(node.name);
      const identity=purchased?purchasedPartIdentity(metadata):documentHardwareIdentity(node);
      const record={node,sourceId:node.userData.objectId,name:identity.name,code:article(identity.code)};
      if(isProductionTechnicalRow(record))return;
      record.key=identityKey(record);
      record.sourceKey=identityKey(source);
      // Nested fasteners can have their own drilling under a purchased kit.
      // Keep their names available, but use the outer fitting for body contact.
      if(!insideHardware)records.push(record);
      if(!byName.has(record.sourceKey))byName.set(record.sourceKey,[]);
      byName.get(record.sourceKey).push(record);
      if(record.sourceId!=null){
        if(!bySource.has(record.sourceId))bySource.set(record.sourceId,[]);
        bySource.get(record.sourceId).push(record);
      }
    }
    if(!native&&node.userData.category==='object')return;
    for(const child of node.children)visit(child,insideHardware||native||Boolean(purchased));
  }
  visit(root);
  for(const record of records)record.bounds=savedBounds(record.node,owners,rooms);

  return part=>{
    if(byPart.has(part))return byPart.get(part);
    for(let node=part;node;node=node.parent)if(rooms.has(node))return [];
    const rows=new Map(),resolvedNames=new Set(),named=new Map(),explicit=new Map();
    function add({name,code},sourceKey){
      if(!name)return;
      resolvedNames.add(sourceKey);
      rows.set(identityKey({name,code}),{name,code});
    }
    for(const operation of partOperations(part)){
      if(operation.fastenerKey&&operation.fastenerName){
        const source=product(operation.fastenerName);
        const sourceKey=identityKey(source);
        if(!explicit.has(operation.fastenerKey)){
          const matches=(bySource.get(operation.fastenerSourceId)||[]).filter(record=>record.sourceKey===sourceKey);
          explicit.set(operation.fastenerKey,{identity:knownIdentity(source,matches),sourceKey});
        }
      }
      const source=product(operation.name),key=identityKey(source);
      const candidates=byName.get(key)?.filter(record=>record.node!==part);
      if(candidates?.length&&!named.has(key))named.set(key,knownIdentity(source,candidates));
    }
    const partRecord={node:part},bounds=savedBounds(part,owners,rooms).expandByScalar(2);
    const candidates=records.filter(record=>record.node!==part&&!record.bounds.isEmpty()&&bounds.intersectsBox(record.bounds));
    const cache=geometryCache([partRecord,...records]);
    try{
      for(const record of candidates){
        if(rows.has(record.key)||!touches(record,partRecord,cache,named.has(record.sourceKey)?2:.25))continue;
        add(record,record.sourceKey);
      }
    }finally{cache.dispose();}

    // Some older scenes name the fitting but omit its originating instance.
    for(const {identity,sourceKey} of explicit.values())if(identity.code||!resolvedNames.has(sourceKey))add(identity,sourceKey);
    for(const [key,record] of named)if(!resolvedNames.has(key))add(record,key);
    const result=[...rows.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})||a.code.localeCompare(b.code,'ru'));
    byPart.set(part,result);
    return result;
  };
}
