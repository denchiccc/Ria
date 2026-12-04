import {documentLabel,documentMessage,documentCutoutName} from './document-locale.js';
import {TechnicalDocumentPages} from './document-technical-pages.js';
import {wrapDocumentText} from './document-pages.js';
import {isProductionPanel,collectGolaCuts} from './document-production-kinds.js';
import {isProfilePart} from './document-panel-kinds.js';
import {appendGolaPages} from './document-gola-pages.js';
import {collectFrameFacadeDrawings} from './document-frame-facades.js';
import {SIDES,projectPoint,viewSize,faceLoops,holeInView,holePoint,groovePoints,clipOperations,pocketEndOutline,pocketSectionTrace} from './drawing-data.js';
import {cutoutDimensionMask} from './document-cutout-annotations.js';
import {drawPocketSection} from './document-pocket-section.js';
import {drawingBands,bandsInView} from './drawing-bands.js';
import {machiningType,machiningBounds,machiningRadii,analyticMachiningArcs} from './drawing-machining.js';
import {mm} from './drawing-svg.js';
import {groupProductionRecords,partDrawingGroupTitle,partDrawingInstancePosition} from './part-identity.js';
import {orderPartDrawingRecords,partModuleLines} from './document-module-order.js';
import {generateProductionPartDocuments} from './document-production-part-pages.js';
import {createDocumentModelLocator,appendDocumentModelLocator,modelLocatorTargets} from './document-model-locator.js';
import {partProjection,placePartLabels,partTextWidth,partTextBox,machiningDatumGroups,boxesOverlap,segmentHitsBox,leaderSegmentsCross} from './part-annotations.js';
import {tagPartDimension} from './document-part-dimension-edits.js';

const ink='#303a34',muted='#68716c',pale='#aab3ad',EPS=.025;
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const finitePoint=(p,n=2)=>Array.isArray(p)&&p.length>=n&&p.slice(0,n).every(Number.isFinite);
const positive=n=>Number.isFinite(n)&&n>0;
const inside=(node,parent)=>{for(let n=node;n;n=n.parent)if(n===parent)return true;return false;};
const unique=list=>[...new Set(list.filter(Boolean))];
const numericKey=n=>Math.round(n*10000)/10000;
const pointText=p=>p.map(mm).join('; ');
const locatorRecords=new WeakMap();
function rememberLocatorRecord(page,record){const records=locatorRecords.get(page)||new Set();records.add(record);locatorRecords.set(page,records);}
function appendPartLocators(book,report){
  if(!book.pages.some(page=>locatorRecords.has(page)))return;
  const context=createDocumentModelLocator(report);
  for(const page of book.pages){const records=locatorRecords.get(page);if(!records)continue;const selections=[...records].map(record=>modelLocatorTargets(report,record));appendDocumentModelLocator(book,context,{page,targetNodes:selections.flatMap(item=>item.targetNodes),partNodes:selections.flatMap(item=>item.partNodes)});}
}
const sideLabel=side=>documentLabel(SIDES[side])||({angled:documentLabel('Наклонное'),internal:documentLabel('Внутри толщины')}[side])||documentLabel('Не определена');
const workshopSideLabel=side=>({left:documentLabel('Левый торец'),right:documentLabel('Правый торец'),bottom:documentLabel('Нижний торец'),top:documentLabel('Верхний торец')}[side]||sideLabel(side));
const rectPoints=(w,h)=>[[0,0],[w,0],[w,h],[0,h]];
const pathValid=points=>Array.isArray(points)&&points.length>1&&points.every(p=>finitePoint(p));
const sizeText=size=>size.map(mm).join(' × ')+documentLabel(' мм');
const datumText='Координаты таблиц — исходные XY каждой стороны. B зеркальна A; поворот эскиза не меняет координаты. Размеры в мм.';
const workshopFont=6.5;
const rotateBandSide=location=>({'Слева':'Сверху','Справа':'Снизу','Снизу':'Слева','Сверху':'Справа'}[location]||location);

/** Keep every source assignment, even when its contour cannot be read. Page
 * sides refer to the horizontally rotated sketch, not the source XY table. */
export function partBandRows(d,{rotation=d.dimensions?.[1]>d.dimensions?.[0]?90:0}={}){
  d={...d,contour:Array.isArray(d.contour)?d.contour:[]};
  const usable=d.dimensions?.length===3&&d.dimensions.every(positive),sourceBands=new Map((usable?bandsInView({...d,clipPlanes:[]},'A'):[]).map(b=>[b.label,b])),visible={A:new Map((usable?bandsInView(d,'A'):[]).map(b=>[b.label,b])),B:new Map((usable?bandsInView(d,'B'):[]).map(b=>[b.label,b]))};
  return (d.butts||[]).map((butt,i)=>{
    const key=`Кр${i+1}`,number=`КР${i+1}`,contour=Number.isInteger(butt.element)?d.contour?.[butt.element]:null,points=contour?.points;
    const known=pathValid(points),location=sourceBands.get(key)?.location||documentLabel('Сторона не прочитана');
    const partial=known&&['Слева','Справа','Снизу','Сверху'].includes(location)&&(()=>{const axis=['Слева','Справа'].includes(location)?1:0,range=points.map(p=>p[axis]);return Math.max(...range)-Math.min(...range)<d.dimensions[axis]-EPS;})();
    const source=partial?documentLabel('Часть: ')+documentLabel(location).toLowerCase():documentLabel(location);
    const drawn=side=>{const band=visible[side].get(key);if(!band)return known&&usable?documentLabel('Не видна после подрезки'):documentLabel('Сторона не прочитана');const sideName=documentLabel(rotation?rotateBandSide(band.location):band.location);return partial?documentLabel('Часть: ')+sideName.toLowerCase():sideName;};
    const a=known?points[0]:null,b=known?points.find(p=>Math.hypot(p[0]-a[0],p[1]-a[1])>EPS):null,figured=known&&(['arc','circle'].includes(contour.type)||b&&points.some(p=>Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))>EPS*Math.hypot(b[0]-a[0],b[1]-a[1])));
    const extent=known?documentMessage`Контур ${contour.id??butt.element}; XY A: ${pointText(points[0])} → ${pointText(points.at(-1))}${figured?documentLabel(' · фигурный участок'):''}`:documentLabel('Связь с контуром не прочитана; сторона не подставлена');
    return {number,source,displayA:drawn('A'),displayB:drawn('B'),material:clean(butt.material)||documentLabel('Материал не указан'),thickness:positive(butt.thickness)?mm(butt.thickness):documentLabel('Не указана'),extent,known};
  });
}

function normalizeDrawing(part){
  const source=part.drawing;
  const dimensions=(source?.dimensions||part.dimensions||[]).slice();
  const usable=dimensions.length===3&&dimensions.every(positive);
  const array=value=>Array.isArray(value)?value:[];
  const d={...(source||{}),dimensions,holes:array(source?.holes),grooves:array(source?.grooves),cutouts:array(source?.cutouts),contour:array(source?.contour),loops:array(source?.loops).filter(pathValid),sideOutline:array(source?.sideOutline),clipPlanes:array(source?.clipPlanes),butts:array(source?.butts),warnings:array(source?.warnings)};
  if(!usable||!source||source.error)return {drawing:d,usable:false,warnings:[...d.warnings,documentLabel('Геометрия или данные обработок не прочитаны. Отверстия и вырезы не восстановлены по внешнему виду.')]};
  const warnings=[...d.warnings];
  if(d.bent)warnings.push(documentLabel('Гнутая деталь: показана только исходная развёртка. Гибка и пространственная присадка требуют проверки по БАЗИС.'));
  if(!d.loops.some(loop=>pathValid(loop)))warnings.push(documentLabel('Внешний контур не прочитан. Пунктирный прямоугольник обозначает только габарит, а не форму детали.'));
  if(drawingBands(d).length!==d.butts.length)warnings.push(documentLabel('Часть кромок не привязана к прочитанному контуру; нераспознанные стороны не подставлены.'));
  return {drawing:d,usable:true,warnings};
}

function holeGroups(d,warnings){
  const groups=new Map();
  for(const [i,hole] of d.holes.entries()){
    const number=clean(hole.label)||`О${i+1}`;
    if(!finitePoint(hole.entry,3)||!positive(hole.diameter)||!positive(hole.depth)){
      warnings.push(documentMessage`${number}: неполные координаты, диаметр или глубина; геометрия отверстия не подставлена.`);
      groups.set('invalid:'+i,{kind:'unread',number,source:hole});continue;
    }
    // Only genuinely identical machining is drawn once. Opposite faces,
    // different depths, bores and directions remain distinct operations.
    const key=JSON.stringify([hole.side,hole.exitSide||'',...hole.entry.map(numericKey),...(hole.direction||[]).map(numericKey),numericKey(hole.diameter),numericKey(hole.depth),!!hole.through]);
    let group=groups.get(key);
    if(!group){group={...hole,kind:'hole',number,numbers:[],sources:[],notes:[],source:hole};groups.set(key,group);}
    group.numbers.push(number);group.sources.push(clean(hole.name));group.notes.push(...hole.uncertain||[]);
    if(hole.fastenerName)group.sources.push(clean(hole.fastenerName));
  }
  for(const group of groups.values())if(group.kind==='hole'){
    group.numbers=unique(group.numbers);group.sources=unique(group.sources);group.notes=unique(group.notes);
    const direction=group.direction;
    group.knownSide=Object.hasOwn(SIDES,group.side);
    const normalAxis=['A','B'].includes(group.side)?2:['left','right'].includes(group.side)?0:['top','bottom'].includes(group.side)?1:-1;
    group.axial=normalAxis>=0&&finitePoint(direction,3)&&Math.abs(direction[normalAxis])>1-1e-5&&direction.every((v,i)=>i===normalAxis||Math.abs(v)<1e-5);
    if(!group.axial||!group.knownSide)group.notes.push(documentLabel('Наклон или сторона входа не определены: показана точка входа, форма сверления в проекции не подставлена.'));
    if(group.through&&!finitePoint(group.exit,3))group.notes.push(documentLabel('Координаты выхода сверления не прочитаны; отверстие на обратной стороне не подставлено.'));
  }
  return [...groups.values()];
}

function boundsOffsets(points,size){
  if(!pathValid(points))return null;
  const box=machiningBounds(points);return {...box,left:box.x,rightOffset:size[0]-box.right,bottom:box.y,topOffset:size[1]-box.top};
}
const offsetText=b=>b?documentMessage`Л ${mm(b.left)}; П ${mm(b.rightOffset)}; Н ${mm(b.bottom)}; В ${mm(b.topOffset)}`:documentLabel('Координаты не прочитаны');
function circleData(op){
  if(op.circle&&finitePoint(op.circle.center)&&positive(op.circle.radius))return op.circle;
  if(op.type==='circle'&&finitePoint(op.c)&&positive(op.radius))return {center:op.c,radius:op.radius};
  return null;
}
function arcRadius(op){return analyticMachiningArcs({...op,kind:'contour'})[0]?.radius??null;}
function sourceRadii(op){const section=(Array.isArray(op.section)?op.section:[]).flatMap(e=>e?.type==='arc'?arcRadius(e)?[{...e,radius:arcRadius(e)}]:[]:e?.type==='circle'&&finitePoint(e.c)&&positive(e.radius)?[e]:[]);return machiningRadii({...op,section}).filter(positive);}

function operationRows(record){
  const {drawing:d,holes}=record,size=d.dimensions,rows=[];
  for(const hole of holes){
    if(hole.kind==='unread'){rows.push([hole.number,documentLabel('Отверстие'),'—',documentLabel('Нет полных исходных данных'),'—','—',documentLabel('См. исходный БАЗИС')]);continue;}
    const side=hole.knownSide?hole.side:'A',p=projectPoint(hole.entry,side,size),vs=viewSize(side,size);
    const params=`Ø${mm(hole.diameter)}; ${hole.through?documentLabel('сквозное'):documentMessage`гл. ${mm(hole.depth)}`}`;
    const leftRight=hole.knownSide?`${mm(p[0])} / ${mm(vs[0]-p[0])}`:'—',bottomTop=hole.knownSide?`${mm(p[1])} / ${mm(vs[1]-p[1])}`:'—';
    const notes=[...hole.sources,...hole.notes];
    if(hole.numbers.length>1)notes.unshift(documentLabel('Совпадающие записи: ')+hole.numbers.join(', '));
    if(!hole.axial||!hole.knownSide)notes.unshift(documentMessage`Вход XYZ: ${pointText(hole.entry)}; направление: ${finitePoint(hole.direction,3)?pointText(hole.direction):documentLabel('не прочитано')}`);
    rows.push([hole.number,documentLabel('Центр сверления'),sideLabel(hole.side),params,leftRight,bottomTop,unique(notes).join(' · ')]);
  }
  for(const [index,op] of d.grooves.entries()){
    const number=clean(op.label)||`П${index+1}`,b=boundsOffsets(op.points,size),circle=circleData(op);
    const section=Array.isArray(op.section)?op.section:[],radii=sourceRadii(op);
    const params=[circle?'Ø'+mm(circle.radius*2):b?`${mm(b.width)} × ${mm(b.height)}`:documentLabel('Габарит не прочитан'),positive(op.depth)?documentLabel('гл. ')+mm(op.depth):documentLabel('глубина не прочитана'),positive(op.width)?documentLabel('шир. ')+mm(op.width):'',...radii.map(r=>'R'+mm(r))].filter(Boolean).join('; ');
    const notes=[clean(op.name),...(op.uncertain||[]),b?documentMessage`Начало габарита в A: X ${mm(b.x)}; Y ${mm(b.y)}. ${offsetText(b)}`:''].filter(Boolean);
    if(section.length)notes.push(documentLabel('Профиль: ')+section.map(e=>e.type==='line'&&finitePoint(e.a)&&finitePoint(e.b)?documentMessage`отр. ${mm(Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]))}`:arcRadius(e)?`R${mm(arcRadius(e))}`:e.type==='circle'&&positive(e.radius)?`Ø${mm(e.radius*2)}`:documentLabel('непрочитанный участок')).join('; '));
    rows.push([number,machiningType(op),unique(op.sides||[op.side]).map(sideLabel).join(', ')||documentLabel('Не определена'),params,b?`${mm(b.left)} / ${mm(b.rightOffset)}`:'—',b?`${mm(b.bottom)} / ${mm(b.topOffset)}`:'—',notes.join(' · ')]);
  }
  for(const [index,op] of d.cutouts.entries()){
    if(record.hiddenCutoutDimensions?.has(op))continue;
    const number=clean(op.label)||`В${index+1}`,b=boundsOffsets(op.points,size),circle=circleData(op);
    const params=[circle?'Ø'+mm(circle.radius*2):b?`${mm(b.width)} × ${mm(b.height)}`:documentLabel('Габарит не прочитан'),op.through===true?documentLabel('насквозь'):positive(op.depth)?documentLabel('гл. ')+mm(op.depth):documentLabel('глубина не прочитана'),...sourceRadii(op).map(r=>'R'+mm(r))].join('; ');
    const notes=[clean(documentCutoutName(op)),...(op.uncertain||[]),b?documentMessage`Начало габарита в A: X ${mm(b.x)}; Y ${mm(b.y)}.`:''];
    if(circle)notes.push(documentMessage`Центр X ${mm(circle.center[0])}; Y ${mm(circle.center[1])}`);
    if(op.segments?.length)notes.push(documentLabel('Контур: ')+op.segments.map(e=>e.type==='line'&&finitePoint(e.a)&&finitePoint(e.b)?mm(Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])):arcRadius(e)?'R'+mm(arcRadius(e)):e.type==='circle'&&positive(e.radius)?'Ø'+mm(e.radius*2):documentLabel('см. контур')).join('; '));
    if(op.sourceKind==='edge-contour')notes.push(documentLabel('Открытый вырез с края: замыкающая линия габарита не является линией реза.'));
    rows.push([number,documentLabel('Вырез'),op.through===true?'A / B':sideLabel(op.side),params,b?`${mm(b.left)} / ${mm(b.rightOffset)}`:'—',b?`${mm(b.bottom)} / ${mm(b.topOffset)}`:'—',notes.filter(Boolean).join(' · ')]);
  }
  // Preserve analytic source radii and all nontrivial contour endpoints. A
  // circle is never fitted to sampled points, and a polygon is never a radius.
  const nontrivial=d.contour.length!==4||d.contour.some(e=>e.type!=='line'||finitePoint(e.a)&&finitePoint(e.b)&&Math.abs(e.a[0]-e.b[0])>EPS&&Math.abs(e.a[1]-e.b[1])>EPS);
  for(const [index,op] of d.contour.entries()){
    if(record.hiddenCutoutDimensions?.has(op)||!nontrivial&&op.type==='line')continue;
    const number=clean(op.label)||`К${index+1}`,radius=arcRadius(op),circle=circleData(op);
    if(radius||circle){const center=circle?.center||op.c,params=circle?'Ø'+mm(circle.radius*2):'R'+mm(radius);rows.push([number,circle?documentLabel('Окружность контура'):documentLabel('Дуга контура'),'A',params,`${mm(center[0])} / ${mm(size[0]-center[0])}`,`${mm(center[1])} / ${mm(size[1]-center[1])}`,documentMessage`Центр: ${pointText(center)}${finitePoint(op.a)&&finitePoint(op.b)?documentMessage`; от ${pointText(op.a)} до ${pointText(op.b)}`:''}`]);}
    else if(op.type==='line'&&finitePoint(op.a)&&finitePoint(op.b))rows.push([number,documentLabel('Отрезок контура'),'A',documentLabel('Длина ')+mm(Math.hypot(op.b[0]-op.a[0],op.b[1]-op.a[1])),'—','—',documentMessage`Начало X;Y: ${pointText(op.a)}; конец: ${pointText(op.b)}`]);
    else rows.push([number,documentLabel('Контур'),'A',documentLabel('Нет аналитических данных'),'—','—',documentLabel('Форма показана по сохранённым точкам; радиус не подставлен.')]);
  }
  for(const [index,p] of d.clipPlanes.entries())if([p.x,p.y,p.z,p.d].every(Number.isFinite))rows.push([`С${index+1}`,documentLabel('Подрезка плоскостью'),'A / B',documentMessage`Нормаль ${pointText([p.x,p.y,p.z])}`,'—','—',documentMessage`Плоскость: ${mm(p.x)}X + ${mm(p.y)}Y + ${mm(p.z)}Z + ${mm(p.d)} = 0. Геометрия сторон показана после подрезки.`]);
  for(const band of partBandRows(d))rows.push([band.number,documentLabel('Кромка'),documentMessage`Эскиз A: ${band.displayA}; B: ${band.displayB}`,band.thickness===documentLabel('Не указана')?documentLabel('Толщина не указана'):documentLabel('Толщ. ')+band.thickness,'—','—',documentMessage`${band.material}. Исходная A: ${band.source}. ${band.extent}`]);
  return rows;
}

