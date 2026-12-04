import {documentLabel} from './document-locale.js';
import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix} from './assembly-data.js';
import {DocumentPages,PAGE_HEIGHT,PAGE_WIDTH,wrapDocumentText} from './document-pages.js';
import {mm} from './drawing-svg.js';
import {isDrawingFloor} from './room-names.js';
import {VIEW_PRESETS,fitViewerCamera,resizeViewerCamera} from './viewer-camera.js';

export const DOCUMENT_COVER_VIEWS=Object.freeze(Object.fromEntries(Object.entries(VIEW_PRESETS).map(([id,view])=>[id,view.label])));

const titleColor='#223f35';
const pageWidth=PAGE_HEIGHT,pageHeight=PAGE_WIDTH,margin=42;
const contentWidth=pageWidth-margin*2;
const coverTitle='Титульный лист';
const coverFile='00_Титульный лист.pdf';
const meshes=new Set(['panel','edge','hardware','object']);
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const yieldRender=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));

function viewSettings(view){
  if(typeof view==='string'&&Object.hasOwn(VIEW_PRESETS,view))return VIEW_PRESETS[view];
  if(view&&Array.isArray(view.direction))return view;
  return VIEW_PRESETS.iso;
}

export function orbitDocumentCoverView(view,yawDelta,elevationDelta){
  const {direction,up,projection}=viewSettings(view);
  const [x,y,z]=direction;
  const horizontal=Math.hypot(x,z);
  const yaw=(horizontal>1e-8?Math.atan2(x,z):Math.atan2(-Math.sign(y)*up[0],-Math.sign(y)*up[2]))+yawDelta;
  const limit=Math.PI/2-.02;
  const elevation=THREE.MathUtils.clamp(Math.atan2(y,horizontal)+elevationDelta,-limit,limit);
  const radius=Math.cos(elevation);
  return {direction:[Math.sin(yaw)*radius,Math.sin(elevation),Math.cos(yaw)*radius],up:[0,1,0],projection};
}

function textLayout(text,width,maxSize,maxLines){
  for(let size=maxSize;size>=10;size--){
    const lines=wrapDocumentText(text,width,size).map(line=>line.trim());
    if(lines.length<=maxLines)return {size,lines};
  }
  const lines=wrapDocumentText(text,width,10);
  return {size:10,lines:lines.slice(0,maxLines)};
}

function coverModel(source,rooms){
  const model=new THREE.Group();
  // Print the assembled model with source geometry/materials even if objects
  // are currently hidden, selected, opened or exploded in the viewer.
  function copy(node){
    if(rooms?.has(node)||isDrawingFloor(node))return;
    const {category}=node.userData;
    const solid=node.isMesh&&meshes.has(category);
    if(solid||(node.isLineSegments&&category==='outline')){
      const object=solid?new THREE.Mesh(node.geometry,node.material):new THREE.LineSegments(node.geometry,node.material);
      object.matrix.copy(originalWorldMatrix(node));
      object.matrixAutoUpdate=false;
      object.renderOrder=node.renderOrder;
      model.add(object);
    }
    for(const child of node.children)copy(child);
  }
  copy(source);
  model.updateMatrixWorld(true);
  return model;
}

function tightenPerspective(camera,bounds){
  const point=new THREE.Vector3();
  let extent=0;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    point.set(x,y,z).project(camera);
    extent=Math.max(extent,Math.abs(point.x),Math.abs(point.y));
  }
  if(extent>0&&Number.isFinite(extent)){
    camera.zoom=Math.min(3,.92/extent);
    camera.updateProjectionMatrix();
  }
}

