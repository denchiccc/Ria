import {componentName} from './model-components.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();

// Read only the component's own material: a child fastener's material must
// never turn its parent panel into a purchased component.
export function documentInventoryPart(node){
  const drawing=node.userData.drawing;
  let material=drawing?.material;
  function visit(current){
    if(material||current!==node&&current.isGroup&&['part','hardware'].includes(current.userData.category))return;
    if(current.isMesh)material=(Array.isArray(current.material)?current.material:[current.material]).map(m=>m?.userData?.bazisMaterial).find(Boolean);
    for(const child of current.children)visit(child);
  }
  if(!material)visit(node);
  return {node,name:clean(node.name),material:clean(material),materialSource:material,drawing};
}

// Native profiles often have an automatic name such as "Профиль4". Preserve
// the product/SKU in their material and distinguish actual cut lengths, not
// the stock length printed in that product's name.
export function purchasedPartIdentity(part){
  const identity=componentName(part.node.name),material=componentName(part.materialSource||part.drawing?.material||part.material);
  const generic=!identity.name||/^(?:профил[ьяеи]?|панел[ьи]?|деталь|объект|горизонтальная|вертикальная|фронтальная|profile|panel|part)[\s\d_.-]*$/iu.test(identity.name);
  const name=generic&&material.name?material.name:identity.name||material.name||'Покупное изделие';
  const codes=[identity.code,material.code].filter((value,index,all)=>value&&all.indexOf(value)===index);
  if(part.node.userData.type===2004){
    const length=part.dimensions?.[2];
    if(Number.isFinite(length)&&length>0)codes.push(`Отрезок ${String(Math.round(length*1000)/1000).replace('.',',')} мм`);
  }
  return {name,code:codes.join(' · ')};
}