const drawingOperations=['holes','grooves','cutouts','clipPlanes'];
const hasMachining=drawing=>drawingOperations.some(key=>Array.isArray(drawing?.[key])&&drawing[key].length>0);

function machiningMayBePresent(part){
  const drawing=part.drawing;
  return hasMachining(drawing)||!drawing||!!drawing.error||drawing.warnings?.length>0
    ||drawingOperations.some(key=>!Array.isArray(drawing[key]));
}

function frameHasMachining(frame){
  if(frame.holes?.length||frame.hingeCenters?.length)return true;
  if(!Array.isArray(frame.holes)||frame.warnings?.some(warning=>/отверсти\p{L}*.+(?:не показан|не прочитан|за пределами)|сверлени\p{L}*.+не прочитан/iu.test(warning)))return true;
  return (frame.parts||[]).some(part=>hasMachining(part.drawing)||!isProfilePart(part)&&machiningMayBePresent(part));
}

/** Keep frame members together as an assembled unit. Filter only a proven
 * absence of operations; contour edges and banding are not machining. */
export function collectPartDrawingRecords(report,{module='all',onlyMachined=false,mergeIdentical=true,showCutoutDimensions=true}={}){
  const selected=p=>module==='all'||!module||(p.module?.number||p.moduleNumber)===module;
  const frames=(Array.isArray(report.frameFacades)?report.frameFacades:report.root?collectFrameFacadeDrawings(report):[]).filter(f=>module==='all'||!module||f.moduleNumber===module);
  const frameParts=new Set(frames.flatMap(f=>f.parts||[]));
  const panels=(report.parts||[]).filter(p=>selected(p)&&!frameParts.has(p)&&!frames.some(f=>f.node&&inside(p.node,f.node))
    &&(isProductionPanel(p)?!onlyMachined||machiningMayBePresent(p):onlyMachined&&isProfilePart(p)&&hasMachining(p.drawing)));
  const records=panels.map(part=>{
    const {drawing,usable,warnings}=normalizeDrawing(part),holes=usable?holeGroups(drawing,warnings):[];
    if(onlyMachined&&usable&&!hasMachining(part.drawing)&&drawingOperations.some(key=>!Array.isArray(part.drawing[key])))warnings.push(documentLabel('Данные обработок неполные. Проверьте исходную модель.'));
    const record={kind:'panel',part,number:part.displayNumber||part.number||documentLabel('Деталь'),name:clean(part.name)||documentLabel('Деталь'),material:clean(part.material)||documentLabel('Материал не указан'),moduleNumber:part.module?.number||part.moduleNumber||'',drawing,usable,holes,warnings:unique(warnings)};
    if(showCutoutDimensions===false)record.hiddenCutoutDimensions=cutoutDimensionMask(drawing);
    record.rows=usable?operationRows(record):[];
    record.sides=['A'];
    if(usable){
      if(holes.some(h=>h.kind==='hole'&&(h.side==='B'||h.through&&h.exitSide==='B'&&finitePoint(h.exit,3)))||drawing.grooves.some(g=>g.sides?.includes('B'))||drawing.clipPlanes.length)record.sides.push('B');
      for(const side of ['left','right','bottom','top'])if(holes.some(h=>h.kind==='hole'&&(h.side===side||h.through&&h.exitSide===side&&finitePoint(h.exit,3)))||drawing.grooves.some(g=>pathValid(g.points)&&finitePoint(g.z)&&groovePoints(g,side,drawing.dimensions).length))record.sides.push(side);
      const pocketEnds=Object.keys(drawing.pocketSection?.ends||{}).filter(side=>drawing.pocketSection.ends[side].length);
      if(pocketEnds.length&&!pocketEnds.some(side=>record.sides.includes(side)))record.sides.push(pocketEnds[0]);
      for(const h of holes)if(h.kind==='hole')record.warnings.push(...h.notes);
    }
    record.warnings=unique(record.warnings);return record;
  });
  const frameRecords=frames.filter(frame=>!onlyMachined||frameHasMachining(frame)).map(frame=>({kind:'frame',frame,number:frame.displayNumber||frame.number,name:frame.name,material:frame.material,moduleNumber:frame.moduleNumber,rows:[],warnings:frame.warnings||[]}));
  const ordered=orderPartDrawingRecords(report,[...records,...frameRecords]);
  return orderPartDrawingRecords(report,groupProductionRecords(ordered,{mergeIdentical}));
}

function path(book,points,{closed=false,color=ink,width=.5,dash=false}={}){
  if(!pathValid(points))return;
  for(let i=1;i<points.length;i++)book.line(...points[i-1],...points[i],color,width,dash);
  if(closed&&points.length>2&&Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])>.001)book.line(...points.at(-1),...points[0],color,width,dash);
}
function circle(book,p,r,color=ink,width=.45,dash=false){if(!(r>0&&Number.isFinite(r)))return;path(book,Array.from({length:41},(_,i)=>[p[0]+Math.cos(i*Math.PI/20)*r,p[1]+Math.sin(i*Math.PI/20)*r]),{color,width,dash});}
function cross(book,p,color=muted,r=3){book.line(p[0]-r,p[1],p[0]+r,p[1],color,.3);book.line(p[0],p[1]-r,p[0],p[1]+r,color,.3);}
const widthOf=partTextWidth;
function dimensions(book,{left,right,top,bottom},[w,h],{outer=55,side,record}={}){
  const start=book.current.items.length;
  // This outer gutter belongs only to the vertical dimension. Operation
  // callouts occupy their own inner gutter, never the thickness label's box.
  const y=bottom+11,x=left-outer,color=muted;
  for(const px of [left,right]){book.line(px,bottom+1,px,y+3,color,.3);book.line(px-2,y+2,px+2,y-2,color,.3);}
  book.line(left,y,right,y,color,.3);book.text(mm(w),(left+right)/2-widthOf(mm(w),7)/2,y+10,7,false,ink);
  tagPartDimension(book,start,side,[record,side,'width',start]);
  const vertical=book.current.items.length;
  for(const py of [top,bottom]){book.line(left-1,py,x-3,py,color,.3);book.line(x-2,py+2,x+2,py-2,color,.3);}
  book.line(x,top,x,bottom,color,.3);book.text(mm(h),x-4,(top+bottom)/2+widthOf(mm(h),7)/2,7,false,ink,{angle:90});
  tagPartDimension(book,vertical,side,[record,side,'height',start]);
  for(const item of book.current.items.slice(start))if(item.kind==='line')item.annotationKind='dimension';
}

// Labels live in two separate gutters outside the part. Their monotone vertical
// order prevents crossing leaders; coincident operations share one target.
function leaders(book,markers,projection,cell,items,options){
  const result=placePartLabels(markers,projection,cell,{items,size:workshopFont,maxWidth:35,...options});
  for(const placed of result.placed){for(const [a,b] of placed.segments||[placed.line]){book.line(...a,...b,pale,.25);Object.assign(book.current.items.at(-1),{annotationKind:'leader',leaderTarget:placed.point,leaderId:placed.full});}for(const i of placed.items||[placed.item]){book.text(i.text,i.x,i.y,i.size,true,ink);Object.assign(book.current.items.at(-1),{annotationKind:'callout-label',leaderId:placed.full});}}
  return result;
}

function contains(p,loops){let filled=false;for(const loop of loops){let inside=false;for(let i=0,j=loop.length-1;i<loop.length;j=i++){const a=loop[i],b=loop[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}if(inside)filled=!filled;}return filled;}
/** Translate whole source segments by a constant normal. Averaging corner
 * tangents per vertex tilted long straight edges. No connector is invented
 * between offset segments; curved runs retain every source sample. */
export function partBandStrokes(points,loops){
  if(!pathValid(points))return [];
  const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),source=points.filter((p,i)=>!i||dist(p,points[i-1])>1e-7).map(p=>p.slice()),closed=source.length>2&&dist(source[0],source.at(-1))<1e-6;
  if(source.length<2)return [];
  // Only path endpoints are shortened. Trimming every arc sample would erase
  // a genuine curve, whose short source segments can be below the inset size.
  const trimStart=path=>{let amount=Math.min(3,path.slice(1).reduce((s,p,i)=>s+dist(path[i],p),0)*.1);while(path.length>1){const a=path[0],b=path[1],length=dist(a,b);if(length<=amount){amount-=length;path.shift();continue;}path[0]=a.map((v,i)=>v+(b[i]-v)*amount/length);break;}return path;};
  const prepared=closed?source:trimStart(trimStart(source).reverse()).reverse(),strokes=[];
  for(let i=1;i<prepared.length;i++){
    const a=prepared[i-1],b=prepared[i],dx=b[0]-a[0],dy=b[1]-a[1],length=dist(a,b);if(length<1e-7)continue;
    const middle=[(a[0]+b[0])/2,(a[1]+b[1])/2];let inward=[0,0];
    for(const inset of [2,1,.5]){let found=false;for(const sign of [1,-1]){const n=[-dy/length*inset*sign,dx/length*inset*sign];if(contains([middle[0]+n[0],middle[1]+n[1]],loops)){inward=n;found=true;break;}}if(found)break;}
    const translated=[a.map((v,j)=>v+inward[j]),b.map((v,j)=>v+inward[j])];
    strokes.push({points:translated,source:[a,b],inward});
  }
  return strokes;
}

function bandLabels(book,bands,cell,items,font=workshopFont){
  const labels=[],omitted=[],obstacles=items.slice(),inCell=box=>box.left>=cell.x+1&&box.right<=cell.x+cell.w-1&&box.top>=cell.y+23&&box.bottom<=cell.y+cell.h-3;
  for(const band of bands){
    const number=band.label.replace(/^Кр/,'КР'),runs=band.strokes.slice().sort((a,b)=>Math.hypot(b.points[1][0]-b.points[0][0],b.points[1][1]-b.points[0][1])-Math.hypot(a.points[1][0]-a.points[0][0],a.points[1][1]-a.points[0][1]));let placed;
    candidates:for(const run of runs){
      const [a,b]=run.points,vertical=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]),normal=run.inward,nLength=Math.hypot(...normal);if(!nLength)continue;
      // Labels use a very short horizontal/vertical tick adjacent to the real
      // band. The full edge assignment is always retained in the table.
      for(const fraction of [.5,.3,.7,.15,.85])for(const distance of [-8,9,-15,16]){
        const target=a.map((v,j)=>v+(b[j]-v)*fraction),direction=vertical?[Math.sign(normal[0]),0]:[0,Math.sign(normal[1])],anchor=target.map((v,j)=>v+direction[j]*distance),width=widthOf(number,font);
        const item={kind:'text',text:number,size:font,bold:true,x:vertical?(direction[0]*distance<0?anchor[0]-width-2:anchor[0]+2):anchor[0]-width/2,y:vertical?anchor[1]+font*.3:anchor[1]+(direction[1]*distance<0?-2:font)},box=partTextBox(item);
        const end=vertical?[direction[0]*distance<0?item.x+width+1:item.x-1,target[1]]:[target[0],direction[1]*distance<0?box.bottom+1:box.top-1],tick=[target,end];
        if(!inCell(box)||obstacles.some(i=>i.kind==='text'&&boxesOverlap(box,partTextBox(i))||i.kind==='line'&&(segmentHitsBox([[i.x1,i.y1],[i.x2,i.y2]],box)||i.annotationKind&&leaderSegmentsCross(tick,[[i.x1,i.y1],[i.x2,i.y2]],target)))||obstacles.filter(i=>i.kind==='text').some(i=>segmentHitsBox(tick,partTextBox(i))))continue;
        placed={item,box,target,end};break candidates;
      }
    }
    if(!placed){omitted.push(number);continue;}
    book.line(...placed.target,...placed.end,pale,.25);Object.assign(book.current.items.at(-1),{annotationKind:'band-label',leaderTarget:placed.target,leaderId:number});
    const i=placed.item;book.text(i.text,i.x,i.y,i.size,true,ink);Object.assign(book.current.items.at(-1),{annotationKind:'band-label',leaderId:number});labels.push({text:number,box:placed.box});obstacles.push(...book.current.items.slice(-2));
  }
  return {labels,omitted};
}
function compactBandLabels(book,record,side,bands,cell,items){
  const color='#36776d',font=7,labels=[],omitted=[],obstacles=items.slice(),inCell=box=>box.left>=cell.x+1&&box.right<=cell.x+cell.w-1&&box.top>=cell.y+9&&box.bottom<=cell.y+cell.h-3;
  for(const band of bands){
    const number=band.label.replace(/^Кр/,'КР'),full=number+(positive(band.thickness)?documentMessage` · ${mm(band.thickness)} мм`:''),runs=band.strokes.slice().sort((a,b)=>Math.hypot(...b.source[1].map((value,index)=>value-b.source[0][index]))-Math.hypot(...a.source[1].map((value,index)=>value-a.source[0][index])));let placed;
    candidates:for(const text of unique([full,number]))for(const run of runs){
      const [a,b]=run.source,length=Math.hypot(b[0]-a[0],b[1]-a[1]),nLength=Math.hypot(...run.inward);if(!nLength||length<3)continue;
      const normal=run.inward.map(value=>-value/nLength),tangent=[(b[0]-a[0])/length,(b[1]-a[1])/length],vertical=Math.abs(normal[0])>Math.abs(normal[1]);
      for(const layout of ['outside','near','along'])for(const fraction of [.5,.25,.75,.15,.85,.05,.95])for(const gap of [6,9,13]){
        if(layout==='along'&&!vertical)continue;
        const source=a.map((value,index)=>value+(b[index]-value)*fraction),markCenter=source.map((value,index)=>value+normal[index]*gap),half=Math.min(10,length*.18),mark=[markCenter.map((value,index)=>value-tangent[index]*half),markCenter.map((value,index)=>value+tangent[index]*half)],anchor=source.map((value,index)=>value+normal[index]*(gap+11)),width=widthOf(text,font);
        const item={kind:'text',text,size:font,bold:true,color,x:layout==='along'?source[0]+(normal[0]<0?-6:11):layout==='near'?(vertical?(normal[0]<0?source[0]-8-width:source[0]+8):source[0]+tangent[0]*(width/2+14)-width/2):vertical?(normal[0]<0?anchor[0]-width-2:anchor[0]+2):anchor[0]-width/2,y:layout==='along'?source[1]+tangent[1]*(width/2+13)+width/2:layout==='near'?(vertical?source[1]+tangent[1]*19+font*.3:source[1]+(normal[1]<0?-4:8)):vertical?anchor[1]+font*.3:anchor[1]+(normal[1]<0?-2:font),...(layout==='along'?{angle:90}:{})},box=partTextBox(item);
        const tip=source.map((value,index)=>value+normal[index]*2),end=layout==='along'?[source[0]+normal[0]*5,source[1]<box.top?box.top-1:box.bottom+1]:layout==='near'?(vertical?[normal[0]<0?box.right+1:box.left-1,(box.top+box.bottom)/2]:[source[0]<box.left?box.left-1:box.right+1,source[1]+normal[1]*5]):vertical?[normal[0]<0?box.right+1:box.left-1,tip[1]]:[tip[0],normal[1]<0?box.bottom+1:box.top-1],back=tip.map((value,index)=>value+normal[index]*3),elbows=layout==='along'?[end,[end[0],tip[1]],tip]:layout==='near'?(vertical?[end,[source[0]+normal[0]*5,end[1]],[source[0]+normal[0]*5,tip[1]],tip]:[end,[tip[0],end[1]],tip]):[end,tip],segments=[mark,...elbows.slice(1).map((point,index)=>[elbows[index],point]),...[-1,1].map(sign=>[tip,back.map((value,index)=>value+tangent[index]*sign*1.5)])];
        if(!inCell(box)||segments.flat().some(point=>point[0]<cell.x+1||point[0]>cell.x+cell.w-1||point[1]<cell.y+9||point[1]>cell.y+cell.h-3))continue;
        if(obstacles.some(obstacle=>obstacle.kind==='text'&&(boxesOverlap(box,partTextBox(obstacle))||segments.some(segment=>segmentHitsBox(segment,partTextBox(obstacle))))||obstacle.kind==='line'&&(segmentHitsBox([[obstacle.x1,obstacle.y1],[obstacle.x2,obstacle.y2]],box)||segments.some(segment=>leaderSegmentsCross(segment,[[obstacle.x1,obstacle.y1],[obstacle.x2,obstacle.y2]])))))continue;
        placed={number,item,box,source,normal,mark,segments,gap};break candidates;
      }
    }
    if(!placed){omitted.push(number);continue;}
    const start=book.current.items.length;
    for(const [index,segment]of placed.segments.entries()){book.line(...segment[0],...segment[1],color,.35);Object.assign(book.current.items.at(-1),{annotationKind:index===0?'band-mark':'band-arrow',bandNumber:number,bandSide:side,bandSource:placed.source,externalBand:true});}
    const item=placed.item;book.text(item.text,item.x,item.y,item.size,true,color,{angle:item.angle});Object.assign(book.current.items.at(-1),{annotationKind:'band-label',bandNumber:number,bandSide:side,externalBand:true});
    (book.current.externalBandMarks??=[]).push({partNumber:record.number,side,number,material:band.material,thickness:band.thickness??null,sourceTarget:placed.source,normal:placed.normal,mark:placed.mark,gap:placed.gap,label:item.text,labelBox:placed.box});
    labels.push({text:number,box:placed.box});obstacles.push(...book.current.items.slice(start));
  }
  return {labels,omitted};
}
// A crowded drilling grid can occupy every direct edge-label gutter. Keep its
// dimensions untouched and show the remaining band locations in a clean plan
// in unused space on that same sheet, rather than crossing a dimension chain.
function compactBandLocator(book,record,side,numbers,cell,items){
  const width=Math.min(190,cell.w*.45),height=Math.min(128,cell.h-35);if(width<140||height<85)return {labels:[],omitted:numbers};
  const candidates=[{x:cell.x+cell.w-width-2,y:cell.y+24,w:width,h:height},{x:cell.x+2,y:cell.y+24,w:width,h:height}];
  const inset=candidates.find(candidate=>{const box={left:candidate.x,right:candidate.x+candidate.w,top:candidate.y,bottom:candidate.y+candidate.h};return !items.some(item=>item.kind==='text'&&boxesOverlap(box,partTextBox(item))||item.kind==='line'&&segmentHitsBox([[item.x1,item.y1],[item.x2,item.y2]],box));});
  if(!inset)return {labels:[],omitted:numbers};
  const d=record.drawing,projection=partProjection(viewSize(side,d.dimensions),inset,{gutter:47,topSpace:29,bottomSpace:23}),xy=projection.project,loops=faceLoops(d,side).filter(pathValid).map(loop=>loop.map(xy)),start=book.current.items.length;
  book.text(documentMessage`Кромки · сторона ${side}`,inset.x,inset.y+8,7,true,muted);
  for(const loop of loops)path(book,loop,{closed:true,color:ink,width:.4});
  for(const item of book.current.items.slice(start))Object.assign(item,{annotationKind:'band-locator',partNumber:record.number,bandSide:side});
  const bands=bandsInView(d,side).filter(band=>numbers.includes(band.label.replace(/^Кр/,'КР'))).map(band=>({...band,strokes:band.paths.flatMap(points=>partBandStrokes(points.map(xy),loops))})),markStart=(book.current.externalBandMarks??[]).length,result=compactBandLabels(book,record,side,bands,inset,book.current.items.slice(0));
  for(const mark of(book.current.externalBandMarks??[]).slice(markStart))mark.locator=true;
  (book.current.partBandLocators??=[]).push({partNumber:record.number,side,rotation:projection.rotation,sourceSize:projection.sourceSize,displaySize:projection.displaySize,box:{left:projection.left,right:projection.right,top:projection.top,bottom:projection.bottom},numbers:result.labels.map(label=>label.text)});
  return result;
}
const xray=record=>record.viewMode==='xray';
const modeLabel=record=>xray(record)?documentLabel('Рентген'):documentLabel('Обычный вид');
const partTitle=(record,suffix='')=>`${record.number} · ${record.name} · ${modeLabel(record)}${suffix}`;
function tagPage(page,record){rememberLocatorRecord(page,record);Object.assign(page,{partNumber:record.number,partNumbers:record.numbers,quantity:record.quantity||1,identityComplete:record.identityComplete,viewMode:record.viewMode||'normal',primaryModule:record.primaryModule,moduleMemberships:record.moduleMemberships});if(page.productionTemplate)page.productionRecord=record;return page;}
const viewNormalAxis=side=>side==='A'||side==='B'?2:side==='left'||side==='right'?0:1;
const onViewPlane=(p,side,size)=>Math.abs(p[viewNormalAxis(side)]-({A:size[2],B:0,left:0,right:size[0],bottom:0,top:size[1]}[side]))<=EPS;
function clipPolygon(points,size){
  let result=points;
  for(const [axis,limit,greater] of [[0,0,true],[0,size[0],false],[1,0,true],[1,size[1],false]]){
    const input=result;result=[];if(!input.length)break;
    for(let i=0;i<input.length;i++){
      const a=input[i],b=input[(i+1)%input.length],inside=p=>greater?p[axis]>=limit-EPS:p[axis]<=limit+EPS,ia=inside(a),ib=inside(b);
      if(ia)result.push(a);if(ia!==ib){const f=(limit-a[axis])/(b[axis]-a[axis]);result.push(a.map((v,j)=>v+(b[j]-v)*f));}
    }
  }
  return result;
}
/** Exact orthogonal shadow of a source axial cylindrical bore, bounded by the
 * panel's recorded envelope. An edge bore projects as a barrel, never a face circle. */
