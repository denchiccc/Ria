import {documentLabel} from './document-locale.js';
import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix} from './assembly-data.js';
import {isDrawingFloor} from './room-names.js';
import {escapeText} from './drawing-svg.js';

const BODY=new Set(['panel','edge','hardware','object']);
const SKIP=new Set(['helper','dimension','selection-highlight']);
const GRAY='#a7afa9',YELLOW='#f3d45b',AMBER='#986000',HARDWARE='#798b80';
const asNodes=values=>new Set((values||[]).map(value=>value?.node||value).filter(value=>value?.isObject3D));
const key=node=>node.userData?.analysisKey??node.uuid;
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
function hull(points){
  const sorted=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).filter((p,i,a)=>!i||p[0]!==a[i-1][0]||p[1]!==a[i-1][1]);
  if(sorted.length<3)return sorted;
  const half=values=>{const result=[];for(const p of values){while(result.length>1&&cross(result.at(-2),result.at(-1),p)<=0)result.pop();result.push(p);}return result;};
  return half(sorted).slice(0,-1).concat(half(sorted.slice().reverse()).slice(0,-1));
}
const overlaps=(a,b,gap=2)=>a.x<b.x+b.w+gap&&a.x+a.w>b.x-gap&&a.y<b.y+b.h+gap&&a.y+a.h>b.y-gap;
function itemBounds(item){
  if(item.modelLocator)return null;
  if(item.kind==='text'){
    const w=[...item.text].reduce((sum,c)=>sum+(/[MWШЩЮЖФ]/u.test(c)?.9:/[ilI.,:;!|1]/u.test(c)?.3:.65)*item.size,0),h=item.size*1.2,r=(item.angle||0)*Math.PI/180;
    const points=[[0,-h],[w,-h],[w,2],[0,2]].map(([x,y])=>[item.x+x*Math.cos(r)+y*Math.sin(r),item.y-x*Math.sin(r)+y*Math.cos(r)]);
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};
  }
  if(item.kind==='image'||item.kind==='rect')return {x:item.x,y:item.y,w:item.w,h:item.h};
  if(item.kind==='form')return {x:item.x,y:item.y,w:item.form.width,h:item.form.height};
  if(item.kind==='line')return {x:Math.min(item.x1,item.x2),y:Math.min(item.y1,item.y2),w:Math.abs(item.x2-item.x1),h:Math.abs(item.y2-item.y1)};
  if(item.kind==='path'&&item.points?.length){const x=item.points.map(p=>p[0]),y=item.points.map(p=>p[1]);return {x:Math.min(...x),y:Math.min(...y),w:Math.max(...x)-Math.min(...x),h:Math.max(...y)-Math.min(...y)};}
  return null;
}

/** A small location sketch only: convex silhouettes of the REAL source meshes,
 * with their original world transforms. It is never machining geometry. No
 * source materials, visibility, transforms or geometry attributes are changed. */
