import {
  cuttingEdges, cuttingPartKey, cuttingPartNumber, cuttingPlanMetrics, cutFitsMachine,
  finishSheet, preparedSheet, recordCut, scheduleWorkshopCuts, stockUsage
} from './document-cutting-data.js';
import {crossGrainAxis} from './document-cutting-orientation.js';
import {cuttingSawCenter} from './document-cutting-map-marks.js';

const EPS=1e-6;
const MAX_SEARCH_STEPS=12000;
const MAX_CUT_DEPTH=180;
const MAX_SNAP_CANDIDATES=8192;
const MAX_SNAP_VALIDATIONS=24;
const axisSize={x:'width',y:'height'};
const planeAxes=['x','y'];
const end=(rect,axis)=>rect[axis]+rect[axisSize[axis]];
const near=(a,b)=>Math.abs(a-b)<=EPS;
const sameRect=(a,b)=>near(a.x,b.x)&&near(a.y,b.y)&&near(a.width,b.width)&&near(a.height,b.height);
const contains=(outer,inner)=>outer&&['x','y'].every(axis=>inner[axis]>=outer[axis]-EPS&&end(inner,axis)<=end(outer,axis)+EPS);
const separated=(a,b,kerf)=>['x','y'].some(axis=>end(a,axis)+kerf<=b[axis]+EPS||end(b,axis)+kerf<=a[axis]+EPS);
const partCopy=placement=>placement.copyNumber??1;
const geometryKey=rect=>[rect.x,rect.y,rect.width,rect.height].map(value=>Math.round(value/EPS)).join(',');
const orderedDirection=direction=>direction==='length'?'y':direction==='width'?'x':null;

// Each candidate cuts the entire current rectangle. Use the two real part edges
// on either side of a gap so the remaining scrap and blade can go either way.
function cutCandidates(rect,parts,axes,kerf,minStripWidth,previousCuts){
  const cuts=[];
  for(const axis of axes){
    const ordered=parts.slice().sort((a,b)=>a[axis]-b[axis]||end(a,axis)-end(b,axis));
    const size=ordered.length;
    const prior=previousCuts.find(cut=>cut.axis===axis);
    function add(at,keep,index,rank){
      const start=rect[axis],finish=end(rect,axis);
      if(at<=start+EPS||at>=finish-EPS)return;
      const sameCut=prior&&prior.keep===keep&&near(prior.at,at);
      cuts.push({axis,at,keep,index,ordered,rank:rank??(sameCut?0:index>0&&index<size?1:2),
        balance:Math.abs(size-2*index),offset:at-start});
    }
    add(ordered[0][axis],'after',0);
    let lastEnd=-Infinity;
    for(let index=1;index<=size;index++){
      lastEnd=Math.max(lastEnd,end(ordered[index-1],axis));
      if(index===size){
        add(lastEnd,'before',size);
      }else if(lastEnd+kerf<=ordered[index][axis]+EPS){
        add(lastEnd,'before',index);
        const nextStart=ordered[index][axis];
        if(!near(lastEnd+kerf,nextStart)||kerf>EPS)add(nextStart,'after',index);
        if(minStripWidth&&lastEnd+kerf<nextStart-EPS){
          const min=Math.max(lastEnd,rect[axis]+minStripWidth);
          const max=Math.min(nextStart-kerf,end(rect,axis)-kerf-minStripWidth);
          if(min<=max+EPS)add((min+max)/2,'before',index,3);
        }
      }
    }
    if(prior&&!cuts.some(cut=>cut.axis===axis&&near(cut.at,prior.at)&&cut.keep===prior.keep)){
      const index=ordered.findIndex(part=>part[axis]>=prior.kerfEnd-EPS);
      add(prior.at,prior.keep,index===-1?size:index,3);
    }
  }
  cuts.sort((a,b)=>a.rank-b.rank||a.balance-b.balance||a.offset-b.offset);
  return cuts;
}

