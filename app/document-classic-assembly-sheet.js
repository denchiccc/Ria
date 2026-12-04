import {isDocumentAssemblyModule} from './document-module-filter.js';
import {documentLabel} from './document-locale.js';
import {wrapDocumentText} from './document-pages.js';
import {documentModuleLabel,documentModuleServiceKind} from './document-module-order.js';
import {assemblyProjectionAreas} from './document-module-projections.js';
import {moduleMountingMeasurements} from './model-auto-dimensions.js';
import {drawDocumentView,MountingOrdinatesFitError} from './document-drawing.js';
import {ASSEMBLY_VIEW_LABELS,portraitSpecificationOptions} from './document-technical-pages.js';
import {compactAssemblyTable,productionAssemblySchedules,drawProductionAssemblyTable,drawProductionAssemblySketch,flowProductionAssemblyTables,productionAssemblyMinimumFont} from './document-production-assembly-layout.js';
import {assemblyHingeCups} from './document-hinge-cups.js';
import {explodedDrawingArea} from './document-model-locator.js';
import {applyClassicPanelPositions} from './document-classic-positions.js';
import {sourceDimensionsForModule} from './document-source-dimensions.js';
import {assemblyMountingSchedules} from './document-mounting-schedules.js';
import {isAssemblyMountRail} from './document-shelf-mounts.js';
import {cuttingPartNumber} from './document-cutting-data.js';
import {partTextWidth} from './part-annotations.js';
import {orientedDocumentScene} from './document-module-orientation.js';
import {registerAssemblyDimensionView} from './document-assembly-snap.js';

function numberedModule(module){
  const name=String(module.name??'').trim();
  const segments=name.split(' / '),pattern=/^(?:(?:№|[мm])\s*\d+(?=$|\s)|\d+$)/iu;
  const match=pattern.exec(segments[0]);
  if(segments.slice(1).some(segment=>pattern.test(segment)))return null;
  if(!match)return null;
  const digits=match[0].match(/\d+/u)[0],number=Number(digits);
  if(!Number.isSafeInteger(number))return null;
  const badge=match[0].replace(/\s/gu,'');
  return {badge,title:badge+name.slice(match[0].length),number};
}

function identities(modules){
  const native=new Map(modules.map(item=>[item,numberedModule(item)]));
  const counts=new Map();
  for(const label of native.values())if(label)counts.set(label.number,(counts.get(label.number)??0)+1);
  for(const [item,label] of native)if(label&&counts.get(label.number)>1)native.set(item,null);
  // Fall back also when an authored number would be indistinguishable from
  // another module's generated position. Resolving one clash can expose another.
  for(;;){
    const used=new Map();
    for(const item of modules){
      const key=String(native.get(item)?.badge??item.number).toUpperCase().replace('M','М');
      const group=used.get(key)??[];group.push(item);used.set(key,group);
    }
    const rejected=[...used.values()].filter(group=>group.length>1).flat().filter(item=>native.get(item));
    if(!rejected.length)break;
    for(const item of rejected)native.set(item,null);
  }
  return new Map(modules.map(item=>[item,native.get(item)??{badge:item.number,title:documentModuleLabel(item),number:null}]));
}

export function referenceServiceKind(item){
  return documentModuleServiceKind(item)??(/^(?:фартук(?:и)?|backsplash(?:es)?)(?=$|\s)/iu.test(item.name)?'backsplash':null);
}

export function referenceAssemblyModules(report,modules){
  const labels=identities(modules),source=report.locatorSource;
  if(source?.report?.modules){
    const originals=source.report.modules.filter(item=>item.bounds&&!item.bounds.isEmpty()&&isDocumentAssemblyModule(item,{frameFacades:source.report.frameFacades}));
    const fullLabels=identities(originals),byNode=new Map([...fullLabels].map(([item,label])=>[item.node,label]));
    for(const item of modules){
      const original=source.sceneNodes?.get(item.node);
      if(byNode.has(original))labels.set(item,byNode.get(original));
    }
  }
  const cabinets=modules.filter(item=>!referenceServiceKind(item));
  if(cabinets.length&&cabinets.every(item=>labels.get(item).number!=null)){
    cabinets.sort((a,b)=>labels.get(a).number-labels.get(b).number);
    modules=[...cabinets,...modules.filter(referenceServiceKind)];
  }
  return {modules,labels};
}

