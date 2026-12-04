import {documentLabel,documentMessage} from './document-locale.js';
import {assemblyProjectionAreas,drawModuleProjections,drawMeasuredModulePage,onlyModuleCoversProduct} from './document-module-projections.js';
import * as THREE from '/vendor/three.module.js';
import {DocumentRenderer} from './document-render.js';
import {appendNativeNotePages} from './document-native-notes.js';
import {createDocumentModelLocator,appendDocumentModelLocator,explodedDrawingArea} from './document-model-locator.js';
import {TechnicalDocumentPages,assemblyDocumentSettings,portraitSpecificationOptions} from './document-technical-pages.js';
import {technicalAssemblyView} from './document-technical-generate.js';
import {documentScene} from './document-data.js';
import {documentModuleOrientation,orientedDocumentScene} from './document-module-orientation.js';
import {drawDocumentView} from './document-drawing.js';
import {sourceDimensionsForModule} from './document-source-dimensions.js';
import {groupDocumentModules,markModuleGroup} from './document-module-identity.js';
import {isDocumentAssemblyModule} from './document-module-filter.js';
import {isProfilePart} from './document-panel-kinds.js';
import {documentModuleSequence,documentModuleServiceKind as serviceKind,documentModuleLabel} from './document-module-order.js';
import {wrapDocumentText} from './document-pages.js';
import {documentProductionOrderData} from './document-production-order-data.js';
import {productionTextWidth} from './document-production-pages.js';
import {boxesOverlap,partTextBox,segmentHitsBox} from './part-annotations.js';
import {productionAssemblySchedules,productionAssemblyComposition,flowProductionAssemblyTables} from './document-production-assembly-layout.js';
import {mm} from './drawing-svg.js';
import {referenceServiceKind,referenceAssemblyModules,referenceAssemblyViews,drawReferenceAssemblyModule} from './document-classic-assembly-sheet.js';
import {drawClassicElevations} from './document-classic-elevations.js';
import {drawClassicOverview} from './document-classic-overview.js';

