import * as THREE from '/vendor/three.module.js';
import { visibleInHierarchy } from './panel-visibility.js';
import { hardwareContours, hardwareContourMaterial } from './hardware-contours.js';
import {HardwareBatches} from './hardware-batches.js';

// WebGL native lines clamp to one physical pixel. Supersampling makes them
// subpixel on 1x displays without changing their depth or losing silhouettes.
// Already dense/large displays retain their current budget; no camera reset.
export function configureViewPixelRatio(renderer,xray,deviceRatio=globalThis.devicePixelRatio||1){
  const base=Math.min(deviceRatio,2),size=renderer.getSize(new THREE.Vector2());
  const extra=Math.min(1.5,Math.sqrt(4_000_000/Math.max(1,size.x*size.y)));
  const ratio=xray?Math.max(base,extra):base;
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
}

// A separate render graph borrows geometry only. Picking, materials, textures,
// visibility and assembly export continue to use the original model unchanged.
export class XRayView {
  constructor(root) {
    this.root=root;this.scene=new THREE.Scene();this.entries=[];this.extras=new Map();this.generated=new Map();this.silhouettes=new Map();
    this.depth=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
    // Curved silhouettes graze their own triangles: allow a few raster pixels
    // of slope-scaled depth tolerance without shifting any panel occluders.
    this.hardwareDepth=this.depth.clone();this.hardwareDepth.polygonOffsetFactor=4;
    const lineStyle={transparent:true,opacity:.94,depthWrite:false,toneMapped:false};
    this.hidden=new THREE.LineBasicMaterial({...lineStyle,color:0x999999,depthFunc:THREE.GreaterDepth});
    this.visible=new THREE.LineBasicMaterial({...lineStyle,color:0x111111,depthFunc:THREE.LessEqualDepth});
    this.hardwareHidden=hardwareContourMaterial({...lineStyle,color:0x999999,depthFunc:THREE.GreaterDepth});
    this.hardwareVisible=hardwareContourMaterial({...lineStyle,color:0x111111,depthFunc:THREE.LessEqualDepth});
    const preparedContours=new Map();
    root.traverse(o=>{if(o.isLine&&o.userData.category==='outline'&&o.geometry.attributes.contourAlways){
      const owner=o.parent.isMesh?o.parent.parent:o.parent;
      preparedContours.set(owner,!!preparedContours.get(owner)||o.geometry.attributes.contourAlways.array.some(v=>v===0));
    }});
    root.traverse(source=>{
      if(source.userData.category==='selection-highlight')return;
      if(source.isMesh && ['panel','edge','hardware','object'].includes(source.userData.category)){
        const curved=['hardware','object'].includes(source.userData.category);
        let silhouette=null;
        if(!curved&&source.userData.category==='panel'&&!preparedContours.has(source.parent)){
          if(!this.silhouettes.has(source.geometry)){
            const g=hardwareContours(source.geometry,30,{silhouettesOnly:true});
            if(g.attributes.position.count)this.silhouettes.set(source.geometry,g);
            else{g.dispose();this.silhouettes.set(source.geometry,null);}
          }
          silhouette=this.silhouettes.get(source.geometry);
        }
        this.add(source,new THREE.Mesh(source.geometry,curved||silhouette||preparedContours.get(source.parent)?this.hardwareDepth:this.depth),0);
        // Preserved fitting meshes have no feature lines in the regular view.
        if(curved){
          if(!this.generated.has(source.geometry))this.generated.set(source.geometry,hardwareContours(source.geometry));
          this.addLines(source,this.generated.get(source.geometry),false,true);
        }
        if(silhouette)this.addLines(source,silhouette,false,true);
      }else if(source.isLine && source.userData.category==='outline')this.addLines(source,source.geometry,true,!!source.geometry.attributes.contourAlways);
    });
  }
  add(source,object,order,ignoreOwnVisibility=false){
    object.matrixAutoUpdate=false;object.renderOrder=order;object.raycast=()=>{};
    this.scene.add(object);this.entries.push({source,object,ignoreOwnVisibility});return object;
  }
  addLines(source,geometry,ignoreOwnVisibility=false,hardware=false){
    this.add(source,new THREE.LineSegments(geometry,hardware?this.hardwareHidden:this.hidden),1,ignoreOwnVisibility);
    this.add(source,new THREE.LineSegments(geometry,hardware?this.hardwareVisible:this.visible),2,ignoreOwnVisibility);
  }
  sync(sourceScene,extraObjects=[]){
    sourceScene.updateMatrixWorld(true);
    for(const {source,object,ignoreOwnVisibility} of this.entries){
      object.visible=visibleInHierarchy(ignoreOwnVisibility?source.parent:source);
      object.matrix.copy(source.matrixWorld);
    }
    // Selection overlays can appear/disappear while the mode is active. Helpers
    // and the optional ground grid retain their existing appearance and toggles.
    const extras=new Set(extraObjects.filter(Boolean));
    sourceScene.traverse(o=>{
      if(o.userData.category==='selection-highlight'||o.isBoxHelper||o.isLine && o.userData.category!=='outline')extras.add(o);
    });
    for(const [source,object] of this.extras)if(!extras.has(source)){object.removeFromParent();this.extras.delete(source);}
    for(const source of extras){
      if(!source.geometry || !source.material)continue;
      if(!this.extras.has(source)){
        const object=source.isMesh?new THREE.Mesh(source.geometry,source.material):source.isLineSegments?new THREE.LineSegments(source.geometry,source.material):new THREE.Line(source.geometry,source.material);
        object.matrixAutoUpdate=false;object.renderOrder=3;this.scene.add(object);this.extras.set(source,object);
      }
      const object=this.extras.get(source);object.visible=visibleInHierarchy(source);object.matrix.copy(source.matrixWorld);
    }
  }
  render(renderer,sourceScene,camera,extraObjects=[]){
    this.sync(sourceScene,extraObjects);
    this.batches??=new HardwareBatches(this.scene,{eligible:o=>o.isMesh&&o.renderOrder===0});
    this.batches.render(this.scene,camera,1,()=>renderer.render(this.scene,camera),{lod:false});
  }
  dispose(){
    this.batches?.dispose();
    this.scene.clear();this.entries=[];this.extras.clear();
    for(const geometry of this.generated.values())geometry.dispose();this.generated.clear();
    for(const geometry of this.silhouettes.values())geometry?.dispose();this.silhouettes.clear();
    this.depth.dispose();this.hidden.dispose();this.visible.dispose();
    this.hardwareDepth.dispose();
    this.hardwareHidden.dispose();this.hardwareVisible.dispose();
  }
}