const defaultViews=['front','right','top'];
export function referenceAssemblyViews(requested){
  // The front elevation carries the hinge heights even in old templates that
  // saved just a side or rear view. Honour additional selected projections.
  return requested?.length?['front',...requested.filter(view=>view!=='front')]:defaultViews;
}

export function referenceProjectionAreas(area,views,bounds){
  const side=views.find(view=>view==='right'||view==='left');
  if(views.length!==3||!views.includes('front')||!views.includes('top')||!side)return assemblyProjectionAreas(area,views);
  const {x,y,w,h}=area,gap=5;
  const width=Math.max(1,bounds.max.x-bounds.min.x),depth=Math.max(1,bounds.max.z-bounds.min.z);
  const sideWidth=(w-gap)*Math.max(.27,Math.min(.49,depth/(width+depth)));
  const frontX=x+sideWidth+gap,frontWidth=w-sideWidth-gap,upperHeight=(h-gap)*.61;
  return [
    {view:'front',x:frontX,y,w:frontWidth,h:upperHeight},
    {view:side,x,y,w:sideWidth,h:upperHeight},
    {view:'top',x,y:y+upperHeight+gap,w,h:h-upperHeight-gap},
  ].map(cell=>({...cell,label:ASSEMBLY_VIEW_LABELS[cell.view]}));
}

function layoutModule(page,tables,markerCount,fontSize,titleHeight,hasSketch,minimumScale=1){
  const area=page.content,tableWidth=Math.max(1,...tables.map(table=>table.width));
  const scheduleHeight=list=>list.reduce((n,table)=>n+table.titleHeight+table.height+table.gap,0);
  const contentHeight=scale=>(area.height-8)*scale-titleHeight;
  const labelSpace=markerCount*fontSize*.66;
  const sketchSpace=height=>hasSketch?Math.max(labelSpace,tables.length?height*.57:height-12):20;
  // Give the views their normal space first. Tighten row spacing before
  // shrinking type. Enlarge the paper only when the minimum type won't fit.
  const normalHeight=contentHeight(1);
  const compact=hasSketch&&scheduleHeight(tables)*Math.min(1,area.width/tableWidth)>normalHeight-sketchSpace(normalHeight)-10;
  if(compact)tables=tables.map(compactAssemblyTable);
  const tableHeight=scheduleHeight(tables);
  const minimumTableScale=productionAssemblyMinimumFont/7.08;
  let paperScale=minimumScale;
  while(area.width*paperScale<tableWidth*minimumTableScale||
        contentHeight(paperScale)<tableHeight*minimumTableScale+sketchSpace(contentHeight(paperScale))+10)paperScale*=Math.SQRT2;
  const available=contentHeight(paperScale);
  page.width*=paperScale;page.height*=paperScale;
  page.assemblyPaperScale=paperScale;
  for(const key of ['x','y','width','height','bottom'])area[key]*=paperScale;
  const sketchHeight=sketchSpace(available);
  const tableScale=Math.min(1,area.width/tableWidth,(available-sketchHeight-10)/Math.max(1,tableHeight));
  const sketchY=area.y+titleHeight;
  return {sketch:{x:area.x,y:sketchY,w:area.width,h:sketchHeight},tables,tableScale,tableY:sketchY+sketchHeight+10};
}

function localPositionMarkers(markers,item,tables){
  const partIds=new Set(item.parts.map(part=>part.node?.id).filter(id=>id!=null));
  const profiles=new Set(tables.filter(table=>table.kind==='production-module-profiles')
    .flatMap(table=>table.rows.flatMap(row=>row.numbers??[row.number])));
  const seen=new Set();
  return markers.filter(marker=>{
    if(!partIds.has(marker.partNodeId)&&!profiles.has(marker.label))return false;
    if(seen.has(marker.label))return false;
    seen.add(marker.label);return true;
  });
}

function renderSize(area){
  const scale=Math.min(2,1800/Math.max(area.w,area.h));
  return {width:Math.max(48,Math.round(area.w*scale)),height:Math.max(48,Math.round(area.h*scale)),padding:12,pixelRatio:1.3};
}

function legendLines(text,width){
  const lines=[];
  for(const word of text.split(/\s+/u)){
    const last=lines.length-1;
    if(last<0||partTextWidth(lines[last]+' '+word,6)>width)lines.push(word);
    else lines[last]+=' '+word;
  }
  return lines;
}

