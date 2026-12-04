import {Box3,Matrix4,Vector3} from '/vendor/three.module.js';
import {documentScene} from './document-data.js';
import {documentModuleOrientation} from './document-module-orientation.js';
import {documentModuleServiceKind} from './document-module-order.js';
import {specialPanelKind} from './document-panel-kinds.js';
import {drawDocumentView,drawModelViewCaption} from './document-drawing.js';
import {ASSEMBLY_VIEW_LABELS} from './document-technical-pages.js';
import {assemblyProjectionAreas} from './document-module-projections.js';
import {assemblyHingeCups} from './document-hinge-cups.js';
import {projectHingeCups} from './document-hinge-dimensions.js';
import {dimensionLabelWidth,dimensionRectsOverlap} from './document-dimension-layout.js';
import {mm} from './drawing-svg.js';
import {namedRoomKind} from './room-names.js';
import {originalWorldMatrix} from './explosion.js';
import {registerAssemblyDimensionView} from './document-assembly-dimension-edits.js';

const direction=(x,z)=>new Vector3(x,0,z);
const center=box=>box.getCenter(new Vector3());
const span=(box,axis)=>box.max[axis]-box.min[axis];

// Cluster actual facade directions before aligning a detached drawing scene.
// A return at the right end frequently faces world -X: a fixed right camera
// would show the backs of those cupboards. A straight kitchen gets an end view.
export function elevationRuns(report,cabinets){
  const groups=[];
  for(const cabinet of cabinets){
    const front=new Vector3(...(documentModuleOrientation(report,cabinet)?.front??[0,0,1]));
    let group=groups.find(g=>g.front.dot(front)>.985);
    if(!group){
      group={front,modules:[],box:new Box3(),matrix:new Matrix4().makeRotationY(-Math.atan2(front.x,front.z))};
      groups.push(group);
    }
    const own=new Box3();
    for(const part of cabinet.parts??[])part.node?.traverse(object=>{
      if(!object.isMesh||object.userData.category!=='panel')return;
      if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
      const transform=group.matrix.clone().multiply(originalWorldMatrix(object));
      own.union(object.geometry.boundingBox.clone().applyMatrix4(transform));
    });
    group.box.union(own.isEmpty()?cabinet.bounds.clone().applyMatrix4(group.matrix):own);
    group.modules.push(cabinet);
  }
  groups.sort((a,b)=>span(b.box,'x')-span(a.box,'x'));
  const main=groups[0]??{front:direction(0,1),modules:[]};
  const matrix=new Matrix4().makeRotationY(-Math.atan2(main.front.x,main.front.z));
  const other=groups.slice(1).find(g=>Math.abs(g.front.dot(main.front))<.18);
  const side=other&&other.front.clone().transformDirection(matrix).x<0?'left':'right';
  return {matrix,side,main:main.modules,other:other?.modules??[]};
}

// A top plan at counter level exposes the base-cabinet footprint. Use the
// underside of the lowest real worktop, or the first complete cabinet tier
// if there is no worktop. High cupboards and the worktop itself are omitted
// from this projection only.
export function basePlanRecords(report,cabinets){
  const tops=new Set((report.modules??[]).filter(m=>documentModuleServiceKind(m)==='countertop'));
  const floor=Math.min(...cabinets.map(m=>m.bounds.min.y));
  const worktopHeights=report.parts.filter(p=>(tops.has(p.module)||specialPanelKind(p)==='countertop')&&p.bounds&&!p.bounds.isEmpty()
    &&span(p.bounds,'y')<Math.min(span(p.bounds,'x'),span(p.bounds,'z')))
    .map(p=>p.bounds.min.y).filter(y=>y>floor+.01);
  const stackedTops=worktopHeights.length?[]:cabinets.filter(low=>cabinets.some(high=>low.bounds.max.y<=high.bounds.min.y+.01&&
    ['x','z'].every(axis=>Math.min(low.bounds.max[axis],high.bounds.max[axis])-Math.max(low.bounds.min[axis],high.bounds.min[axis])>.01))).map(m=>m.bounds.max.y);
  const lowestTops=cabinets.filter(m=>m.bounds.min.y<=floor+.01).map(m=>m.bounds.max.y);
  const level=Math.min(...(worktopHeights.length?worktopHeights:stackedTops.length?stackedTops:lowestTops));
  const base=cabinets.filter(m=>m.bounds.min.y<level-.01);
  if(!base.length)return {modules:cabinets,parts:report.parts,hardware:report.hardware,level:null};
  const included=new Set(base);
  const parts=base.flatMap(m=>m.parts).filter(p=>p.bounds.min.y<level-.01);
  const hardware=report.hardware.filter(h=>included.has(h.module)&&h.bounds?.min.y<level-.01);
  return {modules:base,parts,hardware,level};
}

