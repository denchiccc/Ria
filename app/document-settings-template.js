import {normalizeAssemblySpecificationSections,normalizeAssemblyViews} from './document-technical-pages.js';

const DOCUMENT_FIELDS=[
  'pack','layout','includeStamp','includeRooms','dimensionMode',
  'partDimensions','compactParts','edgeReservePercent','includeFrameFacades',
];
const CUTTING_FIELDS=['kerf','trim','subtractEdges','jointing','jointingAllowance','optimization','workshopExtraSheets','direction','stripOrder','partOrder','paper','printMode','summary','operators','csv','dxf','dxfOrigin','labels','labelFormat','minRemnantLength','minRemnantWidth','edgeOverhang','minStripWidth','maxCutLength','printMapParts','printMaterialSummary','printEdgeMarks','printGrooves'];
const SHEET_FIELDS=['length','width','lengthManual','widthManual','grainAxis','respectGrain','included','subtractEdges'];

function pick(source,fields){
  return Object.fromEntries(fields.filter(field=>Object.hasOwn(source||{},field)).map(field=>[field,source[field]]));
}

// Templates share workshop preferences. Instance keys and order identity belong
// to the currently open model and remain in its own saved settings.
export function documentSettingsTemplate(settings={}){
  const cutting=settings?.cutting||{};
  const materials=Object.fromEntries(Object.entries(cutting.materials||{})
    .filter(([,sheet])=>sheet&&typeof sheet==='object'&&!Array.isArray(sheet))
    .map(([key,sheet])=>[key,pick(sheet,SHEET_FIELDS)]));
  return {
    ...pick(settings,DOCUMENT_FIELDS),
    ...(Object.hasOwn(settings||{},'exploded')?{exploded:settings.explodedExplicit===true&&settings.exploded===true,explodedExplicit:true}:{}),
    drawingStyle:pick(settings?.drawingStyle,['hiddenLineColor','factoryTemplate']),
    ...(settings?.partDrawing?{partDrawing:pick(settings.partDrawing,['axes','density','fontScale','holeTable','showCutoutDimensions','includeLengthPDF','onlyMachined','mergeIdentical'])}:{}),
    ...(settings?.assemblyDrawing?{assemblyDrawing:{
      ...pick(settings.assemblyDrawing,['orientation','fontSize','classicIncludeStamp','classicAxonometricOnly','classicSeparateSpecifications']),
      ...(Object.hasOwn(settings.assemblyDrawing,'classicSpecificationSections')?
        {classicSpecificationSections:normalizeAssemblySpecificationSections(settings.assemblyDrawing.classicSpecificationSections)}:{}),
      ...(Object.hasOwn(settings.assemblyDrawing,'classicViews')?{classicViews:normalizeAssemblyViews(settings.assemblyDrawing.classicViews)}:{}),
      ...(Object.hasOwn(settings.assemblyDrawing,'views')?{views:normalizeAssemblyViews(settings.assemblyDrawing.views)}:{}),
    }}:{}),
    cutting:{...pick(cutting,CUTTING_FIELDS),edgeSettingsMode:cutting.edgeSettingsMode==='model'?'model':'manual',materials},
    stamp:pick(settings?.stamp,['company','developer','quantity']),
  };
}

export function applyDocumentSettingsTemplate(template,current={}){
  const shared=documentSettingsTemplate(template);
  const materials={...current.cutting?.materials};
  for(const [key,sheet] of Object.entries(shared.cutting.materials)){
    const {stock,allowNewSheets}=materials[key]||{};
    materials[key]={...sheet,...(Array.isArray(stock)?{stock}:{}),...(allowNewSheets===false?{allowNewSheets}:{})};
  }
  return {
    ...current,...shared,
    drawingStyle:{...current.drawingStyle,...shared.drawingStyle},
    ...(shared.partDrawing?{partDrawing:{...current.partDrawing,...shared.partDrawing}}:{}),
    ...(shared.assemblyDrawing?{assemblyDrawing:{...current.assemblyDrawing,...shared.assemblyDrawing}}:{}),
    cutting:{...current.cutting,...shared.cutting,
      materials},
    stamp:{...current.stamp,...shared.stamp},
  };
}
