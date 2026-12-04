import * as THREE from '/vendor/three.module.js';

// This scene is rendered after x-ray; no original materials, exports or picking
// are changed. Edge strips use the actual remaining machined side triangles.
export class ModelAnalysisHighlight{
  constructor(){
    this.scene=new THREE.Scene();this.entries=[];this.owned=[];
    this.fill=new THREE.MeshBasicMaterial({color:0xdb2525,transparent:true,opacity:.2,depthTest:false,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    this.edgeFill=this.fill.clone();this.edgeFill.opacity=.8;
    this.collisionFill=this.fill.clone();this.collisionFill.opacity=.65;
    this.line=new THREE.LineBasicMaterial({color:0xa80e19,depthTest:false,depthWrite:false,toneMapped:false});
  }
  set(root,issues){
    this.clear();const nodes=new Map();root.traverse(n=>{if(n.userData.analysisKey!==undefined)nodes.set(n.userData.analysisKey,n);});
    const seen=new Set();
    const add=(source,geometry,edge=false)=>{
      const mesh=new THREE.Mesh(geometry,edge?this.edgeFill:this.fill),outline=new THREE.EdgesGeometry(geometry,25),line=new THREE.LineSegments(outline,this.line);
      this.owned.push(outline);mesh.matrixAutoUpdate=line.matrixAutoUpdate=false;mesh.renderOrder=1;line.renderOrder=2;
      this.scene.add(mesh,line);this.entries.push({source,mesh,line});
    };
    for(const issue of issues){
      if(issue.edge){
        const source=nodes.get(issue.edge.key);if(!source)continue;
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(issue.edge.positions,3));this.owned.push(g);add(source,g,true);continue;
      }
      if(issue.collision){
        let g;
        if(issue.collision.positions){
          g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(issue.collision.positions,3));
          const mesh=new THREE.Mesh(g,this.collisionFill);mesh.matrixAutoUpdate=false;this.scene.add(mesh);this.entries.push({source:root,mesh});
        }else if(issue.collision.bounds){
          const bounds=new THREE.Box3(new THREE.Vector3(...issue.collision.bounds[0]),new THREE.Vector3(...issue.collision.bounds[1]));
          const box=new THREE.BoxGeometry(...bounds.getSize(new THREE.Vector3()));box.translate(...bounds.getCenter(new THREE.Vector3()));g=new THREE.EdgesGeometry(box);box.dispose();
          const mesh=new THREE.LineSegments(g,this.line);mesh.matrixAutoUpdate=false;this.scene.add(mesh);this.entries.push({source:root,mesh});
        }
        if(g)this.owned.push(g);
      }
      for(const key of issue.highlightKeys||issue.keys){
        const node=nodes.get(key);if(!node)continue;
        node.traverse(source=>{if(!source.isMesh||source.userData.category==='edge'||seen.has(source))return;seen.add(source);add(source,source.geometry);});
      }
    }
  }
  render(renderer,camera){
    if(!this.entries.length)return;
    for(const {source,mesh,line} of this.entries){source.updateWorldMatrix(true,false);mesh.matrix.copy(source.matrixWorld);mesh.matrixWorldNeedsUpdate=true;if(line){line.matrix.copy(source.matrixWorld);line.matrixWorldNeedsUpdate=true;}}
    const auto=renderer.autoClear;try{renderer.autoClear=false;renderer.render(this.scene,camera);}finally{renderer.autoClear=auto;}
  }
  clear(){this.scene.clear();this.entries=[];for(const g of this.owned)g.dispose();this.owned=[];}
  dispose(){this.clear();this.fill.dispose();this.edgeFill.dispose();this.collisionFill.dispose();this.line.dispose();}
}
