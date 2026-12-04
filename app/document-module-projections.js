import {documentLabel} from './document-locale.js';
import {sourceDimensionsForModule} from './document-source-dimensions.js';
import * as THREE from '/vendor/three.module.js';
import {ASSEMBLY_VIEW_LABELS,normalizeAssemblyViews} from './document-technical-pages.js';
import {drawDocumentView} from './document-drawing.js';
import {moduleInteriorMeasurements} from './model-auto-dimensions.js';
import {partTextWidth} from './part-annotations.js';
import {mm} from './drawing-svg.js';
import {wrapDocumentText} from './document-pages.js';

const axes={front:['x','y'],back:['x','y'],left:['z','y'],right:['z','y'],top:['x','z'],bottom:['x','z']};
const normal={front:[0,0,1],back:[0,0,-1],left:[-1,0,0],right:[1,0,0],top:[0,1,0],bottom:[0,-1,0]};

export function assemblyProjectionAreas(area,requested){
  const views=normalizeAssemblyViews(requested),gap=10;
  const columns=Math.max(1,Math.min(views.length,Math.round(Math.sqrt(views.length*area.w/area.h))));
  const rows=Math.ceil(views.length/columns),w=(area.w-gap*(columns-1))/columns,h=(area.h-gap*(rows-1))/rows;
  return views.map((view,i)=>({view,label:ASSEMBLY_VIEW_LABELS[view],x:area.x+(i%columns)*(w+gap),y:area.y+Math.floor(i/columns)*(h+gap),w,h}));
}

function projectedMeasurements(entries,views,module){
  const groups=new Map(views.map(view=>[view,new Map()]));
  const positions=new Map((module.parts??[]).map(part=>[part.node,part.displayNumber||part.number||part.name]));
  for(const {a,b,kind,away,offset,value,parts} of entries){
    const axis=['x','y','z'].find(axis=>Math.abs(b[axis]-a[axis])>.01);
    const visible=views.filter(view=>axes[view].includes(axis)&&(kind!=='runner-height'||view==='front'));
    // Use the most informative selected plane once. If the original offset
    // points out of that plane, shift the line along its other visible axis.
    const view=visible.find(view=>axes[view].includes(away))??visible[0];
    if(!view)continue;
    const cross=axes[view].find(key=>key!==axis),c=a.clone(),d=b.clone();
    c[cross]+=offset;d[cross]+=offset;
    // Equal widths in the same bay share one dimension. Different bays
    // retain their own endpoints even when their numerical width matches.
    const commonWidth=kind==='section'||kind==='shelf',coords=commonWidth?[axis]:axes[view];
    const key=(commonWidth?'width':kind)+[a,b].map(point=>coords.map(key=>Math.round(point[key]*100)).join(',')).sort().join('|');
    const group=groups.get(view);
    if(!group.has(key))group.set(key,{id:key,measurementKind:kind,value,members:new Set(),normal:new THREE.Vector3(...normal[view]),points:[a,b,c,d,c.clone().lerp(d,.5)]});
    for(const part of parts??[])group.get(key).members.add(positions.get(part)||part.name);
  }
  return groups;
}

export function assemblyInteriorDimensions(module,model,views,enabled=true){
  const entries=enabled?moduleInteriorMeasurements(module,model.worldToDrawing):[];
  return {entries,measurements:projectedMeasurements(entries,views,module)};
}

