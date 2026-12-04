import {createExplosionPlan} from './explosion.js';
import * as THREE from '/vendor/three.module.js';
import {createOverallModel} from './overall-data.js';
import {originalWorldMatrix} from './assembly-data.js';
import {importedFittings} from './imported-fittings.js';
import {componentName} from './model-components.js';
import {collectSourceDimensions} from './document-source-dimensions.js';
import {collectFrameFacadeDrawings} from './document-frame-facades.js';
import {drawingRooms,isDrawingFloor} from './room-names.js';
import {appendDrawingRooms} from './document-wall-hatch.js';
import {isPurchasedDocumentPart,isDocumentAssemblyModule} from './document-module-filter.js';
import {documentInventoryPart,purchasedPartIdentity} from './document-inventory-part.js';
import {isGolaPart} from './document-production-kinds.js';
import {buildDocumentHardwareInventory} from './document-hardware-inventory.js';
import {collectDocumentAdditionalMaterials} from './document-additional-materials.js';
import {assignHardwareToDocumentModules} from './document-hardware-ownership.js';
import {collectModelNoteRecords} from './model-note-records.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const hardwareKey=item=>JSON.stringify([clean(item.name).toLocaleLowerCase('ru'),item.code||'',item.unit||'шт.']);
const hardwareType=n=>n.userData.type===4001||n.userData.type===3001||n.userData.category==='hardware';
const drillingName=name=>/^(?:[dдø⌀]\s*)?\d+(?:[.,]\d+)?\s*[xх×*]\s*\d+(?:[.,]\d+)?$/i.test(name)||/^(?:отверсти|сверлени|присадк|зенковк)/i.test(name);
const ownMeshes=node=>{
  const result=[];
  function visit(n){if(isDrawingFloor(n)||n!==node&&n.isGroup&&['part','hardware'].includes(n.userData.category))return;if(n.isMesh&&['panel','edge','hardware','object'].includes(n.userData.category))result.push(n);n.children.forEach(visit);}
  visit(node);return result;
};
function boundsOf(meshes,matrixFor){
  const box=new THREE.Box3(),p=new THREE.Vector3();
  for(const mesh of meshes){const a=mesh.geometry.attributes.position,index=mesh.geometry.index,matrix=matrixFor(mesh);if(!a)continue;
    for(let i=0;i<(index?.count??a.count);i++){p.fromBufferAttribute(a,index?index.getX(i):i).applyMatrix4(matrix);if(Number.isFinite(p.x+p.y+p.z))box.expandByPoint(p);}}
  return box;
}