function findCutTree(sheet,usable,parts,machine,firstAxis,kerf,budget,legacyStripSchedule){
  const previous=new Map();
  for(const cut of sheet.cuts){
    if(cut.stage.startsWith('trim-'))continue;
    const key=geometryKey(cut.input);
    if(!previous.has(key))previous.set(key,[]);
    previous.get(key).push(cut);
  }
  const failed=new Set();
  let steps=0;
  function solve(rect,items,depth,stripPhase){
    if(!items.length)return {kind:'offcut'};
    if(items.length===1&&sameRect(rect,items[0]))return {kind:'part',part:items[0]};
    if(depth>=MAX_CUT_DEPTH||steps>=MAX_SEARCH_STEPS||budget&&budget.remaining<=0)return null;
    const rectKey=geometryKey(rect),key=`${depth===0}|${stripPhase}|${rectKey}`;
    if(failed.has(key))return null;
    const old=previous.get(rectKey)||[];
    const cross=firstAxis==='y'?'x':'y';
    const axes=stripPhase?depth===0?[firstAxis]:[firstAxis,cross]:old[0]?.axis==='y'?['y','x']:['x','y'];
    const candidates=cutCandidates(rect,items,axes,kerf,machine.minStripWidth,old);
    if(stripPhase&&!legacyStripSchedule){
      candidates.sort((a,b)=>Number(a.axis!==firstAxis)-Number(b.axis!==firstAxis)
        ||Number(a.index===0||a.index===a.ordered.length)-Number(b.index===0||b.index===b.ordered.length)
        ||a.offset-b.offset);
    }
    for(const {axis,at,keep,index,ordered} of candidates){
      if(++steps>MAX_SEARCH_STEPS||budget&&--budget.remaining<0)return null;
      const strip=stripPhase&&axis===firstAxis,stage=strip?'strip':'part';
      const draft={cuts:[]};
      const cut=recordCut(draft,rect,axis,at,kerf,keep,stage);
      if(!cutFitsMachine(machine,draft.cuts[0]))continue;
      const beforeItems=ordered.slice(0,index),afterItems=ordered.slice(index);
      if(beforeItems.some(part=>!contains(cut.before,part))||afterItems.some(part=>!contains(cut.after,part)))continue;
      const before=cut.before&&solve(cut.before,beforeItems,depth+1,strip&&!legacyStripSchedule);
      if(cut.before&&!before)continue;
      const after=cut.after&&solve(cut.after,afterItems,depth+1,strip&&!legacyStripSchedule);
      if(cut.after&&!after)continue;
      const partsInKeep=keep==='before'?beforeItems:afterItems;
      return {kind:'cut',axis,at,keep,stage,before,after,partNumber:(!strip||legacyStripSchedule)&&partsInKeep.length===1?(cuttingPartNumber(partsInKeep[0].part)||partsInKeep[0].part.name):''};
    }
    failed.add(key);
    return null;
  }
  return solve(usable,parts,0,!!firstAxis);
}

function buildEditedSheet(original,parts,group,budget,legacyStripSchedule=false){
  const {machine,direction}=group;
  const workshop=!legacyStripSchedule&&group.optimization?.priority==='workshop';
  const {stock,number,stockInstance,sourceStock}=original;
  const sheet=preparedSheet(number,stock);
  sheet.stockInstance=stockInstance;
  if(sourceStock)sheet.sourceStock=sourceStock;
  if(sheet.cuts.some(cut=>!cutFitsMachine(machine,cut)))throw new Error('Формат листа превышает ограничение длины реза при обрезке.');
  if(!parts.length)return finishSheet(sheet);
  const usable=sheet.leftovers[0];
  const axis=orderedDirection(direction);
  const axes=axis?[axis]:workshop?[...new Set([original.cuts.find(cut=>cut.stage==='strip')?.axis??'y','y','x',null])]:[null];
  let tree=null;
  for(const axis of axes){
    tree=findCutTree(original,usable,parts,machine,axis,stock.kerf,budget,legacyStripSchedule);
    if(tree)break;
  }
  if(!tree)throw new Error('Здесь не получится выпилить заготовки прямыми резами с выбранными настройками станка и направлением первого реза.');
  sheet.leftovers=[];
  const leaves=new Map(),detached=[];
  function write(node,rect,stripPhase=false){
    if(!node)return;
    if(stripPhase&&node.kind==='cut'&&node.stage!=='strip'){detached.push([node,rect]);return;}
    if(node.kind==='offcut'){
      sheet.leftovers.push(rect);
    }else if(node.kind==='part'){
      leaves.set(node.part,{...node.part,x:rect.x,y:rect.y,width:rect.width,height:rect.height,regionId:rect.id});
    }else{
      const {axis,at,keep,stage,partNumber,before,after}=node;
      const split=recordCut(sheet,rect,axis,at,stock.kerf,keep,stage,partNumber);
      write(before,split.before,stripPhase);
      write(after,split.after,stripPhase);
    }
  }
  write(tree,usable,!legacyStripSchedule);
  for(const [node,rect] of detached)write(node,rect);
  sheet.placements=parts.map(part=>leaves.get(part));
  return finishSheet(workshop?scheduleWorkshopCuts(sheet):sheet);
}

export function cuttingPlacementOrientation(placement,stock,rotate=false){
  const {grain}=placement;
  const rotation=rotate?(placement.rotation%180===0?placement.rotation+90:placement.rotation-90):placement.rotation;
  const sheetAxis=rotation%180?crossGrainAxis(grain.axis):grain.axis;
  if(placement.grainGroup?.layout==='grid'){
    return !rotate&&placement.grainGroup.axis===stock.grainAxis?{rotation,sheetAxis}:null;
  }
  const respectGrain=placement.grainGroup||(placement.respectGrain??stock.respectGrain);
  if(respectGrain&&(grain.axis?sheetAxis!==stock.grainAxis:grain.known||rotation!==(stock.orientation??0)))return null;
  return {rotation,sheetAxis};
}

