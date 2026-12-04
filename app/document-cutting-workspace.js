import {escapeText as esc,mm} from './drawing-svg.js';
import {cuttingMapEdges,cuttingMapGrooves,cuttingMapGrooveStrokes,cuttingMapOutlines} from './document-cutting-map-marks.js';
import {cuttingEdgeMarks} from './document-cutting-marks.js';
import {cuttingPartNumber} from './document-cutting-data.js';
import {cuttingEdgeModeLabel} from './cutting-size-label.js';
import {cuttingPlacementOrientation,editCuttingPlan,findUnplacedCuttingEdit,nearestValidCuttingPlacement} from './document-cutting-editor.js';
import {cuttingOriginOnRight,cuttingTopX} from './document-cutting-orientation.js';

const percent = new Intl.NumberFormat('ru-RU',{style:'percent',maximumFractionDigits:1});
const integer = new Intl.NumberFormat('ru-RU');
const date = new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short'});
const statuses = {draft:'Черновик',reserved:'В резерве',applied:'Списан со склада',released:'Резерв снят'};
const icons = {
  'sheet-earlier':'<path d="m7 14 5-5 5 5"/>',
  'sheet-later':'<path d="m7 10 5 5 5-5"/>',
  'sheet-rotate':'<path d="M17 7a6.8 6.8 0 1 0 2 5M17 3v5h5"/><rect x="8" y="9" width="7" height="6" rx="1"/>',
  prev:'<path d="m15 18-6-6 6-6"/>',
  next:'<path d="m9 18 6-6-6-6"/>',
  undo:'<path d="M9 14 4 9l5-5M4 9h10a5 5 0 0 1 0 10h-3"/>',
  reset:'<path d="M3 12a9 9 0 1 1 2.6 6.4M3 12V5m0 7h7"/>',
  more:'<path d="M12 5v14M5 12h14"/>',
  less:'<path d="M5 12h14"/>',
  add:'<path d="M12 5v14M5 12h14"/>',
  export:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>',
  rotate:'<path d="M3 10a7 7 0 0 1 12-4l2 2m0-5v5h-5"/><rect x="9" y="12" width="11" height="8" rx="1"/>',
  fit:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
};
const icon = key => icons[key]?'<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>':'';
const partNumber = part => part?.displayNumber || part?.designation || (cuttingPartNumber(part)?'№ '+cuttingPartNumber(part):'');
const partLabel = part => [partNumber(part),part?.name].filter(Boolean).join(' · ') || 'Деталь';
const sizes = (w,h) => mm(w)+' × '+mm(h)+' мм';
const disable = state => state?' disabled':'';
const option = (value,title,selected=false) => '<option value="'+esc(value)+'"'+(selected?' selected':'')+'>'+esc(title)+'</option>';
const directions={auto:'Автоматически',length:'Продольно',width:'Вертикально'};
const stripOrders={'none':'Без сортировки','wide-first':'Широкие первыми','narrow-first':'Узкие первыми','wide-middle':'Широкие в центре','narrow-middle':'Узкие в центре'};
export function cuttingPartOrderOptions(direction){
  const [wideFirst,narrowFirst]=direction==='length'
    ?['Широкие слева → узкие справа','Узкие слева → широкие справа']
    :direction==='width'
      ?['Широкие сверху → узкие снизу','Узкие сверху → широкие снизу']
      :['Сначала широкие, затем узкие','Сначала узкие, затем широкие'];
  return {'none':'По расчёту','wide-first':wideFirst,'narrow-first':narrowFirst};
}
const priorities={balanced:'Баланс материала и операций',material:'Экономия материала',workshop:'Меньше операций'};
const sheetBudgets=Array.from({length:11},(_,index)=>index);
const button = (key,title,{disabled=false,primary=false,pressed,iconOnly=false}={}) =>
  '<button type="button" data-cw-action="'+key+'" class="cw-button'+(primary?' cw-primary':'')+(iconOnly?' cw-icon-button':'')+'"'+disable(disabled)
  +(pressed===undefined?'':' aria-pressed="'+pressed+'"')+(iconOnly?' title="'+title+'" aria-label="'+title+'"':'')+'>'+icon(key)+(iconOnly?'':title)+'</button>';
function workshopComparison(optimization,{canRecalculate,readOnly}){
  const {materialAlternative,result,workshopAlternative}=optimization??{};
  if(!materialAlternative||!result)return '';
  const alternativeLabel=workshopAlternative?.fullSheets>result.fullSheets?'Больше листов, проще пилить':'Проще пилить';
  const comparisonCard=(title,values,action,label)=>`<section><h4>${title}</h4><dl>${[
    ['Листы',values.fullSheets],['К покупке',values.newSheets],['Смены направления на крупных заготовках',values.largeDirectionChanges],['Перекладки крупных заготовок',values.largePieceTransfers],
    ['Смены настройки упора',values.workingSettingChanges??values.settingChanges],['Резы',values.cuts],
  ].map(([label,value])=>`<div><dt>${label}</dt><dd>${Number.isFinite(value)?integer.format(value):'—'}</dd></div>`).join('')}</dl>${
    canRecalculate&&action?button(action,label,{primary:true,disabled:readOnly}):''
  }</section>`;
  return '<section class="cw-workshop" aria-label="Сравнение вариантов раскроя"><h4>Сравнение вариантов</h4><div class="cw-workshop-grid">'
    +comparisonCard('Текущая карта',result)+comparisonCard('Экономия материала',materialAlternative,'material-alternative','Выбрать экономию материала')
    +(workshopAlternative?comparisonCard(alternativeLabel,workshopAlternative,'workshop-alternative','Выбрать · до +'+integer.format(workshopAlternative.extraSheets)+' л.'):'')+'</div>'
    +'<p class="cw-hint">Крупная заготовка занимает от трети площади листа. Повороты и перекладки оцениваются по последовательности резов после обрезки.</p></section>';
}
const mapX = (stock,x,width=0) => cuttingTopX(stock.origin,stock.length,x,width);
const findSheet = (group,number) => group?.sheets.find(sheet=>String(sheet.number)===String(number));
const findPart = (sheet,region) => sheet?.placements.find(piece=>String(piece.regionId)===String(region));
const samePart = (a,b) => a.sourceIndex===b.sourceIndex&&(a.copyNumber??1)===(b.copyNumber??1);
const regionId = piece => String(piece.regionId);
const selectedOn = (selection,sheet) => selection&&sheet&&selection.sheetNumber===sheet.number ? selection.regionIds : new Set();
function bounds(parts) {
  const x=Math.min(...parts.map(part=>part.x)),y=Math.min(...parts.map(part=>part.y));
  return {x,y,width:Math.max(...parts.map(part=>part.x+part.width))-x,height:Math.max(...parts.map(part=>part.y+part.height))-y};
}
const toNumber = value => String(value).trim()===''?NaN:Number(String(value).replace(',','.'));
const round = value => Math.round(value*100)/100;
const snapPreference = 'mebelview.cutting.snapToCuts';
const cutSnapDistance = map => {
  const matrix=map.getScreenCTM();
  const scale=matrix&&Math.hypot(matrix.a,matrix.b);
  return scale?24/scale:0;
};

function dimensions(stock,rect) {
  return 'x="'+mapX(stock,rect.x,rect.width)+'" y="'+rect.y+'" width="'+rect.width+'" height="'+rect.height+'"';
}

function pathData(points,closed=false) {
  if (!points?.length) return '';
  return 'M'+points.map(point=>point.join(',')).join(' L')+(closed?' Z':'');
}

function mapPath(classes,points,closed) {
  return '<path class="'+classes+'" d="'+pathData(points,closed)+'" vector-effect="non-scaling-stroke"/>';
}