// BAZIS can store installed fasteners beside cabinet blocks, not inside them.
// Only infer an owner from contact with a real part's local envelope, never from
// the enclosing cabinet box (which also contains empty space and other modules).
// A head can touch the next cabinet's outside face while the shaft belongs
// wholly to this cabinet. Prefer a unique real penetration over boundary-only
// contact; fittings entering parts of both cabinets remain shared/ambiguous.
function placeExternalHardware(hardware,parts,other){
  const tolerance=2,insideTolerance=.1,frames=new Map(),point=new THREE.Vector3(),closest=new THREE.Vector3();
  const partFrames=part=>{
    if(!frames.has(part))frames.set(part,ownMeshes(part.node).filter(m=>m.userData.category==='panel').map(mesh=>{
      mesh.geometry.computeBoundingBox();const world=originalWorldMatrix(mesh);
      const inverse=world.clone().invert(),e=inverse.elements;
      // Local plane distances become world millimetres, including scaled parts.
      const planeScale=[1/Math.hypot(e[0],e[4],e[8]),1/Math.hypot(e[1],e[5],e[9]),1/Math.hypot(e[2],e[6],e[10])];
      const inset=new THREE.Vector3(...planeScale.map(scale=>insideTolerance/scale)),inside=mesh.geometry.boundingBox.clone();inside.min.add(inset);inside.max.sub(inset);
      return {box:mesh.geometry.boundingBox,world,inverse,planeScale,inside};
    }));
    return frames.get(part);
  };
  for(const record of hardware){
    if(record.module!==other)continue;
    const meshes=[];record.node.traverse(n=>{if(n.isMesh&&['panel','edge','hardware','object'].includes(n.userData.category))meshes.push(n);});
    const box=boundsOf(meshes,originalWorldMatrix);if(box.isEmpty())continue;
    const candidates=parts.filter(p=>p.module!==other&&p.bounds.clone().expandByScalar(tolerance).intersectsBox(box));
    if(!candidates.length)continue;
    const points=[box.getCenter(new THREE.Vector3())];
    for(const mesh of meshes){
      const world=originalWorldMatrix(mesh),position=mesh.geometry.getAttribute('position');
      if(position)for(let i=0;i<position.count;i++)points.push(new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(world));
    }
    const matches=new Set(),interiors=new Set();
    for(const part of candidates){
      if(interiors.has(part.module))continue;
      for(const frame of partFrames(part))for(let i=0;i<points.length;i++){
        const p=points[i];
        point.copy(p).applyMatrix4(frame.inverse);frame.box.clampPoint(point,closest);
        if(closest.applyMatrix4(frame.world).distanceTo(p)>tolerance)continue;
        matches.add(part.module);
        const {min,max}=frame.box,s=frame.planeScale;
        if(i>0&&Math.min((point.x-min.x)*s[0],(max.x-point.x)*s[0],(point.y-min.y)*s[1],(max.y-point.y)*s[1],(point.z-min.z)*s[2],(max.z-point.z)*s[2])>insideTolerance){
          interiors.add(part.module);break;
        }
      }
    }
    if(matches.size&&new Set(candidates.map(part=>part.module)).size>1){
      // Coarse screw meshes can cross a thin panel between their vertices.
      // Check actual surface triangles before resolving a shared contact.
      const triangle=new THREE.Triangle();
      for(const part of candidates){
        if(interiors.has(part.module))continue;
        const penetrates=partFrames(part).some(frame=>{
          if(frame.inside.isEmpty())return false;
          return meshes.some(mesh=>{
            const position=mesh.geometry.getAttribute('position'),index=mesh.geometry.index,relative=frame.inverse.clone().multiply(originalWorldMatrix(mesh));
            if(!position)return false;
            for(let i=0;i+2<(index?.count??position.count);i+=3){
              triangle.a.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(relative);
              triangle.b.fromBufferAttribute(position,index?index.getX(i+1):i+1).applyMatrix4(relative);
              triangle.c.fromBufferAttribute(position,index?index.getX(i+2):i+2).applyMatrix4(relative);
              if(frame.inside.intersectsTriangle(triangle))return true;
            }
            return false;
          });
        });
        if(penetrates)interiors.add(part.module);
      }
    }
    const owners=interiors.size?interiors:matches;
    if(owners.size!==1)continue;
    const [module]=owners;other.hardware.splice(other.hardware.indexOf(record),1);
    record.module=module;module.hardware.push(record);
  }
}
export function groupDocumentHardware(items){
  const rows=new Map();
  for(const item of items){const key=hardwareKey(item);
    let row=rows.get(key);if(!row){row={name:item.name,code:item.code||'',quantity:0,unit:item.unit||'шт.',manualQuantity:0};rows.set(key,row);}
    row.quantity+=item.quantity??1;if(item.manual)row.manualQuantity+=item.quantity??1;}
  return [...rows.values()].map(r=>({...r,quantity:Math.round(r.quantity*1000)/1000})).sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})||a.code.localeCompare(b.code,'ru'));
}

const inventoryKey=index=>`Д${index+1}`;
const referenceKey=value=>clean(value).normalize('NFKC').toLocaleLowerCase('ru-RU');
function inventoryDisplayNumbers(parts){
  const used=new Set();
  for(const part of parts){
    const bazisPosition=String(part.node.userData.bazisPosition??'').trim();
    const bazisDesignation=String(part.node.userData.bazisDesignation??'').trim();
    if(bazisDesignation)part.designation=bazisDesignation;
    // A BAZIS position is a workshop label. Several physical panels can
    // legitimately share it; object identity and inventoryKey stay separate.
    const label=bazisPosition||bazisDesignation;
    if(!label)continue;
    part.number=part.displayNumber=label;
    part.displayNumberKind=bazisPosition?'position':'designation';
    used.add(referenceKey(label));
  }
  let next=parts.length;
  for(const part of parts){
    if(part.displayNumber)continue;
    let label=part.inventoryKey;
    while(used.has(referenceKey(label)))label=inventoryKey(next++);
    part.number=part.displayNumber=label;
    part.displayNumberKind='inventory';
    used.add(referenceKey(label));
  }
  return parts;
}
const moduleName=(node,root)=>{const names=[];for(let p=node;p&&p!==root;p=p.parent)if(p.userData.type===1005&&clean(p.name))names.unshift(clean(p.name));return names.join(' / ')||clean(node.name);};