export function partBoreProjection(hole,side,dimensions){
  if(!hole.axial||!hole.knownSide||!finitePoint(hole.entry,3)||!finitePoint(hole.direction,3)||!positive(hole.depth)||!positive(hole.diameter))return null;
  const axis=hole.direction.findIndex(value=>Math.abs(value)>1-1e-5);if(axis<0)return null;
  const a=hole.entry.slice(),b=hole.through&&finitePoint(hole.exit,3)?hole.exit.slice():a.map((v,i)=>v+(i===axis?Math.sign(hole.direction[i])*hole.depth:0));
  if(b.some((v,i)=>i!==axis&&Math.abs(v-a[i])>EPS)||Math.abs(b[axis]-a[axis])<=EPS)return null;
  let low=0,high=1;
  for(let i=0;i<3;i++){
    const delta=b[i]-a[i];if(Math.abs(delta)<1e-8){if(a[i]<-EPS||a[i]>dimensions[i]+EPS)return null;continue;}
    const p=(0-a[i])/delta,q=(dimensions[i]-a[i])/delta;low=Math.max(low,Math.min(p,q));high=Math.min(high,Math.max(p,q));
  }
  if(high-low<=1e-8)return null;
  const start=a.map((v,i)=>v+(b[i]-v)*low),end=a.map((v,i)=>v+(b[i]-v)*high),p=projectPoint(start,side,dimensions),q=projectPoint(end,side,dimensions),r=hole.diameter/2,size=viewSize(side,dimensions);
  const circular=axis===viewNormalAxis(side),points=circular?Array.from({length:40},(_,i)=>[p[0]+Math.cos(i*Math.PI/20)*r,p[1]+Math.sin(i*Math.PI/20)*r]):Math.abs(p[0]-q[0])>EPS?[[p[0],p[1]-r],[q[0],q[1]-r],[q[0],q[1]+r],[p[0],p[1]+r]]:[[p[0]-r,p[1]],[q[0]-r,q[1]],[q[0]+r,q[1]],[p[0]+r,p[1]]];
  const clipped=clipPolygon(points,size);if(!pathValid(clipped))return null;
  return {kind:circular?'circle':'barrel',points:clipped,center:p,axis:[p,q],entry:start,end};
}
const cutoutVisible=(op,side)=>op.through===true||op.side===side||op.sides?.includes(side);
function operationProjection(op,kind,side,dimensions,hidden=false){
  if(!pathValid(op.points))return [];
  if(side==='A'||side==='B'){
    if(!hidden&&(kind==='groove'?!op.sides?.includes(side):!cutoutVisible(op,side)))return [];
    return op.points.map(p=>projectPoint([...p,0],side,dimensions));
  }
  if(kind!=='groove'||!finitePoint(op.z))return [];
  if(!hidden)return groovePoints(op,side,dimensions);
  const points=op.points.flatMap(p=>op.z.map(z=>projectPoint([...p,z],side,dimensions))),b=machiningBounds(points);
  return clipPolygon(rectPoints(b.width,b.height).map(([u,v])=>[u+b.x,v+b.y]),viewSize(side,dimensions));
}
function machiningPath(book,record,side,number,points,{hidden=false,closed=true,kind='machining',...style}={}){
  const start=book.current.items.length;path(book,points,{closed,color:hidden?book.drawingStyle?.hiddenLineColor||muted:book.drawingStyle?.hiddenLineColor||muted,width:hidden?.35:.4,dash:hidden,...style});
  for(const item of book.current.items.slice(start))Object.assign(item,{machiningKind:kind,operationNumber:number,hiddenMachining:hidden});
  (book.current.machiningProjections??=[]).push({number,side,hidden,kind,viewMode:record.viewMode||'normal',points});
}
function manualPointLabels(book,targets,projection,cell,items,{allowDefault=true}={}){
  const groups=new Map(),placed=[],omitted=[],boxes=items.filter(i=>i.kind==='text').map(i=>partTextBox(i,1)),routes=[];
  const repeated=new Map();for(const t of targets)if(t.label&&t.label!==t.number){if(!repeated.has(t.label))repeated.set(t.label,[]);repeated.get(t.label).push(t);}
  const common=[...repeated.entries()].sort((a,b)=>b[1].length-a[1].length)[0];
  const defaultLabel=allowDefault&&common?.[1].length>=3?common[0]:null;let defaultTextItem;
  const pointKey=t=>t.point.map(numericKey).join(':'),mixedPoints=new Set();
  if(defaultLabel)for(const t of targets.filter(t=>t.label!==defaultLabel))mixedPoints.add(pointKey(t));
  if(defaultLabel){
    const sample=common[1][0],text=documentLabel('Входы без метки: ')+sample.description.replace(sample.number,defaultLabel);
    book.text(text,cell.x,cell.y+33,7.5,true,ink);defaultTextItem=book.current.items.at(-1);const box=partTextBox(defaultTextItem,1);boxes.push(box);
    placed.push({numbers:common[1].filter(t=>!mixedPoints.has(pointKey(t))).map(t=>t.number),point:null,box,item:book.current.items.at(-1),text,defaultLabel});
  }
  const allTargets=targets;targets=targets.filter(t=>t.label!==defaultLabel||mixedPoints.has(pointKey(t)));
  // A uniform physical row needs one series label. Its centre line visibly
  // touches every member; a mixed row or coaxial operation never qualifies.
  const runs=[];
  for(const axis of [0,1]){
    const aligned=new Map();for(const t of allTargets){const key=numericKey(t.point[axis]);if(!aligned.has(key))aligned.set(key,[]);aligned.get(key).push(t);}
    for(const run of aligned.values())if(run.length>=3&&run[0].label&&run[0].label!==defaultLabel&&run.every(t=>t.label===run[0].label))runs.push(run);
  }
  const grouped=new Set();
  for(const run of runs.sort((a,b)=>b.length-a.length)){
    if(run.some(t=>grouped.has(t.number)))continue;
    const points=run.map(t=>projection.project(t.point)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),point=points[0],text=run[0].label;
    book.line(...points[0],...points.at(-1),pale,.25,true);Object.assign(book.current.items.at(-1),{annotationKind:'series-axis',seriesNumbers:run.map(t=>t.number)});
    groups.set('series:'+run.map(t=>t.number).join(':'),{point,numbers:run.map(t=>t.number),labels:[text],seriesPoints:points});for(const t of run)grouped.add(t.number);
  }
  targets=targets.filter(t=>!grouped.has(t.number));
  for(const t of targets){const point=projection.project(t.point),key=point.map(numericKey).join(':');if(!groups.has(key))groups.set(key,{point,numbers:[],labels:[]});groups.get(key).numbers.push(t.number);groups.get(key).labels.push(t.label||t.number);}
  const inside={left:cell.x+2,right:cell.x+cell.w-2,top:cell.y+24,bottom:cell.y+cell.h-3};
  const dimensionLines=items.filter(i=>i.kind==='line'&&i.annotationKind==='dimension').map(i=>[[i.x1,i.y1],[i.x2,i.y2]]);
  for(const marker of groups.values()){
    const text=unique(marker.labels).join('/'),size=7.5,width=widthOf(text,size),candidates=[];
    for(const distance of [6,12,20,32,48,68,92])for(const dx of [-1,1])for(const dy of [-1,0,1])candidates.push({x:marker.point[0]+dx*distance-(dx<0?width:0),y:marker.point[1]+dy*distance+(dy>=0?size:0)});
    let match;
    for(const p of candidates){
      const item={kind:'text',text,size,...p},box=partTextBox(item,1);
      if(box.left<inside.left||box.right>inside.right||box.top<inside.top||box.bottom>inside.bottom||boxes.some(b=>boxesOverlap(box,b))||dimensionLines.some(line=>segmentHitsBox(line,box)))continue;
      const end=[p.x>marker.point[0]?box.left:box.right,(box.top+box.bottom)/2],elbow=[end[0],marker.point[1]],segments=[[marker.point,elbow],[elbow,end]];
      if(segments.some(segment=>boxes.some(box=>segmentHitsBox(segment,box))||routes.some(line=>leaderSegmentsCross(segment,line,marker.point))))continue;
      match={item,box,segments};break;
    }
    if(!match){omitted.push(marker);continue;}
    for(const [a,b]of match.segments)if(Math.hypot(b[0]-a[0],b[1]-a[1])>1){book.line(...a,...b,pale,.22);Object.assign(book.current.items.at(-1),{annotationKind:'leader',leaderTarget:marker.point,leaderId:text});routes.push([a,b]);}
    book.text(text,match.item.x,match.item.y,size,true,ink);Object.assign(book.current.items.at(-1),{annotationKind:'callout-label',leaderId:text});boxes.push(match.box);placed.push({...marker,box:match.box,item:match.item,text});
  }
  if(defaultLabel&&omitted.length){
    defaultTextItem.text=documentLabel('Обозначения сверлений — на увеличенном виде далее.');
    const index=placed.findIndex(p=>p.defaultLabel);if(index>=0){const [rule]=placed.splice(index,1);omitted.push({numbers:rule.numbers,point:null});}
  }
  return {placed,omitted};
}

/** A locator is a face-A plan, with exactly the same display rotation as the
 * large face sketch. Its dot identifies the zero end of the end-view ruler. */
