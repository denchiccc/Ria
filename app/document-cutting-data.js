// Approximate rectangular, guillotine-cut layout. Coordinates are millimetres,
// measured from the stock's upper-left corner by default. X goes into the
// stock from the datum edge, and Y goes down. The side-A contours stay in
// their original right-handed local axes for both layout origins.
// Never derive a blank size or grain axis from animated/world-space bounds.
import {isProfilePart,specialPanelKind} from './document-panel-kinds.js';
import {convexBlankAdjustment} from './document-convex-blank.js';
import {curvedBlankAdjustment} from './document-curved-blank.js';
import {bandBlankAmounts,hasNativeBandSettings} from './document-edge-allowance.js';
import {documentLabel} from './document-locale.js';
import {rotateCuttingPoint,rotateCuttingSide} from './document-cutting-orientation.js';
import {compileGrainGrid,validGrainGridCells} from './document-cutting-grain-grid.js';
import {clipPolygonByPlane} from './clip-polygon.js';

const EPS=1e-6;
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const positive=value=>Number.isFinite(value)&&value>0;
export const MAX_CUTTING_GLUE_ALLOWANCE=100;
export const MAX_WORKSHOP_EXTRA_SHEETS=10;
export const validCuttingGlueAllowance=value=>positive(value)&&value<=MAX_CUTTING_GLUE_ALLOWANCE;
const settingNumber=value=>typeof value==='number'?value:typeof value==='string'&&value.trim()!==''?Number(value):NaN;
const sides=['left','bottom','right','top'];
export const cuttingMaterialKey=(material,thickness)=>JSON.stringify([clean(material).toLocaleLowerCase('ru'),thickness]);
const sourceParts=(report,module)=>module?module.parts:report.parts;
const storedSetting=(settings,key)=>settings instanceof Map?settings.get(key):settings?.[key];

export const cuttingPartNumber=part=>clean(part?.displayNumber||part?.designation||part?.number);

// One setting per physical instance, even when imported library ids repeat.
export function cuttingPartKey(part){return JSON.stringify([part.sourceId??null,part.node?.userData?.analysisKey??part.inventoryKey??part.number??null]);}
export function cuttingPartSignature(part){
  const d=part.drawing||{};
  const value=JSON.stringify([part.material,d.dimensions||part.dimensions,d.contour?.map(e=>[e.type,e.a,e.b,e.c,e.radius,e.direction]),d.butts?.map(b=>[b.element,b.thickness,b.material])]);
  let hash=2166136261;for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);
  return (hash>>>0).toString(16);
}
export function cuttingPartSettings(part,defaults,parts={},materials={}){
  const saved=storedSetting(parts,cuttingPartKey(part)),override=saved&&saved.signature===cuttingPartSignature(part)?saved:{};
  const materialKey=cuttingMaterialKey(part.material,(part.drawing?.dimensions??part.dimensions)?.[2]);
  const material=storedSetting(materials,materialKey);
  const subtractEdges=typeof override.subtractEdges==='boolean'?override.subtractEdges
    :typeof material?.subtractEdges==='boolean'?material.subtractEdges:defaults.subtractEdges===true;
  const respectGrain=typeof override.respectGrain==='boolean'?override.respectGrain
    :typeof material?.respectGrain==='boolean'?material.respectGrain:defaults.respectGrain!==false;
  const jointing=typeof override.jointing==='boolean'?override.jointing:defaults.jointing===true;
  const jointingAllowance=jointing?settingNumber(Object.hasOwn(override,'jointingAllowance')?override.jointingAllowance:defaults.jointingAllowance):null;
  // Manual settings saved before selecting BAZIS remain dormant in model
  // mode. A per-operation override made in that mode is deliberate.
  const modelMode=defaults.edgeSettingsMode==='model'&&part.drawing?.butts?.some(hasNativeBandSettings)
    ?{edgeSettingsMode:'model',modelSubtractEdges:override.modelSubtractEdges!==false||typeof override.subtractEdges!=='boolean',
      modelJointing:override.modelJointing!==false||typeof override.jointing!=='boolean'}
    :{};
  return {subtractEdges,respectGrain,jointing,jointingAllowance,...modelMode,
    ...(Object.hasOwn(override,'glueAllowance')?{glueAllowance:settingNumber(override.glueAllowance)}:{})};
}

export function cuttingSheetGrainLabel(sheet,stock=sheet.stock){
  const fallback=stock?.respectGrain!==false;
  const respectGrain=sheet.placements[0]?.respectGrain??fallback;
  if(sheet.placements.some(placement=>(placement.respectGrain??fallback)!==respectGrain))return 'Поворот зависит от настройки детали';
  if(!respectGrain)return 'Направление текстуры не ограничивает поворот';
  return stock?.grainAxis==='x'?'Текстура вдоль длины':stock?.grainAxis==='y'?'Текстура вдоль ширины':'';
}

// Some BAZIS libraries model an aluminium frame as a 4002 panel. A rectangular
// envelope of that frame is not a sheet blank. Require both a metal designation
// and a frame/profile designation; MDF frames and metallic board decors remain.
function metalFrame(material){
  const name=clean(material);
  if(/(?:^|[^\p{L}])(?:л?дсп|л?мдф|хдф|двп|лдф)(?:[^\p{L}]|$)|фанер|plywood/iu.test(name))return false;
  return /рамк|профил|\bframe\b|\bprofile\b/iu.test(name)&&/(?:^|[^\p{L}])ал\.(?:\s|$)|алюмин|металлич|стальн|сталь(?:\s|$)|\balumin(?:i)?um\b|\bmetal\b|\bsteel\b/iu.test(name);
}

function exclusion(part){
  const data=part.node?.userData||{},drawing=part.drawing;
  if(data.bentPanel||drawing?.bent)return {code:'bent-panel',reason:'Гнутая деталь: требуется отдельная развёртка.'};
  if(data.type!==4002)return {code:'non-panel',reason:'Профиль или объёмная деталь: не относится к раскрою плит.'};
  if(metalFrame(part.material))return {code:'metal-frame',reason:'Металлическая рамка: нужен отдельный раскрой профиля, не плит.'};
  if(isProfilePart(part))return {code:'profile',reason:'Профиль: отдельное изделие, не относится к раскрою плит.'};
  const special=specialPanelKind(part);
  if(special)return {code:special,reason:special==='countertop'?'Столешница: отдельный чертёж без параметров плитного раскроя.':'Пристенок: отдельный чертёж без параметров плитного раскроя.'};
  if(/стекл|зеркал|\bglass\b|\bmirror\b/i.test(part.material||''))return {code:'glass',reason:'Стекло или зеркало: отдельный раскрой.'};
  const dimensions=drawing?.dimensions||part.dimensions;
  if(!Array.isArray(dimensions)||dimensions.length!==3||!dimensions.every(positive))return {code:'invalid-size',reason:'Не удалось прочитать исходные размеры детали.'};
  if(!clean(part.material)||clean(part.material)==='Материал не указан')return {code:'unknown-material',reason:'Материал не указан: нельзя выбрать плиту.'};
  return null;
}

/** Materials requiring explicitly entered stock sizes. No size is assumed. */
export function cuttingMaterials(report,module=null){
  const materials=new Map(),excluded=[];
  for(const part of sourceParts(report,module)||[]){
    const invalid=exclusion(part);
    if(invalid){excluded.push({part,...invalid});continue;}
    const thickness=(part.drawing?.dimensions||part.dimensions)[2],material=clean(part.material),key=cuttingMaterialKey(material,thickness);
    if(!materials.has(key))materials.set(key,{key,material,thickness,partCount:0,parts:[]});
    const group=materials.get(key);group.parts.push(part);group.partCount++;
  }
  return {materials:[...materials.values()].sort((a,b)=>a.material.localeCompare(b.material,'ru',{numeric:true})||a.thickness-b.thickness),excluded,warnings:[]};
}

/** TexAngle is the final BAZIS UV angle, not an additional rotation on TexDir. */
export function cuttingGrain(part){
  const drawing=part.drawing||{},data=part.node?.userData||{};
  const direction=drawing.textureDirection??data.textureDirection;
  const angle=drawing.textureAngle??data.textureAngle;
  if(direction===0)return {axis:null,known:false,source:'unknown',reason:'Направление текстуры не задано; поворот запрещён.'};
  if(!Number.isFinite(angle)&&direction!==1&&direction!==2)return {axis:null,known:false,source:'unknown',reason:'Нет исходного направления текстуры; поворот запрещён.'};
  const radians=Number.isFinite(angle)?angle:direction===1?Math.PI/2:0;
  const normalized=((radians%Math.PI)+Math.PI)%Math.PI;
  if(Math.abs(Math.sin(normalized))<1e-5)return {axis:'y',angle:radians,known:true,source:'bazis'};
  if(Math.abs(Math.cos(normalized))<1e-5)return {axis:'x',angle:radians,known:true,source:'bazis'};
  return {axis:null,angle:radians,known:true,source:'bazis',reason:'Наклонное направление текстуры: прямоугольный раскрой с сохранением направления не построен.'};
}

function contourPoints(segment){
  const points=segment?.points?.length?segment.points:segment?.type==='line'?[segment.a,segment.b]:[];
  return points.length>=2&&points.every(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite))?points.map(p=>p.slice(0,2)):[];
}
function edgeSide(points,width,height){
  const close=(axis,value)=>points.every(p=>Math.abs(p[axis]-value)<.025);
  return close(0,0)?'left':close(0,width)?'right':close(1,0)?'bottom':close(1,height)?'top':'contour';
}
function irregular(part,width,height){
  const drawing=part.drawing;
  if(!drawing?.contour?.length)return true;
  return Boolean(drawing.clipPlanes?.length||drawing.loops?.length>1||drawing.contour.some(s=>{
    const points=contourPoints(s);return s.type!=='line'||!points.length||edgeSide(points,width,height)==='contour';
  }));
}

// A band occupies a surface across the full panel thickness. At a bevel the
// surviving extent can differ on A and B, or only exist between the faces.
function projectedBandPaths(points,planes,thickness){
  const paths=[];
  let bevel=false;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    if(length<EPS)continue;
    let face=[[0,0],[1,0],[1,thickness],[0,thickness]],beveled=false;
    for(const plane of planes){
      const start=plane.x*a[0]+plane.y*a[1]+plane.d,slope=plane.x*dx+plane.y*dy;
      const distance=([t,z])=>start+t*slope+plane.z*z;
      if(!face.some(point=>distance(point)<-EPS))continue;
      if(plane.z!==0)beveled=true;
      face=clipPolygonByPlane(face,distance);
      if(!face.length)break;
    }
    // A line of contact at the end or along the face cannot carry a band.
    const twiceArea=face.reduce((sum,[t,z],j)=>{const next=face[(j+1)%face.length];return sum+t*next[1]-z*next[0];},0);
    if(Math.abs(twiceArea)<=1e-12*thickness)continue;
    const from=Math.min(...face.map(p=>p[0])),to=Math.max(...face.map(p=>p[0]));
    const at=t=>[a[0]+dx*t,a[1]+dy*t],begin=at(from),end=at(to);
    const last=paths.at(-1)?.at(-1);
    if(last&&Math.hypot(last[0]-begin[0],last[1]-begin[1])<EPS)paths.at(-1).push(end);
    else paths.push([begin,end]);
    bevel ||= beveled;
  }
  // A closed contour can start inside the surviving arc. The seam at the
  // arbitrary start of that contour must not split a continuous edge mark.
  if(paths.length>1){
    const first=paths[0][0],last=paths.at(-1).at(-1);
    if(Math.hypot(first[0]-last[0],first[1]-last[1])<EPS)paths[0]=[...paths.pop(),...paths[0].slice(1)];
  }
  return {paths,bevel};
}

/** Edge markers retain the original contour assignment, including inner arcs. */
export function cuttingEdges(part,rotation=0){
  const drawing=part.drawing||{},[width,height,thickness]=drawing.dimensions||part.dimensions||[],edges=[],warnings=[];
  const planes=drawing.clipPlanes||[],validPlanes=Array.isArray(planes)&&planes.every(p=>p&&[p.x,p.y,p.z,p.d].every(Number.isFinite)&&Math.hypot(p.x,p.y,p.z)>0);
  for(const [index,butt] of (drawing.butts||[]).entries()){
    const segment=Number.isInteger(butt.element)?drawing.contour?.[butt.element]:null,points=contourPoints(segment);
    if(!points.length){warnings.push(`Не прочитано назначение кромки ${index+1}.`);continue;}
    const sourceSide=edgeSide(points,width,height),side=rotateCuttingSide(sourceSide,rotation);
    const label=`Кр${index+1}`;
    let paths=[points];
    if(!validPlanes||planes.length&&!positive(thickness)){
      warnings.push(`${label}: не удалось проверить кромку после подрезки. Показано исходное назначение.`);
    }else if(planes.length){
      const projected=projectedBandPaths(points,planes,thickness);paths=projected.paths;
      if(projected.bevel)warnings.push(`${label}: на скосе показана проекция оставшейся кромки по всей толщине. Скос — на чертеже детали.`);
    }
    const vertical=sourceSide==='left'||sourceSide==='right',axis=vertical?1:0;
    for(const path of paths){
      const coordinates=path.map(p=>p[axis]);
      edges.push({label,contourId:segment.id||`C${butt.element+1}`,material:clean(butt.material)||'Кромка',thickness:butt.thickness,sourceSide,side,
        points:path.map(point=>rotateCuttingPoint(point,width,height,rotation)),
        partial:sourceSide==='contour'||Math.max(...coordinates)-Math.min(...coordinates)<(vertical?height:width)-.025});
    }
  }
  const bySide=Object.fromEntries(sides.map(side=>[side,edges.filter(edge=>edge.side===side)]));
  return {edges,bySide,warnings};
}

