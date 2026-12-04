import {documentLabel} from './document-locale.js';
import {partTextWidth} from './part-annotations.js';
import {buildDocumentDimensions,selectDocumentDimensionModules} from './document-dimensions.js';
import {buildSourceDocumentDimensions,sourceDimensionCoverage} from './document-source-dimensions.js';
import {transformDocumentSourceDimensions,transformDocumentBox} from './document-module-orientation.js';
import {buildHingeDimensions,projectHingeCups} from './document-hinge-dimensions.js';
import {buildShelfClearanceDimensions} from './document-shelf-clearances.js';
import {projectMountingLevels,buildMountingOrdinates} from './document-mounting-ordinates.js';
import {registerAssemblyDimensionView} from './document-assembly-dimension-edits.js';

const viewAxes={front:['x','y'],back:['x','y'],right:['z','y'],left:['z','y'],top:['x','z'],bottom:['x','z']};
export class MountingOrdinatesFitError extends Error {}
export function documentDimensionPolicy(report,{module='all',dimensionMode='auto'}={}){
  const modules=selectDocumentDimensionModules(report).filter(m=>module==='all'||m.number===module);
  const hasSource=!!report.sourceDimensions?.length;
  if(dimensionMode==='source'&&!hasSource)throw Error(documentLabel('В этом B3D нет доступных линейных размеров БАЗИС. Выберите авторазмеры блоков или «Без размеров».'));
  const mode=dimensionMode==='none'?'none':dimensionMode==='source'?'source':modules.length?'auto':hasSource?'source':'none';
  return {mode,modules};
}

function boundsOf(results){
  const boxes=results.map(r=>r.bounds).filter(Boolean);
  return boxes.length?{left:Math.min(...boxes.map(b=>b.left)),right:Math.max(...boxes.map(b=>b.right)),top:Math.min(...boxes.map(b=>b.top)),bottom:Math.max(...boxes.map(b=>b.bottom))}:null;
}

export function drawModelViewCaption(book,render,image,area,clearAbove){
  if(!area.label)return;
  const box=render.box,size=8;
  let center=image.x+image.w/2,top=image.y;
  if(render.project&&box&&!box.isEmpty?.()){
    const [a,b]=[render.project(box.min),render.project(box.max)];
    center=image.x+(a[0]+b[0])*image.w/(2*render.width);
    top=image.y+Math.min(a[1],b[1])*image.h/render.height;
  }
  const width=partTextWidth(area.label,size);
  const x=Math.max(area.x,Math.min(area.x+area.w-width,center-width/2));
  const y=Math.max(area.y+size+1,Math.min(top,clearAbove??top)-5);
  book.text(area.label,x,y,size,true);
  book.current.items.at(-1).modelViewCaption=render.view;
}