export function partEndLocator(side,[width,height]){
  const rotation=height>width?90:0,display=point=>rotation?[point[1],width-point[0]]:point.slice(),size=rotation?[height,width]:[width,height];
  const edge=({left:[[0,height],[0,0]],right:[[width,0],[width,height]],bottom:[[width,0],[0,0]],top:[[0,height],[width,height]]})[side];
  if(!edge)return null;
  const points=edge.map(display),middle=points[0].map((value,index)=>(value+points[1][index])/2),normal=middle[0]===0?[-1,0]:middle[0]===size[0]?[1,0]:middle[1]===0?[0,-1]:[0,1];
  return {rotation,size,sourceEdge:edge,points,middle,normal,displaySide:normal[0]<0?'left':normal[0]>0?'right':normal[1]<0?'bottom':'top'};
}
function drawEndLocator(book,record,side,cell){
  const locator=partEndLocator(side,record.drawing.dimensions);if(!locator)return;
  const width=55,height=22,left=cell.x+cell.w-76,top=cell.y+20,ratio=Math.min(width/locator.size[0],height/locator.size[1]),w=locator.size[0]*ratio,h=locator.size[1]*ratio;
  const box={left:left+(width-w)/2,right:left+(width+w)/2,top:top+(height-h)/2,bottom:top+(height+h)/2},xy=point=>[box.left+point[0]*ratio,box.bottom-point[1]*ratio],color='#426b8e',start=book.current.items.length;
  path(book,rectPoints(...locator.size).map(xy),{closed:true,color:pale,width:.3});
  const edge=locator.points.map(xy);path(book,edge,{color,width:.7});circle(book,edge[0],1.2,color,.5);
  const target=xy(locator.middle),normal=[locator.normal[0],-locator.normal[1]],tail=target.map((value,index)=>value+normal[index]*8),tangent=[-normal[1],normal[0]],back=target.map((value,index)=>value+normal[index]*3);
  book.line(...tail,...target,color,.45);for(const sign of [-1,1])book.line(...target,...back.map((value,index)=>value+tangent[index]*sign*1.7),color,.45);
  book.text(documentLabel('Пласть A'),cell.x+cell.w-77,cell.y+12,7,false,muted);
  for(const item of book.current.items.slice(start))Object.assign(item,{annotationKind:'end-locator',partNumber:record.number,locatorSide:side});
  (book.current.partEndLocators??=[]).push({partNumber:record.number,side,rotation:locator.rotation,displaySide:locator.displaySide,sourceEdge:locator.sourceEdge,zeroSource:locator.sourceEdge[0],zero:edge[0],box,target,arrow:[tail,target]});
}
function partViewProjection(record,side,cell,{partDimensions=false,detail=false}={}){
  const face=side==='A'||side==='B',manual=record.compact&&partDimensions&&manualMachiningTargets(record,side).length>0;
  return partProjection(viewSize(side,record.drawing.dimensions),cell,{rotate:face,gutter:record.compact?(manual?95:35):partDimensions?(detail?175:105):65,topSpace:record.compact?(manual?Math.min(face?90:64,cell.h*.45):28):partDimensions?(detail?95:48):face?29:20,bottomSpace:record.compact?(manual?Math.min(face?90:46,cell.h*.30):24):partDimensions?(detail?95:40):29});
}
export function partViewReadability(record,side,cell,area){
  const projection=partViewProjection(record,side,cell,{partDimensions:true}),source=projection.sourceSize,rendered=source.map(value=>value*projection.scale),longest=Math.max(...rendered),shortest=Math.min(...rendered),ratio=Math.min(...source)/Math.max(...source),reference=partViewProjection(record,side,record.readabilityReferences?.[side]??{x:area.x,y:area.y+64,w:area.width,h:area.height-64},{partDimensions:true}),referenceLong=Math.max(...source)*reference.scale;
  const minimumLong=Math.min(250,referenceLong),minimumShort=['A','B'].includes(side)?Math.min(72,minimumLong*ratio):Math.min(12,Math.min(...source)*reference.scale);
  return {longest,shortest,minimumLong,minimumShort,referenceScale:reference.scale,referenceRatio:projection.scale/reference.scale,readable:Number.isFinite(projection.scale)&&projection.scale>0&&longest>=minimumLong-.01&&shortest>=minimumShort-.01};
}
function drawView(book,record,side,{x,y,w,h,partDimensions=false,dimensionGroups=null,parameterTargets=null,detail=false}={}){
  const d=record.drawing,size=viewSize(side,d.dimensions),face=side==='A'||side==='B';
  const start=book.current.items.length,headingIndex=start;
  book.text(record.compact?workshopSideLabel(side):sideLabel(side),x,y+8,7,true,ink);
  const manual=record.compact&&partDimensions&&manualMachiningTargets(record,side).length>0;
  const projection=partViewProjection(record,side,{x,y,w,h},{partDimensions,detail}),{scale,left,right,top,bottom}=projection,xy=projection.project,box=projection;
  if(face)book.text(record.compact?(projection.rotation?documentLabel('Эскиз повёрнут на 90° по часовой стрелке'):documentLabel('Исходная ориентация детали')):(projection.rotation?documentLabel('Поворот 90° по часовой · X↓ Y→ · 0 слева сверху'):documentLabel('Исходная ориентация · X→ Y↑ · 0 слева снизу')),x,y+20,record.compact?7:6.5,false,muted);
  if(record.compact&&!face)drawEndLocator(book,record,side,{x,y,w,h});
  if(record.compact&&parameterTargets)book.text(dimensionGroups?documentLabel('Дополнительные привязки; остальные размеры — на основном виде.'):documentLabel('Показанный узел; остальные сверления — на других листах детали.'),x,y+44,7,false,muted);
  const internal=book.drawingStyle?.hiddenLineColor||muted,sourceLoops=face?faceLoops(d,side):[rectPoints(...size)],displayLoops=sourceLoops.filter(pathValid).map(loop=>loop.map(xy));
  let outline=false;
  const outlineStart=book.current.items.length;
  const endOutline=xray(record)?[]:pocketEndOutline(d,side);
  if(face){for(const loop of sourceLoops){if(!pathValid(loop))continue;const interior=sourceLoops.filter(other=>other!==loop&&contains(loop[0],[other])).length%2===1;path(book,loop.map(xy),{closed:true,width:interior?.4:.55,color:interior?internal:ink});outline=true;}}
  else if(endOutline.length){for(const segment of endOutline)path(book,segment.map(xy),{width:.5,color:ink});outline=true;}
  else for(let i=0;i+1<d.sideOutline.length;i+=2)if(finitePoint(d.sideOutline[i],3)&&finitePoint(d.sideOutline[i+1],3)){
    const pair=[d.sideOutline[i],d.sideOutline[i+1]],visible=pair.every(p=>onViewPlane(p,side,d.dimensions));if(!visible&&!xray(record))continue;
    path(book,pair.map(p=>xy(projectPoint(p,side,d.dimensions))),{width:visible?.45:.3,color:visible?ink:internal,dash:!visible});outline=true;
  }
  if(!outline)path(book,rectPoints(...size).map(xy),{closed:true,color:pale,width:.35,dash:true});
  const snapPaths=book.current.items.slice(outlineStart).filter(item=>item.kind==='path');
  if(face&&!xray(record)&&d.pocketSection){
    const marks=pocketSectionTrace(d,side).map(xy);
    path(book,marks,{width:.35,color:muted,dash:true});
    for(const [u,v] of marks)book.text('А',u+4,v-4,7,false,ink);
  }
  dimensions(book,box,projection.displaySize,{outer:record.compact?(manual?40:28):partDimensions?95:55,side,record:record.number});const zero=projection.datum;if(!record.compact)book.text('0',zero[0]-6,zero[1]+(projection.rotation?-4:8),6.5,false,muted);
  const markers=[],snapHoles=[];
  const selectedHoles=record.compact&&parameterTargets?new Set(parameterTargets.map(t=>t.number)):null;
  for(const hole of record.holes){
    if(hole.kind!=='hole'||selectedHoles&&!selectedHoles.has(hole.number))continue;
    const visible=hole.axial&&hole.knownSide&&holeInView(hole,side)&&(hole.side===side||finitePoint(hole.exit,3));
    if(xray(record)&&!visible){
      const projected=partBoreProjection(hole,side,d.dimensions);
      if(projected){machiningPath(book,record,side,hole.number,projected.points.map(xy),{hidden:true,kind:projected.kind});if(projected.kind==='barrel')path(book,projected.axis.map(xy),{color:internal,width:.22,dash:true});const center=xy(projected.center);markers.push({number:hole.number,point:center});snapHoles.push(center);continue;}
    }
    if(visible){
      const p=xy(holePoint(hole,side,d.dimensions)),before=book.current.items.length;circle(book,p,hole.diameter*scale/2,internal);for(const item of book.current.items.slice(before))Object.assign(item,{machiningKind:'bore',operationNumber:hole.number,hiddenMachining:false});cross(book,p);markers.push({number:hole.number,point:p});
      (book.current.machiningProjections??=[]).push({number:hole.number,side,hidden:false,kind:'circle',viewMode:record.viewMode||'normal',center:p});
      snapHoles.push(p);
    }else if(!hole.knownSide&&side==='A'){
      const p=xy(hole.entry);cross(book,p,pale,3);markers.push({number:hole.number+'?',point:p});
    }else if(hole.side===side){const p=xy(projectPoint(hole.entry,side,d.dimensions));cross(book,p,pale,3);markers.push({number:hole.number+'?',point:p});}
  }
  for(const [index,g] of d.grooves.entries()){
    if(!pathValid(g.points)||!Array.isArray(g.sides)||!finitePoint(g.z))continue;
    const visible=operationProjection(g,'groove',side,d.dimensions),points=operationProjection(g,'groove',side,d.dimensions,xray(record));if(!pathValid(points))continue;
    if(!endOutline.length||g.sourceKind!=='pocket')machiningPath(book,record,side,clean(g.label)||`П${index+1}`,points.map(xy),{hidden:!pathValid(visible),kind:'groove',dash:!pathValid(visible)||!!g.uncertain?.length});
    const b=machiningBounds(points);markers.push({number:clean(g.label)||`П${index+1}`,point:xy([b.x+b.width/2,b.y+b.height/2])});
  }
  if(face){
    for(const [index,c] of d.cutouts.entries()){
      const points=c.sourceKind==='edge-contour'?(c.boundaryPoints||c.points):c.points;if(!pathValid(points))continue;
      if(!xray(record)&&!cutoutVisible(c,side))continue;
      const projected=points.map(p=>projectPoint([...p,side==='A'?d.dimensions[2]:0],side,d.dimensions));
      machiningPath(book,record,side,clean(c.label)||`В${index+1}`,projected.map(xy),{closed:c.sourceKind!=='edge-contour',hidden:!cutoutVisible(c,side),kind:'cutout'});
      const b=machiningBounds(projected);markers.push({number:clean(c.label)||`В${index+1}`,point:xy([b.x+b.width/2,b.y+b.height/2])});
    }
    if(side==='A')for(const [index,c] of d.contour.entries()){
      if(record.hiddenCutoutDimensions?.has(c))continue;
      const r=arcRadius(c),circular=circleData(c);if(!r&&!circular)continue;
      const center=circular?.center||c.c,point=c.points?.[Math.floor(c.points.length/2)]||c.a||center;
      markers.push({number:(clean(c.label)||`К${index+1}`)+' '+(r?'R'+mm(r):'Ø'+mm(circular.radius*2)),point:xy(point)});
    }
  }
  const bandMarks=(record.compact&&!face?[]:bandsInView(d,side)).map(band=>({...band,strokes:band.paths.flatMap(points=>partBandStrokes(points.map(xy),displayLoops))}));
  if(!record.compact)for(const band of bandMarks)for(const stroke of band.strokes){const before=book.current.items.length;path(book,stroke.points,{color:'#88958b',width:.5});for(const item of book.current.items.slice(before))Object.assign(item,{bandNumber:band.label.replace(/^Кр/,'КР'),bandSource:stroke.source,bandSide:side});}
  if(face)for(const [kind,ops] of [['groove',d.grooves],['cutout',d.cutouts]])for(const op of ops)if(!record.hiddenCutoutDimensions?.has(op)&&(xray(record)||operationProjection(op,kind,side,d.dimensions).length))for(const arc of analyticMachiningArcs(op)){const p=arc.a||[arc.c[0]+arc.radius,arc.c[1]];markers.push({number:`${clean(op.label)||'R'} R${mm(arc.radius)}`,point:xy(projectPoint([...p,0],side,d.dimensions))});}
  for(const clip of clipOperations(d,side)){path(book,clip.points.map(xy),{color:muted,width:.35,dash:true});markers.push({number:clip.label,point:xy(clip.points[0])});}
  const dimensionResult=partDimensions?drawMachiningDimensions(book,record,side,projection,{x,y,w,h},{groups:dimensionGroups,targets:parameterTargets,detail,items:book.current.items.slice(start)}):null;
  const bandTags=record.compact?compactBandLabels(book,record,side,bandMarks,{x,y,w,h},book.current.items.slice(start)):bandLabels(book,bandMarks,{x,y,w,h},book.current.items.slice(start),workshopFont);
  if(record.compact&&face&&bandTags.omitted.length){const located=compactBandLocator(book,record,side,bandTags.omitted,{x,y,w,h},book.current.items.slice(start));bandTags.labels.push(...located.labels);bandTags.omitted=located.omitted;}
  const result=record.compact?manualPointLabels(book,parameterTargets??manualMachiningTargets(record,side),projection,{x,y,w,h},book.current.items.slice(start),{allowDefault:!parameterTargets&&record.holes.every(h=>h.kind==='hole'&&h.axial&&h.knownSide)}):leaders(book,markers.filter(m=>!dimensionResult?.labeledNumbers.has(m.number)),projection,{x,y,w,h},book.current.items.slice(start));
  if(record.compact)(book.current.manualOperationLabels??=[]).push(...result.placed.map(p=>({partNumber:record.number,side,numbers:p.numbers,point:p.point,box:p.box,defaultLabel:p.defaultLabel,text:p.text,seriesPoints:p.seriesPoints})));
  if(record.compact&&(result.omitted.length||dimensionResult?.remainingGroups?.length))book.current.items[headingIndex].text+=record.productionCompact?documentLabel(' · часть размеров на продолжении'):documentLabel(' · увеличенный вид далее');
  else if(result.omitted.length||bandTags.omitted.length)book.current.items[headingIndex].text+=documentLabel(' · см. таблицу');
  (book.current.partViews??=[]).push({side,viewMode:record.viewMode||'normal',rotation:projection.rotation,sourceSize:size,displaySize:projection.displaySize,scale,datum:zero,box:{left,right,top,bottom},labels:[...bandTags.labels,...result.placed.map(p=>({text:p.item.text,box:p.box}))],omittedLabels:[...bandTags.omitted,...result.omitted.map(p=>p.full||p.labels?.join('/'))],dimensionKeys:dimensionResult?.drawn.map(g=>g.key)||[],manualTargets:record.compact?(parameterTargets??manualMachiningTargets(record,side)).map(t=>({number:t.number,point:t.point})):undefined,...(record.compact&&record.readabilityArea?{readability:partViewReadability(record,side,{x,y,w,h},record.readabilityArea),layoutRole:face?'primary':'native-end'}:{})});
  Object.assign(book.current.partViews.at(-1),{partNumber:record.number,snapPaths,snapHoles,snapArea:{x,y,w,h}});
  return {projection,...dimensionResult,remainingLabels:record.compact?result.omitted:[]};
}

export function partMachiningTargets(record,side){
  const d=record.drawing,size=viewSize(side,d.dimensions),targets=[];
  for(const h of record.holes)if(h.kind==='hole'&&h.axial&&h.knownSide){
    const visible=holeInView(h,side)&&(h.side===side||finitePoint(h.exit,3)),projection=!visible&&xray(record)?partBoreProjection(h,side,d.dimensions):null;
    if(!visible&&!projection)continue;
    const point=visible?holePoint(h,side,d.dimensions):projection.center;targets.push({number:h.number,point,description:`${h.number} · Ø${mm(h.diameter)} · ${h.through?documentLabel('сквозное'):documentLabel('гл. ')+mm(h.depth)}`});
  }
  for(const [kind,ops] of [['groove',d.grooves],['cutout',d.cutouts]])for(const [i,op] of ops.entries()){
    if(record.hiddenCutoutDimensions?.has(op)||op.uncertain?.length)continue;
    const points=kind==='groove'&&(!finitePoint(op.z)||!Array.isArray(op.sides))?[]:operationProjection(op,kind,side,d.dimensions,xray(record));
    if(!pathValid(points))continue;
    const b=machiningBounds(points),circle=circleData(op),number=clean(op.label)||`${kind==='groove'?'П':'В'}${i+1}`,center=[b.x+b.width/2,b.y+b.height/2];
    const point=circle?projectPoint([...circle.center,0],side,d.dimensions):[center[0]>size[0]/2?b.right:b.x,center[1]>size[1]/2?b.top:b.y];
    const description=[number,circle?'Ø'+mm(circle.radius*2):`${mm(b.width)} × ${mm(b.height)}`,op.through||op.sides?.includes('A')&&op.sides?.includes('B')?documentLabel('сквозное'):positive(op.depth)?documentLabel('гл. ')+mm(op.depth):documentLabel('глубина — таблица'),...sourceRadii(op).map(r=>'R'+mm(r))].join(' · ');
    targets.push({number,point,description,bounds:b,extent:!circle});
  }
  if(['A','B'].includes(side))for(const [i,op] of d.contour.entries()){
    if(record.hiddenCutoutDimensions?.has(op))continue;
    const radius=arcRadius(op),circle=circleData(op);if(!radius&&!circle)continue;
    const number=clean(op.label)||`К${i+1}`,point=projectPoint([...(circle?.center||op.c),0],side,d.dimensions);
    targets.push({number,point,description:documentMessage`${number} · ${circle?'Ø'+mm(circle.radius*2):'R'+mm(radius)} · центр`});
  }
  return targets;
}

function dimensionGroupsFor(targets,size){
  const groups=machiningDatumGroups(targets,size).filter(group=>mm(group.distance)!=='0');
  for(const target of targets.filter(t=>t.extent))for(const [axis,index,start,end] of [['x',0,target.bounds.x,target.bounds.right],['y',1,target.bounds.y,target.bounds.top]])if(end-start>.00001){
    if(mm(end-start)==='0'||Math.abs(start)<.005&&Math.abs(end-size[index])<.005)continue;
    const points=axis==='x'?[[start,target.bounds.y],[end,target.bounds.y]]:[[target.bounds.x,start],[target.bounds.x,end]];
    groups.push({key:JSON.stringify(['extent',target.number,axis,start,end]),kind:'extent',axis,index,edge:'feature',origin:start,coordinate:end,distance:end-start,targets:points.map(point=>({number:target.number,point})),originPoint:points[0]});
  }
  return groups;
}

function drawMachiningDimensions(book,record,side,projection,cell,{groups,targets,detail=false,items=[]}={}){
  if(record.compact)return drawManualMachiningDimensions(book,record,side,projection,cell,{groups,targets,items});
  const size=viewSize(side,record.drawing.dimensions),allTargets=targets??partMachiningTargets(record,side),pending=groups??dimensionGroupsFor(allTargets,size),drawn=[],remainingGroups=[];
  const obstacles=items.slice(),reserved=()=>({boxes:obstacles.filter(i=>i.kind==='text').map(i=>partTextBox(i)),lines:obstacles.filter(i=>i.kind==='line').map(i=>[[i.x1,i.y1],[i.x2,i.y2]])});
  const used={top:0,bottom:0,left:0,right:0};
  for(const group of pending){
    const pts=group.targets.map(t=>projection.project(t.point)),horizontal=projection.rotation?group.axis==='y':group.axis==='x';
    const origin=projection.project(group.axis==='x'?[group.origin,0]:[0,group.origin]),end=projection.project(group.axis==='x'?[group.coordinate,0]:[0,group.coordinate]);
    const low=horizontal?projection.top:projection.left,high=horizontal?projection.bottom:projection.right,average=pts.reduce((s,p)=>s+p[horizontal?1:0],0)/pts.length,preferred=horizontal?(average<(low+high)/2?'top':'bottom'):(average<(low+high)/2?'left':'right');
    let placement;
    for(const rail of [preferred,horizontal?(preferred==='top'?'bottom':'top'):(preferred==='left'?'right':'left')]){
      for(let lane=used[rail];lane<(detail?7:4);lane++){
        const offset=22+lane*14,base=rail==='top'?projection.top-offset:rail==='bottom'?projection.bottom+offset:rail==='left'?projection.left-offset:projection.right+offset;
        const a=horizontal?[origin[0],base]:[base,origin[1]],b=horizontal?[end[0],base]:[base,end[1]],value=mm(group.distance),font=workshopFont;
        const textItem={kind:'text',text:value,size:record.compact?7:font,bold:false,color:ink,x:horizontal?(a[0]+b[0])/2-widthOf(value,record.compact?7:font)/2:base-4,y:horizontal?base-3:(a[1]+b[1])/2+widthOf(value,record.compact?7:font)/2,...(!horizontal?{angle:90}:{})};
        const box=partTextBox(textItem),existing=reserved();
        if(box.left<cell.x+1||box.right>cell.x+cell.w-1||box.top<cell.y+16||box.bottom>cell.y+cell.h-3||existing.boxes.some(other=>boxesOverlap(box,other))||existing.lines.some(line=>segmentHitsBox(line,box)))continue;
        const coordinate=horizontal?b[0]:b[1],all=pts.map(p=>p[horizontal?1:0]),span=horizontal?[[coordinate,Math.min(base,...all)],[coordinate,Math.max(base,...all)]]:[[Math.min(base,...all),coordinate],[Math.max(base,...all),coordinate]];
        const from=group.originPoint?projection.project(group.originPoint):horizontal?[a[0],base<projection.top?projection.top:projection.bottom]:[base<projection.left?projection.left:projection.right,a[1]],lines=[[a,b],span,[from,a],[[a[0]-2,a[1]+2],[a[0]+2,a[1]-2]],[[b[0]-2,b[1]+2],[b[0]+2,b[1]-2]]];
        if(lines.some(line=>existing.boxes.some(other=>segmentHitsBox(line,other))))continue;
        placement={lines,textItem,box,rail,lane};break;
      }
      if(placement)break;
    }
    if(!placement){remainingGroups.push(group);continue;}
    used[placement.rail]=placement.lane+1;
    const start=book.current.items.length;
    for(const [i,[a,b]] of placement.lines.entries()){book.line(...a,...b,i===0?muted:pale,i===0?.32:.22);book.current.items.at(-1).annotationKind='dimension';obstacles.push(book.current.items.at(-1));}
    const t=placement.textItem;book.text(t.text,t.x,t.y,t.size,false,ink,{angle:t.angle||0});obstacles.push(book.current.items.at(-1));drawn.push(group);
    tagPartDimension(book,start,side,[record.number,side,group.key,start]);
    (book.current.machiningDimensions??=[]).push({partNumber:record.number,side,key:group.key,axis:group.axis,edge:group.edge,coordinate:group.coordinate,distance:group.distance,rotation:projection.rotation,targets:group.targets.map(t=>({number:t.number,point:t.point})),box:placement.box});
  }
  const parameterMarkers=record.compact?[]:allTargets.map(t=>({...t,number:t.description,point:projection.project(t.point)}));
  const parameters=leaders(book,parameterMarkers,projection,cell,obstacles,{maxWidth:detail?112:64,railOffset:detail?35:25,abbreviate:false,wrapLong:true});
  const labeledDescriptions=new Set(parameters.placed.flatMap(p=>p.numbers)),labeledNumbers=new Set(allTargets.filter(t=>labeledDescriptions.has(t.description)).map(t=>t.number));
  const remainingTargets=allTargets.filter(t=>!labeledNumbers.has(t.number));
  (book.current.machiningCallouts??=[]).push(...parameters.placed.map(p=>({partNumber:record.number,side,text:p.full,box:p.box})));
  return {drawn,remainingGroups,remainingTargets,labeledNumbers};
}