// A position here must match the very same panel on the isometric callout
// and in the local parts schedule, including single-module document scopes.
function identifyMounts(entries,parts,aliases){
  const byNode=new Map(parts.map(p=>[p.node,p]));
  const number=p=>p&&(aliases.get(p.inventoryKey??p.number)?.[0]||cuttingPartNumber(p));
  for(const entry of entries){
    if(entry.parts?.length!==2)continue;
    const mount=byNode.get(entry.parts[0]),host=byNode.get(entry.parts[1]);
    if(!mount||!host)continue;
    entry.mountPosition=number(mount);entry.drillPosition=number(host);
    if(entry.kind!=='shelf-height')continue;
    const rail=isAssemblyMountRail(mount.name),base=/^(?:дно|низ|днище|bottom|base)(?=$|[^\p{L}])/iu.test(mount.name.trim());
    if(rail)entry.mountLabel=documentLabel('Планка');
    else if(base)entry.mountLabel=documentLabel('Дно');
    else if(entry.fittingType==='pin')entry.mountLabel=documentLabel('Полкодержатель');
    else if(entry.fittingType==='eccentric')entry.mountLabel=documentLabel('Стяжка полки');
    if((rail||base)&&mount.bounds&&!mount.bounds.isEmpty()){
      const low=mount.bounds.min.y-entry.bottomBase.y,high=entry.topBase.y-mount.bounds.max.y;
      if(Math.min(low,high)>=-.01)entry.edgeSetback={edge:high<low?'top':'bottom',value:Math.max(0,Math.min(low,high))};
    }
  }
}

export function drawReferenceAssemblyModule(book,renderer,report,item,model,data,{pageSize,fontSize=8,views,dimensionMode,quantity,label,locator,
  separateSpecifications=false,specificationSections}){
  const {title,badge}=label;
  function modulePage(pageTitle,section,options){
    const sheet=book.page(pageTitle,section,options);
    sheet.productionModuleName=title;sheet.productionModuleStampName=title;sheet.assemblyDisplayNumber=badge;
    sheet.moduleNumbers=[item.number];sheet.moduleNames=[item.name];sheet.moduleGroupQuantity=1;
    sheet.moduleInstances=[{number:item.number,name:item.name}];
    return sheet;
  }
  const options={...pageSize,moduleNumber:item.number,quantity};
  const page=modulePage(title,'production-module',options);
  page.assemblyModuleSheet=true;page.assemblyClassicSheet=true;
  page.assemblyEditScope='classic-module:'+JSON.stringify(item.node?.userData?.analysisKey??[item.node?.userData?.objectId??null,item.number]);
  page.assemblyViews=views;page.assemblyServiceKind=referenceServiceKind(item);
  page.assemblyNativeModuleId=item.node?.userData?.objectId;
  const aliases=applyClassicPanelPositions(report,item,model);
  const tables=productionAssemblySchedules(data,{parts:item.parts,aliases,landscape:page.width>page.height});
  const markers=localPositionMarkers(model.markers,item,tables);
  const hasSketch=!model.visualBounds.isEmpty();
  const titleLines=book.includeStamp?[]:wrapDocumentText(title,page.content.width,10);
  const cups=hasSketch?assemblyHingeCups(report,item):[];
  const mountingEntries=hasSketch&&dimensionMode!=='none'?moduleMountingMeasurements(item,model.worldToDrawing):[];
  identifyMounts(mountingEntries,item.parts,aliases);
  tables.unshift(...assemblyMountingSchedules(mountingEntries));
  const visibleTables=tables.filter(table=>!specificationSections||specificationSections.has(table.kind));
  page.assemblySpecificationsSeparate=separateSpecifications&&visibleTables.length>0;
  const inlineTables=separateSpecifications?[]:visibleTables;
  const original={width:page.width,height:page.height,content:{...page.content},count:page.items.length};
  let layout,minimumScale=1;
  for(let attempt=0;;attempt++){
    layout=layoutModule(page,inlineTables,markers.length,fontSize,titleLines.length*14,hasSketch,minimumScale);
    titleLines.forEach((line,index)=>book.text(line,page.content.x,page.content.y+10+index*14,10,true));
    if(!hasSketch)break;
    try{
      drawModuleGeometry(book,renderer,report,item,model,tables,layout.sketch,{fontSize,views,dimensionMode,locator,cups,mountingEntries,hasFaceSchedule:visibleTables.some(table=>table.kind==='production-face-joints')});
      break;
    }catch(error){
      // Match the one-module-per-sheet rule already used for dense schedules.
      // A larger sheet gives the real drill rows room at the same type size.
      if(!(error instanceof MountingOrdinatesFitError)||attempt>=8)throw error;
      minimumScale=page.assemblyPaperScale*Math.SQRT2;
      page.width=original.width;page.height=original.height;page.content={...original.content};
      page.items.length=original.count;delete page.modelLocator;delete page.assemblyEditViews;
    }
  }
  if(!hasSketch){
    page.assemblyViews=[];
    book.text(documentLabel('Нет геометрии изделия'),layout.sketch.x,layout.sketch.y+11,9);
  }

  let y=layout.tableY;
  for(const table of layout.tables){
    const x=page.content.x+(page.content.width-table.width*layout.tableScale)/2;
    y=drawProductionAssemblyTable(book,table,{x,y,scale:layout.tableScale});
  }
  if(page.assemblySpecificationsSeparate)flowProductionAssemblyTables(book,visibleTables,{openPage:continued=>{
    const caption=title+documentLabel(continued?' · спецификации · продолжение':' · спецификации');
    const sheet=modulePage(caption,'production-module-schedules',portraitSpecificationOptions(options));
    if(!book.includeStamp){
      const lines=wrapDocumentText(caption,sheet.content.width,10);
      lines.forEach((text,index)=>book.text(text,sheet.content.x,sheet.content.y+10+index*14,10,true));
      sheet.content.y+=lines.length*14;
      sheet.content.height=sheet.content.bottom-sheet.content.y;
    }
    return sheet;
  }});
  return page;
}

