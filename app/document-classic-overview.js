import * as THREE from '/vendor/three.module.js';
import {documentScene} from './document-data.js';
import {documentLabel} from './document-locale.js';
import {documentModuleOrientation,orientedDocumentScene} from './document-module-orientation.js';
import {isProfilePart,specialPanelKind} from './document-panel-kinds.js';
import {productionTextWidth} from './document-production-pages.js';
import {originalWorldMatrix} from './explosion.js';
import {boxesOverlap,partTextBox,segmentHitsBox} from './part-annotations.js';
import {mm} from './drawing-svg.js';
import {registerAssemblyDimensionView} from './document-assembly-snap.js';

const ink='#000000';
const vertical=new THREE.Vector3(0,1,0);
const vector=()=>new THREE.Vector3();
const center=box=>box.getCenter(vector());

// Some extrusions have one stray vertex hundreds of millimetres below the
// cabinet (the native TK-137 display case is an example). Such a vertex is
// not a support or a datum for the width chain. Require an actual bottom
// panel and a single isolated point; real profile extensions keep their level.
function cabinetBase(module,box){
  const panels=module.parts.filter(p=>p.bounds&&!p.bounds.isEmpty());
  const body=panels.filter(p=>!isProfilePart(p));
  const bottom=body.find(p=>/^(?:дно|днище|bottom)(?=$|[\s_.-])/iu.test(p.name||''));
  if(!bottom)return box.min.y;
  const floor=Math.min(...body.map(p=>p.bounds.min.y));
  const tolerance=Math.max(1,bottom.bounds.max.y-bottom.bounds.min.y);
  if(floor-box.min.y<=tolerance)return box.min.y;
  const lowProfiles=panels.filter(p=>p.bounds.min.y<floor-tolerance);
  if(!lowProfiles.length||lowProfiles.some(p=>!isProfilePart(p)))return box.min.y;
  let isolated=null,distinct=false;
  const point=vector();
  for(const profile of lowProfiles)profile.node?.traverse(mesh=>{
    if(distinct||!mesh.isMesh||mesh.userData.category!=='panel')return;
    const vertices=mesh.geometry.getAttribute('position'),matrix=originalWorldMatrix(mesh);
    for(let i=0;vertices&&i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(matrix);
      if(point.y>=floor-tolerance)continue;
      if(!isolated)isolated=point.clone();
      else if(isolated.distanceToSquared(point)>.01){distinct=true;break;}
    }
  });
  return isolated&&!distinct?floor:box.min.y;
}

function cabinetGeometry(report,module,label){
  const orientation=documentModuleOrientation(report,module),model=orientedDocumentScene(report,module);
  try{
    const box=model.bounds.isEmpty()?model.visualBounds:model.bounds;
    if(box.isEmpty())return null;
    const inverse=model.worldToDrawing?.clone().invert()??new THREE.Matrix4();
    const onFront=(x,y)=>new THREE.Vector3(x,y,box.max.z).applyMatrix4(inverse);
    const base=cabinetBase(module,box),x=(box.min.x+box.max.x)/2,y=(base+box.max.y)/2;
    const face=onFront(x,y),faceCandidates=[face];
    for(const [u,v] of [[.32,.5],[.68,.5],[.5,.33],[.5,.67],[.17,.4],[.83,.6]]){
      faceCandidates.push(onFront(THREE.MathUtils.lerp(box.min.x,box.max.x,u),THREE.MathUtils.lerp(base,box.max.y,v)));
    }
    return {module,label,normal:new THREE.Vector3(...(orientation?.front??[0,0,1])),
      face,faceCandidates,box:box.clone(),toLocal:inverse.clone().invert(),width:box.max.x-box.min.x,
      bottom:[onFront(box.min.x,base),onFront(box.max.x,base)]};
  }finally{model.dispose();}
}

