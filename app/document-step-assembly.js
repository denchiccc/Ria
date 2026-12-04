import {documentLabel,documentMessage} from './document-locale.js';
import * as THREE from '/vendor/three.module.js';
import {geometryCache,touches} from './document-surface-contact.js';
import {originalWorldMatrix} from './assembly-data.js';
import {orientedDocumentScene} from './document-module-orientation.js';
import {DocumentRenderer} from './document-render.js';
import {TechnicalDocumentPages} from './document-technical-pages.js';
import {appendNativeNotePages} from './document-native-notes.js';
import {wrapDocumentText} from './document-pages.js';
import {isGolaModule,collectGolaCuts} from './document-production-kinds.js';
import {isProfilePart} from './document-panel-kinds.js';
import {appendGolaPages} from './document-gola-pages.js';
import {groupDocumentModules,moduleGroupText,markModuleGroup} from './document-module-identity.js';
import {buildProductionHardwareInventory} from './document-production-inventory.js';
import {assemblySupplyScopes,assemblyPreparationRows} from './document-step-supplies.js';
import {registerAssemblyDimensionView} from './document-assembly-snap.js';

const clean=v=>String(v??'').replace(/\s+/g,' ').trim();
const tolerance=2;
const aborted=()=>new DOMException(documentLabel('Отменено'),'AbortError');
const stable=p=>[String(p.sourceId??p.node?.userData?.objectId??''),p.bounds?.min.toArray().join(','),p.name,p.number].join('|');
const partLabel=part=>part.displayNumber||part.number;
const compare=(a,b)=>stable(a).localeCompare(stable(b),'ru',{numeric:true});
const hardwareKey=h=>JSON.stringify([clean(h.name).toLocaleLowerCase('ru'),h.code||'',h.unit||documentLabel('шт.')]);
// The traversal key identifies a physical instance; source ids can repeat in
// copied BAZIS assemblies, so they cannot replace an available instance key.
const fasteners=p=>new Set((p.drawing?.holes||[]).flatMap(h=>h.fastenerKey?['key:'+h.fastenerKey]:h.fastenerSourceId!=null?['id:'+h.fastenerSourceId]:[]));
const overlap=(a,b)=>a.clone().expandByScalar(tolerance).intersectsBox(b);
const backName=/(?:задн[^ ]*\s+(?:стен|панел)|(?:стен|панел)[^ ]*\s+задн|задник|\bback[ -]?(?:panel|board)\b|\brear\s+(?:panel|wall)\b)/iu;
const isBack=part=>backName.test(clean(part.name));
const count=value=>Number(value).toLocaleString('ru-RU',{maximumFractionDigits:6});

function assemblyHardwareRows(report,module,hardware,{additional=false}={}){
  // Reuse the purchase projection: named native kits own their contents and
  // anonymous polygonal bodies do not become extra assembly supplies. A step
  // can select only part of a kit; those real components remain components,
  // rather than inventing a complete kit from an incomplete local selection.
  const selected={...module,hardware};delete selected.hardwareInventoryRows;
  return buildProductionHardwareInventory({...report,modules:[selected],additionalMaterials:additional?report.additionalMaterials:[]},{module:selected.number}).rows;
}

function role(part){
  const name=clean(part.name),size=part.bounds.getSize(new THREE.Vector3()),thin=Math.min(size.x,size.y,size.z);
  let parent='';for(let n=part.node?.parent;n&&n!==part.module?.node;n=n.parent)parent+=' '+clean(n.name);
  if(/фасад|двер[ьц]|door|front\s*panel/iu.test(name+' '+parent))return 4;
  if(/ящик|drawer/iu.test(parent)||/ящик|drawer/iu.test(name))return 3;
  if(isBack(part))return 3;
  if(/полк|перегород|shel[fv]|partition/iu.test(name))return 2;
  // A horizontal panel can be a base only in its actual saved orientation.
  if(size.y<=thin+.01&&/дно|основан|bottom|base/iu.test(name))return 0;
  return 1;
}

function selectedModules(report,module){
  const list=(report.modules||[]).filter(m=>module==='all'||m.number===module).filter(m=>m.parts?.length&&!isGolaModule(m)&&!m.parts.every(isProfilePart));
  if(list.length||module!=='all'||report.modules?.length)return list;
  // Hand-created reports and models without explicit blocks still have a
  // single meaningful drawing, rather than an empty assembly pack.
  if(!report.parts?.length)return [];
  return [{node:report.root,name:report.title||documentLabel('Изделие'),number:'М1',parts:report.parts,hardware:report.hardware||[],hardwareRows:report.hardwareRows||[],bounds:report.bounds}];
}

function assemblyModuleGroups(modules,supplyScopes){
  const redistributed=module=>{
    const physical=new Set(module.hardware||[]),supply=supplyScopes.get(module.number)?.hardware||[];
    return physical.size!==supply.length||supply.some(record=>!physical.has(record));
  };
  // Geometrically equal carcasses may prepare different source kits for their
  // drawers. A repeated drawing must never multiply such a shared purchase.
  return groupDocumentModules(modules).flatMap(group=>group.modules.some(redistributed)?group.modules.flatMap(module=>groupDocumentModules([module])):[group]);
}

/** Assembly dependencies are inferred only for rear panels whose purpose is
 * named in the model. A groove somewhere on a board is not evidence that the
 * rear panel enters it: its saved volume must fit that panel's actual edge. */
