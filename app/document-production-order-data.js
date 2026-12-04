import {collectPartDrawingRecords} from './document-part-pages.js';
import {documentEdgeInventory,roundEdgePurchaseMetres} from './document-edge-inventory.js';
import {buildDocumentHardwareInventory} from './document-hardware-inventory.js';
import {buildProductionHardwareInventory} from './document-production-inventory.js';
import {cuttingEdges,cuttingPartSettings,documentBlankSize} from './document-cutting-data.js';
import {registerSheetStock} from './document-register-sheet-stock.js';
import {isProductionPanel} from './document-production-kinds.js';
import {isProfilePart,specialPanelKind} from './document-panel-kinds.js';
import {componentName} from './model-components.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const normalized=value=>clean(value).toLocaleLowerCase('ru');
const finite=n=>Number.isFinite(n)&&n>0;
const number=n=>Math.round(n*1e6)/1e6;
const blankIdentity=n=>Number.isFinite(n)&&Math.abs(n)*1e8<=Number.MAX_SAFE_INTEGER?Math.round(n*1e8)/1e8:n;
const unique=values=>[...new Set(values.filter(Boolean))];
const display=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:3});
const facadeName=/^(?:(?:№|#)?\s*\d+(?:[._-]\d+)*[\s_.:–—-]*)?(?:фасад(?:а|ы|ов)?|фас|фс|ф|дверь|двери|дверца|дверцы|дверка|дверки|facades?|doors?)(?!\p{L})/iu;
const facadeAdjective=/(?:^|[^\p{L}])фасадн(?:ый|ая|ое|ые)(?!\p{L})/iu;
function isFacadeName(value){
  const name=clean(value);
  return facadeName.test(name)||facadeAdjective.test(name);
}
export const isProductionFacadePanel=part=>isProductionPanel(part)&&isFacadeName(part.name||part.node?.name);
const explicitMilling=part=>{
  for(const value of [part.facadeMilling,part.milling,part.drawing?.facadeMilling,part.node?.userData?.facadeMilling])if(typeof value==='string'&&clean(value))return clean(value);
  return '';
};
// Native 2004 is an extrusion, not proof that an object is bought by the metre.
// Only explicitly named soft volumes take this exception; an explicit profile
// product keeps its original length schedule and all source geometry is intact.
const softVolumeName=/(?:^|[^\p{L}])(?:подушк\p{L}*|матрас\p{L}*|сидень\p{L}*|пуф\p{L}*|cushions?|mattress(?:es)?|upholstered\s+(?:seat|back))(?=$|[^\p{L}])/iu;
const explicitProfileProduct=/(?:^|[^\p{L}])(?:профил\p{L}*|уплотнител\p{L}*|синхронизатор\p{L}*|труб\p{L}*|рейлинг\p{L}*|штанг\p{L}*|gola|гола|голо|led|profiles?|extrusions?|tubes?)(?=$|[^\p{L}])/iu;
const softVolume=part=>part.node?.userData?.type===2004&&softVolumeName.test(clean(part.name))&&!explicitProfileProduct.test(clean(part.name)+' '+clean(part.material));

export function productionPositions(numbers){
  const values=unique(numbers),parsed=values.map(value=>/^(.*?)(\d+)$/.exec(String(value)));
  if(parsed.some(value=>!value||/^0\d/.test(value[2])||!Number.isSafeInteger(Number(value[2])))||new Set(parsed.map(value=>value[1])).size!==1)return values.join(', ');
  const prefix=parsed[0]?.[1]||'',indices=parsed.map(value=>Number(value[2])).sort((a,b)=>a-b),ranges=[];
  for(let i=0;i<indices.length;){let j=i;while(j+1<indices.length&&indices[j+1]===indices[j]+1)j++;ranges.push(j-i>=2?`${prefix}${indices[i]}–${prefix}${indices[j]}`:indices.slice(i,j+1).map(value=>prefix+value).join(', '));i=j+1;}
  return ranges.join(', ');
}

export function productionOrderQuantity(quantity,unit){
  if(!Number.isFinite(quantity)||quantity<0)return null;
  return /^(?:шт\.?|компл\.?|комплект|м|м\.?п\.?|пог\.?\s*м|кв\.?\s*м\.?|м[²2])$/iu.test(clean(unit))?Math.ceil(quantity-1e-9):number(quantity);
}

export function productionScope(report,module='all'){
  if(module==='all'||!module)return report;
  const selected=(report.modules||[]).find(item=>item.number===module);
  if(!selected)throw Error('Выберите модуль производственного комплекта.');
  const view={...report,root:selected.node,parts:selected.parts||[],hardware:selected.hardware||[],hardwareRows:selected.hardwareRows||[],modules:[selected]};
  if(Array.isArray(report.frameFacades))view.frameFacades=report.frameFacades.filter(frame=>frame.moduleNumber===module);
  delete view.hardwareAssemblies;delete view.hardwareInventoryRows;
  if(selected.hardwareInventoryRows)view.hardwareInventoryRows=selected.hardwareInventoryRows;
  else Object.assign(view,buildDocumentHardwareInventory(view));
  return view;
}

function edgeCells(part,dimensions){
  const bands=cuttingEdges(part),vertical=dimensions[1]>dimensions[0];
  const value=side=>unique(bands.bySide[side].map(band=>finite(band.thickness)?display(band.thickness)+(band.partial?'*':''):'Кр'+(band.partial?'*':''))).join('/');
  return {D1:value(vertical?'left':'bottom'),D2:value(vertical?'right':'top'),W1:value(vertical?'bottom':'left'),W2:value(vertical?'top':'right')};
}

/** One order dataset feeds the production PDF and both Excel workbooks. The
 * purchase projection never replaces source Ф positions or the 3D model. */
export function documentProductionOrderData(report,{module='all',stamp={},edgeReservePercent=0,cuttingPlan=null,cutting={}}={}){
  const scoped=productionScope(report,module),productQuantity=Number.isSafeInteger(stamp.quantity)&&stamp.quantity>0?stamp.quantity:1;
  const title=clean(stamp.product||report.title)||'Изделие',warnings=[],materials=[],materialGroups=new Map(),partGroups=new Map(),profiles=new Map(),volumes=[];
  const parts=scoped.parts||[],byKey=new Map(parts.map(part=>[part.inventoryKey??part.number,part]));
  const order={title,order:clean(stamp.order),productQuantity,quantity:productQuantity,materials,partMaterials:[],hardware:[],facades:[],warnings};
  const addMaterial=row=>{
    const key=JSON.stringify([row.category,normalized(row.name),clean(row.code),row.unit,row.variant??null]);
    if(!materialGroups.has(key))materialGroups.set(key,{...row,quantity:0,purchaseQuantity:row.purchaseQuantity==null?null:0,note:row.note||'',_notes:[]});
    const item=materialGroups.get(key);item.quantity+=row.quantity;if(row.purchaseQuantity!=null)item.purchaseQuantity+=row.purchaseQuantity;if(row.note)item._notes.push(row.note);return item;
  };
  const planned=new Map();
  for(const group of cuttingPlan?.groups||[])for(const sheet of group.sheets||[])for(const placement of sheet.placements||[])if(placement.sizeAdjustment)planned.set(placement.part,placement.sizeAdjustment);
  for(const [partIndex,part] of parts.entries()){
    const dims=part.drawing?.dimensions||part.dimensions||[];
    if(!finite(dims[0])||!finite(dims[1])){warnings.push(`${part.number}: размеры материала не прочитаны.`);continue;}
    const identity=componentName(part.material||part.name),profile=isProfilePart(part);
    if(softVolume(part)){
      const dimensions=dims.slice(0,3),size=dimensions.map(value=>finite(value)?display(value):'не прочитан').join(' × '),material=clean(part.material)||'Материал не указан';
      const note=`Объёмная мягкая деталь ${size} мм. Исходный материал: ${material}. Уточнить назначение материала; не входит в плитный раскрой.`;
      // The physical position is deliberately part of the identity. Equal
      // boxes and names do not prove equal upholstered shapes or products.
      addMaterial({category:'Объёмные детали',code:componentName(part.name).code,name:clean(part.name)||'Объёмная деталь',unit:'шт.',quantity:1,variant:['native-soft-volume',part.number??null,partIndex],dimensions,sourceMaterial:material,numbers:[part.number].filter(Boolean),note});
      volumes.push({part,dimensions,material,note:`Объёмная мягкая деталь ${size} мм; исходный материал требует проверки.`});
      warnings.push(`${part.number}: ${note}`);continue;
    }
    if(profile){
      const length=part.node?.userData?.type===2004?dims[2]:Math.max(...dims);
      if(finite(length)){
        addMaterial({category:/led|свет|подсвет|лент/iu.test(identity.name)?'Подсветка':/gola|гола|голо|ручк/iu.test(identity.name)?'Лицевая фурнитура':'Погонные материалы',code:identity.code,name:identity.name,unit:'м',quantity:length/1000});
        const key=JSON.stringify([part.material,dims]);
        if(!profiles.has(key))profiles.set(key,{material:part.material,part,length,numbers:[],partKeys:[],names:[],modules:[]});
        const row=profiles.get(key);row.numbers.push(part.displayNumber||part.number);row.partKeys.push(part.inventoryKey??part.number);row.names.push(part.name);row.modules.push(part.module?.number);
      }
      continue;
    }
    if(!isProductionPanel(part))continue;
    const material=identity.name||'Материал не указан',thickness=dims[2],hasThickness=finite(thickness)&&new RegExp(`(?:^|[^0-9])${String(thickness).replace('.', '[.,]')}\\s*мм`, 'iu').test(material);
    const category=specialPanelKind(part)==='countertop'?'Столешница':/^(?:стекло|зеркало|glass|mirror)(?=$|[^\p{L}])/iu.test(material)?'Зеркала и стекла':'Листовые';
    const row=addMaterial({category,code:identity.code,name:material+(finite(thickness)&&!hasThickness?` · ${display(thickness)} мм`:''),sourceMaterial:material,variant:thickness,unit:'кв.м',quantity:dims[0]*dims[1]/1e6});
    if(category==='Листовые'&&cuttingPlan){
      row.sheetParts??=[];
      row.sheetParts.push(part);
    }
  }
  const edges=documentEdgeInventory(scoped,{reservePercent:edgeReservePercent,overhangMm:cutting.edgeOverhang});warnings.push(...edges.warnings);
  for(const edge of edges.rows){
    const variant=[edge.thickness??null,edge.width??null],dimensions=variant.every(finite)?' ('+[edge.width,edge.thickness].map(display).join('×')+' мм)':'';
    const batchMetres=value=>display(value*productQuantity)+' м';
    const note=edges.overhangMm||edges.reservePercent
      ?'На партию: чистый расход '+batchMetres(edge.cleanMetres)+', свес '+batchMetres(edge.overhangMetres)+
        ', запас '+display(edges.reservePercent)+'% — '+batchMetres(edge.reserveMetres)+
        '. Итого '+display(roundEdgePurchaseMetres(edge.purchaseMetres*productQuantity))+' м.'
      :'';
    addMaterial({category:'Кромка',code:edge.code,name:edge.materialName+dimensions,variant,unit:'м',quantity:edge.cleanMetres,
      purchaseQuantity:edge.purchaseMetres,note});
  }
  const hardware=buildProductionHardwareInventory(report,{module});
  for(const row of hardware.rows){
    order.hardware.push({...row,baseQuantity:row.quantity,quantity:number(row.quantity*productQuantity)});
  }
  for(const row of materialGroups.values()){
    const net=number(row.quantity),forOrder=(row.purchaseQuantity??row.quantity)*productQuantity;
    const {_notes,purchaseQuantity,sheetParts,...visible}=row;
    if(sheetParts)Object.assign(visible,registerSheetStock(cuttingPlan,sheetParts,productQuantity));
    materials.push({...visible,quantity:net,orderQuantity:productionOrderQuantity(forOrder,row.unit),note:unique(_notes).join('; ')});
  }
  // The purchase projection has already applied its technical identity rules;
  // do not merge its distinct rows again merely because display names match.
  for(const row of hardware.rows)materials.push({...row,orderQuantity:productionOrderQuantity(row.quantity*productQuantity,row.unit)});
  for(const record of collectPartDrawingRecords(scoped)){
    if(record.kind==='frame'){
      const frame=record.frame,width=frame.width,height=frame.height;
      if(!finite(width)||!finite(height))continue;
      const row={number:record.number,numbers:record.numbers,name:record.names.join(' / '),quantity:record.quantity*productQuantity,baseQuantity:record.quantity,blankLength:Math.max(width,height),blankWidth:Math.min(width,height),finishedLength:Math.max(width,height),finishedWidth:Math.min(width,height),thickness:null,edges:{D1:'',D2:'',W1:'',W2:''},grooves:'',notes:'Рамочный фасад',kind:'frame'};
      row.positionText=productionPositions(record.numbers);row.modules=record.moduleNumbers;
      const key=JSON.stringify([record.material,null]);if(!partGroups.has(key))partGroups.set(key,{material:record.material,thickness:null,rows:[]});partGroups.get(key).rows.push(row);
      order.facades.push({position:record.numbers.join(', '),quantity:row.quantity,thickness:null,material:record.material,name:row.name,length:row.finishedLength,width:row.finishedWidth});continue;
    }
    const split=new Map();
    for(const instance of record.instances){
      const part=byKey.get(instance.inventoryKey??instance.nativePosition??instance.number)||record.part,dims=part.drawing?.dimensions||part.dimensions||[];
      if(!dims.slice(0,3).every(finite)){warnings.push(`${instance.number}: размеры детали не прочитаны.`);continue;}
      const settings=cuttingPartSettings(part,{subtractEdges:cutting.subtractEdges===true,jointing:cutting.jointing===true,jointingAllowance:cutting.jointingAllowance},cutting.parts,cutting.materials);
      const blank=planned.has(part)?{adjustment:planned.get(part)}:documentBlankSize(part,settings);
      const source=blank.adjustment,blankDimensions=source?[source.width,source.height]:[null,null];
      const note=blank.error?.reason||(source?.glueAllowance>0?`На склейку +${source.glueAllowance.toLocaleString('ru')} мм на сторону`:'');
      if(blank.error)warnings.push(`${part.number}: ${note}`);
      const milling=explicitMilling(part),key=JSON.stringify([blankDimensions.map(blankIdentity),note,milling]);
      if(!split.has(key))split.set(key,{part,dims,blankDimensions,notes:note,milling,instances:[]});split.get(key).instances.push(instance);
    }
    for(const entry of split.values()){
      const {part,dims,blankDimensions,instances}=entry,numbers=instances.map(instance=>instance.number);
      const row={number:numbers[0],numbers,partKeys:instances.map(instance=>instance.inventoryKey??instance.nativePosition??instance.number),name:unique(instances.map(instance=>instance.name)).join(' / '),quantity:instances.length*productQuantity,baseQuantity:instances.length,blankLength:blankDimensions.every(finite)?Math.max(...blankDimensions):null,blankWidth:blankDimensions.every(finite)?Math.min(...blankDimensions):null,finishedLength:Math.max(dims[0],dims[1]),finishedWidth:Math.min(dims[0],dims[1]),thickness:dims[2],edges:edgeCells(part,dims),grooves:unique((part.drawing?.grooves||[]).map(groove=>clean(groove.name)||'Паз')).join('; '),notes:entry.notes,kind:'panel'};
      row.positionText=productionPositions(numbers);row.modules=unique(instances.map(instance=>instance.moduleNumber));
      const key=JSON.stringify([record.material,dims[2]]);if(!partGroups.has(key))partGroups.set(key,{material:record.material,thickness:dims[2],rows:[]});partGroups.get(key).rows.push(row);
      // The same manufacturing record can include aliases with different roles.
      const facades=instances.filter(instance=>isFacadeName(instance.name));
      if(facades.length)order.facades.push({position:facades.map(instance=>instance.number).join(', '),quantity:facades.length*productQuantity,thickness:dims[2],material:record.material,name:unique(facades.map(instance=>instance.name)).join(' / '),length:row.finishedLength,width:row.finishedWidth,milling:entry.milling});
    }
  }
  for(const profile of profiles.values()){
    const key=JSON.stringify([profile.material,'profile']);
    if(!partGroups.has(key))partGroups.set(key,{material:profile.material,thickness:null,kind:'profile',rows:[]});
    partGroups.get(key).rows.push({number:profile.numbers[0],numbers:profile.numbers,partKeys:profile.partKeys,positionText:productionPositions(profile.numbers),name:unique(profile.names).join(' / '),quantity:profile.numbers.length*productQuantity,baseQuantity:profile.numbers.length,blankLength:profile.length,blankWidth:null,finishedLength:profile.length,finishedWidth:null,thickness:null,edges:{D1:'',D2:'',W1:'',W2:''},grooves:'',notes:'',kind:'profile',modules:unique(profile.modules)});
  }
  for(const volume of volumes){
    const {part,dimensions:dims,material,note}=volume,numbers=[part.displayNumber||part.number].filter(Boolean),key=JSON.stringify([material,dims[2],'volume']);
    if(!partGroups.has(key))partGroups.set(key,{material,thickness:finite(dims[2])?dims[2]:null,kind:'volume',rows:[]});
    partGroups.get(key).rows.push({number:numbers[0],numbers,partKeys:[part.inventoryKey??part.number],positionText:productionPositions(numbers),name:part.name,quantity:productQuantity,baseQuantity:1,blankLength:null,blankWidth:null,finishedLength:Math.max(dims[0],dims[1]),finishedWidth:Math.min(dims[0],dims[1]),thickness:finite(dims[2])?dims[2]:null,dimensions:dims.slice(),edges:{D1:'',D2:'',W1:'',W2:''},grooves:'',notes:note,kind:'volume',modules:[part.module?.number].filter(Boolean)});
  }
  order.partMaterials=[...partGroups.values()].sort((a,b)=>a.material.localeCompare(b.material,'ru',{numeric:true})||(a.thickness??0)-(b.thickness??0));
  order.warnings=unique(warnings);return order;
}
