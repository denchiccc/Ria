import * as THREE from '/vendor/three.module.js';
import { visibleInHierarchy } from './panel-visibility.js';
import {HardwareBatches} from './hardware-batches.js';

export const HARDWARE_COLORS = [
  {id:'hinges',label:'Петли',color:0xa855f7,match:/петл|hinge/iu},
  {id:'slides',label:'Направляющие',color:0x078da6,match:/направляющ|метабокс|тандембокс|tandem|metabox|drawer.?slide/iu},
  {id:'handles',label:'Ручки',color:0xd3488c,match:/ручк|handle|knob/iu},
  {id:'supports',label:'Опоры',color:0x269654,match:/ножк|опор|подпятник|\bleg\b|foot/iu},
  {id:'lifts',label:'Подъёмники',color:0xe27b13,match:/газлифт|подъ[её]мн|авентос|aventos|lift/iu},
  {id:'dowels',label:'Шканты',color:0xc35429,match:/шкант|dowel/iu},
  {id:'screws',label:'Винты и саморезы',color:0x297bea,match:/винт|саморез|шуруп|конфирмат|screw|bolt/iu},
  {id:'joints',label:'Стяжки и держатели',color:0xb08a00,match:/стяжк|эксцентрик|растекс|rafix|rastex|держател|уголок/iu},
  {id:'other',label:'Другая фурнитура',color:0x7460be,match:/.*/}
];
export const hardwareColor = name => HARDWARE_COLORS.find(group=>group.match.test(name||''));

// Borrow geometry in a separate scene. The overlay never changes original
// materials, bounds, picking, shadows, AR exports, or animation transforms.
export class HardwareHighlight {
  constructor(root,{fittings=new Map()}={}) {
    this.root=root;this.scene=new THREE.Scene();this.entries=[];this.materials=new Map();
    this.scene.add(new THREE.HemisphereLight(0xffffff,0x647082,2.3));
    const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(3,5,7);this.scene.add(light);
    root.traverse(source=>{
      if(!source.isMesh)return;
      let owner=null;
      for(let node=source;node&&node!==root.parent;node=node.parent){
        if(node.isGroup&&(node.userData.category==='hardware'||node.userData.type===4001||fittings.has(node)))owner=node;
      }
      if(!owner)return;
      const group=hardwareColor(owner.name);
      if(!this.materials.has(group.id))this.materials.set(group.id,new THREE.MeshStandardMaterial({color:group.color,emissive:group.color,emissiveIntensity:.18,roughness:.65,metalness:0,side:THREE.DoubleSide}));
      const overlay=new THREE.Mesh(source.geometry,this.materials.get(group.id));overlay.matrixAutoUpdate=false;
      overlay.name=owner.name;this.scene.add(overlay);this.entries.push({source,overlay,group});
    });
    this.groups=HARDWARE_COLORS.filter(group=>this.materials.has(group.id));
    this.batches=new HardwareBatches(this.scene,{eligible:o=>o.isMesh});
  }
  sync(){
    this.root.updateWorldMatrix(true,true);
    for(const {source,overlay} of this.entries){overlay.visible=visibleInHierarchy(source);overlay.matrix.copy(source.matrixWorld);overlay.matrixWorldNeedsUpdate=true;}
  }
  render(renderer,camera){
    if(!this.entries.length)return;
    this.sync();
    const autoClear=renderer.autoClear;
    try {
      renderer.autoClear=false;
      // Keep the furniture's color but start a depth buffer for hardware alone,
      // so hidden fittings show through panels while retaining their own shape.
      renderer.clearDepth();this.batches.render(this.scene,camera,1,()=>renderer.render(this.scene,camera),{lod:false});
    }finally{renderer.autoClear=autoClear;}
  }
  dispose(){this.batches.dispose();for(const material of this.materials.values())material.dispose();this.materials.clear();this.entries=[];this.scene.clear();}
}
export function hardwareLegend(element,highlight,enabled){
  element.hidden=!enabled;element.replaceChildren();if(!enabled)return;
  const hint=document.createElement('p');hint.className='control-hint';hint.textContent=highlight?.entries.length?'Крепёж виден сквозь детали. Цвета обозначают типы фурнитуры.':'В этой модели нет распознанной геометрии крепежа.';element.append(hint);
  for(const group of highlight?.groups||[]){const item=document.createElement('span');item.className=`hardware-key hardware-${group.id}`;item.textContent=group.label;element.append(item);}
}
