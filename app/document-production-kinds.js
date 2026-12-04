import {isProfilePart} from './document-panel-kinds.js';
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const board=/(?:^|[^\p{L}])(?:л?дсп|л?мдф|хдф|двп|лдф)(?:[^\p{L}]|$)|фанер|стекл|зеркал|камень|кварц|акрил|\b(?:plywood|glass|mirror|stone)\b/iu;
const gola=/(?:^|[^\p{L}])(?:gola|golo|гола|голо)(?=$|[^\p{L}])/iu;

export function isGolaPart(part){
  if(!part)return false;
  for(let node=part.node;node;node=node.parent)if(node.userData?.sourceFormat==='pro100')return false;
  const name=clean(part.name||part.node?.name),material=clean(part.material||part.drawing?.material);
  if(board.test(material)&&!isProfilePart(part))return false;
  if(!gola.test(name+' '+material)){
    if(!isProfilePart(part))return false;
    const context=value=>gola.test(clean(value))&&/^(?:профил|мебельн[^ ]*\s+ручк|ручк|(?:extruded\s+)?profile|handle|gola|golo|гола|голо)/iu.test(clean(value));
    if(context(part.module?.name))return true;
    for(let n=part.node?.parent;n;n=n.parent){if(context(n.name))return true;if(/короб|шкаф|тумб|пенал/iu.test(clean(n.name)))break;}
    return false;
  }
  return isProfilePart(part)||/профил|ручк|handle|profile/iu.test(name+' '+material)||gola.test(material)||/^(?:gola|golo|гола|голо)(?=$|[^\p{L}])/iu.test(name);
}
export const isGolaModule=module=>!!module?.parts?.length&&module.parts.every(isGolaPart);

/** Only panel stock requiring workshop machining. A slot for a purchased
 * profile does not turn a board into that purchased product. */
export function isProductionPanel(part){
  if(!part||isProfilePart(part)||isGolaPart(part))return false;
  if(part.node?.userData?.type!==4002)return false;
  for(let node=part.node;node;node=node.parent)if(node.userData?.sourceFormat==='pro100')return true;
  const material=clean(part.material||part.drawing?.material),name=clean(part.name||part.node?.name);
  if(!board.test(material)&&/сушилк|посудосуш|направляющ|мебельн[^ ]*\s+ручк|петл[яи]|\b(?:drawer\s+slide|dish\s+rack|hinge|handle)\b/iu.test(name+' '+material))return false;
  return true;
}

export function collectGolaCuts(report,{module='all'}={}){
  const chosen=module==='all'?report.parts:(report.modules||[]).find(m=>m.number===module)?.parts||[],rows=new Map();
  for(const part of chosen||[]){
    if(!isGolaPart(part))continue;
    const dimensions=part.drawing?.dimensions||part.dimensions||[];
    const length=part.node?.userData?.type===2004?dimensions[2]:Math.max(...dimensions);
    const valid=Number.isFinite(length)&&length>0,name=clean(part.material)||clean(part.name),value=valid?Math.round(length*100)/100:null;
    const key=JSON.stringify([name.toLocaleLowerCase('ru'),value]);
    if(!rows.has(key))rows.set(key,{name,length:value,quantity:0,parts:[],numbers:[],modules:[],warnings:valid?[]:['Не прочитана длина отрезка; сверьте исходный профиль.']});
    const row=rows.get(key);row.quantity++;row.parts.push(part);row.numbers.push(part.number);if(part.module?.number&&!row.modules.includes(part.module.number))row.modules.push(part.module.number);
  }
  return [...rows.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})||(a.length??Infinity)-(b.length??Infinity));
}
