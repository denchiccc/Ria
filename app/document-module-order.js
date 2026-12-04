import {documentLabel,documentMessage} from './document-locale.js';
import {specialPanelKind} from './document-panel-kinds.js';

const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const serviceOrder={countertop:1,cornice:2,plinth:3};

export function documentModuleServiceKind(module){
  const name=clean(module.node?.name||module.name);
  if(/^(?:столешниц[аы]|countertop|worktop)(?=$|\s)/iu.test(name)||module.parts?.length&&module.parts.some(part=>specialPanelKind(part)==='countertop')&&module.parts.every(part=>['countertop','backsplash'].includes(specialPanelKind(part))))return 'countertop';
  return /^карниз(?=$|\s)/iu.test(name)?'cornice':/^(?:цоколь|плинтус)(?=$|\s)/iu.test(name)?'plinth':null;
}

/** Share the native assembly sequence with the workshop sheets. Source arrays
 * and module objects are never reordered or renamed. */
export function documentModuleSequence(report,modules=report.modules||[]){
  const native=new Map();let next=0;report.root?.traverse?.(node=>native.set(node,next++));
  return modules.map((module,index)=>({module,index})).sort((a,b)=>Number(a.module.node===report.root)-Number(b.module.node===report.root)||(serviceOrder[documentModuleServiceKind(a.module)]||0)-(serviceOrder[documentModuleServiceKind(b.module)]||0)||(native.get(a.module.node)??Infinity)-(native.get(b.module.node)??Infinity)||a.index-b.index).map(item=>item.module);
}

export const documentModuleLabel=module=>[clean(module?.number),clean(module?.name)].filter(Boolean).join(' · ')||documentLabel('Детали вне модулей');

/** Strictly identical parts stay one manufacturing record. Its first module
 * determines the print section; every occurrence retains its own module,
 * source position and name for picking the correct physical pieces. */
export function orderPartDrawingRecords(report,records){
  const sequence=documentModuleSequence(report),ranks=new Map(sequence.map((module,index)=>[module.number,index])),modules=new Map(sequence.map(module=>[module.number,module]));
  const describe=record=>{
    const raw=record.instances?.length?record.instances:[{number:record.number,name:record.name,moduleNumber:record.moduleNumber||record.part?.module?.number||record.frame?.moduleNumber,moduleName:record.moduleName||record.part?.module?.name||record.frame?.moduleName}];
    const instances=raw.map(instance=>({...instance,moduleNumber:clean(instance.moduleNumber),moduleName:clean(modules.get(instance.moduleNumber)?.name||instance.moduleName)})).sort((a,b)=>(ranks.get(a.moduleNumber)??Infinity)-(ranks.get(b.moduleNumber)??Infinity));
    const memberships=new Map();
    for(const instance of instances){const key=JSON.stringify([instance.moduleNumber,instance.moduleName]);if(!memberships.has(key))memberships.set(key,{number:instance.moduleNumber,name:instance.moduleName,quantity:0,numbers:[],names:[]});const member=memberships.get(key);member.quantity++;member.numbers.push(instance.number);if(instance.name&&!member.names.includes(instance.name))member.names.push(instance.name);}
    const moduleMemberships=[...memberships.values()],primaryModule=moduleMemberships[0]||{number:'',name:''};
    return {...record,...(record.instances?{instances}:{}),moduleName:primaryModule.name,moduleMemberships,primaryModule,moduleNumbers:moduleMemberships.map(module=>module.number).filter(Boolean)};
  };
  return records.map((record,index)=>({record:describe(record),index})).sort((a,b)=>(ranks.get(a.record.primaryModule.number)??Infinity)-(ranks.get(b.record.primaryModule.number)??Infinity)||a.index-b.index).map(item=>item.record);
}

export function partModuleLines(record){
  const members=record.moduleMemberships||[{number:record.moduleNumber,name:record.moduleName||record.part?.module?.name||record.frame?.moduleName,quantity:record.quantity||1,numbers:record.numbers||[record.number]}];
  return members.map(module=>documentMessage`Модуль: ${documentModuleLabel(module)}${(record.quantity||1)>1?documentMessage` · ${(module.numbers||[]).join(', ')} · ${module.quantity} шт.`:''}`);
}
