import {buildProductionHardwareInventory} from './document-production-inventory.js';

// A fitting may live beside the cabinet in BAZIS. Use the owner resolved
// with the entire model present, including its neighbours.
export function assemblyBlockHardwareRows(report,block){
  const withinBlock=node=>{
    for(let current=node;current;current=current.parent)if(current===block)return true;
    return false;
  };
  const belongs=record=>withinBlock(record.node)||withinBlock(record.module?.node);
  const scope={
    root:block,
    rooms:report.rooms,
    parts:report.parts.filter(part=>withinBlock(part.node)),
    hardware:report.hardware.filter(belongs),
    additionalMaterials:report.additionalMaterials.filter(belongs),
  };
  return buildProductionHardwareInventory(scope).rows;
}