// Prove the actual straight boundary of the rectangular blank before applying
// edge allowances. A recess can split a side into several disjoint spans; the
// missing material between them is not an unbanded length of that side.
function blankBoundary(drawing,width,height){
  const contour=drawing.contour,tolerance=.025,bySide=Object.fromEntries(sides.map(side=>[side,[]])),restricted=new Set();
  if(!Array.isArray(contour)||!contour.length)return null;
  const vertices=[],buckets=new Map(),degree=[];
  const vertex=point=>{
    const x=Math.round(point[0]/tolerance),y=Math.round(point[1]/tolerance),matches=[];
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const index of buckets.get(`${x+dx}:${y+dy}`)||[])if(Math.hypot(point[0]-vertices[index][0],point[1]-vertices[index][1])<tolerance)matches.push(index);
    if(matches.length>1)return -1;if(matches.length)return matches[0];
    const index=vertices.length,key=`${x}:${y}`;vertices.push(point);degree.push(0);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(index);return index;
  };
  const touched=points=>sides.filter(side=>points.some(p=>Math.abs(p[side==='left'||side==='right'?0:1]-(side==='right'?width:side==='top'?height:0))<tolerance));
  const records=[];
  for(const segment of contour){
    const points=contourPoints(segment);if(!points.length||points.some(p=>p[0]<-tolerance||p[1]<-tolerance||p[0]>width+tolerance||p[1]>height+tolerance))return null;
    const side=edgeSide(points,width,height),first=points[0],last=points.at(-1);
    if(segment.type==='line'&&Math.hypot(first[0]-last[0],first[1]-last[1])<EPS){records.push({points,side,restricted:[]});continue;}
    if(segment.type!=='circle'){
      const a=vertex(first),b=vertex(last);if(a<0||b<0||a===b)return null;degree[a]++;degree[b]++;
    }
    if(segment.type==='line'&&side!=='contour'){
      const axis=side==='left'||side==='right'?1:0,values=points.map(p=>p[axis]);
      bySide[side].push({from:Math.min(...values),to:Math.max(...values)});records.push({points,side,restricted:[]});continue;
    }
    // A strictly internal edge does not define the global blank size. At the
    // mouth of a notch, curves may meet one outer side at their endpoints.
    // Convex corners, curved extrema and unproven curved boundaries stay unsafe.
    let extremes=points,interior=[];
    if(segment.type==='arc'&&Array.isArray(segment.a)&&Array.isArray(segment.b)&&Array.isArray(segment.c)&&[segment.a,segment.b,segment.c].every(p=>p.length>=2&&p.slice(0,2).every(Number.isFinite))&&[0,1].includes(segment.direction)){
      const a=segment.a,b=segment.b,c=segment.c,radius=Math.hypot(a[0]-c[0],a[1]-c[1]),start=Math.atan2(a[1]-c[1],a[0]-c[0]);
      let sweep=Math.atan2(b[1]-c[1],b[0]-c[0])-start;if(segment.direction&&sweep<=0)sweep+=Math.PI*2;if(!segment.direction&&sweep>=0)sweep-=Math.PI*2;
      const sign=Math.sign(sweep),turn=Math.PI*2,cardinals=[];
      for(let i=0;i<4;i++){const angle=i*Math.PI/2,travel=((sign*(angle-start))%turn+turn)%turn;if(travel<=Math.abs(sweep)+1e-8){const p=[c[0]+Math.cos(angle)*radius,c[1]+Math.sin(angle)*radius];cardinals.push(p);if(Math.hypot(p[0]-a[0],p[1]-a[1])>tolerance&&Math.hypot(p[0]-b[0],p[1]-b[1])>tolerance)interior.push(p);}}
      extremes=[...points,...cardinals];
    }else if(segment.type!=='line')interior=points;
    if(extremes.some(p=>!p.every(Number.isFinite)||p[0]<-tolerance||p[1]<-tolerance||p[0]>width+tolerance||p[1]>height+tolerance))return null;
    const touch=touched(extremes),unsafe=touch.length>1||segment.type==='circle'?touch:touched(interior);
    for(const side of unsafe)restricted.add(side);
    records.push({points,side:'contour',restricted:unsafe,touched:touch});
  }
  if(degree.some(count=>count!==2))return null;
  // A curve touching an extreme without any straight span must never silently
  // become an unchanged rectangular blank when its band is requested.
  for(const record of records)if(record.side==='contour')for(const side of record.touched||[])if(!bySide[side].length&&!record.restricted.includes(side)){record.restricted.push(side);restricted.add(side);}
  return {bySide,records,restricted};
}

// Correct only completely banded, proven straight outer spans. Inner notch/hole
// banding stays on the drawing but never changes the enclosing saw blank.
function edgeSizeAdjustment(part,width,height,settings){
  const offsets=Object.fromEntries(sides.map(side=>[side,0]));
  const result={sourceWidth:width,sourceHeight:height,width,height,offsets,...settings};
  const drawing=part.drawing||{},butts=drawing.butts||[];
  if(settings.edgeSettingsMode==='model'&&part.drawing&&!drawing.error&&Array.isArray(butts)){
    const values=butts.map(band=>bandBlankAmounts(band,settings));
    if(values.every(value=>value.delta===0))return {adjustment:result};
  }else if(!settings.subtractEdges&&!settings.jointing)return {adjustment:result};
  const invalid=reason=>({error:{code:'edge-adjustment',reason:`Размер заготовки не рассчитан: ${reason}`}});
  const figured=reason=>{
    const adjustment=convexBlankAdjustment(part,width,height,settings)||curvedBlankAdjustment(part,width,height,settings);
    return adjustment?{adjustment}:invalid(reason);
  };
  if(!part.drawing||drawing.error)return invalid('не прочитаны данные кромления детали.');
  if(!Array.isArray(butts))return invalid('не прочитаны назначения кромки.');
  if(butts.length&&drawing.clipPlanes?.length)return invalid('подрезки меняют кромимые стороны; проверьте размер по чертежу детали.');
  const boundary=butts.length?blankBoundary(drawing,width,height):null;
  if(butts.length&&!boundary)return invalid('контур неполный или незамкнутый; кромка может покрывать сторону частично.');
  const grouped=Object.fromEntries(sides.map(side=>[side,[]]));
  for(const [index,butt] of butts.entries()){
    const amounts=bandBlankAmounts(butt,settings);
    const segment=Number.isInteger(butt?.element)?drawing.contour?.[butt.element]:null,points=contourPoints(segment);
    if(!points.length)return invalid(`не прочитано назначение кромки ${index+1}.`);
    const side=edgeSide(points,width,height);
    if(segment.type!=='line'||side==='contour'){
      if((settings.edgeSettingsMode!=='model'||amounts.delta!==0)&&boundary.records[butt.element].restricted.length)return figured(`кромка ${index+1} на фигурном внешнем участке; прямоугольный размер неоднозначен.`);
      continue;
    }
    if(!Number.isFinite(amounts.deduction))return invalid(`не указана корректная толщина кромки ${index+1}.`);
    if(!Number.isFinite(amounts.allowance))return invalid(`не указан корректный припуск на прифуговку кромки ${index+1}.`);
    const axis=side==='left'||side==='right'?1:0,length=axis===1?height:width,values=points.map(p=>p[axis]);
    const from=Math.min(...values),to=Math.max(...values);
    if(from<-.025||to>length+.025||to-from<EPS)return invalid(`неоднозначный участок кромки ${index+1}.`);
    grouped[side].push({from:Math.max(0,from),to:Math.min(length,to),...amounts});
  }
  const sideNames={left:'слева',bottom:'снизу',right:'справа',top:'сверху'};
  for(const side of sides){
    const ranges=grouped[side];if(!ranges.length)continue;
    if(settings.edgeSettingsMode==='model'&&ranges.every(range=>range.delta===0))continue;
    if(boundary.restricted.has(side))return figured(`фигурный внешний участок ${sideNames[side]} меняет габарит; размер требует проверки.`);
    const delta=ranges[0].delta;
    if(ranges.some(range=>Math.abs(range.delta-delta)>EPS))return invalid(`разная толщина кромок или припуск ${sideNames[side]}; нельзя применить один вычет к стороне.`);
    ranges.sort((a,b)=>a.from-b.from||a.to-b.to);
    for(const span of boundary.bySide[side]){
      let covered=span.from;
      for(const range of ranges){if(range.to<=covered+.025)continue;if(range.from>covered+.025)break;covered=Math.max(covered,range.to);if(covered>=span.to-.025)break;}
      if(covered<span.to-.025)return invalid(`кромка ${sideNames[side]} покрывает сторону частично; размер требует проверки.`);
    }
    offsets[side]=delta;
  }
  result.width=width+offsets.left+offsets.right;result.height=height+offsets.bottom+offsets.top;
  if(!positive(result.width)||!positive(result.height))return invalid('после вычета кромки размер должен оставаться положительным.');
  return {adjustment:result};
}

function sizeAdjustment(part,width,height,{respectGrain,...settings}){
  const result=edgeSizeAdjustment(part,width,height,settings);
  if(result.adjustment&&settings.edgeSettingsMode==='model'){
    const amounts=(part.drawing?.butts??[]).map(band=>bandBlankAmounts(band,settings));
    const allowances=new Set(amounts.map(band=>band.allowance).filter(positive));
    Object.assign(result.adjustment,{subtractEdges:amounts.some(band=>band.deduction>0),
      jointing:allowances.size>0,jointingAllowance:allowances.size===1?allowances.values().next().value:null});
  }
  if(result.error||!Object.hasOwn(settings,'glueAllowance'))return result;
  const {adjustment}=result,allowance=settings.glueAllowance;
  const offsets=Object.fromEntries(sides.map(side=>[side,adjustment.offsets[side]+allowance]));
  const blankBounds=adjustment.blankBounds;
  return {adjustment:{...adjustment,glueAllowance:allowance,offsets,
    width:adjustment.width+2*allowance,height:adjustment.height+2*allowance,
    ...(blankBounds?{blankBounds:{min:blankBounds.min.map(value=>value-allowance),max:blankBounds.max.map(value=>value+allowance)}}:{})}};
}

/** The same physical blank calculation is shared by nesting and the order list. */
export function documentBlankSize(part,settings={}){
  const [width,height]=part.drawing?.dimensions||part.dimensions||[];
  if(!positive(width)||!positive(height))return {error:{code:'invalid-size',reason:'Не прочитаны размеры заготовки.'}};
  if(settings.jointing&&!(settings.edgeSettingsMode==='model'&&settings.modelJointing!==false)&&(!positive(settings.jointingAllowance)||settings.jointingAllowance>100))return {error:{code:'edge-adjustment',reason:'Не указан корректный припуск на прифуговку.'}};
  if(Object.hasOwn(settings,'glueAllowance')&&!validCuttingGlueAllowance(settings.glueAllowance))return {error:{code:'glue-adjustment',reason:'Не указан корректный припуск на склейку.'}};
  return sizeAdjustment(part,width,height,settings);
}

