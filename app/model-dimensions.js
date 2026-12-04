import * as THREE from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';
import {mm as dimensionLabel} from './drawing-svg.js';

export {dimensionLabel};

// BZ85 linear dimensions use local X for Size and local Y for Length.
// The object transform places this dimension plane in the model.
export function dimensionPoints(d) {
  return [[0,0,0],[d.size,0,0],[0,d.length,0],[d.size,d.length,0],[d.size/2+d.textOffset,d.length,0]].map(p=>new THREE.Vector3(...p));
}
export function dimensionColor(color) {
  if(!Number.isInteger(color)||color<0||color>0xffffff)return '#008080';
  const rgb=((color&255)<<16)|(color&0xff00)|((color>>>16)&255);
  return '#'+rgb.toString(16).padStart(6,'0');
}

export function projectDimension(points,camera,width,height,{minimumLength=12}={}) {
  const projected=points.map(p=>p.clone().project(camera));
  // Do not project geometry behind the camera or across the near plane.
  if(projected.some(p=>![p.x,p.y,p.z].every(Number.isFinite)||p.z<-1||p.z>1))return null;
  const p=projected.map(p=>({x:(p.x+1)*width/2,y:(1-p.y)*height/2}));
  const [a,b,c,d,t]=p,dx=d.x-c.x,dy=d.y-c.y,length=Math.hypot(dx,dy);
  if(length<minimumLength)return null;
  if(Math.max(...p.map(v=>v.x))<0||Math.min(...p.map(v=>v.x))>width||Math.max(...p.map(v=>v.y))<0||Math.min(...p.map(v=>v.y))>height)return null;
  const u=length>1e-7?{x:dx/length,y:dy/length}:{x:1,y:0},normal={x:-u.y,y:u.x},arrow=Math.min(9,length/5);
  const line=(v,w)=>`M${v.x},${v.y}L${w.x},${w.y}`;
  const extension=(v,w)=>{const x=w.x-v.x,y=w.y-v.y,len=Math.hypot(x,y);return line(v,{x:w.x+(len?x/len*5:0),y:w.y+(len?y/len*5:0)});};
  let path=extension(a,c)+extension(b,d)+line(c,d);
  for(const [tip,sign] of [[c,1],[d,-1]])for(const side of [-1,1])path+=line(tip,{x:tip.x+u.x*arrow*sign+normal.x*3*side,y:tip.y+u.y*arrow*sign+normal.y*3*side});
  let angle=Math.atan2(dy,dx)*180/Math.PI;if(angle>90)angle-=180;if(angle<-90)angle+=180;
  const sign=(c.x-a.x)*normal.x+(c.y-a.y)*normal.y<0?-1:1;
  return {path,length,text:{x:t.x,y:t.y,angle},outward:{x:normal.x*sign,y:normal.y*sign}};
}

export function placeDimensionLabel(projected) {
  // Interactive 3D keeps the BAZIS text anchor, including TextOffset. Screen
  // overlaps are intentional: orbiting, visibility changes or entry ordering
  // must never move an authored label to another dimension or add a leader.
  return {...projected.text,leader:''};
}

const automaticColors={overall:'#304b46',module:'#237064',section:'#375989','section-depth':'#375989',shelf:'#476291',gap:'#835922'};

const automaticPrefixes={overall:'Общ. ',section:'Внут. ','section-depth':'Внут. ',shelf:'Внут. ',gap:'Внут. '};
const fontSizeStorage='bazisview.autoDimensions.fontSize';
const automaticFontSize=value=>{
  const size=value===null||value===''?NaN:Number(value);
  return Number.isFinite(size)?Math.max(8,Math.min(24,Math.round(size))):11;
};

export class ModelDimensions {
  constructor(host,{automatic=false}={}) {
    this.automatic=automatic;
    this.svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    this.svg.classList.add('model-dimensions');if(automatic)this.svg.classList.add('model-dimensions-auto');
    this.svg.setAttribute('aria-label',automatic?'Авторазмеры, мм':'Размеры из БАЗИСа, мм');
    this.svg.setAttribute('role','img');this.svg.setAttribute('hidden','');host.append(this.svg);this.entries=[];this.enabled=false;
  }
  bindFontSizeControl(row){
    if(!this.automatic||!row)return;
    const input=row.querySelector('input[type=range]'),output=row.querySelector('output');
    if(!input||!output)return;
    this.fontSizeControl=row;
    const apply=value=>{
      const size=automaticFontSize(value);
      input.value=String(size);
      input.setAttribute('aria-valuetext',size+' пикселей');
      output.textContent=size+' px';
      this.svg.style.setProperty('--auto-dimension-font-size',size+'px');
      return size;
    };
    let saved=null;
    try{saved=localStorage.getItem(fontSizeStorage);}catch{}
    apply(saved);
    input.addEventListener('input',()=>{
      const size=apply(input.value);
      try{localStorage.setItem(fontSizeStorage,String(size));}catch{}
    });
    row.hidden=!this.enabled;
  }
  setModel(root) {
    this.reset();this.root=root;
    root.traverse(node=>{
      if(!node.userData.modelDimension)return;
      const d=node.userData.modelDimension;
      this.addEntry({node,points:dimensionPoints(d),value:d.value},dimensionColor(d.color));
    });
  }
  setAutomatic(root,entries){
    this.reset();this.root=root;
    for(const entry of entries)this.addEntry(entry,automaticColors[entry.kind]||automaticColors.module);
  }
  addEntry(entry,color){
    const g=document.createElementNS(this.svg.namespaceURI,'g');
    const path=document.createElementNS(this.svg.namespaceURI,'path');
    const text=document.createElementNS(this.svg.namespaceURI,'text');
    if(entry.kind)g.dataset.dimensionKind=entry.kind;
    else g.dataset.dimensionId=entry.node.userData.objectId;
    g.style.color=color;
    const valueLabel=dimensionLabel(entry.value);
    text.textContent=(this.automatic?automaticPrefixes[entry.kind]||'':'')+valueLabel;
    g.append(path,text);this.svg.append(g);
    this.entries.push({...entry,valueLabel,g,path,text});
  }
  setEnabled(enabled){
    this.enabled=enabled&&this.entries.length>0;
    this.svg.toggleAttribute('hidden',!this.enabled);
    if(this.fontSizeControl)this.fontSizeControl.hidden=!this.enabled;
  }
  bounds() {
    const bounds=new THREE.Box3();if(!this.enabled)return bounds;
    this.root.updateMatrixWorld(true);
    for(const e of this.entries)if(visibleInHierarchy(e.node)&&(!e.parts||e.parts.every(visibleInHierarchy)))for(const p of e.points)bounds.expandByPoint(p.clone().applyMatrix4(e.node.matrixWorld));
    return bounds;
  }
  render(camera,width,height) {
    if(!this.enabled)return;
    this.root.updateMatrixWorld(true);camera.updateMatrixWorld(true);this.svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    for(const e of this.entries){
      const projected=visibleInHierarchy(e.node)&&(!e.parts||e.parts.every(visibleInHierarchy))?projectDimension(e.points.map(p=>p.clone().applyMatrix4(e.node.matrixWorld)),camera,width,height,{minimumLength:this.automatic?0:12}):null;
      e.g.setAttribute('display',projected?'inline':'none');if(!projected)continue;
      const {x,y,angle}=placeDimensionLabel(projected);
      e.path.setAttribute('d',projected.path);e.text.setAttribute('transform',`translate(${x} ${y}) rotate(${angle})`);
    }
  }
  reset(){this.entries=[];this.root=null;this.setEnabled(false);this.svg.replaceChildren();}
}
