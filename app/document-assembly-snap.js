import {Box3,Matrix3,Vector3} from '/vendor/three.module.js';
import {ASSEMBLY_VIEWS} from './assembly-views.js';
import {hardwareContours} from './hardware-contours.js';

const modelFeatures=new WeakMap();
const generatedContours=new WeakMap(),panelSilhouettes=new WeakMap();
const point2=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
export const assemblyViewToPage=(view,[x,y])=>[view.origin[0]+x*view.scale,view.origin[1]+y*view.scale];
export const assemblyPageToView=(view,[x,y])=>[(x-view.origin[0])/view.scale,(y-view.origin[1])/view.scale];
export const pointInAssemblyRect=([x,y],box,margin=0)=>x>=box.x-margin&&x<=box.x+box.w+margin&&y>=box.y-margin&&y<=box.y+box.h+margin;
export const dimensionEditScope=page=>page?.dimensionEditScope??page?.assemblyEditScope;

function assemblyFeatures(model){
  if(modelFeatures.has(model))return modelFeatures.get(model);
  const contours=[],centers=[],holes=[],point=new Vector3();
  for(const group of model.root.children){
    const outlines=[],meshes=[];
    group.traverse(node=>{
      const {category}=node.userData;
      if(node.isLineSegments&&category==='outline')outlines.push(node);
      if(node.isMesh&&['panel','hardware','object'].includes(category))meshes.push(node);
    });
    const kind=group.userData.assemblyKind==='hardware'?'hardware':'panel';
    if(group.userData.assemblyKind&&meshes.length){
      // The midpoint of the installed envelope projects to its midpoint on
      // every principal view, including the narrow end of a panel.
      const box=new Box3().setFromObject(group,true);
      if(!box.isEmpty())centers.push({point:box.getCenter(new Vector3()),kind:kind+'-center'});
    }
    const prepared=outlines.some(node=>node.geometry.hasAttribute('contourAlways'));
    for(const node of outlines)contours.push({node,mode:'outline',kind});
    for(const node of meshes){
      const mode=node.userData.category==='panel'?(prepared?null:'silhouette'):'hardware';
      if(mode)contours.push({node,mode,kind:mode==='hardware'?'hardware':kind});
    }
    const drawing=model.partDrawings?.get(group);
    if(!drawing)continue;
    const [x,y]=drawing.origin??[0,0],z=drawing.zOffset??0;
    for(const hole of drawing.holes){
      if(hole.entry?.length!==3||!hole.entry.every(Number.isFinite)||hole.uncertain?.length)continue;
      const direction=hole.direction?.length===3&&hole.direction.every(Number.isFinite)
        ?point.fromArray(hole.direction).transformDirection(group.matrixWorld).clone():null;
      const entry=new Vector3(x+hole.entry[0],y+hole.entry[1],z+hole.entry[2]).applyMatrix4(group.matrixWorld);
      holes.push({entry,direction});
    }
  }
  const result={contours,centers,holes};
  modelFeatures.set(model,result);
  return result;
}

function projectedContour({node,mode,kind},project,direction){
  const geometry=node.geometry;
  if(!geometry.getAttribute('position')?.count)return null;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const box=geometry.boundingBox;
  if(box.isEmpty())return null;
  const matrix=node.matrixWorld;
  const at=(x,y,z)=>project(new Vector3(x,y,z).applyMatrix4(matrix));
  const a=at(0,0,0),b=at(1,0,0),c=at(0,1,0),d=at(0,0,1);
  const coefficients=a.map((offset,i)=>[b[i]-offset,c[i]-offset,d[i]-offset,offset]);
  if(!coefficients.every(row=>row.every(Number.isFinite)))return null;
  const bounds=coefficients.slice(0,2).map(([x,y,z,offset])=>{
    const min=[x*box.min.x,y*box.min.y,z*box.min.z],max=[x*box.max.x,y*box.max.y,z*box.max.z];
    return [offset+min.reduce((sum,n,i)=>sum+Math.min(n,max[i]),0),offset+min.reduce((sum,n,i)=>sum+Math.max(n,max[i]),0)];
  });
  const normalAxis=direction.clone().applyMatrix3(new Matrix3().getNormalMatrix(matrix).transpose());
  return {geometry,mode,kind,coefficients,bounds,normalAxis};
}

function contourGeometry({geometry,mode}){
  if(mode==='outline')return geometry;
  const cache=mode==='hardware'?generatedContours:panelSilhouettes;
  if(!cache.has(geometry))cache.set(geometry,hardwareContours(geometry,30,{silhouettesOnly:mode==='silhouette'}));
  return cache.get(geometry);
}