function settingsFor(group,input,kerf,trim,origin){
  const value=storedSetting(input,group.key),errors=[];
  const length=settingNumber(value?.length),width=settingNumber(value?.width),grainAxis=value?.grainAxis??'x',respectGrain=value?.respectGrain!==false;
  const allowNewSheets=value?.allowNewSheets!==false;
  const base={length,width,grainAxis,respectGrain,kerf,trim,origin,kind:'sheet',id:'standard'};
  const error=(field,reason)=>errors.push({key:group.key,material:group.material,field,reason});
  const validSize=(field,number,padding,stockLabel='')=>{
    if(!positive(number)||number>100000)error(field,stockLabel+'Введите размер листа от 0 до 100 000 мм.');
    else if(number<=padding*2)error(field,stockLabel+'Размер листа должен быть больше двойной обрезки.');
  };
  if(allowNewSheets){
    validSize('length',length,trim);validSize('width',width,trim);
  }
  if(!['x','y'].includes(grainAxis))error('grainAxis','Укажите направление текстуры листа.');
  const finite=[],ids=new Set([base.id]);
  for(const [index,row] of (Array.isArray(value?.stock)?value.stock:[]).entries()){
    const id=clean(row?.id)||'stock-'+(index+1),length=settingNumber(row?.length),width=settingNumber(row?.width);
    const quantity=settingNumber(row?.quantity),padding=row?.trim===false?0:trim,kind=row?.kind??'remnant';
    const label='Запас '+(index+1)+': ',stockGrainAxis=row?.grainAxis??grainAxis;
    validSize('stock',length,padding,label);validSize('stock',width,padding,label);
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>100000)error('stock',label+'Укажите целое количество от 1 до 100 000.');
    if(ids.has(id))error('stock',label+'Повторяется идентификатор листа или остатка.');
    if(!['sheet','remnant'].includes(kind))error('stock',label+'Выберите лист или остаток.');
    if(!['x','y'].includes(stockGrainAxis))error('stock',label+'Укажите направление текстуры листа.');
    ids.add(id);
    finite.push({...base,length,width,trim:padding,kind,id,quantity,grainAxis:stockGrainAxis});
  }
  if(!allowNewSheets&&!finite.length)error('stock','Добавьте листы или остатки для раскроя.');
  const stock=[...finite.filter(row=>row.kind==='remnant'),...finite.filter(row=>row.kind==='sheet'),...(allowNewSheets?[base]:[])];
  return {sheet:allowNewSheets?base:(stock[0]||base),stock,errors};
}
const rectangle=({x,y,width,height,id})=>({x,y,width,height,id});
// Every cut consumes an existing rectangle and names both resulting pieces.
// `before` is towards the datum, `after` is farther from it. `at` is
// the retained edge; the full blade lies on the discarded/remaining side.
function recordCut(sheet,rect,axis,at,kerf,keep,stage,partNumber=''){
  const start=axis==='x'?rect.x:rect.y,end=start+(axis==='x'?rect.width:rect.height);
  const kerfStart=keep==='before'?at:Math.max(start,at-kerf),kerfEnd=keep==='before'?Math.min(end,at+kerf):at;
  const before=axis==='x'?{...rect,width:kerfStart-rect.x}:{...rect,height:kerfStart-rect.y};
  const after=axis==='x'?{...rect,x:kerfEnd,width:rect.x+rect.width-kerfEnd}:{...rect,y:kerfEnd,height:rect.y+rect.height-kerfEnd};
  const sequence=sheet.cuts.length+1;
  before.id=`${sequence}a`;after.id=`${sequence}b`;
  const usable=r=>r.width>EPS&&r.height>EPS?r:null;
  sheet.cuts.push({sequence,axis,at,from:axis==='x'?rect.y:rect.x,to:axis==='x'?rect.y+rect.height:rect.x+rect.width,
    keep,stage,kerf,kerfStart,kerfEnd,input:rectangle(rect),before:usable(before)&&rectangle(before),after:usable(after)&&rectangle(after),partNumber});
  return {before:usable(before),after:usable(after)};
}
function preparedSheet(number,stock){
  const {length,width,trim,kerf,origin='top-right'}=stock,sheet={number,stock,origin,placements:[],leftovers:[],cuts:[]};
  const firstSide=origin==='top-right'?'trim-right':'trim-left',lastSide=origin==='top-right'?'trim-left':'trim-right';
  let rect={x:0,y:0,width:length,height:width,id:'sheet'};
  if(trim>EPS){
    rect=recordCut(sheet,rect,'x',trim,kerf,'after',firstSide).after;
    rect=recordCut(sheet,rect,'y',trim,kerf,'after','trim-top').after;
    rect=recordCut(sheet,rect,'x',length-trim,kerf,'before',lastSide).before;
    rect=recordCut(sheet,rect,'y',width-trim,kerf,'before','trim-bottom').before;
  }
  sheet.leftovers=[rect];return sheet;
}
function split(sheet,rect,width,height,kerf,partNumber,mode='largest',stripAxis=null){
  const remainingX=Math.max(0,rect.width-width-kerf),remainingY=Math.max(0,rect.height-height-kerf);
  const beside={x:rect.x+width+kerf,y:rect.y,width:remainingX,height:rect.height};
  const bottom={x:rect.x,y:rect.y+height+kerf,width:rect.width,height:remainingY};
  const vertical=[beside,{...bottom,width}],horizontal=[{...beside,height},bottom];
  // Two disjoint guillotine partitions. Strip mode first separates the narrow
  // strip along the blank's long side, then crosscuts that smaller piece.
  const largest=list=>Math.max(...list.map(r=>r.width*r.height));
  const axes=mode==='vertical'?['x','y']:mode==='horizontal'?['y','x']:mode==='strip'?(width>=height?['y','x']:['x','y']):largest(vertical)>=largest(horizontal)?['x','y']:['y','x'],leftovers=[];
  let blank=rect;
  for(const axis of axes){
    const size=axis==='x'?width:height,available=axis==='x'?blank.width:blank.height;
    if(available<=size+EPS)continue;
    const stage=axis===stripAxis?'strip':'part';
    const result=recordCut(sheet,blank,axis,(axis==='x'?blank.x:blank.y)+size,kerf,'before',stage,stage==='strip'?'':partNumber);
    if(result.after)leftovers.push(result.after);blank=result.before;
  }
  return {leftovers,blank};
}
function fit(rect,width,height){return width<=rect.width+EPS&&height<=rect.height+EPS;}
const millimeters=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:6}).format;
const sizeLabel=(width,height)=>`${millimeters(width)} × ${millimeters(height)} мм`;
function oversizeReason(usable,w,h,grain,respectGrain){
  const sizes=`Заготовка ${sizeLabel(w,h)}, полезный размер листа после обрезки ${sizeLabel(usable.width,usable.height)}.`;
  if(respectGrain&&fit(usable,h,w)&&!grain.known){
    return `${sizes} Помещается только с поворотом. Направление текстуры в модели не задано, поэтому поворот отключён. Для однотонной плиты разрешите поворот в настройках детали или материала.`;
  }
  return respectGrain&&fit(usable,h,w)
    ? `${sizes} Помещается только с поворотом поперёк заданной текстуры. Проверьте направление текстуры или задайте подходящий лист.`
    : `${sizes} Заготовка не помещается на новый лист ни в одном повороте. Задайте больший размер листа.`;
}
function cuttingPlacement(item,blank,width,height,rotation,origin,grainGroup){
  const band=blank.id===null?null:cuttingEdges(item.part,rotation);
  const sheetAxis=item.grain.axis?(rotation%180===90?(item.grain.axis==='x'?'y':'x'):item.grain.axis):null;
  return {part:item.part,sourceIndex:item.index,x:blank.x,y:blank.y,width,height,regionId:blank.id,origin,rotation,grain:{...item.grain,sheetAxis},
    respectGrain:item.respectGrain,originalWidth:item.sizeAdjustment.sourceWidth,originalHeight:item.sizeAdjustment.sourceHeight,sizeAdjustment:item.sizeAdjustment,individualSizeSettings:item.individualSizeSettings,
    ...(band?{edges:band.edges,edgesBySide:band.bySide}:{}),rectangularEnvelope:item.rectangularEnvelope,warnings:[...item.warnings,...(band?.warnings??[])],
    ...(item.copyNumber?{copyNumber:item.copyNumber}:{}),...(grainGroup?{grainGroup}:{})};
}
function appendPlacement(sheet,item,blank,width,height,rotation,grainGroup){
  sheet.placements.push(cuttingPlacement(item,blank,width,height,rotation,sheet.origin,grainGroup));
}
function placeGrainGrid(sheet,grid,blank,kerf,leftovers,emitPlacements){
  const {id,name,axis,members,tree}=grid,pending=[{node:tree,rect:blank}];
  while(pending.length){
    let {node,rect}=pending.pop();
    if(node.axis){
      const cut=recordCut(sheet,rect,node.axis,blank[node.axis]+node.at,kerf,'before','part');
      pending.push({node:node.after,rect:cut.after},{node:node.before,rect:cut.before});
      continue;
    }
    const member=members[node.index],{item,width,height,rotation}=member;
    const position=cuttingPartNumber(item.part)||item.part.name;
    for(const direction of ['x','y']){
      const at=blank[direction]+member[direction];
      if(at<=rect[direction]+EPS)continue;
      const cut=recordCut(sheet,rect,direction,at,kerf,'after','part',position);
      if(cut.before)leftovers.push(cut.before);
      rect=cut.after;
    }
    const divided=split(sheet,rect,width,height,kerf,position);
    leftovers.push(...divided.leftovers);
    if(emitPlacements)appendPlacement(sheet,item,divided.blank,width,height,rotation,{id,name,axis,index:node.index+1,count:members.length,layout:'grid'});
  }
}
function placeStrip(sheet,strip,blank,kerf,leftovers,emitPlacements=true){
  if(strip.layout==='grid'){
    placeGrainGrid(sheet,strip,blank,kerf,leftovers,emitPlacements);
    return;
  }
  const {id,name,axis,members}=strip;
  let remaining=blank;
  for(const [index,{item,width,height,rotation}] of members.entries()){
    let section=remaining;
    const position=cuttingPartNumber(item.part)||item.part.name;
    if(index<members.length-1){
      const size=axis==='x'?width:height;
      const cut=recordCut(sheet,remaining,axis,remaining[axis]+size,kerf,'before','part',position);
      section=cut.before;
      remaining=cut.after;
    }
    // Once the neighbouring pieces are separated, cut away any surplus
    // across the strip. No transverse cut touches the neighbouring blank.
    const divided=split(sheet,section,width,height,kerf,position,axis==='x'?'horizontal':'vertical');
    leftovers.push(...divided.leftovers);
    if(emitPlacements)appendPlacement(sheet,item,divided.blank,width,height,rotation,{id,name,axis,index:index+1,count:members.length});
  }
}
const lowerScore=(score,other)=>score.some((value,index)=>value!==other[index]&&score.slice(0,index).every((previous,j)=>previous===other[j])&&value<other[index]);
const usableStock=stock=>({x:stock.trim,y:stock.trim,width:stock.length-stock.trim*2,height:stock.width-stock.trim*2});
const stockTier=stock=>stock.kind==='remnant'?0:stock.quantity!==undefined?1:2;
function partVariants(item,stock){
  if(item.strip){
    const variant=item.strip.variants[stock.grainAxis];
    return [{rotation:0,rank:0,w:variant.width,h:variant.height,strip:{...item.strip,members:variant.members,
      ...(variant.tree?{tree:variant.tree,axis:stock.grainAxis}:{})}}];
  }
  const base=item.grain.axis&&item.grain.axis!==stock.grainAxis?90:0;
  return (item.respectGrain?[base]:[base,90-base]).map((rotation,rank)=>({
    rotation,rank,w:rotation===90?item.height:item.width,h:rotation===90?item.width:item.height
  }));
}
function unplacedItem(group,item,directionAllowed,blockedByMachine=false){
  const variant=partVariants(item,group.sheet)[0];
  const fitsStock=(stock,variant)=>fit(usableStock(stock),variant.w,variant.h);
  const matchesStock=predicate=>group.stock.some(stock=>partVariants(item,stock).some(variant=>predicate(stock,variant)));
  const fitsAny=matchesStock(fitsStock);
  const blockedDirection=fitsAny&&directionAllowed&&!matchesStock(directionAllowed);
  const code=blockedDirection?'first-cut-direction':blockedByMachine?'machine-limit':fitsAny?'stock-exhausted':'oversize';
  let reason;
  if(blockedDirection)reason='Заготовка не помещается при заданном направлении первых резов.';
  else if(blockedByMachine)reason='Заготовка не размещена с заданными ограничениями длины реза или ширины удерживаемой полосы.';
  else if(fitsAny)reason='В найденной раскладке не хватило места на выбранных листах и остатках.';
  else if(group.stock.length>1||group.stock[0]?.quantity!==undefined)reason='Заготовка '+sizeLabel(variant.w,variant.h)+' не помещается ни в один указанный формат с учётом обрезки и текстуры.';
  else reason=oversizeReason(usableStock(group.sheet),variant.w,variant.h,item.grain,item.respectGrain);
  const parts=variant.strip?.members||[{item,width:variant.w,height:variant.h,rotation:variant.rotation}];
  for(const {item:member,width,height,rotation} of parts)group.unplaced.push({part:member.part,code,reason,
    width,height,rotation,grain:member.grain,...(member.copyNumber?{copyNumber:member.copyNumber}:{}),
    ...(!item.strip?{manualPlacement:cuttingPlacement(member,{x:0,y:0,id:null},width,height,rotation,group.sheet.origin)}:{})});
}
function stockPlan(group){
  const shelves=group.stock.map(stock=>({stock,used:0}));
  const sheets=[];
  function open(row,make){
    const entry=make(sheets.length+1,row.stock);
    entry.stockInstance=++row.used;
    sheets.push(entry);
    return entry;
  }
  function choose(item,consider){
    let chosen;
    const variants=new Map(group.stock.map(stock=>[stock,partVariants(item,stock)]));
    function offer(row,score,target){
      const ranked=[stockTier(row.stock),...score];
      if(!chosen||lowerScore(ranked,chosen.ranked))chosen={...target,row,ranked};
    }
    // Material from a remnant is considered before purchasing a full sheet.
    // Within a stock tier, an already opened sheet is used before a fresh one.
    for(const sheet of sheets)for(const variant of variants.get(sheet.stock)){
      consider(sheet,variant,(score,target)=>offer(sheet.row,[0,...score],{...target,sheet,variant}));
    }
    for(const row of shelves){
      if(row.stock.quantity!==undefined&&row.used>=row.stock.quantity)continue;
      if(chosen&&(chosen.ranked[0]<stockTier(row.stock)||chosen.ranked[0]===stockTier(row.stock)&&chosen.ranked[1]===0))continue;
      for(const variant of variants.get(row.stock)){
        consider(null,variant,(score,target)=>offer(row,[1,...score],{...target,variant}),row.stock);
      }
    }
    return chosen;
  }
  return {sheets,open,choose};
}
function finishSheet(sheet){
  const {length,width}=sheet.stock,usable=usableStock(sheet.stock);
  sheet.partArea=sheet.placements.reduce((sum,p)=>sum+p.width*p.height,0);
  sheet.utilization=sheet.partArea/(length*width);sheet.usableUtilization=sheet.partArea/(usable.width*usable.height);
  sheet.leftoverArea=sheet.leftovers.reduce((sum,r)=>sum+r.width*r.height,0);
  sheet.kerfAndTrimArea=length*width-sheet.partArea-sheet.leftoverArea;
  const cut=sheet.cuts.find(cut=>!cut.stage.startsWith('trim-'));
  sheet.direction=cut?(cut.axis==='y'?'length':'width'):null;
  return sheet;
}
function cutFitsMachine({maxCutLength,minStripWidth},cut){
  return (!maxCutLength||cut.to-cut.from<=maxCutLength+EPS)
    &&(!minStripWidth||cut.stage.startsWith('trim-')||Math.min(cut.input.width,cut.input.height)>=minStripWidth-EPS);
}
function samplePlacementCuts(stock,rect,variant,splitMode,stripAxis){
  const draft={cuts:[]},{w,h,strip}=variant;
  const divided=split(draft,rect,w,h,stock.kerf,'',splitMode,stripAxis);
  if(strip)placeStrip(draft,strip,divided.blank,stock.kerf,[],false);
  return draft.cuts;
}
function place(group,items,{splitMode='largest',placementMode='area',firstDirection=null,stripOrder='none'}={}){
  const plan=stockPlan(group),{machine}=group;
  const restricted=machine.maxCutLength||machine.minStripWidth;
  const trimmed=restricted?new Map(group.stock.map(stock=>[stock,preparedSheet(0,stock)])):null;
  const stripAxisFor=(stock,rect)=>{
    if(firstDirection==='length'&&rect.width>=stock.length-2*stock.trim-EPS)return 'y';
    if(firstDirection==='width'&&rect.height>=stock.width-2*stock.trim-EPS)return 'x';
    return null;
  };
  const modeFor=axis=>axis==='y'?'horizontal':axis==='x'?'vertical':splitMode;
  const fitsDirection=(rect,{w,h},axis)=>axis==='y'?h<rect.height-EPS||w>=rect.width-EPS:axis==='x'?w<rect.width-EPS||h>=rect.height-EPS:true;
  for(const item of items){
    let blockedByMachine=false;
    const chosen=plan.choose(item,(entry,variant,offer,stock=entry.stock)=>{
      const start=trimmed?.get(stock);
      const {w,h,rank}=variant;
      for(const [index,rect] of (entry?entry.sheet.leftovers:[usableStock(stock)]).entries()){
        if(!fit(rect,w,h))continue;
        const stripAxis=stripAxisFor(stock,rect);
        if(!fitsDirection(rect,variant,stripAxis))continue;
        if(restricted&&((!entry&&start.cuts.some(cut=>!cutFitsMachine(machine,cut)))
          ||samplePlacementCuts(stock,rect,variant,modeFor(stripAxis),stripAxis).some(cut=>!cutFitsMachine(machine,cut)))){
          blockedByMachine=true;continue;
        }
        const waste=rect.width*rect.height-w*h,shortSide=Math.min(rect.width-w,rect.height-h);
        const score=placementMode==='short-side'?[shortSide,waste]:placementMode==='few-cuts'?[(rect.width>w+EPS?1:0)+(rect.height>h+EPS?1:0),waste,shortSide]:[waste,shortSide];
        offer([...score,entry?.sheet.number??0,rect.y,rect.x,rank],{index});
      }
    });
    if(!chosen){unplacedItem(group,item,firstDirection?(stock,variant)=>{
      const rect=usableStock(stock);
      return fit(rect,variant.w,variant.h)&&fitsDirection(rect,variant,stripAxisFor(stock,rect));
    }:null,blockedByMachine);continue;}
    const {variant:{w,h,rotation,strip},index}=chosen;
    const entry=chosen.sheet||plan.open(chosen.row,(number,stock)=>({row:chosen.row,stock,sheet:preparedSheet(number,stock)}));
    const {sheet}=entry;sheet.stockInstance=entry.stockInstance;
    const rect=sheet.leftovers[index],stripAxis=stripAxisFor(sheet.stock,rect);
    const divided=split(sheet,rect,w,h,sheet.stock.kerf,item.strip?.name||cuttingPartNumber(item.part)||item.part.name,modeFor(stripAxis),stripAxis);
    if(strip)placeStrip(sheet,strip,divided.blank,sheet.stock.kerf,divided.leftovers);
    else appendPlacement(sheet,item,divided.blank,w,h,rotation);
    sheet.leftovers.splice(index,1,...divided.leftovers);
  }
  const sheets=plan.sheets.map(({sheet})=>firstDirection?finishNestedStrips(sheet,firstDirection,stripOrder,machine):sheet);
  return sheets.includes(null)?null:sheets.map(finishSheet);
}

