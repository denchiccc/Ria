import {Group,InstancedMesh,Vector3} from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';

// Render proxies live outside the model. Originals remain intact for picking,
// animation, export, highlighting and analysis, including after render errors.
export class HardwareBatches {
  constructor(root,{eligible=o=>o.isMesh&&['hardware','edge'].includes(o.userData.category),lods=root.displayLods||new Map()}={}){
    this.root=root;this.group=new Group();this.group.name='Display hardware';this.group.matrixAutoUpdate=false;this.batches=[];this.active=false;
    const groups=new Map();root.traverse(o=>{
      if(!eligible(o)||o.children.length||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||o.material.transparent||o.material.userData.mirror||Object.keys(o.geometry.morphAttributes).length)return;
      const key=o.geometry.uuid+':'+o.material.uuid+':'+o.castShadow+':'+o.receiveShadow+':'+o.renderOrder;
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
    });
    for(const sources of groups.values()){
      const source=sources[0],lod=lods.get(source.geometry);if(sources.length<2&&!lod)continue;
      const make=geometry=>{const mesh=new InstancedMesh(geometry,source.material,sources.length);mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;mesh.renderOrder=source.renderOrder;mesh.frustumCulled=false;mesh.raycast=()=>{};this.group.add(mesh);return mesh;};
      source.geometry.computeBoundingSphere();
      this.batches.push({sources,geometry:source.geometry,material:source.material,full:make(source.geometry),low:lod?make(lod.geometry):null,error:lod?.error||0});
    }
    this.point=new Vector3();this.cameraPosition=new Vector3();this.hidden=[];this.stats={sources:0,instances:0,lowInstances:0,batches:0};
  }
  begin(scene,camera,height,{lod=true}={}){
    if(this.active)throw Error('Hardware render already active');this.active=true;
    this.root.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);this.cameraPosition.setFromMatrixPosition(camera.matrixWorld);
    const focal=height*.5*Math.abs(camera.projectionMatrix.elements[5]);this.stats={sources:0,instances:0,lowInstances:0,batches:0};
    for(const batch of this.batches){
      batch.full.count=0;if(batch.low)batch.low.count=0;
      for(const source of batch.sources){
        // Selection overlays can be attached after batches are built. Keep
        // those originals visible so their children render with them.
        if(source.children.length||!visibleInHierarchy(source)||source.material!==batch.material||source.geometry!==batch.geometry||source.matrixWorld.determinant()<=0)continue;
        const scale=source.matrixWorld.getMaxScaleOnAxis(),sphere=source.geometry.boundingSphere;
        this.point.copy(sphere.center).applyMatrix4(source.matrixWorld);
        const distance=Math.max(.001,this.point.distanceTo(this.cameraPosition)-sphere.radius*scale);
        const error=batch.error*scale*focal/(camera.isOrthographicCamera?1:distance);
        const mesh=lod&&batch.low&&error<.5&&!source.material.map?batch.low:batch.full;
        mesh.setMatrixAt(mesh.count++,source.matrixWorld);this.hidden.push(source);source.visible=false;
        this.stats.sources++;if(mesh===batch.low)this.stats.lowInstances++;
      }
      for(const mesh of [batch.full,batch.low].filter(Boolean)){mesh.visible=mesh.count>0;if(mesh.count){mesh.instanceMatrix.needsUpdate=true;this.stats.batches++;this.stats.instances+=mesh.count;}}
    }
    scene.add(this.group);
  }
  end(){this.group.removeFromParent();for(const source of this.hidden)source.visible=true;this.hidden.length=0;this.active=false;}
  render(scene,camera,height,callback,options){try{this.begin(scene,camera,height,options);return callback();}finally{this.end();}}
  dispose(){this.end();for(const b of this.batches){b.full.dispose();b.low?.dispose();}this.group.clear();this.batches=[];}
}