function positionPart(placement,{x,y,rotate},stock){
  if(!Number.isFinite(x)||!Number.isFinite(y))throw new Error('Укажите координаты X и Y в миллиметрах.');
  const {part,grain}=placement,orientation=cuttingPlacementOrientation(placement,stock,rotate);
  if(!orientation)throw new Error('При таком повороте направление текстуры детали не совпадает с текстурой листа.');
  const {rotation,sheetAxis}=orientation;
  if(!rotate&&placement.edges)return {...placement,x,y};
  const band=cuttingEdges(part,rotation);
  const width=rotate?placement.height:placement.width,height=rotate?placement.width:placement.height;
  return {...placement,x,y,rotation,width,height,grain:{...grain,sheetAxis},edges:band.edges,edgesBySide:band.bySide,
    warnings:[...new Set([...placement.warnings,...band.warnings])]};
}

function addSheet(group,sourceSheetNumber){
  const source=group.sheets.find(sheet=>sheet.number===sourceSheetNumber);
  const requested=source?.sourceStock??source?.stock;
  const used=stock=>group.sheets.filter(sheet=>sheet.stock.id===stock.id).length;
  const available=group.stock.filter(stock=>stock.quantity===undefined||used(stock)<stock.quantity);
  const stock=available.find(stock=>stock===requested)
    ||available.find(stock=>stock.quantity===undefined)
    ||available[0];
  if(!stock)throw new Error('Нет свободных листов или остатков этого материала. Добавьте запас в настройках раскроя.');
  const number=group.sheets.reduce((max,sheet)=>Math.max(max,sheet.number),0)+1;
  const sheet=preparedSheet(number,stock);
  if(sheet.cuts.some(cut=>!cutFitsMachine(group.machine,cut))){
    throw new Error('Формат выбранного листа превышает допустимую длину реза при обрезке.');
  }
  sheet.stockInstance=group.sheets.filter(other=>other.stock.id===stock.id).reduce((max,other)=>Math.max(max,other.stockInstance??0),0)+1;
  return finishSheet(sheet);
}

function reorderSheet(plan,group,sheet,offset){
  if(offset!==-1&&offset!==1)throw new Error('Выберите, куда переместить лист в списке.');
  const index=group.sheets.indexOf(sheet),target=index+offset;
  if(target<0||target>=group.sheets.length)throw new Error('Лист уже находится на границе списка.');
  const sheets=group.sheets.slice();
  [sheets[index],sheets[target]]=[sheets[target],sheets[index]];
  return updatePlan(plan,group,sheets,{materialKey:group.key,sheetNumber:sheet.number});
}

function rotateSheet(plan,group,sheet,legacyStripSchedule){
  const oldStock=sheet.stock;
  const stock={...oldStock,length:oldStock.width,width:oldStock.length,grainAxis:crossGrainAxis(oldStock.grainAxis),
    orientation:((oldStock.orientation??0)+90)%360};
  const fromLeft=sheet.origin==='top-left';
  // Turning the stock and side-A part features uses the same physical rotation.
  const rotateRect=rect=>({...rect,
    x:fromLeft?rect.y:oldStock.width-rect.y-rect.height,
    y:fromLeft?oldStock.length-rect.x-rect.width:rect.x,
    width:rect.height,height:rect.width});
  const cuts=sheet.cuts.filter(cut=>!cut.stage.startsWith('trim-')).map(cut=>{
    const axis=crossGrainAxis(cut.axis),input=rotateRect(cut.input);
    const reverse=fromLeft?cut.axis==='x':cut.axis==='y';
    if(!reverse)return {...cut,axis,input};
    const limit=fromLeft?oldStock.length:oldStock.width;
    return {...cut,axis,input,at:limit-cut.at,kerfStart:limit-cut.kerfEnd,kerfEnd:limit-cut.kerfStart,
      keep:cut.keep==='before'?'after':'before'};
  });
  const parts=sheet.placements.map(part=>{
    const rotation=(part.rotation+90)%360,band=cuttingEdges(part.part,rotation);
    return {...rotateRect(part),rotation,grain:{...part.grain,sheetAxis:crossGrainAxis(part.grain.sheetAxis)},
      edges:band.edges,edgesBySide:band.bySide,
      ...(part.grainGroup?{grainGroup:{...part.grainGroup,axis:crossGrainAxis(part.grainGroup.axis)}}:{})};
  });
  validateBounds(parts,stock);
  const oriented={...sheet,sourceStock:sheet.sourceStock??oldStock,stock,cuts};
  const turned=buildEditedSheet(oriented,parts,group,undefined,legacyStripSchedule);
  const sheets=group.sheets.map(item=>item===sheet?turned:item);
  return updatePlan(plan,group,sheets,{materialKey:group.key,sheetNumber:sheet.number});
}

