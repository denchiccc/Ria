import {documentLabel,documentMessage} from './document-locale.js';
import {documentProductionOrderData,productionScope,isProductionFacadePanel} from './document-production-order-data.js';
import {generateProductionDocuments} from './document-production-pages.js';
import {sharedCuttingPlan} from './document-supplement-pages.js';
import {createCuttingPlan} from './document-cutting-data.js';
import {generateProductionAssemblyDocuments} from './document-production-assembly.js';
import {generatePartDocuments,collectPartDrawingRecords} from './document-part-pages.js';

/** Plain rectangular parts are fully described by the production list. Only
 * actual machining/shape work receives another workshop drawing. */
export function needsProductionDrawing(part){
  const d=part.drawing;
  if(!d||d.error)return true;
  if(['holes','grooves','cutouts','clipPlanes'].some(key=>d[key]?.length))return true;
  const [w,h]=d.dimensions||[];
  if(!Number.isFinite(w)||!Number.isFinite(h)||!Array.isArray(d.contour)||d.contour.length!==4)return true;
  const expected=new Set(['left','right','bottom','top']);
  for(const segment of d.contour){
    if(segment.type!=='line'||!Array.isArray(segment.a)||!Array.isArray(segment.b))return true;
    const [a,b]=[segment.a,segment.b];let side;
    if(Math.abs(a[0])<.025&&Math.abs(b[0])<.025)side='left';
    else if(Math.abs(a[0]-w)<.025&&Math.abs(b[0]-w)<.025)side='right';
    else if(Math.abs(a[1])<.025&&Math.abs(b[1])<.025)side='bottom';
    else if(Math.abs(a[1]-h)<.025&&Math.abs(b[1]-h)<.025)side='top';
    if(!side||!expected.delete(side))return true;
    const axis=side==='left'||side==='right'?1:0,extent=axis===1?h:w;
    if(Math.abs(Math.min(a[axis],b[axis]))>.025||Math.abs(Math.max(a[axis],b[axis])-extent)>.025)return true;
  }
  return expected.size!==0;
}

function drawingView(report,parts,frames){return {...report,parts,frameFacades:frames,modules:(report.modules||[]).map(module=>({...module,parts:module.parts.filter(part=>parts.includes(part))}))};}

export async function generateProductionBundle(report,options={}){
  const {module='all',onProgress=()=>{},cancelled=()=>false}=options,scope=productionScope(report,module);
  // Schedules can report missing stock settings without blocking drawings or listing a partial stock count as complete.
  const quantity=options.stamp?.quantity??1;
  const selected=scope===report?null:scope.modules[0];
  const saved=options.cutting?.plan;
  const plan=saved?.quantity===quantity?sharedCuttingPlan(report,selected,saved,options.cutting):createCuttingPlan(report,{...options.cutting,module:selected,quantity});
  const orderData=documentProductionOrderData(report,{...options,cuttingPlan:plan}),files=[];
  if(!orderData.materials.length&&!orderData.partMaterials.length&&!orderData.hardware.length)throw Error(documentLabel('В выбранном составе нет деталей и комплектующих для производства.'));
  const tick=async text=>{if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');onProgress(text);await new Promise(resolve=>setTimeout(resolve,0));if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');};
  const add=async(id,title,archivePath,build)=>{
    await tick(title);const pages=await build();if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');if(pages.length)files.push({id,title,archivePath,pages});
  };
  await add('production-specification',documentLabel('Спецификация для производства'),documentLabel('01_Ведомости/Спецификация для производства.pdf'),()=>generateProductionDocuments(report,{...options,productionData:orderData}));
  await add('production-assembly',documentLabel('Сборочные чертежи'),documentLabel('03_Чертежи/СБ чертежи.pdf'),()=>generateProductionAssemblyDocuments(report,{...options,classicAssembly:true}));
  const {partDrawing}=options;
  const frames=scope.frameFacades||[];
  const frameParts=new Set(frames.flatMap(frame=>frame.parts||[]));
  const facades=(scope.parts||[]).filter(part=>isProductionFacadePanel(part)||frameParts.has(part));
  const facadeParts=new Set(facades);
  const bodies=(scope.parts||[]).filter(part=>!facadeParts.has(part)&&needsProductionDrawing(part));
  const recordsOptions={onlyMachined:partDrawing?.onlyMachined,mergeIdentical:partDrawing?.mergeIdentical};
  for(const [id,title,parts,selectedFrames] of [['production-parts',documentLabel('Присадка деталей корпуса'),bodies,[]],['production-facades',documentLabel('Присадка фасадов'),facades,frames]]){
    const view=drawingView(scope,parts,selectedFrames);
    if(collectPartDrawingRecords(view,recordsOptions).length)await add(id,title,documentMessage`03_Чертежи/${title}.pdf`,()=>generatePartDocuments(view,{...options,module:'all',compactParts:true,pageFormat:'A4',factoryTemplate:'production-bazis',plainFacadeNote:id==='production-facades'}));
  }
  const lengthView=drawingView(scope,[...bodies,...facades],frames);
  if(partDrawing?.axes!=='length'&&partDrawing?.includeLengthPDF!==false&&collectPartDrawingRecords(lengthView,recordsOptions).length){
    await add('production-parts-length',documentLabel('Присадка вдоль длины'),documentLabel('03_Чертежи/Присадка вдоль длины.pdf'),()=>generatePartDocuments(lengthView,{...options,module:'all',lengthOnly:true,plainFacadeNote:true}));
  }
  return {files,orderData,cuttingPlan:plan};
}