function inventoryModuleNodes(root,rooms){
  const overall=createOverallModel(root,{rooms});
  try{return (overall.inventoryModules||overall.modules).map(module=>module.node);}
  finally{overall.dispose();}
}

function inventoryPartMetadata(node){
  const metadata=documentInventoryPart(node);
  return {...metadata,name:metadata.name||`Деталь ${node.userData.objectId??''}`,
    material:metadata.material||'Материал не указан'};
}

function walkInventory(root,rooms,{part,hardware,fittings}){
  function visit(node){
    const {userData}=node;
    if(rooms.has(node)||isDrawingFloor(node)||['helper','dimension','selection-highlight'].includes(userData.category))return;
    if(userData.type===4002&&/^axis$/iu.test(node.name.trim())&&
      /^(?:анимация|animation)$/iu.test(node.parent?.name?.trim()??'')&&
      !userData.drawing?.material&&userData.drawing?.dimensions?.[2]===0)return;
    if(node.isGroup&&(hardwareType(node)||fittings?.has(node))){hardware?.(node);return;}
    if(userData.category==='object')return;
    if(node.isGroup&&userData.category==='part'&&part(node)===false)return;
    node.children.forEach(visit);
  }
  visit(root);
}

function hasInventoryGeometry(meshes){
  const point=new THREE.Vector3();
  for(const mesh of meshes){
    if(mesh.userData.category==='edge')continue;
    const positions=mesh.geometry.attributes.position,index=mesh.geometry.index;
    if(!positions?.count)continue;
    const matrix=originalWorldMatrix(mesh);
    for(let i=0;i<(index?.count??positions.count);i++){
      point.fromBufferAttribute(positions,index?index.getX(i):i).applyMatrix4(matrix);
      if(Number.isFinite(point.x+point.y+point.z))return true;
    }
  }
  return false;
}

/** Numbered inventory in drawing order, without preparing the drawing package. */
export function documentPartNumbers(root,{rooms=new Set()}={}){
  rooms=drawingRooms(root,rooms).excluded;
  const parts=[];
  let moduleNodes;
  walkInventory(root,rooms,{part(node){
    if(!hasInventoryGeometry(ownMeshes(node)))return false;
    const part=inventoryPartMetadata(node);
    // Gola classification can consult a module's qualified name for a profile.
    // Only resolve drawing modules when an ancestor can supply that context.
    Object.defineProperty(part,'module',{get(){
      let hasGolaContext=false;
      for(let parent=node.parent;parent&&parent!==root;parent=parent.parent){
        if(/gola|golo|гола|голо/iu.test(parent.name)){hasGolaContext=true;break;}
      }
      if(!hasGolaContext)return undefined;
      moduleNodes??=new Set(inventoryModuleNodes(root,rooms));
      for(let parent=node;parent;parent=parent.parent){
        if(moduleNodes.has(parent))return {name:moduleName(parent,root)};
      }
      return undefined;
    }});
    if(!isPurchasedDocumentPart(part))parts.push({node,inventoryKey:inventoryKey(parts.length)});
  }});
  return inventoryDisplayNumbers(parts);
}