function materialBounds(group){
  const box=new Box3();
  group.traverse(object=>{
    if(!object.isMesh||object.userData.category!=='panel')return;
    const geometry=object.geometry;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    box.union(geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));
  });
  return box;
}

function makeScene(report,records,matrix){
  // documentScene creates one child per original physical record, in order;
  // room context is handled as a section and never expands the furniture scale.
  const model=documentScene({...report,includeRooms:false},records);
  model.root.applyMatrix4(matrix);model.root.updateMatrixWorld(true);
  model.worldToDrawing=matrix;model.visualBounds=new Box3().setFromObject(model.root);
  model.bounds=materialBounds(model.root);
  if(model.bounds.isEmpty())model.bounds.copy(model.visualBounds);
  model.markers=[];
  const moduleBounds=new Map(),worktops=[];
  const topModules=new Set((report.modules??[]).filter(m=>documentModuleServiceKind(m)==='countertop'));
  for(const [i,part] of records.parts.entries()){
    const group=model.root.children[i];
    if(!group||!part.module)continue;
    const own=materialBounds(group);
    if(own.isEmpty())continue;
    if(!moduleBounds.has(part.module))moduleBounds.set(part.module,new Box3());
    moduleBounds.get(part.module).union(own);
    if((topModules.has(part.module)||specialPanelKind(part)==='countertop')&&span(own,'y')<Math.min(span(own,'x'),span(own,'z')))worktops.push(own);
  }
  return {model,moduleBounds,worktops,previewScene:()=>makeScene(report,records,matrix).model};
}

function viewAxes(view){
  return view==='top'?['x','z']:view==='front'?['x','y']:['z','y'];
}

function panelScale(area,geometry){
  const {front,side,plan}=geometry;
  const gap=10,sideRails=26,topRails=34,bottomRails=21;
  const width=Math.max(front.width,plan.width)+side.width;
  const height=Math.max(side.height,front.height)+plan.height;
  const s=Math.min((area.w-gap-4*sideRails)/Math.max(width,1),
    (area.h-gap-2*(topRails+bottomRails))/Math.max(height,1));
  const scale=Math.max(.000001,s);
  const row=Math.max(front.height,side.height)*scale;
  const left=area.x+(area.w-width*scale-gap-4*sideRails)/2+sideRails;
  const top=area.y+(area.h-height*scale-gap-2*(topRails+bottomRails))/2+topRails;
  const right=left+side.width*scale+gap+2*sideRails;
  return {scale,origin:{
    side:[left,top+row-side.height*scale],
    front:[right,top+row-front.height*scale],
    plan:[right,top+row+bottomRails+gap+topRails],
  }};
}

function extent(view,box){
  const [h,v]=viewAxes(view);
  return {width:span(box,h),height:span(box,v)};
}

function sheetProjection(book,renderer,model,view,origin,scale,fontSize,previewScene){
  const physical=extent(view,model.visualBounds);
  // Raster resolution serves the printed line, independently of model units.
  // XRayView uses one-device-pixel contours. Rasterising a small elevation
  // at a fixed 1100 px would shrink its visible edges to almost hairlines.
  const pixelsPerMm=scale;
  const options={width:Math.max(12,Math.ceil(physical.width*pixelsPerMm)+4),
    height:Math.max(12,Math.ceil(physical.height*pixelsPerMm)+4),padding:2,pixelRatio:1.65,previewScene};
  const render=renderer.render(model,view,options);
  const [x,y]=origin;
  if(!render.project){
    book.view(render,{x,y,w:Math.max(1,physical.width*scale),h:Math.max(1,physical.height*scale),dimensions:false});
    return null;
  }
  const horizontal=view==='left'?direction(0,1):view==='right'?direction(0,-1):direction(1,0);
  const mid=center(model.visualBounds),midProjected=render.project(mid);
  const pixels=render.project(mid.clone().addScaledVector(horizontal,1))[0]-midProjected[0];
  if(!Number.isFinite(pixels)||Math.abs(pixels)<1e-9)return null;
  const ratio=scale/Math.abs(pixels);
  const ix=x+physical.width*scale/2-midProjected[0]*ratio;
  const iy=y+physical.height*scale/2-midProjected[1]*ratio;
  const image={x:ix,y:iy,w:render.width*ratio,h:render.height*ratio};
  book.image(render,image.x,image.y,image.w,image.h);
  registerAssemblyDimensionView(book.current,render,image,{x:x-25,y:y-19,w:physical.width*scale+50,h:physical.height*scale+42},model,fontSize);
  const project=point=>{const [a,b]=render.project(point);return [ix+a*ratio,iy+b*ratio];};
  return {render,ratio,ix,iy,image,project,scale,bounds:projectedBounds(model.bounds,project)};
}

