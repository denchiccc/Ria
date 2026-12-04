import * as THREE from '/vendor/three.module.js';
import {productionPanelKey} from './part-identity.js';
import {originalWorldMatrix} from './assembly-data.js';

const clean=v=>String(v??'').replace(/\s+/g,' ').trim();
const rounded=n=>Math.abs(n)<1e-9?0:Math.round(n*1e8)/1e8;
const normalized=value=>Array.isArray(value)?value.map(normalized):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,normalized(value[k])])):typeof value==='number'?rounded(value):value;
const key=value=>JSON.stringify(normalized(value));
const rigid=matrix=>{
  if(!matrix.elements.every(Number.isFinite)||Math.abs(matrix.determinant()-1)>1e-6)return false;
  const x=new THREE.Vector3().setFromMatrixColumn(matrix,0),y=new THREE.Vector3().setFromMatrixColumn(matrix,1),z=new THREE.Vector3().setFromMatrixColumn(matrix,2);
  return [x,y,z].every(v=>Math.abs(v.lengthSq()-1)<1e-6)&&Math.abs(x.dot(y))+Math.abs(x.dot(z))+Math.abs(y.dot(z))<1e-6;
};
function roles(part,module){
  let name=clean(part.name);for(let n=part.node;n&&n!==module.node;n=n.parent)name+=' '+clean(n.name);
  return [/(?:фасад|двер[ьицы]|facade|door|\bfront\b)/iu,/(?:задн.{0,12}стен|задник|\bback(?:board| panel)?\b|rear panel)/iu,/ящик|drawer/iu,/полк|перегород|shel[fv]|partition/iu,/дно|основан|bottom|base/iu].map(r=>r.test(name));
}
function hardwareShape(record,owners,inverse){
  if(!record.node||!Number.isFinite(record.quantity??1)||(record.quantity??1)<=0)return null;
  const meshes=[];let valid=true,vertices=0;
  function visit(node){
    if(node!==record.node&&owners.has(node))return;
    if(['helper','dimension','selection-highlight'].includes(node.userData?.category))return;
    if(node.isMesh&&['hardware','object','panel'].includes(node.userData?.category)){
      const p=node.geometry?.getAttribute('position'),index=node.geometry?.index,matrix=inverse.clone().multiply(originalWorldMatrix(node));
      if(!p||p.count<3||!rigid(matrix)){valid=false;return;}
      // Large purchased mesh assets stay separate rather than allocating an
      // unbounded second triangle representation merely to save a drawing.
      vertices+=index?.count??p.count;if(vertices>200000){valid=false;return;}
      const positions=[];for(let i=0;i<(index?.count??p.count);i++){const at=index?index.getX(i):i;if(!Number.isInteger(at)||at<0||at>=p.count){valid=false;return;}positions.push(p.getX(at),p.getY(at),p.getZ(at));}
      if(!positions.every(Number.isFinite)){valid=false;return;}
      const materials=(Array.isArray(node.material)?node.material:[node.material]).map(m=>({name:clean(m?.name),source:clean(m?.userData?.bazisMaterial),color:m?.color?.getHexString?.()??null,opacity:m?.opacity??1,texture:clean(m?.map?.name||m?.map?.userData?.sourcePath)}));
      const attributes={};for(const name of ['normal','uv']){const a=node.geometry.getAttribute(name);if(a){const values=Array.from(a.array);if(!values.every(Number.isFinite)){valid=false;return;}attributes[name]={itemSize:a.itemSize,values};}}
      meshes.push(key({matrix:matrix.elements,positions,attributes,materials,groups:node.geometry.groups.map(g=>[g.start,g.count,g.materialIndex])}));
    }
    for(const child of node.children||[])visit(child);
  }
  visit(record.node);if(!valid||!meshes.length)return null;
  return key({code:clean(record.code),name:clean(record.code)?'':clean(record.name),material:clean(record.material),unit:clean(record.unit)||'шт.',quantity:record.quantity??1,meshes:meshes.sort()});
}

/** Complete manufacture + local assembly identity. Missing information never
 * becomes evidence that two similarly sized cabinets are interchangeable. */
export function productionModuleIdentity(module){
  if(!module?.node||module.node.userData?.type!==1005||!module.parts?.length||!Array.isArray(module.hardware)||!Array.isArray(module.hardwareRows))return null;
  let world,inverse;try{world=originalWorldMatrix(module.node);if(!rigid(world))return null;inverse=world.clone().invert();}catch{return null;}
  const up=new THREE.Vector3(0,1,0).transformDirection(inverse).toArray(),parts=[];
  for(const part of module.parts){
    const panel=productionPanelKey(part);if(!panel||!part.node)return null;
    const matrix=inverse.clone().multiply(originalWorldMatrix(part.node));if(!rigid(matrix))return null;
    parts.push({part,slot:key({panel,matrix:matrix.elements,roles:roles(part,module)})});
  }
  const owners=new Set([...module.parts,...module.hardware].map(p=>p.node)),hardware=[];
  for(const record of module.hardware){const shape=hardwareShape(record,owners,inverse);if(!shape)return null;hardware.push({record,slot:shape});}
  // Manual/unmodelled rows cannot silently share the proof of real bodies.
  const rows=module.hardwareRows.map(h=>({code:clean(h.code),name:clean(h.code)?'':clean(h.name),unit:clean(h.unit)||'шт.',quantity:h.quantity??1}));
  if(rows.some(r=>!Number.isFinite(r.quantity)||r.quantity<=0))return null;
  return {key:key({up,parts:parts.map(p=>p.slot).sort(),hardware:hardware.map(h=>h.slot).sort(),rows:rows.map(key).sort()}),parts,hardware};
}

export function groupDocumentModules(modules){
  const map=new Map(),groups=[],slots=new Map();
  for(const module of modules){
    const identity=productionModuleIdentity(module);let group=identity?map.get(identity.key):null;
    if(!group){group={representative:module,modules:[],quantity:0,identityComplete:!!identity,partGroups:module.parts.map(part=>({part,instances:[]}))};groups.push(group);if(identity){map.set(identity.key,group);slots.set(group,identity.parts.map(p=>p.slot));}}
    group.modules.push(module);group.quantity++;
    if(identity){const buckets=new Map();for(const p of identity.parts){if(!buckets.has(p.slot))buckets.set(p.slot,[]);buckets.get(p.slot).push(p.part);}
      for(const [i,slot]of slots.get(group).entries())group.partGroups[i].instances.push({part:buckets.get(slot).shift(),module});
    }else for(const [i,part]of module.parts.entries())group.partGroups[i].instances.push({part,module});
  }
  return groups;
}

export function moduleGroupText(group){
  return group.quantity>1?`Идентичные модули: ${group.quantity} шт. — ${group.modules.map(m=>`${m.number} · ${m.name}`).join('; ')}. Один чертёж относится ко всем перечисленным модулям.`:'';
}
export function markModuleGroup(page,group){
  page.moduleNumbers=group.modules.map(m=>m.number);page.moduleNames=group.modules.map(m=>m.name);page.moduleGroupQuantity=group.quantity;
  page.moduleInstances=group.modules.map(m=>({number:m.number,name:m.name}));
}
