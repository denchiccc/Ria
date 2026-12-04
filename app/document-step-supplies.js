import {documentLabel} from './document-locale.js';
import {groupDocumentHardware} from './document-data.js';
import {buildProductionHardwareInventory} from './document-production-inventory.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const hardwareKey=row=>JSON.stringify([clean(row.name).toLocaleLowerCase('ru'),clean(row.code),row.unit||documentLabel('шт.')]);
const within=(node,parent)=>{for(let current=node;current;current=current.parent)if(current===parent)return true;return false;};

/** Preparation follows confirmed source ancestry. Geometric ownership still
 * controls the installed scene: the carcass can carry a drawer's rail bodies
 * while that drawer owns the complete named source kit in its preparation. */
export function assemblySupplyScopes(report,selectedModules){
  const selected=new Map(selectedModules.map(module=>[module.number,module]));
  const modules=new Map([...(report.modules||[]),...selectedModules].map(module=>[module.number,module]));
  const partOwners=new Map(),sourceOwners=new Map(),owners=new Map(),scopes=new Map();
  for(const module of modules.values())for(const part of module.parts||[])partOwners.set(part,module.number);
  for(const part of report.parts||[]){
    const owner=partOwners.get(part)??(modules.has(part.module?.number)?part.module.number:null);
    if(!owner)continue;
    for(let node=part.node;node&&node!==report.root;node=node.parent){
      if(!sourceOwners.has(node))sourceOwners.set(node,new Set());sourceOwners.get(node).add(owner);
    }
  }
  for(const [number] of selected)scopes.set(number,{hardware:[],root:report.root,owners});
  for(const record of report.hardware||[]){
    let sourceOwner=null;
    for(let node=record.node?.parent;node&&node!==report.root;node=node.parent){
      const candidates=sourceOwners.get(node);if(candidates?.size>1)break;
      if(candidates?.size===1){sourceOwner=candidates.values().next().value;break;}
    }
    // A selected block may physically use only one side of a kit belonging to
    // an unselected drawer. Retain that partial physical selection; importing
    // all source siblings would invent a complete kit in this document.
    const physicalOwner=record.module?.number,target=selected.has(sourceOwner)?sourceOwner:selected.has(physicalOwner)?physicalOwner:null;
    if(target){scopes.get(target).hardware.push(record);owners.set(record,target);}
  }
  return scopes;
}

function moduleAdditionalMaterials(report,module){
  if(Array.isArray(module.additionalMaterials))return module.additionalMaterials;
  return (report.additionalMaterials||[]).filter(row=>row.module===module||row.module?.number===module.number||!row.module&&(module.node!==report.root&&within(row.node,module.node)||(report.modules||[]).length<=1));
}

/** Rebuild the native purchase projection from the supply records, keeping the
 * complete project tree available for a source kit spanning physical modules.
 * Cached per-module inventories describe physical selection and cannot be
 * reused here. Quantities remain for one instance of the module. */
export function assemblyPreparationRows(report,module,scopes){
  const supply=scopes.get(module.number),hardware=supply?.hardware??module.hardware??[];
  const positions=new Map((report.hardwareRows||[]).map(row=>[hardwareKey(row),row.number]));
  const hardwareRows=groupDocumentHardware(hardware).map(row=>({...row,number:positions.get(hardwareKey(row))||''}));
  const selected={...module,node:supply?.root??report.root,parts:module.parts||[],hardware,hardwareRows};
  delete selected.hardwareInventoryRows;
  // selected.node deliberately supplies the whole source tree. Scope additive
  // attendance rows beforehand, otherwise root containment would import every
  // other module's consumables again into each preparation table.
  return buildProductionHardwareInventory({...report,modules:[selected],additionalMaterials:moduleAdditionalMaterials(report,module)},{module:selected.number}).rows;
}