// Move whole strips before replaying their internal cuts. Each strip retains
// its own placements, cut sequence and reusable offcuts.
function finishNestedStrips(source,direction,order,machine){
  const axis=direction==='length'?'y':'x',size=axis==='y'?'height':'width';
  const byInput=new Map(source.cuts.map(cut=>[cut.input.id,cut]));
  const byRegion=new Map(source.placements.map(part=>[part.regionId,part]));
  const sheet=preparedSheet(source.number,source.stock),strips=[];
  sheet.stockInstance=source.stockInstance;
  let remainder=sheet.leftovers[0];
  let region=source.cuts.slice(sheet.cuts.length)[0]?.input??remainder;
  while(region){
    const cut=byInput.get(region.id);
    if(cut?.stage==='strip'){
      strips.push({region:cut.before,breadth:cut.before[size]});
      region=cut.after;
    }else{
      if(cut||byRegion.has(region.id))strips.push({region,breadth:region[size]});
      break;
    }
  }
  const orderStrips=sortLanes(strips,order);
  const detached=[];
  sheet.leftovers=[];
  for(const strip of orderStrips){
    const boundary=remainder[axis]+strip.breadth;
    const cut=remainder[size]>strip.breadth+EPS
      ?recordCut(sheet,remainder,axis,boundary,sheet.stock.kerf,'before','strip')
      :{before:remainder,after:null};
    detached.push({old:strip.region,placed:cut.before});
    remainder=cut.after;
  }
  if(remainder)sheet.leftovers.push(remainder);
  detached.reverse();
  while(detached.length){
    const {old,placed}=detached.pop(),cut=byInput.get(old.id);
    if(!cut){
      const part=byRegion.get(old.id);
      if(part)sheet.placements.push({...part,x:placed.x,y:placed.y,regionId:placed.id});
      else sheet.leftovers.push(placed);
      continue;
    }
    const moved=recordCut(sheet,placed,cut.axis,cut.at-old[cut.axis]+placed[cut.axis],cut.kerf,cut.keep,cut.stage,cut.partNumber);
    if(cut.after)detached.push({old:cut.after,placed:moved.after});
    if(cut.before)detached.push({old:cut.before,placed:moved.before});
  }
  if(sheet.cuts.some(cut=>!cutFitsMachine(machine,cut)))return order==='none'?source:null;
  sheet.placements.sort((a,b)=>a.y-b.y||a.x-b.x);
  return sheet;
}

function compareStripParts(aBreadth,aRun,bBreadth,bRun,order){
  const sign=order==='narrow-first'?1:-1;
  return sign*(scoreValue(aBreadth)-scoreValue(bBreadth)||scoreValue(aRun)-scoreValue(bRun));
}

// First release full-length/width strips. Each strip has its own crosscuts.
function placeLanes(group,items,direction,stripOrder,placementMode,{groupStops=false,wideBlanksFirst=false,sortByBreadth=false,partOrder='none'}={}){
  const plan=stockPlan(group);
  const preferred=direction==='mixed-width'?'width':'length';
  const orientations=direction.startsWith('mixed-')?[preferred,preferred==='length'?'width':'length']:[direction];
  const {machine}=group,restricted=machine.maxCutLength||machine.minStripWidth;
  const widths=(variant,orientation)=>orientation==='length'?{breadth:variant.h,run:variant.w}:{breadth:variant.w,run:variant.h};
  const stockDimensions=(stock,orientation)=>{
    const usable=usableStock(stock);
    return widths({w:usable.width,h:usable.height},orientation);
  };
  const allowed=(size,breadth,run)=>breadth<=size.breadth+EPS&&run<=size.run+EPS
    &&(breadth<size.breadth-EPS||run>=size.run-EPS);
  const canUseStock=(stock,variant)=>orientations.some(orientation=>{
    const {breadth,run}=widths(variant,orientation);
    return allowed(stockDimensions(stock,orientation),breadth,run);
  });
  for(const item of items){
    let blockedByMachine=false;
    const chosen=plan.choose(item,(entry,variant,offer,stock=entry.stock)=>{
      const canAdd=(orientation,breadth,lane)=>{
        if(!restricted)return true;
        const lanes=(entry?.lanes||[]).map(current=>current===lane
          ?{...current,parts:[...current.parts,{item,variant}]}:current);
        if(!lane)lanes.push({breadth,parts:[{item,variant}]});
        const draft=buildSheet(stock,0,0,lanes,orientation,false,false);
        if(draft.cuts.every(cut=>cutFitsMachine(machine,cut)))return true;
        blockedByMachine=true;
        return false;
      };
      for(const [rank,orientation] of (entry?[entry.orientation]:orientations).entries()){
        const {breadth,run}=widths(variant,orientation),size=entry?.size||stockDimensions(stock,orientation);
        if(!allowed(size,breadth,run))continue;
        const {kerf}=stock,lanes=entry?.lanes||[];
        for(const lane of lanes){
          const end=lane.end+kerf+run;
          if(end>size.run+EPS||breadth>lane.breadth+EPS||!canAdd(orientation,breadth,lane))continue;
          const unused=size.run-end,extra=lane.breadth-breadth;
          const score=placementMode==='short-side'?[unused,extra]:[extra,unused];
          offer([0,...score,entry.number,variant.rank],{lane,end});
        }
        const used=entry?.breadth||0,next=used+(lanes.length?kerf:0)+breadth;
        if(next<=size.breadth+EPS&&canAdd(orientation,breadth))offer([1,rank,size.breadth-next,size.run-run,entry?.number??0,variant.rank],{breadth:next,orientation});
      }
    });
    if(!chosen){unplacedItem(group,item,canUseStock,blockedByMachine);continue;}
    const entry=chosen.sheet||plan.open(chosen.row,(number,stock)=>({row:chosen.row,stock,number,orientation:chosen.orientation,
      size:stockDimensions(stock,chosen.orientation),lanes:[],breadth:0}));
    const {variant}=chosen;
    if(chosen.lane){
      chosen.lane.parts.push({item,variant});
      chosen.lane.end=chosen.end;
    }else{
      const {breadth,run}=widths(variant,entry.orientation);
      entry.lanes.push({breadth,end:run,parts:[{item,variant}]});
      entry.breadth=chosen.breadth;
    }
  }
  function separate(sheet,rect,axis,size,stage,position=''){
    const available=axis==='x'?rect.width:rect.height;
    if(available<=size+EPS)return {before:rect,after:null};
    return recordCut(sheet,rect,axis,rect[axis]+size,sheet.stock.kerf,'before',stage,position);
  }
  function buildSheet(stock,stockInstance,number,lanes,orientation,emitPlacements,preferOrder=true){
    const preferFullWidths=preferOrder&&wideBlanksFirst,sortParts=preferOrder&&sortByBreadth;
    const order=preferOrder?partOrder:'none';
    const laneAxis=orientation==='length'?'y':'x',alongAxis=laneAxis==='y'?'x':'y';
    const sheet=preparedSheet(number,stock),leftovers=[],strips=[];
    sheet.stockInstance=stockInstance;
    let remaining=sheet.leftovers[0];
    for(const lane of sortLanes(lanes,groupStops&&stripOrder==='none'?'wide-first':stripOrder)){
      const cut=separate(sheet,remaining,laneAxis,lane.breadth,'strip');
      strips.push({lane,region:cut.before});
      remaining=cut.after;
    }
    if(remaining)leftovers.push(remaining);
    for(const {lane,region} of strips){
      let current=region;
      // Put blanks that need only a crosscut at the working end of their strip.
      // Grain groups are packed as single items, so their member order stays intact.
      const needsTrim=part=>widths(part.variant,orientation).breadth<lane.breadth-EPS;
      const parts=order!=='none'||sortParts||preferFullWidths||groupStops?lane.parts.slice().sort((a,b)=>{
        const first=widths(a.variant,orientation),second=widths(b.variant,orientation);
        if(order!=='none')return compareStripParts(first.breadth,first.run,second.breadth,second.run,order);
        return (sortParts?scoreValue(second.breadth)-scoreValue(first.breadth)
          :preferFullWidths?Number(needsTrim(a))-Number(needsTrim(b)):0)
          ||(groupStops?second.run-first.run:0);
      }):lane.parts;
      for(const {item,variant} of parts){
        const {w,h,rotation,strip}=variant,position=strip?.name||cuttingPartNumber(item.part)||item.part.name;
        const cross=separate(sheet,current,alongAxis,widths(variant,orientation).run,'part',position);
        current=cross.after;
        const divided=split(sheet,cross.before,w,h,stock.kerf,position);
        if(strip)placeStrip(sheet,strip,divided.blank,stock.kerf,divided.leftovers,emitPlacements);
        else if(emitPlacements)appendPlacement(sheet,item,divided.blank,w,h,rotation);
        leftovers.push(...divided.leftovers);
      }
      if(current)leftovers.push(current);
    }
    sheet.leftovers=leftovers;
    return sheet;
  }
  return plan.sheets.map(({stock,stockInstance,number,lanes,orientation})=>{
    const preferred=buildSheet(stock,stockInstance,number,lanes,orientation,true);
    // Packing was checked in the original order. Restore it if moving the
    // full-width blanks changes which workpieces can be held at the saw.
    const sheet=(partOrder!=='none'||wideBlanksFirst||sortByBreadth)&&restricted&&preferred.cuts.some(cut=>!cutFitsMachine(machine,cut))
      ?buildSheet(stock,stockInstance,number,lanes,orientation,true,false):preferred;
    return finishSheet(sheet);
  });
}
function sortLanes(lanes,mode){
  if(mode==='none')return lanes;
  const descending=mode.startsWith('wide');
  const sorted=lanes.slice().sort((a,b)=>descending?b.breadth-a.breadth:a.breadth-b.breadth);
  if(!mode.endsWith('middle'))return sorted;
  const center=[];
  for(const [index,lane] of sorted.entries()){
    if(index%2)center.unshift(lane);
    else center.push(lane);
  }
  return center;
}

function cutSetting(cut){
  const start=cut.input[cut.axis],extent=cut.axis==='x'?cut.input.width:cut.input.height;
  const size=cut.stage.startsWith('trim-')?(cut.keep==='before'?start+extent-cut.kerfStart:cut.kerfEnd-start)
    :(cut.keep==='before'?cut.kerfStart-start:start+extent-cut.kerfEnd);
  return `${cut.axis}:${Math.round(size*1e6)}`;
}

const isTrim=cut=>cut.stage.startsWith('trim-');
const ownsInput=(cut,input)=>cut?.before?.id===input.id||cut?.after?.id===input.id;
const areaOf=rect=>rect.width*rect.height;
function stockArea(sheet){
  const stock=sheet.stock??sheet.sourceStock;
  return stock?stock.length*stock.width:areaOf(sheet.cuts[0]?.input??{width:0,height:0});
}
const largeInput=(cut,area)=>areaOf(cut.input)*3>=area-EPS;