// Workshop dimensions follow physical rows and columns. Unrelated holes with
// almost equal coordinates must never create fictitious 1 mm chain segments.
export function manualMachiningChains(targets,projection){
  const chains=[];
  for(const axis of [0,1]){
    const rows=new Map();
    for(const target of targets){
      const p=projection.display(target.point),key=numericKey(p[1-axis]);
      if(!rows.has(key))rows.set(key,[]);
      rows.get(key).push({...target,displayPoint:p});
    }
    const patterns=new Map();
    for(const row of rows.values()){
      const positions=unique(row.map(t=>numericKey(t.displayPoint[axis]))).sort((a,b)=>a-b),size=projection.displaySize[axis];
      const high=positions.reduce((s,n)=>s+n,0)/positions.length>size/2,ordered=high?positions.slice().reverse():positions;
      const key=JSON.stringify([axis,high,ordered]);
      if(!patterns.has(key))patterns.set(key,{key,axis,high,origin:high?size:0,nodes:ordered.map(position=>({position,targets:[]}))});
      const chain=patterns.get(key);
      for(const node of chain.nodes)node.targets.push(...row.filter(t=>Math.abs(t.displayPoint[axis]-node.position)<.0001));
    }
    chains.push(...patterns.values());
  }
  return chains;
}
// Workshop A4 views share an edge datum for equal physical positions. Each
// dimension still starts at a visible part edge; unrelated rows do not create
// short artificial centre-to-centre steps or repeat the same edge distance.
export function productionMachiningChains(targets,projection){
  const chains=[];
  for(const axis of [0,1]){
    const positions=new Map();
    for(const target of targets){const displayPoint=projection.display(target.point),position=numericKey(displayPoint[axis]);if(!positions.has(position))positions.set(position,[]);positions.get(position).push({...target,displayPoint});}
    const size=projection.displaySize[axis];
    for(const [position,nodes]of positions){const high=position>size/2,origin=high?size:0;chains.push({key:JSON.stringify(['production-edge',axis,high,position]),axis,high,origin,nodes:[{position,targets:nodes}]});}
  }
  return chains.sort((a,b)=>Math.abs(a.nodes[0].position-a.origin)-Math.abs(b.nodes[0].position-b.origin));
}
function manualMachiningTargets(record,side){
  const all=partMachiningTargets(record,side),holes=new Map((record.holes||[]).map(h=>[h.number,h]));
  const labels=new Map(compactPartHoleGroups(record).flatMap(g=>g.holes.map(h=>[h.number,g.label])));
  return all.filter(t=>{const h=holes.get(t.number);return !h||h.side===side||h.through&&h.exitSide===side&&finitePoint(h.exit,3);}).map(t=>({...t,label:labels.get(t.number)||t.number}));
}
function drawManualMachiningDimensions(book,record,side,projection,cell,{groups,targets,items=[]}={}){
  const allTargets=targets??manualMachiningTargets(record,side),allowed=groups?new Set(groups.map(g=>g.key)):null,chains=(record.productionCompact?productionMachiningChains:manualMachiningChains)(allTargets,projection).filter(chain=>!allowed||chain.nodes.some(node=>allowed.has(JSON.stringify([chain.key,chain.origin,node.position])))),drawn=[],remainingGroups=[],obstacles=items.slice(),font=7.5;
  const addLine=(a,b,color=muted,width=.3)=>{book.line(...a,...b,color,width);book.current.items.at(-1).annotationKind='dimension';obstacles.push(book.current.items.at(-1));};
  const toSource=p=>projection.rotation?[projection.sourceSize[0]-p[1],p[0]]:p;
  for(const chain of chains){
    const checkpoint={items:book.current.items.length,obstacles:obstacles.length,drawn:drawn.length,remaining:remainingGroups.length,dimensions:(book.current.machiningDimensions||[]).length,edges:(book.current.manualEdgeCentres||[]).length},chainGroups=[];
    let previous=chain.origin,previousTargets=[];
    for(const node of chain.nodes){
      const distance=Math.abs(node.position-previous),sourceAxis=projection.rotation?(chain.axis===0?'y':'x'):(chain.axis===0?'x':'y'),key=JSON.stringify([chain.key,previous,node.position]);
      if(distance<.0001){(book.current.manualEdgeCentres??=[]).push({partNumber:record.number,side,axis:sourceAxis,targets:node.targets.map(t=>({number:t.number,point:t.point}))});previousTargets=node.targets;previous=node.position;continue;}
      const points=node.targets.map(t=>projection.project(t.point)),horizontal=chain.axis===0,average=points.reduce((sum,p)=>sum+p[horizontal?1:0],0)/points.length;
      const preferred=horizontal?(average<(projection.top+projection.bottom)/2?'top':'bottom'):(average<(projection.left+projection.right)/2?'left':'right');
      const cross=node.targets[0].displayPoint[1-chain.axis],ap=toSource(horizontal?[previous,cross]:[cross,previous]),bp=toSource(horizontal?[node.position,cross]:[cross,node.position]),pa=projection.project(ap),pb=projection.project(bp),value=mm(distance);
      let placement;const rejections={bounds:0,labels:0,extensions:0};
      for(const rail of [preferred,horizontal?(preferred==='top'?'bottom':'top'):(preferred==='left'?'right':'left')]){
        for(let lane=0;lane<16;lane++){
          const offset=23+lane*13,base=rail==='top'?projection.top-offset:rail==='bottom'?projection.bottom+offset:rail==='left'?projection.left-offset:projection.right+offset;
          const a=horizontal?[pa[0],base]:[base,pa[1]],b=horizontal?[pb[0],base]:[base,pb[1]],text={kind:'text',text:value,size:font,x:horizontal?(a[0]+b[0])/2-widthOf(value,font)/2:base-4,y:horizontal?base-3:(a[1]+b[1])/2+widthOf(value,font)/2,...(!horizontal?{angle:90}:{})},box=partTextBox(text,1);
          if(box.left<cell.x+1||box.right>cell.x+cell.w-1||box.top<cell.y+23||box.bottom>cell.y+cell.h-3){rejections.bounds++;continue;}
          const oldBoxes=obstacles.filter(i=>i.kind==='text').map(i=>partTextBox(i,1)),oldLines=obstacles.filter(i=>i.kind==='line'&&i.annotationKind==='dimension').map(i=>[[i.x1,i.y1],[i.x2,i.y2]]);
          if(oldBoxes.some(other=>boxesOverlap(box,other))||oldLines.some(line=>segmentHitsBox(line,box))){rejections.labels++;continue;}
          const from=previousTargets.length?previousTargets.map(t=>projection.project(t.point)):horizontal?[[pa[0],rail==='top'?projection.top:projection.bottom]]:[[rail==='left'?projection.left:projection.right,pa[1]]];
          const extensions=[...from.map(p=>[p,horizontal?[p[0],base]:[base,p[1]]]),...points.map(p=>[p,horizontal?[p[0],base]:[base,p[1]]])];
          if([[a,b],...extensions].some(line=>oldBoxes.some(other=>segmentHitsBox(line,other)))){rejections.extensions++;continue;}
          placement={a,b,text,box,extensions,rail};break;
        }
        if(placement)break;
      }
      const group={key,chainId:chain.key,axis:sourceAxis,edge:chain.high?'high':'low',coordinate:node.targets[0].point[sourceAxis==='x'?0:1],distance,targets:node.targets,chainOrigin:chain.origin,chainFrom:previous,chainTo:node.position,displayAxis:chain.axis===0?'horizontal':'vertical',fromEdge:!previousTargets.length,kind:!previousTargets.length?'edge-to-center':'center-to-center'};
      chainGroups.push(group);
      if(placement){
        const start=book.current.items.length;
        const {a,b,text,extensions}=placement;addLine(a,b);for(const [p,q]of extensions)addLine(p,q,pale,.22);for(const p of [a,b])addLine([p[0]-2,p[1]+2],[p[0]+2,p[1]-2]);
        book.text(text.text,text.x,text.y,font,false,ink,{angle:text.angle||0});obstacles.push(book.current.items.at(-1));drawn.push(group);
        tagPartDimension(book,start,side,[record.number,side,group.key,start]);
        (book.current.machiningDimensions??=[]).push({...group,partNumber:record.number,side,rotation:projection.rotation,manual:true,box:placement.box,targets:node.targets.map(t=>({number:t.number,point:t.point}))});
      }else remainingGroups.push({...group,rejections});
      previous=node.position;previousTargets=node.targets;
    }
    if(remainingGroups.length>checkpoint.remaining){
      book.current.items.splice(checkpoint.items);obstacles.splice(checkpoint.obstacles);drawn.splice(checkpoint.drawn);
      book.current.machiningDimensions?.splice(checkpoint.dimensions);book.current.manualEdgeCentres?.splice(checkpoint.edges);
      remainingGroups.splice(checkpoint.remaining,remainingGroups.length-checkpoint.remaining,...chainGroups);
    }
  }
  // Parameters describe the same source entry side as its dimension chains.
  // A hidden barrel's midpoint is only a projection, never a drilling datum.
  const parameterMarkers=record.kind==='frame'?allTargets.map(t=>({...t,number:t.description,point:projection.project(t.point)})):[];
  const parameters=leaders(book,parameterMarkers,projection,cell,obstacles,{size:7.5,maxWidth:100,railOffset:25,abbreviate:false,wrapLong:true});
  (book.current.machiningCallouts??=[]).push(...parameters.placed.map(p=>({partNumber:record.number,side,text:p.full,box:p.box})));
  const descriptions=new Set(parameters.placed.map(p=>p.full)),labeledNumbers=new Set(allTargets.filter(t=>descriptions.has(t.description)).map(t=>t.number));
  return {drawn,remainingGroups,remainingTargets:allTargets,labeledNumbers};
}

function drawFrameView(book,record,cell,{partDimensions=false,groups=null,targets=null,detail=false}={}){
  const frame=record.frame,start=book.current.items.length,p=partProjection([frame.width,frame.height],cell,{gutter:record.compact?(partDimensions?48:35):partDimensions?(detail?175:105):65,topSpace:partDimensions?(detail?95:48):29,bottomSpace:partDimensions?(detail?95:40):29}),xy=p.project;
  book.text(documentMessage`Наружный вид ${frame.side||'A'}`,cell.x,cell.y+8,7.5,true,ink);
  book.text(record.compact?(p.rotation?documentLabel('Поворот 90°; верх модели →'):documentLabel('Верх модели ↑')):(p.rotation?documentLabel('Поворот 90°; верх модели →; исходный 0 слева сверху'):documentLabel('Верх модели ↑; исходный 0 слева снизу')),cell.x,cell.y+20,record.compact?7:workshopFont,false,muted);
  const outlineStart=book.current.items.length;
  for(const outline of frame.outlines||[])path(book,outline.points.map(xy),{closed:outline.closed,width:.55});
  if(!frame.outlines?.length)path(book,rectPoints(frame.width,frame.height).map(xy),{closed:true,color:pale,dash:true});
  const snapPaths=book.current.items.slice(outlineStart).filter(item=>item.kind==='path');
  dimensions(book,p,p.displaySize,{outer:record.compact?(partDimensions?40:28):partDimensions?95:55,side:frame.side,record:record.number});if(!record.compact)book.text('0',p.datum[0]-6,p.datum[1]+(p.rotation?-4:8),workshopFont,false,muted);
  const markers=[];for(const hinge of frame.hingeCenters||[]){const point=xy([hinge.x,hinge.y]);circle(book,point,3);cross(book,point,ink,5);markers.push({number:hinge.number,point});}
  if(xray(record))for(const hole of frame.holes||[]){
    if(!finitePoint([hole.x,hole.y])||!positive(hole.diameter)||!['Видимая','Обратная'].includes(hole.face))continue;
    const points=clipPolygon(Array.from({length:40},(_,i)=>[hole.x+Math.cos(i*Math.PI/20)*hole.diameter/2,hole.y+Math.sin(i*Math.PI/20)*hole.diameter/2]),[frame.width,frame.height]);
    if(!pathValid(points))continue;
    // P… remains the mounting datum. Actual bore identities stay in the full
    // machining table rather than competing with the hinge-centre labels.
    machiningPath(book,record,frame.side||'A',hole.number,points.map(xy),{hidden:hole.face==='Обратная',kind:'frame-bore'});
  }
  // This is the assembled frame drawing, whose machining datum is the hinge
  // centre. Individual source bores remain complete in frameRows below; they
  // must not visually replace or obscure the mounting-machine centre.
  const frameTargets=targets??(frame.hingeCenters||[]).map(h=>({number:h.number,point:[h.x,h.y],description:documentMessage`${h.number} · центр петли${h.diameter?' · Ø'+mm(h.diameter):h.spacing?documentLabel(' · шаг ')+mm(h.spacing):''}`}));
  const dimensionsResult=partDimensions?drawMachiningDimensions(book,{...record,drawing:{dimensions:[frame.width,frame.height,1]}},frame.side||'A',p,cell,{groups,targets:frameTargets,detail,items:book.current.items.slice(start)}):null;
  const result=leaders(book,markers.filter(m=>!dimensionsResult?.labeledNumbers.has(m.number)),p,cell,book.current.items.slice(start),record.compact?{size:7}:{});
  book.text(record.compact?documentLabel('Размеры центров петель — от показанных краёв фасада.'):(frame.viewLabel||'').replace(/Ноль — слева снизу\./,documentLabel('Привязки — от исходного нуля, отмеченного на эскизе.')),cell.x,cell.y+cell.h+2,record.compact?7:workshopFont,false,muted);
  (book.current.partViews??=[]).push({side:frame.side,frame:true,viewMode:record.viewMode||'normal',rotation:p.rotation,sourceSize:[frame.width,frame.height],displaySize:p.displaySize,scale:p.scale,datum:p.datum,labels:result.placed.map(label=>({text:label.item.text,box:label.box})),omittedLabels:result.omitted.map(l=>l.full)});
  Object.assign(book.current.partViews.at(-1),{partNumber:record.number,box:{left:p.left,right:p.right,top:p.top,bottom:p.bottom},snapArea:cell,snapPaths,snapHardware:markers.map(marker=>marker.point)});
  return dimensionsResult;
}

function detailHeader(book,record,page,continued=false){
  const area=page.content;let y=area.y+9;
  const modules=partModuleLines({...record,quantity:1}).flatMap(text=>wrapDocumentText(text,area.width,8));
  for(const text of modules.slice(0,2)){book.text(text,area.x,y,8,false,ink);Object.assign(page.items.at(-1),{annotationKind:'part-module-name',partNumber:record.number});y+=11;}
  if(modules.length>2){book.text(documentLabel('Все модули и позиции — в составе одинаковых деталей.'),area.x,y,7,false,muted);y+=10;}
  const quantity=record.quantity||1,info=record.kind==='frame'?documentMessage`${mm(record.frame.width)} × ${mm(record.frame.height)} мм · ${quantity} шт. · Рамочный фасад целиком`:documentMessage`${sizeText(record.drawing.dimensions)} · ${quantity} шт.${quantity===1?documentMessage` · Поз. ${record.number}`:''}`;
  y=book.paragraph(info,area.x,y,area.width,8,ink);
  const material=wrapDocumentText(record.material,area.width,7);
  material.slice(0,2).forEach(line=>{book.text(line,area.x,y+2,7,false,muted);y+=9.8;});
  if(material.length>2){book.text(documentLabel('Полное наименование материала — в таблице.'),area.x,y+2,6.8,false,muted);y+=9.5;}
  y=book.paragraph(continued?documentLabel('Продолжение той же детали. Номера соответствуют основному листу.'):documentLabel(datumText),area.x,y+2,area.width,6.8,muted);
  if(!continued)y=book.paragraph(xray(record)?documentLabel('Рентген: показаны также скрытые сверления и пазы, пунктиром. Ориентация, размеры и ноль совпадают с обычным видом.'):documentLabel('Обычный вид: показаны контур и обработки, открытые с выбранной стороны. Скрытые обработки — на парном листе «Рентген».'),area.x,y+2,area.width,6.8,muted);
  if(quantity>1){
    const lines=wrapDocumentText(partDrawingGroupTitle(record),area.width,8);
    for(const line of lines.slice(0,2)){book.text(line,area.x,y+2,8,true,ink);y+=11;}
    if(lines.length>2){book.text(documentLabel('Все позиции — в составе одинаковых деталей.'),area.x,y+2,7,false,muted);y+=10;}
  }
  return y+7;
}

