import {generateDocuments} from './document-generate.js';
import {generateProcurementDocuments} from './document-procurement-pages.js';
import {cuttingMaterials} from './document-cutting-data.js';
import {generateProductionCuttingFiles,prepareProductionCuttingPlan} from './document-production-cutting-files.js';
import {collectPartDrawingRecords} from './document-part-pages.js';
import {collectGolaCuts} from './document-production-kinds.js';

export const DOCUMENT_FILE_TITLES={assembly:'Сборочные чертежи',steps:'Пошаговая сборка',parts:'Присадка и чертежи деталей','parts-length':'Присадка вдоль длины',cutting:'Карты раскроя','cutting-specification':'Спецификация раскроя',procurement:'Фурнитура, крепёж и кромка'};
export async function generateDocumentBundle(report,options={}){
  const {module='all',onProgress=()=>{},cancelled=()=>false}=options;
  const selected=module==='all'?null:report.modules.find(m=>m.number===module);
  if(module!=='all'&&!selected)throw Error('Выберите модуль.');
  const files=[];
  const add=async(id,build)=>{
    if(cancelled())throw new DOMException('Отменено','AbortError');
    onProgress(DOCUMENT_FILE_TITLES[id]+'…');const pages=await build();
    if(cancelled())throw new DOMException('Отменено','AbortError');
    if(pages.length)files.push({id,title:DOCUMENT_FILE_TITLES[id],pages});
  };
  const common={...options,module,includeCuttingPlans:false,includeHardwareInventory:false};
  const hasAssembly=selected?true:report.modules.length>0;
  if(hasAssembly)await add('assembly',()=>generateDocuments(report,{...common,pack:'general'}));
  if((selected?[selected]:report.modules).some(m=>m.parts.length))await add('steps',()=>generateDocuments(report,{...common,pack:'steps'}));
  const partDrawing=options.partDrawing;
  const hasPartDrawings=collectPartDrawingRecords(report,{module,onlyMachined:partDrawing?.onlyMachined,mergeIdentical:partDrawing?.mergeIdentical}).length>0;
  const hasProfiles=!partDrawing?.onlyMachined&&collectGolaCuts(report,{module}).length>0;
  if(hasPartDrawings||hasProfiles)await add('parts',()=>generateDocuments(report,{...common,pack:'parts',compactParts:options.compactParts!==false}));
  if(hasPartDrawings&&partDrawing?.axes!=='length'&&partDrawing?.includeLengthPDF!==false)await add('parts-length',()=>generateDocuments(report,{...common,pack:'parts-length'}));
  if(cuttingMaterials(report,selected).materials.length){
    const plan=prepareProductionCuttingPlan(report,common);
    const cutting={...options.cutting,plan};
    if(plan.sheetCount){
      const maps=await generateProductionCuttingFiles(report,{...common,cutting},plan);
      await add('cutting',()=>maps.flatMap(file=>file.pages.map(page=>page.section==='production-cutting'
        ?{...page,section:'cutting-maps',moduleNumber:selected?.number||''}
        :page.section==='production-unplaced'?{...page,section:'cutting-unplaced'}:page)));
      const attachments=maps.flatMap(file=>file.attachments||[]);
      if(attachments.length)files.at(-1).attachments=attachments;
    }
    await add('cutting-specification',()=>generateDocuments(report,{...common,pack:'cutting-specification',cutting}));
  }
  await add('procurement',()=>generateProcurementDocuments(report,common));
  if(!files.length)throw Error('В выбранном составе нет данных для документов.');
  return files;
}