function backPanelDependencies(parts,links,cache){
  const backs=parts.filter(isBack),backSet=new Set(backs),structural=parts.filter(p=>!backSet.has(p)&&role(p)<3&&!isProfilePart(p));
  const policies=new Map(),prerequisites=new Map(parts.map(p=>[p,new Set()]));
  for(const back of backs){
    const policy={kind:'unknown',supports:[],closures:[],grooves:[],reason:documentLabel('Способ крепления и момент установки уточнить до сборки корпуса.')};policies.set(back,policy);
    if(!back.node)continue;
    const inverse=originalWorldMatrix(back.node).invert(),projected=new Map(),point=new THREE.Vector3();
    const boxFor=part=>{
      if(projected.has(part))return projected.get(part);
      const positions=cache.get(part)?.geometry.getAttribute('position'),box=new THREE.Box3();
      if(positions)for(let i=0;i<positions.count;i++)box.expandByPoint(point.fromBufferAttribute(positions,i).applyMatrix4(inverse));
      projected.set(part,box);return box;
    };
    const box=boxFor(back),size=box.getSize(new THREE.Vector3()),up=new THREE.Vector3(0,1,0).transformDirection(inverse);
    if(box.isEmpty()||Math.abs(up.z)>.15||size.z>=Math.min(size.x,size.y)*.2)continue;
    const vertical=Math.abs(up.x)>Math.abs(up.y)?'x':'y',horizontal=vertical==='x'?'y':'x',sides=new Map(),matched=[];
    const edgeFor=(host,slot)=>{
      const dimensions=slot.getSize(new THREE.Vector3()),hostSize=boxFor(host).getSize(new THREE.Vector3());
      // A narrow, straight rectangular slot must contain the full rear-panel
      // thickness; a wide pocket or a diagonal slot's AABB is insufficient.
      if(dimensions.z<size.z-.25||dimensions.z>size.z+Math.max(1,size.z*.25)||slot.min.z>box.min.z+.25||slot.max.z<box.max.z-.25)return null;
      for(const [cross,long,negative,positive] of [[horizontal,vertical,'left','right'],[vertical,horizontal,'bottom','top']]){
        if(dimensions[long]<size[long]*.6||dimensions[cross]>Math.max(40,hostSize[cross]*1.5)||hostSize[cross]>=size[cross]*.2)continue;
        for(const [value,label] of [[box.min[cross],negative],[box.max[cross],positive]]){
          if(value<slot.min[cross]-.25||value>slot.max[cross]+.25)continue;
          const penetration=Math.min(box.max[cross],slot.max[cross])-Math.max(box.min[cross],slot.min[cross]);
          const along=Math.min(box.max[long],slot.max[long])-Math.max(box.min[long],slot.min[long]);
          if(penetration>.25&&along>=size[long]*.6)return label;
        }
      }
      return null;
    };
    for(const host of structural){
      const d=host.drawing;if(!d||d.error||d.bent)continue;
      const world=inverse.clone().multiply(originalWorldMatrix(host.node)),origin=d.origin||[0,0],zOffset=d.zOffset||0;
      for(const groove of d.grooves||[]){
        if(groove.uncertain?.length||!groove.z?.every(Number.isFinite)||groove.z.length!==2||groove.points?.length<4||!groove.points?.every(p=>p.length>=2&&p.slice(0,2).every(Number.isFinite)))continue;
        const vertices=[];
        for(const p of groove.points)for(const z of groove.z)vertices.push(new THREE.Vector3(p[0]+origin[0],p[1]+origin[1],z+zOffset).applyMatrix4(world));
        const slot=new THREE.Box3().setFromPoints(vertices);
        if(!vertices.every(v=>['x','y','z'].every(axis=>Math.min(Math.abs(v[axis]-slot.min[axis]),Math.abs(v[axis]-slot.max[axis]))<.05)))continue;
        const edge=edgeFor(host,slot);if(!edge)continue;
        if(!sides.has(edge))sides.set(edge,new Set());sides.get(edge).add(host);matched.push({part:host,grooveId:groove.id||'',edge});
      }
    }
    policy.grooves=matched;
    const left=sides.get('left'),right=sides.get('right'),bottom=sides.get('bottom'),top=sides.get('top');
    if(left?.size&&right?.size&&bottom?.size&&top?.size){
      policy.kind='grooved';policy.supports=[...new Set([...left,...right,...bottom])];policy.closures=[...top];policy.reason=documentLabel('Пазы корпуса совпадают с кромками задней стенки.');
    }else if(!matched.length){
      // An overlay sits wholly outside the carcass depth and touches its rear
      // edges. Thin material or an «overlay» name alone cannot prove this.
      const adjacent=structural.filter(p=>links.get(back)?.has(p)),boxes=structural.map(boxFor).filter(b=>!b.isEmpty());
      const outside=boxes.length>=3&&(boxes.every(b=>b.min.z>=box.max.z-.25)||boxes.every(b=>b.max.z<=box.min.z+.25));
      const sideHosts=adjacent.filter(p=>{const s=boxFor(p).getSize(new THREE.Vector3());return s[horizontal]<size[horizontal]*.2&&s[vertical]>size[vertical]*.6;});
      const crossHosts=adjacent.filter(p=>{const s=boxFor(p).getSize(new THREE.Vector3());return s[vertical]<size[vertical]*.2&&s[horizontal]>size[horizontal]*.6;});
      if(outside&&sideHosts.length>=2&&crossHosts.length){policy.kind='overlay';policy.reason=documentLabel('Задняя стенка расположена снаружи корпуса.');}
    }
  }
  const apply=()=>{
    for(const set of prerequisites.values())set.clear();
    for(const [back,policy] of policies){
      if(policy.kind==='grooved'){
        policy.supports.forEach(part=>prerequisites.get(back).add(part));
        policy.closures.forEach(part=>prerequisites.get(part).add(back));
      }else structural.forEach(part=>prerequisites.get(back).add(part));
    }
  };
  apply();
  const remaining=new Set(parts),placed=new Set();
  while(remaining.size){const ready=[...remaining].filter(p=>[...prerequisites.get(p)].every(other=>placed.has(other)));if(!ready.length)break;ready.forEach(p=>{remaining.delete(p);placed.add(p);});}
  if(remaining.size){
    // Contradictory source joints do not establish a valid technical order.
    // Fall back to the explicit manual check, rather than breaking a proven
    // dependency silently or looping forever.
    for(const [back,policy] of policies)if(remaining.has(back)){policy.kind='unknown';policy.reason=documentLabel('Противоречивые связи пазов; порядок установки уточнить до сборки корпуса.');}
    apply();
  }
  return {policies,prerequisites};
}