function updatePlan(plan,group,sheets,lastEdit,unplaced=group.unplaced){
  // Empty sheets stay selectable during editing. Purchase and cut totals
  // reflect occupied sheets, and documents can omit the unused placeholders.
  const used=sheets.filter(sheet=>sheet.placements.length>0);
  const updatedGroup={...group,sheets,unplaced,stockUsage:stockUsage(used),
    optimization:group.optimization&&{...group.optimization,result:cuttingPlanMetrics(used),materialAlternative:null,workshopAlternative:null}};
  const groups=plan.groups.map(item=>item===group?updatedGroup:item);
  const occupied=groups.flatMap(item=>item.sheets.filter(sheet=>sheet.placements.length>0));
  const stock=groups.flatMap(item=>item.stockUsage.map(row=>({...row,material:item.material,materialKey:item.key,thickness:item.thickness})));
  const omitted=groups.flatMap(item=>item.unplaced);
  const placedCount=occupied.reduce((sum,sheet)=>sum+sheet.placements.length,0);
  const remnantCount=occupied.filter(sheet=>sheet.stock.kind==='remnant').length;
  return {...plan,groups,stockUsage:stock,newSheetCount:occupied.length-remnantCount,remnantCount,sheetCount:occupied.length,
    placedCount,unplaced:omitted,unplacedCount:omitted.length,complete:!omitted.length&&plan.excludedCount===plan.intentionallyExcludedCount,
    optimization:{...plan.optimization,result:cuttingPlanMetrics(occupied),materialAlternative:null,workshopAlternative:null},lastEdit};
}

function selectedParts(sheet,records){
  const parts=sheet?.placements||[],byRegion=new Map(parts.map(part=>[part.regionId,part]));
  return records.map(record=>{
    const matches=part=>part&&(record.sourceIndex===undefined||part.sourceIndex===record.sourceIndex)
      &&(record.copyNumber===undefined||partCopy(part)===record.copyNumber)
      &&(record.partKey===undefined||cuttingPartKey(part.part)===record.partKey);
    const original=record&&byRegion.get(record.regionId);
    if(matches(original))return original;
    // Saved edits made before cuts were scheduled in strip order may refer to
    // an older region id. Recover only from the complete, unique part identity.
    if(record?.sourceIndex!==undefined&&record.partKey!==undefined){
      const matching=parts.filter(matches);
      if(matching.length===1)return matching[0];
    }
    throw new Error('Деталь или лист изменились после пересчёта. Выберите их заново.');
  });
}

function checkGrainGroups(selected,source,target){
  const selectedCounts=new Map();
  for(const part of selected){
    const matching=part.grainGroup;
    if(!matching)continue;
    const key=JSON.stringify([matching.id,partCopy(part)]);
    const count=(selectedCounts.get(key)?.count??0)+1;
    selectedCounts.set(key,{count,required:matching.count});
  }
  if([...selectedCounts.values()].some(({count,required})=>count!==required)){
    throw new Error('Выберите все детали комплекта с подбором текстуры, чтобы перенести его целиком.');
  }
  if(selectedCounts.size&&!near(source.stock.kerf,target.stock.kerf)){
    throw new Error('Перенесите комплект с подбором текстуры на лист с той же шириной пропила.');
  }
  if(source.stock.grainAxis!==target.stock.grainAxis&&selected.some(part=>part.grainGroup&&(part.grain.axis||part.grainGroup.layout==='grid'))){
    throw new Error('Перенесите комплект с подбором текстуры на лист с тем же направлением текстуры.');
  }
}

const placementIdentity=placement=>({
  regionId:placement.regionId,sourceIndex:placement.sourceIndex,
  copyNumber:partCopy(placement),partKey:cuttingPartKey(placement.part)
});

function validateBounds(parts,stock){
  const {length,width,trim}=stock;
  const usable={x:trim,y:trim,width:length-2*trim,height:width-2*trim};
  if(parts.some(part=>!contains(usable,part)))throw new Error('Деталь выходит за рабочие границы листа с учётом обрезки.');
}

function placementConflict(){
  return new Error('Деталь пересекает соседнюю заготовку или зазор между ними меньше ширины пропила.');
}

function unplacedRow(group,{sourceIndex,copyNumber=1,partKey}){
  return group.unplaced.find(item=>item.manualPlacement?.sourceIndex===sourceIndex&&partCopy(item)===copyNumber
    &&(partKey===undefined||cuttingPartKey(item.part)===partKey));
}

function changePlacementGrain(plan,group,edit){
  const {sheetNumber,respectGrain}=edit;
  if(typeof respectGrain!=='boolean')throw new Error('Выберите, учитывать ли направление текстуры.');
  const sheet=group.sheets.find(item=>item.number===sheetNumber);
  const row=sheetNumber===undefined?unplacedRow(group,edit):null;
  if(!sheet&&!row)throw new Error('Деталь или лист изменились после пересчёта. Выберите их заново.');
  const piece=row?row.manualPlacement:selectedParts(sheet,[edit])[0];
  if(piece.grainGroup)throw new Error('Деталь входит в группу подбора текстуры.');
  const changed={...piece,respectGrain};
  if(sheet&&respectGrain&&!cuttingPlacementOrientation(changed,sheet.stock)){
    throw new Error('Сначала поверните деталь вдоль текстуры листа.');
  }
  const sheets=row?group.sheets:group.sheets.map(item=>item===sheet?
    {...item,placements:item.placements.map(part=>part===piece?changed:part)}:item);
  const unplaced=row?group.unplaced.map(item=>item===row?{...item,manualPlacement:changed}:item):group.unplaced;
  const groups=plan.groups.map(item=>item===group?{...item,sheets,unplaced}:item);
  return {...plan,groups,unplaced:row?groups.flatMap(item=>item.unplaced):plan.unplaced,
    lastEdit:{kind:'set-grain',materialKey:group.key,sheetNumber,...placementIdentity(changed)}};
}

