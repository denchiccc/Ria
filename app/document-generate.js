import {documentLabel} from './document-locale.js';
import {DocumentRenderer} from './document-render.js';
import {generateTechnicalDocuments} from './document-technical-generate.js';
import {generateProductionAssemblyDocuments} from './document-production-assembly.js';
import {generateStepAssemblyDocuments} from './document-step-assembly.js';
import {generatePartDocuments} from './document-part-pages.js';
import {TechnicalDocumentPages} from './document-technical-pages.js';
import {cuttingMaterials} from './document-cutting-data.js';
import {appendCuttingDocumentPages} from './document-supplement-pages.js';
import {generateStandaloneCuttingFiles,prepareProductionCuttingPlan} from './document-production-cutting-files.js';
import {generateProcurementDocuments} from './document-procurement-pages.js';
import {appendNativeNotePages} from './document-native-notes.js';

async function generateCuttingSpecification(report,{module,stamp,includeStamp,drawingStyle,cutting,onProgress,cancelled}){
  const selected=module==='all'?null:report.modules.find(m=>m.number===module);
  if(module!=='all'&&!selected)throw Error(documentLabel('Выберите модуль для раскроя.'));
  if(!cuttingMaterials(report,selected).materials.length)throw Error(documentLabel('В выбранном составе нет плитных деталей для раскроя.'));
  const book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle});
  const tick=async text=>{onProgress(text);await new Promise(r=>setTimeout(r,0));if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');};
  await tick(documentLabel('Спецификация раскроя'));
  appendNativeNotePages(book,report,{module});
  const plan=prepareProductionCuttingPlan(report,{module,stamp,cutting});
  await appendCuttingDocumentPages(book,report,{...cutting,module:selected,plan,content:'specification',tick});
  return book.finish();
}

export async function generateDocuments(report,{pack='general',module='all',exploded=false,layout='standard',includeStamp=pack==='assembly-classic'||layout==='technical',dimensionMode='auto',drawingStyle,assemblyDrawing,partDimensions=false,compactParts=true,partDrawing,allowEmptyParts=false,stamp={},includeFrameFacades=false,includeHardwareInventory=true,edgeReservePercent=0,cutting={},onProgress=()=>{},cancelled=()=>false,rendererFactory=()=>new DocumentRenderer()}={}){
  // The saved layout values now control only the optional frame and stamp.
  // Every pack uses the same workshop sheet style and module composition.
  if(pack==='steps')return generateStepAssemblyDocuments(report,{module,stamp,includeStamp,drawingStyle,onProgress,cancelled,rendererFactory});
  if(pack==='parts-length')return generatePartDocuments(report,{module,stamp,includeStamp,drawingStyle,lengthOnly:true,partDrawing,allowEmpty:allowEmptyParts,onProgress,cancelled});
  if(pack==='parts')return generatePartDocuments(report,{module,stamp,includeStamp,drawingStyle,partDimensions,compactParts,partDrawing,onProgress,cancelled,...(compactParts!==false?{factoryTemplate:'production-bazis'}:{})});
  if(pack==='procurement')return generateProcurementDocuments(report,{module,stamp,includeStamp,drawingStyle,edgeReservePercent,cutting});
  if(pack==='cutting'){
    const files=await generateStandaloneCuttingFiles(report,{module,stamp,includeStamp,drawingStyle,edgeReservePercent,cutting,onProgress,cancelled});
    return files.flatMap(file=>file.pages.map(page=>page.section==='production-cutting'
      ?{...page,section:'cutting-maps',moduleNumber:module==='all'?'':module}
      :page.section==='production-unplaced'?{...page,section:'cutting-unplaced'}:page));
  }
  if(pack==='cutting-specification')return generateCuttingSpecification(report,{module,stamp,includeStamp,drawingStyle,cutting,onProgress,cancelled});
  if(pack==='assembly-classic')return generateProductionAssemblyDocuments(report,{classicAssembly:true,module,dimensionMode,drawingStyle,assemblyDrawing,stamp,includeStamp,onProgress,cancelled,rendererFactory});
  return generateTechnicalDocuments(report,{module,exploded,dimensionMode,drawingStyle,assemblyDrawing,stamp,includeStamp,includeFrameFacades,includeHardwareInventory,onProgress,cancelled,rendererFactory});
}