function planModule(module,report,{cancelled=()=>false,supplyScopes}={}){
  const parts=[...module.parts].sort(compare),hardware=[...(module.hardware||[])],cache=geometryCache([...parts,...hardware]);
  const links=new Map(parts.map(p=>[p,new Map()])),sources=new Map(parts.map(p=>[p,fasteners(p)])),contacts=[];
  const check=()=>{if(cancelled())throw aborted();};
  try{
    for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
      check();const a=parts[i],b=parts[j],shared=[...sources.get(a)].filter(k=>sources.get(b).has(k));
      if(!shared.length&&(!overlap(a.bounds,b.bounds)||!touches(a,b,cache,tolerance)))continue;
      const contact={a,b,kind:shared.length?'source-fastener':'surface-contact',fastenerIds:shared};
      links.get(a).set(b,contact);links.get(b).set(a,contact);contacts.push(contact);
    }
    const {policies:backPanels,prerequisites}=backPanelDependencies(parts,links,cache);
    const candidates=parts.filter(p=>role(p)<3),horizontal=candidates.filter(p=>{const s=p.bounds.getSize(new THREE.Vector3());return s.y<=Math.min(s.x,s.z)+.01;});
    const bases=horizontal.length?horizontal:candidates.length?candidates:parts;
    const base=[...bases].sort((a,b)=>role(a)-role(b)||a.bounds.min.y-b.bounds.min.y||links.get(b).size-links.get(a).size||compare(a,b))[0];
    const pending=new Set(parts),placed=new Set(),steps=[];
    while(pending.size){
      check();const connections=p=>[...links.get(p)].filter(([other])=>placed.has(other));
      const ready=[...pending].filter(p=>[...prerequisites.get(p)].every(other=>placed.has(other))),connected=ready.filter(p=>connections(p).length);
      const next=!steps.length&&ready.includes(base)?base:[...(connected.length?connected:ready)].sort((a,b)=>role(a)-role(b)||connections(b).filter(([,c])=>c.kind==='source-fastener').length-connections(a).filter(([,c])=>c.kind==='source-fastener').length||connections(b).length-connections(a).length||a.bounds.min.y-b.bounds.min.y||compare(a,b))[0];
      if(!next)throw Error(documentMessage`${module.number}: не удалось определить непротиворечивый порядок сборки; уточните крепление задних стенок.`);
      const linked=connections(next).sort(([a],[b])=>compare(a,b)),connection=!steps.length?'base':linked.some(([,c])=>c.kind==='source-fastener')?'source-fastener':linked.length?'surface-contact':'unresolved';
      const back=backPanels.get(next),closing=[...backPanels].filter(([,policy])=>policy.kind==='grooved'&&policy.closures.includes(next)).map(([part])=>partLabel(part));
      steps.push({index:steps.length+1,part:next,parts:[next],sourceIds:[next.sourceId??next.node?.userData?.objectId],linkedPartNumbers:linked.map(([p])=>partLabel(p)),linkedSourceIds:linked.map(([p])=>p.sourceId??p.node?.userData?.objectId),connection,hardware:[],uncertain:connection!=='base'&&connection!=='source-fastener'||back?.kind==='unknown',...(back?{backPanel:{kind:back.kind,supports:back.supports.map(partLabel),closures:back.closures.map(partLabel),grooves:back.grooves.map(g=>({partNumber:partLabel(g.part),grooveId:g.grooveId,edge:g.edge})),reason:back.reason}}:{}),...(closing.length?{closesBackPanels:closing}:{})});
      pending.delete(next);placed.add(next);
    }
    const stepByPart=new Map(steps.map(s=>[s.part,s])),unassignedHardware=[],rows=new Map((report.hardwareRows||module.hardwareRows||[]).map(h=>[hardwareKey(h),h.number]));
    for(const record of hardware){
      check();const source=record.sourceId??record.node?.userData?.objectId;
      const unique=source!=null&&(report.hardware||hardware).filter(h=>(h.sourceId??h.node?.userData?.objectId)===source).length===1;
      const explicit=unique?parts.filter(p=>(p.drawing?.holes||[]).some(h=>h.fastenerSourceId===source)):[];
      const matches=explicit.length?explicit:parts.filter(p=>overlap(cache.get(record)?.box||new THREE.Box3(),p.bounds)&&touches(record,p,cache,tolerance));
      const fitting={record,number:rows.get(hardwareKey(record))||'',name:record.name,code:record.code||'',quantity:record.quantity??1,linkedPartNumbers:matches.map(partLabel),evidence:explicit.length?'source-fastener':matches.length?'surface-contact':'unresolved'};
      if(!matches.length){unassignedHardware.push(fitting);continue;}
      const last=matches.reduce((best,p)=>stepByPart.get(p).index>stepByPart.get(best).index?p:best);
      stepByPart.get(last).hardware.push(fitting);
    }
    // Some scoped reports explicitly retain both an owning kit and one of its
    // nested records. Install that source ownership scope together, after its
    // latest confirmed panel; projecting the parent and child on different
    // steps would otherwise expand the same component twice.
    const fittings=[...steps.flatMap(step=>step.hardware),...unassignedHardware],byNode=new Map(fittings.map(item=>[item.record.node,item])),scopes=new Map();
    for(const item of fittings){
      let owner=item;for(let node=item.record.node?.parent;node;node=node.parent)if(byNode.has(node))owner=byNode.get(node);
      if(!scopes.has(owner))scopes.set(owner,[]);scopes.get(owner).push(item);
    }
    for(const items of scopes.values())if(items.length>1){
      const members=new Set(items),target=steps.filter(step=>step.hardware.some(item=>members.has(item))).at(-1);
      if(!target)continue;
      for(const step of steps)step.hardware=step.hardware.filter(item=>!members.has(item));
      for(let index=unassignedHardware.length-1;index>=0;index--)if(members.has(unassignedHardware[index]))unassignedHardware.splice(index,1);
      target.hardware.push(...items);
    }
    for(const step of steps)step.hardwareRows=step.hardware.length?assemblyHardwareRows(report,module,step.hardware.map(item=>item.record)):[];
    for(const step of steps)step.supplyModules=[...new Set(step.hardware.map(item=>supplyScopes?.get(module.number)?.owners.get(item.record)).filter(number=>number&&number!==module.number))];
    return {module,steps,contacts,unassignedHardware,hardwareRows:supplyScopes?assemblyPreparationRows(report,module,supplyScopes):assemblyHardwareRows(report,module,hardware,{additional:true}),unassignedHardwareRows:unassignedHardware.length?assemblyHardwareRows(report,module,unassignedHardware.map(item=>item.record)):[],partCount:parts.length,hardwareCount:hardware.reduce((n,h)=>n+(h.quantity??1),0)};
  }finally{cache.dispose();}
}