/** Sequence already valid guillotine cuts without changing blade geometry.
 * Leave the trim and primary strip chain first. Complete one detached strip
 * at a time, reusing settings on ready cuts that belong to the same strip. */
export function scheduleWorkshopCuts(sheet){
  const start=sheet.cuts.findIndex(cut=>!isTrim(cut)&&cut.stage!=='strip');
  if(start<0||sheet.cuts.length-start>1000)return sheet;
  const prefix=sheet.cuts.slice(0,start),working=sheet.cuts.slice(start);
  if(working.some(cut=>isTrim(cut)||cut.stage==='strip'))return sheet;
  const byInput=new Map(working.map(cut=>[cut.input.id,cut])),area=stockArea(sheet);
  const lastStrip=prefix.findLast(cut=>cut.stage==='strip');
  const ordered=prefix.slice();
  const stripCuts=lastStrip?prefix.filter(cut=>cut.stage==='strip'):[];
  const consumed=new Set(stripCuts.map(cut=>cut.input.id));
  const roots=lastStrip?stripCuts.flatMap(cut=>[cut.before,cut.after].filter(piece=>piece&&!consumed.has(piece.id)))
    :[working[0].input];
  if(!lastStrip){
    // A rectangular guillotine candidate may already have parallel,
    // whole-length branches, separated by part cuts in its traversal.
    // Release every such strip before starting their crosscuts.
    const firstAxis=working[0].axis;
    for(let i=0;i<roots.length;){
      const cut=byInput.get(roots[i].id);
      if(cut?.axis!==firstAxis){i++;continue;}
      ordered.push({...cut,stage:'strip'});
      roots.splice(i,1,...[cut.before,cut.after].filter(Boolean));
    }
  }
  for(const root of roots){
    const first=byInput.get(root.id);
    if(!first)continue;
    const ready=[first];
    while(ready.length){
      const previous=ordered.at(-1),setting=previous&&cutSetting(previous);
      const preference=cut=>[Number(previous?.axis!==cut.axis&&largeInput(cut,area)),Number(cutSetting(cut)!==setting),Number(cut.axis!==previous?.axis),Number(!ownsInput(previous,cut.input)),cut.sequence];
      let index=0,score=preference(ready[0]);
      for(let i=1;i<ready.length;i++){
        const next=preference(ready[i]);
        if(lowerScore(next,score)){index=i;score=next;}
      }
      const [cut]=ready.splice(index,1);ordered.push(cut);
      for(const piece of [cut.before,cut.after]){
        const child=piece&&byInput.get(piece.id);
        if(child)ready.push(child);
      }
    }
  }
  if(ordered.length!==sheet.cuts.length)return sheet;
  if(lowerScore(workshopScore(cuttingPlanMetrics([{...sheet,cuts:ordered}])),workshopScore(cuttingPlanMetrics([sheet])))){
    sheet.cuts=ordered.map((cut,index)=>({...cut,sequence:index+1}));
  }
  return sheet;
}

/** Deterministic comparisons only; these are operation proxies, not machine time. */
export function cuttingPlanMetrics(sheets){
  let cuts=0,directionChanges=0,settingChanges=0,distinctSettings=0,cutLength=0,kerfArea=0,largestOffcutArea=0,crosscutFirstCuts=0,crosscutFirstArea=0;
  let newSheets=0,fullSheets=0,workingDirectionChanges=0,workingSettingChanges=0,largeDirectionChanges=0,largeHandlingArea=0,workingPieceTransfers=0;
  let longitudinalFirstSheets=0,workingSheets=0,stagedLongitudinalSheets=0,largePieceTransfers=0;
  for(const sheet of sheets){
    const stock=sheet.sourceStock??sheet.stock,area=stockArea(sheet),producerAxes=new Map();
    if(stock?.kind==='sheet'){
      fullSheets++;
      if(!Number.isSafeInteger(stock.quantity))newSheets++;
    }
    // When a long blank needs both cuts, first separate its narrow strip
    // along the long side, then crosscut the small strip to length. The old
    // cut-count tie-break preferred removing its length from the whole sheet
    // first, leaving full-height staircase offcuts around horizontal panels.
    // Read the actual two-cut ancestry, not duplicate source part numbers.
    const blanks=new Map((sheet.placements||[]).map(part=>[part.regionId,part]));
    for(let index=0;index+1<sheet.cuts.length;index++){
      const first=sheet.cuts[index],second=sheet.cuts[index+1];
      if(first.stage!=='part'||second.stage!=='part'||second.input.id!==first.before?.id||first.axis===second.axis)continue;
      const part=blanks.get(second.before?.id);if(!part)continue;
      if(first.axis==='x'&&part.width>=part.height*1.5||first.axis==='y'&&part.height>=part.width*1.5){crosscutFirstCuts++;crosscutFirstArea+=part.width*part.height;}
    }
    let previousAxis=null,previousSetting=null,previousWorking=null;const settings=new Set();cuts+=sheet.cuts.length;
    for(const cut of sheet.cuts){
      const setting=cutSetting(cut),length=cut.to-cut.from;
      if(!isTrim(cut)){
        if(!previousWorking){
          workingSheets++;
          if(cut.axis==='y'){
            longitudinalFirstSheets++;
            if(cut.stage==='strip')stagedLongitudinalSheets++;
          }
        }else{
          if(previousWorking.setting!==setting)workingSettingChanges++;
          const transfer=!ownsInput(previousWorking.cut,cut.input),change=previousWorking.cut.axis!==cut.axis;
          const previousCutAxis=producerAxes.get(cut.input.id);
          const rotated=change||previousCutAxis!=null&&previousCutAxis!==cut.axis;
          if(transfer)workingPieceTransfers++;
          if(change)workingDirectionChanges++;
          if(largeInput(cut,area)){
            if(rotated)largeDirectionChanges++;
            if(transfer)largePieceTransfers++;
            if(rotated||transfer)largeHandlingArea+=areaOf(cut.input);
          }
        }
        for(const child of [cut.before,cut.after])if(child)producerAxes.set(child.id,cut.axis);
        previousWorking={cut,setting};
      }
      if(previousAxis!==null&&previousAxis!==cut.axis)directionChanges++;
      if(previousSetting!==null&&previousSetting!==setting)settingChanges++;
      previousAxis=cut.axis;previousSetting=setting;settings.add(setting);cutLength+=length;kerfArea+=(cut.kerfEnd-cut.kerfStart)*length;
    }
    distinctSettings+=settings.size;largestOffcutArea+=Math.max(0,...sheet.leftovers.map(rect=>rect.width*rect.height));
  }
  return {sheets:sheets.length,newSheets,fullSheets,cuts,directionChanges,settingChanges,distinctSettings,cutLength,kerfArea,largestOffcutArea,
    crosscutFirstCuts,crosscutFirstArea,workingDirectionChanges,workingSettingChanges,workingPieceTransfers,largeDirectionChanges,largePieceTransfers,largeHandlingArea,
    longitudinalFirstSheets,workingSheets,stagedLongitudinalSheets};
}
const optimizationPriority=value=>['material','speed','workshop'].includes(value)?value:'balanced';
// Ignore sub-micron arithmetic noise in objective ties; physical geometry
// and reported measurements retain their original full precision.
const scoreValue=value=>Math.round(value*1000)/1000;
function workshopScore(metrics){
  const {largeDirectionChanges,largePieceTransfers,largeHandlingArea,workingSheets,longitudinalFirstSheets,stagedLongitudinalSheets,
    workingPieceTransfers,workingDirectionChanges,workingSettingChanges,cuts,cutLength}=metrics;
  return [largeDirectionChanges+largePieceTransfers,largeDirectionChanges,scoreValue(largeHandlingArea),workingSheets-longitudinalFirstSheets,
    longitudinalFirstSheets-stagedLongitudinalSheets,workingDirectionChanges,workingSettingChanges,workingPieceTransfers,cuts,scoreValue(cutLength)];
}
function optimizationScore(metrics,priority){
  const {sheets,cuts,directionChanges,settingChanges,distinctSettings,cutLength,kerfArea,largestOffcutArea,crosscutFirstArea}=metrics;
  return priority==='material'?[sheets,scoreValue(kerfArea),scoreValue(crosscutFirstArea),-scoreValue(largestOffcutArea),cuts,directionChanges,settingChanges,distinctSettings]:priority==='speed'?[sheets,scoreValue(crosscutFirstArea),cuts,settingChanges,directionChanges,distinctSettings,scoreValue(cutLength),-scoreValue(largestOffcutArea)]:[sheets,scoreValue(crosscutFirstArea),cuts,directionChanges,settingChanges,-scoreValue(largestOffcutArea),scoreValue(cutLength),distinctSettings];
}
function stripOrderChanges(sheets){
  let changes=0;
  for(const sheet of sheets){
    if(!sheet.direction)continue;
    const lengthwise=sheet.direction==='length',across=lengthwise?'y':'x',along=lengthwise?'x':'y',breadth=lengthwise?'height':'width';
    const bands=new Map();
    for(const part of sheet.placements){
      // Members cut from a grain-matched strip must keep their source order.
      if(part.grainGroup)continue;
      const key=Math.round(part[across]/EPS);
      if(!bands.has(key))bands.set(key,[]);
      bands.get(key).push(part);
    }
    for(const parts of bands.values()){
      parts.sort((a,b)=>a[along]-b[along]);
      for(let i=1;i<parts.length;i++)if(parts[i][breadth]>parts[i-1][breadth]+EPS)changes++;
    }
  }
  return changes;
}

function partOrderChanges(sheets,order){
  let changes=0;
  for(const sheet of sheets){
    const cuts=sheet.cuts.filter(cut=>!isTrim(cut)),first=cuts[0];
    if(!first)continue;
    const across=first.axis,along=across==='y'?'x':'y',breadth=across==='y'?'height':'width',run=along==='x'?'width':'height';
    const compare=(a,b)=>compareStripParts(a[breadth],a[run],b[breadth],b[run],order);
    const end=part=>part[along]+part[run],byInput=new Map(cuts.map(cut=>[cut.input.id,cut]));
    const stripStarts=[first.input[across]];
    for(let cut=first;cut?.axis===across&&cut.after;cut=byInput.get(cut.after.id))stripStarts.push(cut.after[across]);
    const parts=sheet.placements.filter(part=>!part.grainGroup).sort((a,b)=>a[across]-b[across]),strips=stripStarts.map(()=>[]);
    let stripIndex=0;
    for(const part of parts){
      while(stripIndex+1<stripStarts.length&&part[across]>=stripStarts[stripIndex+1]-EPS)stripIndex++;
      strips[stripIndex].push(part);
    }
    for(const strip of strips){
      const started=strip.slice().sort((a,b)=>a[along]-b[along]),ended=strip.sort((a,b)=>end(a)-end(b));
      let prior=null,index=0;
      for(const part of started){
        // Pieces beside each other in a pocket are not successive along the strip.
        while(index<ended.length&&end(ended[index])<=part[along]+EPS){
          const previous=ended[index++];
          if(!prior||compare(previous,prior)>EPS)prior=previous;
        }
        if(prior&&compare(prior,part)>EPS)changes++;
      }
    }
  }
  return changes;
}

// Give identical blanks a shared run or a shared crosscut when the ordered
// alternatives use the same stock. Kerf remains part of the gap.
function separatedMatchingParts(sheets){
  let separated=0;
  for(const sheet of sheets){
    const positions=new Map(),seenShapes=new Set(),{kerf}=sheet.stock;
    const snap=value=>Math.round(value*1000);
    const size=part=>snap(part.width)+':'+snap(part.height);
    const key=(x,y,shape)=>snap(x)+':'+snap(y)+':'+shape;
    for(const part of sheet.placements){
      if(part.grainGroup)continue;
      const shape=size(part);
      positions.set(key(part.x,part.y,shape),part);
    }
    for(const [id,part] of positions){
      const shape=size(part);
      if(seenShapes.has(shape))separated++;
      seenShapes.add(shape);
      positions.delete(id);
      const batch=[part];
      while(batch.length){
        const {x,y,width,height}=batch.pop();
        for(const neighborId of [key(x+width+kerf,y,shape),key(x-width-kerf,y,shape),key(x,y+height+kerf,shape),key(x,y-height-kerf,shape)]){
          const neighbor=positions.get(neighborId);
          if(!neighbor)continue;
          positions.delete(neighborId);
          batch.push(neighbor);
        }
      }
    }
  }
  return separated;
}

