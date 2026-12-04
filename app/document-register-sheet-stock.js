import {documentLabel,documentUnit} from './document-locale.js';
import {cuttingMaterialKey,cuttingPartKey} from './document-cutting-data.js';
import {mm} from './drawing-svg.js';

export function registerSheetStock(plan,parts,productQuantity){
  const counts=new Map(),problems=new Set();
  const materialKey=part=>cuttingMaterialKey(part.material,(part.drawing?.dimensions??part.dimensions)?.[2]);
  const keys=new Set(parts.map(materialKey));
  const groups=(plan.groups||[]).filter(group=>keys.has(group.key??cuttingMaterialKey(group.material,group.thickness)));
  const partKeys=new Set(parts.map(cuttingPartKey));
  const copies=plan.quantity===undefined?productQuantity:1;
  for(const group of groups){
    for(const sheet of group.sheets){
      if(sheet.placements?.length===0)continue;
      const stock=sheet.sourceStock??sheet.stock??group.sheet;
      if(!stock)continue;
      const source=stock.kind==='remnant'?documentLabel('Остаток со склада'):Number.isSafeInteger(stock.quantity)?documentLabel('Лист со склада'):documentLabel('Лист к закупке');
      const label=source+' · '+[stock.length,stock.width].map(mm).join(' × ')+documentLabel(' мм');
      counts.set(label,(counts.get(label)||0)+copies);
    }
    if(group.unplaced?.length)problems.add(documentLabel('Не размещено заготовок: ')+group.unplaced.length+'.');
  }
  for(const {part,reason} of plan.excluded||[]){
    if(partKeys.has(cuttingPartKey(part))&&keys.has(materialKey(part)))problems.add(reason);
  }
  for(const issue of plan.settingErrors||[]){
    const grain=issue.groupId&&(plan.grainGroups||[]).find(group=>group.id===issue.groupId);
    if(issue.key&&!keys.has(issue.key)||issue.partKey&&!partKeys.has(issue.partKey)||grain&&!grain.partKeys.some(key=>partKeys.has(key)))continue;
    problems.add(['width','length'].includes(issue.field)?documentLabel('Уточните формат листа в настройках раскроя.'):issue.reason);
  }
  const sheetStock=[...counts].map(([name,quantity])=>({name,quantity}));
  const sheetStatus=problems.size?(counts.size?documentLabel('Только по размещённым заготовкам. '):documentLabel('Количество листов не рассчитано. '))+[...problems].join(' '):
    counts.size?'':documentLabel('Количество листов не рассчитано.');
  return {sheetStock,sheetStatus};
}

// Quantity in the main row is an area per product. Stock is counted for the entire batch.
export function registerMaterialLines(row){
  return [
    [row.code,row.name,documentUnit(row.unit),row.quantity,row.orderQuantity,row.note],
    ...(row.sheetStock||[]).map(stock=>['',stock.name,documentLabel('шт.'),'',stock.quantity,'']),
    ...(row.sheetStatus?[['',row.sheetStatus,'','','','']]:[]),
  ];
}