// Use saved transforms and source instances, never draw calls. Modules form a
// partition: a nested drawer belongs to its cabinet, a compound hinge is one item.
export function documentData(root,{rooms=new Set(),includeRooms=false,manual=[],title='Изделие',revision=null,partNumbers,documentOwners,locatorSource}={}){
  const context=drawingRooms(root,rooms);rooms=context.excluded;
  const modules=inventoryModuleNodes(root,rooms).map(node=>({node,name:moduleName(node,root),parts:[],hardware:[],bounds:new THREE.Box3()}));
  const fittings=importedFittings(root,{rooms});
  const parts=[],hardware=[],warnings=[];let excludedDrilling=0,other=null;
  function owner(node){for(let p=documentOwners?.get(node)||node;p;p=p.parent){const m=modules.find(m=>m.node===p);if(m)return m;}
    if(!other){other={node:root,name:modules.length?'Детали вне модулей':title,parts:[],hardware:[],bounds:new THREE.Box3()};modules.push(other);}return other;}
  walkInventory(root,rooms,{fittings,hardware(node){
    const u=node.userData;
    const identity=componentName(node.name),name=identity.name||`Фурнитура ${u.objectId??''}`;
    // BAZIS's "-Отв." is a drilling tag, not a purchased article/SKU.
    if(u.geometryStatus==='drilling'&&(!identity.code||/^[-–—]\s*отв\.?$/iu.test(identity.code))&&drillingName(name)){excludedDrilling++;return;}
    const m=owner(node),record={node,name,code:identity.code,quantity:1,unit:'шт.',module:m};
    m.hardware.push(record);hardware.push(record);
  },part(node){
    const u=node.userData;
    const meshes=ownMeshes(node).filter(mesh=>mesh.userData.category!=='edge');
    const bounds=boundsOf(meshes,originalWorldMatrix);
    if(bounds.isEmpty()){warnings.push(`Не удалось построить геометрию: ${clean(node.name)}.`);return false;}
    const inverse=originalWorldMatrix(node).invert(),local=boundsOf(meshes,mesh=>inverse.clone().multiply(originalWorldMatrix(mesh)));
    const metadata=inventoryPartMetadata(node);
    const dimensions=metadata.drawing?.dimensions||local.getSize(new THREE.Vector3()).toArray();
    const m=owner(node);
    const part={...metadata,dimensions,bounds,module:m,inventoryKey:inventoryKey(parts.length),sourceId:u.objectId};
    if(isPurchasedDocumentPart(part)){
      const record={...part,...purchasedPartIdentity(part),number:undefined,quantity:1,unit:'шт.',purchasedPart:true};
      m.hardware.push(record);hardware.push(record);
    }else{parts.push(part);m.parts.push(part);if(!isGolaPart(part))m.bounds.union(bounds);}
  }});
  inventoryDisplayNumbers(parts);
  if(partNumbers)for(const part of parts){
    const original=partNumbers.get(part.node);
    if(original)Object.assign(part,original);
  }
  if(other)placeExternalHardware(hardware,parts,other);
  const hardwareOwners=new Map(hardware.map(record=>[record.node,record.module]));
  const additionalOwner=node=>{for(let current=node;current;current=current.parent)if(hardwareOwners.has(current))return hardwareOwners.get(current);return owner(node);};
  const additionalMaterials=collectDocumentAdditionalMaterials(root,{rooms,owner:additionalOwner});
  for(const module of modules)module.additionalMaterials=additionalMaterials.filter(record=>record.module===module);
  if(other?.hardware.length&&modules.some(m=>m!==other))warnings.push(`Крепёж и фурнитура без однозначной привязки к блоку: ${other.hardware.length}. Они учтены в общем списке один раз.`);
  const inventoryModules=modules.filter(m=>m.parts.length||m.hardware.length||m.additionalMaterials.length);inventoryModules.forEach(m=>{m.number='—';m.hardwareRows=groupDocumentHardware(m.hardware);});
  const additions=manual.filter(r=>['hardware','fasteners'].includes(r.category)).map(r=>({...r,manual:true}));
  const hardwareRows=groupDocumentHardware([...hardware,...additions]);hardwareRows.forEach((r,i)=>r.number=`Ф${i+1}`);
  const positions=new Map(hardwareRows.map(r=>[hardwareKey(r),r.number]));
  for(const m of inventoryModules)for(const row of m.hardwareRows)row.number=positions.get(hardwareKey(row))||'';
  const bounds=new THREE.Box3();parts.filter(p=>!isGolaPart(p)).forEach(p=>bounds.union(p.bounds));
  const report={title,revision,root,rooms,roomObjects:context.roomObjects,includeRooms:includeRooms===true,parts,hardware,additionalMaterials,modules:inventoryModules,inventoryModules,hardwareRows,bounds,excludedDrilling,warnings,manualCount:additions.length,sourceDimensions:collectSourceDimensions(root,{rooms})};
  if(locatorSource)report.locatorSource=locatorSource;
  report.frameFacades=collectFrameFacadeDrawings(report);
  report.modules=inventoryModules.filter(m=>isDocumentAssemblyModule(m,{frameFacades:report.frameFacades}))
    .sort((a,b)=>Number(a.node===root)-Number(b.node===root)||a.bounds.min.x-b.bounds.min.x||a.bounds.min.z-b.bounds.min.z||a.bounds.min.y-b.bounds.min.y);
  report.modules.forEach((m,i)=>{m.number=`М${i+1}`;});
  report.hardwareOwnership=assignHardwareToDocumentModules(report);
  for(const m of inventoryModules){m.hardwareRows=groupDocumentHardware(m.hardware);for(const row of m.hardwareRows)row.number=positions.get(hardwareKey(row))||'';}
  for(const frame of report.frameFacades){const owner=frame.parts[0]?.module;frame.moduleNumber=owner?.number||'';frame.moduleName=owner?.name||'';}
  Object.assign(report,buildDocumentHardwareInventory(report,{manual:additions}));
  report.notes=collectModelNoteRecords(root,{modules:inventoryModules});
  return report;
}

