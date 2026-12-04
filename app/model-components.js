import { contourBounds } from './panel-area.js';
import { isDrillingType } from './fastener-types.js';

export const COMPONENT_CATEGORIES = [
  ['hardware','Фурнитура'], ['fasteners','Крепёж'], ['panels','Панели'],
  ['profiles','Профили'], ['objects','3D-объекты'], ['review','Уточнить'],
];
const labels = Object.fromEntries(COMPONENT_CATEGORIES);
const clean = value => String(value || '').replace(/\s+/g,' ').trim();
export function componentName(value) {
  const [name,...codes] = String(value || '').split('\r');
  return {name:clean(name),code:codes.map(clean).filter(Boolean).join(' · ')};
}
function productGroup(name) {
  const s=name.toLocaleLowerCase('ru');
  if(/ножк|опор[аы]|подпятник/.test(s))return ['hardware','Ножки и опоры'];
  if(/ручк/.test(s))return ['hardware','Ручки'];
  if(/направляющ|метабокс|тандембокс|tandembox/.test(s))return ['hardware','Направляющие и системы ящиков'];
  if(/петл|hinge/.test(s))return ['hardware','Петли'];
  if(/полкодержател/.test(s))return ['hardware','Полкодержатели'];
  if(/площадк|монтажн.*планк|ответн.*планк/.test(s))return ['hardware','Монтажные площадки и планки'];
  if(/навес|подвес/.test(s))return ['hardware','Навесы'];
  if(/толкател|доводчик|подъемник|подъёмник|газлифт/.test(s))return ['hardware','Механизмы'];
  if(/винт|конфирмат|саморез|шуруп|шкант|стяжк|экс?центрик|шток|болт|гайк|шайб|дюбел|rastex|minifix/.test(s))return ['fasteners','Крепёж'];
  return ['hardware','Другая фурнитура'];
}
function drillingOnly(name,code) {
  if(code&&!/^[-–—]\s*отв\.?$/iu.test(code))return false;
  return /^(?:[dдø⌀]\s*)?\d+(?:[.,]\d+)?(?:\s*[xх×*]\s*\d+(?:[.,]\d+)?)?$/i.test(name)
    || /^(?:отверсти|сверлени|присадк|зенковк)/i.test(name);
}
function dimensions(n) {
  try {
    if(n.readIssue) return null;
    const b=contourBounds(n.contour);
    if(!(n.thickness>0&&Number.isFinite(n.thickness)))return null;
    return [b.width,b.height,n.thickness].map(v=>Math.round(v*1000)/1000);
  }catch{return null;}
}