export function collectStepAssemblyPlans(report,{module='all',cancelled=()=>false}={}){
  const modules=selectedModules(report,module),supplyScopes=assemblySupplyScopes(report,modules);
  return modules.map(m=>planModule(m,report,{cancelled,supplyScopes}));
}

function instructions(step,{compact=false}={}){
  const p=step.part,number=partLabel(p),ref=`${number} · ${p.name}`;
  if(step.backPanel){
    const {kind,supports,closures,reason}=step.backPanel;
    if(compact)return kind==='grooved'?documentMessage`${step.index}. ${number} в паз → ${supports.join(', ')}; до ${closures.join(', ')}.`:kind==='overlay'?documentMessage`${step.index}. ${number} накладная; после корпуса.`:documentMessage`${step.index}. ${number}: крепление/порядок уточнить ?`;
    if(kind==='grooved')return documentMessage`${step.index}. Вставить ${ref} в пазы ${supports.join(', ')}; затем установить ${closures.join(', ')}.`;
    if(kind==='overlay')return documentMessage`${step.index}. Накладная ${ref}: установить после сборки корпуса; крепление сверить.`;
    return `${step.index}. ${ref}. ${reason}`;
  }
  const closing=step.closesBackPanels?.length?documentMessage` Закрыть после ${step.closesBackPanels.join(', ')}.`:'';
  if(compact){
    if(step.connection==='base')return documentMessage`${step.index}. База: ${number}.`;
    const linked=step.linkedPartNumbers.join(', '),check=step.connection==='source-fastener'?'':' ?';
    return `${step.index}. ${number}${linked?' → '+linked:documentLabel(' · отдельно')}${check}.${closing}`;
  }
  if(step.connection==='base')return documentMessage`${step.index}. Основание: ${ref}.`;
  const linked=step.linkedPartNumbers.join(', ');
  if(step.connection==='source-fastener')return documentMessage`${step.index}. ${ref} → ${linked}. Крепёж по присадке БАЗИС.${closing}`;
  if(step.connection==='surface-contact')return documentMessage`${step.index}. ${ref} → ${linked}. Проверить крепление.${closing}`;
  return documentMessage`${step.index}. ${ref}. Отдельная установка; проверить соединение.${closing}`;
}

function hardwareLabel(row){
  return `${row.name}${row.code?documentLabel(' · арт. ')+row.code:''} — ${count(row.quantity)} ${row.unit||documentLabel('шт.')}`;
}

const stepTitleFont=10,stepMarkerFont=10,bodyFont=9.5,bodyLeading=12,footerFont=9,footerLeading=12;
const minimumViewHeight=130,gap=8;

function frameText(step,width,maxHeight){
  const supplyNote=step.supplyModules?.length?wrapDocumentText(documentMessage`Комплект подготовить в ${step.supplyModules.join(', ')}; здесь установить указанные части.`,width-10,bodyFont):[];
  let lines=[...wrapDocumentText(instructions(step),width-10,bodyFont),...step.hardwareRows.flatMap(row=>wrapDocumentText(documentLabel('Использовать: ')+hardwareLabel(row),width-10,bodyFont)),...supplyNote];
  const fits=()=>lines.length*bodyLeading+minimumViewHeight+44<=maxHeight;
  let details=false;
  if(!fits()&&step.hardwareRows.length){
    details=true;lines=[...wrapDocumentText(instructions(step),width-10,bodyFont),...wrapDocumentText(documentMessage`Фурнитура и крепёж — в ведомости к шагу ${step.index} далее.`,width-10,bodyFont),...supplyNote];
  }
  if(!fits()){
    details=true;lines=[...wrapDocumentText(instructions(step,{compact:true}),width-10,bodyFont),...wrapDocumentText(documentMessage`Полное наименование и состав — к шагу ${step.index} далее.`,width-10,bodyFont),...supplyNote];
  }
  return {lines:lines.map(line=>line.trimEnd()),textHeight:lines.length*bodyLeading+13,height:lines.length*bodyLeading+minimumViewHeight+44,details};
}

function stepMetadata(step){
  const rows=step.hardwareRows.map(row=>({name:row.name,code:row.code,quantity:row.quantity,unit:row.unit,sourceNumbers:row.sourceNumbers||[]}));
  return {index:step.index,partNumber:partLabel(step.part),partName:step.part.name,sourceIds:step.sourceIds,linkedPartNumbers:step.linkedPartNumbers,linkedSourceIds:step.linkedSourceIds,connection:step.connection,supplyModules:step.supplyModules||[],...(step.backPanel?{backPanel:step.backPanel}:{}),...(step.closesBackPanels?{closesBackPanels:step.closesBackPanels}:{}),hardware:step.hardware.map(row=>({number:row.number,name:row.name,code:row.code,quantity:row.quantity,unit:row.record.unit||documentLabel('шт.'),evidence:row.evidence})),hardwareRows:rows};
}

