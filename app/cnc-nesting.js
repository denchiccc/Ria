import {
  applyCncTransform, boxGap2, contoursTooClose, locatedShape, orientOutline, validatedOutline
} from './cnc-nesting-geometry.js';
import {analyticPathsTooClose,offsetPath,pathBounds,placedLoop,translatePath,validatedPath} from './cnc-dxf-geometry.js';
import {cncPartTooling} from './cnc-part-tooling.js';

export {applyCncTransform};
const EPS=1e-8;
const positive=n=>Number.isFinite(n) && n>0;
const nonnegative=n=>Number.isFinite(n) && n>=0;
const quarterTurns=[0,90,180,270],grainAxes=['x','y'];
const validMargins=m=>m&&[m.left,m.right,m.bottom,m.top].every(nonnegative);

export function cncAllowedRotations(part,sheet){
  if(grainAxes.includes(part.grainAxis)&&grainAxes.includes(sheet?.grainAxis))
    return part.grainAxis===sheet.grainAxis?[0,180]:[90,270];
  return part.rotations??[0,180];
}
// Convert the bottom of a Cartesian bounding box to the distance from the
// starting edge of a sheet, and back. Contours always stay in Cartesian XY.
const sheetDepth=(sheet,y,height,topLeft)=>topLeft?sheet.height-y-height:y;

function prepare(part,cache,options) {
  if(!part || !String(part.material??'').trim() || !positive(part.thickness))
    return {reason:'Не указан материал или толщина детали'};
  const tolerance=part.curveTolerance??0;
  if(!nonnegative(tolerance)) return {reason:'Некорректный допуск контура'};
  const turns=part.rotations??[0,180];
  if(!Array.isArray(turns) || !turns.length || !turns.every(n=>quarterTurns.includes(n)) ||
      part.grainAxis!==undefined&&!grainAxes.includes(part.grainAxis))
    return {reason:'Неизвестная ориентация детали'};
  let tool;
  try {
    tool=cncPartTooling(part,options);
  }catch(error){return {reason:error.message};}
  const analytic=part.profile?.some(vertex=>vertex[2]), key=part.profile??part.outline;
  let geometry=cache.get(key);
  if(!geometry) {
    const outline=validatedOutline(part.outline);
    if(!outline) return {reason:'Не удалось проверить замкнутый внешний контур'};
    geometry={outline,orientations:new Map(),diameters:new Map()};
    cache.set(key,geometry);
  }
  if(!geometry.diameters.has(tool.diameter)){
    let reason=null;
    try {
      offsetPath(validatedPath(placedLoop(key,[1,0,0,1,0,0])),tool.diameter/2);
    }catch(error){reason=error.message;}
    geometry.diameters.set(tool.diameter,reason);
  }
  const reason=geometry.diameters.get(tool.diameter);
  if(reason)return {reason};
  const variants=[];
  for(const turn of new Set(part.grainAxis?[...turns,...quarterTurns]:turns)) {
    if(!geometry.orientations.has(turn)) {
      const shape=orientOutline(geometry.outline,turn);
      if(analytic) {
        try {
          shape.path=validatedPath(placedLoop(part.profile,shape.matrix));
        }catch(error){return {reason:error.message};}
        const box=pathBounds(shape.path);
        if(Math.max(Math.abs(box[0]),Math.abs(box[1]),Math.abs(box[2]-shape.width),Math.abs(box[3]-shape.height))>EPS)
          return {reason:'Габариты точного контура и контура размещения не совпадают'};
        shape.curved=true; shape.rectangle=false;
      }
      geometry.orientations.set(turn,shape);
    }
    const shape=geometry.orientations.get(turn);
    variants.push(shape);
  }
  return {part,variants,tolerance:analytic?0:tolerance,area:geometry.outline.area,tool};
}

function makeSheet(template) {
  // Uniform spatial index for broad-phase tests, shared by all shape rotations.
  return {...template,items:[],maxTolerance:0,maxGap:0,usedDepth:0,cell:Math.max(template.width,template.height)/24,cells:new Map()};
}

function forCells(sheet,box,pad,visit) {
  const col=x=>Math.max(0,Math.min(24,Math.floor(x/sheet.cell)));
  const x1=col(box.x-pad), x2=col(box.right+pad), y2=col(box.top+pad);
  for(let y=col(box.y-pad);y<=y2;y++) for(let x=x1;x<=x2;x++) visit(y*25+x);
}

function locatedPath(item) {
  if(!item.path) {
    item.shape.path??=validatedPath(item.shape.points.map(([x,y])=>[x,y,0]));
    item.path=translatePath(item.shape.path,item.x,item.y);
  }
  return item.path;
}