// Prefer the elevation with the largest installed frontage, with a shallow
// return toward the other wall of an L. A fixed diagonal hides the long run in
// its own corner whenever the orientation of the source kitchen changes.
export function classicKitchenView(cabinets){
  const runs=[];
  for(const cab of cabinets){
    let run=runs.find(group=>group.normal.dot(cab.normal)>.98);
    if(!run){run={normal:cab.normal.clone(),width:0};runs.push(run);}
    run.width+=cab.width;
  }
  runs.sort((a,b)=>b.width-a.width);
  const main=runs[0]?.normal??new THREE.Vector3(0,0,1);
  const right=vector().crossVectors(vertical,main).normalize();
  const side=runs.slice(1).find(run=>Math.abs(run.normal.dot(right))>.5);
  const direction=main.clone().addScaledVector(right,(side?Math.sign(side.normal.dot(right)):1)*.56).normalize();
  direction.y=.225;
  // Render in camera coordinates so the detached meshes, not the eight
  // corners of a mostly empty room box, determine the print scale.
  return new THREE.Matrix4().lookAt(direction,vector(),vertical).transpose();
}

function within(box,area){
  return box.left>=area.x&&box.right<=area.x+area.w&&box.top>=area.y&&box.bottom<=area.y+area.h;
}

function cabinetDimensionRails(cabinets){
  const rails=[];
  for(const cab of cabinets){
    const y=cab.bottom[0].y,depth=cab.normal.dot(cab.bottom[0]),height=cab.box.max.y-cab.box.min.y;
    // Small offsets for feet and recessed fronts share the outside baseline;
    // overhead, stepped or island runs retain their own dimension chain.
    const group=rails.find(rail=>rail.normal.dot(cab.normal)>.9999&&
      Math.abs(rail.y-y)<=Math.min(150,Math.min(rail.minHeight,height)*.22)&&Math.abs(rail.depth-depth)<=50);
    if(group){
      group.y=Math.min(group.y,y);group.depth=Math.max(group.depth,depth);group.minHeight=Math.min(group.minHeight,height);
      group.members.push(cab);
    }else rails.push({normal:cab.normal,y,depth,minHeight:height,members:[cab]});
  }
  return rails;
}

function lineWidthDimension(book,cab,rail,project,frame,occupied){
  const pairs=cab.bottom.map(point=>{
    const baseline=point.clone();
    baseline.y=rail.y;
    baseline.addScaledVector(rail.normal,rail.depth-rail.normal.dot(baseline));
    return {anchor:project(point),rail:project(baseline)};
  }).sort((p,q)=>p.rail[0]-q.rail[0]);
  const [a,b]=pairs.map(p=>p.rail);
  const dx=b[0]-a[0],dy=b[1]-a[1],span=Math.hypot(dx,dy);
  if(span<2||dx<span*.12)return;
  const size=7,label=mm(cab.width),length=productionTextWidth(label,size);
  const angle=Math.atan2(dy,dx),ux=dx/span,uy=dy/span;
  // Compact spans use a short outside shelf instead of overlapping ticks.
  let choice=null;
  for(const offset of [13,23,33]){
    for(const along of (span>=length+6?[0]:[-(span+length)/2-3,(span+length)/2+3])){
      const middle=[(a[0]+b[0])/2+ux*along,(a[1]+b[1])/2+offset+uy*along];
      const text={text:label,size,x:middle[0]-ux*length/2+uy*2.4,y:middle[1]-uy*length/2-ux*2.4,angle:-angle*180/Math.PI};
      const box=partTextBox(text,1);
      const ends=[a,b].map(([x,y])=>[x,y+offset]);
      if(!within(box,frame)||ends.some(([x,y])=>!within({left:x-2,right:x+2,top:y-2,bottom:y+2},frame)))continue;
      if(occupied.some(other=>boxesOverlap(box,other)||segmentHitsBox(ends,other)))continue;
      choice={offset,ends,middle,text,box,along};break;
    }
    if(choice)break;
  }
  if(!choice)return;
  const {offset,ends,middle,text,box,along}=choice;
  const start=book.current.items.length;
  for(const pair of pairs)book.line(...pair.anchor,pair.rail[0],pair.rail[1]+offset+2,ink,.32);
  for(const [x,y] of ends)book.line(x-1.25,y+2,x+1.25,y-2,ink,.55);
  book.line(...ends[0],...ends[1],ink,.48);
  if(along)book.line(...ends[along<0?0:1],middle[0]+Math.sign(along)*ux*length/2,middle[1]+Math.sign(along)*uy*length/2,ink,.48);
  book.text(label,text.x,text.y,size,false,ink,{angle:text.angle});
  Object.assign(book.current.items.at(-1),{assemblyModuleDimension:cab.module.number,assemblyDimensionValue:cab.width});
  const dimensionKey=JSON.stringify(['perspective',cab.module.node?.userData?.analysisKey??cab.module.number]);
  for(let i=start;i<book.current.items.length;i++)Object.assign(book.current.items[i],{dimensionKey,dimensionView:'iso'});
  occupied.push(box);
}

