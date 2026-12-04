import * as THREE from '/vendor/three.module.js';
import {XRayView} from './xray-view.js';

import {ASSEMBLY_VIEWS} from './assembly-views.js';
import {normalizeDocumentLineStyle,applyDocumentLineStyle} from './document-line-style.js';
import {configureContourMaterial} from './hardware-contours.js';
export function applyDocumentRenderStyle(lines,style){
  applyDocumentLineStyle(lines,style);
  // Small installed fittings are mostly occluded. At print scale the pale
  // panel line color made screw shafts look absent, although their geometry
  // survived in the detached scene. Retain the chosen hue with more contrast
  // for fitting contours; the actual depth classification stays unchanged.
  if(!lines.documentHardwareStyle){
    const hidden=configureContourMaterial(lines.hardwareHidden.clone()),visible=configureContourMaterial(lines.hardwareVisible.clone());
    lines.documentHardwareStyle={hidden,visible};
    for(const entry of lines.entries??[])if(['hardware','object'].includes(entry.source.userData.category)){
      if(entry.object.material===lines.hardwareHidden)entry.object.material=hidden;
      else if(entry.object.material===lines.hardwareVisible)entry.object.material=visible;
    }
  }
  lines.documentHardwareStyle.hidden.color.copy(lines.hardwareHidden.color).multiplyScalar(style?.factoryTemplate==='production-bazis'?1:.58);
  lines.documentHardwareStyle.visible.color.copy(lines.hardwareVisible.color);
  lines.documentHardwareStyle.hidden.opacity=1;lines.documentHardwareStyle.visible.opacity=1;
}
const disposeLines=lines=>{lines?.documentHardwareStyle?.hidden.dispose();lines?.documentHardwareStyle?.visible.dispose();lines?.dispose();};
// One renderer per generation, reused for every module rather than one WebGL
// context per page. Projection metadata keeps PDF labels aligned with the image.
export class DocumentRenderer{
  constructor({drawingStyle,pixelRatio=1.5}={}){this.setDrawingStyle(drawingStyle);this.pixelRatio=Number.isFinite(pixelRatio)&&pixelRatio>0?pixelRatio:1.5;this.renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});this.renderer.setPixelRatio(this.pixelRatio);this.renderer.setClearColor(0xffffff,1);}
  setDrawingStyle(style){this.drawingStyle=normalizeDocumentLineStyle(style);}
  render(model,view='iso',{width=1100,height=650,padding,pixelRatio=this.pixelRatio,hideHidden=false,previewScene}={}){
    const preset=ASSEMBLY_VIEWS.find(v=>v.id===view);
    const box=model.visualBounds;if(box.isEmpty())throw Error('У выбранного модуля нет геометрии.');
    const center=box.getCenter(new THREE.Vector3()),span=Math.max(...box.getSize(new THREE.Vector3()),1),dir=new THREE.Vector3(...preset.direction).normalize();
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,span*6);
    camera.position.copy(center).addScaledVector(dir,span*3);camera.up.set(...(preset.up||[0,1,0]));camera.lookAt(center);camera.updateMatrixWorld(true);
    const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new THREE.Vector3(x,y,z));
    const local=corners.map(p=>p.clone().applyMatrix4(camera.matrixWorldInverse));
    const w=Math.max(...local.map(p=>p.x))-Math.min(...local.map(p=>p.x)),h=Math.max(...local.map(p=>p.y))-Math.min(...local.map(p=>p.y));
    // Existing callers retain the original 75 / 52.5 pixel fitting margins.
    // A production sheet may use its actual printed viewport and a small
    // explicit padding, keeping a one-pixel visible line at a known pt weight.
    const px=Number.isFinite(padding)?Math.max(0,padding):Number.isFinite(padding?.x)?Math.max(0,padding.x):75,py=Number.isFinite(padding)?Math.max(0,padding):Number.isFinite(padding?.y)?Math.max(0,padding.y):52.5;
    const scale=Math.min(Math.max(1,width-px*2)/Math.max(w,1),Math.max(1,height-py*2)/Math.max(h,1));
    camera.left=-width/scale/2;camera.right=width/scale/2;camera.top=height/scale/2;camera.bottom=-height/scale/2;camera.updateProjectionMatrix();
    const project=p=>{const q=p.clone().project(camera);return [(q.x+1)*width/2,(1-q.y)*height/2];};
    const detail=previewScene?{
      scene:previewScene,style:this.drawingStyle,width,height,pixelRatio,
      render:(renderer,scene,region)=>{
        const cropped=camera.clone();
        cropped.setViewOffset(width,height,region.x,region.y,region.w,region.h);
        return renderer.renderImage(scene,cropped,region.width,region.height,1.5,hideHidden);
      }
    }:null;
    const image=this.renderImage(model,camera,width,height,pixelRatio,hideHidden);
    return {image,width,height,view,box:model.bounds,worldToDrawing:model.worldToDrawing,project,detail,
      markers:model.markers.map(m=>({...m,xy:project(m.point),originalXY:project(m.original)}))};
  }
  renderImage(model,camera,width,height,pixelRatio,hideHidden){
    if(this.model!==model){disposeLines(this.lines);this.lines=new XRayView(model.root);this.model=model;}
    const lines=this.lines;
    applyDocumentRenderStyle(lines,this.drawingStyle);
    // The reference's overall perspective has opaque fronts. Suppress only
    // the already classified hidden passes, retaining the original depth
    // occluders and every visible contour; the next view restores the passes.
    for(const material of [lines.hidden,lines.hardwareHidden,lines.documentHardwareStyle?.hidden])if(material)material.visible=!hideHidden;
    this.renderer.setPixelRatio(Number.isFinite(pixelRatio)&&pixelRatio>0?pixelRatio:this.pixelRatio);
    this.renderer.setSize(width,height,false);
    lines.render(this.renderer,model.root,camera);
    return this.renderer.domElement.toDataURL('image/png');
  }
  dispose(){disposeLines(this.lines);this.lines=null;this.model=null;this.renderer.dispose();this.renderer.forceContextLoss();}
}