const placementCache = new WeakMap();
function placementGeometry(stock,piece,fontSize) {
  const cached=placementCache.get(piece);
  if (cached?.stock===stock) return cached.content;
  const {width,height,y}=piece,x=mapX(stock,piece.x,width),cx=x+width/2,cy=y+height/2;
  const title=partNumber(piece.part)||piece.part?.name||'Деталь',size=mm(width)+' × '+mm(height);
  const grooves=cuttingMapGrooves(piece,{x,y});
  const strokes=cuttingMapGrooveStrokes(grooves,{x,y,width,height,separation:Math.max(stock.length,stock.width)/300});
  const edges=cuttingEdgeMarks({...piece,edges:cuttingMapEdges(piece)},{x,y,grooves:strokes});
  const contour=cuttingMapOutlines(piece,{x,y});
  const fits=height>=fontSize*1.15&&width>=fontSize*Math.max(2,title.length*.59);
  const rich=height>=fontSize*3.6&&width>=fontSize*Math.max(4,size.length*.52);
  const d=fontSize*.6,tip=fontSize*.18,gy=cy+fontSize*1.2;
  const arrow=piece.grain?.sheetAxis==='y'?[[cx,gy-d],[cx,gy+d],[cx-tip,gy+d-tip],[cx,gy+d],[cx+tip,gy+d-tip]]
    :[[cx-d,gy],[cx+d,gy],[cx+d-tip,gy-tip],[cx+d,gy],[cx+d-tip,gy+tip]];
  const content='<rect class="cw-blank" '+dimensions(stock,piece)+' vector-effect="non-scaling-stroke"/>'
    +contour.map(path=>mapPath('cw-contour',path.points,path.closed)).join('')
    +strokes.map(path=>mapPath('cw-groove',path.points,path.closed)).join('')
    +edges.map(edge=>mapPath('cw-edge',edge.points)).join('')
    +(fits?'<text class="cw-piece-name" x="'+cx+'" y="'+(cy-(rich?fontSize*.95:0))+'" font-size="'+fontSize+'">'+esc(title)+'</text>':'')
    +(rich?'<text class="cw-piece-size" x="'+cx+'" y="'+cy+'" font-size="'+fontSize*.8+'">'+esc(size)+'</text>':'')
    +(rich&&piece.grain?.sheetAxis?mapPath('cw-grain',arrow):'');
  placementCache.set(piece,{stock,content});
  return content;
}

function placementSvg(stock,piece,fontSize,selected) {
  const title=esc(partLabel(piece.part)+' · '+sizes(piece.width,piece.height));
  return '<g class="cw-placement'+(selected?' is-selected':'')+'" data-cw-piece="'+esc(piece.regionId)+'" tabindex="0" role="button" aria-pressed="'+selected+'" aria-label="'+title+'"><title>'+title+'</title>'
    +placementGeometry(stock,piece,fontSize)+'</g>';
}

function cutSvg(stock,cut) {
  const kerf=Math.max(0,cut.kerfEnd-cut.kerfStart),span=cut.to-cut.from;
  const kind=cut.stage.startsWith('trim-')?' cw-trim':'';
  if (!kerf) return mapPath('cw-kerf cw-kerf-line'+kind,cut.axis==='x'?
    [[mapX(stock,cut.at),cut.from],[mapX(stock,cut.at),cut.to]]:
    [[mapX(stock,cut.from),cut.at],[mapX(stock,cut.to),cut.at]]);
  const rect=cut.axis==='x'?{x:cut.kerfStart,y:cut.from,width:kerf,height:span}:{x:cut.from,y:cut.kerfStart,width:span,height:kerf};
  return '<rect class="cw-kerf'+kind+'" '+dimensions(stock,rect)+'/>';
}

function mapSvg(stock,sheet,selection,pattern) {
  const font=Math.max(stock.length,stock.width)*.022,pad=font*1.6;
  const originX=mapX(stock,0);
  const chosen=selectedOn(selection,sheet);
  const selected=sheet.placements.filter(piece=>chosen.has(regionId(piece)));
  return '<svg class="cw-map-svg" data-cw-map viewBox="'+[-pad,-pad,stock.length+pad*2,stock.width+pad*2].join(' ')+'" role="group" aria-label="Карта раскроя, лист '+esc(sheet.number)+'" xmlns="http://www.w3.org/2000/svg">'
    +'<defs><pattern id="'+pattern+'" patternUnits="userSpaceOnUse" width="'+font*.55+'" height="'+font*.55+'" patternTransform="rotate(45)"><line x1="0" x2="0" y1="0" y2="'+font*.55+'" stroke="#a9bbab" stroke-width="'+font*.07+'"/></pattern></defs>'
    +'<rect class="cw-stock-outline" width="'+stock.length+'" height="'+stock.width+'" vector-effect="non-scaling-stroke"/>'
    +sheet.leftovers.map(rect=>'<rect class="cw-leftover'+(rect.scrap?' is-scrap':'')+'" fill="url(#'+pattern+')" '+dimensions(stock,rect)+' vector-effect="non-scaling-stroke"><title>'+esc((rect.scrap?'Обрезок · ':'Остаток · ')+sizes(rect.width,rect.height))+'</title></rect>').join('')
    +sheet.placements.map(piece=>placementSvg(stock,piece,font,chosen.has(regionId(piece)))).join('')
    +sheet.cuts.map(cut=>cutSvg(stock,cut)).join('')
    +'<text class="cw-axis" x="'+(stock.length/2)+'" y="'+(-pad*.4)+'" font-size="'+font*.78+'">'+esc(mm(stock.length)+' мм')+'</text>'
    +'<text class="cw-axis" transform="translate('+(-pad*.43)+' '+(stock.width/2)+') rotate(-90)" font-size="'+font*.78+'">'+esc(mm(stock.width)+' мм')+'</text>'
    +'<circle class="cw-origin" cx="'+originX+'" cy="0" r="'+font*.14+'"/><text class="cw-axis" x="'+originX+'" y="'+(-pad*.4)+'" font-size="'+font*.65+'">0</text>'
    +(selected.length>1?'<rect class="cw-group-bounds" '+dimensions(stock,bounds(selected))+' vector-effect="non-scaling-stroke"/>':'')
    +'<g data-cw-ghost hidden aria-hidden="true"></g></svg>';
}

function sheetStrip(group,current,busy){
  if(group.sheets.length<2)return '';
  return '<nav class="cw-sheet-strip" aria-label="Карты материала">'+group.sheets.map(sheet=>{
    const stock=sheet.stock??group.sheet,view=[0,0,stock.length,stock.width].join(' ');
    const thumbnail='<svg viewBox="'+view+'" aria-hidden="true"><rect class="cw-stock-outline" width="'+stock.length+'" height="'+stock.width+'"/>'
      +sheet.placements.map(part=>'<rect class="cw-sheet-thumbnail-part" '+dimensions(stock,part)+' vector-effect="non-scaling-stroke"/>').join('')+'</svg>';
    return '<button type="button" class="cw-sheet-thumbnail" data-cw-sheet="'+sheet.number+'" aria-current="'+(sheet===current?'true':'false')+'"'+disable(busy)+'>'+thumbnail+'<span>Лист '+sheet.number+'</span></button>';
  }).join('')+'</nav>';
}

function groupControls(sheet,selection,grouping,locked) {
  const selected=selectedOn(selection,sheet);
  if (!grouping) return button('group-mode','Выбрать несколько',{disabled:locked||sheet.placements.length<2});
  return '<div class="cw-group-picker"><p class="cw-hint" role="status">Выбрано '+selected.size+' · нажимайте на детали на карте или в списке.</p>'
    +'<details class="cw-group-list"><summary>Детали на листе</summary><div>'
    +sheet.placements.map(piece=>'<label><input type="checkbox" data-cw-group-piece="'+esc(regionId(piece))+'"'+(selected.has(regionId(piece))?' checked':'')+disable(locked)+'>'
      +'<span>'+esc(partLabel(piece.part)+(piece.copyNumber?' · изделие '+piece.copyNumber:''))+'</span></label>').join('')
    +'</div></details><div class="cw-placement-tools">'+button('group-finish','Сгруппировать',{primary:true,disabled:locked||selected.size<2})
    +button('group-clear','Отмена',{disabled:locked})+'</div></div>';
}

