import {Box3,Vector3} from '/vendor/three.module.js';
import {originalWorldMatrix} from './explosion.js';
import {GROOVE_DEPTH_WARNING} from './drawing-data.js';
import {bayMountingLimits} from './document-runner-heights.js';
import {addOpenShelfSupports} from './document-open-shelf-supports.js';

export const SHELF_MOUNT_KIND='shelf-height';
const eps=.05;
const firstLine=name=>String(name??'').split(/[\r\n]/)[0].trim().toLowerCase();
const shelfPin=/полкодерж|полк[оаи -]*(?:держат|опор)|держател[ья]?\s+полк|shelf[\s_-]*(?:support|pin|peg|holder)/iu;
const pinDiameter=/(?:[dдø⌀]\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*(?:мм|mm))/iu;
const connector=/стяжк|эксцентрик|конфирмат|евровинт|шкант|рафикс|минификс|растекс|confirmat|dowel|cam[\s_-]*(?:lock|connector)|rafix|minifix|rastex|(?:^|\W)vb[\s_-]*\d/iu;
const basePanel=/(?:^|[^\p{L}])(?:низ|дно|днище|основание|верх|крыша|крышка|кровля|top|bottom|base|lid)(?=$|[^\p{L}])/iu;
const angleBracket=/уголок\s+(?:креп[её]ж|мебельн)|angle[\s_-]*bracket/iu;
export const isAssemblyMountRail=name=>/(?:^|[^\p{L}])(?:царг[а-яё]*|планк[а-яё]*|рейк[а-яё]*|rib|rail|strut)(?=$|[^\p{L}])/iu.test(name);
const fittingKind=name=>shelfPin.test(name)?'support':connector.test(name)?'connector':angleBracket.test(name)?'bracket':null;
function fittingType(bore){
  if(bore.kind==='support')return 'pin';
  if(bore.kind==='bracket')return 'bracket';
  if(/шкант|dowel/iu.test(bore.fitting))return 'dowel';
  if(/конфирмат|евровинт|confirmat/iu.test(bore.fitting))return 'confirmat';
  if(/эксцентрик|[bв][ -]?fix|минификс|рафикс|растекс|cam[\s_-]*(?:lock|connector)|rafix|minifix|rastex/iu.test(bore.fitting))return 'eccentric';
  return 'tie';
}
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const faceHole=hole=>hole.side==='A'||hole.side==='B';
function sameFitting(a,b){
  if(a.hole.fastenerKey&&b.hole.fastenerKey)return a.hole.fastenerKey===b.hole.fastenerKey;
  if(a.sourceId!=null&&b.sourceId!=null)return a.sourceId===b.sourceId;
  return a.fitting===b.fitting;
}

// Old prepared drawings carry the drill child's name, but its fitting is
// still available in the assembly tree. Identify the child by name AND axis.
function shelfFittings(module,worldToDrawing){
  const anchors=new Map(),supports=new Map(),idCounts=new Map();
  function visit(node,parentKind,owner,parentFitting){
    if(node.userData.type===4002)return;
    const name=firstLine(node.name),ownKind=fittingKind(name),kind=ownKind??parentKind;
    const fitting=ownKind?name:parentFitting;
    const sourceId=node.userData.objectId;
    if(sourceId!=null)idCounts.set(sourceId,(idCounts.get(sourceId)??0)+1);
    if(!owner&&kind==='support'&&node.isGroup){
      owner={node};
      if(!supports.has(name))supports.set(name,[]);
      supports.get(name).push(owner);
    }
    if(kind&&name&&node.isGroup&&(node.userData.type===3001||node.userData.geometryStatus==='drilling')){
      const position=new Vector3().setFromMatrixPosition(originalWorldMatrix(node).premultiply(worldToDrawing));
      if(!anchors.has(name))anchors.set(name,[]);
      anchors.get(name).push({kind,position,owner,fitting});
    }
    for(const child of node.children)if(child.isGroup)visit(child,kind,owner,fitting);
  }
  if(module.node)visit(module.node,null);
  return {anchors,supports,idCounts};
}