function projectedBounds(box,project){
  const [x1,y1]=project(box.min),[x2,y2]=project(box.max);
  return {left:Math.min(x1,x2),right:Math.max(x1,x2),top:Math.min(y1,y2),bottom:Math.max(y1,y2)};
}

const ink='#161616';
function annotate(book,projection,view,model,modules,planLevel,font,side,worktops){
  const {bounds:b,project}=projection;
  const [axis,vertical]=viewAxes(view);
  const origin=project(new Vector3());
  const leftToRight=view!=='right';
  const screenX=x=>project(center(model.bounds).setComponent(axis==='x'?0:2,x))[0];
  const screenY=v=>project(center(model.bounds).setComponent(vertical==='y'?1:2,v))[1];
  const placed=[];
  function line(x1,y1,x2,y2,role){
    book.line(x1,y1,x2,y2,ink,role==='extension'?.29:.43);
    Object.assign(book.current.items.at(-1),{role,dimensionView:view,dimensionSource:'auto'});
  }
  function labelDimension(first,last,axisStart,axisEnd,base,rail,horizontal,role){
    if(!Number.isFinite(first+last+base+rail)||Math.abs(last-first)<.005)return;
    const label=mm(Math.abs(last-first)),length=dimensionLabelWidth(label,font);
    const mid=(axisStart+axisEnd)/2,run=Math.abs(axisEnd-axisStart),sign=rail>base?1:-1;
    const short=run<length+3;
    const firstRail=short?rail+(sign>0?font+5:-5):rail-2;
    const textCenter=mid;
    let textRail=firstRail;
    function boxFor(c,r){
      return horizontal?{left:c-length/2,right:c+length/2,top:r-font,bottom:r+1}:
        {left:r-font,right:r+1,top:c-length/2,bottom:c+length/2};
    }
    let box=boxFor(textCenter,textRail);
    // Short fillers have real widths too. Put their numerals on a separate
    // tier when neighbouring segments cannot accommodate the text.
    for(let attempt=0;attempt<3&&placed.some(p=>dimensionRectsOverlap(p,box));attempt++){
      textRail=firstRail+sign*(attempt+1)*(font+1);box=boxFor(textCenter,textRail);
    }
    if(placed.some(p=>dimensionRectsOverlap(p,box)))return;
    placed.push(box);
    const start=book.current.items.length;
    const xy=(axis,across)=>horizontal?[axis,across]:[across,axis];
    const a=xy(axisStart,rail),z=xy(axisEnd,rail);
    for(const at of [axisStart,axisEnd]){
      line(...xy(at,base),...xy(at,rail+2*sign),'extension');
      const p=xy(at,rail);line(p[0]-1.65,p[1]+1.65,p[0]+1.65,p[1]-1.65,'tick');
    }
    line(...a,...z,'dimension');
    if(short){
      const start=xy(textCenter,rail);line(...start,...xy(textCenter,sign>0?textRail-font-1:textRail+1),'extension');
    }
    if(horizontal)book.text(label,textCenter-length/2,textRail,font,false,ink);
    else book.text(label,textRail,textCenter+length/2,font,false,ink,{angle:90});
    Object.assign(book.current.items.at(-1),{dimensionSource:'auto',dimensionView:view,assemblyChain:role,assemblyDimensionValue:Math.abs(last-first)});
    const across=(base-origin[horizontal?1:0])/projection.scale;
    const dimensionKey=JSON.stringify(['elevation',role,horizontal,first.toFixed(3),last.toFixed(3),across.toFixed(3)]);
    for(let i=start;i<book.current.items.length;i++)book.current.items[i].dimensionKey=dimensionKey;
  }
  const intervals=(boxes,axis)=>boxes.map(box=>[box.min[axis],box.max[axis]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function chain(boxes,component,rail,base,horizontal,role){
    const values=intervals(boxes,component),unique=new Set();
    for(const [a,z] of values){
      const id=mm(a)+';'+mm(z);if(unique.has(id))continue;unique.add(id);
      const coord=horizontal?screenX:screenY;
      labelDimension(a,z,coord(a),coord(z),base,rail,horizontal,role);
    }
  }
  const bounds=model.bounds,fullMin=bounds.min[axis],fullMax=bounds.max[axis];
  const travel=Math.max(.005,span(bounds,axis)*.00001);
  if(view!=='top'){
    labelDimension(fullMin,fullMax,screenX(fullMin),screenX(fullMax),b.top,b.top-12,true,'overall-width');
    labelDimension(bounds.min.y,bounds.max.y,screenY(bounds.min.y),screenY(bounds.max.y),b.left,b.left-16,false,'overall-height');
    const upper=planLevel==null?[]:modules.filter(m=>m.min.y>=planLevel-.01);
    const lower=modules.filter(m=>!upper.includes(m));
    if(upper.length){
      const lowerEdge=Math.max(...upper.map(m=>screenY(m.min.y)));
      chain(upper,axis,lowerEdge+8,lowerEdge,true,'wall-cabinets');
    }
    chain(lower.filter(m=>Math.abs(span(m,axis)-(fullMax-fullMin))>travel),axis,b.bottom+9,b.bottom,true,'base-cabinets');
    // Dimension the base, worktop, intervening gap and hanging row at one
    // actual vertical slice. A tall cabinet at either end otherwise hides
    // the mounting levels of the rest of the kitchen.
    let width=0,ordinate=leftToRight?fullMax:fullMin;
    for(const high of upper)for(const low of lower){
      if(low.max.y>high.min.y+.01)continue;
      const a=Math.max(high.min[axis],low.min[axis]),z=Math.min(high.max[axis],low.max[axis]);
      if(z-a>width){width=z-a;ordinate=(a+z)/2;}
    }
    const atLevel=[...modules,...worktops].filter(m=>ordinate>=m.min[axis]-.01&&ordinate<=m.max[axis]+.01);
    const levels=[bounds.min.y,bounds.max.y,...atLevel.flatMap(m=>[m.min.y,m.max.y])].sort((a,b)=>a-b)
      .filter((v,i,all)=>!i||Math.abs(v-all[i-1])>.01);
    if(levels.length>2)for(let i=1;i<levels.length;i++)
      labelDimension(levels[i-1],levels[i],screenY(levels[i-1]),screenY(levels[i]),b.right,b.right+8,false,'levels');
  }else{
    const frontModules=modules.filter(m=>m.family==='main'),returnModules=modules.filter(m=>m.family==='other');
    for(const module of frontModules){
      const edge=screenY(module.max.z);chain([module],axis,edge+7,edge,true,'plan-widths');
    }
    for(const module of returnModules){
      const end=side==='left'?module.min.x:module.max.x;
      const edge=screenX(end);chain([module],vertical,edge+(side==='left'?-7:7),edge,false,'plan-return');
    }
    const xRail=frontModules.length?b.top-10:b.bottom+8;
    labelDimension(fullMin,fullMax,screenX(fullMin),screenX(fullMax),frontModules.length?b.top:b.bottom,xRail,true,'plan-span');
    labelDimension(bounds.min.z,bounds.max.z,screenY(bounds.min.z),screenY(bounds.max.z),b.left,b.left-(returnModules.length?21:9),false,'plan-depth');
  }
}

// Intersect the actual wall triangles with the projection's section plane.
// Openings remain holes under the even/odd hatch rule. The clip rectangle
// only limits the printed extent of the wall beyond the furniture.
function roomWallMeshes(report){
  if(!report.includeRooms)return [];
  const meshes=new Set();
  function visit(node,inWall){
    const kind=namedRoomKind(node);
    if(kind==='ceiling'||kind==='floor')return;
    inWall=inWall||kind==='wall';
    if(inWall&&node.isMesh&&['panel','object','hardware'].includes(node.userData.category)&&node.geometry?.attributes.position)meshes.add(node);
    for(const child of node.children)visit(child,inWall);
  }
  for(const obj of report.roomObjects??[])visit(obj,false);
  return [...meshes];
}

function clipped(a,b,box){
  let lo=0,hi=1;
  for(const [i,min,max] of [[0,box.left,box.right],[1,box.top,box.bottom]]){
    const step=b[i]-a[i];
    if(Math.abs(step)<1e-9){if(a[i]<min||a[i]>max)return null;continue;}
    const t=(min-a[i])/step,u=(max-a[i])/step;
    lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
    if(lo>=hi)return null;
  }
  const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  return [at(lo),at(hi)];
}

function drawSectionWalls(book,meshes,model,drawing,view,cutHeight){
  if(!meshes.length)return;
  const top=view==='top',axis=top?'y':view==='front'?'z':'x';
  const cut=top&&Number.isFinite(cutHeight)?cutHeight:center(model.bounds)[axis];
  const clip={left:drawing.bounds.left-11,right:drawing.bounds.right+11,
    top:drawing.bounds.top-(top?11:0),bottom:drawing.bounds.bottom+(top?11:0)};
  function segment(a,b,width){
    const ends=clipped(a,b,clip);
    if(!ends||Math.hypot(ends[0][0]-ends[1][0],ends[0][1]-ends[1][1])<.08)return;
    book.line(...ends[0],...ends[1],ink,width);
    Object.assign(book.current.items.at(-1),{assemblyWallSection:true,dimensionView:view});
  }
  for(const mesh of meshes){
    const transform=model.worldToDrawing.clone().multiply(originalWorldMatrix(mesh));
    const geometry=mesh.geometry,vertices=geometry.attributes.position,indices=geometry.index;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const box=geometry.boundingBox.clone().applyMatrix4(transform);
    if(box.min[axis]>=cut||box.max[axis]<cut)continue;
    const contours=[];
    const verts=[new Vector3(),new Vector3(),new Vector3()];
    for(let t=0;t<(indices?.count??vertices.count);t+=3){
      for(let k=0;k<3;k++)verts[k].fromBufferAttribute(vertices,indices?indices.getX(t+k):t+k).applyMatrix4(transform);
      const junctions=[];
      for(let k=0;k<3;k++){
        const a=verts[k],b=verts[(k+1)%3];
        if((a[axis]<cut)===(b[axis]<cut))continue;
        const p=a.clone().lerp(b,(cut-a[axis])/(b[axis]-a[axis]));junctions.push(drawing.project(p));
      }
      if(junctions.length===2&&Math.hypot(junctions[0][0]-junctions[1][0],junctions[0][1]-junctions[1][1])>.001){
        contours.push(junctions);segment(...junctions,.5);
      }
    }
    for(let c=Math.floor((clip.left+clip.top)/6)*6;c<=clip.right+clip.bottom;c+=6){
      const crossings=[];
      for(const [a,b] of contours){
        const s=a[0]+a[1],e=b[0]+b[1];
        if((s<c)===(e<c))continue;
        crossings.push(a[0]+(b[0]-a[0])*(c-s)/(e-s));
      }
      crossings.sort((a,b)=>a-b);
      for(let i=1;i<crossings.length;i+=2)segment([crossings[i-1],c-crossings[i-1]],[crossings[i],c-crossings[i]],.38);
    }
  }
}

export async function drawClassicElevations(book,renderer,report,cabinets,{area,dimensionMode='auto',fontSize,views=['front','right','top'],tick=async()=>{}}){
  const {matrix,side,main,other}=elevationRuns(report,cabinets);
  const full=makeScene(report,{parts:report.parts,hardware:report.hardware},matrix);
  if(full.model.visualBounds.isEmpty()){full.model.dispose();return;}
  const records=basePlanRecords(report,cabinets),plan=makeScene(report,records,matrix);
  try{
    const page=book.current;
    const standard=views.length===3&&views.includes('front')&&views.includes('top')&&views.some(v=>v==='right'||v==='left');
    const planScene=plan.model.visualBounds.isEmpty()?full:plan;
    const cups=cabinets.flatMap(m=>assemblyHingeCups(report,m));
    const walls=roomWallMeshes(report);
    const cutHeight=Number.isFinite(records.level)?(records.level+planScene.model.bounds.min.y)/2:null;
    const chosenSide=other.length?side:views.includes('left')?'left':'right';
    page.assemblyOverviewViews=standard?['front',chosenSide,'top']:views;
    const sets={front:main,[chosenSide]:other,top:records.modules};
    // Native dimensions can have freely placed text or extension lines. Use
    // their own fitted extents; the automatic layout never rewrites those.
    const shared=standard&&dimensionMode!=='source';
    const geometry={front:extent('front',full.model.visualBounds),side:extent(chosenSide,full.model.visualBounds),plan:extent('top',planScene.model.visualBounds)};
    const layout=panelScale(area,geometry);
    if(shared)page.assemblyOverviewScale=layout.scale;
    const cells=standard?[
      {view:'front',slot:'front'},{view:chosenSide,slot:'side'},{view:'top',slot:'plan'}
    ]:assemblyProjectionAreas(area,views);
    for(const cell of cells){
      await tick(page.title);
      const view=cell.view,scene=view==='top'?planScene:full;
      const modules=(sets[view]??cabinets).map(m=>({module:m,box:scene.moduleBounds.get(m)})).filter(m=>m.box&&!m.box.isEmpty());
      if(!shared){
        const cellArea=standard?{x:layout.origin[cell.slot][0]-22,y:layout.origin[cell.slot][1]-20,
          w:geometry[cell.slot].width*layout.scale+44,h:geometry[cell.slot].height*layout.scale+41,label:ASSEMBLY_VIEW_LABELS[view]}:cell;
        const render=renderer.render(scene.model,view,{width:Math.max(200,Math.ceil(cellArea.w*2)),height:Math.max(160,Math.ceil(cellArea.h*2)),padding:4,pixelRatio:1.6,previewScene:scene.previewScene});
        const start=page.items.length;
        drawDocumentView(book,render,cellArea,{modules:modules.map(m=>({bounds:m.box,number:''})),chains:true,hingeCups:cups,
          sourceDimensions:dimensionMode==='source'?report.sourceDimensions:null,autoFallback:true,dimensions:dimensionMode!=='none',
          dimensionFontSize:fontSize??6,sourceDimensionFontSize:fontSize??6,editModel:scene.model,labelAboveModel:true});
        if(walls.length&&render.project&&['front','left','right','top'].includes(view)){
          const image=page.items.slice(start).find(i=>i.kind==='image');
          if(image){
            const project=p=>{const [x,y]=render.project(p);return [image.x+x*image.w/render.width,image.y+y*image.h/render.height];};
            drawSectionWalls(book,walls,scene.model,{project,bounds:projectedBounds(scene.model.bounds,project)},view,cutHeight);
          }
        }
        continue;
      }
      const origin=layout.origin[cell.slot].slice();
      if(view==='top')origin[0]+=(planScene.model.visualBounds.min.x-full.model.visualBounds.min.x)*layout.scale;
      const drawing=sheetProjection(book,renderer,scene.model,view,origin,layout.scale,fontSize??6,scene.previewScene);
      if(!drawing)continue;
      drawSectionWalls(book,walls,scene.model,drawing,view,cutHeight);
      for(const {cup,outline} of projectHingeCups(drawing.render,cups)){
        page.items.push({kind:'path',points:outline.map(([x,y])=>[drawing.ix+x*drawing.ratio,drawing.iy+y*drawing.ratio]),
          closed:true,fill:'none',color:'#969696',width:.45,hingeCup:true,hingePart:cup.partNumber,hingeFastener:cup.fastenerKey,area:'content',dimensionView:view});
      }
      const start=page.items.length;
      if(dimensionMode!=='none'){
        const boxes=modules.map(({module,box})=>Object.assign(box.clone(),{family:main.includes(module)?'main':other.includes(module)?'other':''}));
        annotate(book,drawing,view,scene.model,boxes,records.level,Math.max(5,Math.min(8,fontSize??6)),chosenSide,scene.worktops);
      }
      const top=page.items.slice(start).reduce((y,item)=>item.kind==='text'?Math.min(y,item.y-item.size):y,drawing.bounds.top);
      const captionArea={...area,y:Math.max(area.y,origin[1]-34),label:ASSEMBLY_VIEW_LABELS[view]};
      drawModelViewCaption(book,drawing.render,drawing.image,captionArea,top);
    }
  }finally{full.model.dispose();plan.model.dispose();}
}
