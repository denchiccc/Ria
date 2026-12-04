import {cuttingMaterials,cuttingMaterialKey} from './document-cutting-data.js';
import {documentEdgeInventory,roundEdgePurchaseMetres} from './document-edge-inventory.js';
import {buildProductionHardwareInventory} from './document-production-inventory.js';

function sheetUsage(material,group,quantity,excluded){
  const stocks=new Map();
  const partCount=material.partCount*quantity;
  const areaM2=material.parts.reduce((sum,part)=>{
    const [length,width]=part.drawing?.dimensions??part.dimensions;
    return sum+length*width;
  },0)*quantity/1e6;
  let placedCount=0;
  for(const sheet of group?.sheets??[]){
    if(!sheet.placements.length)continue;
    const stock=sheet.sourceStock??sheet.stock??group.sheet;
    const kind=stock.kind==='remnant'?'remnant':Number.isSafeInteger(stock.quantity)?'warehouse':'purchase';
    const key=JSON.stringify([material.key,kind,stock.length,stock.width]);
    if(!stocks.has(key))stocks.set(key,{key,kind,length:stock.length,width:stock.width,quantity:0});
    stocks.get(key).quantity++;
    placedCount+=sheet.placements.length;
  }
  let status='missing';
  if(excluded)status='excluded';
  else if(group&&placedCount===partCount&&!group.unplaced.length)status='complete';
  else if(placedCount||group?.unplaced.some(row=>row.code!=='sheet-settings'))status='partial';
  return {key:material.key,name:material.material,thickness:material.thickness,partCount,areaM2,
    status,placedCount,stocks:[...stocks.values()]};
}

// Report quantities and the chosen maps describe one and the same batch.
// Count occupied physical sheets, including manual map edits and their source stock formats.
export function projectMaterialUsage(report,{plan=null,materials={},quantity=plan?.quantity??1,edgeReservePercent=0,edgeOverhang=0}={}){
  const source=cuttingMaterials(report);
  const fullPlan=plan?.quantity===quantity&&plan.totalPartCount===report.parts.length*quantity?plan:null;
  const groups=new Map((fullPlan?.groups??[]).map(group=>[group.key,group]));
  const excludedKeys=new Set();
  for(const {part,code} of fullPlan?.excluded??[]){
    if(code==='material-excluded')excludedKeys.add(cuttingMaterialKey(part.material,(part.drawing?.dimensions??part.dimensions)[2]));
  }
  const sheets=source.materials.map(material=>{
    const settings=materials instanceof Map?materials.get(material.key):materials[material.key];
    const excluded=excludedKeys.has(material.key)||settings?.included===false;
    return sheetUsage(material,excluded?null:groups.get(material.key),quantity,excluded);
  });
  const inventory=documentEdgeInventory(report,{quantity,reservePercent:edgeReservePercent,overhangMm:edgeOverhang});
  const edges=inventory.rows.map(row=>({
    key:row.key,name:row.materialName,code:row.code,width:row.width,thickness:row.thickness,
    cleanMetres:row.cleanMetres,quantity:roundEdgePurchaseMetres(row.purchaseMetres),unit:'м',
    partial:row.unmeasuredAssignments>0,approximate:row.approximate,
  }));
  const hardware=buildProductionHardwareInventory(report).rows.map(row=>({
    key:JSON.stringify([row.name,row.code,row.unit,row.assemblyIdentity??'']),
    name:row.name,code:row.code,unit:row.unit,quantity:row.quantity*quantity,
  }));
  return {sheets,edges,hardware,excludedCount:source.excluded.length*quantity,
    unmeasuredEdgeCount:inventory.unmeasuredAssignments+inventory.unmeasuredParts.length,quantity};
}