// Move a solitary blank out of the last whole strip when it can share a
// crosscut with a blank in a preceding strip. The old strip becomes one
// full-span offcut. Replay the affected cuts to preserve physical regions.
function compactTrailingStrip(source,machine){
  const firstIndex=source.cuts.findIndex(cut=>!isTrim(cut));
  if(firstIndex<0)return source;
  const working=source.cuts.slice(firstIndex),first=working[0],axis=first.axis;
  const along=axis==='y'?'x':'y',breadth=axis==='y'?'height':'width',run=along==='x'?'width':'height';
  const byInput=new Map(working.map(cut=>[cut.input.id,cut]));
  let last=first;
  for(let next=byInput.get(last.after?.id);next?.axis===axis;next=byInput.get(last.after?.id))last=next;
  if(last===first||last.keep!=='before'||!last.before||byInput.has(last.after?.id))return source;
  if(last.after&&!source.leftovers.some(rect=>rect.id===last.after.id))return source;
  const trailing=source.placements.filter(part=>part[axis]>=last.before[axis]-EPS&&part[axis]+part[breadth]<=last.kerfStart+EPS);
  const part=trailing[0];
  if(trailing.length!==1||part.grainGroup||Math.abs(part[breadth]-last.before[breadth])>EPS)return source;
  const {kerf}=source.stock;
  const offcutIds=new Set(source.leftovers.map(rect=>rect.id));
  const byOffcut=new Map(working.filter(cut=>cut.after&&offcutIds.has(cut.after.id)).map(cut=>[cut.after.id,cut]));
  const destinations=[];
  for(const rect of source.leftovers){
    if(rect[axis]+part[breadth]>last.before[axis]+EPS||!fit(rect,part.width,part.height))continue;
    const neighbor=source.placements.find(row=>Math.abs(row[run]-part[run])<=EPS&&Math.abs(row[along]-rect[along])<=EPS
      &&Math.abs(row[axis]+row[breadth]+kerf-rect[axis])<=EPS);
    if(!neighbor)continue;
    const rip=byOffcut.get(rect.id),cross=rip?.axis===axis&&byInput.get(rip.before?.id);
    const sharedCrosscut=rip?.keep==='before'&&cross?.keep==='before'&&cross.axis===along&&cross.before?.id===neighbor.regionId
      &&cross.after&&offcutIds.has(cross.after.id);
    if(rect[run]<=part[run]+EPS||sharedCrosscut)destinations.push({rect,rip:sharedCrosscut?rip:null,cross});
  }
  destinations.sort((a,b)=>b.rect[axis]-a.rect[axis]||a.rect[along]-b.rect[along]);
  for(const {rect:destination,rip,cross} of destinations){
    const sheet={...source,cuts:source.cuts.slice(0,firstIndex),placements:[],leftovers:[]};
    const regions=new Map([[first.input.id,first.input]]);
    for(const cut of working){
      const input=regions.get(cut.input.id);
      if(!input||cut===last)continue;
      if(cut===rip){
        // Crosscut the common length first. The former side scrap now spans
        // the entire pocket and both blanks are taken from the same workpiece.
        const common=recordCut(sheet,input,along,cross.at,cross.kerf,cross.keep,cross.stage,cross.partNumber);
        const divided=recordCut(sheet,common.before,axis,cut.at,cut.kerf,cut.keep,cut.stage,cut.partNumber);
        regions.set(cross.before.id,divided.before);
        regions.set(cross.after.id,common.after);
        regions.set(destination.id,divided.after);
        continue;
      }
      const {before,after}=recordCut(sheet,input,cut.axis,cut.at,cut.kerf,cut.keep,cut.stage,cut.partNumber);
      if(cut.before)regions.set(cut.before.id,before);
      if(cut.after)regions.set(cut.after.id,after);
    }
    const divided=split(sheet,regions.get(destination.id),part.width,part.height,kerf,cuttingPartNumber(part.part)||part.part.name,along==='x'?'vertical':'horizontal');
    if(sheet.cuts.length>source.cuts.length||sheet.cuts.some(cut=>!cutFitsMachine(machine,cut)))continue;
    sheet.leftovers=source.leftovers
      .filter(rect=>rect!==destination)
      .map(rect=>regions.get(rect.id)).filter(Boolean);
    sheet.leftovers.push(regions.get(last.input.id),...divided.leftovers);
    sheet.placements=source.placements.map(row=>row===part
      ?{...part,x:divided.blank.x,y:divided.blank.y,regionId:divided.blank.id}
      :{...row,regionId:regions.get(row.regionId).id});
    finishSheet(sheet);
    if(sheet.kerfAndTrimArea<=source.kerfAndTrimArea+EPS)return sheet;
  }
  return source;
}

function optimizedPlacement(group,items,priority,workshopBudget,layoutVersion){
  // The first candidate exactly preserves the previous engine. Every other
  // candidate is compared with it, so even a bounded search cannot add sheets.
  const configs=[
    ['area-largest','area','largest'],['width-vertical','width','vertical'],['height-horizontal','height','horizontal'],['longest-largest','longest','largest'],
    ['area-horizontal','area','horizontal'],['area-vertical','area','vertical'],['width-largest','width','largest'],['height-largest','height','largest'],
    ['width-horizontal','width','horizontal'],['height-vertical','height','vertical'],['longest-vertical','longest','vertical'],['longest-horizontal','longest','horizontal'],
    ['area-short-side','area','largest','short-side'],['area-few-cuts','area','largest','few-cuts']
  ];
  const limit=items.length<=80?14:items.length<=250?10:items.length<=600?8:6,orders=new Map();
  const dimension=(item,axis)=>item.grain.axis&&item.grain.axis!==group.sheet.grainAxis?(axis==='width'?item.height:item.width):item[axis];
  const order=name=>{
    if(!orders.has(name))orders.set(name,items.slice().sort((a,b)=>{
      const primary=name==='width'?dimension(b,'width')-dimension(a,'width'):name==='height'?dimension(b,'height')-dimension(a,'height'):name==='longest'?Math.max(b.width,b.height)-Math.max(a.width,a.height):b.width*b.height-a.width*a.height;
      return primary||(name==='width'?dimension(b,'height')-dimension(a,'height'):name==='height'?dimension(b,'width')-dimension(a,'width'):b.width*b.height-a.width*a.height)||Math.max(b.width,b.height)-Math.max(a.width,a.height)||a.index-b.index;
    }));
    return orders.get(name);
  };
  // Keep every previously tested candidate so minimum sheet count cannot
  // regress merely because strip-oriented candidates were introduced.
  const free=[...configs.slice(0,limit),['area-strip','area','strip'],['width-strip','width','strip'],['height-strip','height','strip']];
  const directions=group.direction==='auto'?['length','width','mixed-length','mixed-width']:[group.direction];
  const restricted=group.direction!=='auto'||group.stripOrder!=='none';
  const partOrder=group.partOrder??'none',orderedParts=partOrder!=='none';
  const laneOrders=items.length<=600?['area','width','height','longest']:['area','longest'];
  const lanes=directions.flatMap(direction=>laneOrders.flatMap(name=>[
    [direction+'-'+name,name,null,'area',direction],[direction+'-'+name+'-short',name,null,'short-side',direction]
  ]));
  const workshop=priority==='workshop';
  const grouped=workshop&&items.length<=600?directions.flatMap(direction=>[[
    direction+'-same-stops',direction.endsWith('width')?'width':'height',null,'short-side',direction,true
  ]]):[];
  const nested=layoutVersion>=3&&(restricted||orderedParts)&&items.length>=(orderedParts?2:12)&&items.length<=600?(group.direction==='auto'?['length','width']:[group.direction]).flatMap(direction=>{
    const orderName=direction==='length'?'height':'width';
    const modes=items.length<=250?['largest','horizontal','vertical','strip']:['largest','strip'];
    return modes.map(mode=>[direction+'-nested-'+mode,orderName,mode,'area',null,false,direction]);
  }):[];
  const ordinaryCandidates=[...(restricted?lanes:orderedParts?[...free,...lanes]:free),...nested];
  const candidates=workshop?[...(restricted?[]:free),...lanes,...grouped,...nested]:ordinaryCandidates;
  const ordinaryIds=workshop&&layoutVersion!==2?new Set(ordinaryCandidates.map(([id])=>id)):null;
  let best=null,baseline=null,materialBest=null;
  const choices=new Map();
  for(const [id,orderName,splitMode,placementMode,direction,groupStops,firstDirection] of candidates){
    const candidate={sheet:group.sheet,stock:group.stock,machine:group.machine,unplaced:[]};
    const sheets=direction
      ?placeLanes(candidate,order(orderName),direction,group.stripOrder,placementMode,{groupStops,wideBlanksFirst:workshop&&layoutVersion===2,sortByBreadth:layoutVersion>=3,partOrder})
      :place(candidate,order(orderName),{splitMode,placementMode,firstDirection,stripOrder:group.stripOrder});
    if(!sheets)continue;
    const metrics=cuttingPlanMetrics(sheets);
    const fullArea=sheets.reduce((area,sheet)=>area+(sheet.stock.kind==='sheet'?sheet.stock.length*sheet.stock.width:0),0);
    const stripChanges=orderedParts?partOrderChanges(sheets,partOrder):layoutVersion>=3?stripOrderChanges(sheets):0;
    const separated=orderedParts?separatedMatchingParts(sheets):0;
    const stripPreference=layoutVersion>=3&&(restricted||orderedParts)?[metrics.sheets,stripChanges,separated]:[];
    const scoreStart=[candidate.unplaced.length,metrics.fullSheets];
    const scoreEnd=[fullArea,...stripPreference,...optimizationScore(metrics,workshop?'material':priority),stripChanges];
    const score=workshop?[...scoreStart,metrics.newSheets,...scoreEnd]:[...scoreStart,...scoreEnd];
    const result={id,sheets,unplaced:candidate.unplaced,metrics,score,stripChanges,separated};
    if(!baseline)baseline={id,metrics};
    if(!best||lowerScore(score,best.score))best=result;
    if(workshop){
      if(ordinaryIds?.has(id)){
        const materialScore=[...scoreStart,...scoreEnd];
        if(!materialBest||lowerScore(materialScore,materialBest.score))materialBest={sheets,score:materialScore};
      }
      const min=best.metrics.fullSheets;
      for(const [key,choice] of choices){
        if(choice.unplaced.length>best.unplaced.length||choice.metrics.fullSheets>min+workshopBudget)choices.delete(key);
      }
      if(candidate.unplaced.length!==best.unplaced.length||metrics.fullSheets>min+workshopBudget)continue;
      const scheduled=sheets.map(sheet=>scheduleWorkshopCuts({...sheet}));
      const value={...result,sheets:scheduled,metrics:cuttingPlanMetrics(scheduled)};
      const key=`${metrics.fullSheets}/${metrics.newSheets}`,previous=choices.get(key);
      if(!previous||lowerScore(workshopChoiceScore(value),workshopChoiceScore(previous)))choices.set(key,value);
    }
  }
  const assessment={priority,candidates:candidates.length,baseline:baseline.metrics};
  if(workshop){
    // Version 2 used different lane placement in workshop mode. Its ordinary
    // candidate geometry cannot be reused for the material comparison.
    if(layoutVersion===2){
      const materialGroup={...group,unplaced:[]};
      optimizedPlacement(materialGroup,items,'material',0,layoutVersion);
      materialBest={sheets:materialGroup.sheets};
    }
    return {group,best,materialBest,choices:[...choices.values()],assessment,baselineId:baseline.id};
  }
  applyCuttingChoice(group,best,assessment,baseline.id,layoutVersion);
  return null;
}

function workshopChoiceScore({metrics,stripChanges,separated=0}){
  const score=workshopScore(metrics);
  return [...score.slice(0,5),stripChanges,separated,...score.slice(5)];
}

// An area or height-first search can find an efficient sheet by taking a
// tall blank from its left edge. Reorder whole guillotine columns of that
// solution, keeping each column's grain, inner cuts and offcuts together.
function moveVerticalPartsRight(source,{machine,stripOrder,partOrder='none'}){
  const horizontal=1,vertical=2,grouped=4;
  const shapes=new Map();
  for(const part of source.placements){
    const orientation=part.height>part.width+EPS?vertical:horizontal;
    shapes.set(part.regionId,orientation|(part.grainGroup?grouped:0));
  }
  const shape=region=>region?(shapes.get(region.id)??0):0;
  const byInput=new Map();
  for(let i=source.cuts.length-1;i>=0;i--){
    const cut=source.cuts[i];
    byInput.set(cut.input.id,cut);
    shapes.set(cut.input.id,shape(cut.before)|shape(cut.after));
  }
  if(!(shapes.get('sheet')&horizontal)||!(shapes.get('sheet')&vertical))return source;
  const leaders=new Map(),visited=new Set(),onRight=source.origin==='top-right';
  const movable=cut=>cut?.axis==='x'&&cut.keep==='before'&&cut.before&&cut.after&&!isTrim(cut)
    &&(stripOrder==='none'||cut.stage!=='strip');
  for(const first of source.cuts){
    if(visited.has(first)||!movable(first))continue;
    const cuts=[],columns=[];
    let cut=first;
    while(movable(cut)&&cut.stage===first.stage){
      cuts.push(cut);columns.push(cut.before);visited.add(cut);
      cut=byInput.get(cut.after.id);
    }
    columns.push(cuts.at(-1).after);
    // Keep any empty end of the stock at its original end. Purely vertical
    // columns follow columns containing horizontal blanks in physical map X.
    const occupied=columns.filter(shape);
    if(!occupied.some(region=>shape(region)&horizontal))continue;
    const ordered=occupied.slice().sort((a,b)=>(onRight?-1:1)*(Number(shape(a)===vertical)-Number(shape(b)===vertical)));
    if(ordered.every((rect,i)=>rect===occupied[i]))continue;
    let i=0;
    leaders.set(first,{cuts,columns:columns.map(rect=>shape(rect)?ordered[i++]:rect)});
  }
  if(!leaders.size)return source;
  const sheet={...source,cuts:[]},regions=new Map([['sheet',source.cuts[0].input]]),emitted=new Set();
  for(const cut of source.cuts){
    if(emitted.has(cut))continue;
    let input=regions.get(cut.input.id);
    const reordered=leaders.get(cut);
    if(reordered){
      // Detach all columns before any internal crosscut consumes them.
      for(const [index,separator] of reordered.cuts.entries()){
        const column=reordered.columns[index];
        const divided=recordCut(sheet,input,'x',input.x+column.width,separator.kerf,'before',separator.stage);
        regions.set(column.id,divided.before);
        input=divided.after;
        emitted.add(separator);
      }
      regions.set(reordered.columns.at(-1).id,input);
    }else{
      const moved=recordCut(sheet,input,cut.axis,input[cut.axis]+(cut.at-cut.input[cut.axis]),cut.kerf,cut.keep,cut.stage,cut.partNumber);
      if(cut.before)regions.set(cut.before.id,moved.before);
      if(cut.after)regions.set(cut.after.id,moved.after);
    }
  }
  if(sheet.cuts.some(cut=>!cutFitsMachine(machine,cut)))return source;
  const shifts=new Map();
  sheet.placements=[];
  for(const part of source.placements){
    const {x,y,id}=regions.get(part.regionId);
    if(part.grainGroup){
      const key=JSON.stringify([part.grainGroup.id,part.copyNumber??1]),dx=x-part.x,dy=y-part.y;
      const previous=shifts.get(key);
      if(previous&&(Math.abs(previous.dx-dx)>EPS||Math.abs(previous.dy-dy)>EPS))return source;
      shifts.set(key,{dx,dy});
    }
    sheet.placements.push({...part,x,y,regionId:id});
  }
  sheet.leftovers=source.leftovers.map(rect=>({...rect,...regions.get(rect.id)}));
  if(stripOrder!=='none'&&stripOrderChanges([sheet])>stripOrderChanges([source]))return source;
  if(partOrder!=='none'&&partOrderChanges([sheet],partOrder)>partOrderChanges([source],partOrder))return source;
  return sheet;
}

