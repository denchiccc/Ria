export const drawingFastenerLabels={
  eccentric:'Эксцентрики',confirmat:'Конфирматы',hinge:'Петли',slide:'Направляющие',
  support:'Полкодержатели',dowel:'Шканты',bracket:'Уголки',screw:'Саморезы и шурупы',
  bolt:'Винты и болты',tie:'Стяжки',
};

const types=[
  ['eccentric',/эксцентрик|минификс|рафикс|растекс|[bв][ -]?fix|cam[\s_-]*(?:lock|connector)|minifix|rafix|rastex|(?:^|\W)vb[\s_-]*\d/iu],
  ['confirmat',/конфирмат|евро[ -]?винт|confirmat/iu],
  ['hinge',/петл[яеиь]|hinge|clip[ -]?top/iu],
  ['slide',/направляющ|drawer[ _-]*(?:slide|runner)|tandem(?:box)?|legrabox|movento/iu],
  ['support',/полкодерж|держател[ья]\s+полк|shelf[ _-]*(?:support|holder|pin)/iu],
  ['dowel',/шкант|dowel/iu],
  ['bracket',/уголок|уголк[аи]|angle[ _-]*bracket/iu],
  ['screw',/саморез|шуруп|self[ _-]*tapping|wood[ _-]*screw/iu],
  ['tie',/стяжк|connector/iu],
  ['bolt',/винт|болт|bolt|screw/iu],
];

const nameType=name=>typeof name==='string'?types.find(([,pattern])=>pattern.test(name))?.[0]??null:null;
const sourceKey=name=>String(name??'').split(/[\r\n]/u)[0].trim().toLocaleLowerCase('ru');
export const holeFastenerType=hole=>nameType(hole.fastenerName)??nameType(hole.name);

// Older prepared scenes retain the drill's own name. Match its exact source
// name and saved drilling axis before taking the type from the parent fitting.
export function nativeFastenerLookup(root){
  const anchors=new Map(),epsilon=.05;
  function visit(node,inherited){
    const {type,category,jointScheme,geometryStatus}=node.userData;
    const hardware=jointScheme||category==='hardware'||type===3001||type===4001;
    const owner=(hardware?nameType(node.name):null)??inherited;
    if(type===3001||geometryStatus==='drilling'){
      const key=sourceKey(node.name);
      if(!anchors.has(key))anchors.set(key,[]);
      anchors.get(key).push({owner,point:new Vector3().setFromMatrixPosition(originalWorldMatrix(node))});
    }
    for(const child of node.children)if(child.isGroup)visit(child,owner);
  }
  visit(root,null);
  return (part,hole)=>{
    const candidates=anchors.get(sourceKey(hole.name));
    if(!candidates?.some(anchor=>anchor.owner)||hole.uncertain?.length||
      hole.entry?.length!==3||!hole.entry.every(Number.isFinite)||hole.direction?.length!==3||!hole.direction.every(Number.isFinite))return null;
    const drawing=part.userData.drawing,matrix=originalWorldMatrix(part),[x,y]=drawing.origin??[0,0];
    const center=new Vector3(...hole.entry).add(new Vector3(x,y,drawing.zOffset??0)).applyMatrix4(matrix);
    const direction=new Vector3(...hole.direction).transformDirection(matrix),delta=new Vector3();
    const matches=new Set();
    for(const {owner,point} of candidates){
      delta.subVectors(center,point);
      const along=delta.dot(direction);
      if(along>=-epsilon&&along<=(hole.sourceDepth??hole.depth)+epsilon&&
        delta.addScaledVector(direction,-along).length()<=epsilon)matches.add(owner);
    }
    return matches.size===1?[...matches][0]:null;
  };
}

export function fastenerDimensions(holes,lookup){
  const groups=new Map();
  for(const hole of holes){
    const type=holeFastenerType(hole)??lookup?.(hole);
    if(!type)continue;
    if(!groups.has(type))groups.set(type,new Set());
    groups.get(type).add(hole.id);
  }
  return groups;
}
import {Vector3} from '/vendor/three.module.js';
import {originalWorldMatrix} from './explosion.js';

