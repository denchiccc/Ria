import {isDrawingFloor} from './room-names.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const nameKey=value=>clean(value).toLocaleLowerCase('ru');
const round=value=>Math.round(value*1e6)/1e6;
export function additionalMaterialUnit(value){
  const source=clean(value),key=source.toLocaleLowerCase('ru').replace(/\s+/g,'');
  if(!key||/^(?:шт\.?|штук[аи]?)$/u.test(key))return 'шт.';
  if(/^(?:компл\.?|комплект[аы]?)$/u.test(key))return 'компл.';
  if(/^(?:м\.?|м\.?п\.?|пог\.?м\.?)$/u.test(key))return 'м';
  if(/^(?:м[²2]|кв\.?м\.?)$/u.test(key))return 'кв.м';
  if(/^(?:кг|л)\.?$/u.test(key))return key.replace(/\.$/u,'');
  return source;
}

// This traversal is deliberately independent of the geometry inventory: a
// purchased object's descendants can carry consumables without their own mesh.
export function collectDocumentAdditionalMaterials(root,{rooms=new Set(),owner=()=>null}={}){
  const records=[];
  function visit(node){
    const data=node.userData||{};
    if(rooms.has(node)||isDrawingFloor(node)||['helper','dimension','selection-highlight'].includes(data.category))return;
    for(const material of data.additionalMaterials||[]){
      const name=clean(material.name),quantity=Number(material.quantity);
      if(!name||!Number.isFinite(quantity)||quantity<=0)continue;
      records.push({node,module:owner(node),name,quantity,unit:additionalMaterialUnit(material.unit),code:clean(material.article),additionalMaterial:true,ownerId:data.objectId??null,ownerName:clean(node.name)});
    }
    for(const child of node.children||[])visit(child);
  }
  if(root)visit(root);
  return records;
}

export function additionalDocumentMaterialRows(report,{module='all'}={}){
  const selected=module==='all'||!module?null:(report.modules||[]).find(item=>item.number===module);
  if(module!=='all'&&module&&!selected)throw Error('Выберите модуль для дополнительных материалов.');
  const inside=node=>{for(let current=node;current;current=current.parent)if(current===selected?.node)return true;return false;};
  const records=Array.isArray(report.additionalMaterials)?report.additionalMaterials:collectDocumentAdditionalMaterials(report.root,{rooms:report.rooms});
  const scoped=selected?records.filter(record=>record.module===selected||record.module?.number===module||inside(record.node)):records;
  const articles=new Map();
  for(const row of scoped){const key=JSON.stringify([nameKey(row.name),additionalMaterialUnit(row.unit)]);if(!articles.has(key))articles.set(key,new Set());if(clean(row.code))articles.get(key).add(clean(row.code));}
  const groups=new Map();
  for(const row of scoped){
    const name=clean(row.name),unit=additionalMaterialUnit(row.unit),quantity=Number(row.quantity);if(!name||!Number.isFinite(quantity)||quantity<=0)continue;
    const compatible=articles.get(JSON.stringify([nameKey(name),unit])),code=clean(row.code)||(compatible?.size===1?[...compatible][0]:''),key=JSON.stringify([nameKey(name),unit,code]);
    if(!groups.has(key))groups.set(key,{name,code,unit,quantity:0,additionalMaterial:true,additionalQuantity:0,modules:[],sourceNumbers:[],sourceNames:[],sourceOwners:[]});
    const target=groups.get(key);target.quantity=round(target.quantity+quantity);target.additionalQuantity=target.quantity;
    const moduleName=[row.module?.number!=='—'?row.module?.number:'',row.module?.name].filter(Boolean).join(' · ');
    if(moduleName&&!target.modules.includes(moduleName))target.modules.push(moduleName);
    if(!target.sourceNames.includes(name))target.sourceNames.push(name);
    target.sourceOwners.push({id:row.ownerId??row.node?.userData?.objectId??null,name:row.ownerName||clean(row.node?.name),quantity});
  }
  return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})||a.unit.localeCompare(b.unit,'ru')||a.code.localeCompare(b.code,'ru'));
}