function finalizeCuttingSheets(sheets,group,priority,layoutVersion){
  const {machine,partOrder}=group;
  if(layoutVersion<4)return sheets;
  const compactedSheets=sheets.map(sheet=>{
    const compacted=compactTrailingStrip(sheet,machine);
    if(compacted!==sheet&&partOrder&&partOrderChanges([compacted],partOrder)>partOrderChanges([sheet],partOrder))return sheet;
    if(compacted===sheet||priority!=='workshop')return compacted;
    const scheduled=scheduleWorkshopCuts(compacted);
    const handling=sheet=>workshopScore(cuttingPlanMetrics([sheet])).slice(0,3);
    return lowerScore(handling(sheet),handling(scheduled))?sheet:scheduled;
  });
  return layoutVersion>=5?compactedSheets.map(sheet=>moveVerticalPartsRight(sheet,group)):compactedSheets;
}

function applyCuttingChoice(group,choice,assessment,baselineId,layoutVersion){
  group.sheets=finalizeCuttingSheets(choice.sheets,group,assessment.priority,layoutVersion);
  group.unplaced.push(...choice.unplaced);
  group.stockUsage=stockUsage(group.sheets);
  const compacted=group.sheets.some((sheet,index)=>sheet!==choice.sheets[index]);
  group.optimization={...assessment,selected:choice.id,improved:choice.id!==baselineId||compacted,result:compacted?cuttingPlanMetrics(group.sheets):choice.metrics};
}

// Use a project-wide budget. A material can only spend extra boards if its
// selected alternative places as many blanks as its most economical layout.
function selectWorkshopChoices(assessments,budget,layoutVersion){
  const ceiling=Math.min(MAX_WORKSHOP_EXTRA_SHEETS,budget+1);
  const allMetrics=(choices,priority)=>cuttingPlanMetrics(choices.flatMap(({sheets},index)=>
    finalizeCuttingSheets(sheets,assessments[index].group,priority,layoutVersion)));
  const neutral=workshopChoiceScore({metrics:cuttingPlanMetrics([]),stripChanges:0});
  let states=new Map([['0/0',{extraSheets:0,extraPurchases:0,score:neutral,selection:null}]]);
  for(const {best,choices} of assessments){
    const next=new Map();
    for(const choice of choices){
      const fullDelta=choice.metrics.fullSheets-best.metrics.fullSheets,purchaseDelta=Math.max(0,choice.metrics.newSheets-best.metrics.newSheets);
      const score=workshopChoiceScore(choice);
      for(const state of states.values()){
        const extraSheets=state.extraSheets+fullDelta,extraPurchases=state.extraPurchases+purchaseDelta;
        if(extraSheets>ceiling||extraPurchases>ceiling)continue;
        const key=`${extraSheets}/${extraPurchases}`,combined=score.map((value,index)=>value+state.score[index]),previous=next.get(key);
        if(!previous||lowerScore(combined,previous.score))next.set(key,{extraSheets,extraPurchases,score:combined,selection:{choice,previous:state.selection}});
      }
    }
    states=next;
  }
  const ranked=[...states.values()].sort((a,b)=>{
    const sa=[...a.score,a.extraSheets,a.extraPurchases],sb=[...b.score,b.extraSheets,b.extraPurchases];
    return lowerScore(sa,sb)?-1:lowerScore(sb,sa)?1:0;
  });
  const cost=state=>Math.max(state.extraSheets,state.extraPurchases);
  const selection=state=>{
    const values=[];
    for(let entry=state.selection;entry;entry=entry.previous)values.push(entry.choice);
    return values.reverse();
  };
  const chosen=ranked.find(state=>cost(state)<=budget);
  const alternate=ranked.find(state=>cost(state)>budget&&lowerScore(state.score,chosen.score));
  const selected=selection(chosen);
  for(const [index,{group,assessment,baselineId}] of assessments.entries())applyCuttingChoice(group,selected[index],assessment,baselineId,layoutVersion);
  return {workshopExtraSheets:budget,materialAlternative:allMetrics(assessments.map(row=>row.materialBest),'material'),
    workshopAlternative:alternate?{...allMetrics(selection(alternate),'workshop'),extraSheets:cost(alternate)}:null};
}

function grainGroupError(group,code,detail,errors){
  const reason=`${group.name}: ${detail}`;
  group.status='invalid';
  group.reason=reason;
  errors.push({field:'grainGroups',groupId:group.id,code,reason});
}
function prepareGrainGroups(requested,included,report,module,errors){
  if(!Array.isArray(requested)||!requested.length)return [];
  const parts=new Map(),keyCount=new Map(),idCount=new Map();
  const scopeKeys=new Set((sourceParts(report,module)||[]).map(cuttingPartKey));
  const modelKeys=new Set((report.parts||[]).map(cuttingPartKey));
  for(const material of included)for(const part of material.parts){
    const key=cuttingPartKey(part);
    parts.set(key,parts.has(key)?null:material.key);
  }
  const groups=requested.map((value,index)=>({
    id:clean(value?.id)||`grain-${index+1}`,name:clean(value?.name)||`Группа текстуры ${index+1}`,
    axis:value?.axis??'x',partKeys:Array.isArray(value?.partKeys)?value.partKeys.slice():[],status:'pending',
    ...(value?.layout==='grid'?{layout:'grid',cells:Array.isArray(value.cells)?value.cells.map(cell=>cell&&{
      partKey:cell.partKey,x:cell.x,y:cell.y,rotation:cell.rotation,
    }):[]}:{}),
  })).filter(group=>!module||!group.partKeys.length||group.partKeys.some(key=>scopeKeys.has(key)||!modelKeys.has(key)));
  for(const group of groups){
    idCount.set(group.id,(idCount.get(group.id)||0)+1);
    for(const key of group.partKeys)keyCount.set(key,(keyCount.get(key)||0)+1);
  }
  for(const group of groups){
    const {axis,partKeys}=group,materials=new Set(partKeys.map(key=>parts.get(key)));
    if(!['x','y'].includes(axis))grainGroupError(group,'grain-group-axis','выберите направление расположения группы.',errors);
    else if(partKeys.length<2)grainGroupError(group,'grain-group-count','выберите не менее двух деталей.',errors);
    else if(idCount.get(group.id)>1||partKeys.some(key=>keyCount.get(key)>1))grainGroupError(group,'grain-group-duplicate','одна деталь может входить только в одну группу и встречаться в ней один раз.',errors);
    else if(materials.has(undefined)||materials.has(null))grainGroupError(group,'grain-group-part','некоторые детали отсутствуют в выбранной области, исключены из раскроя или неоднозначно определены. Проверьте состав группы.',errors);
    else if(materials.size!==1)grainGroupError(group,'grain-group-material','для непрерывного рисунка выберите детали одного материала и толщины.',errors);
    else if(group.layout==='grid'&&!validGrainGridCells(group.cells,partKeys))grainGroupError(group,'grain-group-layout','не удалось восстановить расположение всех выбранных деталей в модели.',errors);
    else group.materialKey=materials.values().next().value;
  }
  return groups;
}
function gridVariants(material,group,members,errors){
  const byKey=new Map(group.cells.map(cell=>[cell.partKey,cell]));
  const items=members.map((item,index)=>({item,partKey:group.partKeys[index]}));
  if(items.some(({item,partKey})=>{
    const axis=item.grain.axis;
    const projected=byKey.get(partKey).rotation%180===90?(axis==='x'?'y':'x'):axis;
    return axis&&projected!==group.axis;
  })){
    grainGroupError(group,'grain-group-direction','в выбранном расположении у деталей разные направления текстуры.',errors);
    return null;
  }
  const {kerf,origin}=material.sheet,variants=compileGrainGrid(items,group.cells,group.axis,kerf,origin);
  if(!variants){
    grainGroupError(group,'grain-group-layout','выбранное расположение нельзя разделить прямыми сквозными пропилами. Проверьте пересечения или разбейте детали на несколько групп.',errors);
    return null;
  }
  return variants;
}
function arrangeGrainGroups(material,items,groups,errors){
  const {kerf,grainAxis}=material.sheet;
  const usable=material.stock.map(usableStock),itemsByKey=new Map(items.map(item=>[cuttingPartKey(item.part),item]));
  const rejectedByKey=new Map(material.unplaced.map(row=>[cuttingPartKey(row.part),row]));
  const strips=[];
  for(const group of groups.filter(group=>group.status==='pending'&&group.materialKey===material.key)){
    const members=group.partKeys.map(key=>itemsByKey.get(key));
    const problems=[];
    let hasRejectedBlank=false;
    for(const [index,item] of members.entries()){
      if(item&&(!item.grain.known||item.grain.axis))continue;
      const rejected=rejectedByKey.get(group.partKeys[index]);
      const part=item?.part??rejected?.part;
      const position=cuttingPartNumber(part),label=[position,part?.name].filter(Boolean).join(' · ')||'Деталь';
      let reason;
      if(!item){
        hasRejectedBlank=true;
        reason=rejected?.reason||'Размер заготовки не рассчитан.';
        const prefix=(position||part?.name)+': ';
        if(reason.startsWith(prefix))reason=reason.slice(prefix.length);
      }else{
        const angle=(item.grain.angle*180/Math.PI).toLocaleString('ru',{maximumFractionDigits:3});
        reason=`Наклонное направление текстуры (${angle}°). Для непрерывного рисунка нужна текстура вдоль стороны детали.`;
      }
      problems.push(`${label} — ${reason}`);
    }
    if(problems.length){
      grainGroupError(group,hasRejectedBlank?'grain-group-blank':'grain-group-direction',problems.join(' '),errors);
      continue;
    }
    const along=group.axis==='x'?'width':'height',across=group.axis==='x'?'height':'width';
    const variants=group.layout==='grid'?gridVariants(material,group,members,errors):Object.fromEntries(['x','y'].map(axis=>{
      const membersInStock=members.map(item=>{
        const rotation=item.grain.axis&&item.grain.axis!==axis?90:0;
        return {item,rotation,width:rotation===90?item.height:item.width,height:rotation===90?item.width:item.height};
      });
      return [axis,{
        [along]:membersInStock.reduce((sum,item)=>sum+item[along],0)+kerf*(membersInStock.length-1),
        [across]:membersInStock.reduce((max,item)=>Math.max(max,item[across]),0),
        members:membersInStock
      }];
    }));
    if(!variants)continue;
    const {width,height}=variants[grainAxis],dimensions={width,height};
    const fitting=material.stock.filter((stock,index)=>fit(usable[index],variants[stock.grainAxis].width,variants[stock.grainAxis].height));
    if(!fitting.length){
      const reason=group.layout==='grid'
        ?`группа ${sizeLabel(dimensions.width,dimensions.height)} с пропилами не помещается целиком на выбранные листы после обрезки и учёта текстуры.`
        :`полоса ${sizeLabel(dimensions.width,dimensions.height)} с пропилами не помещается на ${usable.length===1?'лист '+sizeLabel(usable[0].width,usable[0].height):'доступные листы'} после обрезки. Выберите подходящий лист или измените направление расположения группы.`;
      grainGroupError(group,'grain-group-oversize',reason,errors);
      continue;
    }
    if(group.layout==='grid'&&(material.machine.maxCutLength||material.machine.minStripWidth)){
      let canCut=false;
      for(const axis of new Set(fitting.map(stock=>stock.grainAxis))){
        const variant=variants[axis],blank={x:0,y:0,id:'grid',width:variant.width,height:variant.height};
        for(const tree of [variant.tree,variant.alternateTree]){
          const sheet={cuts:[]};
          placeGrainGrid(sheet,{...group,...variant,tree},blank,kerf,[],false);
          if(!sheet.cuts.every(cut=>cutFitsMachine(material.machine,cut)))continue;
          variant.tree=tree;canCut=true;break;
        }
      }
      if(!canCut){
        grainGroupError(group,'grain-group-machine','группа превышает ограничение длины реза или ширины удерживаемой полосы.',errors);
        continue;
      }
    }
    group.status='placed';
    strips.push({...dimensions,part:members[0].part,index:members[0].index,grain:{axis:null},strip:{...group,variants}});
  }
  const groupedKeys=new Map(groups.flatMap(group=>group.partKeys.map(key=>[key,group])));
  const ordinary=items.filter(item=>{
    const group=groupedKeys.get(cuttingPartKey(item.part));
    if(group?.status==='invalid')material.unplaced.push({part:item.part,code:'grain-group',reason:group.reason,width:item.width,height:item.height,grain:item.grain});
    return !group;
  });
  return [...strips,...ordinary];
}

