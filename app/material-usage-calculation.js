import {createCuttingPlan,cuttingMaterials,cuttingPartKey} from './document-cutting-data.js';
import {materialSheetSettings} from './document-sheet-format.js';
import {projectMaterialUsage} from './project-material-usage.js';

// A quick calculation is read-only. An open whole-model layout can include manual moves.
export function calculateMaterialUsage(report,{settings,plan,formats={}}={}){
  const cutting=settings?.cutting??{};
  const quantity=settings?.stamp?.quantity??1;
  const kerf=cutting.kerf??4,trim=cutting.trim??10;
  const inputs=cuttingMaterials(report).materials;
  const materials=Object.fromEntries(inputs.map(material=>[
    material.key,{...materialSheetSettings(material,cutting.materials?.[material.key]),...formats[material.key]},
  ]));
  const useCurrent=!!plan&&plan.quantity===quantity&&!Object.keys(formats).length;
  if(!useCurrent){
    // The editor skips grain groups wholly outside the enabled materials.
    const excluded=new Set(inputs.filter(m=>!materials[m.key].included).flatMap(m=>m.parts.map(cuttingPartKey)));
    const grainGroups=(cutting.grainGroups??[]).filter(g=>!g.partKeys?.length||!g.partKeys.every(k=>excluded.has(k)));
    const edgeSettingsMode=cutting.edgeSettingsMode??(settings?'manual':'model');
    plan=createCuttingPlan(report,{...cutting,edgeSettingsMode,materials,quantity,kerf,trim,grainGroups});
    const invalid=plan.settingErrors.find(e=>!e.key&&!e.groupId&&!e.partKey);
    if(invalid)throw Error(invalid.reason);
  }
  const usage=projectMaterialUsage(report,{plan,materials,quantity,edgeReservePercent:settings?.edgeReservePercent,edgeOverhang:cutting.edgeOverhang});
  const sheets=usage.sheets.map(row=>{
    const sheet=materials[row.key];
    return {...row,allowNewSheets:sheet.allowNewSheets!==false,length:sheet.length,width:sheet.width};
  });
  return {...usage,sheets,kerf,trim,planSource:useCurrent?'current':'calculated'};
}