function inspector(group,parts,draft,readOnly,{showPartSettings,showBuild}) {
  if (!parts.length) return '<p class="cw-inspector-empty">Выберите деталь на карте или из списка.</p>';
  const [piece]=parts,isGroup=parts.length>1;
  const locked=readOnly||!isGroup&&Boolean(piece.grainGroup),rotated=draft.rotate;
  const targetStock=findSheet(group,draft.targetSheetNumber)?.stock??group.sheet;
  const originOnRight=cuttingOriginOnRight(targetStock.origin);
  const grainLocksRotation=!isGroup&&!piece.grainGroup&&!cuttingPlacementOrientation(piece,targetStock,true);
  const size=isGroup?bounds(parts):piece;
  const adjustment=isGroup?null:piece.sizeAdjustment;
  const picked=isGroup?'Группа · '+parts.length+' дет.':partLabel(piece.part);
  return '<div class="cw-picked"><strong>'+esc(picked)+'</strong><span>'+(!isGroup?'Заготовка: ':'')+esc(sizes(rotated?size.height:size.width,rotated?size.width:size.height))+(!isGroup&&piece.copyNumber?' · изделие '+piece.copyNumber:'')+'</span>'
    +(adjustment?'<span>В модели: '+esc(sizes(adjustment.sourceWidth,adjustment.sourceHeight))+'</span>'
      +'<span>'+esc([cuttingEdgeModeLabel(adjustment),
        adjustment.glueAllowance>0?'Склейка +'+mm(adjustment.glueAllowance)+' мм на сторону':''].filter(Boolean).join(' · '))+'</span>':'')+'</div>'
    +(piece.pendingPlacement?button('cancel-placement','Отмена',{disabled:readOnly}):'')
    +(isGroup?button('group-clear','Разгруппировать',{disabled:readOnly}):'')
    +(!isGroup&&piece.grainGroup?'<p class="cw-hint">Деталь входит в группу подбора текстуры.</p>':'')
    +'<label class="cw-field">Лист назначения<select data-cw-field="target"'+disable(locked)+'>'
    +group.sheets.map(sheet=>option(sheet.number,'Лист '+sheet.number,draft.targetSheetNumber===sheet.number)).join('')+'</select></label>'
    +'<p class="cw-hint">Выберите, куда поместить деталь или группу после подтверждения правки.</p>'
    +'<div class="cw-coordinates"><label class="cw-field">X от '+(originOnRight?'правого':'левого')+' края<input type="text" inputmode="decimal" data-cw-field="x" value="'+esc(draft.x)+'"'+disable(locked)+'></label>'
    +'<label class="cw-field">Y от верхнего края<input type="text" inputmode="decimal" data-cw-field="y" value="'+esc(draft.y)+'"'+disable(locked)+'></label></div>'
    +(isGroup?'':button('rotate','Поворот 90°',{disabled:locked||grainLocksRotation&&!rotated,pressed:rotated}))
    +(!isGroup&&!piece.grainGroup?button('ignore-grain',piece.respectGrain===false?'Учитывать направление текстуры':'Не учитывать направление текстуры',
      {disabled:locked}):'')
    +(grainLocksRotation?'<p class="cw-hint">Направление текстуры детали ограничивает поворот на выбранном листе.</p>'
      :!isGroup&&piece.respectGrain===false?'<p class="cw-hint">Направление текстуры не ограничивает поворот этой заготовки.</p>':'')
    +button('edit',piece.pendingPlacement?'Разместить деталь':isGroup?'Переместить группу':'Применить правку',{primary:true,disabled:locked})
    +(!isGroup&&!piece.pendingPlacement&&!piece.grainGroup?button('unplace','Снять с листа',{disabled:locked}):'')
    +(!isGroup&&showPartSettings?button('part-settings','Настройки детали',{disabled:readOnly}):'')
    +(showBuild?button('build-cutting','Рассчитать раскрой',{primary:true,disabled:readOnly}):'')
    +(!isGroup&&!piece.pendingPlacement&&!piece.grainGroup?'<p class="cw-hint">Снятая деталь переходит в список неразмещённых и доступна для повторной установки.</p>':'')
    +'<div class="cw-status cw-status-inline" data-cw-edit-status hidden role="status"></div>'
    +'<p class="cw-hint">'+(isGroup?'X и Y задают '+(originOnRight?'правый':'левый')+' верхний угол группы.':'Координаты в мм.')
    +(piece.pendingPlacement?'':'<span class="cw-desktop-hint"> Перетащите выделенное мышью или сдвиньте стрелками на 1 мм, с Shift — на 10 мм.</span>')+'</p>';
}
function variantsMarkup(state,ui,actions,locked) {
  const {variants,canSave,canStock}=state;
  const current=variants.find(row=>String(row.id)===String(state.activeVariantId));
  const chosen=variants.find(row=>String(row.id)===String(ui.variant));
  const status=current?.status??'draft';
  const confirming=ui.applyRequested&&status==='reserved';
  const account=canStock&&current ? [
    actions.onReserve&&['draft','released'].includes(status) ? button('reserve','Зарезервировать материалы',{disabled:locked||state.hasUnsavedEdits||!state.plan||current.stale}) : '',
    actions.onRelease&&status==='reserved' ? button('release','Снять резерв',{disabled:locked}) : '',
    actions.onApply&&status==='reserved' ? button('apply-stock',confirming?'Подтвердить списание':'Списать со склада',{disabled:locked||!state.plan||current.stale}) : '',
  ].join(''):'';
  const removable=canSave&&chosen&&actions.onRemoveVariant&&['draft','released'].includes(chosen.status??'draft');
  return '<details class="cw-variants"'+(ui.variantExpanded?' open':'')+'><summary>Варианты раскроя'+(current?'<span>'+esc([current.name,statuses[status],current.stale?'Предыдущая версия модели':null].filter(Boolean).join(' · '))+'</span>':'')+'</summary><div class="cw-variant-controls">'
    +(variants.length?'<div class="cw-variant-row"><label class="cw-field">Сохранённые варианты<select data-cw-field="variant"'+disable(locked)+'>'
      +option('','Выбрать вариант…',!ui.variant)+variants.map(row=>{
        const updated=new Date(row.updatedAt??row.updated_at??'');
        return option(row.id,[row.name,statuses[row.status],row.stale?'Предыдущая версия модели':null,Number.isFinite(updated.valueOf())?date.format(updated):null].filter(Boolean).join(' · '),String(row.id)===String(ui.variant));
      }).join('')+'</select></label>'+button('load','Открыть',{disabled:locked||!chosen||chosen.stale})+(removable?button('remove',ui.removeRequested?'Удалить вариант':'Удалить',{disabled:locked}):'')+'</div>':'')
    +(canSave&&state.plan?'<div class="cw-variant-row"><label class="cw-field">Имя нового варианта<input data-cw-field="variant-name" type="text" maxlength="100" value="'+esc(ui.variantName)+'" placeholder="Например, Раскрой из остатков"'+disable(locked)+'></label>'
      +button('save','Сохранить вариант',{disabled:locked})+'</div>':'')
    +(canSave&&state.plan?'<p class="cw-hint">Сохранённый вариант можно снова открыть с тем же расположением деталей.</p>':'')
    +(state.hasUnsavedEdits?'<div class="cw-stock-actions"><p class="cw-hint">Есть несохранённые правки.</p>'
      +(canSave&&current&&!current.stale&&status==='draft'&&state.plan?button('save-current','Сохранить правки',{disabled:locked}):'')+'</div>':'')
    +(confirming?'<p class="cw-hint">Подтверждение спишет зарезервированные материалы и добавит на склад полезные остатки.</p>':'')
    +(account?'<div class="cw-stock-actions">'+account+(confirming?button('cancel-apply','Отмена',{disabled:locked}):'')+'</div>':'')+'<div class="cw-status cw-status-inline" data-cw-variant-status hidden role="status"></div></div></details>';
}

function sheetMarkup(group,sheet,parts,ui,pattern,busy,readOnly,inspectorOptions) {
  const stock=sheet.stock??group.sheet,list=sheet.placements;

  const leftovers=sheet.leftovers.filter(rect=>!rect.scrap).length;
  const title=stock.kind==='remnant'?'Остаток':Number.isSafeInteger(stock.quantity)?'Лист в наличии':'Новый лист';
  const [piece]=parts,isGroup=parts.length>1;
  const onSheet=piece&&!isGroup&&ui.selection?.sheetNumber===sheet.number;
  return '<div class="cw-body"><figure class="cw-map"><div class="cw-map-header"><div class="cw-sheet-spec"><strong>'+esc(title+' · '+sizes(stock.length,stock.width))+'</strong><span>'
    +esc([stock.id!=='standard'?stock.id?.split(' [')[0]:null,integer.format(list.length)+' дет.',integer.format(leftovers)+' ост.'].filter(Boolean).join(' · '))+'</span></div><div class="cw-zoom">'
    +button('less','Уменьшить',{iconOnly:true,disabled:ui.zoom<=1})+button('fit','Вписать лист',{iconOnly:true,disabled:ui.zoom===1})+button('more','Увеличить',{iconOnly:true,disabled:ui.zoom>=3})
    +'</div></div>'
    +'<label class="cw-cut-snap"><input type="checkbox" data-cw-field="snap-to-cuts" aria-describedby="'+pattern+'-snap-help"'+(ui.snapToCuts?' checked':'')+disable(readOnly)+'> Привязка к пропилам</label>'
    +`<p class="cw-hint" id="${pattern}-snap-help">При перетаскивании край детали притягивается к существующему пропилу с учётом ширины диска.</p>`
    +'<div class="cw-map-scroll"><div class="cw-map-size'+(ui.zoom===1?' is-fit':'')+'">'+mapSvg(stock,sheet,ui.selection,pattern)+'</div></div>'
    +'<figcaption><span><i class="cw-key-part"></i>Заготовка</span><span><i class="cw-key-remnant"></i>Остаток</span><span><i class="cw-key-kerf"></i>Пропил</span><span>База X '+(cuttingOriginOnRight(stock.origin)?'справа':'слева')+'</span></figcaption></figure>'
    +'<section class="cw-inspector" aria-label="Редактирование раскладки"><h4>'+(isGroup&&!ui.grouping?'Группа':'Детали')+'</h4>'
    +(!ui.grouping&&!isGroup&&!ui.unplaced?'<label class="cw-field"><span class="cw-visually-hidden">Деталь на текущем листе</span><select data-cw-field="piece"'+disable(busy||!list.length)+'>'
      +option('','Выбрать деталь…',!onSheet)+list.map(entry=>option(entry.regionId,partLabel(entry.part)+(entry.copyNumber?' · изделие '+entry.copyNumber:''),onSheet&&entry===piece)).join('')
      +'</select></label>':'')
    +(!ui.unplaced&&(ui.grouping||!isGroup)?groupControls(sheet,ui.selection,ui.grouping,readOnly):'')
    +(ui.grouping?'':inspector(group,parts,ui.draft,readOnly,inspectorOptions))+'</section></div>';
}

