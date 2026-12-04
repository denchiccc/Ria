import * as THREE from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';
import {unbandedPanelEdges} from './unbanded-edges.js';

export class UnbandedHighlight {
  constructor(invalidate){
    this.invalidate=invalidate;
    this.scene=new THREE.Scene();
    this.material=new THREE.MeshBasicMaterial({color:'#ed2929',side:THREE.DoubleSide,toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
    this.cache=new Map();
  }
  clear(){
    cancelAnimationFrame(this.frame);
    this.scene.clear();
  }
  reset(){
    this.clear();
    for(const entry of this.cache.values())entry.mesh?.geometry.dispose();
    this.cache.clear();
  }
  show(root,visibility,{minimum,excluded,onProgress}){
    this.clear();
    const panels=[];
    const visit=node=>{
      const data=node.userData;
      if(visibility?.rooms.has(node)||visibility?.fittings.has(node)||data.type===4001||['hardware','helper','object'].includes(data.category))return;
      if(data.type===4002){
        const drawing=data.drawing,material=String(drawing?.material||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU');
        if(!excluded.has(material)&&!(drawing?.dimensions?.[2]<minimum))panels.push(node);
      }else for(const child of node.children)if(!child.isMesh&&!child.isLine)visit(child);
    };
    visit(root);
    let index=0,count=0,skipped=0;
    const batch=()=>{
      const start=performance.now();
      while(index<panels.length){
        const source=panels[index++];
        let entry=this.cache.get(source);
        if(!entry){
          const result=unbandedPanelEdges(source);
          entry={count:result.count,skipped:result.skipped,mesh:null};
          if(result.positions.length){
            const geometry=new THREE.BufferGeometry();
            geometry.setAttribute('position',new THREE.Float32BufferAttribute(result.positions,3));
            entry.mesh=new THREE.Mesh(geometry,this.material);
            entry.mesh.matrixAutoUpdate=false;
            entry.mesh.userData.source=source;
          }
          this.cache.set(source,entry);
        }
        count+=entry.count;
        if(entry.skipped)skipped++;
        if(entry.mesh)this.scene.add(entry.mesh);
        if(performance.now()-start>10)break;
      }
      onProgress({count,skipped,done:index===panels.length});
      this.invalidate();
      if(index<panels.length)this.frame=requestAnimationFrame(batch);
    };
    this.frame=requestAnimationFrame(batch);
  }
  render(renderer,camera){
    if(!this.scene.children.length)return;
    for(const mesh of this.scene.children){
      const source=mesh.userData.source;
      mesh.visible=visibleInHierarchy(source);
      if(mesh.visible){source.updateWorldMatrix(true,false);mesh.matrix.copy(source.matrixWorld);mesh.matrixWorldNeedsUpdate=true;}
    }
    const auto=renderer.autoClear;
    try{renderer.autoClear=false;renderer.render(this.scene,camera);}finally{renderer.autoClear=auto;}
  }
}