// Count source instances, not rendered meshes, holes or library definitions.
// A compound fitting / imported model is one item; its mesh children are not
// additional purchases. Ordinary BAZIS blocks only organize their children.
export function modelComponents(data) {
  const rows=new Map(),totals=Object.fromEntries(COMPONENT_CATEGORIES.map(([key])=>[key,0]));
  let excludedDrilling=0,unreadable=0;
  function add(n,category,group,extra={}) {
    const def=data.hardwareLibrary?.[n.hardwareRef];
    const identity=componentName(n.name||def?.name);
    const unnamed=!identity.name||/^(?:Объект|3D-объект)$/i.test(identity.name);
    const name=unnamed?`${category==='panels'?'Панель':category==='objects'?'3D-объект':'Без названия'} №${n.id??'—'}`:identity.name;
    const row={category,group,name,code:identity.code,material:'',dimensions:null,quantity:1,unit:'шт.',note:'',...extra};
    if(unnamed)row.note=[row.note,'Название изделия не задано в файле.'].filter(Boolean).join(' ');
    const key=JSON.stringify([category,group,name.toLocaleLowerCase('ru'),row.code,row.material,row.dimensions,row.note]);
    if(rows.has(key))rows.get(key).quantity++;else rows.set(key,row);
    totals[category]++;
  }
  function visit(n) {
    if(n.helper||[1001,6000,8001,9000].includes(n.type))return;
    if(n.type===4001){
      const [category,group]=productGroup(n.name||'');
      add(n,category,group,{note:'Составное изделие: внутренние части учтены вместе.'});return;
    }
    if(n.type===10001||n.type===10000){
      add(n,'objects','3D-объекты',{note:'Объект сцены; назначение для закупки проверьте по модели.'});return;
    }
    if(n.booleanOperation){add(n,'profiles','Составные тела');return;}
    if([4002,2004,999].includes(n.type)){
      const size=dimensions(n);if(!size)unreadable++;
      add(n,n.type===4002?'panels':'profiles',n.type===4002?'Панели':'Профили',{
        material:clean(n.material),dimensions:size,note:size?'':'Размеры не удалось прочитать.',
      });
    }else if(n.type===2001){
      add(n,'profiles','Профили по траектории',{material:clean(n.material)});
    }else if(n.type===2002){
      add(n,'profiles','Тела вращения',{material:clean(n.material)});
    }else if(n.type===3001){
      const def=data.hardwareLibrary?.[n.hardwareRef],identity=componentName(n.name||def?.name);
      const [category,group]=productGroup(identity.name);
      if(def?.drillingOnly||isDrillingType(def?.paramType)){
        if(drillingOnly(identity.name,identity.code)){excludedDrilling++;return;}
        // A named screw can be represented solely by its drilling geometry.
        // Unnamed/unknown drilling records must not become asserted purchases.
        if(group==='Другая фурнитура')add(n,'review','Назначение не определено',{note:'В файле задана присадка; проверьте, относится ли запись к покупному изделию.'});
        else add(n,category,group);
      }else add(n,category,group);
      return;
    }else if(![1002,1005,4004,7004].includes(n.type)){
      add(n,'review','Неподдерживаемый объект',{note:'Тип объекта пока не распознан; проверьте его назначение.'});
    }
    (n.children||[]).forEach(visit);
  }
  (data.objects||[]).forEach(visit);
  const rank=new Map(COMPONENT_CATEGORIES.map(([key],i)=>[key,i]));
  const items=[...rows.values()].sort((a,b)=>rank.get(a.category)-rank.get(b.category)||a.group.localeCompare(b.group,'ru')||a.name.localeCompare(b.name,'ru',{numeric:true})||a.code.localeCompare(b.code,'ru',{numeric:true}));
  return {items:groupComponentRows(items),totals,excludedDrilling,unreadable};
}
export function groupComponentRows(items){
  const groups=new Map();
  for(const source of items){
    const panels=source.category==='panels',name=panels?'Панели':source.name;
    const code=panels?'':source.code||'',unit=source.unit||'шт.';
    const key=JSON.stringify([source.category,clean(name).toLocaleLowerCase('ru'),code.toLocaleLowerCase('ru'),unit]);
    let row=groups.get(key);
    if(!row){row={...source,name,code,unit,dimensions:null,quantity:0,manualQuantity:0,materials:new Set(),notes:new Set()};groups.set(key,row);}
    row.quantity+=source.quantity;row.manualQuantity+=source.manualQuantity||(source.manual?source.quantity:0);
    if(!panels&&source.material)row.materials.add(source.material);
    if(!panels&&source.note)row.notes.add(source.note);
  }
  return [...groups.values()].map(({materials,notes,...row})=>({...row,quantity:Math.round(row.quantity*1000)/1000,material:[...materials].join(' · '),note:[...notes].join(' ')}));
}
export function withManualComponents(report,manualItems=[]){
  const items=groupComponentRows([...report.items,...manualItems.map(row=>({...row,group:labels[row.category],manual:true}))]);
  const rank=new Map(COMPONENT_CATEGORIES.map(([key],i)=>[key,i]));
  items.sort((a,b)=>rank.get(a.category)-rank.get(b.category)||a.group.localeCompare(b.group,'ru')||a.name.localeCompare(b.name,'ru',{numeric:true}));
  const totalsByUnit=Object.fromEntries(COMPONENT_CATEGORIES.map(([key])=>[key,{}]));
  for(const row of items){const units=totalsByUnit[row.category];units[row.unit]=Math.round(((units[row.unit]||0)+row.quantity)*1000)/1000;}
  return {...report,items,totalsByUnit};
}
export function filterComponents(items,{query='',category='all'}={}) {
  const words=clean(query).toLocaleLowerCase('ru').split(' ').filter(Boolean);
  return items.filter(row=>(category==='all'||row.category===category)&&words.every(word=>
    [row.name,row.code,row.material,row.group,labels[row.category],row.dimensions?.join(' ')].join(' ').toLocaleLowerCase('ru').includes(word)));
}