export function createDocumentModelLocator(reportOrRoot){
  const report=reportOrRoot?.root?reportOrRoot:null,root=report?.root||reportOrRoot;
  const direction=new THREE.Vector3(1.5,.9,2.6).normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize(),up=new THREE.Vector3().crossVectors(direction,right);
  const shapes=[],sourceBounds=new THREE.Box3(),projected={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity},geometryCache=new WeakMap(),backgrounds=new Map();
  const hardware=asNodes(report?.hardware),records=report?new Set([...asNodes(report.parts),...hardware]):null;
  const visit=(node,owned=false,fitting=false)=>{
    if(isDrawingFloor(node)||SKIP.has(node.userData?.category))return;
    owned ||= !records||records.has(node);
    fitting ||= hardware.has(node)||node.userData?.category==='hardware';
    if(owned&&node.isMesh&&BODY.has(node.userData?.category)){
      const attribute=node.geometry?.getAttribute('position');
      if(attribute?.count){
        const world=originalWorldMatrix(node),linear=world.clone().setPosition(0,0,0),orientation=linear.elements.map(n=>Math.round(n*1e11)/1e11).join(','),position=new THREE.Vector3().setFromMatrixPosition(world);
        let cache=geometryCache.get(node.geometry);if(!cache){cache=new Map();geometryCache.set(node.geometry,cache);}
        let shape=cache.get(orientation);
        if(!shape){
          const points=[],bounds=new THREE.Box3(),v=new THREE.Vector3();let depth=0;
          for(let i=0;i<attribute.count;i++){v.fromBufferAttribute(attribute,i).applyMatrix4(linear);if(!v.toArray().every(Number.isFinite))continue;bounds.expandByPoint(v);points.push([v.dot(right),-v.dot(up)]);depth+=v.dot(direction);}
          shape={points:hull(points),bounds,depth:depth/Math.max(1,points.length)};cache.set(orientation,shape);
        }
        if(shape.points.length>1){
          const dx=position.dot(right),dy=-position.dot(up),points=shape.points.map(([x,y])=>[x+dx,y+dy]),ancestors=[];
          for(let p=node;p;p=p.parent){ancestors.push(p);if(p===root)break;}
          const bounds=shape.bounds.clone().translate(position);sourceBounds.union(bounds);
          for(const [x,y]of points){projected.left=Math.min(projected.left,x);projected.right=Math.max(projected.right,x);projected.top=Math.min(projected.top,y);projected.bottom=Math.max(projected.bottom,y);}
          shapes.push({node,ancestors,points,fitting,depth:shape.depth+position.dot(direction)});
        }
      }
    }
    for(const child of node.children||[])visit(child,owned,fitting);
  };
  if(root)visit(root);shapes.sort((a,b)=>a.depth-b.depth);
  const context={root,sourceBounds,projectedBounds:{...projected},sourceMeshCount:shapes.length,sourceVertexCount:shapes.reduce((sum,shape)=>sum+(shape.node.geometry.getAttribute('position')?.count||0),0),project};
  function project({targetNodes=[],partNodes=[],width=144,height=66}={}){
    const targets=asNodes(targetNodes),parts=asNodes(partNodes);
    if(!shapes.length||!targets.size)return null;
    const detail=parts.size>0,label=detail?(parts.size===1?documentLabel('Деталь в модели'):documentLabel('Детали в модели')):documentLabel('Блок в модели');
    const inset=2,caption=detail?11:9,modelWidth=projected.right-projected.left,modelHeight=projected.bottom-projected.top;
    const scale=Math.min((width-inset*2)/Math.max(modelWidth,1),(height-caption-inset*2)/Math.max(modelHeight,1));
    const dx=(width-modelWidth*scale)/2-projected.left*scale,dy=caption+(height-caption-modelHeight*scale)/2-projected.top*scale;
    const point=([x,y])=>[dx+x*scale,dy+y*scale],backgroundKey=width+'x'+height+'-'+detail;
    let background=backgrounds.get(backgroundKey);
    if(!background){
      const items=[{kind:'rect',x:0,y:0,w:width,h:height,fill:'#ffffff',stroke:'#c5cbc6',modelLocator:true}];
      const fittings=[];
      for(const shape of shapes){
        const points=shape.points.map(point),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
        if(Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))<.3)continue;
        const fitting=detail&&shape.fitting;
        (fitting?fittings:items).push({kind:'path',points,closed:true,fill:fitting?'none':'#f3f5f2',color:fitting?HARDWARE:GRAY,width:fitting?.32:.22,modelLocator:true,modelLocatorRole:fitting?'hardware':'context',sourceKey:key(shape.node)});
      }
      items.push(...fittings);
      background={width,height,items};backgrounds.set(backgroundKey,background);
    }
    // A shared PDF FormObject stores the neutral model once for this size.
    // Each sheet stores its own accent and references the shared neutral form.
    const items=[{kind:'form',form:background,x:0,y:0,modelLocator:true},{kind:'text',text:label,x:3,y:detail?9:7.5,size:detail?7:6,bold:false,color:'#56625a',modelLocator:true}],selected=[];
    for(const shape of shapes){
      if(!shape.ancestors.some(node=>(detail?parts:targets).has(node)))continue;
      const points=shape.points.map(point);
      selected.push({kind:'path',points,closed:true,fill:YELLOW,color:detail?AMBER:'#b79828',width:detail?.6:.4,
        ...(detail?{fillOpacity:.62}:{}),modelLocator:true,modelLocatorRole:detail?'part':'target',sourceKey:key(shape.node)});
    }
    items.push(...selected);
    if(!selected.length)return null;
    const result={width,height,label,items,sourceBounds:sourceBounds.toArray?sourceBounds.toArray():{min:sourceBounds.min.toArray(),max:sourceBounds.max.toArray()},projectedBounds:{...projected},targetKeys:[...targets].map(key),partKeys:[...parts].map(key),sourceMeshCount:shapes.length,sourceVertexCount:context.sourceVertexCount,method:'source-mesh-convex-silhouettes',renderBounds:{x:dx+projected.left*scale,y:dy+projected.top*scale,w:modelWidth*scale,h:modelHeight*scale}};
    return result;
  }
  return context;
}