// Local tables use the same readable body size as the steps. Their rows and
// long cells continue on another A3; the generic compact specification table
// intentionally has a smaller font and is unsuitable for this assembly pack.
function assemblyTable(book,newPage,{page,y,title,headers,widths,rows,metadata}){
  let columns,headerHeight;
  const header=()=>{
    columns=widths.map(width=>width/widths.reduce((sum,value)=>sum+value,0)*page.content.width);
    const lines=headers.map((value,index)=>wrapDocumentText(value,columns[index]-10,bodyFont));
    headerHeight=Math.max(24,...lines.map(value=>value.length*bodyLeading+8));
    book.text(title,page.content.x,y+bodyFont,bodyFont,true);y+=19;
    book.rect(page.content.x,y,page.content.width,headerHeight,'#f3f3f3','#bcc3bf');
    let x=page.content.x;lines.forEach((values,index)=>{book.line(x,y,x,y+headerHeight,'#bcc3bf');values.forEach((value,line)=>book.text(value,x+5,y+bodyFont+4+line*bodyLeading,bodyFont,true));x+=columns[index];});y+=headerHeight;
  };
  const begin=()=>{page=newPage('preparation');y=page.assemblyBodyTop;header();};
  if(y+67>page.assemblyBodyBottom)begin();else header();
  for(const [index,row] of rows.entries()){
    const cells=row.cells.map((value,column)=>wrapDocumentText(value,columns[column]-10,bodyFont));
    let offset=0,remaining=Math.max(...cells.map(value=>value.length));
    while(remaining){
      const whole=remaining*bodyLeading+8;
      if(y+Math.max(24,whole)>page.assemblyBodyBottom&&whole<=page.assemblyBodyBottom-page.assemblyBodyTop-headerHeight-19)begin();
      let available=Math.floor((page.assemblyBodyBottom-y-8)/bodyLeading);
      if(available<1||y+24>page.assemblyBodyBottom){begin();available=Math.floor((page.assemblyBodyBottom-y-8)/bodyLeading);}
      if(available<1)throw Error(documentLabel('Недостаточно места для читаемой ведомости сборки. Сократите поля штампа.'));
      const take=Math.min(remaining,available),height=Math.max(24,take*bodyLeading+8);
      book.rect(page.content.x,y,page.content.width,height,'#ffffff','#bcc3bf');
      let x=page.content.x;
      cells.forEach((lines,column)=>{book.line(x,y,x,y+height,'#bcc3bf');lines.slice(offset,offset+take).forEach((line,at)=>book.text(line,x+5,y+bodyFont+4+at*bodyLeading,bodyFont));x+=columns[column];});
      if(metadata){page[metadata]??=[];page[metadata].push({...row.value,rowIndex:index,continued:offset>0});}
      y+=height;offset+=take;remaining-=take;if(remaining)begin();
    }
  }
  return {page,y:y+10};
}

// Keep full purchase names once, then refer to those exact rows from the
// numbered operations. Partial kit components have their own full captions;
// they must never be relabelled as an entire kit just to shorten the page.
function preparationReference(row,rows){
  const matches=rows.map((other,index)=>({other,index})).filter(({other})=>hardwareKey(other)===hardwareKey(row)&&(other.assemblyIdentity||'')===(row.assemblyIdentity||''));
  return matches.length===1?matches[0].index:-1;
}
function emptyPreparation(plan){
  const owners=[...new Set(plan.steps.flatMap(step=>step.supplyModules||[]))];
  return owners.length?documentMessage`Фурнитуру подготовить по ведомости ${owners.join(', ')}; установку см. в шагах.`:documentLabel('Фурнитура и крепёж в модели для этого модуля не найдены.');
}
function parallelCaptions(step,rows,width){
  const references=[],supplies=step.hardwareRows.map(row=>{
    const index=preparationReference(row,rows);
    if(index<0)return hardwareLabel(row);
    references.push({position:index+1,quantity:row.quantity,unit:row.unit||documentLabel('шт.')});
    return documentMessage`поз. ${index+1} — ${count(row.quantity)} ${row.unit||documentLabel('шт.')}`;
  });
  const lines=[...wrapDocumentText(instructions(step),width,bodyFont),...wrapDocumentText(supplies.length?documentLabel('Использовать: ')+supplies.join('; '):'',width,bodyFont)];
  if(step.supplyModules?.length)lines.push(...wrapDocumentText(documentMessage`Комплект подготовить в ${step.supplyModules.join(', ')}; здесь установить его указанные части.`,width,bodyFont));
  return {step,lines:lines.filter(Boolean),references};
}

function preparationLayout(plan,width){
  const columns=[34,width-34-125-80,125,80],headers=[documentLabel('Поз.'),documentLabel('Фурнитура / крепёж'),documentLabel('Артикул'),documentLabel('На 1 модуль')];
  const header=headers.map((value,index)=>wrapDocumentText(value,columns[index]-10,bodyFont));
  const rows=plan.hardwareRows.map((row,index)=>{
    const cells=[String(index+1),row.name,row.code||'—',`${count(row.quantity)} ${row.unit||documentLabel('шт.')}`].map((value,column)=>wrapDocumentText(value,columns[column]-10,bodyFont));
    return {row,cells,height:Math.max(24,...cells.map(lines=>lines.length*bodyLeading+8))};
  });
  const unassigned=plan.unassignedHardwareRows.map(row=>{
    const index=preparationReference(row,plan.hardwareRows);
    return index<0?hardwareLabel(row):documentMessage`поз. ${index+1} — ${count(row.quantity)} ${row.unit||documentLabel('шт.')}`;
  });
  const note=unassigned.length?wrapDocumentText(documentLabel('Без привязки к шагу: ')+unassigned.join('; ')+documentLabel('. Установить после проверки.'),width,bodyFont):[];
  const headerHeight=Math.max(24,...header.map(lines=>lines.length*bodyLeading+8));
  const empty=wrapDocumentText(emptyPreparation(plan),width,bodyFont);
  return {columns,header,headerHeight,rows,note,empty,height:rows.length?19+headerHeight+rows.reduce((sum,row)=>sum+row.height,0)+10+note.length*bodyLeading:19+empty.length*bodyLeading+note.length*bodyLeading};
}