// This detached graph never inherits hidden panels, explosion, batches, or
// selection overlays. It borrows geometry; disposing it must not dispose source.
export function documentScene(report,module=null,{exploded=false}={}){
  const root=new THREE.Group(),parts=(module?module.parts:report.parts).filter(p=>!isDrawingFloor(p.node)),hardware=(module?module.hardware:report.hardware).filter(p=>!isDrawingFloor(p.node)),markers=[],partDrawings=new WeakMap();
  const bounds=new THREE.Box3();parts.filter(p=>!isGolaPart(p)).forEach(p=>bounds.union(p.bounds));
  const plan=exploded?createExplosionPlan(report.root,{rooms:report.rooms}):null;
  const records=new Set([...parts,...hardware].map(r=>r.node));
  const partRecords=new Set(parts);
  function copy(source,parent,inverse,owner){
    if(isDrawingFloor(source))return;
    if(source!==owner&&records.has(source))return;
    if(['helper','dimension','selection-highlight'].includes(source.userData.category))return;
    if(source.isMesh&&['panel','edge','hardware','object'].includes(source.userData.category)||source.isLineSegments&&source.userData.category==='outline'){
      const n=source.isMesh?new THREE.Mesh(source.geometry,source.material):new THREE.LineSegments(source.geometry,source.material);
      n.matrix.copy(inverse.clone().multiply(originalWorldMatrix(source)));n.matrixAutoUpdate=false;n.userData.category=source.userData.category;parent.add(n);}
    source.children.forEach(c=>copy(c,parent,inverse,owner));
  }
  for(const record of [...parts,...hardware]){
    if(isDrawingFloor(record.node))continue;
    const group=new THREE.Group(),origin=originalWorldMatrix(record.node);origin.decompose(group.position,group.quaternion,group.scale);
    group.userData.assemblyKind=partRecords.has(record)?'panel':'hardware';
    if(record.drawing?.holes?.length)partDrawings.set(group,record.drawing);
    copy(record.node,group,origin.clone().invert(),record.node);root.add(group);
    if(plan)group.position.add(plan.deltaFor(record.node));root.updateMatrixWorld(true);
    if(record.number){const box=new THREE.Box3().setFromObject(group);markers.push({label:record.displayNumber||record.number,partNodeId:record.node.id,inventoryKey:record.inventoryKey,point:box.getCenter(new THREE.Vector3()),original:record.bounds.getCenter(new THREE.Vector3())});}
  }
  if(!module&&report.includeRooms)appendDrawingRooms(root,report.roomObjects);
  root.updateMatrixWorld(true);
  const visualBounds=new THREE.Box3().setFromObject(root);
  return {root,bounds,visualBounds,markers,partDrawings,dispose(){root.clear();}};
}