export function createDocumentCoverRenderer(report,{width=1000,height=520}={}){
  const cameras={
    perspective:new THREE.PerspectiveCamera(35),
    orthographic:new THREE.OrthographicCamera(-1,1,1,-1),
  };
  const model=coverModel(report.root,report.rooms);
  const scene=new THREE.Scene();
  let renderer;
  function dispose(){
    scene.clear();
    model.clear();
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer=null;
  }
  try{
    const visualBounds=new THREE.Box3().setFromObject(model,true);
    if(visualBounds.isEmpty())return null;
    renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setClearColor(0xffffff,1);
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.05;
    renderer.setSize(width,height,false);
    const center=visualBounds.getCenter(new THREE.Vector3()),span=Math.max(...visualBounds.getSize(new THREE.Vector3()),1);
    const light=new THREE.DirectionalLight(0xfffdf6,2.65),fill=new THREE.DirectionalLight(0xe9efff,1.55);
    light.position.copy(center).addScaledVector(new THREE.Vector3(-1.2,1.8,1.5),span);
    fill.position.copy(center).addScaledVector(new THREE.Vector3(1,1,-1.4),span);
    light.target.position.copy(center);
    fill.target.position.copy(center);
    scene.add(model,new THREE.HemisphereLight(0xffffff,0xc1c8c0,2.2),light,light.target,fill,fill.target);

    const orbit={target:new THREE.Vector3(),update(){}};
    return {
      size:visualBounds.getSize(new THREE.Vector3()).toArray(),
      draw(view){
        const settings=viewSettings(view);
        const camera=settings.projection==='perspective'?cameras.perspective:cameras.orthographic;
        resizeViewerCamera(camera,width/height);
        orbit.update=()=>camera.lookAt(orbit.target);
        if(!fitViewerCamera(camera,orbit,visualBounds,{direction:settings.direction,up:settings.up,padding:1.06}))throw Error(documentLabel('Не удалось подобрать ракурс для титульного листа.'));
        if(camera.isPerspectiveCamera)tightenPerspective(camera,visualBounds);
        renderer.render(scene,camera);
        return renderer.domElement;
      },
      dispose,
    };
  }catch(error){
    dispose();
    throw error;
  }
}

export async function documentCoverPreviews(report,views,{cancelled=()=>false}={}){
  if(cancelled())return null;
  const renderer=createDocumentCoverRenderer(report);
  if(!renderer)return [];
  try{
    const results=[],cache=new Map();
    for(const view of views){
      const settings=viewSettings(view);
      const key=JSON.stringify([settings.direction,settings.up,settings.projection]);
      if(!cache.has(key)){
        await yieldRender();
        if(cancelled())return null;
        const canvas=renderer.draw(view);
        cache.set(key,{image:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height,size:renderer.size});
      }
      results.push(cache.get(key));
    }
    return results;
  }finally{
    renderer.dispose();
  }
}

export async function documentCoverPreview(report,view,options){
  const rendered=await documentCoverPreviews(report,[view],options);
  return rendered?.[0]??null;
}

export async function documentCoverPage(report,{title,company,views=['iso','rear']}={}, {cancelled=()=>false,renderPreviews=documentCoverPreviews}={}){
  const name=(clean(title)||clean(report.title)||documentLabel('Изделие')).slice(0,240);
  const companyName=clean(company).slice(0,180);
  const rendered=await renderPreviews(report,[views[0]??'iso',views[1]??'rear'],{cancelled});
  if(!rendered||cancelled())return null;
  const book=new DocumentPages(report);
  const page=book.page(documentLabel(coverTitle),'cover',{width:pageWidth,height:pageHeight});
  page.items.length=0;
  const heading=textLayout(name,contentWidth,30,3);
  heading.lines.forEach((line,index)=>book.text(line,margin,67+index*heading.size*1.13,heading.size,true,titleColor));
  for(const [index,render] of rendered.entries()){
    book.view(render,{x:margin,y:145+index*279,w:contentWidth,h:258,dimensions:false});
  }
  book.line(margin,723,pageWidth-margin,723,'#9dac9f',.7);
  book.text(documentLabel('Габариты (Ш × В × Г)'),margin,749,11,true,titleColor);
  const size=rendered[0]?.size;
  if(size)book.text(size.map(mm).join(' × ')+documentLabel(' мм'),margin,776,17,true,titleColor);
  else book.text(documentLabel('Нет геометрии изделия'),margin,776,13,false,titleColor);
  if(companyName){
    const footer=textLayout(companyName,contentWidth,13,2);
    footer.lines.forEach((line,index)=>book.text(line,margin,801+index*footer.size*1.12,footer.size,false,titleColor));
  }
  return page;
}

export async function documentCoverFile(report,settings,{cancelled=()=>false}={}){
  const page=await documentCoverPage(report,settings,{cancelled});
  if(!page||cancelled())return null;
  const {documentPDF}=await import('./document-pdf.js');
  const blob=await documentPDF([page],(clean(settings?.title)||report.title)+' · '+documentLabel(coverTitle),{cancelled});
  return {title:documentLabel(coverTitle),name:documentLabel(coverFile),archivePath:documentLabel(coverFile),blob};
}