function drawModuleGeometry(book,renderer,report,item,model,tables,area,{fontSize,views,dimensionMode,locator,cups,mountingEntries,hasFaceSchedule}){
  const gap=8;
  const hasLevels=views.includes('front')&&dimensionMode!=='none'&&(cups.length||mountingEntries.length);
  const heightLegend=documentLabel('↑ от низа, ↓ от верха. Для петель — от края фасада, для остальных высот — от края корпуса. Номера у размеров — позиции устанавливаемых деталей. Размеры в мм.');
  const widthLegend=mountingEntries.some(entry=>entry.kind==='partition-width')?documentLabel('→ от левого края корпуса, ← от правого.'):'';
  const faceLegend=mountingEntries.some(entry=>entry.kind==='face-joint')?documentLabel(hasFaceSchedule?
    'Крестики на виде спереди — отверстия в пласти. Их координаты даны в таблице от краёв сверлимой детали.':
    'Крестики на виде спереди обозначают отверстия в пласти.'):'';
  const legend=hasLevels?legendLines([heightLegend,widthLegend,faceLegend].filter(Boolean).join(' '),area.w-4):[];
  const drawingHeight=area.h-legend.length*8;
  const iso={...area,w:views.length?(area.w-gap)*.43:area.w,h:drawingHeight};
  const orthographic=views.length?explodedDrawingArea(book,locator,item,{...area,x:iso.x+iso.w+gap,w:area.w-iso.w-gap,h:drawingHeight}):null;
  const previewScene=()=>orientedDocumentScene(report,item);
  const render=renderer.render(model,'iso',{...renderSize(iso),previewScene});
  render.markers=localPositionMarkers(render.markers??[],item,tables).filter(marker=>marker.xy||typeof render.project==='function');
  const start=book.current.items.length;
  drawProductionAssemblySketch(book,render,iso,{scale:Math.max(10,fontSize)/14.16,classicLeaders:true});
  const image=book.current.items.slice(start).find(item=>item.kind==='image');
  if(image)registerAssemblyDimensionView(book.current,render,{x:image.x,y:image.y,w:image.w,h:image.h},iso,model,fontSize);

  if(!orthographic)return;
  const ownDimensions=dimensionMode==='source'?sourceDimensionsForModule(report.sourceDimensions??[],item,{modules:report.modules}):null;
  let hasOrdinates=false;
  for(const cell of referenceProjectionAreas(orthographic,views,model.bounds)){
    const projection=renderer.render(model,cell.view,{...renderSize(cell),previewScene});
    const result=drawDocumentView(book,projection,cell,{mountingEntries,dimensions:dimensionMode!=='none',sourceDimensions:ownDimensions,
      autoFallback:true,dimensionFontSize:fontSize,sourceDimensionFontSize:fontSize,
      hingeCups:cups,editModel:model,labelAboveModel:true});
    if(result.spans.some(s=>s.witnesses))hasOrdinates=true;
  }
  if(hasOrdinates)legend.forEach((text,i)=>book.text(text,area.x+2,area.y+drawingHeight+6+i*8,6));
}
