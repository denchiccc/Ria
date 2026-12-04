import {documentLabel} from './document-locale.js';
import {additionalMaterialUnit} from './document-additional-materials.js';

const materialCategories=['Листовые','Столешница','Зеркала и стекла','Погонные материалы','Кромка','Объёмные детали'];
const hardwareCategories=['Системы открывания','Блюм','Наполнение мебели','Лицевая фурнитура','Крепёж','Комплектующие профилей','Подсветка'];
const registerCategories=new Set([...materialCategories,...hardwareCategories,'Дополнительные позиции']);
export const registerCategoryLabel=category=>registerCategories.has(category)?documentLabel(category):category;

// purchasedPartIdentity appends the native extrusion length to piece-based SKUs.
const cutLength=/(?:^| · )Отрезок \d+(?:[.,]\d+)? мм$/u;
const profileFitting=/^(?:уголок|заглушка|соединитель|держатель|крепление|клипса|кронштейн|переходник)\s+.*профил/iu;

// A lighting or handle profile can share its catalogue category with piece fittings.
// Keep measured stock with materials, including when its catalogue category is mixed.
export function registerMaterialSections(rows){
  const materials=new Map(),hardware=new Map();
  for(const row of rows){
    let category=row.category||'Дополнительные позиции';
    const unit=additionalMaterialUnit(row.unit);
    if(category==='Погонные материалы'&&unit==='шт.'&&!cutLength.test(row.code)&&profileFitting.test(row.name)){
      category='Комплектующие профилей';
    }else if(!materialCategories.includes(category)){
      if(unit==='м'||cutLength.test(row.code))category='Погонные материалы';
      else if(unit==='кв.м')category='Листовые';
    }
    const groups=materialCategories.includes(category)?materials:hardware;
    if(!groups.has(category))groups.set(category,[]);
    groups.get(category).push(row);
  }
  const sections=[];
  for(const [title,groups,order] of [['Материалы',materials,materialCategories],['Фурнитура',hardware,hardwareCategories]]){
    if(!groups.size)continue;
    const categories=[...order.filter(category=>groups.has(category)),...[...groups.keys()].filter(category=>!order.includes(category))];
    sections.push({title:documentLabel(title),groups:new Map(categories.map(category=>[category,groups.get(category)]))});
  }
  return sections;
}
