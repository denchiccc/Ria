import {Vector3} from '/vendor/three.module.js';

// Find a real geometry vertex, not the bottom of a rotated bounding box.
// Ties favour the side the user clicked, so the vertical marker stays nearby.
export function floorAnchors(element,root,floorY){
  if(!Number.isFinite(floorY))return null;
  element.object.updateWorldMatrix(true,false);
  const picked=element.object.localToWorld(element.local.clone());
  const point=new Vector3(),lowest=new Vector3();let found=false,nearest=Infinity;
  for(const mesh of element.meshes){
    mesh.updateWorldMatrix(true,false);
    const geometry=mesh.geometry,positions=geometry.getAttribute('position');
    if(!positions)continue;
    const index=geometry.index,count=index?.count??positions.count;
    for(let i=0;i<count;i++){
      point.fromBufferAttribute(positions,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
      if(![point.x,point.y,point.z].every(Number.isFinite))continue;
      const distance=(point.x-picked.x)**2+(point.z-picked.z)**2;
      if(!found||point.y<lowest.y-1e-6||(Math.abs(point.y-lowest.y)<=1e-6&&distance<nearest)){
        lowest.copy(point);nearest=distance;found=true;
      }
    }
  }
  if(!found)return null;
  root.updateWorldMatrix(true,false);
  const ground=lowest.clone();ground.y=floorY;
  return [
    {object:element.object,local:element.object.worldToLocal(lowest.clone()),kind:'bottom'},
    {object:root,local:root.worldToLocal(ground),kind:'floor'},
  ];
}
