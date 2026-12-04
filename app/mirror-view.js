import * as THREE from '/vendor/three.module.js';
import {Reflector} from './vendor/Reflector.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {visibleInHierarchy} from './panel-visibility.js';
import {isMirrorMaterial,mirrorFinish} from './surface-materials.js';

// Extract the actual planar face triangles. This preserves cutouts, curved
// contours and drilling; a rectangular overlay would incorrectly fill them.
export function mirrorFaces(mesh){
  const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];if(!materials.some(isMirrorMaterial))return [];
  const geometry=mesh.geometry,p=geometry?.attributes.position;if(!p)return [];
  geometry.computeBoundingBox();const box=geometry.boundingBox,size=box.getSize(new THREE.Vector3()),sizes=size.toArray();
  const axis=sizes.indexOf(Math.min(...sizes)),other=sizes.filter((_,i)=>i!==axis);
  if(!other.every(s=>s>0)||sizes[axis]>Math.min(...other)*.2)return [];
  const index=geometry.index;
  const count=index?.count||p.count,faces=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),normal=new THREE.Vector3(),edge=new THREE.Vector3();
  const tolerance=Math.max(1e-6,sizes[axis]*.0001);
  for(const sign of [1,-1]){
    const n=new THREE.Vector3().setComponent(axis,sign),origin=box.getCenter(new THREE.Vector3());origin.setComponent(axis,(sign>0?box.max:box.min).getComponent(axis));
    const frame=new THREE.Matrix4().compose(origin,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),n),new THREE.Vector3(1,1,1)),inverse=frame.clone().invert(),byMaterial=new Map();
    for(let i=0;i+2<count;i+=3){
      const group=Array.isArray(mesh.material)?geometry.groups.find(g=>i>=g.start&&i<g.start+g.count):null;
      const material=materials[group?.materialIndex||0];if(!isMirrorMaterial(material))continue;
      a.fromBufferAttribute(p,index?index.getX(i):i);b.fromBufferAttribute(p,index?index.getX(i+1):i+1);c.fromBufferAttribute(p,index?index.getX(i+2):i+2);
      if([a,b,c].some(v=>Math.abs(v.getComponent(axis)-origin.getComponent(axis))>tolerance))continue;
      normal.subVectors(b,a).cross(edge.subVectors(c,a));if(normal.lengthSq()<1e-20||normal.normalize().dot(n)<.9999)continue;
      if(!byMaterial.has(material))byMaterial.set(material,[]);
      byMaterial.get(material).push(...a.applyMatrix4(inverse),...b.applyMatrix4(inverse),...c.applyMatrix4(inverse));
    }
    for(const [material,vertices]of byMaterial){
      const face=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));face.computeBoundingSphere();
      faces.push({source:mesh,material,geometry:face,frame,normal:n,origin});
    }
  }
  return faces;
}

