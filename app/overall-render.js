import * as THREE from '/vendor/three.module.js';
import {XRayView} from './xray-view.js';
import {OVERALL_VIEWS,projectOverallBox} from './overall-data.js';

// Keep occluded contours in gray so a side panel cannot cover the cabinet.
// This graph owns the generated contours; model geometry remains shared.
export async function renderOverallViews(model,{xray=true,cancelled=()=>false,onProgress=()=>{}}={}){
  let renderer,lines;
  try{
    renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setPixelRatio(2);renderer.setClearColor(0xffffff,1);
    lines=new XRayView(model.root);lines.hidden.visible=xray;lines.hardwareHidden.visible=xray;
    lines.depth.polygonOffsetFactor=0;lines.depth.polygonOffsetUnits=2;
    lines.visible.color.set('#111111');lines.hardwareVisible.color.set('#111111');
    const result={},center=model.visualBounds.getCenter(new THREE.Vector3()),span=Math.max(...model.visualBounds.getSize(new THREE.Vector3()),1);
    for(const [id,view] of Object.entries(OVERALL_VIEWS)){
      onProgress(view.name);await new Promise(resolve=>setTimeout(resolve,0));if(cancelled())return null;
      const box=projectOverallBox(model.visualBounds,view),width=720,height=520;
      const scale=Math.min((width-32)/Math.max(box.width,1),(height-32)/Math.max(box.height,1));
      const camera=new THREE.OrthographicCamera(-width/scale/2,width/scale/2,height/scale/2,-height/scale/2,span*.01,span*5);
      camera.position.copy(center).addScaledVector(new THREE.Vector3(...view.direction),span*2);
      camera.up.fromArray(view.up);camera.lookAt(center);camera.updateMatrixWorld(true);
      renderer.setSize(width,height,false);lines.render(renderer,model.root,camera);
      result[id]={image:renderer.domElement.toDataURL('image/png'),width,height,scale,centerX:(box.left+box.right)/2,centerY:(box.bottom+box.top)/2};
    }
    return result;
  }finally{lines?.dispose();renderer?.dispose();renderer?.forceContextLoss();}
}