function parallelLayout(plan,page,cursor){
  if(plan.steps.length<=7)return null;
  const leftWidth=Math.min(600,page.content.width*.53),rightWidth=page.content.width-leftWidth-12;
  const preparation=preparationLayout(plan,leftWidth),captions=plan.steps.map(step=>parallelCaptions(step,plan.hardwareRows,rightWidth));
  const legend=wrapDocumentText(documentLabel('Поз. — строки подготовки; количество указано на этот шаг.'),rightWidth,bodyFont),headingHeight=19+legend.length*bodyLeading+5;
  const continuationTitleExtra=Math.max(0,wrapDocumentText(page.title+documentLabel(' · продолжение'),page.content.width,12).length-wrapDocumentText(page.title,page.content.width,12).length)*15;
  const layouts=[];let offset=0;
  while(offset<captions.length){
    const first=offset===0,available=page.assemblyBodyBottom-(first?cursor:page.assemblyBodyTop+continuationTitleExtra),tableHeight=first?preparation.height:24;
    let chosen=null;
    for(let end=captions.length;end>offset&&!chosen;end--){
      const selected=captions.slice(offset,end),textHeight=headingHeight+selected.reduce((sum,item)=>sum+item.lines.length*bodyLeading+4,0);
      if(textHeight>available)continue;
      for(let groupSize=1;groupSize<=4;groupSize++){
        const frames=Math.ceil(selected.length/groupSize);if(frames>12)continue;
        const figureHeight=Math.ceil(frames/3)*(minimumViewHeight+24+gap)-gap;
        if(figureHeight+12+tableHeight<=available){chosen={captions:selected,groupSize,first,figureHeight};break;}
      }
    }
    // Large inventories/exceptional captions use the existing full-width
    // measured pagination, never a smaller typeface or clipped instructions.
    if(!chosen)return null;
    layouts.push(chosen);offset+=chosen.captions.length;
  }
  return {layouts,leftWidth,rightWidth,preparation,legend,headingHeight};
}

function drawPreparation(book,page,plan,layout,x,y,width){
  book.text(documentLabel('Подготовить к сборке · на 1 модуль'),x,y+bodyFont,bodyFont,true);y+=19;
  if(!layout.rows.length){layout.empty.forEach((line,index)=>book.text(line,x,y+bodyFont+index*bodyLeading,bodyFont));y+=layout.empty.length*bodyLeading;}
  const row=(cells,height,bold=false)=>{
    book.rect(x,y,width,height,bold?'#f3f3f3':'#ffffff','#bcc3bf');let left=x;
    cells.forEach((lines,index)=>{book.line(left,y,left,y+height,'#bcc3bf');lines.forEach((line,at)=>book.text(line,left+5,y+bodyFont+4+at*bodyLeading,bodyFont,bold));left+=layout.columns[index];});y+=height;
  };
  if(layout.rows.length){
    row(layout.header,layout.headerHeight,true);
    layout.rows.forEach(({row:value,cells,height},rowIndex)=>{row(cells,height);page.assemblyPreparationRows??=[];page.assemblyPreparationRows.push({...value,rowIndex,continued:false});});y+=10;
  }
  layout.note.forEach((line,index)=>book.text(line,x,y+bodyFont+index*bodyLeading,bodyFont));
  if(plan.unassignedHardwareRows.length)page.assemblyUnassignedHardwareRows=plan.unassignedHardwareRows.map((value,rowIndex)=>({...value,rowIndex,continued:false}));
}

function drawStepView(book,renderer,report,module,visible,added,visualBounds,area,index,label){
  if(visualBounds.isEmpty())return;
  const records=[...module.parts,...(module.hardware||[])];
  const previewScene=()=>{
    const model=orientedDocumentScene(report,module);
    [...model.root.children].forEach((node,index)=>{if(!visible.has(records[index]))model.root.remove(node);});
    model.markers=model.markers.filter(marker=>added.has(marker.partNodeId));
    model.root.updateMatrixWorld(true);
    model.visualBounds.copy(visualBounds);
    return model;
  };
  const model=previewScene();
  try{
    const render=renderer.render(model,'iso',{width:900,height:660,previewScene}),start=book.current.items.length;
    book.view(render,{...area,dimensions:false,markerFont:stepMarkerFont,markers:render.markers||[]});
    const image=book.current.items[start];
    if(image?.kind==='image')registerAssemblyDimensionView(book.current,render,{x:image.x,y:image.y,w:image.w,h:image.h},area,previewScene,7,{id:'step:'+index,label});
  }finally{model.dispose();}
}

