import {documentLabel} from './document-locale.js';
import {documentFileName} from './document-archive.js';
import {cuttingMaterials,cuttingPartKey,cuttingPartNumber} from './document-cutting-data.js';
import {productionPanelKey} from './part-identity.js';
import {generateSketchcutDocuments} from './document-sketchcut-pages.js';
import {cuttingOmissions,cuttingSheetReferences,sharedCuttingPlan} from './document-supplement-pages.js';
import {TechnicalDocumentPages} from './document-technical-pages.js';
import {cuttingExportAttachments,cuttingSummaryPages,prepareCuttingOutput} from './document-cutting-output.js';
import {cuttingLabelFiles} from './document-cutting-labels.js';
import {mm} from './drawing-svg.js';


export function cuttingBatchQuantity(stamp={}){
  return Number.isSafeInteger(stamp.quantity)&&stamp.quantity>0?stamp.quantity:1;
}

export function prepareProductionCuttingPlan(report,{module='all',stamp={},cutting={}}={}){
  const selected=module==='all'?null:(report.modules||[]).find(item=>item.number===module);
  if(module!=='all'&&!selected)throw Error(documentLabel('Выберите модуль для раскроя.'));
  if(!cuttingMaterials(report,selected).materials.length)return null;
  const quantity=cuttingBatchQuantity(stamp);
  if(cutting.plan&&(cutting.plan.quantity??1)!==quantity)throw Error(documentLabel('Количество изделий изменилось. Пересчитайте карты раскроя.'));
  const plan=sharedCuttingPlan(report,selected,cutting.plan,{...cutting,quantity});
  const groups=plan.groups.map(group=>({...group,sheets:group.sheets.filter(sheet=>sheet.placements.length)}));
  return prepareCuttingOutput({...plan,groups},cutting);
}

export async function generateProductionCuttingFiles(report,options={},plan=prepareProductionCuttingPlan(report,options)){
  const {module='all',stamp={},includeStamp,drawingStyle,onProgress=()=>{},cancelled=()=>false}=options;
  const checkCancelled=()=>{if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');};
  checkCancelled();
  const folder=documentLabel('02_Раскрой/'),omittedName=documentLabel('Не размещённые детали.pdf');
  const labelNames=['Этикетки деталей.pdf','Этикетки остатков.pdf'].map(documentLabel);
  const files=[],names=new Set([omittedName,documentLabel('Сводка раскроя.pdf'),...labelNames].map(name=>name.toLocaleLowerCase('ru')));
  const claim=name=>{const key=name.toLocaleLowerCase('ru');if(names.has(key))return false;names.add(key);return true;};
  const references=plan&&cuttingSheetReferences(plan);
  for(const group of plan?.groups||[]){
    if(!group.sheets.length)continue;
    const base=documentFileName(group.material);
    let name=base.slice(0,130)+'.pdf';
    if(!claim(name)){
      name=base.slice(0,110)+'-'+group.thickness+documentLabel(' мм.pdf');
      for(let n=2;!claim(name);n++)name=base.slice(0,105)+'-'+group.thickness+documentLabel(' мм-')+n+'.pdf';
    }
    const title=documentLabel('Раскрой · ')+group.material;
    onProgress(title);
    const pages=await generateSketchcutDocuments(report,group,{...options,cuttingPlan:plan,sheetReferences:references,includeNativeNotes:true});
    checkCancelled();
    files.push({id:'production-cutting-'+(files.length+1),title,archivePath:folder+name,pages});
  }
  const omitted=cuttingOmissions(plan);
  if(omitted.length){
    onProgress(documentLabel('Не размещённые детали'));
    checkCancelled();
    const book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle,factoryTemplate:'production-bazis'});
    book.table(documentLabel('Детали, не размещённые на картах'),[documentLabel('Поз.'),documentLabel('Наименование'),documentLabel('Материал'),documentLabel('Размер, мм'),documentLabel('Кол.'),documentLabel('Причина')],[48,122,115,75,35,155],
      omissionRows(omitted),{section:'production-unplaced',moduleNumber:module==='all'?'':module});
    files.push({id:'production-unplaced',title:documentLabel('Не размещённые детали'),archivePath:folder+omittedName,pages:book.finish({includeContents:false})});
  }
  if(files.length&&options.cutting?.summary){
    files.unshift({id:'production-cutting-summary',title:documentLabel('Сводка раскроя'),archivePath:folder+documentLabel('Сводка раскроя.pdf'),pages:cuttingSummaryPages(report,plan,stamp)});
  }
  if(options.cutting?.labels&&plan?.sheetCount){
    onProgress(documentLabel('Этикетки деталей и остатков'));
    checkCancelled();
    for(const file of await cuttingLabelFiles(plan,stamp,{cancelled,labelSettings:options.cutting.labelFormat,sourceSha256:options.sourceSha256,productionQr:options.productionQr})){
      files.push({...file,archivePath:folder+file.title+'.pdf'});
    }
  }
  if(files.length){
    const attachments=cuttingExportAttachments(report,plan,options.cutting,stamp);
    if(attachments.length)files[0].attachments=attachments;
  }
  return files;
}

function omissionRows(omitted){
  const rows=new Map();
  for(const {part,reason,width,height,quantity=1} of omitted){
    const dims=Number.isFinite(width)&&Number.isFinite(height)?[width,height]:(part.drawing?.dimensions??part.dimensions??[]).slice(0,2);
    const size=dims.length===2&&dims.every(Number.isFinite)?dims.map(mm).join(' × '):'—';
    const key=JSON.stringify([cuttingPartNumber(part),productionPanelKey(part)||cuttingPartKey(part),part.name,part.material,size,reason]);
    const row=rows.get(key);
    if(row)row[4]+=quantity;
    else rows.set(key,[cuttingPartNumber(part),part.name,part.material,size,quantity,reason]);
  }
  return [...rows.values()];
}

export async function generateStandaloneCuttingFiles(report,options={}){
  if(options.cancelled?.())throw new DOMException(documentLabel('Отменено'),'AbortError');
  const plan=prepareProductionCuttingPlan(report,options);
  if(!plan)throw Error(documentLabel('В выбранном составе нет плитных деталей для раскроя.'));
  if(!plan.groups.length)throw Error(documentLabel('Нет включённых материалов для раскроя. Отметьте нужные материалы в настройках.'));
  const files=await generateProductionCuttingFiles(report,options,plan);
  if(!files.length)throw Error(documentLabel('Не удалось разместить детали на листах. Проверьте размеры листа и направление текстуры.'));
  return files;
}