const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const stampName=group=>group.quantity===1?group.representative.name:group.modules.map(module=>`${module.number} ${module.name}`).join('; ');
const faceName=/(?:фасад|двер[ьицы]|facade|door|\bfront\b)/iu;
const memberLabel=module=>/^№\s*\d+/u.exec(module.name||'')?.[0].replace(/\s+/gu,'')||module.number;
const sameHardware=(a,b)=>clean(a.name)===clean(b.name)&&clean(a.code)===clean(b.code)&&(a.unit||documentLabel('шт.'))===(b.unit||documentLabel('шт.'));
const productionRenderSize=area=>({width:Math.max(32,Math.round(area.w)),height:Math.max(32,Math.round(area.h)),padding:12,pixelRatio:2.5});
function assemblyModuleGroups(report,modules){
  return groupDocumentModules(modules).flatMap(group=>{
    if(group.quantity<2)return [group];
    const buckets=new Map();
    for(const module of group.modules){
      // Native additional consumables and proven commercial BOMs can differ
      // despite identical meshes. A local one-block schedule must match too.
      const data=documentProductionOrderData(report,{module:module.number,stamp:{quantity:1}}),key=JSON.stringify(data.hardware.map(row=>[row.name,row.code,row.unit,row.baseQuantity??row.quantity]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
      if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(module);
    }
    return [...buckets.values()].flatMap(modules=>groupDocumentModules(modules));
  });
}

// The purchase ledger keeps these extrusions as purchased components. A local
// assembly needs their actual cut lengths and source positions as well. Only
// proven native profile instances move into this sheet's profile schedule;
// no procurement quantities or source records are rewritten.
function localAssemblyData(report,module,model){
  const data=documentProductionOrderData(report,{module:module.number,stamp:{quantity:1}}),profileNumbers=new Set(),profiles=new Map();
  for(const record of module.hardware||[]){
    if(!record.purchasedPart||!isProfilePart(record))continue;
    const dimensions=record.drawing?.dimensions||record.dimensions||[],length=record.node?.userData?.type===2004?dimensions[2]:Math.max(...dimensions);
    if(!Number.isFinite(length)||length<=0)continue;
    const position=(module.hardwareRows||[]).find(row=>sameHardware(row,record))?.number||(report.hardwareRows||[]).find(row=>sameHardware(row,record))?.number;
    if(!position)continue;
    profileNumbers.add(position);const key=JSON.stringify([record.name,record.code,record.material,length]);
    if(!profiles.has(key))profiles.set(key,{material:record.material||record.name,kind:'profile',rows:[{kind:'profile',number:position,numbers:[position],name:record.name,finishedLength:length,quantity:0,baseQuantity:0}]});
    const row=profiles.get(key).rows[0];row.quantity+=record.quantity??1;row.baseQuantity=row.quantity;
    if(!row.numbers.includes(position))row.numbers.push(position);
    if(record.bounds&&!record.bounds.isEmpty()){
      const point=record.bounds.getCenter(new THREE.Vector3());if(model.worldToDrawing)point.applyMatrix4(model.worldToDrawing);
      if(!model.markers.some(marker=>marker.label===position&&marker.point.distanceTo(point)<.001))model.markers.push({label:position,point,original:point.clone()});
    }
  }
  return {...data,partMaterials:[...data.partMaterials,...profiles.values()],hardware:data.hardware.filter(row=>!row.sourceNumbers?.length||!row.sourceNumbers.every(number=>profileNumbers.has(number)))};
}

function overviewRotation(report,modules){
  const fronts=[];
  for(const module of modules){const orientation=documentModuleOrientation(report,module);if(!orientation)continue;const front=new THREE.Vector3(...orientation.front);if(!fronts.some(value=>value.dot(front)>.98))fronts.push(front);}
  if(!fronts.length)return null;
  const sum=fronts.reduce((sum,front)=>sum.add(front),new THREE.Vector3());if(sum.lengthSq()<.1)return null;
  const yaw=fronts.length===1?-Math.atan2(sum.x,sum.z):Math.atan2(1.5,2.6)-Math.atan2(sum.x,sum.z);
  return Math.abs(yaw)>1e-8?new THREE.Matrix4().makeRotationY(yaw):null;
}

function overviewMarkers(report,modules,project){
  return modules.map(module=>{
    const orientation=documentModuleOrientation(report,module),facades=module.parts.filter(part=>faceName.test(part.name||''));
    const center=facades.length?facades.reduce((sum,part)=>sum.add(part.bounds.getCenter(new THREE.Vector3())),new THREE.Vector3()).multiplyScalar(1/facades.length):module.bounds.getCenter(new THREE.Vector3());
    // Place a mark on the actual front plane, including an open cabinet.
    if(!facades.length&&orientation){const normal=new THREE.Vector3(...orientation.front),corners=[];for(const x of [module.bounds.min.x,module.bounds.max.x])for(const z of [module.bounds.min.z,module.bounds.max.z])corners.push(new THREE.Vector3(x,center.y,z));const face=Math.max(...corners.map(point=>point.dot(normal)));center.addScaledVector(normal,face-center.dot(normal));}
    const marker={module,label:memberLabel(module),xy:project(center)};
    // Width belongs to the module's oriented geometry, never a room box face.
    const model=orientedDocumentScene(report,module);
    try{
      const box=model.bounds,width=box.max.x-box.min.x;
      if(width>1){
        const inverse=model.worldToDrawing?.clone().invert();
        const endpoints=[box.min.x,box.max.x].map(x=>{
          const point=new THREE.Vector3(x,box.min.y,box.max.z);return project(inverse?point.applyMatrix4(inverse):point);
        });
        marker.dimension={width,endpoints};
      }
    }finally{model.dispose();}
    return marker;
  });
}

function drawOverviewDimensions(book,markers,render,image,area){
  for(const {module,dimension} of markers){
      if(!dimension)continue;
      const {width,endpoints}=dimension;
      const [a,b]=endpoints.map(([x,y])=>[image.x+x*image.w/render.width,image.y+y*image.h/render.height]);
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<16)continue;
      const offset=16,from=[a[0],a[1]+offset],to=[b[0],b[1]+offset];
      if(Math.max(from[1],to[1])+10>area.y+area.h)continue;
      book.line(...a,a[0],a[1]+offset+3,'#000000',.24);book.line(...b,b[0],b[1]+offset+3,'#000000',.24);book.line(...from,...to,'#000000',.36);
      for(const point of [from,to])book.line(point[0]-1.7,point[1]+2,point[0]+1.7,point[1]-2,'#000000',.36);
      const label=mm(width),font=6;let angle=-Math.atan2(to[1]-from[1],to[0]-from[0])*180/Math.PI;while(angle>90)angle-=180;while(angle< -90)angle+=180;
      const half=productionTextWidth(label,font)/2,radians=angle*Math.PI/180;
      book.text(label,(from[0]+to[0])/2-Math.cos(radians)*half,(from[1]+to[1])/2-3+Math.sin(radians)*half,font,false,'#000000',{angle});Object.assign(book.current.items.at(-1),{assemblyModuleDimension:module.number,assemblyDimensionValue:width});
  }
}

function overviewBadges(markers,image,render,size){
  const scale=size/7.08;
  return markers.map(({module,label,xy})=>{
    const x=image.x+xy[0]*image.w/render.width,y=image.y+xy[1]*image.h/render.height;
    const width=productionTextWidth(label,size)+6,height=11*scale;
    return {module,label,width,height,baseline:y+2*scale,left:x-width/2,right:x+width/2,top:y-6*scale,bottom:y+5*scale};
  });
}

function eligibleDimensionModules(report,modules,view){
  return modules.filter(module=>{
    const front=documentModuleOrientation(report,module)?.front;if(!front)return false;
    return view==='top'||view==='bottom'||(['front','back'].includes(view)&&Math.abs(front[2])>.98)||(['left','right'].includes(view)&&Math.abs(front[0])>.98);
  }).map(module=>({...module,number:''}));
}

async function overviewPages(book,renderer,report,modules,tick,pageSize,fontSize,views,dimensionMode,labels=null){
  const reference=!!labels;
  const cabinets=modules.filter(module=>!(reference?referenceServiceKind(module):serviceKind(module)));
  const overviewSize=reference?{width:841.92,height:595.32}:pageSize??{width:841.92,height:595.32};
  const portrait=overviewSize.width<overviewSize.height;
  const options={...overviewSize,quantity:Number(book.stamp.quantity)||1};
  const content=portrait?{x:22.8,y:46,width:549.72,bottom:773.88,height:727.88}:{x:60,y:46,width:760,bottom:541,height:495};
  async function overviewProjections(){
    const model=documentScene(report);
    try{
      if(model.visualBounds.isEmpty())return;
      const title=dimensionMode==='none'?documentLabel('Общие виды'):documentLabel('Общие виды и размеры');
      await tick(title);const page=book.page(title,'production-assembly',options);page.productionAssemblyOverview=true;page.content={...content};page.productionModuleName=report.title;
      page.assemblyOverviewViews=views;
      const area={x:content.x,y:content.y,w:content.width,h:content.height-6};
      if(reference){
        page.assemblyClassicOverview=true;page.assemblyEditScope='classic-projections';
        await drawClassicElevations(book,renderer,report,cabinets,{area,dimensionMode,fontSize,views,tick});
        return;
      }
      const cells=assemblyProjectionAreas(area,views);
      for(const cell of cells){
        await tick(documentLabel('Общие виды и размеры · ')+cell.label);
        const render=renderer.render(model,cell.view,productionRenderSize(cell));
        drawDocumentView(book,render,cell,{modules:eligibleDimensionModules(report,cabinets,cell.view),chains:true,
          dimensions:dimensionMode!=='none',sourceDimensions:dimensionMode==='source'?report.sourceDimensions:null,autoFallback:true,
          dimensionFontSize:fontSize??8,sourceDimensionFontSize:fontSize??8});
      }
    }finally{model.dispose();}
  }
  if(reference){
    if(views.length)await overviewProjections();
    await tick(documentLabel('Общий сборочный чертёж'));
    drawClassicOverview(book,renderer,report,cabinets,labels,{options,dimensionMode});
    return;
  }
  const model=documentScene(report);
  try{
    if(model.visualBounds.isEmpty())return;
    const rotation=overviewRotation(report,cabinets);
    if(rotation){model.root.applyMatrix4(rotation);model.root.updateMatrixWorld(true);model.visualBounds=new THREE.Box3().setFromObject(model.root);model.bounds=model.bounds.clone().applyMatrix4(rotation);}
    await tick(documentLabel('Общий сборочный чертёж'));
    const newOverview=title=>{
      const page=book.page(title,'production-assembly',options);
      page.productionAssemblyOverview=true;page.content={...content};page.productionModuleName=report.title;page.assemblyOverviewViews=['iso'];
      return page;
    };
    const page=newOverview(documentLabel('Общий сборочный чертёж'));
    const area={x:content.x+35,y:content.y,w:content.width-70,h:content.height-48},render=renderer.render(model,'iso',{...productionRenderSize(area),pixelRatio:2.5,hideHidden:true});
    const project=point=>render.project(rotation?point.clone().applyMatrix4(rotation):point);
    const markers=typeof render.project==='function'?overviewMarkers(report,cabinets,project):[],size=fontSize??7.08;
    const start=page.items.length;
    drawDocumentView(book,render,area,{dimensions:false});
    const image=page.items[start],badges=overviewBadges(markers,image,render,size);
    if(dimensionMode!=='none')drawOverviewDimensions(book,markers,render,image,area);
    const dimensions=page.items.slice(start+1);
    const tooClose=fontSize&&badges.some((box,i)=>box.left<area.x||box.right>area.x+area.w||box.top<area.y||box.bottom>area.y+area.h||
      badges.slice(0,i).some(other=>boxesOverlap(box,other))||dimensions.some(item=>item.kind==='text'?boxesOverlap(box,partTextBox(item)):segmentHitsBox([[item.x1,item.y1],[item.x2,item.y2]],box)));
    if(tooClose){
      // Use the same outside leaders as the individual assembly sheets when
      // enlarged numbers cannot stay on their fronts without obscuring print.
      page.items.length=start;
      let pending=markers,sheet=page;
      while(pending.length){
        const first=sheet.items.length;
        const next=technicalAssemblyView(book,render,area,pending,{fontSize,limit:Infinity});
        if(next.length===pending.length)throw Error(documentLabel('Обозначение модуля не помещается на сборочном листе.'));
        if(sheet===page&&dimensionMode!=='none')drawOverviewDimensions(book,markers,render,sheet.items[first],area);
        pending=next;
        if(pending.length)sheet=newOverview(documentLabel('Общий сборочный чертёж · позиции модулей · продолжение'));
      }
    }else{
      for(const badge of badges){
        book.rect(badge.left,badge.top,badge.width,badge.height,'#ffffff','#000000');
        book.text(badge.label,badge.left+3,badge.baseline,size,false,'#000000');
        Object.assign(book.current.items.at(-1),{assemblyModulePosition:badge.module.number,assemblyModuleName:badge.module.name});
      }
    }
  }finally{model.dispose();}
  await overviewProjections();
}

// The numbered overview locates the modules in the full assembly. The selected
// orthographic projections of the product share the following drawing sheet.
export async function generateProductionAssemblyDocuments(report,{module='all',classicAssembly=false,stamp={},includeStamp=true,assemblyDrawing,dimensionMode='auto',exploded=false,onProgress=()=>{},cancelled=()=>false,rendererFactory=()=>new DocumentRenderer()}={}){
  if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
  const eligible=documentModuleSequence(report,(report.modules||[]).filter(item=>item.bounds&&!item.bounds.isEmpty()&&isDocumentAssemblyModule(item,{frameFacades:report.frameFacades})));
  const sequence=classicAssembly?referenceAssemblyModules(report,eligible):{modules:eligible,labels:null};
  const modules=sequence.modules.filter(item=>module==='all'||item.number===module);
  if(!modules.length)return [];
  const {pageSize,fontSize,separateSpecifications,views:requestedViews,classicAxonometricOnly,classicSeparateSpecifications,
    classicSpecificationSections}=assemblyDocumentSettings(assemblyDrawing);
  const views=classicAssembly?(classicAxonometricOnly?[]:referenceAssemblyViews(assemblyDrawing?.views?.length?requestedViews:null)):requestedViews;
  const modulePageSize=pageSize??{width:595.32,height:841.92},landscape=modulePageSize.width>modulePageSize.height;
  const style={factoryTemplate:'production-bazis'},book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle:style,factoryTemplate:'production-bazis'}),renderer=rendererFactory();renderer.setDrawingStyle?.(style);
  if(!classicAssembly)appendNativeNotePages(book,report,{module,...modulePageSize});
  const locator=createDocumentModelLocator(report);
  const tick=async text=>{if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');onProgress(text);await new Promise(resolve=>setTimeout(resolve,0));if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');};
  try{
    const overview=classicAssembly?!report.locatorSource:!onlyModuleCoversProduct(report,modules[0],dimensionMode==='source');
    if(module==='all'&&overview)await overviewPages(book,renderer,report,modules,tick,pageSize,fontSize,views,dimensionMode,sequence.labels);
    if(classicAssembly){
      for(const item of modules){
        await tick(documentMessage`${item.name} · сборочный чертёж`);
        const model=orientedDocumentScene(report,item);
        try{
          const data=localAssemblyData(report,item,model);
          drawReferenceAssemblyModule(book,renderer,report,item,model,data,{pageSize:modulePageSize,fontSize,views,dimensionMode,
            quantity:Number(stamp.quantity)||1,label:sequence.labels.get(item),locator,
            separateSpecifications:classicSeparateSpecifications,specificationSections:classicSpecificationSections});
        }finally{model.dispose();}
      }
      appendNativeNotePages(book,report,{module,...modulePageSize});
      return book.finish();
    }
    for(const group of assemblyModuleGroups(report,modules)){
      const item=group.representative,start=book.pages.length,model=orientedDocumentScene(report,item),options={...modulePageSize,moduleNumber:group.modules.map(item=>item.number).join(', '),quantity:group.quantity*(Number(stamp.quantity)||1)};
      const separate=group.modules.some(item=>separateSpecifications.has(item.number));
      const memberLabels=group.modules.map(documentModuleLabel);
      let needsMemberList=false;
      const newPage=(suffix='',section='production-module')=>{
        const schedulesOnly=section==='production-module-schedules';
        const pageOptions=schedulesOnly?portraitSpecificationOptions(options):options;
        const page=book.page(item.name+suffix,section,pageOptions);page.productionModuleName=stampName(group);page.assemblyReference='TK-137';markModuleGroup(page,group);
        const memberLines=memberLabels.flatMap(label=>wrapDocumentText(label,page.content.width,9));
        const separateMembers=memberLines.length>2;
        if(separateMembers){needsMemberList=true;page.productionModuleStampName=documentMessage`Модули: ${group.quantity} поз. Полный состав — на отдельных листах.`;}
        let y=page.content.y+10;book.area='header';
        for(const text of memberLines.slice(0,2)){
          book.text(text,page.content.x,y,9,true,'#000000');Object.assign(page.items.at(-1),{annotationKind:'assembly-module-name',moduleNumber:item.number,moduleName:item.name});y+=11;
        }
        if(separateMembers){book.text(documentLabel('Полные названия и позиции модулей — на листах состава.'),page.content.x,y,7,false,'#000000');y+=9;}
        page.content.y=y+4;page.content.height=page.content.bottom-page.content.y;book.area='content';return page;
      };
      try{
        await tick(documentMessage`${item.name} · сборочный чертёж`);let page=newPage();
        const data=localAssemblyData(report,item,model),aliases=new Map(group.partGroups.map(entry=>[entry.part.inventoryKey??entry.part.number,entry.instances.map(({part})=>part.displayNumber||part.number)])),aliasNames=new Map(group.partGroups.map(entry=>[entry.part.inventoryKey??entry.part.number,entry.instances.map(instance=>instance.part.name)])),schedules=productionAssemblySchedules(data,{parts:item.parts,aliases,aliasNames,landscape});
        const bottom=page.content.bottom-7.08;
        const area={...page.content,bottom,height:bottom-page.content.y},aliasText=group.quantity>1?documentMessage`Одинаковых блоков: ${group.quantity}. Спецификация на один блок.`:'';
        const composition=productionAssemblyComposition(model,schedules,area,{countertop:false,service:serviceKind(item),aliasHeight:aliasText?24:0,separate});
        const projectionArea={x:area.x,y:area.y,w:area.width,h:Math.min(area.height-32,composition.tablesY-area.y-(aliasText?24*composition.scale:0)-4)};
        const ownDimensions=dimensionMode==='source'?sourceDimensionsForModule(report.sourceDimensions??[],item,{modules:report.modules}):null;
        const projection=drawModuleProjections(book,renderer,model,item,projectionArea,{views,fontSize:fontSize??8,aliases,drawPositions:technicalAssemblyView,sourceDimensions:ownDimensions,dimensions:dimensionMode!=='none'});
        const render=projection.primary;
        let pending=projection.pending;
        page.assemblyModuleSheet=true;page.assemblySpecificationsSeparate=separate;
        page.assemblyComposition={...composition};page.assemblyNativeModuleId=item.node?.userData?.objectId;page.assemblyServiceKind=serviceKind(item);page.assemblyViews=projection.views;
        if(dimensionMode!=='none'){
          newPage(documentLabel(' · Размеры'),'production-module-dimensions');
          drawMeasuredModulePage(book,projection,projectionArea);
          book.current=page;
        }
        const y=composition.tablesY;
        if(aliasText)book.paragraph(aliasText,area.x,Math.min(y-24*composition.scale+8,area.bottom-20),area.width,6.2,'#000000');
        flowProductionAssemblyTables(book,schedules,{page:composition.flow?null:page,y,
          inlineScale:composition.scale,inlineX:composition.tableX,
          openPage:continued=>newPage(documentLabel(continued?' · спецификации · продолжение':' · спецификации'),'production-module-schedules')});
        while(pending.length){
          const sheet=newPage(documentLabel(' · позиции деталей · продолжение'),'production-module-positions');
          const next=technicalAssemblyView(book,render,{x:sheet.content.x,y:sheet.content.y,w:sheet.content.width,h:sheet.content.height-8},pending,{fontSize,aliases});
          if(next.length===pending.length)throw Error(documentLabel('Обозначение детали не помещается на сборочном листе.'));
          pending=next;
        }
        if(needsMemberList){
          let page=newPage(documentLabel(' · состав модулей'),'production-module-members'),y=page.content.y+10;
          for(const member of group.modules)for(const text of wrapDocumentText(documentMessage`${documentModuleLabel(member)} · ${Number(stamp.quantity)||1} шт.`,page.content.width,8)){
            if(y+10>page.content.bottom){page=newPage(documentLabel(' · состав модулей · продолжение'),'production-module-members');y=page.content.y+10;}
            book.text(text,page.content.x,y,8,false,'#000000');Object.assign(page.items.at(-1),{annotationKind:'assembly-module-member',moduleNumber:member.number,moduleName:member.name});y+=11;
          }
        }
        if(exploded===true&&item.parts.length){
          const expanded=orientedDocumentScene(report,item,{exploded:true});
          try{
            for(const view of ['iso','isoBack']){
              const title=documentLabel(' · Разнесённая схема · ')+(view==='iso'?documentLabel('спереди'):documentLabel('сзади'));
              const newExplodedArea=suffix=>{
                const {content}=newPage(title+suffix,'production-module-exploded');
                return explodedDrawingArea(book,locator,item,{x:content.x,y:content.y,w:content.width,h:content.height-8});
              };
              let area=newExplodedArea('');
              const viewRender=renderer.render(expanded,view,productionRenderSize(area));
              let markers=viewRender.markers;
              do{
                const next=technicalAssemblyView(book,viewRender,area,markers,{exploded:true,fontSize,aliases,limit:Infinity});
                if(next.length&&next.length===markers.length)throw Error(documentLabel('Обозначение детали не помещается на листе разнесённой схемы.'));
                markers=next;
                if(markers.length)area=newExplodedArea(documentLabel(' · продолжение'));
              }while(markers.length);
            }
          }finally{expanded.dispose();}
        }
        for(const page of book.pages.slice(start)){
          page.productionModuleName=stampName(group);markModuleGroup(page,group);
          if(page.section!=='production-module-exploded')appendDocumentModelLocator(book,locator,{page,record:group});
        }
      }finally{model.dispose();}
    }
    return book.finish({includeContents:false});
  }finally{renderer.dispose();}
}