async function drawParallelAssembly(book,newPage,page,cursor,plan,layout,report,module,renderer,tick){
  const complete=orientedDocumentScene(report,module),visualBounds=complete.visualBounds.clone();complete.dispose();
  const assembled=[],installed=[];
  for(const sheet of layout.layouts){
    if(!sheet.first){page=newPage('steps');cursor=page.assemblyBodyTop;}
    page.assemblyPageKind=sheet.first?'preparation-and-steps':'steps';page.assemblyLayout='parallel';
    page.assemblyStepRange=[sheet.captions[0].step.index,sheet.captions.at(-1).step.index];page.assemblyIllustrations=[];
    const right=page.content.x+layout.leftWidth+12;
    book.text(documentMessage`Шаги ${page.assemblyStepRange.join('–')} из ${plan.steps.length}`,right,cursor+bodyFont,bodyFont,true);
    layout.legend.forEach((line,index)=>book.text(line,right,cursor+19+bodyFont+index*bodyLeading,bodyFont));
    let textY=cursor+layout.headingHeight;
    for(const caption of sheet.captions){
      caption.lines.forEach((line,index)=>book.text(line,right,textY+bodyFont+index*bodyLeading,bodyFont));textY+=caption.lines.length*bodyLeading+4;
      page.assemblySteps.push({...stepMetadata(caption.step),hardwareReferences:caption.references});
    }
    if(textY-4>page.assemblyBodyBottom+.01)throw Error(documentMessage`${module.number}: недостаточно места для читаемых инструкций сборки.`);
    const frameWidth=(layout.leftWidth-2*gap)/3,frameHeight=minimumViewHeight+24;
    for(let at=0,frame=0;at<sheet.captions.length;at+=sheet.groupSize,frame++){
      const group=sheet.captions.slice(at,at+sheet.groupSize).map(item=>item.step),x=page.content.x+(frame%3)*(frameWidth+gap),y=cursor+Math.floor(frame/3)*(frameHeight+gap);
      for(const step of group){await tick(documentMessage`${module.number} · Шаг ${step.index} из ${plan.steps.length}`);assembled.push(step.part);installed.push(...step.hardware.map(item=>item.record));}
      const first=group[0].index,last=group.at(-1).index;
      book.rect(x,y,frameWidth,frameHeight,'#ffffff','#bcc3bf');book.text(first===last?documentMessage`Шаг ${first}`:documentMessage`Шаги ${first}–${last}`,x+5,y+14,stepTitleFont,true);
      page.assemblyIllustrations.push({steps:group.map(step=>step.index),partNumbers:group.map(step=>partLabel(step.part))});
      drawStepView(book,renderer,report,module,new Set([...assembled,...installed]),new Set(group.map(step=>step.part.node.id)),
        visualBounds,{x:x+4,y:y+19,w:frameWidth-8,h:minimumViewHeight},last,first===last?documentMessage`Шаг ${first}`:documentMessage`Шаги ${first}–${last}`);
    }
    const tableY=cursor+sheet.figureHeight+12;
    if(tableY+(sheet.first?layout.preparation.height:24)>page.assemblyBodyBottom+.01)throw Error(documentMessage`${module.number}: недостаточно места для читаемой подготовки сборки.`);
    if(sheet.first)drawPreparation(book,page,plan,layout.preparation,page.content.x,tableY,layout.leftWidth);
    else book.text(documentLabel('Полные наименования и итоговые количества — в подготовке на первом листе модуля.'),page.content.x,tableY+bodyFont,bodyFont);
  }
}