function panelBores(frame,worldToDrawing,{anchors,supports,idCounts}){
  const drawing=frame.node.userData.drawing;
  if(!drawing||drawing.error)return [];
  const matrix=originalWorldMatrix(frame.node).premultiply(worldToDrawing);
  const [x,y]=drawing.origin??[0,0],origin=new Vector3(x,y,drawing.zOffset??0),result=[];
  for(const h of drawing.holes??[]){
    if(h.kind&&h.kind!=='hole'||!(h.depth>0&&h.diameter>0)||!finitePoint(h.entry)||!finitePoint(h.direction)||
      h.uncertain?.some(w=>w!==GROOVE_DEPTH_WARNING))continue;
    const center=new Vector3(...h.entry).add(origin).applyMatrix4(matrix);
    const direction=new Vector3(...h.direction).transformDirection(matrix);
    let fitting=firstLine(h.fastenerName||h.name),kind=fittingKind(fitting);
    let bodies=supports.get(fitting)??[];
    if(!kind&&!h.fastenerName){
      const candidates=(anchors.get(firstLine(h.name))??[]).filter(anchor=>{
        const delta=center.clone().sub(anchor.position),along=delta.dot(direction);
        return along>=-eps&&along<=(h.sourceDepth??h.depth)+eps&&delta.addScaledVector(direction,-along).length()<=eps;
      });
      if(candidates.length===1){
        kind=candidates[0].kind;
        fitting=candidates[0].fitting;
        if(candidates[0].owner)bodies=[candidates[0].owner];
      }
    }
    const sourceId=idCounts.get(h.fastenerSourceId)===1?h.fastenerSourceId:null;
    if(kind)result.push({hole:h,center,direction,kind,bodies,fitting,sourceId});
  }
  return result;
}

