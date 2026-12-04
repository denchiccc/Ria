import {componentName} from './model-components.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const key=record=>JSON.stringify([clean(record.name).toLocaleLowerCase('ru'),clean(record.code),record.unit||'шт.']);
const round=value=>Math.round(value*1000)/1000;
const physical=node=>node?.isGroup&&([3001,4001].includes(node.userData?.type)||node.userData?.category==='hardware');
const placeholder=name=>/^(?:[dдø⌀]\s*)?\d+(?:[.,]\d+)?\s*[xх×*]\s*\d+(?:[.,]\d+)?$/iu.test(name)||/^(?:отверсти|сверлени|присадк|зенковк)/iu.test(name);
const anonymousName=name=>/^(?:(?:сборка|assembly|группа|group|блок|block|покупное\s*изделие|фурнитура|3d[-\s]*объект|объект|object)[\s_№#.-]*\d*)$/iu.test(clean(name));
const fastenerName=name=>clean(name).toLocaleLowerCase('ru').replace(/(\d)\s*[xх×*]\s*(?=\d)/gu,'$1×').replace(/(\d),(?=\d)/gu,'$1.');
export function isGeneralDocumentFastener(row){
  if(row.container||row.orderable===false)return false;
  const name=clean(row.name).replace(/^(?:(?:комплект|набор|set\s+of)\s+)+/iu,'');
  return /^(?:конфирмат(?:а|ы|ов)?|евро(?:винт|шуруп)(?:а|ы|ов)?|саморез(?:а|ы|ов)?|шуруп(?:а|ы|ов)?|винт(?:а|ы|ов)?|болт(?:а|ы|ов)?|гайк(?:а|и|у|ой)?|гаек|шайб(?:а|ы|у|ой)?|шкант(?:а|ы|ов)?|дюбел(?:ь|и|я|ей)?|эксцентрик(?:а|и|ов)?|минификс|minifix|rafix|рафикс|rastex|растекс|стяжк(?:а|и|у|ой)?|стяжек|confirmat|euro[-\s]?(?:screw|bolt)|(?:wood\s+|machine\s+)?screw|dowel|bolt|nut|washer|eccentric)(?=$|[^\p{L}]|m\d)/iu.test(name)||/^(?:шток|корпус)(?=$|[\s_.,:;№#()\d-]).*(?:эксцентрик|минификс|minifix|стяжк|rafix|рафикс)/iu.test(name);
}

// finish() has already resolved every ancestor quantity. Hoisting operates on
// those absolute totals; it must never multiply by a kit for a second time.
function separateGeneralFasteners(assemblies){
  const detached=[],clone=row=>({...row,children:(row.children||[]).map(clone)});
  function prune(row,parents=[]){
    if(isGeneralDocumentFastener(row)){detached.push({...clone(row),generalFastener:true,sourceContainers:[...new Set([...(row.sourceContainers||[]),...parents])]});return null;}
    const children=(row.children||[]).map(child=>prune(child,[...parents,row.name])).filter(Boolean);
    return row.container&&!children.length?null:{...row,children};
  }
  const roots=assemblies.map(row=>prune(row)).filter(Boolean),identity=row=>JSON.stringify([fastenerName(row.name),clean(row.code),row.unit||'шт.']);
  const signature=row=>JSON.stringify([identity(row),Boolean(row.container),row.orderable!==false,row.technicalGeometryPerAssembly||0,(row.children||[]).map(child=>[signature(child),child.quantityPerAssembly??round(child.quantity/row.quantity)]).sort((a,b)=>a[0].localeCompare(b[0]))]);
  function merge(target,source){
    target.quantity=round(target.quantity+source.quantity);target.manualQuantity=round((target.manualQuantity||0)+(source.manualQuantity||0));target.technicalGeometryCount=round((target.technicalGeometryCount||0)+(source.technicalGeometryCount||0));
    for(const field of ['sourceNumbers','modules','sourceContainers'])target[field]=[...new Set([...(target[field]||[]),...(source[field]||[])])];
    target.sourceNumber=target.sourceNumbers.join(', ');
    for(const child of target.children){const other=source.children.find(row=>signature(row)===signature(child));if(other)merge(child,other);}
  }
  const grouped=new Map();for(const row of detached){const id=signature(row),existing=grouped.get(id);if(existing)merge(existing,row);else grouped.set(id,row);}
  const common=[...grouped.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})||a.code.localeCompare(b.code,'ru')),rows=[];
  function number(row,id,parent=null){
    const {children,...source}=row,item={...source,number:id,parentNumber:parent?.number??null,depth:parent?parent.depth+1:0,assembly:children.length>0,childrenIncluded:parent?parent.childrenIncluded||parent.orderable!==false:false,parentContainer:Boolean(parent?.container),quantityPerAssembly:parent?round(row.quantity/parent.quantity):null};
    rows.push(item);return {...item,children:children.map((child,index)=>number(child,`${id}.${index+1}`,item))};
  }
  return {hardwareAssemblies:roots.concat(common).map((row,index)=>number(row,`КФ${index+1}`)),hardwareInventoryRows:rows};
}
export function isDocumentDrillingPlaceholder(node){
  if(node?.userData?.geometryStatus!=='drilling')return false;
  const identity=componentName(node.name);
  // A real article can legitimately identify a fastener whose label is only
  // its dimensions. Keep it exactly as the physical document ledger does.
  return (!identity.code||/^[-–—]\s*отв\.?$/iu.test(identity.code))&&placeholder(identity.name);
}

function family(name){
  if(/tandem|тандем|направляющ|метабокс|movento|legrabox|drawer\s+(?:runner|slide)/iu.test(name))return 'slide';
  if(/петл|hinge/iu.test(name))return 'hinge';
  if(/опор|ножк|подпятник|\bleg\b/iu.test(name))return 'leg';
  if(/саморез|шуруп|винт|евровинт|конфирмат|шкант|стяжк|эксцентрик|дюбел|болт|гайк|шайб/iu.test(name))return 'fastener';
  if(/ручк|handle|knob/iu.test(name))return 'handle';
  if(/навес|подвес|завес|звес/iu.test(name))return 'hanger';
  if(/tip[- _]?on|толкател|доводчик|держател|газлифт|подъ?[её]мник|клипс|замок/iu.test(name))return 'mechanism';
  return '';
}
function fittingFolder(value){
  const name=componentName(value).name.replace(/^\d+[_\s.-]*/, '');
  return /^(?:(?:комплект|набор|система|мебельн[\p{L}]*|дверн[\p{L}]*)[\s_]+)*(?:направляющ|тандем|tandem|movento|legrabox|метабокс|петл|hinge|опор|ножк|подпятник|ручк|handle|knob|навес|подвес|завес|звес|полкодержател|доводчик|толкател|держател|замок|клипс|tip[- _]?on|газлифт|подъ?[её]мник|сушилк|посудосуш)/iu.test(name);
}

// A parametric fitting's material keeps the native library name, whereas its
// instance may have been renamed to a short label. Only a matching fitting
// family can supply that longer name; an arbitrary coating is never a SKU.
export function documentHardwareIdentity(node,fallback={}){
  let identity=componentName(node?.name||fallback.name),instanceName=identity.name;
  const materials=[];
  function visit(current){
    if(current!==node&&current.isGroup&&(physical(current)||['part','object'].includes(current.userData.category)))return;
    if(current.isMesh)for(const material of Array.isArray(current.material)?current.material:[current.material]){
      const source=material?.userData?.bazisMaterial;if(typeof source==='string'&&source)materials.push(componentName(source));
    }
    for(const child of current.children||[])visit(child);
  }
  if(node)visit(node);
  const expectedFamily=family(identity.name);
  const candidates=materials.filter(candidate=>(expectedFamily&&family(candidate.name)===expectedFamily&&(candidate.name.length>identity.name.length||candidate.name.toLocaleLowerCase('ru')===identity.name.toLocaleLowerCase('ru')&&candidate.code&&!identity.code))||(!expectedFamily&&anonymousName(identity.name)&&candidate.code&&family(candidate.name)));
  candidates.sort((a,b)=>Number(Boolean(b.code))-Number(Boolean(a.code))||b.name.length-a.name.length||a.name.localeCompare(b.name,'ru'));
  if(candidates.length){const candidate=candidates[0];identity={name:candidate.name,code:[identity.code,candidate.code].filter((value,index,all)=>value&&all.indexOf(value)===index).join(' · ')};}
  return {name:identity.name||fallback.name||`Фурнитура ${node?.userData?.objectId??''}`.trim(),code:identity.code||fallback.code||'',...(instanceName&&instanceName!==identity.name?{instanceName}: {})};
}

/** A purchase tree follows existing BAZIS scopes, never spatial proximity or a
 * word shared by unrelated parts. The flat drawing inventory stays separate:
 * child BOM rows describe a kit's contents and are not extra purchases. */
export function buildDocumentHardwareInventory(report,{manual=[]}={}){
  const records=new Map((report.hardware||[]).map(record=>[record.node,record]));
  const excluded=report.rooms||new Set(),containsPurchase=new Map(),recordPaths=new Set();
  for(const node of records.keys())for(let current=node;current;current=current.parent)recordPaths.add(current);
  const positions=new Map((report.hardwareRows||[]).map(row=>[key(row),row.number]));
  function rejected(node){return excluded.has(node)||['helper','dimension','selection-highlight'].includes(node.userData?.category);}
  // Scoped module reports can include hardware assigned by physical contact
  // outside the module's source folder. Its siblings still belong elsewhere.
  // Only a selected compound purchase may supply additional native children.
  function selectedAncestor(node){for(let current=node?.parent;current;current=current.parent)if(records.has(current))return true;return false;}
  function isPurchase(node){return !rejected(node)&&!isDocumentDrillingPlaceholder(node)&&(records.has(node)||physical(node)&&selectedAncestor(node));}
  // A guide's rail bodies and its drawer locks can belong to different blocks.
  // A partial local selection may keep their native article folder as context,
  // but must not turn that same complete kit into a purchase in both blocks.
  const completeScopes=new Map();
  function completeScope(node){
    if(!completeScopes.has(node))completeScopes.set(node,rejected(node)||isDocumentDrillingPlaceholder(node)||records.has(node)||(!physical(node)||selectedAncestor(node))&&(node.children||[]).every(completeScope));
    return completeScopes.get(node);
  }
  function hasPurchase(node){
    if(!containsPurchase.has(node))containsPurchase.set(node,!rejected(node)&&(isPurchase(node)||(node.children||[]).some(hasPurchase)));
    return containsPurchase.get(node);
  }
  // A functional source folder can also own a drawer's manufactured panels.
  // Keep that folder as context, never as an inferred commercial purchase.
  const wrapper=node=>node!==report.root&&node?.isGroup&&[1005,4004].includes(node.userData?.type)&&fittingFolder(node.name)&&hasPurchase(node);
  const importedPart=node=>node?.isGroup&&node.userData?.category==='object'&&fittingFolder(node.name)&&(records.has(node)||selectedAncestor(node));
  const scopeFor=record=>{
    let scope=record.node;
    for(let node=scope?.parent;node&&node!==report.root;node=node.parent)if(wrapper(node))scope=node;
    return scope;
  };
  const roots=new Set();for(const record of report.hardware||[])if(!isDocumentDrillingPlaceholder(record.node))roots.add(scopeFor(record));
  // A source compound can contain a record from another independent traversal.
  // Keep the outer confirmed scope once and explain nested pieces below it.
  for(const node of [...roots])for(let parent=node?.parent;parent;parent=parent.parent)if(roots.has(parent)){roots.delete(node);break;}
  function sourceNumbers(node,record){
    const value=positions.get(key(record||documentHardwareIdentity(node)));return value?[value]:[];
  }
  function collect(node){
    const result=[];
    for(const child of node.children||[]){
      if(rejected(child)||isDocumentDrillingPlaceholder(child))continue;
      if(isPurchase(child)||wrapper(child)||importedPart(child)){result.push(make(child));continue;}
      // Polygonal body fragments and boolean operands are geometry, not more
      // purchased components. A transparent source folder may organize them.
      if(child.isGroup&&(!['part','object'].includes(child.userData?.category)||recordPaths.has(child)))result.push(...collect(child));
    }
    return result;
  }
  function make(node){
    const record=records.get(node),sourceGroup=[1005,4004].includes(node.userData?.type);
    // Source folder names and their own article are not aliases for a child or
    // a rail's material. Preserve the functional and commercial levels alike.
    const identity=sourceGroup?componentName(node.name):record?.purchasedPart?{name:record.name,code:record.code||''}:documentHardwareIdentity(node,record);
    const children=aggregate(collect(node));
    const sourceRecord=record||[...records.values()].find(item=>{for(let p=item.node?.parent;p;p=p.parent)if(p===node)return true;return false;});
    const module=sourceRecord?.module;
    const orderable=!sourceGroup||Boolean(identity.code)&&completeScope(node);
    return {...identity,container:sourceGroup&&!orderable,orderable,unit:record?.unit||(children.length&&sourceGroup?'компл.':'шт.'),quantity:record?.quantity??1,manualQuantity:record?.manual?record.quantity??1:0,
      sourceNumbers:sourceNumbers(node,record),modules:module?[clean([module.number!=='—'?module.number:'',module.name].filter(Boolean).join(' · '))]:[],children};
  }
  function signature(row){return JSON.stringify([key(row),Boolean(row.container),row.orderable!==false,row.technicalGeometryPerAssembly||0,row.children.map(child=>[signature(child),child.quantity]).sort((a,b)=>a[0].localeCompare(b[0]))]);}
  function merge(target,source){
    target.quantity+=source.quantity;target.manualQuantity+=source.manualQuantity||0;
    mergeMetadata(target,source);
  }
  function mergeMetadata(target,source){
    target.sourceNumbers=[...new Set([...target.sourceNumbers,...source.sourceNumbers])];target.modules=[...new Set([...target.modules,...source.modules])];
    for(let index=0;index<target.children.length;index++){
      const child=target.children[index],other=source.children.find(row=>signature(row)===signature(child));
      if(other)mergeMetadata(child,other);
    }
  }
  function aggregate(rows){
    const grouped=new Map();for(const row of rows){const id=signature(row),current=grouped.get(id);if(current)merge(current,row);else grouped.set(id,row);}
    return [...grouped.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})||a.code.localeCompare(b.code,'ru')||signature(a).localeCompare(signature(b)));
  }
  function meaningful(rows){
    const result=[],unidentified=[];let technicalGeometry=0;
    for(const row of rows){
      const children=meaningful(row.children);row.children=aggregate(children.rows);row.technicalGeometryPerAssembly=children.technicalGeometry;
      if(anonymousName(row.name)&&!row.code&&!row.manualQuantity){
        if(row.children.length){
          for(const child of row.children)result.push({...child,quantity:child.quantity*row.quantity,manualQuantity:(child.manualQuantity||0)*row.quantity});
          technicalGeometry+=children.technicalGeometry*row.quantity;
          unidentified.push(...children.unidentified.map(item=>({...item,quantity:item.quantity*row.quantity})));
        }else{
          technicalGeometry+=(children.technicalGeometry||1)*row.quantity;
          if(children.unidentified.length)unidentified.push(...children.unidentified.map(item=>({...item,quantity:item.quantity*row.quantity})));
          else unidentified.push({name:row.name,quantity:row.quantity,sourceNumbers:row.sourceNumbers,modules:row.modules});
        }
      }else{row.technicalSources=children.unidentified;result.push(row);}
    }
    return {rows:result,technicalGeometry,unidentified};
  }
  const additions=manual.filter(row=>['hardware','fasteners'].includes(row.category)).map(row=>({name:clean(row.name)||'Фурнитура',code:clean(row.code),quantity:row.quantity??1,manualQuantity:row.quantity??1,unit:row.unit||'шт.',sourceNumbers:sourceNumbers(null,row),modules:[],children:[],container:false,orderable:true}));
  const normalized=meaningful([...roots].map(make)),forest=aggregate(normalized.rows.concat(additions)),rows=[];
  function finish(row,number,parentNumber=null,depth=0,parentQuantity=1,included=false,parentContainer=false){
    const quantity=round(row.quantity*parentQuantity),per=depth?round(row.quantity):null;
    const item={number,name:row.name,code:row.code,quantity,unit:row.unit,manualQuantity:round((row.manualQuantity||0)*parentQuantity),depth,parentNumber,assembly:row.children.length>0,container:Boolean(row.container),orderable:row.orderable!==false,childrenIncluded:included,parentContainer,quantityPerAssembly:per,
      technicalGeometryCount:round((row.technicalGeometryPerAssembly||0)*quantity),technicalGeometryPerAssembly:row.technicalGeometryPerAssembly||0,
      sourceNumber:row.sourceNumbers.join(', '),sourceNumbers:row.sourceNumbers,modules:row.modules,...(row.instanceName?{instanceName:row.instanceName}:{})};
    rows.push(item);return {...item,children:row.children.map((child,index)=>finish(child,`${number}.${index+1}`,number,depth+1,quantity,included||row.orderable!==false,Boolean(row.container)))};
  }
  const assemblies=forest.map((row,index)=>finish(row,`КФ${index+1}`));
  return {...separateGeneralFasteners(assemblies),hardwareInventoryUnidentified:normalized.unidentified};
}
