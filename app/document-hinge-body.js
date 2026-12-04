import {Box3,Vector3} from '/vendor/three.module.js';
import {originalWorldMatrix} from './explosion.js';

const hinge=/петл|hinge/iu;
const accessory=/планк|заглушк|шаблон|ответн|винт для|саморез для|mounting plate|cover cap|jig|screw for/iu;
const drill=/^(?:(?:отверстие|сверление|hole|bore|drill)(?:[\s_-]+(?:глухое|blind))?[\s_:-]*)?(?:[ø⌀dд]?\s*\d+(?:[.,]\d+)?(?:\s*[xх×*]\s*\d+(?:[.,]\d+)?)?\s*(?:мм|mm)?\.?)?$/iu;

export function genericBlindCup(hole,drawing){
  if(hole.fastenerName||hole.fastenerKey||hole.fastenerSourceId!=null||hole.diameter>40||
    Math.hypot(hole.direction[0],hole.direction[1])>.001||!drill.test(String(hole.name??'').split(/[\r\n]/)[0].trim()))return false;
  return hole.through===false||hole.through==null&&hole.depth<drawing.dimensions?.[2]-.05;
}

// Build once per module and only when source drilling lost its fitting name.
// Anonymous panel meshes never enter the candidate list.
export function hingeBodies(hardware){
  const bodies=[],inventory=new Map((hardware??[]).filter(h=>h.node).map(h=>[h.node,h.name]));
  function visit(node,owner){
    if(node.userData.type===4002)return;
    if(node.isGroup){
      const name=String(node.name||inventory.get(node)||'').split(/[\r\n]/)[0];
      if(accessory.test(name))return;
      if(hinge.test(name)){
        owner={node,bounds:new Box3(),meshes:[]};
        bodies.push(owner);
      }
    }
    if(owner&&node.isMesh&&['hardware','object'].includes(node.userData.category)){
      const positions=node.geometry.getAttribute('position');
      if(!positions?.count)return;
      const matrix=originalWorldMatrix(node);
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
      owner.bounds.union(node.geometry.boundingBox.clone().applyMatrix4(matrix));
      owner.meshes.push({positions,matrix});
    }
    for(const child of node.children)if(child.isGroup||child.isMesh)visit(child,owner);
  }
  for(const node of inventory.keys()){
    let parent=node.parent;
    while(parent&&!inventory.has(parent))parent=parent.parent;
    if(!parent)visit(node,null);
  }
  return bodies.filter(body=>body.meshes.length);
}

function hasCupRing(body,center,axis,radius,depth){
  if(body.bounds.distanceToPoint(center)>radius+depth)return false;
  const tangent=new Vector3(0,1,0).cross(axis).normalize(),vertical=new Vector3().crossVectors(axis,tangent);
  const point=new Vector3(),rings=new Map();
  for(const {positions,matrix} of body.meshes)for(let i=0;i<positions.count;i++){
    point.fromBufferAttribute(positions,i).applyMatrix4(matrix).sub(center);
    const at=point.dot(axis);
    if(at<=.05||at>depth+.03)continue;
    const x=point.dot(tangent),y=point.dot(vertical);
    if(Math.abs(Math.hypot(x,y)-radius)>.03)continue;
    const z=Math.round(at*20);
    if(!rings.has(z))rings.set(z,{angles:new Set(),quadrants:new Set()});
    const ring=rings.get(z),angle=Math.atan2(y,x);
    ring.angles.add(Math.round(angle*1000));
    ring.quadrants.add((x<0?2:0)+(y<0?1:0));
    if(ring.angles.size>=8&&ring.quadrants.size===4)return true;
  }
  return false;
}

export function matchingHingeBody(bodies,hole,center,world){
  const axis=new Vector3(...hole.direction).transformDirection(world);
  let match=null;
  for(const body of bodies)if(hasCupRing(body,center,axis,hole.diameter/2,hole.depth)){
    if(match)return null;
    match=body.node;
  }
  return match;
}
