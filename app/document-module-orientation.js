import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix} from './explosion.js';
import {documentScene} from './document-data.js';

const frontName=/(?:фасад|двер[ьицы]|facade|door|\bfront\b)/iu;
const backName=/(?:задн.{0,12}стен|задник|\bback(?:board| panel)?\b|rear panel)/iu;
const point=v=>new THREE.Vector3(v.x,v.y,v.z);
const named=(part,module,pattern)=>{
  if(pattern.test(part.name||''))return true;
  for(let n=part.node;n&&n!==module.node;n=n.parent)if(pattern.test(n.name||''))return true;
  return false;
};

// A cabinet's face belongs to that cabinet, not to the room's world +Z axis.
// Prefer actual facade/rear panels; a source block's saved +Z is the fallback.
// Only yaw is removed: world up, handedness and all machining remain intact.
export function documentModuleOrientation(report,module){
  if(!module||module.node===report.root)return null;
  const center=module.bounds?.getCenter(new THREE.Vector3());
  const candidates=(pattern,reverse=false)=>(module.parts||[]).filter(p=>named(p,module,pattern)).flatMap(p=>{
    if(!p.node||!p.bounds||!center)return [];
    const normal=new THREE.Vector3(0,0,1).transformDirection(originalWorldMatrix(p.node));
    if(Math.abs(normal.y)>.15)return [];
    normal.y=0;normal.normalize();
    const offset=p.bounds.getCenter(new THREE.Vector3()).sub(center).dot(normal);
    if(Math.abs(offset)<1)return [];
    if(offset<0)normal.negate();if(reverse)normal.negate();
    return [{normal,weight:Math.max(1,(p.dimensions?.[0]||1)*(p.dimensions?.[1]||1))}];
  });
  let source='source-block',front;
  for(const [pattern,reverse,label] of [[frontName,false,'facade'],[backName,true,'rear-panel']]){
    const choices=candidates(pattern,reverse),clusters=[];
    for(const c of choices){let group=clusters.find(g=>g.normal.dot(c.normal)>.98);if(!group){group={normal:c.normal.clone(),weight:0};clusters.push(group);}group.weight+=c.weight;}
    clusters.sort((a,b)=>b.weight-a.weight);
    if(clusters.length&&(!clusters[1]||clusters[0].weight>clusters[1].weight*1.25)){front=clusters[0].normal;source=label;break;}
  }
  if(!front){
    if(!module.node)return null;
    front=new THREE.Vector3(0,0,1).transformDirection(originalWorldMatrix(module.node));
    front.y=0;if(front.lengthSq()<.8)return null;front.normalize();
  }
  const yaw=Math.atan2(front.x,front.z),matrix=new THREE.Matrix4().makeRotationY(-yaw);
  return {front:front.toArray(),source,yaw,matrix};
}

export function transformDocumentBox(box,matrix){return box?.clone&&matrix?box.clone().applyMatrix4(matrix):box;}
export function transformDocumentSourceDimensions(dimensions,matrix){
  if(!matrix)return dimensions;
  const normalMatrix=new THREE.Matrix3().getNormalMatrix(matrix);
  return dimensions.map(d=>({...d,points:d.points.map(p=>point(p).applyMatrix4(matrix)),normal:d.normal?point(d.normal).applyNormalMatrix(normalMatrix):d.normal}));
}

function assembledBounds(parts,matrix){
  const result=new THREE.Box3();
  for(const p of parts){
    const box=new THREE.Box3();
    const visit=n=>{
      if(n!==p.node&&n.isGroup&&['part','hardware'].includes(n.userData.category))return;
      if(n.isMesh&&n.userData.category==='panel'){
        n.geometry.computeBoundingBox();
        box.union(n.geometry.boundingBox.clone().applyMatrix4(matrix.clone().multiply(originalWorldMatrix(n))));
      }
      n.children.forEach(visit);
    };
    if(p.node)visit(p.node);
    result.union(box.isEmpty()?transformDocumentBox(p.bounds,matrix):box);
  }
  return result;
}

// Owns only a render graph. Shared geometries, source transforms and reports
// are never rewritten; partial steps use the full cabinet's orientation.
export function orientedDocumentScene(report,module,options={}){
  const {orientationModule=module,...sceneOptions}=options;
  const model=documentScene(report,module,sceneOptions),orientation=documentModuleOrientation(report,orientationModule);
  if(!orientation)return model;
  const matrix=orientation.matrix;
  model.root.applyMatrix4(matrix);model.root.updateMatrixWorld(true);
  model.bounds=assembledBounds(module.parts,matrix);
  model.visualBounds=new THREE.Box3().setFromObject(model.root);
  model.markers=model.markers.map(m=>({...m,point:m.point.clone().applyMatrix4(matrix),original:m.original.clone().applyMatrix4(matrix)}));
  model.worldToDrawing=matrix;model.orientation=orientation;
  return model;
}