function partSpacing(a,b){
  return Math.max(a.tool.gap,b.tool.gap)+a.tolerance+b.tolerance;
}

function fits(sheet,shape,x,y,record) {
  const box={x,y,right:x+shape.width,top:y+shape.height};
  const seen=new Set();
  let current,collision=false;
  forCells(sheet,box,Math.max(record.tool.gap,sheet.maxGap)+record.tolerance+sheet.maxTolerance,key=>{
    if(collision) return;
    for(const old of sheet.cells.get(key)||[]) {
      if(seen.has(old)) continue;
      seen.add(old);
      const spacing=partSpacing(record,old.record);
      if(boxGap2(old,box)>=(spacing-Math.min(EPS,spacing*1e-6))**2) continue;
      if(shape.rectangle && old.shape.rectangle) { collision=true; break; }
      current??=locatedShape(shape,x,y);
      if(shape.curved||old.shape.curved) {
        if(analyticPathsTooClose(locatedPath(current),locatedPath(old),spacing)) { collision=true; break; }
      }else if(contoursTooClose(current,old,spacing)) { collision=true; break; }
    }
  });
  return !collision;
}

function commit(sheet,record,{shape,x,y,depth}) {
  const item=locatedShape(shape,x,y);
  item.record=record;
  item.depth=depth;
  sheet.items.push(item);
  sheet.usedDepth=Math.max(sheet.usedDepth,depth+shape.height);
  sheet.maxTolerance=Math.max(sheet.maxTolerance,record.tolerance);
  sheet.maxGap=Math.max(sheet.maxGap,record.tool.gap);
  forCells(sheet,item,0,key=>{
    if(!sheet.cells.has(key)) sheet.cells.set(key,[]);
    sheet.cells.get(key).push(item);
  });
}

function findPosition(sheet,record,{topLeft}) {
  const {left,right,bottom,top}=sheet.margins,{edgeGap}=record.tool;
  const start=topLeft?top:bottom, end=topLeft?bottom:top;
  const minX=Math.max(left,edgeGap)+record.tolerance, minDepth=Math.max(start,edgeGap)+record.tolerance;
  const turns=cncAllowedRotations(record.part,sheet),testedRectangles=new Set();
  let best;
  for(const shape of record.variants) {
    if(!turns.includes(shape.rotation))continue;
    if(shape.rectangle){
      const dimensions=shape.width+','+shape.height;
      if(testedRectangles.has(dimensions))continue;
      testedRectangles.add(dimensions);
    }
    const maxX=sheet.width-Math.max(right,edgeGap)-record.tolerance-shape.width;
    const maxDepth=sheet.height-Math.max(end,edgeGap)-record.tolerance-shape.height;
    if(maxX+EPS<minX || maxDepth+EPS<minDepth) continue;
    const candidates=[], seen=new Set();
    function add(x,depth) {
      if(x<minX-EPS || depth<minDepth-EPS || x>maxX+EPS || depth>maxDepth+EPS) return;
      x=Math.max(minX,Math.min(maxX,x)); depth=Math.max(minDepth,Math.min(maxDepth,depth));
      const extent=depth+shape.height;
      if(best && (extent>best.extent+EPS || Math.abs(extent-best.extent)<=EPS && x>=best.x-EPS)) return;
      const key=Math.round(x*1e6)+','+Math.round(depth*1e6);
      if(!seen.has(key)) { seen.add(key); candidates.push([x,depth]); }
    }
    function tryCandidates() {
      candidates.sort((a,b)=>a[1]-b[1] || a[0]-b[0]);
      for(const [x,depth] of candidates) {
        const y=sheetDepth(sheet,depth,shape.height,topLeft);
        if(fits(sheet,shape,x,y,record)) {
          best={shape,x,y,depth,extent:depth+shape.height}; break;
        }
      }
      candidates.length=0;
    }
    add(minX,minDepth);
    for(const old of sheet.items) {
      const spacing=partSpacing(record,old.record), extent=old.depth+old.shape.height;
      add(old.right+spacing,minDepth); add(minX,extent+spacing);
      add(old.right+spacing,old.depth); add(old.x,extent+spacing);
      add(old.right-shape.width,extent+spacing); add(old.right+spacing,extent-shape.height);
      add(old.x-shape.width-spacing,old.depth); add(old.x,old.depth-shape.height-spacing);
    }
    tryCandidates();
    // Probe real edges, including recesses and sloped edges. Limit only candidate
    // generation: accepting a position always checks the full actual contours.
    const neighbours=sheet.items.filter(old=>(!old.shape.rectangle || !shape.rectangle)
        && (!best || old.depth <= best.extent+partSpacing(record,old.record)))
      .sort((a,b)=>a.depth-b.depth || a.x-b.x);
    const limit=18;
    const contacts=neighbours.length<=2*limit?neighbours:new Set([...neighbours.slice(0,limit),...neighbours.slice(-limit)]);
    for(const old of contacts) {
      const spacing=partSpacing(record,old.record);
      for(const u of old.shape.support) for(const v of shape.support) {
        const x=old.x+u.p[0]-v.p[0], y=old.y+u.p[1]-v.p[1];
        for(const [dx,dy] of u.offsets) add(x+spacing*dx,sheetDepth(sheet,y+spacing*dy,shape.height,topLeft));
        for(const [dx,dy] of v.offsets) add(x-spacing*dx,sheetDepth(sheet,y-spacing*dy,shape.height,topLeft));
      }
    }
    tryCandidates();
  }
  return best;
}