// Test the actual footprint at the support. A rectangular envelope alone
// would accept a row of pins in the missing corner of an L-shaped shelf.
function shelfCovers(shelf,position,inverse){
  const bounds=shelf.bounds;
  if(position.x<bounds.min.x-eps||position.x>bounds.max.x+eps||position.z<bounds.min.z-eps||position.z>bounds.max.z+eps)return false;
  const d=shelf.node.userData.drawing;
  if(!d?.loops?.length)return true;
  const p=position.clone();
  p.applyMatrix4(inverse);
  p.x-=d.origin?.[0]??0;p.y-=d.origin?.[1]??0;
  let inside=false;
  for(const loop of d.loops)for(let i=0,j=loop.length-1;i<loop.length;j=i++){
    const a=loop[j],b=loop[i];
    if((a[1]>p.y)!==(b[1]>p.y)&&p.x<(b[0]-a[0])*(p.y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}

function contactsShelf(body,center,shelf,inverse,worldToDrawing){
  // Use the saved fitting solid for shelf brackets whose bearing pad is
  // offset from the wall screw. Mesh vertices belong to this instance only.
  if(!body.bounds){
    body.bounds=new Box3();body.meshes=[];
    body.node.traverse(node=>{
      if(!node.isMesh||!['hardware','object'].includes(node.userData.category))return;
      const position=node.geometry.getAttribute('position');
      if(!position?.count)return;
      const matrix=originalWorldMatrix(node).premultiply(worldToDrawing);
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
      body.bounds.union(node.geometry.boundingBox.clone().applyMatrix4(matrix));
      body.meshes.push({position,matrix});
    });
  }
  if(body.bounds.distanceToPoint(center)>eps||body.bounds.max.y<shelf.bounds.min.y-eps||body.bounds.min.y>shelf.bounds.max.y+eps)return false;
  const point=new Vector3();
  for(const {position,matrix} of body.meshes)for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i).applyMatrix4(matrix);
    // A glass clamp can bear against the upper face with an overhanging pad.
    if(Math.min(Math.abs(point.y-shelf.bounds.min.y),Math.abs(point.y-shelf.bounds.max.y))<=eps&&shelfCovers(shelf,point,inverse))return true;
  }
  return false;
}

function cabinetLimits(bay,frames){
  const limits=bayMountingLimits(bay,frames),{left,right,width,depth}=bay;
  // Side liners of a suspended compartment may stop at its bottom while
  // the cabinet sides continue down to the floor. Both outer sides must
  // cover their corresponding liner, meet it, and agree on the datum.
  function outer(side,leftSide){
    const b=side.bounds;
    return frames.filter(f=>f!==side&&f.interior&&f.size[width]<=Math.min(f.size[depth],f.size.y)*.25&&
      Math.abs(leftSide?f.bounds.max[width]-b.min[width]:f.bounds.min[width]-b.max[width])<=eps&&
      f.bounds.min.y<=b.min.y+eps&&f.bounds.max.y>=b.max.y-eps&&
      f.bounds.min[depth]<=b.min[depth]+eps&&f.bounds.max[depth]>=b.max[depth]-eps);
  }
  for(const a of outer(left,true))for(const b of outer(right,false)){
    if(Math.abs(a.bounds.min.y-b.bounds.min.y)<=eps)limits.bottom=Math.min(limits.bottom,a.bounds.min.y,b.bounds.min.y);
    if(Math.abs(a.bounds.max.y-b.bounds.max.y)<=eps)limits.top=Math.max(limits.top,a.bounds.max.y,b.bounds.max.y);
  }
  return limits;
}

// B-fix and similar connectors have a cup open to the adjacent wall. Its
// actual bore, depth and shared axis confirm the horizontal peg position.
function matingCup(cup,wallBore,width,depth,face,inward){
  const {hole,center,direction}=cup,wall=wallBore.center;
  if(cup.kind!=='connector'||!faceHole(hole)||Math.abs(direction.y)<.999||
    !sameFitting(cup,wallBore)||hole.diameter<=wallBore.hole.diameter)return false;
  const along=(wall.y-center.y)*direction.y;
  const offset=(center[width]-face)*inward;
  return along>eps&&along<hole.depth+eps&&Math.abs(center[depth]-wall[depth])<=eps&&
    offset>=-eps&&offset<=hole.diameter/2+eps;
}

// An upright rail can be secured by an angle bracket with two perpendicular
// pilot holes. In old prepared scenes without fitting IDs, require a fitting
// origin right at the joint and equal offsets for the two legs.
function hasRailBracket(wall,railBores,anchors,width,depth,face,inward){
  return railBores.some(rail=>{
    if(rail.kind!=='bracket'||!faceHole(rail.hole)||!sameFitting(wall,rail))return false;
    const normal=Math.abs(rail.direction[depth])>.999?depth:Math.abs(rail.direction.y)>.999?'y':null;
    if(!normal)return false;
    const along=normal===depth?'y':depth;
    if(Math.abs(rail.center[along]-wall.center[along])>eps)return false;
    const sideOffset=(rail.center[width]-face)*inward,railOffset=(rail.center[normal]-wall.center[normal])*rail.direction[normal];
    if(sideOffset<=eps||railOffset<=eps)return false;
    if(wall.hole.fastenerKey&&rail.hole.fastenerKey||wall.sourceId!=null&&rail.sourceId!=null)return true;
    if(Math.abs(sideOffset-railOffset)>eps)return false;
    const corner=wall.center.clone();corner[normal]=rail.center[normal];
    return (anchors.get(wall.fitting)??[]).filter(anchor=>anchor.position.distanceTo(corner)<=eps).length===1;
  });
}

// The two bores meet on the same panel interface. A through confirmat
// enters from the outside, a blind receiver is drilled from the inside.
function matedEnd(bore,panel,axis,ends,bores){
  const {hole,center,direction}=bore;
  if(bore.kind!=='connector'||!faceHole(hole)||Math.abs(direction[axis])<.999)return null;
  const b=panel.bounds,sign=Math.sign(direction[axis]),face=sign>0?b.min[axis]:b.max[axis],back=sign>0?b.max[axis]:b.min[axis];
  if(Math.abs(center[axis]-face)>eps)return null;
  const through=hole.through&&Math.abs(center[axis]+direction[axis]*hole.depth-back)<=eps;
  const surface=through?back:face,intoEnd=through?sign:-sign;
  const joint=center.clone();joint[axis]=surface;
  const matches=ends.filter(end=>{
    const endFace=intoEnd>0?end.bounds.min[axis]:end.bounds.max[axis];
    return Math.abs(endFace-surface)<=eps&&end.bounds.distanceToPoint(joint)<=eps&&bores(end).some(mate=>
      mate.kind==='connector'&&!faceHole(mate.hole)&&sameFitting(bore,mate)&&
      mate.direction[axis]*intoEnd>.999&&mate.center.distanceTo(joint)<=eps);
  });
  return matches.length===1?{end:matches[0],surface}:null;
}

// A fixed front closure (sometimes named "Door" in the model) can be drilled
// for the dowels and ties in the ends of two upright lining panels.
function addFaceJoints(module,frames,bores,entries){
  const ends=frames.filter(f=>f.interior&&f.size.x<=Math.min(f.size.y,f.size.z)*.25);
  for(const face of frames){
    if(face.size.z>Math.min(face.size.x,face.size.y)*.25)continue;
    let moving=false;
    for(let n=face.node;n&&n!==module.node;n=n.parent)if(n.userData.animation){moving=true;break;}
    if(moving)continue;
    for(const bore of bores(face)){
      const joint=matedEnd(bore,face,'z',ends,bores);
      if(!joint)continue;
      const {center,hole}=bore,b=face.bounds;
      const leftBase=center.clone(),rightBase=center.clone(),bottomBase=center.clone(),topBase=center.clone();
      leftBase.x=b.min.x;rightBase.x=b.max.x;bottomBase.y=b.min.y;topBase.y=b.max.y;
      entries.push({kind:'face-joint',datum:'part',b:center,leftBase,rightBase,bottomBase,topBase,
        fittingType:fittingType(bore),bore:hole,parts:[joint.end.node,face.node]});
    }
  }
}

// Locate a partition horizontally on the front elevation.
function addPartitionWidths(frames,decks,bores,entries){
  const walls=frames.filter(({interior,size})=>interior&&size.x<=Math.min(size.y,size.z)*.25);
  for(const deck of decks){
    const d=deck.bounds;
    for(const bore of bores(deck)){
      const {hole,center}=bore,joint=matedEnd(bore,deck,'y',walls,bores);
      if(!joint)continue;
      const {end:wall,surface}=joint;
      const sides=walls.filter(w=>w!==wall&&w.bounds.min.y<=surface+eps&&w.bounds.max.y>=surface-eps&&
        w.bounds.min.z<=center.z+eps&&w.bounds.max.z>=center.z-eps);
      // Some source modules contain several independent cabinets. Measure
      // from the sides touching this deck. At a shared boundary an applied
      // deck belongs to the side under the board, inside its footprint.
      const atEnd=x=>sides.filter(w=>w.bounds.min.x<=x+eps&&w.bounds.max.x>=x-eps);
      const leftWall=atEnd(d.min.x).sort((a,b)=>b.bounds.max.x-a.bounds.max.x)[0];
      const rightWall=atEnd(d.max.x).sort((a,b)=>a.bounds.min.x-b.bounds.min.x)[0];
      if(!leftWall||!rightWall||leftWall.bounds.max.x>wall.bounds.min.x+eps||rightWall.bounds.min.x<wall.bounds.max.x-eps)continue;
      const left=Math.min(d.min.x,leftWall.bounds.min.x),right=Math.max(d.max.x,rightWall.bounds.max.x);
      const leftBase=center.clone(),rightBase=center.clone();leftBase.x=left;rightBase.x=right;
      entries.push({kind:'partition-width',axis:'x',a:leftBase,b:center,leftBase,rightBase,away:'y',offset:12,bore:hole,fittingType:fittingType(bore),
        value:center.x-left,parts:[wall.node,deck.node]});
    }
  }
}

export function addShelfMountHeights(module,worldToDrawing,frames,zones,decks,entries){
  const fittings=shelfFittings(module,worldToDrawing),byPanel=new Map(),inverse=new Map();
  const bores=panel=>{
    if(!byPanel.has(panel))byPanel.set(panel,panelBores(panel,worldToDrawing,fittings));
    return byPanel.get(panel);
  };
  addFaceJoints(module,frames,bores,entries);
  addPartitionWidths(frames,decks,bores,entries);
  const seen=new Set();
  for(const bay of zones){
    const {bounds,width,depth}=bay,{bottom,top}=cabinetLimits(bay,frames);
    const shelves=decks.filter(deck=>{
      const {node,bounds:b}=deck;
      const flushBase=basePanel.test(node.name)&&(b.min.y<=bottom+eps||b.max.y>=top-eps);
      return !flushBase&&b.min.y>=bounds.min.y-eps&&b.max.y<=bounds.max.y+eps&&
      b.min[width]>=bounds.min[width]-eps&&b.max[width]<=bounds.max[width]+eps&&
      Math.min(bounds.max[depth],b.max[depth])-Math.max(bounds.min[depth],b.min[depth])>eps;
    });
    if(!shelves.length)continue;
    function record(bore,parts){
      const {center,hole}=bore;
      if(center.y<=bottom+eps||center.y>=top-eps)return;
      const key=[...center.toArray(),bottom,top].map(n=>Math.round(n*100)).join(',');
      if(seen.has(key))return;
      seen.add(key);
      const bottomBase=center.clone(),topBase=center.clone();
      bottomBase.y=bottom;topBase.y=top;
      entries.push({kind:SHELF_MOUNT_KIND,a:bottomBase,b:center,away:'x',offset:12,bore:hole,fittingType:fittingType(bore),
        value:center.y-bottom,bottomBase,topBase,parts});
    }
    for(const shelf of shelves){
      const b=shelf.bounds,shelfBores=bores(shelf);
      // Brackets can have a separate mounting hole in the shelf. A cam cup
      // only supplies joint evidence; its face entry is never a peg height.
      for(const bore of shelfBores){
        const {kind,hole,center,direction}=bore;
        if(kind==='support'&&faceHole(hole)&&Math.abs(direction.y)>.999&&bay.bounds.containsPoint(center))
          record(bore,[shelf.node]);
      }
      for(const wall of [bay.left,bay.right]){
        const left=wall===bay.left,inward=left?1:-1,face=left?bounds.min[width]:bounds.max[width];
        for(const wallBore of bores(wall)){
          const {hole,center,direction,kind,bodies}=wallBore;
          if(!faceHole(hole)||Math.abs(direction[width])<.999)continue;
          const gap=((left?b.min[width]:b.max[width])-face)*inward;
          const entersWall=direction[width]*inward<0&&Math.abs(center[width]-face)<=eps;
          // An outside confirmat can enter the shelf through the side. Require
          // its exit on this bay's face and a matching bore in the shelf end.
          const exitsWall=hole.through&&direction[width]*inward>0&&Math.abs(center[width]+direction[width]*hole.depth-face)<=eps;
          if(!entersWall&&!exitsWall)continue;
          if(kind==='bracket'){
            if(entersWall&&Math.abs(gap)<=eps&&isAssemblyMountRail(shelf.node.name)&&
              hasRailBracket(wallBore,shelfBores,fittings.anchors,width,depth,face,inward))
              record(wallBore,[shelf.node,wall.node]);
            continue;
          }
          if(center[depth]<Math.max(b.min[depth],bounds.min[depth])-eps||
            center[depth]>Math.min(b.max[depth],bounds.max[depth])+eps)continue;
          if(kind==='support'&&entersWall&&gap>=-eps){
            if(!inverse.has(shelf))inverse.set(shelf,originalWorldMatrix(shelf.node).premultiply(worldToDrawing).invert());
            const inv=inverse.get(shelf),seat=center.clone();
            seat[width]=(left?b.min[width]:b.max[width])+inward*eps;
            seat.y=b.min.y;
            const nominal=firstLine(hole.fastenerName||hole.name).match(pinDiameter);
            const pin=nominal&&Math.abs(Number((nominal[1]??nominal[2]).replace(',','.'))-hole.diameter)<=eps&&
              gap<=hole.diameter/2+eps&&Math.abs(b.min.y-center.y-hole.diameter/2)<=eps&&shelfCovers(shelf,seat,inv);
            const sameInstance=other=>hole.fastenerKey?other.hole.fastenerKey===hole.fastenerKey:
              fittings.idCounts.get(hole.fastenerSourceId)===1&&hole.fastenerSourceId===other.hole.fastenerSourceId;
            const linked=shelfBores.some(sameInstance)&&!shelves.some(s=>s!==shelf&&bores(s).some(sameInstance));
            if(pin||linked||bodies.some(body=>contactsShelf(body,center,shelf,inv,worldToDrawing))){
              record(wallBore,[shelf.node,wall.node]);continue;
            }
          }
          if(gap< -eps||gap>eps)continue;
          const mate=shelfBores.some(other=>other.kind===kind&&sameFitting(wallBore,other)&&
            other.direction[width]*inward>.999&&
            other.hole.side!=='A'&&other.hole.side!=='B'&&Math.abs(other.center.y-center.y)<=eps&&
            Math.abs(other.center[depth]-center[depth])<=eps&&Math.abs(other.center[width]-face)<=eps);
          const openCup=!mate&&kind==='connector'&&entersWall&&shelfBores.filter(c=>
            matingCup(c,wallBore,width,depth,face,inward)).length===1;
          if(mate||openCup)record(wallBore,[shelf.node,wall.node]);
        }
      }
    }
  }
  addOpenShelfSupports(frames,decks,bores,entries,(body,center,shelf)=>{
    if(!inverse.has(shelf))inverse.set(shelf,originalWorldMatrix(shelf.node).premultiply(worldToDrawing).invert());
    return contactsShelf(body,center,shelf,inverse.get(shelf),worldToDrawing);
  });
}
