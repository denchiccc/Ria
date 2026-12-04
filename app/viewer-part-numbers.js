import * as THREE from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';

const tileWidth=160,tileHeight=56,atlasSize=1024;
const columns=Math.floor(atlasSize/tileWidth),pageSize=columns*Math.floor(atlasSize/tileHeight);
const anchorOffsets=[.5,.25,.75,.12,.88];

function planarFaces(geometry){
  const positions=geometry.getAttribute('position'),index=geometry.index;
  const a=new THREE.Vector3(),b=a.clone(),c=a.clone(),normal=a.clone(),direction=a.clone();
  const faces=new Map();
  for(let i=0;i+2<(index?.count??positions.count);i+=3){
    a.fromBufferAttribute(positions,index?index.getX(i):i);
    b.fromBufferAttribute(positions,index?index.getX(i+1):i+1);
    c.fromBufferAttribute(positions,index?index.getX(i+2):i+2);
    normal.subVectors(b,a).cross(direction.subVectors(c,a));
    const area=normal.length()/2;
    if(area<1e-8)continue;
    normal.divideScalar(2*area);
    const depth=normal.dot(a);
    const key=[normal.x,normal.y,normal.z].map(x=>Math.round(x*10000)).join('/')+'/'+Math.round(depth*100);
    let face=faces.get(key);
    if(!face){
      const up=Math.abs(normal.y)>.9?new THREE.Vector3(0,0,-1):new THREE.Vector3(0,1,0);
      up.addScaledVector(normal,-up.dot(normal)).normalize();
      const right=new THREE.Vector3().crossVectors(up,normal);
      face={normal:normal.clone(),up,right,depth,area:0,triangles:[],minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
      faces.set(key,face);
    }
    face.area+=area;
    const {right,up}=face;
    const points=[[right.dot(a),up.dot(a)],[right.dot(b),up.dot(b)],[right.dot(c),up.dot(c)]];
    const minX=Math.min(points[0][0],points[1][0],points[2][0]),maxX=Math.max(points[0][0],points[1][0],points[2][0]);
    const minY=Math.min(points[0][1],points[1][1],points[2][1]),maxY=Math.max(points[0][1],points[1][1],points[2][1]);
    face.minX=Math.min(face.minX,minX);face.maxX=Math.max(face.maxX,maxX);
    face.minY=Math.min(face.minY,minY);face.maxY=Math.max(face.maxY,maxY);
    face.triangles.push({points,minX,maxX,minY,maxY});
  }
  return [...faces.values()].sort((a,b)=>b.area-a.area);
}

function clip(points,axis,edge,sign){
  const output=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],da=(a[axis]-edge)*sign,db=(b[axis]-edge)*sign;
    if(da>=0)output.push(a);
    if((da>=0)!==(db>=0)){
      const fraction=da/(da-db);
      output.push([a[0]+fraction*(b[0]-a[0]),a[1]+fraction*(b[1]-a[1])]);
    }
  }
  return output;
}

// A label rectangle must lie on the actual face, including its contour and
// holes. Coverage by planar triangles also handles rounded and notched parts.
function covered(face,x,y,width,height){
  const left=x-width/2,right=x+width/2,bottom=y-height/2,top=y+height/2;
  let area=0;
  for(const tri of face.triangles){
    if(tri.maxX<=left||tri.minX>=right||tri.maxY<=bottom||tri.minY>=top)continue;
    const points=clip(clip(clip(clip(tri.points,0,left,1),0,right,-1),1,bottom,1),1,top,-1);
    for(let i=1;i+1<points.length;i++){
      const [a,b,c]=[points[0],points[i],points[i+1]];
      area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;
    }
  }
  return area>=width*height*(1-1e-5);
}

function stampOnFace(face,aspect){
  const {right,up,normal,depth,minX,maxX,minY,maxY}=face;
  const availableWidth=maxX-minX,availableHeight=maxY-minY;
  const idealHeight=Math.min(50,availableWidth*.76/aspect,availableHeight*.29);
  for(const scale of [1,.7,.47]){
    const height=idealHeight*scale,width=height*aspect;
    if(height<.35||width*height>face.area)continue;
    for(const fy of anchorOffsets)for(const fx of anchorOffsets){
      const x=minX+availableWidth*fx,y=minY+availableHeight*fy;
      // Leave a small perimeter so the border never touches a cut or a hole.
      if(!covered(face,x,y,width*1.1,height*1.1))continue;
      const point=normal.clone().multiplyScalar(depth+.02).addScaledVector(right,x).addScaledVector(up,y);
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([horizontal,vertical])=>
        point.clone().addScaledVector(right,horizontal*width/2).addScaledVector(up,vertical*height/2));
      return {normal,corners};
    }
  }
  return null;
}

// Faces and positions are chosen once from model-space geometry. Each side has
// its own outward winding so its text reads normally from that side.
export function partNumberFaces(meshes,aspect,cache=new WeakMap()){
  const candidates=meshes.flatMap(source=>{
    const {geometry}=source;
    if(!cache.has(geometry))cache.set(geometry,planarFaces(geometry));
    return cache.get(geometry).slice(0,8).map(face=>({face,source}));
  }).sort((a,b)=>b.face.area-a.face.area);
  let front;
  for(const {face,source} of candidates){
    if(front&&face.normal.dot(front.normal)>-.999)continue;
    const stamp=stampOnFace(face,aspect);
    if(!stamp)continue;
    const entry={...stamp,source};
    if(front)return [front,entry];
    front=entry;
  }
  return front?[front]:[];
}