function warningLines(record,width){
  const defaultNote=record.kind==='frame'?documentLabel('П… — центры петель из связанных сверлений. О… в таблице — реальные отверстия, их номера не заменяют центры петель.'):documentLabel('Контуры и обработки взяты из сохранённых данных БАЗИС. Привязки отверстий — до центра; пазов и вырезов — до габарита в A.');
  return wrapDocumentText(record.warnings.length?record.warnings.join(' '):defaultNote,width,workshopFont);
}
function printWarnings(book,record,y){
  const area=book.current.content,lines=warningLines(record,area.width);
  for(const line of lines.slice(0,4)){book.text(line,area.x,y,workshopFont,false,muted);y+=9;}
  if(lines.length>4){book.text(documentLabel('Полные примечания сохранены в таблице обработок.'),area.x,y,workshopFont,false,muted);y+=9;}
  return y+6;
}
function extraRows(record,width){
  const rows=record.warnings.map((warning,i)=>[`!${i+1}`,documentLabel('Примечание'),'—','—','—','—',warning]);
  if(wrapDocumentText(record.material,width,7).length>2)rows.unshift(['М',documentLabel('Материал'),'—','—','—','—',record.material]);
  return rows;
}
function groupMembers(book,record,y,pageOptions){
  if((record.quantity||1)<2)return y;
  if(y+28>book.current.content.bottom){const page=tagPage(book.page(partTitle(record,documentLabel(' · Состав одинаковых деталей')),'part-instances',pageOptions),record);y=detailHeader(book,record,page,true);}
  if(xray(record))return book.paragraph(documentMessage`Всего ${record.quantity} одинаковых деталей. Полный список позиций, названий и модулей — в спецификации парного обычного вида ${record.number}.`,book.current.content.x,y,book.current.content.width,7,ink)+8;
  const groups=new Map();for(const instance of record.instances){const key=JSON.stringify([instance.name,instance.moduleNumber,instance.moduleName]);let row=groups.get(key);if(!row){row={...instance,numbers:[],sourceIds:[],quantity:0};groups.set(key,row);}row.numbers.push(partDrawingInstancePosition(instance));if(instance.sourceId!==undefined)row.sourceIds.push(instance.sourceId);row.quantity++;}
  y=book.paragraph(documentMessage`Спецификация одинаковых деталей · всего ${record.quantity} шт.`,book.current.content.x,y,book.current.content.width,7,ink)+5;
  const next=appendRows(book,record,[...groups.values()].map(r=>[r.numbers.join(', '),r.name,[r.moduleNumber,r.moduleName].filter(Boolean).join(' · '),String(r.quantity)]),y,{pageOptions,headers:[documentLabel('Позиции'),documentLabel('Наименование'),documentLabel('Модуль'),documentLabel('Кол.')],weights:[140,350,570,75],section:'part-instances',suffix:documentLabel(' · Состав одинаковых деталей')});
  return next+8;
}

function appendBands(book,record,y,pageOptions){
  const frame=record.kind==='frame',rows=frame?(record.frame.parts||[]).flatMap(part=>part.drawing?.dimensions?.length===3?partBandRows(part.drawing).map(b=>[`${part.number||documentLabel('Деталь')} · ${b.number}`,b.source,documentLabel('Сторона детали рамки'),documentLabel('Сторона детали рамки'),b.material,b.thickness,`${clean(part.name)}. ${b.extent}`]):[]):partBandRows(record.drawing);
  if(!rows.length)return book.paragraph(frame?documentLabel('Кромка в модели рамочного фасада не назначена.'):documentLabel('Кромка в модели этой детали не назначена.'),book.current.content.x,y,book.current.content.width,workshopFont,muted)+10;
  const bands=frame?rows:rows.map(b=>[b.number,b.source,b.displayA,b.displayB,b.material,b.thickness,b.extent]);
  const note=frame?documentLabel('Кромки деталей рамки: стороны указаны в собственном исходном виде A детали; сторона собранного фасада не подставлена.'):documentLabel('Кромки детали · стороны «На эскизе» учитывают поворот рисунка. B — вид с обратной стороны; координаты участка даны в исходной A.');
  if(y+40>book.current.content.bottom){const page=tagPage(book.page(partTitle(record,documentLabel(' · кромки')),'part-bands',pageOptions),record);y=detailHeader(book,record,page,true);}
  y=book.paragraph(note,book.current.content.x,y,book.current.content.width,7,ink)+4;
  return appendRows(book,record,bands,y,{pageOptions,headers:[documentLabel('Кромка'),documentLabel('Исходная A'),documentLabel('На эскизе A'),documentLabel('На эскизе B'),documentLabel('Материал кромки'),documentLabel('Толщ., мм'),documentLabel('Участок исходного контура')],weights:[65,100,100,100,280,65,425],section:'part-bands',suffix:documentLabel(' · кромки · продолжение')})+10;
}

async function dimensionContinuations(book,record,overflow,pageOptions,tick){
  for(const pending of overflow){
    let groups=pending.remainingGroups||[],targets=pending.remainingTargets||[],iteration=0;
    while(groups.length||targets.length){
      await tick(documentMessage`${record.number} · Подробные размеры обработок · ${++iteration}`);
      const page=tagPage(book.page(partTitle(record,documentMessage` · размеры обработок · ${pending.side||record.frame?.side||'A'} · ${iteration}`),'part-dimensions',pageOptions),record);
      const y=detailHeader(book,record,page,true),cell={x:page.content.x,y:y+8,w:page.content.width,h:page.content.bottom-y-25};
      const result=record.kind==='frame'?drawFrameView(book,record,cell,{partDimensions:true,groups,targets,detail:true}):drawView(book,record,pending.side,{...cell,partDimensions:true,dimensionGroups:groups,parameterTargets:targets,detail:true});
      if(!result.drawn.length&&result.remainingTargets.length===targets.length)throw Error(documentMessage`${record.number}: размеры обработки не помещаются без пересечений (${groups.map(g=>g.key).join('; ')}; ${targets.map(t=>t.number).join(', ')}). Проверьте длину исходных обозначений.`);
      groups=result.remainingGroups;targets=result.remainingTargets;
    }
  }
}

function appendRows(book,record,rows,startY,{pageOptions,beginContinuation,headers=[documentLabel('Поз.'),documentLabel('Обработка'),documentLabel('Сторона'),documentLabel('Размер / глубина, мм'),documentLabel('Слева / справа, мм'),documentLabel('Снизу / сверху, мм'),documentLabel('Примечание / контур')],weights=[42,103,75,133,91,91,600],section='part-machining',suffix=documentLabel(' · обработки · продолжение')}){
  const total=weights.reduce((a,b)=>a+b,0),font=workshopFont,leading=8.8,pad=3,baseline=font+2;
  let y=startY,widths;
  const setup=()=>{widths=weights.map(w=>w/total*book.current.content.width);};setup();
  const header=()=>{const a=book.current.content,cells=headers.map((text,i)=>wrapDocumentText(text,widths[i]-6,font)),height=Math.max(...cells.map(c=>c.length))*leading+6;book.rect(a.x,y,a.width,height,'#f1f3f1',pale);let x=a.x;cells.forEach((c,i)=>{book.line(x,y,x,y+height,pale,.25);c.forEach((t,j)=>{book.text(t,x+pad,y+baseline+j*leading,font,true,ink);Object.assign(book.current.items.at(-1),{tableKind:section,tableHeader:true,tableCell:{left:x,right:x+widths[i],top:y,bottom:y+height}});});x+=widths[i];});y+=height;};
    const next=()=>{const page=tagPage(book.page(partTitle(record,suffix),section,pageOptions),record);y=detailHeader(book,record,page,true);y=beginContinuation?.(page,y)??y;setup();header();};
  if(y+36>book.current.content.bottom)next();else header();
  for(const row of rows){
    const cells=headers.map((_,i)=>wrapDocumentText(row[i]??'',widths[i]-6,font));let offset=0,remaining=Math.max(...cells.map(c=>c.length));
    while(remaining){
      const available=Math.floor((book.current.content.bottom-y-5)/leading);
      if(available<1){next();continue;}
      const whole=remaining*leading+5;
      if(offset===0&&whole>book.current.content.bottom-y&&whole<book.current.content.height-120){next();continue;}
      const take=Math.min(remaining,available),height=Math.max(12,take*leading+5),a=book.current.content;let x=a.x;
      book.rect(x,y,a.width,height,'none',pale);
      cells.forEach((lines,i)=>{book.line(x,y,x,y+height,pale,.25);const shown=offset>=lines.length&&i<3?lines.slice(0,1):lines.slice(offset,offset+take);shown.forEach((t,j)=>{book.text(t,x+pad,y+baseline+j*leading,font,false,ink);Object.assign(book.current.items.at(-1),{tableKind:section,tableColumn:i,tableCell:{left:x,right:x+widths[i],top:y,bottom:y+height}});});x+=widths[i];});
      y+=height;offset+=take;remaining-=take;if(remaining)next();
    }
  }
  return y;
}

function frameRows(frame){
  const rows=[];
  for(const h of frame.hingeCenters||[])rows.push([h.number,documentLabel('Центр петли'),h.face,`${h.source==='cup'?documentLabel('Чашка Ø')+mm(h.diameter):documentLabel('Середина пары; шаг ')+mm(h.spacing)}`,`${mm(h.left)} / ${mm(h.right)}`,`${mm(h.bottom)} / ${mm(h.top)}`,documentMessage`${h.name}; отверстия ${h.holeNumbers.join(', ')}. Деталь ${h.partNumber}.`]);
  for(const h of frame.holes||[])rows.push([h.number,documentLabel('Реальное сверление'),h.face,`Ø${mm(h.diameter)}; ${h.through?documentLabel('сквозное'):documentLabel('гл. ')+mm(h.depth)}`,`${mm(h.left)} / ${mm(h.right)}`,`${mm(h.bottom)} / ${mm(h.top)}`,documentMessage`Деталь ${h.partNumber}; ${h.sourceName||''}${h.hinge?documentLabel('; связано с петлёй'):''}${h.uncertain?.length?'; '+h.uncertain.join('; '):''}. О… — не центр петли.`]);
  return rows;
}

const compactFont=7.2,compactLeading=9.5,compactGap=12;
const partPageSize=pageFormat=>String(pageFormat).toUpperCase()==='A4'?{width:842,height:595}:{width:1191,height:842};
function compactWrap(value,width,size=compactFont){
  const out=[];for(const paragraph of String(value??'').split('\n')){let line='';for(const word of paragraph.split(/\s+/u)){
    const candidate=line?line+' '+word:word;if(widthOf(candidate,size)<=width){line=candidate;continue;}
    if(line){out.push(line);line='';}for(const char of word){if(line&&widthOf(line+char,size)>width){out.push(line);line='';}line+=char;}
  }out.push(line);}return out;
}
const compactPositionList=values=>{
  const list=unique(values),out=[];let at=0;
  while(at<list.length){const first=/^(.*?)(\d+)$/u.exec(list[at]);let end=at;
    if(first)while(end+1<list.length){const next=/^(.*?)(\d+)$/u.exec(list[end+1]);if(!next||next[1]!==first[1]||Number(next[2])!==Number(first[2])+end-at+1)break;end++;}
    out.push(end-at>1?`${list[at]}–${list[end]}`:list.slice(at,end+1).join(', '));at=end+1;
  }
  return out.join(', ');
};

/** Shared bore parameters appear once; each source centre and alias stays in
 * the coordinate list. Different sides, directions and depths never coalesce. */
