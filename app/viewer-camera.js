import * as THREE from '/vendor/three.module.js';

export const VIEW_PRESETS=Object.freeze({
  iso:Object.freeze({label:'Перспектива',projection:'perspective',direction:[1.5,.8,2.6],up:[0,1,0]}),
  front:Object.freeze({label:'Вид спереди',projection:'orthographic',direction:[0,0,1],up:[0,1,0]}),
  side:Object.freeze({label:'Вид слева',projection:'orthographic',direction:[-1,0,0],up:[0,1,0]}),
  top:Object.freeze({label:'Вид сверху',projection:'orthographic',direction:[0,1,0],up:[0,0,-1]}),
  rear:Object.freeze({label:'Вид сзади',projection:'orthographic',direction:[0,0,-1],up:[0,1,0]}),
  right:Object.freeze({label:'Вид справа',projection:'orthographic',direction:[1,0,0],up:[0,1,0]}),
  bottom:Object.freeze({label:'Вид снизу',projection:'orthographic',direction:[0,-1,0],up:[0,0,1]}),
  isometric:Object.freeze({label:'Изометрия',projection:'orthographic',direction:[1,1,1],up:[0,1,0]}),
});

const finiteVector=value=>value?.isVector3?value.clone():Array.isArray(value)&&value.length===3?new THREE.Vector3(...value):null;
const valid=v=>v&&[v.x,v.y,v.z].every(Number.isFinite)&&v.lengthSq()>1e-20;
const aspectFor=camera=>Number.isFinite(camera.aspect)&&camera.aspect>0?camera.aspect:
  camera.isOrthographicCamera&&(camera.right-camera.left)>0&&(camera.top-camera.bottom)>0?(camera.right-camera.left)/(camera.top-camera.bottom):1;

// Update the drawing surface without fitting again, changing the orbit centre,
// or losing an orthographic user's zoom. The vertical world span stays fixed.
export function resizeViewerCamera(camera,aspect){
  if(!Number.isFinite(aspect)||aspect<=0)return false;
  if(camera.isOrthographicCamera){
    const center=(camera.left+camera.right)/2,halfHeight=(camera.top-camera.bottom)/2,halfWidth=halfHeight*aspect;
    if(![center,halfHeight,halfWidth,center-halfWidth,center+halfWidth].every(Number.isFinite)||halfHeight<=0)return false;
    camera.left=center-halfWidth;camera.right=center+halfWidth;
  }
  camera.aspect=aspect;
  camera.updateProjectionMatrix();return true;
}

// A shared fit for the whole model and for focused parts. Perspective keeps
// the existing sphere/FOV fit; orthographic uses projected box corners so the
// scale is independent of depth and all three isometric axes foreshorten equally.
export function fitViewerCamera(camera,controls,bounds,{direction,up,padding=1.15,minRadius=0}={}){
  if(!bounds?.isBox3||bounds.isEmpty()||![...bounds.min,...bounds.max].every(Number.isFinite))return false;
  if(!Number.isFinite(padding)||padding<=0||!Number.isFinite(minRadius)||minRadius<0)return false;
  const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  const radius=Math.max(size.length()/2,minRadius,.5),aspect=aspectFor(camera);
  if(![...center,...size,radius,aspect].every(Number.isFinite))return false;
  let outward=finiteVector(direction)??camera.position.clone().sub(controls.target);
  if(!valid(outward))outward=new THREE.Vector3(...VIEW_PRESETS.iso.direction);
  outward.normalize();
  let cameraUp=finiteVector(up)??camera.up.clone();
  if(!valid(cameraUp))cameraUp=new THREE.Vector3(0,1,0);cameraUp.normalize();
  if(Math.abs(cameraUp.dot(outward))>1-1e-10)cameraUp=Math.abs(outward.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,-1);
  const right=cameraUp.clone().cross(outward).normalize(),vertical=outward.clone().cross(right).normalize();
  let distance;
  if(camera.isOrthographicCamera){
    let halfWidth=0,halfHeight=0;
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      const point=new THREE.Vector3(x,y,z).sub(center);
      halfWidth=Math.max(halfWidth,Math.abs(point.dot(right)));halfHeight=Math.max(halfHeight,Math.abs(point.dot(vertical)));
    }
    const halfSpan=Math.max(halfHeight,halfWidth/aspect,minRadius,.5)*padding;
    if(!Number.isFinite(halfSpan)||!Number.isFinite(halfSpan*aspect))return false;
    camera.left=-halfSpan*aspect;camera.right=halfSpan*aspect;camera.top=halfSpan;camera.bottom=-halfSpan;
    distance=radius*3;
  }else if(camera.isPerspectiveCamera){
    const halfVertical=THREE.MathUtils.degToRad(camera.fov/2);
    if(!Number.isFinite(halfVertical)||halfVertical<=0||halfVertical>=Math.PI/2)return false;
    const halfFov=Math.min(halfVertical,Math.atan(Math.tan(halfVertical)*aspect));
    distance=radius/Math.sin(halfFov)*padding;
  }else return false;
  if(!Number.isFinite(distance))return false;
  controls.target.copy(center);camera.position.copy(center).addScaledVector(outward,distance);
  camera.up.copy(cameraUp);camera.aspect=aspect;camera.zoom=1;
  camera.near=Math.max(radius/1000,.1);camera.far=Math.max(radius*150,camera.near+1);
  camera.updateProjectionMatrix();controls.minDistance=.5;controls.maxDistance=radius*35;
  controls.update();camera.updateMatrixWorld(true);return true;
}