function placeUnplaced(plan,group,edit,legacyStripSchedule){
  const row=unplacedRow(group,edit),target=group.sheets.find(sheet=>sheet.number===edit.targetSheetNumber);
  if(!row?.manualPlacement||!target)throw new Error('Неразмещённая деталь или лист изменились. Выберите их заново.');
  const part=positionPart(row.manualPlacement,edit,target.stock);
  validateBounds([part],target.stock);
  if(target.placements.some(item=>!separated(item,part,target.stock.kerf)))throw placementConflict();
  const updated=buildEditedSheet(target,[...target.placements,part],group,undefined,legacyStripSchedule);
  const lastEdit={materialKey:group.key,sheetNumber:target.number,...placementIdentity(updated.placements.at(-1))};
  const sheets=group.sheets.map(sheet=>sheet===target?updated:sheet);
  return updatePlan(plan,group,sheets,lastEdit,group.unplaced.filter(item=>item!==row));
}

function unplacePart(plan,group,edit,legacyStripSchedule){
  const source=group.sheets.find(sheet=>sheet.number===edit.sheetNumber);
  const [placement]=selectedParts(source,[edit]);
  if(placement.grainGroup){
    throw new Error('Деталь входит в группу подбора текстуры. Её нельзя снять с листа отдельно.');
  }
  const manualPlacement={...placement,x:0,y:0,regionId:null};
  const {part,width,height,rotation,grain,copyNumber}=placement;
  const row={part,width,height,rotation,grain,code:'manual-unplaced',reason:'Деталь снята с листа вручную.',
    ...(copyNumber!==undefined?{copyNumber}:{}),manualPlacement};
  const updated=buildEditedSheet(source,source.placements.filter(part=>part!==placement),group,undefined,legacyStripSchedule);
  const sheets=group.sheets.map(sheet=>sheet===source?updated:sheet);
  const lastEdit={materialKey:group.key,sheetNumber:source.number,...placementIdentity(manualPlacement),unplaced:true};
  return updatePlan(plan,group,sheets,lastEdit,[...group.unplaced,row]);
}

/**
 * Edit a calculated layout without changing source panel data. X is measured
 * inward from the sheet's datum edge and Y is measured down from the top.
 * A group moves by the datum-side top corner of its bounds, keeping member offsets.
 * Rotate toggles a single part 0/90 degrees. Invalid edits leave the input intact.
 */
