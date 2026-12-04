import {buildDocumentHardwareInventory,documentHardwareIdentity,isGeneralDocumentFastener,isDocumentDrillingPlaceholder} from './document-hardware-inventory.js';
import {componentName} from './model-components.js';
import {additionalDocumentMaterialRows,additionalMaterialUnit} from './document-additional-materials.js';

export const PRODUCTION_CATEGORY_ORDER=['Листовые','Кромка','Столешница','Системы открывания','Блюм','Наполнение мебели','Лицевая фурнитура','Крепёж','Подсветка','Погонные материалы'];
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const round=value=>Math.round(value*1e6)/1e6;
const unit=additionalMaterialUnit;
const article=value=>{const code=clean(value);return code&&!/^(?:[-–—]|[-–—]\s*отв\.?|без артикула|нет|n\/?a)$/iu.test(code)?code:'';};
const ordinal=/^\d+[\s_.-]+(?=(?:опора|ножка|петля|ручка|направляющая|крепление|клипса|основание|замок|полкодержатель|сушилка|профиль)(?=$|[\s_.,]))/iu;
const displayName=value=>clean(value).replace(ordinal,'').replace(/_/g,' ').replace(/\s+/g,' ').trim();
const normalizedName=value=>displayName(value).toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/(\d),(?=\d)/gu,'$1.').replace(/(\d)\s*[xх×*]\s*(?=\d)/gu,'$1×').replace(/[,;:]+/g,' ').replace(/\s+/g,' ').trim();
const internalFields=['sourceNumbers','sourceNames','sourceInventoryNumbers','modules','sourceContainers','sourceOwners'];
const values=value=>Array.isArray(value)?value.filter(Boolean):value?[value]:[];
function provenance(row){return {sourceNumbers:values(row.sourceNumbers?.length?row.sourceNumbers:row.sourceNumber),sourceNames:[clean(row.name)].filter(Boolean),sourceInventoryNumbers:values(row.number),modules:values(row.modules),sourceContainers:values(row.sourceContainers),sourceOwners:values(row.sourceOwners)};}
function merge(target,source){
  target.quantity=round(target.quantity+source.quantity);target.manualQuantity=round((target.manualQuantity||0)+(source.manualQuantity||0));
  target.sourcePurchaseQuantity=round((target.sourcePurchaseQuantity||0)+(source.sourcePurchaseQuantity||0));
  target.additionalQuantity=round((target.additionalQuantity||0)+(source.additionalQuantity||0));if(source.additionalMaterial)target.additionalMaterial=true;
  for(const key of internalFields)target[key]=[...new Set([...(target[key]||[]),...(source[key]||[])])];
  if(source.components)target.components=(target.components||[]).concat(source.components);
}
export function isProductionTechnicalRow(row){
  const name=displayName(row.name);
  return !article(row.code)&&!(row.manualQuantity>0)&&(/(?:зона|область)\s+(?:установки|монтажа|открывания|выдвижения)|габаритн[а-яё]*\s+рамк/iu.test(name)||/^(?:вычитание|объединение|пересечение)(?:\s+тел)?[\s_\d.-]*$/iu.test(name));
}

export function productionHardwareCategory(row){
  if(PRODUCTION_CATEGORY_ORDER.includes(row.category))return row.category;
  const name=clean(row.name),text=name+' '+clean(row.code);
  if(isGeneralDocumentFastener({...row,container:false,orderable:true}))return 'Крепёж';
  if(/подсвет|светильник|светодиод|\bled\b|блок\s+питания|диммер|трансформатор|выключател|датчик|кабел|провод/iu.test(text))return 'Подсветка';
  if(/\bblum\b|блюм|tandem|тандем|movento|legrabox|aventos|clip\s*(?:top|ответн)|blumotion|tip[- _]?on/iu.test(text))return 'Блюм';
  if(/gola|гола|голо|профил|шина|планка\s+для\s+(?:за|на)?вес/iu.test(name))return 'Погонные материалы';
  if(/петл|направляющ|доводчик|толкател|газлифт|подъем|подъём|подьем|подъ?[её]мник|hinge|drawer\s+(?:slide|runner)/iu.test(name))return 'Системы открывания';
  if(/ручк|опор|ножк|подпятник|клипса\s+(?:к|для).*ножк|крепление\s+клипсы|основан.*опор|handle|knob|\bleg\b/iu.test(name))return 'Лицевая фурнитура';
  return 'Наполнение мебели';
}