// Two bounded reflection passes, only when the viewer requests a frame. Other
// mirrors use the studio environment; there are no recursive mirror renders.
export class MirrorView{
  constructor(root,{maxReflections=2,resolution=512}={}){
    this.root=root;this.limit=maxReflections;this.resolution=resolution;this.faces=[];this.materials=new Map();this.active=new Map();this.environment=null;
    root.traverse(mesh=>{
      if(!mesh.isMesh||mesh.userData.closedPanelReference)return;
      for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(isMirrorMaterial(m)&&!this.materials.has(m)){
        // Also supports previously serialized scenes, before the mirror finish.
        if(!m.userData.mirror){const finish=mirrorFinish(m.userData.bazisMaterial||m.name);m.color.set(finish.color);Object.assign(m,{metalness:1,roughness:.025,transparent:false,opacity:1,depthWrite:true});m.userData.mirror=true;m.needsUpdate=true;}
        this.materials.set(m,{envMap:m.envMap,envMapIntensity:m.envMapIntensity});
      }
      if(mesh.userData.category!=='edge'||mesh.userData.panelSurface)this.faces.push(...mirrorFaces(mesh));
    });
  }
  ensureEnvironment(renderer){
    if(this.environment||!this.materials.size)return;
    const room=new RoomEnvironment(),target=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
    room.add(new THREE.HemisphereLight(0xffffff,0xb7b9b2,2.6));
    const pmrem=new THREE.PMREMGenerator(renderer);
    try{new THREE.CubeCamera(.1,100,target).update(renderer,room);this.lighting=pmrem.fromCubemap(target.texture);this.environment=target;}
    catch(error){target.dispose();this.lighting?.dispose();this.lighting=null;throw error;}
    finally{pmrem.dispose();room.traverse(o=>{if(o.isInstancedMesh||o.isLight)o.dispose?.();});room.dispose();}
    // Own the filtered target explicitly: renderer-generated PMREM caches for
    // dynamic cube targets are not released by disposing the cube target alone.
    for(const m of this.materials.keys()){m.envMap=this.lighting.texture;m.envMapIntensity=1;m.needsUpdate=true;}
  }
  select(camera){
    this.root.updateWorldMatrix(true,true);camera.updateMatrixWorld();
    const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)),eye=new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld),candidates=[];
    for(const face of this.faces){
      if(!visibleInHierarchy(face.source)||face.material.visible===false)continue;
      const matrix=new THREE.Matrix4().multiplyMatrices(face.source.matrixWorld,face.frame),sphere=face.geometry.boundingSphere.clone().applyMatrix4(matrix);
      if(!frustum.intersectsSphere(sphere))continue;
      const normal=face.normal.clone().transformDirection(face.source.matrixWorld),origin=face.origin.clone().applyMatrix4(face.source.matrixWorld);
      if(eye.clone().sub(origin).dot(normal)<=0)continue;
      candidates.push({face,matrix,score:sphere.radius**2/Math.max(1e-10,eye.distanceToSquared(sphere.center))});
    }
    return candidates.sort((a,b)=>b.score-a.score).slice(0,this.limit);
  }
  update(renderer,scene,camera){
    if(!this.materials.size)return;
    this.ensureEnvironment(renderer);
    const selected=this.select(camera),keep=new Set(selected.map(item=>item.face));
    for(const [face,reflector]of this.active)if(!keep.has(face)){reflector.removeFromParent();reflector.dispose();this.active.delete(face);}
    for(const {face,matrix}of selected){
      let reflector=this.active.get(face);
      if(!reflector){
        reflector=new Reflector(face.geometry,{textureWidth:this.resolution,textureHeight:this.resolution,multisample:0,clipBias:0});
        reflector.userData.category='mirror-reflection';reflector.raycast=()=>{};reflector.matrixAutoUpdate=false;reflector.renderOrder=.5;
        reflector.material.polygonOffset=true;reflector.material.polygonOffsetFactor=-1;reflector.material.polygonOffsetUnits=-2;
        // Reflector's default overlay blend is replaced by a physical tint.
        reflector.material.fragmentShader=reflector.material.fragmentShader.replace('blendOverlay( base.rgb, color )','base.rgb * color');
        reflector.capture=reflector.onBeforeRender.bind(reflector);reflector.onBeforeRender=()=>{};
        this.active.set(face,reflector);scene.add(reflector);
      }
      reflector.matrix.copy(matrix);reflector.updateMatrixWorld(true);reflector.material.uniforms.color.value.copy(face.material.color);reflector.visible=false;
    }
    const background=scene.background;
    try{
      if(!background)scene.background=this.environment.texture;
      for(const {face}of selected){
        const reflector=this.active.get(face),visible=face.source.visible;face.source.visible=false;
        try{reflector.capture(renderer,scene,camera);}finally{face.source.visible=visible;reflector.visible=false;}
      }
    }finally{scene.background=background;for(const reflector of this.active.values())reflector.visible=true;}
  }
  dispose(){
    for(const r of this.active.values()){r.removeFromParent();r.dispose();}this.active.clear();
    for(const face of this.faces)face.geometry.dispose();this.faces=[];
    for(const [m,original]of this.materials){m.envMap=original.envMap;m.envMapIntensity=original.envMapIntensity;m.needsUpdate=true;}
    this.materials.clear();this.lighting?.dispose();this.lighting=null;this.environment?.dispose();this.environment=null;
  }
}