export function editCuttingPlan(plan,edit,{legacyStripSchedule=false}={}){
  const {materialKey,sheetNumber,targetSheetNumber,x,y,rotate=false}=edit;
  const group=plan?.groups.find(item=>item.key===materialKey);
  if(!group||plan.settingErrors.length)throw new Error('Сначала рассчитайте раскрой с корректными настройками.');
  if(edit.kind==='set-grain')return changePlacementGrain(plan,group,edit);
  if(edit.kind==='add-sheet'){
    const sheet=addSheet(group,edit.sourceSheetNumber);
    return updatePlan(plan,group,[...group.sheets,sheet],{materialKey,sheetNumber:sheet.number});
  }
  if(edit.kind==='reorder-sheet'||edit.kind==='rotate-sheet'){
    const sheet=group.sheets.find(item=>item.number===sheetNumber);
    if(!sheet)throw new Error('Лист изменился после пересчёта. Выберите его заново.');
    return edit.kind==='reorder-sheet'?reorderSheet(plan,group,sheet,edit.offset):rotateSheet(plan,group,sheet,legacyStripSchedule);
  }
  if(edit.kind==='place-unplaced')return placeUnplaced(plan,group,edit,legacyStripSchedule);
  if(edit.kind==='unplace')return unplacePart(plan,group,edit,legacyStripSchedule);
  const groupMove=edit.kind==='move-group';
  if(edit.kind&&edit.kind!=='move'&&!groupMove)throw new Error('Действие с картой раскроя неизвестно.');
  const records=groupMove?edit.members:[edit];
  if(!Array.isArray(records)||records.length<(groupMove?2:1)||new Set(records.map(record=>record?.regionId)).size!==records.length){
    throw new Error('Выберите разные детали на одной карте, чтобы перенести их вместе.');
  }
  if(groupMove&&rotate)throw new Error('Поворот нескольких деталей одновременно недоступен.');
  const source=group.sheets.find(sheet=>sheet.number===sheetNumber);
  const target=group.sheets.find(sheet=>sheet.number===(targetSheetNumber??sheetNumber));
  if(!target)throw new Error('Деталь или лист изменились после пересчёта. Выберите их заново.');
  const selected=selectedParts(source,records);
  if(!groupMove&&selected[0].grainGroup){
    throw new Error('Деталь входит в группу подбора текстуры. Перенос по одной детали нарушит рисунок.');
  }
  checkGrainGroups(selected,source,target);

  const originX=Math.min(...selected.map(part=>part.x)),originY=Math.min(...selected.map(part=>part.y));
  const moved=selected.map(part=>positionPart(part,{x:x+(part.x-originX),y:y+(part.y-originY),rotate},target.stock));
  const editResult=placements=>{
    const members=placements.map(placementIdentity);
    return {materialKey,sheetNumber:target.number,...members[0],...(groupMove?{members}:{})};
  };
  if(source===target&&!rotate&&near(x,originX)&&near(y,originY))return {...plan,lastEdit:editResult(selected)};

  const {kerf}=target.stock;
  validateBounds(moved,target.stock);
  const movedBySource=new Map(selected.map((part,index)=>[part,moved[index]]));
  const remaining=target.placements.filter(item=>!movedBySource.has(item));
  const conflict=moved.some(part=>remaining.some(item=>!separated(item,part,kerf)))
    ||kerf>source.stock.kerf+EPS&&moved.some((part,index)=>moved.slice(index+1).some(item=>!separated(item,part,kerf)));
  if(conflict)throw placementConflict();

  const targetParts=source===target?target.placements.map(part=>movedBySource.get(part)??part):[...remaining,...moved];
  const updatedTarget=buildEditedSheet(target,targetParts,group,undefined,legacyStripSchedule);
  const updatedSource=source===target?updatedTarget:buildEditedSheet(source,source.placements.filter(part=>!movedBySource.has(part)),group,undefined,legacyStripSchedule);
  const updatedByInput=new Map(targetParts.map((part,index)=>[part,updatedTarget.placements[index]]));
  const sheets=group.sheets.map(sheet=>sheet===target?updatedTarget:sheet===source?updatedSource:sheet);
  return updatePlan(plan,group,sheets,editResult(moved.map(part=>updatedByInput.get(part))));
}

// Iterate the Cartesian product in increasing distance without materializing
// every pair. A row becomes available when the first position of the previous
// row is popped, and the next column becomes available within that same row.
function* anchorCandidates(xs,ys,x,y){
  const heap=[];
  function push(i,j){
    if(i>=xs.length||j>=ys.length)return;
    const value={i,j,x:xs[i],y:ys[j],distance:(xs[i]-x)**2+(ys[j]-y)**2};
    let index=heap.length;
    heap.push(value);
    while(index){
      const parent=(index-1)>>1;
      if(heap[parent].distance<=value.distance)break;
      heap[index]=heap[parent];index=parent;
    }
    heap[index]=value;
  }
  push(0,0);
  while(heap.length){
    const first=heap[0],last=heap.pop();
    if(heap.length){
      let index=0;
      for(let child=1;child<heap.length;child=index*2+1){
        if(heap[child+1]?.distance<heap[child].distance)child++;
        if(heap[child].distance>=last.distance)break;
        heap[index]=heap[child];index=child;
      }
      heap[index]=last;
    }
    yield first;
    if(first.j===0)push(first.i+1,0);
    push(first.i,first.j+1);
  }
}

const crossAxis=axis=>axis==='x'?'y':'x';
const touchesCut=(part,cut,offset=0)=>{
  const axis=crossAxis(cut.axis);
  return part[axis]+offset<cut.to-EPS&&end(part,axis)+offset>cut.from+EPS;
};

function partBordersCut(part,cut){
  return touchesCut(part,cut)&&(near(end(part,cut.axis),cut.kerfStart)||near(part[cut.axis],cut.kerfEnd));
}

function reusedCutGuide(sheet,{part,cut},anchor){
  const offset=anchor[crossAxis(cut.axis)];
  for(const current of sheet.cuts){
    if(current.axis!==cut.axis||!near(current.kerfStart,cut.kerfStart)||!near(current.kerfEnd,cut.kerfEnd))continue;
    const span={axis:cut.axis,from:Math.max(cut.from,current.from),to:Math.min(cut.to,current.to)};
    if(span.to-span.from>EPS&&touchesCut(part,span,offset)){
      return {...span,at:cuttingSawCenter(current)};
    }
  }
  return null;
}