function family(name){
  if(footBase({name}))return 'leg-base';
  if(/крепление.*клипс/iu.test(name))return 'clip-mount';
  if(/клипс/iu.test(name))return 'clip';
  if(/опор|ножк|подпятник|\bleg\b|\bfoot\b/iu.test(name))return 'leg';
  if(/ответн.*планк|монтажн.*планк/iu.test(name))return 'hinge-plate';
  if(/петл|hinge/iu.test(name))return 'hinge';
  if(/царг|боковин.*(?:tandem|ящик)/iu.test(name))return 'drawer-side';
  if(/релинг/iu.test(name))return 'drawer-rail';
  if(/направляющ|tandem|movento|legrabox|drawer\s+(?:slide|runner)/iu.test(name))return 'slide';
  if(/замок/iu.test(name))return 'lock';
  if(/кронштейн|bracket/iu.test(name))return 'bracket';
  if(/полкодержател/iu.test(name))return 'shelf-pin';
  if(/посудосуш|сушилк/iu.test(name))return 'dish-rack';
  if(/корзин|бутылочниц/iu.test(name))return 'pull-out-storage';
  if(/ручк|handle|knob/iu.test(name))return 'handle';
  if(/конфирмат|евро.*винт/iu.test(name))return 'confirmat';
  if(/шкант|dowel/iu.test(name))return 'dowel';
  if(/саморез|шуруп|screw/iu.test(name))return 'screw';
  if(/профил|шина/iu.test(name))return 'profile';
  const normalized=normalizedName(name);
  return /^(?:покупное\s*изделие|комплектующ[а-яё]*|фурнитура|изделие|деталь|объект|сборка|assembly|part|item)[\s_№#.-]*\d*$/iu.test(normalized)?'':'other:'+(normalized.split(/\s+/)[0]||'');
}
function traits(row){
  let name=normalizedName(row.name),code=normalizedName(row.code);
  if(code)name=name.replaceAll(code,' ');
  // A bare source label and its detailed article name may be aliases. Actual
  // sizes, handedness, finish and mechanism variants remain separate evidence.
  const result=new Set([...name.matchAll(/\d+(?:\.\d+)?/g)].map(match=>'n:'+Number(match[0])));
  if(row.assemblyIdentity)result.add('assembly:'+row.assemblyIdentity);
  for(const [id,pattern]of [['no-soft-close',/без\s+доводчик[а-яё]*/giu],['no-blumotion',/без\s+blumotion/giu],['no-tip-on',/без\s+tip[- _]?on/giu]])if(pattern.test(name)){result.add(id);name=name.replace(pattern,' ');}
  for(const [id,pattern]of [
    ['left',/(?:^|[^\p{L}])лев[а-яё]*|\bleft\b/iu],['right',/(?:^|[^\p{L}])прав[а-яё]*|\bright\b/iu],
    ['black',/черн[а-яё]*|чёрн[а-яё]*|\bblack\b/iu],['white',/бел[а-яё]*|\bwhite\b/iu],['grey',/сер[а-яё]*|\bgr[ae]y\b/iu],
    ['nickel',/никел[а-яё]*|\bnickel\b/iu],['chrome',/хром[а-яё]*|\bchrome\b/iu],['gold',/золот[а-яё]*|\bgold\b/iu],
    ['inset',/вкладн[а-яё]*|внутренн[а-яё]*|\binset\b/iu],['overlay',/(?:^|[^\p{L}])накладн[а-яё]*|\boverlay\b/iu],['half-overlay',/полунакладн[а-яё]*/iu],
    ['tip-on',/tip[- _]?on|тип[- _]?он/iu],['blumotion',/blumotion/iu],['soft-close',/доводчик|soft[- ]close/iu],
    ['full-extension',/полн[а-яё]*\s+выдвиж/iu],['partial-extension',/частичн[а-яё]*\s+выдвиж/iu],
  ])if(pattern.test(name))result.add(id);
  return [...result].sort();
}
const subset=(a,b)=>a.every(value=>b.includes(value));
const exactKey=row=>JSON.stringify([normalizedName(row.name),article(row.code),unit(row.unit),row.assemblyIdentity||'']);
const physicalKey=row=>JSON.stringify([normalizedName(row.name),article(row.code),unit(row.unit)]);
const nativeRecord=source=>({...source,...(source.purchasedPart?source:documentHardwareIdentity(source.node,source)),unit:unit(source.unit),quantity:Number(source.quantity??1)});
const componentSignature=rows=>JSON.stringify(rows.map(row=>[physicalKey(row),round(row.quantity)]).sort((a,b)=>a[0].localeCompare(b[0])));
const isWithin=(node,parent)=>{for(let current=node;current;current=current.parent)if(current===parent)return true;return false;};
function wholeSystemName(value){
  const name=normalizedName(componentName(value).name);
  const brand=/(?:tandembox|тандембокс|metabox|метабокс|legrabox|леграбокс|merivobox|меривобокс|aventos|авентос)/iu;
  if(/^(?:комплект|набор|систем[аы])(?=$|[^\p{L}])/iu.test(name)&&/выдвиж|подъем|подъём|открыв|направляющ|старт|boyard|боярд|blum|блюм/iu.test(name))return true;
  if(/^(?:tandembox|тандембокс|metabox|метабокс|legrabox|леграбокс|merivobox|меривобокс|aventos|авентос)(?=$|[^\p{L}])/iu.test(name)&&brand.test(name)&&!/(?:направляющ|заглушк|креплен|держател|релинг|рейлинг|царг|планк|передн[а-яё]*\s+панел|боковин|рычаг|пружин)/iu.test(name))return true;
  return /^(?:сушк[ааи]|сушилка|посудосушитель|выдвижная\s+корзина|выкатная\s+корзина|бутылочница|волшебный\s+уголок)(?=$|[\s,.-])/iu.test(name);
}
function normalizeCommercialUnits(rows){
  const singular=new Set(rows.filter(row=>article(row.code)&&row.unit==='шт.').map(row=>article(row.code)));
  return rows.map(row=>row.assembly&&!(row.manualQuantity>0)&&row.unit==='компл.'&&singular.has(article(row.code))?{...row,unit:'шт.',sourceGeneratedAssemblyUnit:true}:row);
}
function purchaseChildren(parent,source){
  const children=new Map();for(const row of source){if(!children.has(row.parentNumber))children.set(row.parentNumber,[]);children.get(row.parentNumber).push(row);}
  const result=[],seen=new Set();
  function visit(row){if(seen.has(row))return;seen.add(row);for(const child of children.get(row.number)||[]){if(isGeneralDocumentFastener(child)||isProductionTechnicalRow(child))continue;if(child.container||child.orderable===false)visit(child);else result.push(child);}}
  visit(parent);return result;
}
function scopedPurchases(report,root,hardware){
  return buildDocumentHardwareInventory({...report,root,hardware,hardwareRows:[],parts:(report.parts||[]).filter(part=>isWithin(part.node,root))}).hardwareInventoryRows.filter(row=>!row.container&&row.orderable!==false&&!row.childrenIncluded&&!isProductionTechnicalRow(row)&&!isGeneralDocumentFastener(row));
}
function semanticSystems(report,source,eligible){
  const selected=new Set((report.hardware||[]).map(row=>row.node)),records=(report.hardware||[]).map(nativeRecord),candidates=source.filter(row=>row.container&&row.assembly&&wholeSystemName(row.name)),consumed=new Set(),nativeConsumed=new Set(),systems=[];
  const byNumber=new Map(eligible.map(row=>[row.number,row]));
  for(const parent of candidates.sort((a,b)=>(a.depth||0)-(b.depth||0))){
    const childSource=purchaseChildren(parent,source),children=childSource.map(child=>byNumber.get(child.number)).filter(Boolean);
    if(children.length<2||children.length!==childSource.length||children.some(child=>consumed.has(child.number)))continue;
    const per=children.map(child=>({...child,quantity:round(child.quantity/parent.quantity)}));
    let matched=[];
    if(records.length){
      const scopes=new Set();for(const record of records)for(let node=record.node?.parent;node;node=node.parent){if(normalizedName(componentName(node.name).name)===normalizedName(parent.name))scopes.add(node);if(node===report.root)break;}
      for(const scope of scopes){
        if(/^(?:суш|посудосуш|выдвижная\s+корзина|выкатная\s+корзина|бутылочница|волшебный\s+уголок)/iu.test(normalizedName(parent.name))&&(report.parts||[]).some(part=>isWithin(part.node,scope)))continue;
        let missing=false;const visit=node=>{
          if(selected.has(node))return;
          if(node!==scope&&node.isGroup&&[3001,4001].includes(node.userData?.type)&&!isDocumentDrillingPlaceholder(node)&&!['helper','dimension'].includes(node.userData?.category)){missing=true;return;}
          for(const child of node.children||[])visit(child);
        };visit(scope);if(missing)continue;
        const items=records.filter(record=>isWithin(record.node,scope)),purchases=scopedPurchases(report,scope,items);
        if(componentSignature(purchases)===componentSignature(per))matched.push(...items);
      }
      const matchedScopes=new Set();for(const record of matched)for(let node=record.node?.parent;node;node=node.parent){if(normalizedName(componentName(node.name).name)===normalizedName(parent.name))matchedScopes.add(node);if(node===report.root)break;}
      if(matchedScopes.size!==parent.quantity)continue;
    }
    const metadata=provenance(parent);for(const child of children){consumed.add(child.number);for(const field of internalFields)metadata[field]=[...new Set([...metadata[field],...(child[field]||[])])];}
    for(const record of matched)nativeConsumed.add(record.node);
    systems.push({...parent,...metadata,name:displayName(parent.name),code:article(parent.code),container:false,orderable:true,quantity:parent.quantity,sourcePurchaseQuantity:0,unit:'компл.',assemblyIdentity:componentSignature(per),components:children.map(child=>({name:child.name,code:child.code,unit:child.unit,quantity:child.quantity})),assemblyKind:'commercial-kit',syntheticAssembly:true});
  }
  return {rows:eligible.filter(row=>!consumed.has(row.number)).concat(systems),systems,nativeConsumed};
}
function completeCommercialBOMs(report,source,projected){
  const all=projected.rows,recipes=new Map();
  const add=(product,components)=>{
    if(!(product.quantity>0)||components.length<2||components.some(part=>!article(part.code)||!['шт.','компл.'].includes(unit(part.unit))))return;
    if(article(product.code)&&components.some(part=>article(part.code)===article(product.code)))return;
    const per=components.map(part=>({name:part.name,code:part.code,unit:unit(part.unit),quantity:round(part.quantity/product.quantity)}));
    const id=JSON.stringify([normalizedName(product.name),article(product.code),unit(product.unit),componentSignature(per)]);recipes.set(id,{...product,components:per,assemblyIdentity:componentSignature(per)});
  };
  for(const system of projected.systems)add(system,system.components);
  for(const parent of source.filter(row=>!row.container&&row.orderable!==false&&!row.childrenIncluded&&row.assembly&&article(row.code))){
    const children=purchaseChildren(parent,source);if(children.length)add(all.find(row=>row.number===parent.number)||parent,children);
  }
  if(!recipes.size)return {...projected,bundledCommercialProducts:0};
  const available=new Map(),used=new Map(),records=(report.hardware||[]).map(nativeRecord).filter(record=>record.node&&!projected.nativeConsumed.has(record.node)&&record.module&&!isGeneralDocumentFastener({...record,container:false,orderable:true})),moduleRecords=new Map(),modules=new Map(),additions=[];
  for(const row of all){const key=physicalKey(row);available.set(key,round((available.get(key)||0)+row.quantity));}
  for(const record of records){if(!moduleRecords.has(record.module))moduleRecords.set(record.module,[]);moduleRecords.get(record.module).push(record);}
  for(const [module,items]of moduleRecords){const counts=new Map();for(const row of scopedPurchases(report,module.node||report.root,items)){const key=physicalKey(row);counts.set(key,round((counts.get(key)||0)+row.quantity));}modules.set(module,counts);}
  for(const [module,counts]of modules){
    const applicable=[...recipes.values()].map(recipe=>({...recipe,requirements:new Map(recipe.components.map(part=>[physicalKey(part),part.quantity]))})).filter(recipe=>[...recipe.requirements].every(([key,amount])=>(counts.get(key)||0)>=amount-1e-6));
    const independent=applicable.filter(recipe=>!applicable.some(other=>other!==recipe&&[...recipe.requirements.keys()].some(key=>other.requirements.has(key))));
    for(const recipe of independent){
      const quantity=Math.min(...[...recipe.requirements].map(([key,amount])=>Math.floor(Math.min(counts.get(key)||0,(available.get(key)||0)-(used.get(key)||0))/amount+1e-8)));
      if(!(quantity>0))continue;
      for(const [key,amount]of recipe.requirements){used.set(key,round((used.get(key)||0)+quantity*amount));counts.set(key,round((counts.get(key)||0)-quantity*amount));}
      additions.push({...recipe,quantity,sourcePurchaseQuantity:0,container:false,orderable:true,manualQuantity:0,syntheticAssembly:true,assemblyKind:'commercial-kit',bundledFromKnownSourceBOM:true,components:recipe.components.map(part=>({...part,quantity:round(part.quantity*quantity)})),sourceNumbers:[],sourceNames:[recipe.name],sourceInventoryNumbers:[],sourceContainers:[],modules:[clean([module.number!=='—'?module.number:'',module.name].filter(Boolean).join(' · '))]});
    }
  }
  const remaining=[];for(const row of all){const key=physicalKey(row),take=Math.min(row.quantity,used.get(key)||0);used.set(key,round((used.get(key)||0)-take));if(row.quantity>take)remaining.push({...row,quantity:round(row.quantity-take),sourcePurchaseQuantity:Math.max(0,round((row.sourcePurchaseQuantity||0)-take))});}
  return {...projected,rows:remaining.concat(additions),bundledCommercialProducts:additions.reduce((sum,row)=>sum+row.quantity,0)};
}
function footName(value){
  return displayName(value).replace(/,?\s*клипса\s+ДСП/iu,'').replace(/,?\s*(?:левая|правая)\s*$/iu,'').replace(/[\s,;.+-]+$/g,'').trim();
}
function wholeFootName(value){
  const name=displayName(componentName(value).name);
  return /^(?:опора|ножка|leg|foot)(?=$|[\s,.-])/iu.test(name)&&!/без\s+основан|ножк[аи]\s+опор|подпятник|втулк|корпус|заглушк/iu.test(name);
}
function footBase(row){return /основан|площадк.*(?:опор|ножк)|баз[аы].*(?:опор|ножк)|\b(?:leg\s+)?base\b/iu.test(row.name.replace(/без\s+основан[\p{L}]*/giu,''));}
const footBody=row=>!footBase(row)&&/опор|ножк|\bleg\b|\bfoot\b/iu.test(row.name)&&!/клипс|креплен|подпятник|заглушк|втулк/iu.test(row.name);

function collapseNativeFeet(report,eligible){
  const available=new Map(),used=new Map(),scopes=new Map(),complete=[],selectedRecords=[];
  for(const row of eligible){const key=physicalKey(row);available.set(key,round((available.get(key)||0)+row.quantity));}
  // Count real selected source instances inside a named whole foot. Do not
  // pair loose bodies/bases by proximity, globally matching counts or a label.
  for(const source of report.hardware||[]){
    const identity=source.purchasedPart?source:documentHardwareIdentity(source.node,source),record={...source,...identity,unit:unit(source.unit),quantity:Number(source.quantity??1)};
    if(!record.node||!Number.isFinite(record.quantity)||record.quantity<=0||(!footBody(record)&&!footBase(record)))continue;
    selectedRecords.push(record);
    for(let parent=record.node.parent;parent;parent=parent.parent){
      if(wholeFootName(parent.name)){
        let scope=scopes.get(parent);if(!scope){scope={node:parent,records:[]};scopes.set(parent,scope);}scope.records.push(record);
      }
      if(parent===report.root)break;
    }
  }
  const candidates=[...scopes.values()].filter(scope=>{
    const bodies=scope.records.filter(footBody),bases=scope.records.filter(footBase);
    return round(bodies.reduce((sum,row)=>sum+row.quantity,0))===1&&round(bases.reduce((sum,row)=>sum+row.quantity,0))===1;
  });
  // Inner semantic folders win if a project contains nested copies of the
  // same label; a physical source component can be consumed only once.
  const depth=node=>{let value=0;for(let n=node.parent;n;n=n.parent)value++;return value;};
  candidates.sort((a,b)=>depth(b.node)-depth(a.node));const consumed=new Set();
  for(const scope of candidates){
    if(scope.records.some(row=>consumed.has(row.node)))continue;
    if(scope.records.some(row=>(available.get(physicalKey(row))||0)-(used.get(physicalKey(row))||0)<row.quantity-1e-6))continue;
    const name=footName(scope.node.name),components=scope.records.map(row=>({name:row.name,code:row.code||'',unit:row.unit,quantity:row.quantity}));
    const assemblyIdentity=JSON.stringify(components.map(row=>[physicalKey(row),row.quantity]).sort((a,b)=>a[0].localeCompare(b[0])));
    const metadata={sourceNumbers:[],sourceNames:[componentName(scope.node.name).name],sourceInventoryNumbers:[],modules:[],sourceContainers:[]};
    for(const row of scope.records){
      const key=physicalKey(row);used.set(key,round((used.get(key)||0)+row.quantity));consumed.add(row.node);
      const module=row.module;if(module)metadata.modules.push(clean([module.number!=='—'?module.number:'',module.name].filter(Boolean).join(' · ')));
    }
    complete.push({name,code:componentName(scope.node.name).code,unit:'шт.',quantity:1,sourcePurchaseQuantity:0,manualQuantity:0,assemblyIdentity,components,syntheticAssembly:true,assemblyKind:'foot',...metadata});
  }
  const confirmedWholeFeet=complete.length;
  // Designers sometimes dissolve a foot folder into cabinet-level siblings.
  // Reuse only a single confirmed, fully article-identified foot BOM from this
  // very model. Procurement can bundle these same components within one source
  // module; no geometry/position pairing or guessed commercial article is used.
  const recipes=new Map();for(const foot of complete){const id=JSON.stringify([foot.name,foot.assemblyIdentity]);if(foot.components.every(part=>article(part.code)))recipes.set(id,foot);}
  let bundledKnownBOMFeet=0;
  if(recipes.size===1){
    const recipe=[...recipes.values()][0],requirements=new Map(recipe.components.map(part=>[physicalKey(part),part.quantity])),modules=new Map();
    for(const record of selectedRecords){
      if(consumed.has(record.node)||!record.module||!requirements.has(physicalKey(record)))continue;
      if(!modules.has(record.module))modules.set(record.module,new Map());
      const counts=modules.get(record.module),key=physicalKey(record);counts.set(key,round((counts.get(key)||0)+record.quantity));
    }
    for(const [module,counts]of modules){
      const quantity=Math.min(...[...requirements].map(([key,amount])=>Math.floor(((counts.get(key)||0)+1e-8)/amount)));
      if(!(quantity>0)||[...requirements].some(([key,amount])=>(available.get(key)||0)-(used.get(key)||0)<quantity*amount-1e-6))continue;
      const components=recipe.components.map(part=>({...part,quantity:round(part.quantity*quantity)}));
      for(const [key,amount]of requirements)used.set(key,round((used.get(key)||0)+quantity*amount));
      complete.push({...recipe,quantity,components,bundledFromKnownSourceBOM:true,sourceNumbers:[],sourceNames:recipe.sourceNames.slice(),sourceInventoryNumbers:[],modules:[clean([module.number!=='—'?module.number:'',module.name].filter(Boolean).join(' · '))],sourceContainers:[]});bundledKnownBOMFeet+=quantity;
    }
  }
  const remaining=[];
  for(const source of eligible){
    const key=physicalKey(source),take=Math.min(source.quantity,used.get(key)||0);used.set(key,round((used.get(key)||0)-take));
    if(source.quantity>take)remaining.push({...source,quantity:round(source.quantity-take),sourcePurchaseQuantity:Math.max(0,round((source.sourcePurchaseQuantity||0)-take))});
    if(take){for(const row of complete)if(row.components.some(component=>physicalKey(component)===key))for(const field of ['sourceNumbers','sourceInventoryNumbers'])row[field]=[...new Set([...(row[field]||[]),...(source[field]||[])])];}
  }
  return {rows:remaining.concat(complete),collapsedCompleteFeet:confirmedWholeFeet+bundledKnownBOMFeet,confirmedWholeFeet,bundledKnownBOMFeet};
}

function projectRows(source){
  const exact=new Map();for(const row of source){const key=exactKey(row),current=exact.get(key);if(current)merge(current,row);else exact.set(key,{...row});}
  const uncoded=[],coded=new Map();
  for(const row of exact.values()){
    if(!article(row.code)){uncoded.push(row);continue;}
    const id=JSON.stringify([article(row.code),unit(row.unit)]);if(!coded.has(id))coded.set(id,[]);coded.get(id).push(row);
  }
  const result=[...uncoded];
  for(const group of coded.values()){
    const descriptors=group.map(row=>({row,family:family(row.name),traits:traits(row)}));
    const compatible=(source,target)=>(!source.family||source.family===target.family)&&subset(source.traits,target.traits);
    const maximal=descriptors.filter(item=>!descriptors.some(other=>other!==item&&compatible(item,other)&&(other.traits.length>item.traits.length||!item.family&&other.family)));
    const variants=new Map(maximal.map(item=>[JSON.stringify([item.family,item.traits]),item])),clusters=new Map();
    // An abbreviated label may join exactly one complete variant. If it could
    // refer to several sizes or mechanisms, keep it separate rather than using
    // it as a bridge between otherwise conflicting products.
    for(const item of descriptors){
      const matches=[...variants].filter(([,target])=>compatible(item,target)),id=matches.length===1?matches[0][0]:JSON.stringify([item.family,item.traits]);
      if(!clusters.has(id))clusters.set(id,[]);clusters.get(id).push(item);
    }
    for(const cluster of clusters.values()){
      const selected=cluster.sort((a,b)=>b.traits.length-a.traits.length||b.row.name.length-a.row.name.length||a.row.name.localeCompare(b.row.name,'ru'));
      const item={...selected[0].row};for(const other of selected.slice(1))merge(item,other.row);result.push(item);
    }
  }
  return result;
}
function resolveAdditionalArticles(rows){
  const groups=new Map();for(const row of rows){const key=JSON.stringify([normalizedName(row.name),unit(row.unit)]);if(!groups.has(key))groups.set(key,{articles:new Set(),additional:false});const group=groups.get(key);if(article(row.code))group.articles.add(article(row.code));group.additional||=Boolean(row.additionalMaterial);}
  return rows.map(row=>{const group=groups.get(JSON.stringify([normalizedName(row.name),unit(row.unit)]));return !article(row.code)&&group.additional&&group.articles.size===1?{...row,code:[...group.articles][0]}:row;});
}

/** A production purchase list, independent of the source/drawing position tree.
 * Quantities belong to one project and are never multiplied by product count. */
export function buildProductionHardwareInventory(report,{module='all',manual=[]}={}){
  const selected=module==='all'?null:(report.modules||[]).find(item=>item.number===module);
  if(module!=='all'&&!selected)throw Error('Выберите модуль для ведомости комплектующих.');
  const scope=selected?{...report,root:selected.node,parts:selected.parts,hardware:selected.hardware||[],hardwareRows:selected.hardwareRows||[]}:report;
  const source=(selected?.hardwareInventoryRows??(!selected?report.hardwareInventoryRows:undefined))??(scope.root&&Array.isArray(scope.hardware)?buildDocumentHardwareInventory(scope,{manual:selected?[]:manual}).hardwareInventoryRows:scope.hardwareRows||[]);
  const omittedTechnicalRows=source.filter(row=>!row.container&&row.orderable!==false&&!row.childrenIncluded&&isProductionTechnicalRow(row));
  const eligible=normalizeCommercialUnits(source.filter(row=>!row.container&&row.orderable!==false&&!row.childrenIncluded&&!isProductionTechnicalRow(row)&&Number.isFinite(Number(row.quantity??1))&&Number(row.quantity??1)>0).map(row=>({...row,name:displayName(row.name)||'Комплектующее без названия',code:article(row.code),unit:unit(row.unit),quantity:Number(row.quantity??1),sourcePurchaseQuantity:Number(row.quantity??1),manualQuantity:Number(row.manualQuantity||0),...provenance(row)})));
  const systems=completeCommercialBOMs(scope,source,semanticSystems(scope,source,eligible)),projected=collapseNativeFeet(scope,systems.rows);
  // Native additional-material records are additive consumption, even when
  // attached below a purchased kit. Append only after all kit/BOM suppression.
  const additions=additionalDocumentMaterialRows(report,{module}).map(row=>({...row,unit:unit(row.unit),code:article(row.code),sourcePurchaseQuantity:row.quantity,manualQuantity:0,sourceInventoryNumbers:[],sourceContainers:[]}));
  const rows=projectRows(resolveAdditionalArticles(projected.rows.concat(additions))).map(row=>({...row,category:productionHardwareCategory(row),orderQuantity:null,note:''}));
  rows.sort((a,b)=>PRODUCTION_CATEGORY_ORDER.indexOf(a.category)-PRODUCTION_CATEGORY_ORDER.indexOf(b.category)||a.name.localeCompare(b.name,'ru',{numeric:true})||a.code.localeCompare(b.code,'ru',{numeric:true}));
  return {rows:rows.map((row,index)=>({...row,number:index+1})),sourceRowCount:source.length,omittedContainerCount:source.filter(row=>row.container).length,omittedIncludedCount:source.filter(row=>row.childrenIncluded).length,omittedTechnicalCount:omittedTechnicalRows.length,omittedTechnicalRows,normalizedSourceUnits:eligible.filter(row=>row.sourceGeneratedAssemblyUnit).map(row=>({number:row.number,code:row.code,quantity:row.quantity,from:'компл.',to:'шт.'})),collapsedCommercialProducts:systems.systems.reduce((sum,row)=>sum+row.quantity,0),bundledCommercialProducts:systems.bundledCommercialProducts,collapsedCompleteFeet:projected.collapsedCompleteFeet,confirmedWholeFeet:projected.confirmedWholeFeet,bundledKnownBOMFeet:projected.bundledKnownBOMFeet};
}
