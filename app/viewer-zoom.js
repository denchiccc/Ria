import * as THREE from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';
import {surfaceDistance} from './surface-distance.js';

// Focus at the depth of the visible surface without turning or moving the camera.
// OrbitControls then zooms toward the pointer on that plane, not the model centre.
export function focusZoomSurface(camera,controls,objects,point=new THREE.Vector2()) {
  camera.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();ray.setFromCamera(point,camera);
  const visible=objects.filter(o=>o.isMesh&&visibleInHierarchy(o));
  visible.forEach(o=>o.updateWorldMatrix(true,false));
  const hit=ray.intersectObjects(visible,false)[0];if(!hit)return false;
  const forward=camera.getWorldDirection(new THREE.Vector3()),depth=hit.point.clone().sub(camera.position).dot(forward);
  if(depth<=0||depth>controls.maxDistance)return false;
  controls.target.copy(camera.position).addScaledVector(forward,Math.max(depth,controls.minDistance));
  controls.update();return true;
}

export class ViewerZoom {
  constructor(camera,controls,canvas,objects,invalidate) {
    this.camera=camera;this.controls=controls;this.canvas=canvas;this.objects=objects;this.invalidate=invalidate;
    controls.minDistance=.5;controls.zoomSpeed=1.5;controls.zoomToCursor=true;
    this.pointers=new Map();
    this.wheel=e=>{if(controls.enabled&&controls.enableZoom)this.focus(e.clientX,e.clientY);};
    this.down=e=>{
      if(e.pointerType!=='touch')return;
      // Keep the existing centred pinch gesture. This also avoids mixing page
      // coordinates from OrbitControls touch handling with a scrolled viewport.
      controls.zoomToCursor=false;
      this.pointers.set(e.pointerId,[e.clientX,e.clientY]);
      if(this.pointers.size===2&&controls.enabled&&controls.enableZoom){const p=[...this.pointers.values()];this.focus((p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2);}
    };
    this.move=e=>{if(this.pointers.has(e.pointerId))this.pointers.set(e.pointerId,[e.clientX,e.clientY]);};
    this.up=e=>{this.pointers.delete(e.pointerId);if(!this.pointers.size)controls.zoomToCursor=true;};
    canvas.addEventListener('wheel',this.wheel,{capture:true,passive:true});
    canvas.addEventListener('pointerdown',this.down,true);canvas.addEventListener('pointermove',this.move,true);
    canvas.addEventListener('pointerup',this.up,true);canvas.addEventListener('pointercancel',this.up,true);canvas.addEventListener('lostpointercapture',this.up,true);
  }
  focus(x,y) {
    const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const point=new THREE.Vector2(x===undefined?0:(x-r.left)/r.width*2-1,y===undefined?0:1-(y-r.top)/r.height*2);
    focusZoomSurface(this.camera,this.controls,this.objects(),point);this.syncClipping();
  }
  setCamera(camera) {
    this.camera=camera;this.controls.object=camera;
    this.pointers.clear();this.controls.zoomToCursor=true;
  }
  step(factor) {
    if(!Number.isFinite(factor)||factor<=0)return;
    if(this.camera.isOrthographicCamera){
      this.focus();
      const minimum=Math.max(Number.EPSILON,this.controls.minZoom),maximum=this.controls.maxZoom;
      this.camera.zoom=THREE.MathUtils.clamp(this.camera.zoom/factor,minimum,maximum);
      this.camera.updateProjectionMatrix();this.controls.update();this.syncClipping();this.invalidate();return;
    }
    this.focus();const offset=this.camera.position.clone().sub(this.controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length()*factor,this.controls.minDistance,this.controls.maxDistance));
    this.camera.position.copy(this.controls.target).add(offset);this.controls.update();this.syncClipping();this.invalidate();
  }
  syncClipping() {
    // A fixed 2 mm near plane loses millimetre depth precision when viewing a
    // whole cabinet. Keep close-up zoom, but use the available empty distance
    // in front of the camera to distinguish blind holes from the outer face.
    let near=THREE.MathUtils.clamp(this.camera.position.distanceTo(this.controls.target)*.01,.005,200);
    const bounds=new THREE.Box3();
    for(const mesh of this.objects()){
      if(!mesh.isMesh||!visibleInHierarchy(mesh))continue;
      mesh.updateWorldMatrix(true,false);
      if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
      bounds.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
      if(bounds.distanceToPoint(this.camera.position)>=near*4)continue;
      near=Math.min(near,surfaceDistance(mesh,this.camera.position,near*4)*.25);
    }
    near=THREE.MathUtils.clamp(near,.005,200);
    if(Math.abs(this.camera.near-near)>1e-8){this.camera.near=near;this.camera.updateProjectionMatrix();}
  }
  dispose() {
    this.canvas.removeEventListener('wheel',this.wheel,true);this.canvas.removeEventListener('pointerdown',this.down,true);this.canvas.removeEventListener('pointermove',this.move,true);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])this.canvas.removeEventListener(event,this.up,true);this.pointers.clear();
  }
}