function findStockPosition(tier,record,options){
  for(const sheet of tier.sheets){
    const position=findPosition(sheet,record,options);
    if(position)return {sheet,position};
  }
  for(const row of tier.rows){
    if(row.remaining===0)continue;
    const sheet=makeSheet(row.template),position=findPosition(sheet,record,options);
    if(!position)continue;
    row.remaining--;
    tier.sheets.push(sheet);
    return {sheet,position,opened:true};
  }
  return null;
}

function pack(records,templates,options) {
  const inventory=templates.map(tier=>({sheets:[],rows:tier.map(template=>({template,remaining:template.stock.quantity??Infinity}))}));
  const sheets=[], unplaced=[];
  for(const record of records) {
    let slot;
    for(const tier of inventory){
      slot=findStockPosition(tier,record,options);
      if(slot)break;
    }
    if(!slot){
      const hasStock=inventory.some(tier=>tier.rows.some(row=>row.template.stock.quantity!==undefined&&findPosition(makeSheet(row.template),record,options)));
      const reason=hasStock?'Не хватило места на доступных листах и остатках':'Деталь с указанными полями не помещается на лист';
      unplaced.push({part:record.part,reason});
      continue;
    }
    if(slot.opened)sheets.push(slot.sheet);
    commit(slot.sheet,record,slot.position);
  }
  return {sheets,unplaced};
}

function outputSheet(sheet,group,number) {
  return {number,material:group.material,thickness:group.thickness,width:sheet.width,height:sheet.height,
    stock:sheet.stock,margins:sheet.margins,grainAxis:sheet.grainAxis,
    placements:sheet.items.map(({record,shape,x,y,points})=>{
      const transform=shape.matrix.slice();
      transform[4]+=x; transform[5]+=y;
      return {part:record.part,x,y,rotation:shape.rotation,transform,outline:points};
    })};
}

function sheetTemplates(config,width,height,margins,material){
  const tiers=[[],[],[]],ids=new Set(['standard']);
  const make=(width,height,margins,grainAxis,stock)=>{
    if(!positive(width)||!positive(height))throw new RangeError('Укажите формат листа для материала '+material);
    if(!validMargins(margins))throw new RangeError('Укажите неотрицательные отступы со всех четырёх сторон листа');
    if(width<=margins.left+margins.right || height<=margins.top+margins.bottom)
      throw new RangeError('Отступы не оставляют рабочую область на листе: '+material);
    if(grainAxis!==undefined&&!grainAxes.includes(grainAxis))throw new RangeError('Укажите направление текстуры листа: '+material);
    return {width,height,margins:{...margins},grainAxis,stock};
  };
  for(const [index,row] of (config?.stock??[]).entries()){
    const id=String(row?.id??'').trim()||'stock-'+(index+1),kind=row?.kind??'remnant',quantity=row?.quantity;
    if(ids.has(id)||!['sheet','remnant'].includes(kind)||!Number.isSafeInteger(quantity)||quantity<1||quantity>100000)
      throw new RangeError('Некорректный запас листов и остатков: '+material);
    ids.add(id);
    tiers[kind==='remnant'?0:1].push(make(row.sheetWidth,row.sheetHeight,row.margins??margins,
      row.grainAxis??config.grainAxis??'x',{id,kind,quantity}));
  }
  if(config?.allowNewSheets!==false)tiers[2].push(make(config?.sheetWidth??width,config?.sheetHeight??height,
    margins,config?.grainAxis,{id:'standard',kind:'sheet'}));
  if(!tiers.some(tier=>tier.length))throw new RangeError('Добавьте листы или остатки для раскроя: '+material);
  return tiers.filter(tier=>tier.length);
}

