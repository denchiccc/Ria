import {documentLabel} from './document-locale.js';
import {generateDocuments} from './document-generate.js';
import {generateProcurementDocuments} from './document-procurement-pages.js';
import {collectPartDrawingRecords} from './document-part-pages.js';
import {collectGolaCuts} from './document-production-kinds.js';

export const DOCUMENT_FILE_TITLES={get assembly(){return documentLabel('Сборочные чертежи');},get steps(){return documentLabel('Пошаговая сборка');},get parts(){return documentLabel('Присадка и чертежи деталей');},get ['parts-length'](){return documentLabel('Присадка вдоль длины');},get cutting(){return documentLabel('Карты раскроя');},get ['cutting-specification'](){return documentLabel('Спецификация раскроя');},get procurement(){return documentLabel('Фурнитура, крепёж и кромка');}};
export async function generateDocumentBundle(report,options={}){
  const {module='all',onProgress=()=>{},cancelled=()=>false}=options;
  const selected=module==='all'?null:report.modules.find(m=>m.number===module);
  if(module!=='all'&&!selected)throw Error(documentLabel('Выберите модуль.'));
  const files=[];
  const add=async(id,build)=>{
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    onProgress(DOCUMENT_FILE_TITLES[id]+'…');const pages=await build();
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    if(pages.length)files.push({id,title:DOCUMENT_FILE_TITLES[id],pages});
  };
  const common={...options,module,includeCuttingPlans:false,includeHardwareInventory:false};
  const hasAssembly=selected?true:report.modules.length>0;
  if(hasAssembly)await add('assembly',()=>generateDocuments(report,{...common,pack:'assembly-classic'}));
  if((selected?[selected]:report.modules).some(m=>m.parts.length))await add('steps',()=>generateDocuments(report,{...common,pack:'steps'}));
  const partDrawing=options.partDrawing;
  const hasPartDrawings=collectPartDrawingRecords(report,{module,onlyMachined:partDrawing?.onlyMachined,mergeIdentical:partDrawing?.mergeIdentical}).length>0;
  const hasProfiles=!partDrawing?.onlyMachined&&collectGolaCuts(report,{module}).length>0;
  if(hasPartDrawings||hasProfiles)await add('parts',()=>generateDocuments(report,{...common,pack:'parts',compactParts:options.compactParts!==false}));
  if(hasPartDrawings&&partDrawing?.axes!=='length'&&partDrawing?.includeLengthPDF!==false)await add('parts-length',()=>generateDocuments(report,{...common,pack:'parts-length'}));
  await add('procurement',()=>generateProcurementDocuments(report,common));
  if(!files.length)throw Error(documentLabel('В выбранном составе нет данных для документов.'));
  return files;
}