let instance = 0;
export function createCuttingWorkspace(container,actions={}) {
  const pattern='cw-remnant-'+(++instance);
  const state={plan:null,variants:[],groups:[],message:null};
  const ui={material:null,sheet:null,selection:null,draft:null,grouping:false,variant:null,variantName:'',removeRequested:false,applyRequested:false,variantExpanded:false,zoom:1,recalculate:false,recalcDirection:'auto',recalcOrder:'none',recalcPartOrder:'none',recalcPriority:'balanced',recalcBudget:0};
  ui.snapToCuts=true;
  try{ui.snapToCuts=localStorage.getItem(snapPreference)!=='off';}catch{/* The default works if storage is unavailable. */}
  let pending=false,drag=null,dragValidation,ignoreClick=false,expectedEdit=null,generation=0;
  container.classList.add('cutting-workspace');
  container.hidden=true;

  const group = () => state.plan?.groups.find(entry=>entry.key===ui.material);
  const sheet = () => findSheet(group(),ui.sheet);
  const sources = () => {
    if (ui.unplaced) return [ui.unplaced];
    const sheet=findSheet(group(),ui.selection?.sheetNumber);
    return sheet?.placements.filter(piece=>ui.selection.regionIds.has(regionId(piece)))??[];
  };
  const locked = () => Boolean(state.busy||pending);
  const editLocked = () => locked()||state.canEdit===false||!actions.onEdit;
  const field = key => container.querySelector('[data-cw-field="'+key+'"]');
  const recalcSettings=()=>({
    direction:state.direction??'auto',stripOrder:state.stripOrder??'none',partOrder:state.partOrder??'none',
    optimization:state.optimization??'balanced',workshopExtraSheets:state.workshopExtraSheets??0
  });

  function startRecalculation(options){
    ui.recalculate=false;
    invoke('onRecalculate',[options],'Раскладка пересчитана.');
  }

  function openRecalculation({direction,stripOrder,partOrder,optimization,workshopExtraSheets,preserveLayout=false},recalculate=true){
    Object.assign(ui,{recalculate,recalcDirection:direction,recalcOrder:stripOrder,recalcPartOrder:partOrder,
      recalcPriority:optimization,recalcBudget:workshopExtraSheets,recalcPreserveLayout:preserveLayout});
    draw();
    if(recalculate)field('recalc-direction')?.focus();
  }

  function selectParts(sourceSheet,parts=[]) {
    ui.unplaced=null;
    ui.selection=parts.length?{sheetNumber:sourceSheet.number,regionIds:new Set(parts.map(regionId))}:null;
    const anchor=parts.length?bounds(parts):null;
    ui.draft=anchor?{targetSheetNumber:sourceSheet.number,x:anchor.x,y:anchor.y,rotate:false}:null;
  }

  function matchesMember(piece,member) {
    return member.materialKey===ui.material&&samePart(piece,member);
  }

  function activeGroup(piece) {
    return state.groups.find(group=>group.some(member=>matchesMember(piece,member)));
  }

  function selectPiece(sourceSheet,piece) {
    ui.grouping=false;
    const group=piece&&activeGroup(piece);
    const members=group?.map(member=>sourceSheet.placements.find(entry=>matchesMember(entry,member)));
    selectParts(sourceSheet,members?.every(Boolean)?members:piece?[piece]:[]);
  }

  function changeGroups(adding) {
    const parts=sources();
    const selections=parts.map(piece=>({materialKey:ui.material,sourceIndex:piece.sourceIndex,copyNumber:piece.copyNumber??1}));
    const overlaps=member=>selections.some(piece=>matchesMember(piece,member));
    const remaining=adding
      ?state.groups.map(group=>group.filter(member=>!overlaps(member))).filter(group=>group.length>1)
      :state.groups.filter(group=>!group.some(overlaps));
    state.groups=adding?[...remaining,selections]:remaining;
    actions.onGroupsChange?.(state.groups);
  }

  function togglePiece(sourceSheet,piece) {
    const chosen=selectedOn(ui.selection,sourceSheet);
    const members=sourceSheet.placements.filter(entry=>entry===piece?!chosen.has(regionId(entry)):chosen.has(regionId(entry)));
    selectParts(sourceSheet,members);
  }

  function message(text,tone='status',placement=false) {
    state.message=text?{text:String(text),tone,placement}:null;
    const edit=container.querySelector('[data-cw-edit-status]');
    const variant=container.querySelector('[data-cw-variant-status]');
    const unplaced=container.querySelector('[data-cw-unplaced-status]');
    const inline=placement==='variant'?variant:placement==='unplaced'?unplaced:placement?edit:null;
    const main=container.querySelector('[data-cw-status]');
    const target=placement&&inline?inline:main;
    for (const status of [main,edit,variant,unplaced].filter(Boolean)) {
      status.setAttribute('role',status===target&&tone==='error'?'alert':'status');
      status.dataset.tone=tone;
      status.hidden=!text||status!==target;
      status.textContent=status===target?text??'':'';
    }
  }

  function refreshGhost() {
    const ghost=container.querySelector('[data-cw-ghost]'),current=sheet();
    if(!ghost)return;
    ghost.setAttribute('hidden','');
    const moving=drag?.next?drag:null,draft=moving?.snapped??moving?.next??ui.draft,parts=moving?.parts??sources();
    if(!draft||!current||!parts.length||draft.targetSheetNumber!==current.number)return;
    const x=toNumber(draft.x),y=toNumber(draft.y);
    if(![x,y].every(Number.isFinite))return;
    const anchor=bounds(parts),dx=x-anchor.x,dy=y-anchor.y;
    if(!(ui.unplaced||moving||draft.rotate||current.number!==ui.selection?.sheetNumber||dx||dy))return;
    const stock=current.stock??group().sheet,trim=stock.trim??0,kerf=stock.kerf??0,epsilon=1e-6;
    const moved=parts.map(piece=>({x:piece.x+dx,y:piece.y+dy,
      width:draft.rotate?piece.height:piece.width,height:draft.rotate?piece.width:piece.height}));
    const within=part=>part.x>=trim-epsilon&&part.y>=trim-epsilon
      &&part.x+part.width<=stock.length-trim+epsilon&&part.y+part.height<=stock.width-trim+epsilon;
    const separated=(a,b)=>a.x+a.width+kerf<=b.x+epsilon||b.x+b.width+kerf<=a.x+epsilon
      ||a.y+a.height+kerf<=b.y+epsilon||b.y+b.height+kerf<=a.y+epsilon;
    const occupied=current.placements.filter(part=>!parts.includes(part));
    const intersects=moved.some((part,index)=>!within(part)||occupied.some(other=>!separated(part,other))
      ||moved.slice(index+1).some(other=>!separated(part,other)));
    if(intersects&&!moving)return;
    const invalid=intersects||moving?.validation===false;
    const style=invalid?' is-invalid':moving&&moving.validation===undefined?' is-checking':'';
    const guides=moving?.snapped?.cutGuides??[];
    ghost.innerHTML=moved.map(rect=>'<rect class="cw-draft'+style+'" '+dimensions(stock,rect)+' vector-effect="non-scaling-stroke"/>').join('')
      +guides.map(({axis,at,from,to})=>mapPath('cw-snap-guide',axis==='x'
        ?[[mapX(stock,at),from],[mapX(stock,at),to]]
        :[[mapX(stock,from),at],[mapX(stock,to),at]])).join('');
    ghost.removeAttribute('hidden');
    return !intersects;
  }

  function validateDragPreview(current){
    if(dragValidation!==undefined)return;
    const plan=state.plan;
    // Geometry feedback is immediate. Rebuilding the cut tree at every
    // pointer event would block dragging on sheets with many blanks.
    dragValidation=setTimeout(()=>{
      dragValidation=undefined;
      if(drag!==current||state.plan!==plan)return;
      const requested=current.next;
      const edit=draftEdit(requested,current.parts,current.unplaced,current.sheet.number);
      const magnet=current.snapDistance;
      const anchor=magnet?nearestValidCuttingPlacement(plan,edit,{cutSnapDistance:magnet,onlyExistingCuts:true,includeGuides:true}):null;
      const hadGuide=!!current.snapped;
      current.snapped=anchor?{...requested,...anchor}:null;
      current.previewed=requested;
      current.validation=!!anchor;
      if(!anchor&&(hadGuide?refreshGhost():current.rawFits)){
        try{
          editCuttingPlan(plan,edit);
          current.validation=true;
        }catch{/* The raw drop would be invalid with the current cutting direction. */}
      }
      refreshGhost();
    },35);
  }

  function draw(keepScroll=true) {
    const {plan}=state;
    container.hidden=!plan&&!state.variants.length&&!state.canSave;
    if (!plan) {
      const details=container.querySelector('.cw-variants');
      ui.variantExpanded=details?.open??ui.variantExpanded;
      container.innerHTML=container.hidden?'':variantsMarkup(state,ui,actions,locked());
      if (!container.hidden&&!state.variants.length) container.querySelector('.cw-variant-controls').textContent='Сохранённые варианты появятся после расчёта.';
      if (!container.hidden) {
        const status=document.createElement('div');
        status.className='cw-status';
        status.dataset.cwStatus='';
        container.prepend(status);
        message(state.message?.text,state.message?.tone,state.message?.placement);
      }
      return;
    }
    const oldDetails=container.querySelector('.cw-variants');
    const unplacedOpen=container.querySelector('.cw-unplaced')?.open;
    ui.variantExpanded=oldDetails?.open??ui.variantExpanded;
    const groupListOpen=container.querySelector('.cw-group-list')?.open;
    const oldMap=container.querySelector('.cw-map-scroll');
    const scroll=oldMap&&keepScroll?[oldMap.scrollLeft,oldMap.scrollTop]:null;
    const focused=container.contains(document.activeElement)?document.activeElement.dataset:null;
    const current=group(),currentSheet=sheet(),parts=sources(),busy=locked(),readOnly=editLocked();
    const index=current?.sheets.indexOf(currentSheet)??-1;
    const canAdd=typeof state.canAddSheet==='function'?state.canAddSheet(current?.key):state.canAddSheet!==false;
    const metric=(title,value,warning=false)=>'<div'+(warning?' class="cw-warning-metric"':'')+'><dt>'+title+'</dt><dd>'+value+'</dd></div>';
    container.innerHTML='<div class="cw-heading"><h3>Раскрой</h3><div class="cw-actions">'
      +(actions.onRecalculate?button('recalculate','Рассчитать раскрой',{disabled:readOnly,pressed:ui.recalculate}):'')
      +(actions.onSettings?button('settings','Настройки',{disabled:busy}):'')+(state.canStock?button('stock','Склад',{disabled:busy}):'')
      +(actions.onExport?button('export',state.exportLabel??'Скачать раскрой',{primary:true,disabled:busy||state.canExport===false}):'')+'</div></div>'
      +'<dl class="cw-metrics">'+metric('Листы с деталями',integer.format(plan.sheetCount))+metric('Размещено',integer.format(plan.placedCount))+metric('Не размещено',integer.format(plan.unplacedCount),plan.unplacedCount>0)
      +metric('Заполнение листа',currentSheet?percent.format(currentSheet.utilization):'—')+'</dl>'
      +'<div class="cw-status" data-cw-status hidden role="status"></div>'
      +(ui.recalculate?'<div class="cw-recalculate"><label class="cw-field">Направление первых резов<select data-cw-field="recalc-direction"'+disable(readOnly)+'>'
        +Object.entries(directions).map(([value,label])=>option(value,label,ui.recalcDirection===value)).join('')+'</select></label>'
        +'<label class="cw-field">Порядок полос<select data-cw-field="recalc-order"'+disable(readOnly)+'>'
        +Object.entries(stripOrders).map(([value,label])=>option(value,label,ui.recalcOrder===value)).join('')+'</select></label>'
        +'<label class="cw-field cw-part-order">Детали внутри полосы<select data-cw-field="recalc-part-order"'+disable(readOnly)+'>'
        +Object.entries(cuttingPartOrderOptions(ui.recalcDirection)).map(([value,label])=>option(value,label,ui.recalcPartOrder===value)).join('')+'</select></label>'
        +'<label class="cw-field">Приоритет раскроя<select data-cw-field="recalc-priority"'+disable(readOnly)+'>'
        +(ui.recalcPriority==='speed'?option('speed','Меньше операций (старый расчёт)',true):'')
        +Object.entries(priorities).map(([value,label])=>option(value,label,ui.recalcPriority===value)).join('')+'</select></label>'
        +(ui.recalcPriority==='workshop'?'<label class="cw-field">Дополнительные листы<select data-cw-field="recalc-budget"'+disable(readOnly)+'>'
          +sheetBudgets.map(count=>option(count,count===0?'Без дополнительных листов':'До '+count,ui.recalcBudget===count)).join('')+'</select></label>':'')
        +button('recalc-run',state.hasManualLayout?'Пересчитать без ручных правок':'Рассчитать',{primary:true,disabled:readOnly})+'</div>':'')
      +(ui.recalculate?'<p class="cw-hint">Пересчёт строит новую раскладку по выбранным правилам для полос и деталей.</p>':'')
      +workshopComparison(plan.optimization,{canRecalculate:!!actions.onRecalculate,readOnly})
      +'<div class="cw-sheet-controls"><label class="cw-field">Материал<select data-cw-field="material"'+disable(busy||!plan.groups.length)+'>'
      +plan.groups.map(entry=>option(entry.key,entry.material+(entry.thickness?' · '+mm(entry.thickness)+' мм':'')+' ('+entry.sheets.length+')',entry.key===ui.material)).join('')+'</select></label>'
      +'<div class="cw-sheet-select">'+button('prev','Предыдущий лист',{iconOnly:true,disabled:busy||index<=0})
      +'<label class="cw-field">Лист<select data-cw-field="sheet"'+disable(busy||!currentSheet)+'>'+(!currentSheet?option('','Нет листов'):current.sheets.map(item=>option(item.number,'Лист '+item.number,item.number===ui.sheet)).join(''))+'</select></label>'
      +button('next','Следующий лист',{iconOnly:true,disabled:busy||!currentSheet||index>=current.sheets.length-1})+'</div>'
      +'<div class="cw-history">'+(actions.onAddSheet&&current&&canAdd?button('add','Добавить лист',{disabled:readOnly}):'')
      +(currentSheet&&actions.onSheetEdit?'<div class="cw-sheet-actions" role="group" aria-label="Действия с листом">'
        +button('sheet-earlier','Поставить лист раньше',{iconOnly:true,disabled:readOnly||index<=0})
        +button('sheet-later','Поставить лист позже',{iconOnly:true,disabled:readOnly||index>=current.sheets.length-1})
        +button('sheet-rotate','Повернуть весь лист на 90°',{iconOnly:true,disabled:readOnly})+'</div>':'')
      +button('undo','Отменить правку',{iconOnly:true,disabled:readOnly||!state.canUndo})+button('reset','Вернуть автораскладку',{iconOnly:true,disabled:readOnly||!(state.canReset??state.canUndo)})+'</div></div>'
      +(current?sheetStrip(current,currentSheet,busy):'')
      +(current?.unplaced.length?'<details class="cw-unplaced"'+(unplacedOpen||!currentSheet||plan.lastEdit?.unplaced?' open':'')+'><summary>Неразмещённые детали материала · '+integer.format(current.unplaced.length)+'</summary>'
        +'<div class="cw-status" data-cw-unplaced-status hidden role="status"></div><ul>'
        +current.unplaced.map((entry,index)=>'<li><strong>'+esc(partLabel(entry.part))+'</strong><span>'+esc(entry.reason)+'</span>'
          +(entry.manualPlacement&&currentSheet?'<button type="button" class="cw-button" data-cw-unplaced="'+index+'"'+disable(readOnly)+' title="Щёлкните для автоматического размещения или перетащите деталь на карту">Разместить на листе</button>'
            +(ui.blockedPlacement===entry.manualPlacement?'<button type="button" class="cw-button" data-cw-unplaced-settings="'+index+'"'+disable(readOnly)+'>Настроить размещение</button>':''):'')+'</li>').join('')+'</ul></details>':'')
      +(currentSheet?sheetMarkup(current,currentSheet,parts,ui,pattern,busy,readOnly,{
        showPartSettings:!!actions.onPartSettings,showBuild:state.canBuild&&!!actions.onBuild,
      }):'<p class="cw-no-sheets">'+(current?'Для материала нет листов с деталями.':'В раскрое нет выбранных материалов.')+'</p>')
      +((state.canSave||state.variants.length)?variantsMarkup(state,ui,actions,busy):'');
    if (groupListOpen) {
      const details=container.querySelector('.cw-group-list');
      if (details) details.open=true;
    }
    if (state.message) message(state.message.text,state.message.tone,state.message.placement);
    if (currentSheet) {
      const map=container.querySelector('.cw-map-size');
      const {width,height}=map.querySelector('svg').viewBox.baseVal;
      map.style.setProperty('--cw-zoom',ui.zoom*100+'%');
      map.style.setProperty('--cw-ratio',width/height);
    }
    if (scroll&&currentSheet) {
      const next=container.querySelector('.cw-map-scroll');
      [next.scrollLeft,next.scrollTop]=scroll;
    }
    if (focused) {
      const keys=['cwField','cwAction','cwPiece','cwGroupPiece','cwUnplaced'];
      const replacement=[...container.querySelectorAll('[data-cw-field],[data-cw-action],[data-cw-piece],[data-cw-group-piece],[data-cw-unplaced]')].find(item=>keys.some(key=>focused[key]!==undefined&&focused[key]===item.dataset[key]));
      replacement?.focus({preventScroll:true});
    }
    refreshGhost();
  }


  function render(update) {
    const old=state.plan,oldGroup=group(),oldSheet=sheet(),previous=sources(),oldVariant=state.activeVariantId;
    Object.assign(state,update);
    if (oldVariant!==state.activeVariantId) {
      ui.variant=state.activeVariantId??null;
      ui.removeRequested=false;
      ui.applyRequested=false;
      if (ui.variant) {
        ui.variantExpanded=true;
        const details=container.querySelector('.cw-variants');
        if (details) details.open=true;
      }
    }
    if (ui.variant&&!state.variants.some(row=>String(row.id)===String(ui.variant))) ui.variant=null;
    const groups=state.plan?.groups??[];
    const current=groups.find(entry=>entry.key===ui.material)??groups.find(entry=>entry.sheets.length)??groups[0];
    ui.material=current?.key??null;
    ui.sheet=(findSheet(current,ui.sheet)??current?.sheets[0])?.number??null;
    if (old!==state.plan) {
      ui.blockedPlacement=null;
      const last=state.plan?.lastEdit;
      const target=expectedEdit&&last?.materialKey===ui.material?findSheet(current,last.sheetNumber):null;
      if (expectedEdit&&last?.kind==='set-grain'&&samePart(expectedEdit,last)) {
        const changed=target?findPart(target,last.regionId):current?.unplaced.find(row=>row.manualPlacement&&samePart(row.manualPlacement,last))?.manualPlacement;
        if (changed&&ui.unplaced) ui.unplaced={...changed,pendingPlacement:true};
        const stock=findSheet(current,ui.draft?.targetSheetNumber)?.stock;
        if (changed&&stock&&ui.draft.rotate&&!cuttingPlacementOrientation(changed,stock,true)) ui.draft.rotate=false;
      } else if (target) {
        ui.sheet=target.number;
        const members=last.members??(last.regionId?[last]:[]);
        selectParts(target,members.map(member=>findPart(target,member.regionId)).filter(Boolean));
      } else if (previous.length&&current?.key===oldGroup?.key&&oldVariant===state.activeVariantId) {
        const preferred=findSheet(current,ui.selection?.sheetNumber);
        const sheets=[preferred,...current.sheets.filter(entry=>entry!==preferred)].filter(Boolean);
        const match=sheets.find(entry=>previous.every(old=>entry.placements.some(piece=>samePart(piece,old))));
        if (match) ui.sheet=match.number;
        selectParts(match,match?.placements.filter(piece=>previous.some(old=>samePart(piece,old)))??[]);
      } else selectPiece();
    }
    draw(oldSheet?.number===ui.sheet&&oldGroup?.key===ui.material);
  }

  function reset() {
    generation++;
    pending=false;
    expectedEdit=null;
    clearTimeout(dragValidation);
    dragValidation=undefined;
    drag=null;
    ignoreClick=false;
    ui.blockedPlacement=null;
    Object.assign(ui,{material:null,sheet:null,variant:null,variantName:'',removeRequested:false,applyRequested:false,variantExpanded:false,zoom:1,recalculate:false});
    selectPiece();
    Object.assign(state,{plan:null,variants:[],groups:[],activeVariantId:null,message:null,canSave:false,canStock:false});
    draw();
  }

  function visitSheet(number) {
    ui.blockedPlacement=null;
    ui.sheet=number;
    selectPiece();
    message('');
    draw(false);
  }

  async function invoke(action,args=[],success='') {
    if (!actions[action]||locked()) return;
    const token=generation;
    const focusAction=container.contains(document.activeElement)?document.activeElement.dataset.cwAction:null;
    const placement=action==='onEdit'?'edit':['onSave','onRemoveVariant','onLoad','onReserve','onRelease','onApply'].includes(action)?'variant':false;
    pending=true;
    message('');
    draw();
    try {
      await actions[action](...args);
      if (token===generation&&success) message(success,'status',placement);
    } catch (error) {
      if (token===generation) message(error?.message||'Не удалось выполнить действие.','error',placement);
    } finally {
      if (token===generation) {
        pending=false;
        expectedEdit=null;
        draw();
        if (focusAction&&document.activeElement===document.body) {
          const focused=container.querySelector('[data-cw-action="'+focusAction+'"]');
          if (focused&&!focused.disabled) focused.focus({preventScroll:true});
        }
      }
    }
  }

  function draftEdit(draft,parts,unplaced,sheetNumber){
    const [piece]=parts,{targetSheetNumber,rotate}=draft;
    const move={materialKey:ui.material,targetSheetNumber,x:toNumber(draft.x),y:toNumber(draft.y)};
    if(unplaced)return {...move,kind:'place-unplaced',rotate,sourceIndex:piece.sourceIndex,copyNumber:piece.copyNumber};
    const identity=part=>({regionId:regionId(part),sourceIndex:part.sourceIndex,copyNumber:part.copyNumber});
    return parts.length>1?{...move,sheetNumber,kind:'move-group',members:parts.map(identity)}
      :{...move,sheetNumber,kind:'move',...identity(piece),rotate};
  }

  async function placeOnCurrentSheet(index){
    const current=sheet(),piece=group()?.unplaced[index]?.manualPlacement;
    if(!current||!piece)return;
    const plan=state.plan,token=generation;
    const edit=findUnplacedCuttingEdit(plan,ui.material,current.number,piece);
    if(!edit){
      ui.blockedPlacement=piece;
      draw();
      message(partLabel(piece.part)+' — нет подходящего места на листе '+current.number+'. Выберите другой лист.','error','unplaced');
      return;
    }
    ui.grouping=false;
    expectedEdit=piece;
    await invoke('onEdit',[edit],'Деталь размещена.');
    if(token!==generation||plan===state.plan)return;
    const mark=container.querySelector('[data-cw-piece][aria-pressed="true"]');
    mark?.focus({preventScroll:true});
    mark?.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  function applyDraft(draft=ui.draft,{dragSnapDistance=null,parts=sources(),unplaced=ui.unplaced,sheetNumber=ui.selection?.sheetNumber}={}){
    const [piece]=parts;
    if(!draft||!piece||ui.grouping||editLocked()||parts.length===1&&piece.grainGroup)return;
    const edit=draftEdit(draft,parts,unplaced,sheetNumber),anchor=bounds(parts);
    if(![edit.x,edit.y].every(value=>Number.isFinite(value)&&(dragSnapDistance!==null||value>=0))){
      message('Введите неотрицательные координаты X и Y в миллиметрах.','error',true);
      return;
    }
    if(dragSnapDistance!==null){
      const placement=nearestValidCuttingPlacement(state.plan,edit,{cutSnapDistance:dragSnapDistance});
      if(!placement){
        draw();
        message('На выбранном листе нет подходящего места.','status',!!ui.draft);
        return;
      }
      edit.x=placement.x;
      edit.y=placement.y;
    }
    if(!unplaced&&!edit.rotate&&edit.targetSheetNumber===sheetNumber&&edit.x===anchor.x&&edit.y===anchor.y){
      draw();
      return;
    }
    expectedEdit=piece;
    invoke('onEdit',[edit],unplaced?'Деталь размещена.':parts.length>1?'Группа перемещена.':'Правка применена.');
  }

  function mapPoint(event,map) {
    const matrix=map?.getScreenCTM();
    return matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;
  }

  container.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||ui.grouping||editLocked())return;
    const unplaced=event.target.closest('[data-cw-unplaced]'),mark=event.target.closest('[data-cw-piece]');
    if(!mark&&(!unplaced||unplaced.disabled))return;
    const map=container.querySelector('[data-cw-map]'),current=sheet(),point=mapPoint(event,map);
    const piece=unplaced?group()?.unplaced[Number(unplaced.dataset.cwUnplaced)]?.manualPlacement:findPart(current,mark?.dataset.cwPiece);
    if(!point||!piece||!current)return;
    const selected=selectedOn(ui.selection,current),manualGroup=!unplaced&&activeGroup(piece);
    const members=unplaced?null:selected.has(regionId(piece))?current.placements.filter(part=>selected.has(regionId(part)))
      :manualGroup?.map(member=>current.placements.find(entry=>matchesMember(entry,member)));
    const parts=members?.every(Boolean)&&members.length?members:[piece];
    if(parts.length===1&&piece.grainGroup)return;
    drag={pointerId:event.pointerId,map,parts,sheet:current,point,clientX:event.clientX,clientY:event.clientY,
      next:null,unplaced:!!unplaced,capture:unplaced||map,snapDistance:ui.snapToCuts?cutSnapDistance(map):0};
  });

  container.addEventListener('pointermove',event=>{
    if(!drag||drag.pointerId!==event.pointerId)return;
    const point=mapPoint(event,drag.map);
    if(!point)return;
    const {map,parts}=drag;
    if(!drag.next){
      if(Math.hypot(event.clientX-drag.clientX,event.clientY-drag.clientY)<5)return;
      drag.capture.setPointerCapture(event.pointerId);
      if(!drag.unplaced){
        selectParts(drag.sheet,parts);
        for(const mark of map.querySelectorAll('[data-cw-piece]')){
          const chosen=ui.selection.regionIds.has(mark.dataset.cwPiece);
          mark.classList.toggle('is-selected',chosen);
          mark.setAttribute('aria-pressed',String(chosen));
        }
      }
    }
    const anchor=bounds(parts),stock=drag.sheet.stock??group().sheet;
    const x=drag.unplaced?mapX(stock,point.x)-anchor.width/2:anchor.x+mapX(stock,point.x)-mapX(stock,drag.point.x);
    const y=drag.unplaced?point.y-anchor.height/2:anchor.y+point.y-drag.point.y;
    const next={targetSheetNumber:drag.sheet.number,rotate:false,x:round(x),y:round(y)};
    if(drag.next?.x===next.x&&drag.next.y===next.y)return;
    drag.next=next;
    // Keep the validated preview steady between nearby pointer events.
    if(!drag.snapped||Math.hypot(next.x-drag.previewed.x,next.y-drag.previewed.y)>drag.snapDistance/3){
      drag.snapped=null;
      drag.validation=undefined;
      drag.rawFits=refreshGhost();
    }
    validateDragPreview(drag);
  });

  container.addEventListener('pointerup',event=>{
    if(!drag||event.pointerId!==drag.pointerId)return;
    const {next,previewed,parts,unplaced,map,sheet:source,snapDistance}=drag;
    const snapped=previewed===next?drag.snapped:null;
    const point=mapPoint(event,map);
    clearTimeout(dragValidation);
    dragValidation=undefined;
    drag=null;
    if(!next)return;
    ignoreClick=true;
    setTimeout(()=>{ignoreClick=false;},0);
    const stock=source.stock??group().sheet;
    if(unplaced&&(!point||point.x<0||point.y<0||point.x>stock.length||point.y>stock.width)){
      refreshGhost();
      return;
    }
    applyDraft(snapped??next,{dragSnapDistance:snapped?null:snapDistance,parts,unplaced,sheetNumber:source.number});
  });

  container.addEventListener('pointercancel',()=>{
    const moved=drag?.next;
    clearTimeout(dragValidation);
    dragValidation=undefined;
    drag=null;
    if (moved) draw();
  });
  container.addEventListener('pointerleave',()=>{
    if (drag&&!drag.next) drag=null;
  });

  function runAction(action) {
    if (['less','fit','more'].includes(action)) {
      ui.zoom=action==='fit'?1:Math.min(3,Math.max(1,ui.zoom+(action==='more'?.5:-.5)));
      draw(action!=='fit');
      return;
    }
    if (locked()) return;
    switch (action) {
      case 'prev':
      case 'next': {
        const sheets=group().sheets,index=sheets.indexOf(sheet())+(action==='next'?1:-1);
        if (sheets[index]) visitSheet(sheets[index].number);
        break;
      }
      case 'settings': actions.onSettings?.(); break;
      case 'build-cutting':
        if(state.canBuild&&!editLocked())invoke('onBuild');
        break;
      case 'part-settings': {
        const parts=sources();
        if(parts.length===1&&!editLocked())actions.onPartSettings?.(parts[0].part);
        break;
      }
      case 'ignore-grain': {
        const parts=sources(),[piece]=parts;
        if(parts.length!==1||piece.grainGroup||editLocked())break;
        const respectGrain=piece.respectGrain===false;
        expectedEdit=piece;
        invoke('onEdit',[{kind:'set-grain',materialKey:ui.material,sheetNumber:ui.selection?.sheetNumber,
          regionId:regionId(piece),sourceIndex:piece.sourceIndex,copyNumber:piece.copyNumber,respectGrain}],
        respectGrain?'Направление текстуры учитывается.':'Направление текстуры отключено для этой заготовки. Можно повернуть деталь.');
        break;
      }
      case 'recalculate':
        openRecalculation(recalcSettings(),!ui.recalculate);
        break;
      case 'recalc-run':
        if(editLocked())break;
        startRecalculation({direction:ui.recalcDirection,stripOrder:ui.recalcOrder,partOrder:ui.recalcPartOrder,
          optimization:ui.recalcPriority,workshopExtraSheets:ui.recalcBudget,preserveLayout:ui.recalcPreserveLayout});
        break;
      case 'material-alternative':
      case 'workshop-alternative': {
        const material=action==='material-alternative';
        const comparison=state.plan?.optimization;
        const extraSheets=material?0:comparison?.workshopAlternative?.extraSheets;
        if(editLocked()||!comparison?.materialAlternative||!sheetBudgets.includes(extraSheets))break;
        const options={...recalcSettings(),optimization:material?'material':'workshop',
          workshopExtraSheets:extraSheets,preserveLayout:true};
        if(state.hasManualLayout)openRecalculation(options);
        else startRecalculation(options);
        break;
      }
      case 'stock': actions.onStock?.(); break;
      case 'export': invoke('onExport'); break;
      case 'undo': invoke('onUndo',[],'Последняя правка отменена.'); break;
      case 'reset': invoke('onReset',[],'Восстановлена автораскладка.'); break;
      case 'add':
        expectedEdit={};
        invoke('onAddSheet',[ui.material,ui.sheet],'Лист добавлен.');
        break;
      case 'sheet-earlier':
      case 'sheet-later':
      case 'sheet-rotate': {
        if(editLocked()||!sheet())break;
        const rotate=action==='sheet-rotate';
        invoke('onSheetEdit',[{kind:rotate?'rotate-sheet':'reorder-sheet',materialKey:ui.material,sheetNumber:ui.sheet,
          ...(rotate?{}:{offset:action==='sheet-earlier'?-1:1})}],rotate?'Лист повёрнут.':'Порядок листов изменён.');
        break;
      }
      case 'group-mode':
        if (ui.selection?.sheetNumber!==ui.sheet) selectParts();
        ui.grouping=true;
        message('');
        draw();
        container.querySelector('.cw-group-list summary')?.focus({preventScroll:true});
        break;
      case 'group-finish':
        if (sources().length<2) break;
        ui.grouping=false;
        changeGroups(true);
        draw();
        container.querySelector('[data-cw-action="edit"]')?.focus({preventScroll:true});
        break;
      case 'group-clear':
        if (!ui.grouping) changeGroups(false);
        selectPiece();
        draw();
        container.querySelector('[data-cw-action="group-mode"]')?.focus({preventScroll:true});
        break;
      case 'cancel-placement':
        selectPiece();
        draw();
        container.querySelector('[data-cw-unplaced]')?.focus({preventScroll:true});
        break;
      case 'unplace': {
        const [piece]=sources();
        if(!piece||sources().length!==1||piece.grainGroup||editLocked())break;
        expectedEdit=piece;
        invoke('onEdit',[{kind:'unplace',materialKey:ui.material,sheetNumber:ui.selection.sheetNumber,regionId:regionId(piece),
          sourceIndex:piece.sourceIndex,copyNumber:piece.copyNumber}],'Деталь перенесена в список неразмещённых.');
        break;
      }
      case 'edit': applyDraft(); break;
      case 'rotate': {
        const [piece]=sources();
        if(!piece||editLocked())break;
        if(ui.unplaced){
          ui.draft.rotate=!ui.draft.rotate;
          message('');
          draw();
          break;
        }
        const sheetNumber=ui.selection.sheetNumber;
        const edit=draftEdit({x:piece.x,y:piece.y,targetSheetNumber:sheetNumber,rotate:true},[piece],null,sheetNumber);
        const anchor=nearestValidCuttingPlacement(state.plan,edit);
        expectedEdit=piece;
        if(anchor)invoke('onEdit',[{...edit,...anchor}],'Деталь повёрнута.');
        else{
          invoke('onEdit',[{...edit,kind:'unplace'}],
            'Деталь повёрнута и снята с листа. Разместите её из списка неразмещённых деталей.');
        }
        break;
      }
      case 'load': if (ui.variant) invoke('onLoad',[ui.variant],'Вариант открыт.'); break;
      case 'save-current': {
        const current=state.variants.find(row=>String(row.id)===String(state.activeVariantId));
        if (current) invoke('onSave',[current.name],'Правки сохранены.');
        break;
      }
      case 'save': {
        const name=ui.variantName.trim();
        if (!name) {
          field('variant-name')?.focus();
          message('Введите имя варианта.','error','variant');
        } else invoke('onSave',[name],'Вариант сохранён.');
        break;
      }
      case 'remove':
        if (!ui.variant) break;
        if (ui.removeRequested) {
          ui.removeRequested=false;
          invoke('onRemoveVariant',[ui.variant],'Вариант удалён.');
        } else {
          ui.removeRequested=true;
          draw();
          message('Нажмите «Удалить вариант» ещё раз для подтверждения.','status','variant');
        }
        break;
      case 'reserve': invoke('onReserve',[state.activeVariantId]); break;
      case 'release': ui.applyRequested=false; invoke('onRelease',[state.activeVariantId]); break;
      case 'apply-stock':
        if (ui.applyRequested) {
          ui.applyRequested=false;
          invoke('onApply',[state.activeVariantId]);
        } else {
          ui.applyRequested=true;
          draw();
          container.querySelector('[data-cw-action="cancel-apply"]')?.focus({preventScroll:true});
        }
        break;
      case 'cancel-apply':
        ui.applyRequested=false;
        draw();
        container.querySelector('[data-cw-action="apply-stock"]')?.focus({preventScroll:true});
        break;
    }
  }

  container.addEventListener('click',event=>{
    const thumbnail=event.target.closest('[data-cw-sheet]');
    if(thumbnail&&!locked()){
      visitSheet(Number(thumbnail.dataset.cwSheet));
      container.querySelector('[data-cw-sheet="'+ui.sheet+'"]')?.focus({preventScroll:true});
      return;
    }
    const unplaced=event.target.closest('[data-cw-unplaced]');
    if(unplaced&&ignoreClick)return;
    if(unplaced&&!editLocked()){
      void placeOnCurrentSheet(Number(unplaced.dataset.cwUnplaced));
      return;
    }
    const placementSettings=event.target.closest('[data-cw-unplaced-settings]');
    if(placementSettings&&!editLocked()){
      const current=sheet(),piece=group()?.unplaced[Number(placementSettings.dataset.cwUnplacedSettings)]?.manualPlacement;
      if(!current||!piece)return;
      selectPiece();
      ui.unplaced={...piece,pendingPlacement:true};
      ui.draft={targetSheetNumber:current.number,x:current.stock.trim,y:current.stock.trim,rotate:false};
      message('');
      draw();
      const settings=container.querySelector('[data-cw-action="ignore-grain"]');
      settings?.focus({preventScroll:true});
      settings?.scrollIntoView({block:'nearest'});
      return;
    }
    const action=event.target.closest('[data-cw-action]');
    if (action) {
      if (!action.disabled) runAction(action.dataset.cwAction);
      return;
    }
    const map=event.target.closest('[data-cw-map]');
    if (!map||locked()||ignoreClick) return;
    const current=sheet(),piece=findPart(current,event.target.closest('[data-cw-piece]')?.dataset.cwPiece);
    if(!piece)return;
    if(ui.grouping||!editLocked()&&(event.ctrlKey||event.metaKey||event.shiftKey)){
      ui.grouping=true;
      togglePiece(current,piece);
    }else selectPiece(current,piece);
    message('');
    draw();
  });

  container.addEventListener('change',event=>{
    if (locked()) return;
    const {cwField,cwGroupPiece}=event.target.dataset,value=event.target.value;
    if(cwField==='snap-to-cuts'){
      ui.snapToCuts=event.target.checked;
      try{localStorage.setItem(snapPreference,ui.snapToCuts?'on':'off');}catch{/* Keep the choice for this session. */}
      return;
    }
    if(['recalc-direction','recalc-order','recalc-part-order','recalc-priority','recalc-budget'].includes(cwField)){
      ui.recalcPreserveLayout=false;
      if(cwField==='recalc-direction')ui.recalcDirection=value;
      if(cwField==='recalc-order')ui.recalcOrder=value;
      if(cwField==='recalc-part-order')ui.recalcPartOrder=value;
      if(cwField==='recalc-priority')ui.recalcPriority=value;
      if(cwField==='recalc-budget')ui.recalcBudget=Number(value);
      draw();
      return;
    }
    if (cwGroupPiece&&ui.grouping) {
      const current=sheet(),piece=findPart(current,cwGroupPiece);
      if (piece) togglePiece(current,piece);
      draw();
      return;
    }
    if (cwField==='material') {
      ui.material=value;
      ui.zoom=1;
      visitSheet(group()?.sheets[0]?.number??null);
    }
    if (cwField==='sheet') visitSheet(findSheet(group(),value)?.number);
    if (cwField==='piece') {
      selectPiece(sheet(),value?findPart(sheet(),value):null);
      message('');
      draw();
    }
    if (cwField==='target'&&ui.draft) {
      ui.draft.targetSheetNumber=findSheet(group(),value).number;
      ui.sheet=ui.draft.targetSheetNumber;
      message('');
      draw(false);
    }
    if (cwField==='variant') {
      ui.variant=value||null;
      ui.removeRequested=false;
      draw();
    }
  });

  container.addEventListener('input',event=>{
    const {cwField}=event.target.dataset;
    if (cwField==='variant-name') ui.variantName=event.target.value;
    if (ui.draft&&['x','y'].includes(cwField)) {
      ui.draft[cwField]=event.target.value;
      message('');
      refreshGhost();
    }
  });

  container.addEventListener('keydown',event=>{
    const {cwPiece,cwField}=event.target.dataset;
    if (['variant-name','x','y'].includes(cwField)&&event.key==='Enter') {
      event.preventDefault();
      if (cwField==='variant-name') runAction('save');
      else applyDraft();
      return;
    }
    if (!cwPiece||locked()) return;
    const current=sheet(),stock=current.stock??group().sheet;
    const step=event.shiftKey?10:1;
    const horizontalStep=cuttingOriginOnRight(stock.origin)?-step:step;
    const directions={ArrowLeft:[-horizontalStep,0],ArrowRight:[horizontalStep,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
    const direction=directions[event.key],piece=findPart(current,cwPiece);
    if (!piece||(!direction&&![' ','Enter'].includes(event.key))) return;
    event.preventDefault();
    if (ui.grouping||!editLocked()&&(event.shiftKey||event.ctrlKey||event.metaKey)&&!direction) {
      ui.grouping=true;
      if (!direction) togglePiece(current,piece);
      draw();
      return;
    }
    if (!selectedOn(ui.selection,current).has(cwPiece)) selectPiece(current,piece);
    const parts=sources(),anchor=bounds(parts);
    if (direction&&!editLocked()&&(parts.length>1||!piece.grainGroup)) {
      const [dx,dy]=direction;
      const x=toNumber(ui.draft.x),y=toNumber(ui.draft.y);
      const draft={...ui.draft,x:round((Number.isFinite(x)?x:anchor.x)+dx),y:round((Number.isFinite(y)?y:anchor.y)+dy)};
      const edit=draftEdit(draft,parts,false,current.number);
      const snapped=nearestValidCuttingPlacement(state.plan,edit);
      if(snapped)Object.assign(ui.draft,snapped);
    }
    draw();
  });

  return {render,reset,showError:text=>message(text,'error')};
}
