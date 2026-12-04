/** Inventory-only source folders can be siblings of the manufactured drawer
 * they equip. Resolve that relationship only when the nearest source ancestor
 * contains exactly one documentable module. Source nodes and part ownership
 * remain intact; callers refresh their aggregate hardware rows afterwards. */
export function assignHardwareToDocumentModules(report){
  const modules=report.modules||[],selected=new Set(modules),inventory=report.inventoryModules||modules,transferred=[],unassigned=[];
  const within=(node,parent)=>{for(let current=node;current;current=current.parent)if(current===parent)return true;return false;};
  const source=node=>({sourceId:node?.userData?.objectId??null,sourceAddress:node?.userData?.analysisKey??null,name:String(node?.name||'')});
  const owners=new Map();
  for(const record of report.hardware||[]){if(selected.has(record.module))continue;const owner=record.module;if(!owners.has(owner))owners.set(owner,[]);owners.get(owner).push(record);}
  for(const [owner,records]of owners){
    let target=null,ancestor=null,reason='no-documentable-source-sibling',candidates=[];
    for(let parent=owner?.node?.parent;parent&&parent!==report.root;parent=parent.parent){
      const possible=modules.filter(module=>within(module.node,parent));
      if(!possible.length)continue;
      ancestor=parent;candidates=possible;
      if(possible.length===1)target=possible[0];else reason='ambiguous-source-siblings';
      break;
    }
    if(!target){unassigned.push({owner:source(owner?.node),reason,ancestor:ancestor?source(ancestor):null,candidates:candidates.map(module=>module.number),hardware:records.map(record=>source(record.node))});continue;}
    for(const record of records){
      if(owner?.hardware)owner.hardware=owner.hardware.filter(item=>item!==record);
      target.hardware??=[];if(!target.hardware.includes(record))target.hardware.push(record);
      record.module=target;
      transferred.push({hardware:source(record.node),from:source(owner?.node),to:{...source(target.node),moduleNumber:target.number},ancestor:source(ancestor),quantity:record.quantity??1});
    }
    // Native attendance rows below the same source scope belong to its fitting
    // rather than to a ghost cabinet. They remain additive consumption.
    for(const row of report.additionalMaterials||[])if(row.module===owner)row.module=target;
    if(owner)delete owner.hardwareInventoryRows;delete target.hardwareInventoryRows;
  }
  for(const module of new Set([...inventory,...modules]))module.additionalMaterials=(report.additionalMaterials||[]).filter(row=>row.module===module);
  return {transferred,unassigned};
}