export async function generateStepAssemblyDocuments(report,{module='all',stamp={},includeStamp=true,drawingStyle,onProgress=()=>{},cancelled=()=>false,rendererFactory=()=>new DocumentRenderer()}={}){
  const modules=selectedModules(report,module),supplyScopes=assemblySupplyScopes(report,modules);
  if(!modules.length&&!collectGolaCuts(report,{module}).length)throw Error(documentLabel('Нет деталей для пошаговой сборки.'));
  const book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle}),renderer=rendererFactory();renderer.setDrawingStyle?.(book.drawingStyle);
  appendNativeNotePages(book,report,{module,width:1191,height:842});
  const tick=async text=>{onProgress(text);await new Promise(r=>setTimeout(r,0));if(cancelled())throw aborted();};
  try{
    for(const moduleGroup of assemblyModuleGroups(modules,supplyScopes)){
      const m=moduleGroup.representative;
      await tick(documentMessage`${m.number} · План пошаговой сборки`);
      const plan=planModule(m,report,{cancelled,supplyScopes}),productQuantity=Number.isSafeInteger(stamp.quantity)&&stamp.quantity>0?stamp.quantity:1;
      const modulePages=[],details=[],provenance=moduleGroupText(moduleGroup),mapping=moduleGroup.quantity>1?moduleGroup.partGroups.map(slot=>slot.instances.map(x=>`${x.module.number} / ${partLabel(x.part)}: ${x.part.name}`).join('; ')).join(' · '):'';
      const provenanceLines=wrapDocumentText([provenance,mapping].filter(Boolean).join(' '),1135,bodyFont),inlineProvenance=provenanceLines.length<=3;
      const newPage=kind=>{
        const page=book.page(documentMessage`${m.number} · Комплект пошаговой сборки · ${m.name}${modulePages.length?documentLabel(' · продолжение'):''}`,'step-assembly',{width:1191,height:842,moduleNumber:m.number,quantity:productQuantity});markModuleGroup(page,moduleGroup);
        page.dimensionEditScope='steps:'+JSON.stringify([m.node?.userData?.analysisKey??m.number,modulePages.length]);
        page.assemblySteps=[];page.assemblyPageKind=kind;page.assemblyModuleQuantity=moduleGroup.quantity;page.assemblyProductQuantity=productQuantity;
        const quantityLines=wrapDocumentText(documentMessage`Шаги и подготовка — на 1 модуль. Одинаковых модулей в изделии: ${moduleGroup.quantity}; изделий по штампу: ${productQuantity}. Повторить этот состав ${moduleGroup.quantity*productQuantity} раз.`,page.content.width,bodyFont);
        quantityLines.forEach((line,index)=>book.text(line,page.content.x,page.content.y+bodyFont+index*bodyLeading,bodyFont));
        page.assemblyBodyTop=page.content.y+quantityLines.length*bodyLeading+9;
        const footer=wrapDocumentText(documentLabel('→ — уже установленные детали; ? — проверить соединение. Порядок предложен по геометрии и сохранённым связям. В шагах указан устанавливаемый состав: не прибавляйте его повторно к списку подготовки.'),page.content.width,footerFont);
        page.assemblyBodyBottom=page.content.bottom-footer.length*footerLeading-8;
        footer.forEach((line,index)=>book.text(line,page.content.x,page.assemblyBodyBottom+footerFont+8+index*footerLeading,footerFont,false,'#555555'));
        modulePages.push(page);return page;
      };
      let page=newPage('preparation'),cursor=page.assemblyBodyTop;
      if(provenance){
        const lines=inlineProvenance?provenanceLines:wrapDocumentText(documentMessage`Идентичные модули: ${moduleGroup.quantity} шт. Полный состав и соответствие позиций — в конце раздела.`,page.content.width,bodyFont);
        lines.forEach((line,index)=>book.text(line,page.content.x,cursor+bodyFont+index*bodyLeading,bodyFont));cursor+=lines.length*bodyLeading+8;
      }
      const parallel=parallelLayout(plan,page,cursor);
      if(parallel)await drawParallelAssembly(book,newPage,page,cursor,plan,parallel,report,m,renderer,tick);
      else{
      const table=(title,rows,metadata)=>{
        const result=assemblyTable(book,newPage,{page,y:cursor,title,headers:[documentLabel('Поз.'),documentLabel('Фурнитура / крепёж'),documentLabel('Артикул'),documentLabel('На 1 модуль')],widths:[45,650,260,180],rows:rows.map((row,index)=>({cells:[String(index+1),row.name,row.code||'—',`${count(row.quantity)} ${row.unit||documentLabel('шт.')}`],value:row})),metadata});page=result.page;cursor=result.y;
      };
      if(plan.hardwareRows.length)table(documentLabel('Подготовить к сборке · готовые комплекты и крепёж'),plan.hardwareRows,'assemblyPreparationRows');
      else{const lines=wrapDocumentText(emptyPreparation(plan),page.content.width,bodyFont);lines.forEach((line,index)=>book.text(line,page.content.x,cursor+bodyFont+index*bodyLeading,bodyFont));cursor+=Math.max(24,lines.length*bodyLeading+8);}
      if(plan.unassignedHardwareRows.length)table(documentLabel('Без привязки к шагу · из списка подготовки, установить после проверки'),plan.unassignedHardwareRows,'assemblyUnassignedHardwareRows');
      const full=orientedDocumentScene(report,m),visualBounds=full.visualBounds.clone();full.dispose();
      const assembled=[],installed=[],columns=plan.steps.length===4||plan.steps.length>=7?4:Math.min(3,plan.steps.length),width=(page.content.width-gap*(columns-1))/columns;
      let stepHeading=null;
      for(let offset=0;offset<plan.steps.length;offset+=columns){
        const group=plan.steps.slice(offset,offset+columns),maxHeight=page.assemblyBodyBottom-page.assemblyBodyTop-25,layouts=group.map(step=>frameText(step,width,maxHeight)),height=Math.max(...layouts.map(layout=>layout.height));
        if(cursor+height+(stepHeading?0:25)>page.assemblyBodyBottom){page=newPage('steps');cursor=page.assemblyBodyTop;stepHeading=null;}
        if(!stepHeading){book.text('',page.content.x,cursor+11,11,true);stepHeading=page.items.at(-1);cursor+=25;}
        page.assemblyPageKind=page.assemblyPreparationRows?.length?'preparation-and-steps':'steps';
        page.assemblyStepRange=[page.assemblySteps[0]?.index??group[0].index,group.at(-1).index];stepHeading.text=documentMessage`Шаги ${page.assemblyStepRange.join('–')} из ${plan.steps.length}`;
        for(const [index,step] of group.entries()){
          await tick(documentMessage`${m.number} · Шаг ${step.index} из ${plan.steps.length}`);
          const x=page.content.x+index*(width+gap),y=cursor,layout=layouts[index];
          if(y+height>page.assemblyBodyBottom+.01)throw Error(documentMessage`${m.number}: недостаточно места для читаемого шага сборки. Сократите поля штампа.`);
          book.rect(x,y,width,height,'#ffffff','#bcc3bf');book.text(documentMessage`Шаг ${step.index}`,x+5,y+14,stepTitleFont,true);
          page.assemblySteps.push(stepMetadata(step));if(layout.details)details.push(step);
          assembled.push(step.part);installed.push(...step.hardware.map(item=>item.record));
          // Copy the complete ownership graph first; selected parents never
          // drag not-yet-installed nested physical records into a frame.
          drawStepView(book,renderer,report,m,new Set([...assembled,...installed]),new Set([step.part.node.id]),visualBounds,
            {x:x+4,y:y+19,w:width-8,h:height-layout.textHeight-22},step.index,documentMessage`Шаг ${step.index}`);
          layout.lines.forEach((line,at)=>book.text(line,x+5,y+height-layout.textHeight+bodyFont+at*bodyLeading,bodyFont,false,'#333333'));
        }
        cursor+=height+gap;
      }
      for(const step of details){
        page=newPage('step-details');cursor=page.assemblyBodyTop;
        const result=assemblyTable(book,newPage,{page,y:cursor,title:documentMessage`Шаг ${step.index} · ${partLabel(step.part)} · полный состав`,headers:[documentLabel('Назначение'),documentLabel('Наименование'),documentLabel('Артикул'),documentLabel('Кол. на шаг')],widths:[110,585,260,180],rows:[{cells:[documentLabel('Деталь'),step.part.name,'—',documentLabel('1 шт.')],value:{stepIndex:step.index,partNumber:partLabel(step.part)}},...step.hardwareRows.map(row=>({cells:[documentLabel('Использовать'),row.name,row.code||'—',`${count(row.quantity)} ${row.unit||documentLabel('шт.')}`],value:{...row,stepIndex:step.index}}))],metadata:'assemblyStepHardwareRows'});page=result.page;cursor=result.y;
      }
      }
      if(moduleGroup.quantity>1&&!inlineProvenance){
        page=newPage('module-instances');cursor=page.assemblyBodyTop;
        assemblyTable(book,newPage,{page,y:cursor,title:documentLabel('Идентичные модули · соответствие позиций деталей'),headers:[documentLabel('Модуль'),documentLabel('Деталь'),documentLabel('Наименование')],widths:[95,95,945],rows:moduleGroup.partGroups.flatMap(slot=>slot.instances.map(item=>({cells:[`${item.module.number} · ${item.module.name}`,partLabel(item.part),item.part.name],value:{moduleNumber:item.module.number,partNumber:partLabel(item.part)}}))),metadata:'assemblyModuleInstances'});
      }
    }
    appendGolaPages(book,report,{module});
    return book.finish();
  }finally{renderer.dispose();}
}