// Render and fit each camera once. The two sheets use the exact same image
// and page coordinates; measurement geometry and position leaders are vectors.
export function drawModuleProjections(book,renderer,model,module,area,{views,fontSize=8,aliases,drawPositions,sourceDimensions=null,dimensions=true,autoDimensions=true,previewScene}){
  const cells=assemblyProjectionAreas(area,views),selected=cells.map(cell=>cell.view);
  const {entries,measurements}=assemblyInteriorDimensions(module,model,selected,dimensions&&autoDimensions);
  const dimensionItems=[],notes=[];
  let primary,pending=[];
  for(const [index,cell] of cells.entries()){
    const markerWidth=model.markers?.reduce((width,m)=>Math.max(width,partTextWidth(m.label,fontSize)),0)??0;
    const gutter=drawPositions&&index===0&&markerWidth?Math.min(cell.w*.23,Math.max(18,markerWidth+14)):0;
    const inner={...cell,x:cell.x+gutter,w:cell.w-2*gutter};
    const render=renderer.render(model,cell.view,{width:Math.max(32,Math.round(inner.w)),height:Math.max(32,Math.round(inner.h-16)),padding:12,pixelRatio:2.5,previewScene});
    const start=book.current.items.length,measuredDimensions=[...measurements.get(cell.view).values()];
    const result=drawDocumentView(book,render,inner,{dimensions,sourceDimensions,measuredDimensions,autoFallback:autoDimensions,dimensionFontSize:fontSize,sourceDimensionFontSize:fontSize,editModel:model});
    const kindNames={gap:documentLabel('Просвет'),shelf:documentLabel('Ширина полки'),section:documentLabel('Ширина проёма'),'section-depth':documentLabel('Глубина проёма'),'runner-height':documentLabel('Высота до центра крепёжного отверстия направляющей')};
    for(const record of result.diagnostics.unplaced){
      const measurement=measurements.get(cell.view).get(record.measurementId);
      if(measurement)notes.push(kindNames[measurement.measurementKind]+' ('+[...measurement.members].join(', ')+') — '+mm(measurement.value)+documentLabel(' мм'));
    }
    const items=book.current.items.splice(start),image=items.find(item=>item.kind==='image');
    if(!image)throw Error(documentLabel('Не удалось сформировать проекцию модуля.'));
    if(dimensions)dimensionItems.push(...items);
    if(!drawPositions)continue; // The classic sheet already has its position leaders on the isometric view.
    if(index===0){
      primary=render;
      pending=drawPositions(book,render,cell,render.markers??[],{fontSize,aliases,limit:Infinity,imageBox:image});
    }else book.current.items.push(...items.filter(item=>!item.dimensionSource));
  }
  const size=model.bounds.getSize(new THREE.Vector3());
  const caption=autoDimensions?documentLabel('Габариты (Ш × В × Г), мм: ')+size.toArray().map(mm).join(' × '):'';
  const depth=entries.filter(entry=>entry.kind==='section-depth').sort((left,right)=>left.a.x-right.a.x);
  const depthCaption=depth.length&&selected.every(view=>!axes[view].includes('z'))?documentLabel('Глубина проёмов слева направо, мм: ')+depth.map(entry=>mm(entry.value)).join(' · '):'';
  const positions=new Map((module.parts??[]).map(part=>[part.node,part.displayNumber||part.number||part.name]));
  for(const entry of entries){
    const axis=['x','y','z'].find(axis=>Math.abs(entry.a[axis]-entry.b[axis])>.01);
    if(entry.kind==='section-depth'||entry.kind==='runner-height'||selected.some(view=>axes[view].includes(axis)))continue;
    const name={gap:documentLabel('Просвет'),shelf:documentLabel('Ширина полки'),section:documentLabel('Ширина проёма')}[entry.kind];
    const parts=entry.parts.map(part=>positions.get(part)||part.name).join(', ');
    notes.push(name+' ('+parts+') — '+mm(entry.value)+documentLabel(' мм'));
  }
  return {dimensionItems,editViews:book.current.assemblyEditViews,views:selected,caption,depthCaption,primary,pending,notes};
}

export function drawMeasuredModulePage(book,projection,area){
  const page=book.current;
  page.assemblyDimensionSheet=true;
  if(projection.editViews)page.assemblyEditViews=projection.editViews;
  page.assemblyViews=[...projection.views];
  book.current.items.push(...projection.dimensionItems);
  let y=area.y+area.h+10;
  const paragraphs=[projection.caption,projection.depthCaption,...new Set(projection.notes)].filter(Boolean);
  for(const [index,paragraph] of paragraphs.entries()){
    const size=index===0?8:7;
    for(const text of wrapDocumentText(paragraph,area.w-6,size)){
      if(y+size*.3>book.current.content.bottom-2){
        const next=book.page(page.title+documentLabel(' · Размеры · продолжение'),page.section+'-notes',page);
        next.productionModuleName=page.productionModuleName;
        y=next.content.y+size+3;
      }
      book.text(text,area.x+3,y,size);
      y+=size*1.35;
    }
  }
  return y+4;
}

// With one cabinet its two module sheets also describe the entire product.
// Retain product-level drawings for rooms, other geometry or unassigned sizes.
export function onlyModuleCoversProduct(report,module,sourceMode){
  if(!module||report.modules.length!==1||!module.parts.length||report.includeRooms)return false;
  if(report.parts.length!==module.parts.length||report.hardware.length!==module.hardware.length)return false;
  const dimensions=report.sourceDimensions??[];
  return !sourceMode||!dimensions.length||sourceDimensionsForModule(dimensions,module,{modules:report.modules}).length===dimensions.length;
}