// A shared fit and projection keeps the preview, plain sheets and stamped PDF
// on the same physical coordinates. Authored values always stay authored.
export function drawDocumentView(book,render,area,{modules=[],chains=false,axes,obstacleBoxes=[],sourceDimensions=null,measuredDimensions=[],autoFallback=false,coverageBounds,markers=[],exploded=false,dimensions=true,dimensionFontSize=5.5,sourceDimensionFontSize=7,maxDimensionLanes,hingeCups=[],hingeDimensions=false,shelfClearances=false,mountingEntries=null,editModel,labelAboveModel=false}={}){
  const caption=labelAboveModel&&area.label,captionArea=caption?{...area,y:area.y+16,h:area.h-16,label:''}:area;
  if(typeof render.project!=='function'){
    const start=book.current.items.length;
    book.view(render,{...captionArea,markers:markers.filter(marker=>marker.xy),dimensions:false,exploded});
    const image=book.current.items[start];
    if(caption&&image?.kind==='image')drawModelViewCaption(book,render,image,area);
    return {spans:[],diagnostics:{unplaced:[]},overflow:false};
  }
  const hinges=projectHingeCups(render,hingeCups);
  const levels=mountingEntries&&dimensions&&render.view==='front'?projectMountingLevels(mountingEntries,hinges,render.project):[];
  if((!dimensions&&!hinges.length)||render.view.startsWith('iso')){
    const start=book.current.items.length;
    book.view(render,{...captionArea,markers,dimensions:false,exploded});
    const image=book.current.items[start];
    if(image?.kind==='image'){
      registerAssemblyDimensionView(book.current,render,{x:image.x,y:image.y,w:image.w,h:image.h},area,editModel,dimensionFontSize);
      if(caption)drawModelViewCaption(book,render,image,area);
    }
    return {spans:[],diagnostics:{unplaced:[]},overflow:false};
  }
  if(sourceDimensions!==null&&render.worldToDrawing)sourceDimensions=transformDocumentSourceDimensions(sourceDimensions,render.worldToDrawing);
  // Explicit source bounds are in model/world coordinates; render.box is
  // already oriented, so the default must not be transformed a second time.
  coverageBounds=coverageBounds?(render.worldToDrawing?transformDocumentBox(coverageBounds,render.worldToDrawing):coverageBounds):render.box;
  const usable={x:area.x,y:area.y+16,w:area.w,h:area.h-16};
  const frontHeight=m=>m.measurementKind==='runner-height'||shelfClearances&&m.measurementKind==='gap';
  const gaps=dimensions&&render.view==='front'?measuredDimensions.filter(frontHeight):[];
  const ordinary=gaps.length?measuredDimensions.filter(m=>!frontHeight(m)):measuredDimensions;
  const fullRatio=Math.min(usable.w/render.width,usable.h/render.height);
  let ratio=fullRatio,result,extent,fit=false;
  for(let attempt=0;attempt<48;attempt++){
    const project=point=>render.project(point).map(value=>value*ratio),options={project,color:'#222222',extensionColor:'#777777'};
    const results=[];
    if(dimensions&&(sourceDimensions!==null||measuredDimensions.length)){
      const source=buildSourceDocumentDimensions(render,{...options,fontSize:sourceDimensionFontSize,dimensions:[...(sourceDimensions??[]),...ordinary]});
      source.items=source.items.map(item=>({...item,dimensionSource:item.assemblyMeasurement||sourceDimensions===null?'auto':'bazis'}));results.push(source);
      if(autoFallback){
        const covered=sourceDimensionCoverage(sourceDimensions??[],coverageBounds,{view:render.view});
        const axes=(viewAxes[render.view]||[]).flatMap((axis,i)=>covered.has(axis)?[]:[i?'vertical':'horizontal']);
        if(axes.length){const automatic=buildDocumentDimensions(render,{...options,fontSize:dimensionFontSize,rotateVerticalLabels:true,axes,reservedItems:source.items,offset:10,laneStep:12});automatic.items=automatic.items.map(item=>({...item,dimensionSource:'auto'}));results.push(automatic);}
      }
    }else if(dimensions){
      const automatic=buildDocumentDimensions(render,{...options,fontSize:dimensionFontSize,rotateVerticalLabels:true,modules,chains,axes,obstacleBoxes,maxLanes:maxDimensionLanes,offset:10,laneStep:12});
      automatic.items=automatic.items.map(item=>({...item,dimensionSource:'auto'}));results.push(automatic);
    }
    if(gaps.length)results.push(buildShelfClearanceDimensions(gaps,project,{
      fontSize:Math.max(6,Math.min(8,dimensionFontSize)),reservedItems:results.flatMap(r=>r.items),sourceSpans:results.flatMap(r=>r.spans)
    }));
    if(hinges.length)results.push(buildHingeDimensions(hinges,ratio,{
      dimensions:hingeDimensions&&render.view==='front',fontSize:Math.max(6,Math.min(9,dimensionFontSize)),
      viewWidth:render.width,reservedItems:results.flatMap(result=>result.items),sourceSpans:results.flatMap(result=>result.spans)
    }));
    if(levels.length){
      const right=Math.max(boundsOf(results)?.right??-Infinity,...[render.box.min,render.box.max].map(p=>project(p)[0]));
      const ordinateFont=Math.min(Math.max(5.5,dimensionFontSize),7,Math.max(5.5,usable.w/24));
      results.push(buildMountingOrdinates(levels,ratio,{right,height:render.height*ratio,maxHeight:usable.h,
        fontSize:ordinateFont,reservedItems:results.flatMap(r=>r.items),sourceSpans:results.flatMap(r=>r.spans)}));
    }
    result={items:results.flatMap(r=>r.items),spans:results.flatMap(r=>r.spans),bounds:boundsOf(results),overflow:results.some(r=>r.overflow),diagnostics:{unplaced:results.flatMap(r=>r.diagnostics?.unplaced||[])}};
    const b=result.bounds;
    extent={left:Math.min(0,b?.left??0),top:Math.min(0,b?.top??0),right:Math.max(render.width*ratio,b?.right??0),bottom:Math.max(render.height*ratio,b?.bottom??0)};
    const width=extent.right-extent.left,height=extent.bottom-extent.top;
    if(width<=usable.w+.01&&height<=usable.h+.01){fit=true;break;}
    ratio*=Math.min(usable.w/width,usable.h/height)*.98;
    if(!Number.isFinite(ratio)||ratio<=0)break;
  }
  // Keep the front elevation legible when full drilling labels need a wider sheet.
  if(!fit||levels.length&&result.spans.some(span=>span.witnesses)&&ratio<fullRatio*.45){
    const message=documentLabel('Размеры не помещаются на листе. Сформируйте комплект для отдельного модуля.');
    if(levels.length)throw new MountingOrdinatesFitError(message);
    throw Error(message);
  }
  const dx=usable.x+(usable.w-extent.right+extent.left)/2-extent.left,dy=usable.y+(usable.h-extent.bottom+extent.top)/2-extent.top;
  const image={x:dx,y:dy,w:render.width*ratio,h:render.height*ratio};
  book.view(render,{...image,label:'',dimensions:false});
  registerAssemblyDimensionView(book.current,render,image,area,editModel,dimensionFontSize);
  if(caption)drawModelViewCaption(book,render,image,area,result.bounds&&dy+result.bounds.top);
  else if(area.label)book.text(area.label,area.x+5,area.y+10,7,true);
  for(const item of result.items){
    const geometry=item.kind==='line'?{x1:item.x1+dx,x2:item.x2+dx,y1:item.y1+dy,y2:item.y2+dy}:
      item.kind==='path'?{points:item.points.map(([x,y])=>[x+dx,y+dy])}:{x:item.x+dx,y:item.y+dy};
    book.current.items.push({...item,...geometry,area:'content',dimensionView:render.view});
  }
  return {spans:result.spans,diagnostics:result.diagnostics,overflow:result.overflow};
}