function visibleFace(cab,cabinets,cameraDirection){
  for(const point of cab.faceCandidates){
    const ray=new THREE.Ray(point.clone().addScaledVector(cameraDirection,1),cameraDirection);
    if(!cabinets.some(other=>other!==cab&&ray.clone().applyMatrix4(other.toLocal).intersectsBox(other.box)))return point;
  }
  return cab.face;
}

function placeBadge(book,cab,face,project,frame,occupied){
  const at=project(face),size=8.2,w=productionTextWidth(cab.label,size)+7,h=15,step=6;
  let box;
  // Nearest free box to the real door centre; if displaced add a short
  // leader back to it. Keep every identifier, including narrow filler units.
  for(let k=0;!box&&k*step<=Math.max(frame.w,frame.h);k++){
    const ring=[];
    for(let i=-k;i<=k;i++){
      ring.push([i,-k]);if(k)ring.push([i,k]);
      if(Math.abs(i)<k)ring.push([-k,i],[k,i]);
    }
    ring.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
    for(const [ix,iy] of ring){
      const left=at[0]+ix*step-w/2,top=at[1]+iy*step-h/2;
      const candidate={left,right:left+w,top,bottom:top+h};
      if(within(candidate,frame)&&!occupied.some(other=>boxesOverlap(candidate,other))){box=candidate;break;}
    }
  }
  if(!box)return;
  if(at[0]<box.left||at[0]>box.right||at[1]<box.top||at[1]>box.bottom){
    book.line(...at,THREE.MathUtils.clamp(at[0],box.left,box.right),THREE.MathUtils.clamp(at[1],box.top,box.bottom),ink,.45);
  }
  book.rect(box.left,box.top,w,h,'#ffffff',ink);
  book.text(cab.label,box.left+3.5,box.top+(h+size*.68)/2,size,false,ink);
  Object.assign(book.current.items.at(-1),{assemblyModulePosition:cab.module.number,assemblyModuleName:cab.module.name});
  occupied.push(box);
}

// A bounding-box centre can be in the sink cutout or outside an L-shaped
// worktop. Snap the leader to the actual manufactured panel mesh.
function surfacePoint(part,kind){
  const target=center(part.bounds);
  if(kind==='countertop')target.y=part.bounds.max.y;
  const triangle=new THREE.Triangle(),closest=vector(),hit=vector();
  let distance=Infinity;
  part.node?.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.category!=='panel'||distance<1e-8)return;
    const geometry=mesh.geometry,pos=geometry.getAttribute('position'),index=geometry.getIndex();
    if(!pos)return;
    const matrix=originalWorldMatrix(mesh),count=index?.count??pos.count;
    for(let i=0;i+2<count;i+=3){
      triangle.a.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(matrix);
      triangle.b.fromBufferAttribute(pos,index?index.getX(i+1):i+1).applyMatrix4(matrix);
      triangle.c.fromBufferAttribute(pos,index?index.getX(i+2):i+2).applyMatrix4(matrix);
      triangle.closestPointToPoint(target,closest);
      const squared=closest.distanceToSquared(target);
      if(squared<distance){distance=squared;hit.copy(closest);}
      if(distance<1e-8)break;
    }
  });
  return Number.isFinite(distance)?hit:null;
}