function* nearbyCutAnchors(cuts,pieces,staticParts,movingParts,requested,tolerance,limits){
  const matches={x:new Map(),y:new Map()};
  for(const cut of cuts){
    const {axis,kerfStart,kerfEnd}=cut;
    // A cut can bound an offcut without touching any part. Ignore only
    // vacated part edges with no other part that uses them.
    if(!cut.stage.startsWith('trim-')&&movingParts.some(part=>partBordersCut(part,cut))
      &&!staticParts.some(part=>partBordersCut(part,cut)))continue;
    for(const part of pieces){
      for(const value of [kerfStart-end(part,axis),kerfEnd-part[axis]]){
        if(value<limits.min-EPS||value>limits[axis]+EPS||Math.abs(value-requested[axis])>tolerance)continue;
        const coordinate=Math.max(limits.min,Math.min(limits[axis],value));
        const list=matches[axis].get(coordinate)??[];
        list.push({part,cut});
        matches[axis].set(coordinate,list);
      }
    }
  }
  const coordinates=axis=>[...new Set([requested[axis],...matches[axis].keys()])]
    .sort((a,b)=>Math.abs(a-requested[axis])-Math.abs(b-requested[axis])||a-b);
  let checked=0;
  for(const {x,y,distance} of anchorCandidates(coordinates('x'),coordinates('y'),requested.x,requested.y)){
    if(++checked>MAX_SNAP_CANDIDATES||distance>tolerance**2)break;
    const anchor={x,y};
    if(planeAxes.some(axis=>anchor[axis]<limits.min-EPS||anchor[axis]>limits[axis]+EPS))continue;
    const changed=planeAxes.filter(axis=>!near(anchor[axis],requested[axis]));
    const contacts=planeAxes.flatMap(axis=>{
      const list=(matches[axis].get(anchor[axis])??[]).filter(({part,cut})=>touchesCut(part,cut,anchor[crossAxis(axis)]));
      return list.length?[{axis,list}]:[];
    });
    if(!contacts.length||changed.some(axis=>!contacts.some(contact=>contact.axis===axis)))continue;
    yield {anchor,guides:sheet=>{
      const cutGuides=contacts.flatMap(({list})=>{
        for(const contact of list){
          const guide=reusedCutGuide(sheet,contact,anchor);
          if(guide)return [guide];
        }
        return [];
      });
      if(changed.some(axis=>!cutGuides.some(guide=>guide.axis===axis)))return null;
      return cutGuides.length?cutGuides:null;
    }};
  }
}

/** Snap an interactive edit to a blade-safe anchor near the drop point. The
 * sheet and expanded obstacle edges define candidate coordinates; a fit still
 * has to pass the same machine and guillotine checks as a typed coordinate. */