function panelSurfaces(parts,meshes){
  const result=new Map(parts.map(({node})=>[node,[]]));
  for(const mesh of meshes){
    if(!mesh.isMesh||!mesh.geometry?.getAttribute('position')?.count||mesh.userData.category!=='panel'&&!mesh.userData.panelSurface)continue;
    for(let node=mesh.parent;node;node=node.parent){
      if(result.has(node)){result.get(node).push(mesh);break;}
      if(['part','hardware','object'].includes(node.userData.category))break;
    }
  }
  return result;
}

function makeAtlas(document,parts){
  const canvas=document.createElement('canvas');
  canvas.width=columns*tileWidth;canvas.height=Math.ceil(parts.length/columns)*tileHeight;
  const context=canvas.getContext('2d');
  context.font='650 31px Inter, system-ui, sans-serif';
  context.textAlign='center';context.textBaseline='middle';
  const cells=new Map();
  for(const {number} of parts){
    if(cells.has(number))continue;
    const i=cells.size,label=String(number);
    const width=Math.min(tileWidth-8,Math.ceil(context.measureText(label).width)+20),height=tileHeight-8;
    const x=i%columns*tileWidth+4,y=Math.floor(i/columns)*tileHeight+4;
    context.fillStyle='#fffffff2';context.strokeStyle='#729085';context.lineWidth=2;
    context.beginPath();context.roundRect(x+1,y+1,width-2,height-2,8);context.fill();context.stroke();
    context.fillStyle='#173b30';context.fillText(label,x+width/2,y+height/2,width-12);
    cells.set(number,{aspect:width/height,uv:[x/canvas.width,1-(y+height)/canvas.height,(x+width)/canvas.width,1-y/canvas.height]});
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return {cells,texture};
}

function makeBatch(entries,texture){
  const positions=new THREE.BufferAttribute(new Float32Array(entries.length*12),3).setUsage(THREE.DynamicDrawUsage);
  const uv=[],indices=[];
  entries.forEach(({uv:[left,bottom,right,top]},i)=>{
    uv.push(left,bottom,right,bottom,right,top,left,top);
    const v=i*4;indices.push(v,v+1,v+2,v,v+2,v+3);
  });
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',positions);
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const material=new THREE.MeshBasicMaterial({map:texture,alphaTest:.5,toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  return {mesh,entries,positions};
}

export class ViewerPartNumbers {
  constructor({document=globalThis.document,invalidate=()=>{}}={}){
    this.document=document;this.window=document?.defaultView;this.invalidate=invalidate;
    this.scene=new THREE.Scene();
    this.batches=[];
    this.point=new THREE.Vector3();
    this.enabled=false;
  }

  setModel(parts,meshes){
    this.reset();
    this.pending=this.build(parts.filter(part=>part.number),meshes);
  }

  *build(parts,meshes){
    const byPart=panelSurfaces(parts,meshes),cache=new WeakMap();
    for(let offset=0;offset<parts.length;offset+=pageSize){
      const page=parts.slice(offset,offset+pageSize),{texture,cells}=makeAtlas(this.document,page);
      let retained=false;
      try{
        const entries=[];
        for(const {node,number} of page){
          const all=byPart.get(node),reference=all.find(mesh=>mesh.userData.closedPanelReference);
          const cell=cells.get(number);
          for(const entry of partNumberFaces(reference?[reference]:all,cell.aspect,cache)){
            entries.push({...entry,uv:cell.uv,world:new THREE.Matrix4(),visible:false});
          }
          yield;
        }
        if(entries.length){
          const batch=makeBatch(entries,texture);
          this.scene.add(batch.mesh);this.batches.push(batch);
          retained=true;
          this.invalidate();
        }
      }finally{
        if(!retained)texture.dispose();
      }
      yield;
    }
  }

  setEnabled(enabled){
    this.enabled=enabled;
    if(enabled)this.scheduleBuild();
    else this.cancelFrame();
    this.invalidate();
  }

  scheduleBuild(){
    if(!this.window||!this.pending||this.frame!=null)return;
    this.frame=this.window.requestAnimationFrame(()=>{
      this.frame=null;
      const deadline=this.window.performance.now()+4;
      do{
        if(this.pending.next().done){this.pending=null;return;}
      }while(this.window.performance.now()<deadline);
      if(this.enabled)this.scheduleBuild();
    });
  }

  render(renderer,camera,{xray=false}={}){
    if(!this.enabled||!this.batches.length)return;
    for(const {entries,positions,mesh} of this.batches){
      mesh.material.depthTest=!xray;
      let changed=false;
      entries.forEach((entry,index)=>{
        const {source,corners,world}=entry,visible=visibleInHierarchy(source);
        if(visible===entry.visible&&(!visible||world.equals(source.matrixWorld)))return;
        entry.visible=visible;world.copy(source.matrixWorld);
        for(let i=0;i<4;i++){
          if(visible)this.point.copy(corners[i]).applyMatrix4(world);
          else this.point.set(0,0,0);
          positions.setXYZ(index*4+i,this.point.x,this.point.y,this.point.z);
        }
        changed=true;
      });
      if(changed)positions.needsUpdate=true;
    }
    const autoClear=renderer.autoClear;
    try{renderer.autoClear=false;renderer.render(this.scene,camera);}
    finally{renderer.autoClear=autoClear;}
  }

  cancelFrame(){
    if(this.frame!=null)this.window.cancelAnimationFrame(this.frame);
    this.frame=null;
  }

  reset(){
    this.cancelFrame();
    this.pending?.return();this.pending=null;
    for(const {mesh} of this.batches){mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();}
    this.scene.clear();this.batches=[];
    this.enabled=false;
  }
}