export function compactPartHoleGroups(record){
  const groups=new Map();
  for(const hole of record.holes||[]){
    if(hole.kind!=='hole'||!hole.knownSide||!hole.axial)continue;
    // Equal native bores often differ by floating-point transform residue.
    // Quantize only the grouping key; every source entry/depth stays intact.
    const key=JSON.stringify([hole.side,hole.exitSide||'',numericKey(hole.diameter),numericKey(hole.depth),!!hole.through,hole.direction.map(numericKey),numericKey(hole.entry[viewNormalAxis(hole.side)])]);
    if(!groups.has(key))groups.set(key,{key,side:hole.side,diameter:hole.diameter,depth:hole.depth,through:hole.through,holes:[],coordinates:[],numbers:[],sources:[],notes:[]});
    const group=groups.get(key);group.holes.push(hole);group.numbers.push(...hole.numbers||[hole.number]);group.coordinates.push({number:hole.number,numbers:hole.numbers||[hole.number],point:projectPoint(hole.entry,hole.side,record.drawing.dimensions),entry:hole.entry.slice()});group.sources.push(...hole.sources||[]);group.notes.push(...hole.notes||[]);
  }
  return [...groups.values()].map((group,index)=>({...group,label:`С${index+1}`,numbers:unique(group.numbers),sources:unique(group.sources),notes:unique(group.notes)}));
}
function compactRows(record){
  const rows=record.productionCompact?[]:[['М',documentLabel('Материал'),record.material]],groups=record.kind==='frame'?[]:compactPartHoleGroups(record),represented=new Set(groups.flatMap(g=>g.holes.map(h=>h.number)));
  const dimensions=record.kind==='frame'?[record.frame.width,record.frame.height]:record.drawing.dimensions;
  if(!record.productionCompact)rows.push(['Д',documentLabel('Размеры'),sizeText(dimensions)]);
  for(const group of record.productionCompact?[]:groups){
    rows.push([group.label,documentMessage`${workshopSideLabel(group.side)} · Ø${mm(group.diameter)} · ${group.through?documentLabel('сквозное'):documentLabel('гл. ')+mm(group.depth)} · ${group.holes.length} отв.`,[...group.sources,...group.notes].join(' · ')]);
  }
  for(const row of record.kind==='frame'?frameRows(record.frame):record.rows||[]){
    if(row[1]===documentLabel('Кромка')||represented.has(row[0]))continue;
    const note=String(row[6]||'').replace(/Начало габарита в A: X [^;]+; Y [^.]+\./gu,'').replace(/Центр X [^;]+; Y [^·]+/gu,'').replace(/Начало X;Y:.*$/u,'').replace(/Контур \d+; XY A:.*$/u,'');
    rows.push([row[0],[row[1],row[2],row[3]].filter(v=>v&&v!=='—').join(' · '),[note].filter(v=>v&&v!=='—').join(' · ')]);
  }
  const bands=record.kind==='frame'?(record.frame.parts||[]).flatMap(part=>part.drawing?.dimensions?.length===3?partBandRows(part.drawing).map(row=>({...row,number:`${part.displayNumber||part.number} · ${row.number}`,source:`${clean(part.name)} · ${row.source}`})):[]):partBandRows(record.drawing);
  const groupedBands=new Map();
  for(const band of bands){const key=JSON.stringify(record.productionCompact?[band.material,band.thickness]:[band.material,band.thickness,band.source,band.displayA,band.displayB]);if(!groupedBands.has(key))groupedBands.set(key,{...band,numbers:[],extents:[],locations:[]});const row=groupedBands.get(key);row.numbers.push(band.number);row.extents.push(band.extent);row.locations.push(`${band.number}: A — ${band.displayA}; B — ${band.displayB}`);}
  for(const band of groupedBands.values())rows.push([compactPositionList(band.numbers),documentMessage`${band.material} · ${band.thickness} мм`,record.productionCompact?band.locations.join(' · '):[documentMessage`Исходная A: ${band.source}`,record.kind==='frame'?documentLabel('Стороны детали рамки'):documentMessage`На эскизе A: ${band.displayA}; B: ${band.displayB}`].join(' · ')]);
  if(!bands.length&&!record.productionCompact)rows.push(['КР',documentLabel('Кромка'),documentLabel('В модели не назначена.')]);
  const members=new Map();
  for(const instance of record.instances||[{number:record.number,name:record.name,moduleNumber:record.moduleNumber,moduleName:record.part?.module?.name,sourceId:record.part?.sourceId}]){
    const key=JSON.stringify([instance.name,instance.moduleNumber,instance.moduleName]);if(!members.has(key))members.set(key,{...instance,numbers:[],ids:[]});const row=members.get(key);row.numbers.push(partDrawingInstancePosition(instance));if(instance.sourceId!==undefined)row.ids.push(instance.sourceId);
  }
  if(!record.productionCompact||(record.instances?.length||1)>1)for(const row of members.values())rows.push([compactPositionList(row.numbers),documentMessage`${row.name} · ${row.numbers.length} шт.`,[row.moduleNumber,row.moduleName].filter(Boolean).join(' · ')]);
  for(const warning of record.warnings||[])rows.push(['!',documentLabel('Примечание'),warning]);
  return {rows,holeGroups:groups};
}
const compactWidths=width=>[Math.min(66,width*.12),width*.29,width-Math.min(66,width*.12)-width*.29];
function measuredCompactRows(rows,width){const widths=compactWidths(width);return rows.map(row=>{const cells=row.map((text,i)=>compactWrap(text??'',widths[i]-6));return {row,cells,height:Math.max(1,...cells.map(c=>c.length))*compactLeading+6};});}
function compactHeader(book,record,cell){
  let y=cell.y+11;const fullTitle=documentMessage`${record.number} · ${record.name} · ${record.quantity||1} шт.`,lines=compactWrap(fullTitle,cell.w,9);
  for(const text of lines.slice(0,2)){book.text(text,cell.x,y,9,true,ink);y+=12;}
  if(lines.length>2){book.text(documentLabel('Полное наименование — в составе ниже.'),cell.x,y,7,false,muted);y+=10;}
  const groupTitle=partDrawingGroupTitle(record);
  const positions=compactWrap(groupTitle||documentMessage`Поз. ${record.number}`,cell.w,7);for(const line of positions.slice(0,2)){book.text(line,cell.x,y,7,!!groupTitle,muted);y+=10;}
  if(positions.length>2){book.text(documentLabel('Все позиции — в составе одинаковых деталей.'),cell.x,y,7,false,muted);y+=10;}
  const moduleLines=partModuleLines({...record,quantity:1}).flatMap(text=>compactWrap(text,cell.w,7));for(const line of moduleLines.slice(0,2)){book.text(line,cell.x,y,7,false,ink);Object.assign(book.current.items.at(-1),{annotationKind:'part-module-name',partNumber:record.number});y+=10;}
  if(moduleLines.length>2){book.text(documentLabel('Все модули и позиции — в составе детали.'),cell.x,y,7,false,muted);y+=10;}
  if(record.productionCompact){const dimensions=record.kind==='frame'?[record.frame.width,record.frame.height]:record.drawing.dimensions;for(const line of compactWrap(`${sizeText(dimensions)} · ${record.material}`,cell.w,7)){book.text(line,cell.x,y,7,false,muted);y+=10;}}
  if(record.plainFacadeNote)for(const line of compactWrap(documentLabel('Присадка не задана в исходной модели'),cell.w,7)){book.text(line,cell.x,y,7,false,muted);Object.assign(book.current.items.at(-1),{annotationKind:'plain-facade-note',partNumber:record.number});y+=10;}
  book.text(record.plainFacadeNote?documentLabel('Габариты фасада и стороны кромки, мм.'):documentLabel('Размеры от краёв и между центрами, мм. Показаны открытые входы сверлений.'),cell.x,y,7,false,muted);
  return y+8;
}
function productionEndOnly(record){
  if(record.kind==='frame'||!record.usable||!record.holes.length)return false;
  const d=record.drawing,[w,h]=d.dimensions,edges=new Set(['left','right','bottom','top']);
  if(d.grooves.length||d.cutouts.length||d.clipPlanes.length||d.contour.length!==4||d.loops.length!==1||record.holes.some(hole=>hole.kind!=='hole'||!hole.axial||!hole.knownSide||!edges.has(hole.side)||hole.through&&!edges.has(hole.exitSide)))return false;
  for(const segment of d.contour){
    if(segment.type!=='line'||!finitePoint(segment.a)||!finitePoint(segment.b))return false;
    const [a,b]=[segment.a,segment.b],side=Math.abs(a[0])<EPS&&Math.abs(b[0])<EPS?'left':Math.abs(a[0]-w)<EPS&&Math.abs(b[0]-w)<EPS?'right':Math.abs(a[1])<EPS&&Math.abs(b[1])<EPS?'bottom':Math.abs(a[1]-h)<EPS&&Math.abs(b[1]-h)<EPS?'top':null;
    if(!side||!edges.delete(side))return false;
    const axis=side==='left'||side==='right'?1:0,extent=axis===1?h:w;if(Math.abs(Math.min(a[axis],b[axis]))>EPS||Math.abs(Math.max(a[axis],b[axis])-extent)>EPS)return false;
  }
  return !edges.size;
}
function compactSides(record){
  if(record.kind==='frame'||!record.usable)return ['A'];
  const d=record.drawing,faces=new Set(record.holes.filter(h=>h.kind==='hole'&&['A','B'].includes(h.side)).map(h=>h.side));
  for(const g of d.grooves)for(const side of g.sides||[])if(['A','B'].includes(side))faces.add(side);
  for(const c of d.cutouts)faces.add(c.side==='B'&&c.through!==true?'B':'A');
  if(d.clipPlanes.some(p=>Math.abs(p.z)>1e-8)){faces.add('A');faces.add('B');}
  if(record.productionCompact&&faces.size>1&&!d.clipPlanes.some(p=>Math.abs(p.z)>1e-8))for(const side of ['B','A']){
    const opposite=side==='A'?'B':'A',holes=record.holes.filter(h=>h.kind==='hole'&&h.side===side);
    const ownOperation=d.grooves.some(g=>g.sides?.includes(side))||d.cutouts.some(c=>(c.side==='B'&&c.through!==true?'B':'A')===side);
    if(faces.has(opposite)&&holes.length&&!ownOperation&&holes.every(h=>h.through&&h.exitSide===opposite&&finitePoint(h.exit,3)))faces.delete(side);
  }
  const sides=faces.size?['A','B'].filter(side=>faces.has(side)):record.endOnly?[]:['A'];
  sides.push(...record.sides.filter(side=>!['A','B'].includes(side)));
  return sides;
}
function compactCapacity(record,area,probe,pageOptions){
  if(record.kind==='frame'||!record.usable)return 1;
  if(record.holes.length>8)return 1;
  const sides=compactSides(record),simple=sides.length===1&&record.holes.length<=4&&!record.drawing.grooves.length&&!record.drawing.cutouts.length&&!record.drawing.clipPlanes.length&&record.drawing.contour.length<=4;
  if(sides.length>1)return 1;
  for(const capacity of simple?[4,2]:[2]){
    if(sides.length>2||record.holes.length>60)continue;
    const width=(area.width-compactGap)/2,height=capacity===4?(area.height-compactGap)/2:area.height,table=measuredCompactRows(record.compactRows,width).reduce((sum,row)=>sum+row.height,18);
    probe.pages=[];probe.page(documentLabel('Проверка компоновки'),'part-drawing',pageOptions);
    const cell={x:area.x,y:area.y,w:width,h:height},y=compactHeader(probe,record,cell),view={x:cell.x,y,w:width,h:cell.y+height-y-table-9};
    if(view.h<50||!partViewReadability(record,sides[0],view,area).readable)continue;
    const result=drawView(probe,record,sides[0],{...view,partDimensions:true});
    if(!result.remainingGroups?.length&&!result.remainingLabels?.length)return capacity;
  }
  return 1;
}
function compactTable(book,record,rows,cell,{nextPage}={}){
  const widths=compactWidths(cell.w),font=compactFont;let y=cell.y;
  const header=()=>{let x=cell.x;book.rect(x,y,cell.w,18,'#f1f3f1',pale);for(const [i,label]of [documentLabel('Поз.'),documentLabel('Обработка / материал'),documentLabel('Состав / примечания')].entries()){book.text(label,x+3,y+12,font,true,ink);x+=widths[i];}y+=18;};
  const continuation=()=>{if(!nextPage)throw Error(documentMessage`${record.number}: таблица не помещается в компактной ячейке.`);const next=nextPage();cell={x:next.x,y:next.y,w:next.width,h:next.bottom-next.y};y=cell.y;header();};
  header();
  for(const item of measuredCompactRows(rows,cell.w)){
    let offset=0,remaining=Math.max(...item.cells.map(c=>c.length),1);
    if(item.height<=cell.h-18&&item.height>cell.y+cell.h-y)continuation();
    while(remaining){
      const available=Math.floor((cell.y+cell.h-y-6)/compactLeading);if(available<1){continuation();continue;}
      const take=Math.min(remaining,available),height=take*compactLeading+6;let x=cell.x;
      book.rect(x,y,cell.w,height,'none',pale);
      for(const [i,lines]of item.cells.entries()){
        book.line(x,y,x,y+height,pale,.25);
        for(const [j,text]of lines.slice(offset,offset+take).entries()){book.text(text,x+3,y+10+j*compactLeading,font,false,ink);Object.assign(book.current.items.at(-1),{tableKind:'part-compact',tableColumn:i,tableCell:{left:x,right:x+widths[i],top:y,bottom:y+height},partNumber:record.number});}
        x+=widths[i];
      }
      y+=height;offset+=take;remaining-=take;if(remaining)continuation();
    }
  }
  return y;
}
function nativeHoleLegend(record,side,targets,width){
  const selected=targets?new Set(targets.map(target=>target.number)):null,groups=(record.compactHoleGroups||[]).map(group=>({...group,holes:group.holes.filter(hole=>(hole.side===side||hole.through&&hole.exitSide===side&&finitePoint(hole.exit,3))&&(!selected||selected.has(hole.number)))})).filter(group=>group.holes.length);
  const columns=Math.max(1,Math.min(4,Math.floor(width/220))),entryWidth=width/columns,rows=[];
  for(const group of groups){const text=`${group.label} · Ø${mm(group.diameter)} · ${group.through?documentLabel('сквозное'):documentLabel('гл. ')+mm(group.depth)+documentLabel(' мм')}`,lines=compactWrap(text,entryWidth-12,7.5);rows.push({group,text,lines});}
  const heights=[];for(let at=0;at<rows.length;at+=columns)heights.push(Math.max(...rows.slice(at,at+columns).map(row=>row.lines.length))*10.5+4);
  return {rows,columns,entryWidth,heights,height:rows.length?12+heights.reduce((sum,value)=>sum+value,0):0};
}
function drawNativeHoleLegend(book,record,side,legend,x,y,targets){
  if(!legend.rows.length)return y;
  book.text(documentLabel('Сверления на этом виде'),x,y+8,7.5,true,muted);y+=12;
  const selected=targets?new Set(targets.map(target=>target.number)):null;
  for(let at=0;at<legend.rows.length;at+=legend.columns){
    for(const [column,row]of legend.rows.slice(at,at+legend.columns).entries()){
      const px=x+column*legend.entryWidth;for(const [line,text]of row.lines.entries()){book.text(text,px,y+9+line*10.5,7.5,false,ink);Object.assign(book.current.items.at(-1),{tableKind:'part-local-hole-legend',partNumber:record.number,holeGroup:row.group.label,side});}
      (book.current.nativeHoleLegends??=[]).push({partNumber:record.number,side,code:row.group.label,diameter:row.group.diameter,depth:row.group.depth,through:row.group.through,text:row.text,x:px,y:y+9,size:7.5,numbers:row.group.holes.filter(hole=>!selected||selected.has(hole.number)).flatMap(hole=>hole.numbers||[hole.number])});
    }
    y+=legend.heights[at/legend.columns];
  }
  return y;
}
function pageDrawingCheckpoint(page){return {keys:new Set(Object.keys(page)),arrays:new Map(Object.entries(page).filter(([,value])=>Array.isArray(value)).map(([key,value])=>[key,value.length]))};}
function restorePageDrawing(page,checkpoint){for(const [key,length]of checkpoint.arrays)page[key].splice(length);for(const key of Object.keys(page))if(!checkpoint.keys.has(key))delete page[key];}