/** Reusable by the web assembly window as well as printable vector pages. */
export function modelLocatorSVG(projection){
  if(!projection)return '';
  const render=items=>items.map(item=>item.kind==='form'?`<g transform="translate(${item.x} ${item.y})">${render(item.form.items)}</g>`:item.kind==='path'?`<polygon points="${item.points.map(p=>p.join(',')).join(' ')}" fill="${item.fill}"${Number.isFinite(item.fillOpacity)?` fill-opacity="${item.fillOpacity}"`:''} stroke="${item.color}" stroke-width="${item.width}"/>`:item.kind==='rect'?`<rect x="${item.x}" y="${item.y}" width="${item.w}" height="${item.h}" fill="${item.fill}" stroke="${item.stroke}" stroke-width=".3"/>`:`<text x="${item.x}" y="${item.y}" font-family="Arial,sans-serif" font-size="${item.size}" fill="${item.color}">${escapeText(item.text)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${projection.width} ${projection.height}" role="img" aria-label="${escapeText(projection.label)}">${render(projection.items)}</svg>`;
}

export function modelLocatorTargets(report,record){
  if(record?.modules)return {targetNodes:record.modules.flatMap(module=>module.node&&module.node!==report.root?[module.node]:(module.parts||[]).map(part=>part.node)).filter(Boolean),partNodes:[]};
  const instances=record?.instances||[],nodes=new Set();
  if(record?.kind==='frame'){
    const frames=[record.frame,...(report.frameFacades||[]).filter(frame=>frame.sourceId!=null&&instances.some(instance=>instance.sourceId===frame.sourceId&&instance.moduleNumber===frame.moduleNumber))];
    for(const frame of frames)for(const part of frame?.parts||[])if(part.node)nodes.add(part.node);
  }else{
    const keys=new Set(instances.map(instance=>instance.inventoryKey).filter(Boolean));
    for(const part of report.parts||[])if(keys.has(part.inventoryKey)&&part.node)nodes.add(part.node);
    if(record?.part?.node)nodes.add(record.part.node);
  }
  const partNodes=[...nodes];
  return {targetNodes:partNodes,partNodes};
}

function locatorSlot(page,{detail,upperCorner,reserveCorner}){
  const boxes=page.items.map(itemBounds).filter(Boolean),clear=rect=>!boxes.some(box=>overlaps(rect,box,1));
  const production=page.productionTemplate==='production-bazis',portrait=page.width<page.height;
  const preferred=portrait?{x:12,y:771,w:144,h:66}:{x:654,y:17,w:96,h:42};
  const area=page.content||{x:28,y:75,width:(page.width||842)-56,bottom:(page.height||595)-55};
  const findCorner=sizes=>{
    for(const [w,h]of sizes){
      if(w>area.width||h>area.bottom-area.y)continue;
      for(const [x,y]of[[area.x+area.width-w,area.y],[area.x+area.width-w,area.bottom-h],[area.x,area.bottom-h],[area.x,area.y]]){
        const rect={x,y,w,h};
        if(clear(rect))return rect;
      }
    }
    return null;
  };
  if(upperCorner){
    // The landscape form adds its order box at the top right during finalization.
    const safeTop=production&&reserveCorner&&!portrait?area.y:(page.frameInset??4)+4;
    for(const [w,h] of [[112,48],[104,42],[90,34],[76,28]]){
      const x=area.x+area.width-w;
      for(const y of [safeTop,safeTop+4,safeTop+10,Math.max(safeTop,24),area.y]){
        const corner={x,y,w,h};
        if(y+h<=Math.min(area.y+48,area.bottom)&&clear(corner))return corner;
      }
    }
  }
  if(reserveCorner)return {x:area.x+area.width-112,y:area.y,w:112,h:48};
  if(detail){
    for(const [w,h] of [[168,84],[152,72],[144,66],[132,62],[120,56]]){
      const header={x:750-w,y:17,w,h};
      if(production&&!portrait&&clear(header))return header;
      const corner=findCorner([[w,h]]);
      if(corner)return corner;
    }
  }
  if(production&&clear(preferred))return preferred;
  const larger=findCorner(detail?[[96,42]]:[[144,66],[120,56],[96,42]]);
  if(larger)return larger;
  if(production){
    const footer=portrait?[{x:12,y:793,w:144,h:44},{x:20,y:793,w:132,h:44}]
      :[{x:668,y:16,w:82,h:28},{x:687,y:14,w:64,h:28}];
    const clearFooter=footer.find(clear);
    if(clearFooter)return clearFooter;
  }
  return findCorner([[90,45],[72,36],[64,30]]);
}

export function appendDocumentModelLocator(book,context,{page=book.current,targetNodes=[],partNodes=[],record,upperCorner=false,reserveCorner=false}={}){
  if(!page||page.modelLocator||!context)return false;
  const targets=record?modelLocatorTargets(book.report,record):{targetNodes,partNodes};
  const slot=locatorSlot(page,{detail:targets.partNodes.length>0,upperCorner,reserveCorner});if(!slot)return false;
  const projection=context.project({...targets,width:slot.w,height:slot.h});if(!projection)return false;
  const translated=projection.items.map(item=>item.kind==='path'?{...item,points:item.points.map(([x,y])=>[x+slot.x,y+slot.y]),area:'locator'}:{...item,x:item.x+slot.x,y:item.y+slot.y,area:'locator'});
  page.items.push(...translated);page.modelLocator={...projection,items:undefined,svg:undefined,bounds:slot};return true;
}

// Reserve the corner before placing the exploded illustration and its callouts.
// A block-only document keeps its BOM scoped, while the locator uses the original assembly.
export function explodedDrawingArea(book,context,module,area){
  const {report,current:page}=book,source=report.locatorSource;
  let {targetNodes}=modelLocatorTargets(report,{modules:[module]});
  if(source){
    context=book.explodedLocator??=createDocumentModelLocator(source.report);
    targetNodes=targetNodes.map(node=>source.sceneNodes.get(node)).filter(Boolean);
  }
  if(!appendDocumentModelLocator(book,context,{page,targetNodes,upperCorner:true,reserveCorner:true}))return area;
  const bounds=page.modelLocator.bounds;
  const offset=Math.max(0,bounds.y+bounds.h+4-area.y);
  return {...area,y:area.y+offset,h:area.h-offset};
}
