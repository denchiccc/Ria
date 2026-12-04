import {buildDocumentDimensions,selectDocumentDimensionModules} from './document-dimensions.js';
import {buildSourceDocumentDimensions,sourceDimensionCoverage} from './document-source-dimensions.js';
import {transformDocumentSourceDimensions,transformDocumentBox} from './document-module-orientation.js';

const viewAxes={front:['x','y'],back:['x','y'],right:['z','y'],left:['z','y'],top:['x','z'],bottom:['x','z']};
export function documentDimensionPolicy(report,{module='all',dimensionMode='auto'}={}){
  const modules=selectDocumentDimensionModules(report).filter(m=>module==='all'||m.number===module);
  const hasSource=!!report.sourceDimensions?.length;
  if(dimensionMode==='source'&&!hasSource)throw Error('В этом B3D нет доступных линейных размеров БАЗИС. Выберите авторазмеры блоков или «Без размеров».');
  const mode=dimensionMode==='none'?'none':dimensionMode==='source'?'source':modules.length?'auto':hasSource?'source':'none';
  return {mode,modules};
}

function boundsOf(results){
  const boxes=results.map(r=>r.bounds).filter(Boolean);
  return boxes.length?{left:Math.min(...boxes.map(b=>b.left)),right:Math.max(...boxes.map(b=>b.right)),top:Math.min(...boxes.map(b=>b.top)),bottom:Math.max(...boxes.map(b=>b.bottom))}:null;
}

// A shared fit and projection keeps the preview, plain sheets and stamped PDF
// on the same physical coordinates. Authored values always stay authored.
export function drawDocumentView(book,render,area,{modules=[],chains=false,axes,obstacleBoxes=[],sourceDimensions=null,measuredDimensions=[],autoFallback=false,coverageBounds,markers=[],exploded=false,dimensions=true,dimensionFontSize=5.5,sourceDimensionFontSize=7}={}){
  if(!dimensions||render.view.startsWith('iso')){book.view(render,{...area,markers,dimensions:false,exploded});return {spans:[],diagnostics:{unplaced:[]},overflow:false};}
  if(sourceDimensions!==null&&render.worldToDrawing)sourceDimensions=transformDocumentSourceDimensions(sourceDimensions,render.worldToDrawing);
  // Explicit source bounds are in model/world coordinates; render.box is
  // already oriented, so the default must not be transformed a second time.
  coverageBounds=coverageBounds?(render.worldToDrawing?transformDocumentBox(coverageBounds,render.worldToDrawing):coverageBounds):render.box;
  const usable={x:area.x,y:area.y+16,w:area.w,h:area.h-16};
  let ratio=Math.min(usable.w/render.width,usable.h/render.height),result,extent,fit=false;
  for(let attempt=0;attempt<48;attempt++){
    const project=point=>render.project(point).map(value=>value*ratio),options={project,color:'#222222',extensionColor:'#777777'};
    const results=[];
    if(sourceDimensions!==null||measuredDimensions.length){
      const source=buildSourceDocumentDimensions(render,{...options,fontSize:sourceDimensionFontSize,dimensions:[...(sourceDimensions??[]),...measuredDimensions]});
      source.items=source.items.map(item=>({...item,dimensionSource:item.assemblyMeasurement||sourceDimensions===null?'auto':'bazis'}));results.push(source);
      if(autoFallback){
        const covered=sourceDimensionCoverage(sourceDimensions??[],coverageBounds,{view:render.view});
        const axes=(viewAxes[render.view]||[]).flatMap((axis,i)=>covered.has(axis)?[]:[i?'vertical':'horizontal']);
        if(axes.length){const automatic=buildDocumentDimensions(render,{...options,fontSize:dimensionFontSize,rotateVerticalLabels:true,axes,reservedItems:source.items,offset:10,laneStep:12});automatic.items=automatic.items.map(item=>({...item,dimensionSource:'auto'}));results.push(automatic);}
      }
    }else{
      const automatic=buildDocumentDimensions(render,{...options,fontSize:dimensionFontSize,rotateVerticalLabels:true,modules,chains,axes,obstacleBoxes,offset:10,laneStep:12});
      automatic.items=automatic.items.map(item=>({...item,dimensionSource:'auto'}));results.push(automatic);
    }
    result={items:results.flatMap(r=>r.items),spans:results.flatMap(r=>r.spans),bounds:boundsOf(results),overflow:results.some(r=>r.overflow),diagnostics:{unplaced:results.flatMap(r=>r.diagnostics?.unplaced||[])}};
    const b=result.bounds;
    extent={left:Math.min(0,b?.left??0),top:Math.min(0,b?.top??0),right:Math.max(render.width*ratio,b?.right??0),bottom:Math.max(render.height*ratio,b?.bottom??0)};
    const width=extent.right-extent.left,height=extent.bottom-extent.top;
    if(width<=usable.w+.01&&height<=usable.h+.01){fit=true;break;}
    ratio*=Math.min(usable.w/width,usable.h/height)*.98;
    if(!Number.isFinite(ratio)||ratio<=0)break;
  }
  if(!fit)throw Error('Размеры не помещаются на листе. Сформируйте комплект для отдельного модуля.');
  const dx=usable.x+(usable.w-extent.right+extent.left)/2-extent.left,dy=usable.y+(usable.h-extent.bottom+extent.top)/2-extent.top;
  book.view(render,{x:dx,y:dy,w:render.width*ratio,h:render.height*ratio,label:'',dimensions:false});
  if(area.label)book.text(area.label,area.x+5,area.y+10,7,true);
  book.current.items.push(...result.items.map(item=>({...item,...(item.kind==='line'?{x1:item.x1+dx,x2:item.x2+dx,y1:item.y1+dy,y2:item.y2+dy}:{x:item.x+dx,y:item.y+dy}),area:'content',dimensionView:render.view})));
  return {spans:result.spans,diagnostics:result.diagnostics,overflow:result.overflow};
}
