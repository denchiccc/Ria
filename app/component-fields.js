import {getLanguage} from './site-locale.js';

export const COMPONENT_UNITS=['шт.','компл.','пар','м','м²'];
export const MAX_MANUAL_COMPONENTS=200;
export const COMPONENT_CATEGORIES=[
  ['hardware','Фурнитура'], ['fasteners','Крепёж'], ['panels','Панели'],
  ['profiles','Профили'], ['objects','3D-объекты'], ['review','Уточнить'],
];
export const componentTextLimits={name:200,code:100,material:200,note:500};

const snapshotFields=new Set(['id','revision','category','quantity','unit',...Object.keys(componentTextLimits)]);
export function validManualComponentSnapshot(rows){
  if(!Array.isArray(rows)||rows.length>MAX_MANUAL_COMPONENTS)return false;
  const ids=new Set();
  for(const row of rows){
    if(!row||Object.keys(row).some(key=>!snapshotFields.has(key))||
      typeof row.id!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(row.id)||ids.has(row.id)||
      !Number.isSafeInteger(row.revision)||row.revision<1)return false;
    ids.add(row.id);
    for(const [key,limit] of Object.entries(componentTextLimits)){
      if(typeof row[key]!=='string'||row[key].length>limit||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(row[key]))return false;
    }
    const q=row.quantity;
    if(!row.name.trim()||!COMPONENT_CATEGORIES.some(([key])=>key===row.category&&key!=='review')||
      !COMPONENT_UNITS.includes(row.unit)||!Number.isFinite(q)||q<=0||q>1000000||
      Math.abs(q*1000-Math.round(q*1000))>1e-6||
      (row.category==='panels'&&(row.unit!=='шт.'||!Number.isInteger(q))))return false;
  }
  return true;
}

export const ESTIMATE_UNITS=['шт.','компл.','лист','м','м²','чел.-ч','выезд','рейс','услуга'];
const englishUnitLabels={'шт.':'pcs','компл.':'sets','пар':'pairs','лист':'sheets','м':'m','м²':'m²','чел.-ч':'person-hours','выезд':'visits','рейс':'trips','услуга':'services'};
export function unitLabel(unit,language=getLanguage()){
  return language==='en'&&Object.hasOwn(englishUnitLabels,unit)?englishUnitLabels[unit]:unit;
}

const englishComponentGroups={
  'Фурнитура':'Hardware','Крепёж':'Fasteners','Панели':'Panels','Профили':'Profiles','3D-объекты':'3D objects','Уточнить':'Needs review',
  'Ножки и опоры':'Legs and feet','Ручки':'Handles','Направляющие и системы ящиков':'Drawer runners and systems',
  'Петли':'Hinges','Полкодержатели':'Shelf supports','Монтажные площадки и планки':'Mounting plates and rails',
  'Навесы':'Cabinet hangers','Механизмы':'Mechanisms','Другая фурнитура':'Other hardware',
  'Составные тела':'Composite solids','Профили по траектории':'Swept profiles','Тела вращения':'Revolved solids',
  'Назначение не определено':'Unclassified','Неподдерживаемый объект':'Unsupported object',
};
export function componentGroupLabel(group,language=getLanguage()){
  return language==='en'&&Object.hasOwn(englishComponentGroups,group)?englishComponentGroups[group]:group;
}