function comparePlans(a,b){
  const purchased=result=>result.sheets.filter(sheet=>sheet.stock.quantity===undefined).length;
  const extent=result=>result.sheets.reduce((sum,sheet)=>sum+sheet.usedDepth,0);
  return a.unplaced.length-b.unplaced.length || purchased(a)-purchased(b) || a.sheets.length-b.sheets.length || extent(a)-extent(b);
}

const usableArea=({width,height,margins})=>(width-margins.left-margins.right)*(height-margins.bottom-margins.top);

/** One entry per physical panel. Coordinates in mm; rotations are CCW, without mirroring.
 * The origin option selects the starting edge for automatic placement.
 * A stock override is selected by exact material and thickness. Stock can also vary by group.
 * curveTolerance bounds the distance between the source curve and its polygon approximation.
 */
export function nestCncParts(parts,{sheetWidth,sheetHeight,margin=10,margins,toolDiameter,clearance=0,stocks=[],origin='bottom-left'}={}) {
  if(!Array.isArray(parts) || !Array.isArray(stocks)) throw new TypeError('Некорректный список деталей или листов');
  if((sheetWidth!==undefined||sheetHeight!==undefined)&&(!positive(sheetWidth)||!positive(sheetHeight)) ||
      !positive(toolDiameter) || !nonnegative(clearance))
    throw new RangeError('Проверьте размеры листа, поля, диаметр фрезы и зазор');
  if(margins===undefined)margins={left:margin,right:margin,bottom:margin,top:margin};
  if(!validMargins(margins))
    throw new RangeError('Укажите неотрицательные отступы со всех четырёх сторон листа');
  if(origin!=='top-left'&&origin!=='bottom-left')throw new RangeError('Неизвестная база раскладки');
  const key=(material,thickness)=>JSON.stringify([material,thickness]);
  const stockMap=new Map();
  for(const stock of stocks) {
    if(!stock || !positive(stock.thickness) || stock.stock!==undefined&&!Array.isArray(stock.stock) ||
        stock.allowNewSheets!==false&&(!positive(stock.sheetWidth??sheetWidth)||!positive(stock.sheetHeight??sheetHeight)))
      throw new RangeError('Некорректный формат листа материала');
    stockMap.set(key(stock.material,stock.thickness),stock);
  }
  const options={toolDiameter,clearance,topLeft:origin==='top-left'}, groups=new Map(), sheets=[], unplaced=[], cache=new Map();
  for(const part of parts) {
    const record=prepare(part,cache,options);
    if(record.reason) { unplaced.push({part,reason:record.reason}); continue; }
    const id=key(part.material,part.thickness);
    if(!groups.has(id)) groups.set(id,{material:part.material,thickness:part.thickness,records:[]});
    groups.get(id).records.push(record);
  }
  const longSide=r=>Math.max(r.variants[0].width,r.variants[0].height);
  for(const [id,group] of groups) {
    const templates=sheetTemplates(stockMap.get(id),sheetWidth,sheetHeight,margins,group.material);
    const byArea=group.records.slice().sort((a,b)=>b.area-a.area || longSide(b)-longSide(a));
    let order=byArea,result=pack(order,templates,options);
    if(byArea.length<=120 && (result.sheets.length>1 || result.unplaced.length)) {
      const bySide=byArea.slice().sort((a,b)=>longSide(b)-longSide(a) || b.area-a.area);
      if(bySide.some((item,i)=>item!==byArea[i])) {
        const other=pack(bySide,templates,options);
        if(comparePlans(other,result)<0){order=bySide;result=other;}
      }
    }
    // A smaller offcut may fit a flexible blank and free a larger offcut for
    // a less flexible blank. Try a single alternative only for small stock jobs
    // that already use inventory and still have unmet demand or purchases.
    if(byArea.length<=120 && result.sheets.some(sheet=>sheet.stock.quantity!==undefined) &&
        (result.unplaced.length || result.sheets.some(sheet=>sheet.stock.quantity===undefined))){
      const smallerFirst=templates.map(tier=>tier.slice().sort((a,b)=>usableArea(a)-usableArea(b)));
      if(smallerFirst.some((tier,i)=>tier.some((sheet,j)=>sheet!==templates[i][j]))){
        const other=pack(order,smallerFirst,options);
        if(comparePlans(other,result)<0)result=other;
      }
    }
    for(const sheet of result.sheets) sheets.push(outputSheet(sheet,group,sheets.length+1));
    unplaced.push(...result.unplaced);
  }
  return {sheets,unplaced};
}
