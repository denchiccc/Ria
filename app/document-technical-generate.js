import {documentLabel,documentMessage} from './document-locale.js';
import {assemblyProjectionAreas,drawModuleProjections,drawMeasuredModulePage,onlyModuleCoversProduct} from './document-module-projections.js';
import {documentScene} from './document-data.js';
import {DocumentRenderer} from './document-render.js';
import {TechnicalDocumentPages,assemblyDocumentSettings,portraitSpecificationOptions} from './document-technical-pages.js';
import {sourceDimensionsForModule} from './document-source-dimensions.js';
import {drawDocumentView as drawing,documentDimensionPolicy} from './document-drawing.js';
import {wrapDocumentText} from './document-pages.js';
import {partTextWidth} from './part-annotations.js';
import {mm} from './drawing-svg.js';
import {appendDocumentSupplements} from './document-supplement-pages.js';
import {isGolaModule,collectGolaCuts} from './document-production-kinds.js';
import {appendGolaPages} from './document-gola-pages.js';
import {orientedDocumentScene} from './document-module-orientation.js';
import {groupDocumentModules,markModuleGroup} from './document-module-identity.js';
import {appendModuleHardwareInventory} from './document-procurement-pages.js';
import {documentModuleSequence} from './document-module-order.js';
import {appendNativeNotePages} from './document-native-notes.js';
import {createDocumentModelLocator,appendDocumentModelLocator,explodedDrawingArea} from './document-model-locator.js';
import {registerAssemblyDimensionView} from './document-assembly-snap.js';

const portrait={width:595,height:842};
const drawingArea=(page,bottom=42)=>({x:page.content.x+6,y:page.content.y,w:page.content.width-12,h:page.content.height-bottom});
const renderSize=({w,h})=>({width:Math.round(w*2.6),height:Math.round(h*2.6)});

export function technicalAssemblyView(book,render,area,markers,{limit=32,exploded=false,fontSize=9,aliases,imageBox,editModel}={}){
  const {x,y,w,h,label}=area,top=y+(label?17:4),bottom=y+h-4;
  const leading=fontSize*4/3,gap=4;
  const gutterLimit=Math.min(134,w*.28),rows=[[],[]],unplaced=[];
  const used=[0,0],gaps=[0,0];
  for(const marker of markers){
    if(rows[0].length+rows[1].length>=limit){unplaced.push(marker);continue;}
    const lines=wrapDocumentText(marker.label,gutterLimit-10,fontSize);
    const width=Math.max(...lines.map(line=>partTextWidth(line,fontSize)));
    const height=lines.length*leading+gap,xy=marker.xy||render.project(marker.point);
    const preferred=xy[0]<render.width/2?0:1;
    const side=[preferred,1-preferred].find(side=>used[side]+height<=bottom-top);
    if(side===undefined){unplaced.push(marker);continue;}
    rows[side].push({marker,lines,width,height,xy});used[side]+=height;gaps[side]=Math.max(gaps[side],width+11);
  }
  const innerX=imageBox?.x??x+gaps[0],innerW=imageBox?.w??w-gaps[0]-gaps[1],innerH=bottom-top;
  const ratio=imageBox?imageBox.w/render.width:Math.min(innerW/render.width,innerH/render.height);
  const imageX=imageBox?.x??innerX+(innerW-render.width*ratio)/2,imageY=imageBox?.y??top+(innerH-render.height*ratio)/2;
  const project=xy=>[imageX+xy[0]*ratio,imageY+xy[1]*ratio];
  book.view(render,{x:imageX,y:imageY,w:render.width*ratio,h:render.height*ratio,dimensions:false});
  if(editModel)registerAssemblyDimensionView(book.current,render,{x:imageX,y:imageY,w:render.width*ratio,h:render.height*ratio},area,editModel,fontSize);
  if(label)book.text(label,x+5,y+11,9,true);
  for(const [side,items] of rows.entries()){
    items.sort((a,b)=>a.xy[1]-b.xy[1]);
    let low=top,remaining=used[side];
    for(const row of items){
      const point=project(row.xy);
      const boxTop=Math.min(Math.max(low,point[1]-row.height/2),bottom-remaining);
      const rail=side?innerX+innerW+3:innerX-3;
      const labelX=side?rail+4:rail-4-row.width;
      if(exploded&&row.marker.originalXY)book.line(...project(row.marker.originalXY),...point,'#aeb8b2',.5,true);
      book.line(...point,rail,boxTop+row.height/2,'#626e68',.45);
      const bounds={left:labelX,top:boxTop,right:labelX+row.width,bottom:boxTop+row.height};
      for(const [index,line] of row.lines.entries()){
        book.text(line,labelX,boxTop+fontSize+index*leading,fontSize,true);
        const item=book.current.items.at(-1);
        if(row.marker.module){
          Object.assign(item,{assemblyModulePosition:row.marker.module.number,assemblyModuleName:row.marker.module.name,assemblyLabelBounds:bounds});
        }else if(aliases){
          Object.assign(item,{assemblyPosition:row.marker.label,assemblyAliases:aliases.get(row.marker.inventoryKey??row.marker.label)||[row.marker.label],assemblyLabelBounds:bounds});
        }else{
          Object.assign(item,{technicalAssemblyPosition:row.marker.label,technicalAssemblyLabelBounds:bounds});
        }
      }
      low=boxTop+row.height;remaining-=row.height;
    }
  }
  if(aliases)book.current.assemblyPositions=rows.flat().map(({marker})=>marker.label);
  return unplaced;
}