export function registerAssemblyDimensionView(page,render,image,area,model,fontSize,{id=render.view,label,spatial=render.view.startsWith('iso')}={}){
  const preset=ASSEMBLY_VIEWS.find(view=>view.id===render.view);
  if(!dimensionEditScope(page)||!model||typeof render.project!=='function'||!preset)return;
  const direction=new Vector3(...preset.direction).normalize();
  const origin=render.project(new Vector3()),units=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)];
  const pixelsPerMm=Math.hypot(...units.map(axis=>render.project(axis)[0]-origin[0])),ratio=image.w/render.width;
  if(!point2(origin)||!Number.isFinite(pixelsPerMm)||pixelsPerMm<=0)return;
  const project=point=>{
    const xy=render.project(point).map((value,i)=>(value-origin[i])/pixelsPerMm);
    if(spatial)xy.push(direction.dot(point));
    return xy;
  };
  const view={id,label:label??preset.label,spatial,area:{x:area.x,y:area.y,w:area.w,h:area.h},image:{...image},
    origin:[image.x+origin[0]*ratio,image.y+origin[1]*ratio],scale:pixelsPerMm*ratio,fontSize};
  const fill=scene=>{
    const {centers,contours,holes}=assemblyFeatures(scene);
    view.snaps=centers.map(({point,kind})=>({point:project(point),kind}));
    for(const hole of holes)if(spatial||!hole.direction||Math.abs(direction.dot(hole.direction))>=.98)
      view.snaps.push({point:project(hole.entry),kind:'hole-center'});
    view.contours=contours.map(source=>projectedContour(source,project,direction)).filter(Boolean);
  };
  if(typeof model==='function')view.loadSnaps=()=>{
    const scene=model();
    try{fill(scene);}finally{scene.dispose();delete view.loadSnaps;}
  };
  else fill(model);
  (page.assemblyEditViews??=[]).push(view);
}

export function snapAssemblyPoint(view,point,tolerance,mode='all'){
  view.loadSnaps?.();
  const [x,y]=assemblyPageToView(view,point),limit=tolerance/view.scale,limit2=limit*limit;
  let vertex=null,vertexDistance=limit2,edge=null,edgeDistance=limit2,edgeEnds;
  const offerVertex=(u,v,depth)=>{
    const distance=(x-u)**2+(y-v)**2;
    if(distance<vertexDistance||vertex&&Math.abs(distance-vertexDistance)<1e-10&&depth>vertex[2]){
      vertexDistance=distance;vertex=view.spatial?[u,v,depth]:[u,v];
    }
  };
  const offerEdge=(a,b,kind)=>{
    if(mode==='all'||mode==='corner'){offerVertex(...a);offerVertex(...b);}
    if(mode!=='all'&&mode!==kind+'-edge')return;
    const dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
    if(length2<.000001)return;
    const t=Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy)/length2));
    const px=a[0]+dx*t,py=a[1]+dy*t,distance=(x-px)**2+(y-py)**2,depth=a[2]+(b[2]-a[2])*t;
    if(distance<edgeDistance||edge&&Math.abs(distance-edgeDistance)<1e-10&&depth>edge[2]){
      edgeDistance=distance;edge=view.spatial?[px,py,depth]:[px,py];edgeEnds=[a,b];
    }
  };
  for(const snap of view.snaps??[]){
    if(mode==='all'||mode===snap.kind)offerVertex(...(snap.point??snap));
  }
  // Vector detail views already carry their final contours in millimetres.
  for(const [a,b] of view.segments??[])offerEdge(a,b,'panel');
  for(const contour of view.contours??[]){
    if(mode!=='all'&&mode!=='corner'&&mode!==contour.kind+'-edge')continue;
    const [[left,right],[top,bottom]]=contour.bounds;
    if(x<left-limit||x>right+limit||y<top-limit||y>bottom+limit)continue;
    const geometry=contourGeometry(contour),positions=geometry.getAttribute('position');
    const flags=geometry.getAttribute('contourAlways');
    const normalA=geometry.getAttribute('contourNormalA'),normalB=geometry.getAttribute('contourNormalB');
    const {x:nx,y:ny,z:nz}=contour.normalAxis;
    const facing=(normal,i)=>nx*normal.getX(i)+ny*normal.getY(i)+nz*normal.getZ(i);
    const [[ux,uy,uz,uo],[vx,vy,vz,vo],d]=contour.coefficients;
    for(let i=0;i+1<positions.count;i+=2){
      // Match the orthographic contour shader. Smooth triangle seams facing
      // the same way are never targets, even when their vertices are nearby.
      if(flags&&normalA&&normalB&&flags.getX(i)<=.5&&facing(normalA,i)*facing(normalB,i)>0)continue;
      const ax=positions.getX(i),ay=positions.getY(i),az=positions.getZ(i);
      const bx=positions.getX(i+1),by=positions.getY(i+1),bz=positions.getZ(i+1);
      const u=uo+ux*ax+uy*ay+uz*az,v=vo+vx*ax+vy*ay+vz*az;
      const endX=uo+ux*bx+uy*by+uz*bz,endY=vo+vx*bx+vy*by+vz*bz;
      if(x<Math.min(u,endX)-limit||x>Math.max(u,endX)+limit||y<Math.min(v,endY)-limit||y>Math.max(v,endY)+limit)continue;
      offerEdge(d?[u,v,d[0]*ax+d[1]*ay+d[2]*az+d[3]]:[u,v],
        d?[endX,endY,d[0]*bx+d[1]*by+d[2]*bz+d[3]]:[endX,endY],contour.kind);
    }
  }
  if(!edge||vertexDistance<=edgeDistance&&(!view.spatial||vertexDistance<edgeDistance||vertex[2]>=edge[2]))return vertex;
  // Favour a corner only near its own edge. Another object's point must
  // not pull the cursor off the exact edge under it.
  if(vertex&&vertexDistance<=limit2*.16&&edgeEnds.some(p=>Math.hypot(p[0]-vertex[0],p[1]-vertex[1])<.01))return vertex;
  return edge;
}
