import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix} from './explosion.js';
import {GROOVE_DEPTH_WARNING} from './drawing-data.js';

const guideName=/(?:направляющ|drawer[\s_-]*(?:slide|runner)|(?:^|\W)(?:movento|tandem)(?=\W|$))/iu;
const otherAccessory=/(?:замок|фиксатор|клипс|держател|заглушк|шаблон|петл|двер|купе|раздвижн|lock|clip|bracket|hinge|door)/iu;
const screwName=/(?:шуруп|саморез|винт|screw)/iu;
const genericName=/^(?:покупное изделие|фурнитура|объект|группа|сборка|корпус|левая|правая|left|right|object|group|body)[\s_#№.-]*\d*$/iu;
const firstLine=value=>String(value??'').split(/[\r\n]/)[0].trim();
const runnerName=name=>guideName.test(name)&&!otherAccessory.test(name);
const finitePoint=p=>Array.isArray(p)&&p.length>=3&&p.slice(0,3).every(Number.isFinite);
const tolerance=.05;

// Older prepared scenes store only the drill object's name on a panel bore.
// A screw or drill in the actual runner assembly supplies its mounting axis.
function runnerMounts(module,worldToDrawing){
  const byName=new Map(),visited=new Set();
  function visit(node,inRunner,fallback){
    if(!node||visited.has(node))return;
    visited.add(node);
    const name=firstLine(node.name)||fallback||'';
    if(otherAccessory.test(name)||node.userData.type===4002)return;
    const belongs=inRunner||runnerName(name);
    if(belongs&&name&&(node.userData.geometryStatus==='drilling'||screwName.test(name))){
      const key=name.toLowerCase(),points=byName.get(key)??[];
      points.push(new THREE.Vector3().setFromMatrixPosition(originalWorldMatrix(node).premultiply(worldToDrawing)));
      byName.set(key,points);
    }
    for(const child of node.children)if(child.isGroup||child.isMesh&&child.name)visit(child,belongs);
  }
  for(const {node,name} of module.hardware??[]){
    if(!node)continue;
    // Some inventory records refer to one purchased runner. Its mounting
    // screws can be siblings of the solid, under a named pair or assembly.
    let owner=node;
    for(let parent=node.parent;parent&&parent!==module.node;parent=parent.parent){
      const label=firstLine(parent.name);
      if(runnerName(label))owner=parent;
      else if(!genericName.test(label))break;
    }
    visit(owner,false,owner===node?name:null);
  }
  return byName;
}

export function bayMountingLimits(bay,frames){
  const {width='x',depth='z'}=bay;
  const sideBottom=Math.min(bay.left.bounds.min.y,bay.right.bounds.min.y);
  const sideTop=Math.max(bay.left.bounds.max.y,bay.right.bounds.max.y);
  let bottom=sideBottom,top=sideTop;
  // Applied bottom and cover panels count if they actually span this bay.
  for(const f of frames){
    const b=f.bounds;
    if(!f.interior||f.size.y>Math.min(f.size.x,f.size.z)*.25||
      b.min[width]>bay.bounds.min[width]+.05||b.max[width]<bay.bounds.max[width]-.05||
      Math.min(b.max[depth],bay.bounds.max[depth])-Math.max(b.min[depth],bay.bounds.min[depth])<(bay.bounds.max[depth]-bay.bounds.min[depth])*.5)continue;
    if(Math.abs(b.max.y-sideBottom)<.05)bottom=Math.min(bottom,b.min.y);
    if(Math.abs(b.min.y-sideTop)<.05)top=Math.max(top,b.max.y);
  }
  return {bottom,top};
}

function matchesRunner(hole,center,inward,mounts){
  if(hole.fastenerName)return runnerName(hole.fastenerName);
  const name=firstLine(hole.name);
  if(runnerName(name))return true;
  return mounts.get(name.toLowerCase())?.some(anchor=>{
    // A screw can stand proud of the face, on the side it drills from.
    // A screw across the partition can share Y/Z but enters the other face.
    const approach=(center.x-anchor.x)*inward;
    return approach>=-tolerance&&approach<=(hole.sourceDepth??hole.depth)+tolerance&&
      Math.abs(anchor.y-center.y)<=tolerance&&Math.abs(anchor.z-center.z)<=tolerance;
  });
}

export function addRunnerHeights(module,worldToDrawing,frames,zones,entries,{allCenters=false}={}){
  if(!zones.length)return;
  const mounts=runnerMounts(module,worldToDrawing);
  for(const bay of zones){
    const {bottom:base,top}=bayMountingLimits(bay,frames),levels=[];
    for(const wall of [bay.left,bay.right]){
      const drawing=wall.node.userData.drawing;
      if(!drawing||drawing.error)continue;
      const matrix=originalWorldMatrix(wall.node).premultiply(worldToDrawing);
      const [ox,oy]=drawing.origin??[0,0],origin=new THREE.Vector3(ox,oy,drawing.zOffset??0);
      const isLeft=wall===bay.left;
      for(const hole of drawing.holes??[]){
        if((hole.side!=='A'&&hole.side!=='B')||!(hole.depth>0&&hole.diameter>0)||
          !finitePoint(hole.entry)||!finitePoint(hole.direction)||
          hole.uncertain?.some(w=>w!==GROOVE_DEPTH_WARNING))continue;
        const direction=new THREE.Vector3(...hole.direction).transformDirection(matrix);
        if(direction.x*(isLeft?-1:1)<.999)continue;
        const center=new THREE.Vector3(...hole.entry).add(origin).applyMatrix4(matrix);
        const value=center.y-base;
        if(value<=.01||Math.abs(center.x-(isLeft?bay.bounds.min.x:bay.bounds.max.x))>tolerance||
          center.y<bay.bounds.min.y-tolerance||center.y>bay.bounds.max.y+tolerance||
          center.z<bay.bounds.min.z-tolerance||center.z>bay.bounds.max.z+tolerance)continue;
        if(!matchesRunner(hole,center,isLeft?-1:1,mounts))continue;
        if(!allCenters&&levels.some(level=>Math.abs(level-value)<.01))continue;
        levels.push(value);
        const a=center.clone();a.y=base;
        const topBase=center.clone();topBase.y=top;
        entries.push({kind:'runner-height',a,b:center,bottomBase:a,topBase,away:'x',offset:12,value,parts:[wall.node]});
      }
    }
  }
}