function remainingAssemblyMarkers(book,render,area,markers,options){
  const remaining=technicalAssemblyView(book,render,area,markers,options);
  if(remaining.length===markers.length)throw Error(documentLabel('Обозначение детали не помещается на сборочном листе.'));
  return remaining;
}

export async function generateTechnicalDocuments(report,{module='all',classicAssembly=false,exploded=false,dimensionMode='auto',drawingStyle,assemblyDrawing,stamp={},includeStamp=true,includeFrameFacades=false,includeHardwareInventory=true,cutting={},onProgress=()=>{},cancelled=()=>false,rendererFactory=()=>new DocumentRenderer()}={}){
  if(classicAssembly){
    const {generateProductionAssemblyDocuments}=await import('./document-production-assembly.js');
    return generateProductionAssemblyDocuments(report,{module,classicAssembly,stamp,includeStamp,assemblyDrawing,dimensionMode,onProgress,cancelled,rendererFactory});
  }
  const selected=documentModuleSequence(report,module==='all'?report.modules:report.modules.filter(m=>m.number===module));
  const inventoryOnly=module==='all'&&!!report.hardwareRows?.length;
  if(module!=='all'&&!selected.length)throw Error(documentLabel('Выберите модуль.'));
  if(!report.parts.length&&!inventoryOnly)throw Error(documentLabel('В модели нет деталей для сборочных чертежей.'));
  if(!selected.length&&!inventoryOnly&&!collectGolaCuts(report,{module}).length)throw Error(documentLabel('Выберите модуль.'));
  const policy=documentDimensionPolicy(report,{module,dimensionMode}),sourceMode=policy.mode==='source',automatic=policy.mode==='auto',sourceDimensions=report.sourceDimensions||[];
  const dimensionModules=policy.modules,realBlocks=new Set(dimensionModules);
  const singleBlock=module==='all'&&realBlocks.has(selected[0])&&onlyModuleCoversProduct(report,selected[0],sourceMode);
  const {pageSize,fontSize,separateSpecifications,views}=assemblyDocumentSettings(assemblyDrawing);
  const moduleDimensionStyle={dimensionFontSize:fontSize??8,sourceDimensionFontSize:fontSize??8};
  const book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle}),renderer=selected.length?rendererFactory():null;renderer?.setDrawingStyle?.(book.drawingStyle);
  let locator;
  appendNativeNotePages(book,report,{module,...pageSize});
  const tick=async text=>{onProgress(text);await new Promise(r=>setTimeout(r,0));if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');};
  try{
    if(!selected.length)await tick(documentLabel('Состав комплектующих'));
    if(module==='all'&&selected.length&&!singleBlock){
      await tick(documentLabel('Общий чертёж изделия'));
      const model=documentScene(report);
      try{
        const title=sourceMode?documentLabel('Общий чертёж изделия · размеры БАЗИС'):documentLabel('Общий чертёж изделия');
        const overview=book.page(title,'drawings',pageSize);
        overview.dimensionEditScope='general-projections';
        overview.assemblyOverviewViews=views;
        const obstacles=report.parts.filter(part=>!realBlocks.has(part.module)).map(part=>part.bounds);
        for(const area of assemblyProjectionAreas(drawingArea(overview,8),views)){
          await tick(documentLabel('Общий чертёж · ')+area.label);
          drawing(book,renderer.render(model,area.view,{...renderSize(area),previewScene:()=>documentScene(report)}),area,{
            ...moduleDimensionStyle,dimensions:automatic||sourceMode,modules:dimensionModules,
            chains:automatic,obstacleBoxes:obstacles,sourceDimensions:sourceMode?sourceDimensions:null,editModel:model
          });
        }
        await tick(documentLabel('Расположение модулей'));
        const p=book.page(documentLabel('Расположение модулей'),'drawings',pageSize),area=drawingArea(p,20);
        p.dimensionEditScope='general-layout';
        const render=renderer.render(model,'iso',{...(pageSize?renderSize(area):{}),previewScene:()=>documentScene(report)});
        const markers=report.modules.filter(m=>!m.bounds.isEmpty()).map(m=>({module:m,label:m.number,point:m.bounds.getCenter(m.bounds.min.clone())}));
        const labelOptions={fontSize,limit:Infinity,editModel:model};
        let pending=technicalAssemblyView(book,render,area,markers,labelOptions);
        let continuation=0;
        while(pending.length){
          const next=book.page(documentLabel('Расположение модулей · продолжение'),'drawings',pageSize);
          next.dimensionEditScope='general-layout:'+ ++continuation;
          pending=remainingAssemblyMarkers(book,render,drawingArea(next,20),pending,labelOptions);
        }
      }finally{model.dispose();}
      book.table(documentLabel('Перечень модулей'),[documentLabel('Поз.'),documentLabel('Наименование'),documentLabel('Ш × В × Г, мм'),documentLabel('Деталей')],[48,390,236,112],selected.map(m=>[m.number,m.name,m.bounds.isEmpty()?'—':m.bounds.getSize(m.bounds.min.clone()).toArray().map(mm).join(' × '),String(m.parts.length)]),{section:'parts'});
    }
    if(includeHardwareInventory&&module==='all'&&report.hardwareRows.length){
      // A single cabinet already has a local hardware schedule. Preserve the
      // overall inventory whenever manual or unassigned items extend it.
      const additional=singleBlock&&report.hardwareRows.some(row=>row.manualQuantity>0||
        !selected[0].hardwareRows.some(local=>local.number===row.number&&local.name===row.name&&local.code===row.code&&local.unit===row.unit&&local.quantity===row.quantity));
      if(!singleBlock||report.manualCount||additional)book.hardware(report.hardwareRows);
    }
    const moduleGroups=groupDocumentModules(selected);
    for(const [index,group] of moduleGroups.entries()){
      const m=group.representative,startPage=book.pages.length;
      const editScope='general-module:'+JSON.stringify(m.node?.userData?.analysisKey??[m.node?.userData?.objectId??null,m.number]);
      const separate=group.modules.some(item=>separateSpecifications.has(item.number));
      const modulePageOptions={...(pageSize??portrait),moduleNumber:m.number,quantity:stamp.quantity||1};
      const continuationOptions={...pageSize,moduleNumber:m.number,quantity:stamp.quantity||1};
      await tick(documentMessage`${m.number} · ${m.name} (${index+1} из ${moduleGroups.length})`);
      if(isGolaModule(m))continue;
      const model=orientedDocumentScene(report,m);
      try{
        const ownDimensions=sourceMode?sourceDimensionsForModule(sourceDimensions,m,{modules:report.modules}):null;
        const page=book.page(`${m.number} · ${m.name}${group.quantity>1?documentLabel(' · одинаковых модулей: ')+group.quantity:''}`,'module',modulePageOptions);
        page.dimensionEditScope=editScope;
        page.assemblyModuleSheet=!model.visualBounds.isEmpty();page.assemblySpecificationsSeparate=separate&&page.assemblyModuleSheet;
        if(!model.visualBounds.isEmpty()){
          const area={x:page.content.x,y:page.content.y,w:page.content.width,h:separate?page.content.height-42:Math.min(page.content.height*.56,Math.max(230,page.content.height-110))};
          const viewsBottom=area.y+area.h;
          const autoDimensions=(automatic||sourceMode)&&realBlocks.has(m);
          const dimensions=autoDimensions||Boolean(ownDimensions?.length);
          const drawingOptions={views,fontSize:fontSize??9,sourceDimensions:ownDimensions,dimensions,autoDimensions,
            previewScene:()=>orientedDocumentScene(report,m)};
          const projection=drawModuleProjections(book,renderer,model,m,area,{...drawingOptions,drawPositions:technicalAssemblyView});
          page.assemblyViews=projection.views;
          let pendingMarkers=projection.pending;
          locator??=createDocumentModelLocator(report);
          let measured,hardwareY;
          if(dimensions){
            measured=book.page(m.number+' · '+m.name+documentLabel(' · Размеры'),'module-dimensions',modulePageOptions);
            measured.dimensionEditScope=editScope+':measurements';
            hardwareY=drawMeasuredModulePage(book,projection,area);
            appendDocumentModelLocator(book,locator,{page:measured,record:group,upperCorner:true});
            measured=book.current;
            book.current=page;
          }
          const specificationNote=group.quantity>1?documentLabel('Детали суммарно на ')+group.quantity+documentLabel(' одинаковых модулей; фурнитура — на 1 блок.'):documentLabel('Таблицы на один экземпляр модуля.');
          book.paragraph(separate?documentLabel('На выносках — позиции деталей и фурнитуры.'):specificationNote,page.content.x+4,viewsBottom+19,page.content.width-8,7);
          let specY=viewsBottom+32;
          if(separate){
            const specification=book.page(documentMessage`${m.number} · ${m.name} · Спецификация`,'module-specifications',portraitSpecificationOptions(modulePageOptions));
            specY=book.paragraph(specificationNote,specification.content.x+4,specification.content.y+8,specification.content.width-8,7)+7;
          }
          const next=book.moduleSpecifications(m,{y:specY,group,includeHardware:false});
          if(measured&&!separate)book.current=measured;
          appendModuleHardwareInventory(book,report,m,{y:measured&&!separate?hardwareY:next+6,group});
          locator??=createDocumentModelLocator(report);
          appendDocumentModelLocator(book,locator,{page,record:group,upperCorner:true});
          // Dense assemblies get additional large views rather than dropping
          // positions or squeezing all callouts into the compact first sheet.
          let continuation=0;
          while(pendingMarkers.length){
            const p=book.page(documentMessage`${m.number} · ${m.name} · Позиции деталей · продолжение`,'module',continuationOptions);
            p.dimensionEditScope=editScope+':positions:'+ ++continuation;
            pendingMarkers=remainingAssemblyMarkers(book,projection.primary,drawingArea(p,16),pendingMarkers,{fontSize,editModel:model});
          }
        }else{
          book.paragraph(documentLabel('В модели есть записи фурнитуры без доступной 3D-геометрии. Их состав сохранён в спецификации.'),page.content.x+4,page.content.y,page.content.width-8,9);
          const next=book.moduleSpecifications(m,{y:page.content.y+48,group,includeHardware:false});
          appendModuleHardwareInventory(book,report,m,{y:next+6,group});
        }
      }finally{model.dispose();}
      if(exploded===true&&m.parts.length){
        await tick(documentMessage`${m.number} · Разнесённая схема`);
        if(!report.locatorSource)locator??=createDocumentModelLocator(report);
        const model=orientedDocumentScene(report,m,{exploded:true});
        try{for(const view of ['iso','isoBack']){
          const render=renderer.render(model,view,{previewScene:()=>orientedDocumentScene(report,m,{exploded:true})});
          let remaining=render.markers,continuation=0;
          while(remaining.length){
            const p=book.page(documentMessage`${m.number} · ${m.name} · Разнесённая схема · ${view==='iso'?documentLabel('спереди'):documentLabel('сзади')}${continuation?documentLabel(' · продолжение'):''}`,'drawings',continuationOptions);
            p.dimensionEditScope=editScope+':'+view+':'+continuation++;
            const area=explodedDrawingArea(book,locator,m,drawingArea(p,26));
            remaining=remainingAssemblyMarkers(book,render,area,remaining,{exploded:true,fontSize,editModel:model});
            book.text(documentLabel('Пунктир — исходное место детали. Схема не задаёт порядок сборки.'),area.x,p.content.bottom-2,8);
          }
          await tick(documentMessage`${m.number} · Разнесённая схема готова`);
        }}finally{model.dispose();}
      }
      for(const page of book.pages.slice(startPage))markModuleGroup(page,group);
    }
    await appendDocumentSupplements(book,report,{module,includeFrameFacades,tick});
    appendGolaPages(book,report,{module});
    return book.finish();
  }finally{renderer?.dispose();}
}