export function nearestValidCuttingPlacement(plan,edit,{cutSnapDistance=0,onlyExistingCuts=false,includeGuides=false}={}){
  const {materialKey,sheetNumber,targetSheetNumber,x,y,rotate=false}=edit;
  const group=plan?.groups.find(item=>item.key===materialKey);
  const target=group?.sheets.find(item=>item.number===(targetSheetNumber??sheetNumber));
  if(!target||plan.settingErrors.length||!Number.isFinite(x)||!Number.isFinite(y))return null;
  const {length,width,kerf,trim}=target.stock;
  const unplaced=edit.kind==='place-unplaced',groupMove=edit.kind==='move-group';
  const source=unplaced?null:group.sheets.find(item=>item.number===sheetNumber);
  let selection,pieces,originX,originY;
  try{
    const pending=unplaced?unplacedRow(group,edit)?.manualPlacement:null;
    if(unplaced&&!pending||!unplaced&&!source||groupMove&&rotate)return null;
    selection=unplaced?[pending]:selectedParts(source,groupMove?edit.members:[edit]);
    if(!selection.length||new Set(selection).size!==selection.length)return null;
    if(source)checkGrainGroups(selection,source,target);
    originX=Math.min(...selection.map(part=>part.x));originY=Math.min(...selection.map(part=>part.y));
    pieces=selection.map(part=>positionPart(part,{x:part.x-originX,y:part.y-originY,rotate},target.stock));
  }catch{return null;}
  if(pieces.some((part,index)=>pieces.slice(index+1).some(other=>!separated(part,other,kerf))))return null;
  const maxX=length-trim-Math.max(...pieces.map(part=>end(part,'x'))),maxY=width-trim-Math.max(...pieces.map(part=>end(part,'y')));
  if(maxX<trim-EPS||maxY<trim-EPS)return null;
  const clamp=(value,max)=>Math.max(trim,Math.min(max,value));
  const selected=new Set(selection);
  const staticParts=target.placements.filter(part=>source!==target||!selected.has(part));
  const budget={remaining:MAX_SEARCH_STEPS*2};
  try{
    if(source&&source!==target)buildEditedSheet(source,source.placements.filter(part=>!selected.has(part)),group,budget);
  }catch{return null;}
  function validateAnchor(anchor,limits,inspect){
    const moved=pieces.map(part=>({...part,x:anchor.x+part.x,y:anchor.y+part.y}));
    if(moved.some(part=>staticParts.some(other=>!separated(part,other,kerf))))return false;
    limits.validations++;
    try{
      const replacements=new Map(selection.map((part,index)=>[part,moved[index]]));
      const layout=source===target?target.placements.map(part=>replacements.get(part)??part):[...staticParts,...moved];
      const rebuilt=buildEditedSheet(target,layout,group,limits);
      return inspect?inspect(rebuilt):true;
    }catch{return false;}
  }
  if(cutSnapDistance>0){
    const limits={remaining:MAX_SEARCH_STEPS,validations:0};
    const movingParts=source===target?selection:[];
    let nearest=null;
    for(const {anchor,guides} of nearbyCutAnchors(target.cuts,pieces,staticParts,movingParts,{x,y},cutSnapDistance,{min:trim,x:maxX,y:maxY})){
      if(limits.validations>=MAX_SNAP_VALIDATIONS||limits.remaining<=0)break;
      // Once one edge sticks, allow a second axis while keeping that edge
      // aligned to its closest cut.
      if(nearest&&(!near(anchor[nearest.axis],nearest.anchor[nearest.axis])||near(anchor[crossAxis(nearest.axis)],nearest.anchor[crossAxis(nearest.axis)])))continue;
      const cutGuides=validateAnchor(anchor,limits,guides);
      if(!cutGuides)continue;
      const result=includeGuides?{...anchor,cutGuides}:anchor;
      if(cutGuides.length===2)return result;
      nearest??={anchor,axis:cutGuides[0].axis,result};
    }
    if(nearest)return nearest.result;
  }
  if(onlyExistingCuts)return null;
  const xc=new Set([clamp(x,maxX),trim,Math.max(trim,maxX)]),yc=new Set([clamp(y,maxY),trim,Math.max(trim,maxY)]);
  const add=(values,value,max)=>{if(value>=trim-EPS&&value<=max+EPS)values.add(clamp(value,max));};
  const minimum=group.machine.minStripWidth;
  for(const piece of pieces){
    if(minimum){
      add(xc,trim+minimum-piece.x,maxX);add(xc,length-trim-minimum-end(piece,'x'),maxX);
      add(yc,trim+minimum-piece.y,maxY);add(yc,width-trim-minimum-end(piece,'y'),maxY);
    }
    for(const other of staticParts){
      add(xc,other.x-kerf-end(piece,'x'),maxX);add(xc,end(other,'x')+kerf-piece.x,maxX);
      add(yc,other.y-kerf-end(piece,'y'),maxY);add(yc,end(other,'y')+kerf-piece.y,maxY);
    }
  }
  if(source===target&&!rotate){add(xc,originX,maxX);add(yc,originY,maxY);}
  const sorted=(coords,value)=>[...coords].sort((a,b)=>Math.abs(a-value)-Math.abs(b-value)||a-b);
  const unchanged=source===target&&!rotate?{x:originX,y:originY}:null;
  let checked=0;
  budget.validations=0;
  for(const anchor of anchorCandidates(sorted(xc,x),sorted(yc,y),x,y)){
    if(++checked>MAX_SNAP_CANDIDATES||budget.validations>=MAX_SNAP_VALIDATIONS||budget.remaining<=0)break;
    if(source===target&&!rotate&&near(anchor.x,originX)&&near(anchor.y,originY))return {x:originX,y:originY};
    if(validateAnchor(anchor,budget))return {x:anchor.x,y:anchor.y};
  }
  return unchanged;
}

export function findUnplacedCuttingEdit(plan,materialKey,targetSheetNumber,placement){
  const group=plan?.groups.find(item=>item.key===materialKey);
  const sheet=group?.sheets.find(item=>item.number===targetSheetNumber);
  if(!sheet||plan.settingErrors.length||placement.grainGroup)return null;
  const {stock,placements,leftovers}=sheet;
  const {sourceIndex,copyNumber,partKey}=placementIdentity(placement);
  const edit={kind:'place-unplaced',materialKey,targetSheetNumber,sourceIndex,copyNumber,partKey};
  if(unplacedRow(group,edit)?.manualPlacement!==placement)return null;
  const rotations=[false,true].filter(rotate=>cuttingPlacementOrientation(placement,stock,rotate));
  // Start in an already separated rectangle. Small offcuts first preserve
  // the largest free rectangles for other parts.
  const pockets=[...leftovers].sort((a,b)=>a.width*a.height-b.width*b.height||a.y-b.y||a.x-b.x);
  const budget={remaining:MAX_SEARCH_STEPS*2};
  for(const pocket of pockets){
    for(const rotate of rotations){
      const width=rotate?placement.height:placement.width;
      const height=rotate?placement.width:placement.height;
      if(width>pocket.width+EPS||height>pocket.height+EPS)continue;
      const attempt={...edit,x:pocket.x,y:pocket.y,rotate};
      const part=positionPart(placement,attempt,stock);
      if(placements.some(other=>!separated(other,part,stock.kerf)))continue;
      try{
        buildEditedSheet(sheet,[...placements,part],group,budget);
        return attempt;
      }catch{/* Look in another pocket or try a different cut tree. */}
      if(budget.remaining<=0)break;
    }
    if(budget.remaining<=0)break;
  }
  // Rebuilding the cut tree can join pockets separated by a disposable cut.
  for(const rotate of rotations){
    const request={...edit,x:stock.trim,y:stock.trim,rotate};
    const anchor=nearestValidCuttingPlacement(plan,request);
    if(anchor)return {...request,...anchor};
  }
  return null;
}