async function generateCompactPartDocuments(report,records,{module,stamp,includeStamp,drawingStyle,partDimensions,pageFormat,factoryTemplate,onlyMachined,onProgress,cancelled}){
  const book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle,factoryTemplate}),options=partPageSize(pageFormat),probe=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle,factoryTemplate}),area=probe.page(documentLabel('Чертежи деталей · компактный комплект'),'part-drawing',options).content;
  // A4 has less physical drawing space. Measure its largest usable native view
  // after the actual heading and local drilling legend; a reference area that
  // omits those blocks would reject even a full-page single-hole view.
  const referenceFor=(record,side,cell,y)=>({x:cell.x,y,w:cell.width,h:cell.bottom-y-nativeHoleLegend(record,side,null,cell.width).height-12});
  const tick=async text=>{onProgress(text);await new Promise(resolve=>setTimeout(resolve,0));if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');};
  const buckets={1:[],2:[],4:[]};
  for(const [index,source]of records.entries()){
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    const record={...source,viewMode:'normal',compact:true,productionCompact:options.width===842,readabilityArea:area,compactIndex:index};record.endOnly=record.productionCompact&&productionEndOnly(record);const data=compactRows(record);record.compactRows=data.rows;record.compactHoleGroups=data.holeGroups;record.compactSides=compactSides(record);
    if(options.width===842){const y=compactHeader(probe,record,{x:area.x,y:area.y,w:area.width,h:area.height})+7;record.readabilityReferences=Object.fromEntries(record.compactSides.map(side=>[side,referenceFor(record,side,area,y)]));}
    buckets[compactCapacity(record,area,probe,options)].push(record);
  }
  const register=(page,record)=>{
    rememberLocatorRecord(page,record);
    if(record.registered)return;record.registered=true;(page.partRecords??=[]).push({number:record.number,numbers:record.numbers,quantity:record.quantity||1,identityComplete:record.identityComplete});
    (page.compactHoleGroups??=[]).push(...record.compactHoleGroups.map(group=>({partNumber:record.number,side:group.side,diameter:group.diameter,depth:group.depth,through:group.through,numbers:group.numbers,coordinates:group.coordinates})));
  };
  const newPage=(record,title,section='part-drawing')=>{
    const page=tagPage(book.page(title,section,{...options,moduleNumber:record.moduleNumbers?.join(', ')||record.moduleNumber}),record);page.compactParts=true;page.viewMode='normal';page.partNumbers=record.numbers||[record.number];return page;
  };
  const renderAttempt=(record,side,cell,targets,groups,{allowPartial=false}={})=>{
    const page=book.current,checkpoint=pageDrawingCheckpoint(page);let result;
    if(record.kind==='frame')result=drawFrameView(book,record,cell,{partDimensions:true,targets,groups});
    else{if(!partViewReadability(record,side,cell,area).readable)return null;result=drawView(book,record,side,{...cell,partDimensions:true,parameterTargets:targets,dimensionGroups:groups});}
    if(result?.remainingLabels?.length||result?.remainingGroups?.length&&(!allowPartial||!result.drawn?.length)){restorePageDrawing(page,checkpoint);return null;}
    for(const view of(page.partViews??[]).slice(checkpoint.arrays.get('partViews')||0)){view.partNumber=record.number;if(targets)view.layoutRole='selected-detail';}
    return result||{};
  };
  const desiredHeight=(record,side,width,maxHeight)=>{
    if(record.kind==='frame')return Math.min(440,maxHeight);
    if(!['A','B'].includes(side))return Math.min(110,maxHeight);
    const max=partViewReadability(record,side,{x:area.x,y:0,w:width,h:maxHeight},area),target=Math.min(320,max.longest);let low=50,high=maxHeight;
    for(let iteration=0;iteration<20;iteration++){const middle=(low+high)/2,metric=partViewReadability(record,side,{x:area.x,y:0,w:width,h:middle},area);if(metric.readable&&metric.longest>=target-.01)high=middle;else low=middle;}
    return Math.min(maxHeight,Math.ceil(high));
  };
  const attemptView=(record,side,x,y,width,bottom,targets,groups,{partial=record.productionCompact}={})=>{
    const legend=nativeHoleLegend(record,side,targets,width),maxHeight=bottom-y-legend.height-12;if(maxHeight<60)return null;
    const first=desiredHeight(record,side,width,maxHeight),heights=unique([first,Math.min(first+80,maxHeight),maxHeight]);
    for(const height of heights){const result=renderAttempt(record,side,{x,y,w:width,h:height},targets,groups);if(!result)continue;const end=drawNativeHoleLegend(book,record,side,legend,x,y+height+5,targets);return {bottom:end+9,result,height};}
    if(partial){const result=renderAttempt(record,side,{x,y,w:width,h:maxHeight},targets,groups,{allowPartial:true});if(result){const end=drawNativeHoleLegend(book,record,side,legend,x,y+maxHeight+5,targets);return {bottom:end+9,result,height:maxHeight};}}
    return null;
  };
  const renderFresh=(record,side,{targets,groups,first=false,reserveTable=false}={})=>{
    const label=record.kind==='frame'?documentLabel('Рамочный фасад'):workshopSideLabel(side),page=newPage(record,`${record.number} · ${record.name} · ${label}${targets?documentLabel(' · узел'):''}`,targets?'part-manual-dimensions':first?'part-drawing':'part-native-views'),y=compactHeader(book,record,{x:page.content.x,y:page.content.y,w:page.content.width,h:page.content.height})+7;
    if(record.readabilityReferences)record.readabilityReferences[side]=referenceFor(record,side,page.content,y);
    if(targets)book.text(documentLabel('Размеры от показанного края и между центрами.'),page.content.x,y-1,7.5,false,muted);
    const reserve=reserveTable&&record.compactRows.length?measuredCompactRows(record.compactRows,page.content.width).reduce((sum,row)=>sum+row.height,27):0;
    const placed=(reserve?attemptView(record,side,page.content.x,y,page.content.width,page.content.bottom-reserve,targets,groups,{partial:false}):null)||attemptView(record,side,page.content.x,y,page.content.width,page.content.bottom,targets,groups);
    if(placed){register(page,record);(record.tableCandidates??=new Map()).set(page,placed.bottom);if(!groups&&placed.result.remainingGroups?.length)(record.pendingDimensionViews??=[]).push({side,groups:placed.result.remainingGroups});return {page,bottom:placed.bottom,remainingGroups:placed.result.remainingGroups};}
    book.pages.pop();book.current=book.pages.at(-1);return null;
  };
  const splitView=async(record,side,targets)=>{
    const pending=[targets];let last=null;
    while(pending.length){
      const selected=pending.shift();await tick(documentMessage`${record.number} · размеры присадки · ${workshopSideLabel(side)}`);
      const placed=renderFresh(record,side,{targets:selected,first:!record.registered});if(placed){last=placed;continue;}
      if(selected.length<2)throw Error(documentMessage`${record.number}: читаемый размер присадки не помещается на листе.`);
      const middle=Math.ceil(selected.length/2);pending.unshift(selected.slice(0,middle),selected.slice(middle));
    }
    return last;
  };
  const batches=[];
  for(const capacity of [4,2]){
    const modules=new Map();for(const record of buckets[capacity]){const key=JSON.stringify([record.primaryModule?.number,record.primaryModule?.name]);if(!modules.has(key))modules.set(key,[]);modules.get(key).push(record);}
    for(const records of modules.values())for(let at=0;at<records.length;at+=capacity)batches.push({capacity,records:records.slice(at,at+capacity)});
  }
  for(const record of buckets[1])batches.push({capacity:1,records:[record]});batches.sort((a,b)=>a.records[0].compactIndex-b.records[0].compactIndex);
  for(const batch of batches){
    await tick(documentMessage`Чертежи деталей · читаемый лист · ${batch.records.map(record=>record.number).join(', ')}`);
    if(batch.capacity>1){
      const page=book.page(documentLabel('Чертежи деталей · компактный комплект'),'part-drawing',{...options,moduleNumber:unique(batch.records.flatMap(record=>record.moduleNumbers||[record.moduleNumber])).join(', ')});page.compactParts=true;page.viewMode='normal';page.partNumbers=batch.records.flatMap(record=>record.numbers||[record.number]);page.partNumber=batch.records[0].number;if(page.productionTemplate){const materials=unique(batch.records.map(record=>record.material));page.productionRecords=batch.records;page.productionRecord={numbers:page.partNumbers,name:documentLabel('Детали ')+compactPositionList(page.partNumbers),material:materials.length===1?materials[0]:documentLabel('Материалы указаны у деталей')};}
      for(const [index,record]of batch.records.entries()){
        const columns=2,rows=batch.capacity===4?2:1,w=(page.content.width-compactGap)/columns,h=(page.content.height-compactGap*(rows-1))/rows,cell={x:page.content.x+index%columns*(w+compactGap),y:page.content.y+Math.floor(index/columns)*(h+compactGap),w,h},start=page.items.length,y=compactHeader(book,record,cell),tableHeight=measuredCompactRows(record.compactRows,w).reduce((sum,row)=>sum+row.height,18),height=cell.y+h-y-tableHeight-9;
        book.current=page;const result=renderAttempt(record,record.compactSides[0],{x:cell.x,y,w,h:height});if(!result)throw Error(documentMessage`${record.number}: изменились условия читаемой компоновки.`);
        register(page,record);if(record.compactRows.length)compactTable(book,record,record.compactRows,{x:cell.x,y:y+height+9,w,h:tableHeight});for(const item of page.items.slice(start))if(item.area==='content')item.compactCell={partNumber:record.number,left:cell.x,right:cell.x+w,top:cell.y,bottom:cell.y+h};
      }
      continue;
    }
    const record=batch.records[0];let last=null;
    if(record.kind==='frame'){
      await tick(documentMessage`${record.number} · крупный вид рамочного фасада`);last=renderFresh(record,record.frame.side||'A',{first:true,reserveTable:record.productionCompact});
      if(!last){const targets=(record.frame.hingeCenters||[]).map(hinge=>({number:hinge.number,point:[hinge.x,hinge.y],description:documentMessage`${hinge.number} · центр петли`}));last=await splitView(record,record.frame.side||'A',targets);}
    }else if(record.usable){
      for(const side of record.compactSides.filter(side=>['A','B'].includes(side))){
        await tick(documentMessage`${record.number} · крупный вид · ${workshopSideLabel(side)}`);last=renderFresh(record,side,{first:!record.registered,reserveTable:record.productionCompact&&side===record.compactSides.at(-1)});if(!last)last=await splitView(record,side,manualMachiningTargets(record,side));
      }
      let endPage=null,cursor=0;
      for(const side of record.compactSides.filter(side=>!['A','B'].includes(side))){
        await tick(documentMessage`${record.number} · торцевые сверления · ${workshopSideLabel(side)}`);
        const begin=()=>{endPage=newPage(record,documentMessage`${record.number} · ${record.name} · торцевые сверления`,'part-native-views');cursor=compactHeader(book,record,{x:endPage.content.x,y:endPage.content.y,w:endPage.content.width,h:endPage.content.height})+7;};
        if(!endPage)begin();book.current=endPage;let placed=attemptView(record,side,endPage.content.x,cursor,endPage.content.width,endPage.content.bottom);
        if(!placed&&endPage.partViews?.length){begin();placed=attemptView(record,side,endPage.content.x,cursor,endPage.content.width,endPage.content.bottom);}
        if(placed){register(endPage,record);if(placed.result.remainingGroups?.length)(record.pendingDimensionViews??=[]).push({side,groups:placed.result.remainingGroups});cursor=placed.bottom+10;(record.tableCandidates??=new Map()).set(endPage,cursor);last={page:endPage,bottom:cursor};continue;}
        book.pages.pop();book.current=book.pages.at(-1);endPage=null;last=await splitView(record,side,manualMachiningTargets(record,side));
      }
    }
    for(const pending of record.pendingDimensionViews||[]){
      const queue=[pending.groups];
      while(queue.length){
        const groups=queue.shift(),numbers=new Set(groups.flatMap(group=>group.targets.map(target=>target.number))),targets=(record.kind==='frame'?(record.frame.hingeCenters||[]).map(h=>({number:h.number,point:[h.x,h.y],description:documentMessage`${h.number} · центр петли`})) :manualMachiningTargets(record,pending.side)).filter(target=>numbers.has(target.number));
        await tick(documentMessage`${record.number} · дополнительные привязки · ${workshopSideLabel(pending.side)}`);
        const placed=renderFresh(record,pending.side,{targets,groups,reserveTable:queue.length===0&&pending===record.pendingDimensionViews.at(-1)});
        if(placed){last=placed;if(placed.remainingGroups?.length)queue.unshift(placed.remainingGroups);continue;}
        if(groups.length<2)throw Error(documentMessage`${record.number}: привязка сверления не помещается на читаемом листе.`);
        const middle=Math.ceil(groups.length/2);queue.unshift(groups.slice(0,middle),groups.slice(middle));
      }
    }
    if(record.endOnly){
      const numbers=partBandRows(record.drawing).map(band=>band.number);
      if(numbers.length){
        const tableHeight=measuredCompactRows(record.compactRows,area.width).reduce((sum,row)=>sum+row.height,18),candidate=[...(record.tableCandidates||[])].find(([page,y])=>page.content.bottom-y>=130+tableHeight);let page,y,created=false;
        if(candidate){[page,y]=candidate;book.current=page;}
        else{page=newPage(record,documentMessage`${record.number} · ${record.name} · кромки и обработки`,'part-native-views');y=compactHeader(book,record,{x:page.content.x,y:page.content.y,w:page.content.width,h:page.content.height})+8;created=true;}
        const checkpoint=pageDrawingCheckpoint(page),result=compactBandLocator(book,record,'A',numbers,{x:page.content.x,y,w:page.content.width,h:130},page.items.slice());
        if(!result.omitted.length){(record.tableCandidates??=new Map()).set(page,y+130);last={page,bottom:y+130};}
        else{restorePageDrawing(page,checkpoint);if(created){book.pages.pop();book.current=book.pages.at(-1);}last=renderFresh(record,'A',{reserveTable:true});if(!last)throw Error(documentMessage`${record.number}: схема сторон кромки не помещается на читаемом листе.`);}
      }
    }
    if(record.drawing?.pocketSection){
      const page=newPage(record,partTitle(record,documentLabel(' · Разрез А–А')),'part-native-views'),a=page.content;
      const y=compactHeader(book,record,{x:a.x,y:a.y,w:a.width,h:a.height})+10;
      drawPocketSection(book,record.drawing.pocketSection,{x:a.x,y,w:a.width,h:Math.min(180,a.bottom-y)},mm);
    }
    if(!record.compactRows.length)continue;
    if(record.productionCompact){const height=measuredCompactRows(record.compactRows,area.width).reduce((sum,row)=>sum+row.height,18),candidate=[...(record.tableCandidates||[])].find(([page,y])=>page.content.bottom-y>=height);if(candidate)last={page:candidate[0],bottom:candidate[1]};}
    if(!last){const page=newPage(record,documentMessage`${record.number} · ${record.name} · обработки и состав`,'part-compact-table');last={page,bottom:compactHeader(book,record,{x:page.content.x,y:page.content.y,w:page.content.width,h:page.content.height})+8};register(page,record);}
    book.current=last.page;let y=last.bottom;
    const nextPage=()=>{const page=newPage(record,documentMessage`${record.number} · ${record.name} · обработки и состав · продолжение`,'part-compact-table');const y=compactHeader(book,record,{x:page.content.x,y:page.content.y,w:page.content.width,h:page.content.height})+8;return {...page.content,y};};
    if(book.current.content.bottom-y<35){const next=nextPage();y=next.y;}
    compactTable(book,record,record.compactRows,{x:book.current.content.x,y,w:book.current.content.width,h:book.current.content.bottom-y},{nextPage});
  }
  if(!onlyMachined)appendGolaPages(book,report,{module});appendPartLocators(book,report);await tick(documentLabel('Чертежи деталей · готово'));return book.finish({includeContents:false});
}

/** Workshop pages use vector primitives throughout; no screenshot, WebGL
 * state, hidden parts or exploded transforms are used to derive machining. */
export async function generatePartDocuments(report,{module='all',stamp={},includeStamp=true,drawingStyle={},partDimensions=false,compactParts=true,pageFormat='A3',plainFacadeNote=false,lengthOnly=false,allowEmpty=false,factoryTemplate,partDrawing,onProgress=()=>{},cancelled=()=>false}={}){
  const {onlyMachined=false,mergeIdentical=true,showCutoutDimensions=true}=partDrawing||{};
  const records=collectPartDrawingRecords(report,{module,onlyMachined,mergeIdentical,showCutoutDimensions});
  if(plainFacadeNote)for(const record of records)record.plainFacadeNote=record.kind==='panel'&&record.usable&&Array.isArray(record.part.drawing.warnings)&&!record.part.drawing.warnings.length&&['holes','grooves','cutouts','clipPlanes'].every(key=>Array.isArray(record.part.drawing[key])&&!record.part.drawing[key].length);
  if(onlyMachined&&!records.length){
    if(allowEmpty)return [];
    throw Error(documentLabel('В выбранном составе нет деталей с обработками.'));
  }
  if(lengthOnly&&!records.length){
    if(allowEmpty)return [];
    throw Error(documentLabel('Нет деталей или фасадов для продольной присадки.'));
  }
  if(!records.length&&!collectGolaCuts(report,{module}).length)throw Error(documentLabel('Нет панельных деталей, рамочных фасадов или отрезков Gola для цеховых чертежей.'));
  const customized=partDrawing&&(partDrawing.axes&&partDrawing.axes!=='all'||partDrawing.density==='compact'||partDrawing.holeTable===false||[1.15,1.3].includes(partDrawing.fontScale));
  if(lengthOnly||factoryTemplate==='production-bazis'||customized)return generateProductionPartDocuments(report,records,{module,stamp,includeStamp,onProgress,cancelled,drawingStyle,plainFacadeNote,lengthOnly,partDrawing});
  if(compactParts!==false)return generateCompactPartDocuments(report,records,{module,stamp,includeStamp,drawingStyle,partDimensions:true,pageFormat,factoryTemplate,onlyMachined,onProgress,cancelled});
  const book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle,factoryTemplate}),tick=async text=>{onProgress(text);await new Promise(resolve=>setTimeout(resolve,0));if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');};
  for(const [index,sourceRecord] of records.entries())for(const viewMode of sourceRecord.usable===false?['normal']:['normal','xray']){
    const record={...sourceRecord,viewMode};
    await tick(documentMessage`Чертежи деталей · ${record.number} · ${modeLabel(record)} · ${index+1} из ${records.length}`);
    const pageOptions={...partPageSize(pageFormat),moduleNumber:record.moduleNumbers?.join(', ')||record.moduleNumber,quantity:record.quantity||1};
    const page=tagPage(book.page(partTitle(record),'part-drawing',pageOptions),record);
    let y=detailHeader(book,record,page),area=page.content;
    const overflow=[],remember=(side,result)=>{if(result&&(result.remainingGroups?.length||result.remainingTargets?.length))overflow.push({side,...result});};
    if(record.kind==='frame'){
      const height=Math.min(partDimensions?395:315,Math.max(170,area.bottom-y-100));
      remember(record.frame.side||'A',drawFrameView(book,record,{x:area.x,y,w:area.width,h:height},{partDimensions}));y+=height+15;
      y=printWarnings(book,record,y);
      y=groupMembers(book,record,y,pageOptions);
      y=appendBands(book,record,y,pageOptions);
      const rows=[...frameRows(record.frame),...extraRows(record,area.width)];
      if(!rows.length)rows.push(['—',documentLabel('Нет присадки'),'—','—','—','—',documentLabel('В модели нет однозначных координат сверлений и центров петель.')]);
      appendRows(book,record,rows,y,{pageOptions});
      await dimensionContinuations(book,record,overflow,pageOptions,tick);
      continue;
    }
    if(!record.usable){
      y=printWarnings(book,record,y+12);
      y=appendBands(book,record,y,pageOptions);
      y=book.paragraph(documentLabel('Непрочитанная деталь сохранена в комплекте без вымышленных размеров присадки. Вернитесь к исходному файлу БАЗИС.'),area.x,y+10,area.width,7,ink)+8;
      if(record.warnings.length>1||wrapDocumentText(record.material,area.width,6).length>2)appendRows(book,record,extraRows(record,area.width),y,{pageOptions});
      continue;
    }
    const faces=record.sides.filter(side=>side==='A'||side==='B'),ends=record.sides.filter(side=>side!=='A'&&side!=='B');
    const gap=12,endColumns=partDimensions?Math.min(2,ends.length):ends.length,endRows=ends.length?Math.ceil(ends.length/endColumns):0,endHeight=partDimensions?110:77;
    const [sw,sh]=record.drawing.dimensions,stackFaces=faces.length>1&&Math.max(sw,sh)/Math.min(sw,sh)>1.7;
    const separateEnds=partDimensions&&stackFaces&&endRows>1,endReserve=separateEnds?0:endRows*(endHeight+9);
    const noteLines=warningLines(record,area.width).length,noteReserve=Math.max(44,Math.min(4,noteLines)*9+(noteLines>4?9:0)+10);
    const faceRows=stackFaces?faces.length:1,faceColumns=stackFaces?1:faces.length,faceBudget=area.bottom-y-noteReserve-endReserve;
    const faceHeight=Math.max(partDimensions?160:135,Math.min(partDimensions?365:295,(faceBudget-gap*(faceRows-1))/faceRows)),fw=(area.width-gap*(faceColumns-1))/faceColumns;
    const heights=faces.map(()=>faceHeight);
    if(partDimensions&&stackFaces&&faces.length===2){const needed=faces.map(side=>partMachiningTargets({...record,viewMode:'normal'},side).length>0);if(needed[0]!==needed[1]){const reference=135;heights[needed[0]?1:0]=reference;heights[needed[0]?0:1]=Math.max(160,faceBudget-gap-reference);}}
    let faceY=y;faces.forEach((side,i)=>{remember(side,drawView(book,record,side,{x:area.x+(i%faceColumns)*(fw+gap),y:stackFaces?faceY:y,w:fw,h:heights[i],partDimensions}));if(stackFaces)faceY+=heights[i]+gap;});y=stackFaces?faceY:y+faceHeight+gap;
    if(ends.length&&!separateEnds){const ew=(area.width-gap*(endColumns-1))/endColumns;ends.forEach((side,i)=>remember(side,drawView(book,record,side,{x:area.x+(i%endColumns)*(ew+gap),y:y+Math.floor(i/endColumns)*(endHeight+9),w:ew,h:endHeight,partDimensions})));y+=endReserve;}
    y=printWarnings(book,record,y);
    y=groupMembers(book,record,y,pageOptions);
    y=appendBands(book,record,y,pageOptions);
    const rows=[...record.rows.filter(row=>row[1]!==documentLabel('Кромка')),...extraRows(record,area.width)];
    if(!rows.length&&!record.hiddenCutoutDimensions?.size)rows.push(['—',documentLabel('Обработки не заданы'),'—','—','—','—',documentLabel('В модели этой детали нет присадки, пазов или вырезов.')]);
    if(rows.length)appendRows(book,record,rows,y,{pageOptions});
    if(separateEnds){const edges=tagPage(book.page(partTitle(record,documentLabel(' · торцы')),'part-views',pageOptions),record);const ey=detailHeader(book,record,edges,true),eh=Math.min(165,(edges.content.bottom-ey-20)/endRows),ew=(edges.content.width-gap*(endColumns-1))/endColumns;ends.forEach((side,i)=>remember(side,drawView(book,record,side,{x:edges.content.x+(i%endColumns)*(ew+gap),y:ey+Math.floor(i/endColumns)*(eh+9),w:ew,h:eh,partDimensions})));}
    if(viewMode==='normal'&&record.drawing.pocketSection){
      const page=tagPage(book.page(partTitle(record,documentLabel(' · Разрез А–А')),'part-views',pageOptions),record);
      const y=detailHeader(book,record,page,true)+10,a=page.content;
      drawPocketSection(book,record.drawing.pocketSection,{x:a.x,y,w:a.width,h:Math.min(180,a.bottom-y)},mm);
    }
    await dimensionContinuations(book,record,overflow,pageOptions,tick);
  }
  if(!onlyMachined)appendGolaPages(book,report,{module});
  appendPartLocators(book,report);
  await tick(documentLabel('Чертежи деталей · содержание и штампы'));
  return book.finish();
}