const cutDirections=new Set(['auto','length','width']);
const cutStripOrders=new Set(['none','wide-first','narrow-first','wide-middle','narrow-middle']);
const cutPartOrders=new Set(['wide-first','narrow-first']);
export const MAX_CUTTING_PARTS=10000;
function batchCopies(items,quantity,copy){
  if(quantity===1)return items;
  const physical=[];
  for(let copyNumber=1;copyNumber<=quantity;copyNumber++)for(const item of items)physical.push(copy(item,copyNumber));
  return physical;
}
function batchItems(items,quantity){
  const withCopy=(item,copyNumber)=>({...item,copyNumber});
  return batchCopies(items,quantity,(item,copyNumber)=>({...withCopy(item,copyNumber),...(item.strip?{
    strip:{...item.strip,variants:Object.fromEntries(Object.entries(item.strip.variants).map(([axis,variant])=>[axis,{
      ...variant,members:variant.members.map(member=>({...member,item:withCopy(member.item,copyNumber)}))
    }]))}
  }:{})}));
}
function stockUsage(sheets){
  const rows=new Map();
  for(const sheet of sheets){
    const stock=sheet.sourceStock??sheet.stock;
    const {id,kind,length,width,trim,grainAxis}=stock;
    if(!rows.has(id))rows.set(id,{id,kind,length,width,trim,grainAxis,quantity:0});
    rows.get(id).quantity++;
  }
  return [...rows.values()];
}

/** report.parts contains one entry per physical instance; no deduplication by id. */
export function createCuttingPlan(report,{module=null,materials={},kerf=4,trim=10,origin='top-left',layoutVersion=5,edgeSettingsMode='manual',subtractEdges=false,jointing=false,jointingAllowance=null,parts={},optimization='balanced',workshopExtraSheets=0,grainGroups:requestedGrainGroups=[],quantity=1,direction='auto',stripOrder='none',partOrder='none',minStripWidth=0,maxCutLength=0}={}){
  const input=cuttingMaterials(report,module),settingErrors=[],warnings=[];
  origin=origin==='top-right'?'top-right':'top-left';
  layoutVersion=[1,2,3,4].includes(layoutVersion)?layoutVersion:5;
  optimization=optimizationPriority(optimization);
  const workshop=optimization==='workshop',workshopAssessments=[];
  workshopExtraSheets=workshop?settingNumber(workshopExtraSheets):0;
  if(!Number.isSafeInteger(workshopExtraSheets)||workshopExtraSheets<0||workshopExtraSheets>MAX_WORKSHOP_EXTRA_SHEETS){
    settingErrors.push({field:'workshopExtraSheets',reason:'Укажите целое число дополнительных листов от 0 до '+MAX_WORKSHOP_EXTRA_SHEETS+'.'});
    workshopExtraSheets=0;
  }
  direction=cutDirections.has(direction)?direction:'auto';
  stripOrder=cutStripOrders.has(stripOrder)?stripOrder:'none';
  partOrder=layoutVersion>=4&&cutPartOrders.has(partOrder)?partOrder:'none';
  const partOrderSetting=partOrder==='none'?{}:{partOrder};
  quantity=settingNumber(quantity);
  const sourceCount=(sourceParts(report,module)||[]).length;
  const machine={minStripWidth:minStripWidth==null?0:settingNumber(minStripWidth),maxCutLength:maxCutLength==null?0:settingNumber(maxCutLength)};
  for(const [field,value] of Object.entries(machine))if(!Number.isFinite(value)||value<0||value>100000){
    const label=field==='minStripWidth'?'Минимальная ширина удерживаемой полосы':'Максимальная длина реза';
    settingErrors.push({field,reason:label+' должна быть от 0 до 100 000 мм.'});
  }
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>MAX_CUTTING_PARTS||sourceCount*quantity>MAX_CUTTING_PARTS){
    settingErrors.push({field:'quantity',reason:'Укажите целое количество изделий, чтобы в расчёте было не более '+MAX_CUTTING_PARTS.toLocaleString('ru-RU')+' деталей.'});
    quantity=1;
  }
  const included=input.materials.filter(material=>storedSetting(materials,material.key)?.included!==false);
  const excludedMaterials=input.materials.filter(material=>storedSetting(materials,material.key)?.included===false);
  const excluded=[...input.excluded,...excludedMaterials.flatMap(material=>material.parts.map(part=>({part,code:'material-excluded',reason:'Материал исключён из раскроя'})))];
  const grainGroups=prepareGrainGroups(requestedGrainGroups,included,report,module,settingErrors);
  const groupedPartKeys=new Set(grainGroups.flatMap(group=>group.partKeys));
  kerf=settingNumber(kerf);trim=settingNumber(trim);
  if(included.length)for(const [field,value] of [['kerf',kerf],['trim',trim]])if(!Number.isFinite(value)||value<0)settingErrors.push({field,reason:field==='kerf'?'Пропил должен быть неотрицательным числом.':'Обрезка должна быть неотрицательным числом.'});
  subtractEdges=subtractEdges===true;jointing=jointing===true;
  const inheritedAllowance=jointingAllowance;
  jointingAllowance=jointing?settingNumber(jointingAllowance):null;
  const sizeSettings={subtractEdges,jointing,jointingAllowance,...(edgeSettingsMode==='model'?{edgeSettingsMode}:{})};
  const individuallyConfigured=included.flatMap(m=>m.parts).filter(part=>{const saved=storedSetting(parts,cuttingPartKey(part));return saved&&saved.signature===cuttingPartSignature(part)&&['subtractEdges','jointing','jointingAllowance','glueAllowance'].some(key=>Object.hasOwn(saved,key));}).length;
  const materialSizeOverrides=included.some(material=>typeof storedSetting(materials,material.key)?.subtractEdges==='boolean');
  const sizeModeLabel=edgeSettingsMode==='model'?documentLabel('Подрезка и прифуговка из БАЗИС с учётом ручных настроек'):individuallyConfigured||materialSizeOverrides?['Размер заготовки рассчитывается по настройкам материала и детали',individuallyConfigured?`Индивидуальных настроек деталей: ${individuallyConfigured}`:''].filter(Boolean).join('. '):[subtractEdges?'С вычетом толщины кромок':'По габаритам модели без вычета кромок',...(jointing?[`Прифуговка: +${jointingAllowance} мм на каждую кромимую сторону`]:[])].join('; ');
  const globalInvalid=settingErrors.some(error=>['kerf','trim','quantity','minStripWidth','maxCutLength','workshopExtraSheets'].includes(error.field));
  const groups=included.map(material=>{
    const configured=settingsFor(material,materials,kerf,trim,origin);settingErrors.push(...configured.errors);
    const group={...material,sheet:configured.sheet,stock:configured.stock,sheets:[],unplaced:[],warnings:[],direction,stripOrder,...partOrderSetting,quantity,machine,stockUsage:[]};
    if(globalInvalid||configured.errors.length){
      group.unplaced=batchCopies(material.parts.map(part=>({part,code:'sheet-settings',reason:'Заполните корректные размеры листа и параметры раскроя.'})),quantity,(row,copyNumber)=>({...row,copyNumber}));
      for(const selected of grainGroups.filter(selected=>selected.status==='pending'&&selected.materialKey===group.key)){
        grainGroupError(selected,'grain-group-settings','заполните размеры листа и параметры раскроя.',settingErrors);
      }
      return group;
    }
    const items=[];
    material.parts.forEach((part,index)=>{
      const [width,height]=(part.drawing?.dimensions||part.dimensions),grain=cuttingGrain(part);
      const effective=cuttingPartSettings(part,{...sizeSettings,jointingAllowance:inheritedAllowance},parts,materials);
      const grouped=groupedPartKeys.has(cuttingPartKey(part)),respectGrain=grouped||effective.respectGrain;
      // The group validator reports diagonal grain and keeps all of its members together.
      if(respectGrain&&!grouped&&grain.known&&!grain.axis){group.unplaced.push({part,code:'grain-angle',reason:grain.reason,grain});return;}
      if(effective.jointing&&!effective.modelJointing&&(!positive(effective.jointingAllowance)||effective.jointingAllowance>100)){
        const reason=`${cuttingPartNumber(part)||part.name}: введите припуск на прифуговку больше 0 и не более 100 мм на каждую кромимую сторону.`;
        settingErrors.push({field:'jointingAllowance',partKey:cuttingPartKey(part),reason});group.unplaced.push({part,code:'sheet-settings',reason});return;
      }
      if(Object.hasOwn(effective,'glueAllowance')&&!validCuttingGlueAllowance(effective.glueAllowance)){
        const reason=`${cuttingPartNumber(part)||part.name}: введите припуск на склейку больше 0 и не более ${MAX_CUTTING_GLUE_ALLOWANCE} мм на сторону.`;
        settingErrors.push({field:'glueAllowance',partKey:cuttingPartKey(part),reason});group.unplaced.push({part,code:'sheet-settings',reason});return;
      }
      const adjusted=sizeAdjustment(part,width,height,effective);
      if(adjusted.error){group.unplaced.push({part,...adjusted.error,width,height,grain});return;}
      const rectangularEnvelope=irregular(part,width,height),partWarnings=[];
      if(!grain.known)partWarnings.push(respectGrain?grain.reason:'Направление текстуры в модели не задано; стрелка не показана.');
      else if(!grain.axis&&!respectGrain)partWarnings.push('Наклонное исходное направление текстуры не ограничивает поворот; осевая стрелка не показана.');
      if(rectangularEnvelope)partWarnings.push('Размещён прямоугольный габарит. Контур, вырезы и подрезки — по чертежу детали.');
      items.push({part,index,width:adjusted.adjustment.width,height:adjusted.adjustment.height,sizeAdjustment:adjusted.adjustment,individualSizeSettings:individuallyConfigured>0||materialSizeOverrides,grain,respectGrain,rectangularEnvelope,warnings:partWarnings});
    });
    items.sort((a,b)=>b.width*b.height-a.width*a.height||Math.max(b.width,b.height)-Math.max(a.width,a.height)||a.index-b.index);
    const packingItems=grainGroups.length?arrangeGrainGroups(group,items,grainGroups,settingErrors):items;
    group.unplaced=batchCopies(group.unplaced,quantity,(row,copyNumber)=>({...row,copyNumber}));
    const assessment=optimizedPlacement(group,batchItems(packingItems,quantity),optimization,Math.min(MAX_WORKSHOP_EXTRA_SHEETS,workshopExtraSheets+1),layoutVersion);
    if(assessment)workshopAssessments.push(assessment);
    let free=0,unknownLocked=0,unknownFree=0,envelopes=0;
    for(const item of items){
      if(!item.respectGrain)free++;
      if(!item.grain.known){if(item.respectGrain)unknownLocked++;else unknownFree++;}
      if(item.rectangularEnvelope)envelopes++;
    }
    if(free)group.warnings.push(`Направление текстуры не учитывается для ${free} из ${items.length} деталей. Для них разрешены повороты на 90°, а стрелки показывают фактическое направление после поворота.`);
    if(unknownLocked)group.warnings.push(`Деталей без заданного направления текстуры: ${unknownLocked}. Поворот запрещён, направление нужно сверить.`);
    if(unknownFree)group.warnings.push(`Деталей со свободным поворотом без заданного направления текстуры: ${unknownFree}. Стрелки для них не показаны.`);
    if(envelopes)group.warnings.push(`Прямоугольные габариты вместо фигурного контура: ${envelopes}.`);
    return group;
  });
  const workshopResults=workshop?selectWorkshopChoices(workshopAssessments,workshopExtraSheets,layoutVersion):null;
  if(included.length)warnings.push(`Приблизительный раскрой. ${sizeModeLabel}. Раскладка не гарантирует минимальное число листов.`);
  else if(excludedMaterials.length)warnings.push('Нет включённых материалов для раскроя. Снимите исключение материала в настройках, чтобы сформировать карты.');
  const sheetCount=groups.reduce((sum,g)=>sum+g.sheets.length,0),placedCount=groups.reduce((sum,g)=>sum+g.sheets.reduce((s,p)=>s+p.placements.length,0),0),unplaced=groups.flatMap(g=>g.unplaced);
  const baselineMetrics=cuttingPlanMetrics([]);for(const group of groups)if(group.optimization)for(const key of Object.keys(baselineMetrics))baselineMetrics[key]+=group.optimization.baseline[key];
  const optimizationResult={priority:optimization,candidates:groups.reduce((sum,g)=>sum+(g.optimization?.candidates||0),0),baseline:baselineMetrics,result:cuttingPlanMetrics(groups.flatMap(g=>g.sheets)),...workshopResults};
  const stock=groups.flatMap(group=>group.stockUsage.map(row=>({...row,material:group.material,materialKey:group.key,thickness:group.thickness})));
  const remnantCount=stock.filter(row=>row.kind==='remnant').reduce((sum,row)=>sum+row.quantity,0);
  const physicalExcluded=batchCopies(excluded,quantity,(row,copyNumber)=>({...row,copyNumber}));
  return {origin,layoutVersion,groups,grainGroups,excluded:physicalExcluded,unplaced,warnings,settingErrors,sizeSettings,sizeModeLabel,individuallyConfigured,optimization:optimizationResult,
    quantity,direction,stripOrder,...partOrderSetting,machine,stockUsage:stock,newSheetCount:sheetCount-remnantCount,remnantCount,sheetCount,placedCount,unplacedCount:unplaced.length,excludedCount:physicalExcluded.length,
    includedMaterialCount:included.length,excludedMaterialCount:excludedMaterials.length,intentionallyExcludedCount:(excluded.length-input.excluded.length)*quantity,
    totalPartCount:sourceCount*quantity,complete:settingErrors.length===0&&unplaced.length===0&&input.excluded.length===0};
}

// Shared cut geometry for recalculating the physical cuts after a manual edit.
export {recordCut,preparedSheet,finishSheet,cutFitsMachine,stockUsage};

export function nextCuttingStockId(rows, kind){
  const prefix=kind==='sheet'?'Л':'О';
  let number=1;
  while(rows.some(row=>row.id===prefix+number))number++;
  return prefix+number;
}