function surfaceNotes(book,report,project,frame,obstacles){
  const groups=new Map();
  for(const part of report.parts){
    const kind=specialPanelKind(part);
    if(!kind||!part.bounds||part.bounds.isEmpty())continue;
    const longest=part.bounds.getSize(vector()).lengthSq();
    if(!groups.has(kind)||groups.get(kind).longest<longest)groups.set(kind,{part,longest});
  }
  for(const [kind,{part}] of groups){
    const label=String(part.name||part.material||'').trim(),size=7.4;
    if(!label)continue;
    const material=String(part.material||'').trim();
    const detail=material&&material!==label&&productionTextWidth(material,size)<110?material:'';
    const width=Math.max(productionTextWidth(label,size),productionTextWidth(detail,size))+6,h=13;
    const target=surfacePoint(part,kind);if(!target)continue;
    const at=project(target);
    for(const [dx,dy] of [[-30,-14],[30,-14],[-18,24],[18,24],[-60,-35],[60,-35]]){
      const x=at[0]+dx,y=at[1]+dy,left=dx<0?x-width:x;
      const box={left,top:y-h,right:left+width,bottom:y+(detail?11:1)};
      const elbow=[x,y];
      if(!within(box,frame)||obstacles.some(other=>boxesOverlap(box,other)||segmentHitsBox([at,elbow],other)))continue;
      book.line(...at,...elbow,ink,.45);
      book.rect(left+2,y-size-3,productionTextWidth(label,size)+2,size+2,'#ffffff','none');
      if(detail)book.rect(left+2,y+1,productionTextWidth(detail,size)+2,size+2,'#ffffff','none');
      book.line(box.left,y,box.right,y,ink,.45);
      book.text(label,left+3,y-2.4,size,false,ink);
      Object.assign(book.current.items.at(-1),{assemblySurfaceNote:part.sourceId??part.number});
      if(detail)book.text(detail,left+3,y+size+1.4,size,false,ink);
      obstacles.push(box);break;
    }
  }
}

export function drawClassicOverview(book,renderer,report,cabinets,labels,{options,dimensionMode='auto'}={}){
  const model=documentScene(report);
  try{
    if(model.visualBounds.isEmpty())return null;
    const cabinetsOnSheet=cabinets.map(module=>cabinetGeometry(report,module,labels.get(module)?.badge??module.number)).filter(Boolean);
    const camera=classicKitchenView(cabinetsOnSheet);
    const previewScene=()=>{
      const scene=documentScene(report);
      scene.root.applyMatrix4(camera);
      return scene;
    };
    model.root.applyMatrix4(camera);model.root.updateMatrixWorld(true);
    model.visualBounds=new THREE.Box3().setFromObject(model.root);
    model.bounds=model.bounds.clone().applyMatrix4(camera);
    const page=book.page(documentLabel('Расположение модулей'),'production-assembly',options);
    page.productionAssemblyOverview=true;page.assemblyClassicOverview=true;page.productionModuleName=report.title;page.assemblyOverviewViews=['iso'];page.assemblyEditScope='classic-layout';
    const content=page.content,frame={x:content.x+2,y:content.y+1,w:content.width-4,h:content.height-3};
    // Keep the lower outside dimension rail independent of the printable
    // margins. Native linework gets a readable black weight at actual size.
    const image={x:frame.x+4,y:frame.y+2,w:frame.w-8,h:frame.h-22};
    const render=renderer.render(model,'front',{width:Math.round(image.w),height:Math.round(image.h),padding:3,pixelRatio:1.65,hideHidden:true,previewScene});
    book.image(render,image.x,image.y,image.w,image.h);
    registerAssemblyDimensionView(page,render,image,frame,model,7,{id:'iso',label:'3D',spatial:true});
    if(typeof render.project!=='function')return page;
    const project=point=>{
      const [x,y]=render.project(point.clone().applyMatrix4(camera));
      return [image.x+x*image.w/render.width,image.y+y*image.h/render.height];
    };
    const occupied=[];
    if(dimensionMode!=='none'){
      for(const rail of cabinetDimensionRails(cabinetsOnSheet)){
        for(const cab of rail.members)lineWidthDimension(book,cab,rail,project,frame,occupied);
      }
    }
    const cameraDirection=new THREE.Vector3(0,0,1).transformDirection(camera.clone().invert());
    for(const cab of cabinetsOnSheet)placeBadge(book,cab,visibleFace(cab,cabinetsOnSheet,cameraDirection),project,frame,occupied);
    surfaceNotes(book,report,project,frame,occupied);
    return page;
  }finally{model.dispose();}
}
