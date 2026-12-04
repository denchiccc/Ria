import {cuttingMaterials,MAX_CUTTING_PARTS} from './document-cutting-data.js';
import {materialSheetSettings} from './document-sheet-format.js';
import {escapeText as esc,mm} from './drawing-svg.js';
import {documentFileName} from './document-archive.js';
import {getLanguage} from './site-locale.js';
import {cncPartsForMaterial} from './cnc-parts.js';
import {cncLoopSegments} from './cnc-dxf-geometry.js';
import {mountCncLayoutEditor} from './cnc-layout-editor.js';
import {cncBlankBounds,cncMapPartLabel,cncCuttingLabelPlan} from './cnc-sheet-labels.js';
import {mountCncLabelSettings} from './cnc-label-settings.js';
import {downloadDocumentPages,printDocumentPages} from './document-sheet-print.js';
import {nativeFastenerLookup} from './drawing-fastener-dimensions.js';
import {cncMachiningCaption,cncMachiningMark} from './cnc-machining-marks.js';
import {cncAllowedRotations} from './cnc-nesting.js';
import {cncPartTooling} from './cnc-part-tooling.js';

const cutterKey='mebelview.cnc.cutter-mm';
const orientationKey='mebelview.cnc.dxf-orientation';
const sides=['left','right','top','bottom'];
const sessionMargins=new WeakMap();
const sessionLayouts=new WeakMap();
const nextFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
function inputNumber(label,name,value,min){
  return '<label><span>'+esc(label)+'</span><input data-cnc="'+name+'" type="number" inputmode="decimal" min="'+min+'" max="100000" step="any" required value="'+esc(value??'')+'"></label>';
}
function segmentCommand(segment){
  const end=segment.end.join(' ');
  if(segment.kind==='line')return 'L'+end;
  return 'A'+segment.radius+' '+segment.radius+' 0 '+(Math.abs(segment.sweep)>Math.PI?1:0)+' '+(segment.sweep>0?1:0)+' '+end;
}
function loopPath(loop){
  const segments=cncLoopSegments(loop);
  return 'M'+segments[0].start.join(' ')+segments.map(segmentCommand).join('')+'Z';
}
function sheetPreview(sheet,margins,say,sourceFor,options){
  const parts=[],zones=[],types=new Set(),back=new Map();
  let hasCutouts=false;
  for(const [index,placement] of sheet.placements.entries()){
    const {label,profile,cutouts,holes,grooves,topFace,backOperations}=placement;
    const operations=[];
    const inner=cutouts.map(loopPath);
    const bounds=cncBlankBounds(placement);
    const outline=loopPath(profile),custom=placement.toolDiameter!==undefined||placement.partGap!==undefined;
    let tooling='';
    if(custom){
      const {diameter,gap}=cncPartTooling(placement,options);
      tooling=' · '+say('Фреза Ø','Cutter Ø')+mm(diameter)+' '+say('мм','mm')+' · '+say('Зазор ','Gap ')+mm(gap)+' '+say('мм','mm');
      zones.push('<path class="cnc-clearance-zone" data-clearance-index="'+index+'" stroke-width="'+(2*gap)+'" d="'+outline+'"/>');
    }
    const description=esc(label+' · '+mm(bounds.width)+' × '+mm(bounds.height)+' '+say('мм','mm')+
      ' · '+say('Сверху пласть ','Top face ')+topFace+tooling);
    const panel='<path class="cnc-panel" fill-rule="evenodd" d="'+outline+inner.join('')+'"><title>'+description+'</title></path>';
    for(const d of inner)operations.push('<path class="cnc-cutout" d="'+d+'"/>');
    if(inner.length)hasCutouts=true;
    for(const {center,diameter,depth,fastenerType='hole'} of holes){
      types.add(fastenerType);
      const mark=cncMachiningMark(fastenerType);
      operations.push('<circle class="cnc-operation" stroke="'+mark.color+'" cx="'+center[0]+'" cy="'+center[1]+'" r="'+diameter/2+'"><title>'+
        esc(cncMachiningCaption(fastenerType,say)+' · Ø'+mm(diameter)+' · '+say('Глубина ','Depth ')+mm(depth))+'</title></circle>');
    }
    for(const {points,depth} of grooves){
      types.add('groove');
      operations.push('<path class="cnc-operation" stroke="'+cncMachiningMark('groove').color+'" d="'+loopPath(points)+'"><title>'+
        esc(cncMachiningCaption('groove',say)+' · '+say('Глубина ','Depth ')+mm(depth))+'</title></path>');
    }
    if(backOperations){
      const key=JSON.stringify([label,topFace]),prior=back.get(key);
      back.set(key,(prior??0)+backOperations);
    }
    parts.push('<g data-placement="'+index+'" data-placement-index="'+index+'" data-top-face="'+topFace+'" aria-label="'+description+'">'+
      panel+operations.join('')+cncMapPartLabel(placement,sourceFor(placement).part,sheet,bounds)+'</g>');
  }
  const legend=[];
  if(sheet.centerlines.length)legend.push('<span class="cnc-default-legend"><svg viewBox="0 0 18 14" aria-hidden="true"><path d="M1 7h17" stroke="currentColor"/></svg>'+
    esc(say('Ось основной фрезы Ø','Main cutter centreline Ø')+mm(options.toolDiameter)+' '+say('мм','mm'))+'</span>');
  if(zones.length)legend.push('<span class="cnc-clearance-legend"><svg viewBox="0 0 18 14" aria-hidden="true"><path d="M1 7h17" stroke="currentColor"/></svg>'+
    say('Зона зазора детали','Part clearance zone')+'</span>');
  for(const {diameter,layer} of sheet.alternateToolpaths??[]){
    legend.push('<span class="cnc-alternate-legend"><svg viewBox="0 0 18 14" aria-hidden="true"><path d="M1 7h17" stroke="currentColor" stroke-dasharray="4 2"/></svg>'+
      esc(say('Отдельная траектория Ø','Separate toolpath Ø')+mm(diameter)+' '+say('мм','mm')+' · '+layer)+'</span>');
  }
  if(hasCutouts)legend.push('<span class="cnc-cutout"><svg viewBox="0 0 18 14" aria-hidden="true"><path d="M1 7h17" stroke="currentColor"/></svg>'+
    say('Внутренние вырезы','Through cutouts')+'</span>');
  for(const type of types){
    const {color}=cncMachiningMark(type);
    const symbol=type==='groove'?'<path d="M1 7h17" stroke="'+color+'"/>':'<circle cx="9" cy="7" r="5" stroke="'+color+'"/>';
    legend.push('<span data-operation="'+type+'"><svg viewBox="0 0 18 14" aria-hidden="true">'+symbol+'</svg>'+esc(cncMachiningCaption(type,say))+'</span>');
  }
  const faceHint=sheet.placements.some(p=>p.topFace==='B')
    ?'<p class="cnc-field-hint">'+say('B рядом с номером означает, что деталь уложена пластью B вверх.','B next to a part number means face B is up.')+'</p>':'';
  const otherFace=back.size?'<details class="cnc-backside"><summary>'+say('Есть обработки на обороте','Backside operations exist')+
    '</summary><p class="cnc-field-hint">'+say('Звёздочкой отмечены детали с обработками на обороте. Их размеры есть на чертеже детали.','An asterisk marks parts with backside operations. See the part drawing for dimensions.')+'</p><ul>'+
    [...back].map(([key,count])=>{const [name,face]=JSON.parse(key);return '<li>'+esc(name)+' · '+say('пласть ','face ')+(face==='B'?'A':'B')+' · '+count+'</li>';}).join('')+
    '</ul></details>':'';
  const paths=segments=>segments.map(line=>'<path d="M'+line.start.join(' ')+segmentCommand(line)+'"/>').join('');
  const lines=paths(sheet.centerlines),extra=(sheet.alternateToolpaths??[]).map(({centerlines})=>paths(centerlines)).join('');
  const usable='<rect class="cnc-usable" x="'+margins.left+'" y="'+margins.bottom+'" width="'+(sheet.width-margins.left-margins.right)+'" height="'+(sheet.height-margins.top-margins.bottom)+'"/>';
  const markSize=Math.min(sheet.width,sheet.height)*.027;
  const datum='<path class="cnc-origin" d="M0 '+markSize+'V0H'+markSize+'" pointer-events="none"><title>'+say('Начало координат X0 Y0','Origin X0 Y0')+'</title></path>';
  return '<div class="cnc-sheet-frame"><svg class="cnc-preview" aria-label="'+esc(sheet.material)+'" viewBox="0 0 '+sheet.width+' '+sheet.height+'"><g transform="translate(0 '+sheet.height+') scale(1 -1)">'+usable+
    '<g pointer-events="none" aria-hidden="true">'+zones.join('')+'</g>'+parts.join('')+'<g class="cnc-paths" pointer-events="none">'+lines+'</g>'+
    '<g class="cnc-paths cnc-alternate-paths" pointer-events="none">'+extra+'</g></g>'+datum+'</svg></div>'+
    (legend.length?'<div class="cnc-legend">'+legend.join('')+'</div>':'')+faceHint+otherFace;
}

export function mountCncWorkspace(container,context){
  const {report,options,module,model,onSheetChange}=context;
  const language=getLanguage(), say=(ru,en)=>language==='en'?en:ru;
  if(model?.canCreateDrawings===false||model?.canCreateDocumentPacks===false){container.replaceChildren();return ()=>{};}
  const cutting=options.cutting??{}, {materials,excluded}=cuttingMaterials(report,module);
  const cutSettings=()=>context.getCutting?.()??cutting;
  const stampSettings=()=>context.getStamp?.()??options.stamp;
  const rows=materials.map(group=>({group,sheet:materialSheetSettings(group,cutting.materials?.[group.key])}));
  const byMaterial=new Map(rows.map(({group})=>[group.key,group]));
  function sourceFor(placement){
    const [key,index,copy]=JSON.parse(placement.id);
    return {part:byMaterial.get(key).parts[index],copyNumber:copy+1};
  }
  const project=context.source?.root??report;
  const scene=context.source?.root??report.root;
  let fastenerLookup;
  const resolveFastener=(part,hole)=>scene?.userData&&part?.userData?.drawing
    ?(fastenerLookup??=nativeFastenerLookup(scene))(part,hole):null;
  const scope=JSON.stringify([context.viewerId??null,model?.id??null,model?.revision??null,context.source?.blockKey??null,module?.number??'all']);
  const layoutKey='mebelview.cnc.layout.v1.'+scope;
  let layouts=sessionLayouts.get(project);
  if(!layouts){layouts=new Map();sessionLayouts.set(project,layouts);}
  let applied=layouts.get(scope),orientation='landscape';
  try{if(!applied&&model?.id)applied=JSON.parse(localStorage.getItem(layoutKey));
    if(localStorage.getItem(orientationKey)==='portrait')orientation='portrait';}catch{}
  if(!Array.isArray(applied?.edits)||!Array.isArray(applied?.materials)||!applied.diameter)applied=null;
  const marginKey=model?.id?'mebelview.cnc.margin.'+model.id:null;
  let savedDiameter='',saved=sessionMargins.get(project);
  try{savedDiameter=localStorage.getItem(cutterKey)||'';}catch{}
  try{if(!saved&&marginKey)saved=JSON.parse(localStorage.getItem(marginKey));}catch{}
  if(applied){savedDiameter=applied.diameter;saved=applied.margin;}
  const margin=saved?.margin??cutting.trim??10;
  const sideLabels=[say('Слева, мм','Left, mm'),say('Справа, мм','Right, mm'),say('Сверху, мм','Top, mm'),say('Снизу, мм','Bottom, mm')];
  const sheetRows=context.sharedMaterials?'':rows.map(({group,sheet},index)=>'<div class="cnc-material" data-row="'+index+'">'+
    '<label class="cnc-material-name"><input data-cnc="include" type="checkbox" '+((applied&&!context.onMaterialChange?applied.materials.includes(group.key):sheet.included)?'checked':'')+'><span>'+esc(group.material)+'</span><small>'+esc(group.thickness)+' '+say('мм','mm')+'</small></label>'+
    '<div class="cnc-stock-size">'+inputNumber(say('Длина листа, мм','Sheet length, mm'),'length',sheet.length,'0.000001')+
    inputNumber(say('Ширина листа, мм','Sheet width, mm'),'width',sheet.width,'0.000001')+
    '<label><span>'+say('Текстура материала','Sheet grain')+'</span><select data-cnc="grainAxis"><option value="x">'+say('По длине','Lengthwise')+'</option><option value="y" '+(sheet.grainAxis==='y'?'selected':'')+'>'+say('По ширине','Crosswise')+'</option></select></label>'+
    '<label><span>'+say('Вычет толщины кромки','Edge thickness deduction')+'</span><select data-cnc="subtractEdges">'+[['inherit',say('Общие','Default')],['on',say('Вычитать','Deduct')],['off',say('Не вычитать','Skip')]].map(([value,label])=>'<option value="'+value+'" '+((sheet.subtractEdges===true?'on':sheet.subtractEdges===false?'off':'inherit')===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
    '<label class="cnc-toggle"><input data-cnc="respectGrain" type="checkbox" '+(sheet.respectGrain!==false?'checked':'')+'>'+say('Учитывать направление текстуры','Respect grain direction')+'</label></div></div>').join('');
  container.innerHTML='<section class="cnc-workspace"><div class="cnc-config"><h3>'+say('Параметры раскроя','Nesting settings')+'</h3><div class="cnc-fields">'+
    inputNumber(say('Диаметр фрезы, мм','Cutter diameter, mm'),'diameter',savedDiameter,'0.000001')+
    inputNumber(say('Отступ от краёв листа, мм','Sheet edge margin, mm'),'margin',margin,0)+
    '<label class="cnc-toggle"><input type="checkbox" data-cnc="separate" '+(saved?.separate?'checked':'')+'>'+say('По сторонам','Set each edge')+'</label></div>'+
    '<div class="cnc-fields" data-cnc="sides">'+sides.map((side,i)=>inputNumber(sideLabels[i],side,saved?.[side]??margin,0)).join('')+'</div>'+
    '<p class="cnc-field-hint" data-cnc="edge-mode"></p>'+
    (context.getFacades?'<div class="cnc-facade-filter"><label class="cnc-toggle"><input data-cnc="facades-only" type="checkbox" '+(applied?.facadesOnly?'checked':'')+'>'+say('Только выбранные фасады','Selected fronts only')+'</label>'+
      '<span data-cnc="facade-count"></span>'+(context.openFacadePicker?'<button type="button" class="button secondary" data-cnc="pick-fronts">'+say('Выбрать фасады в 3D','Select fronts in 3D')+'</button>':'')+'</div>':'')+
    (context.sharedMaterials?'':'<details class="cnc-materials" open><summary>'+say('Материалы и листы','Materials and sheets')+'<span data-cnc="material-count"></span></summary><div class="cnc-material-list">'+sheetRows+'</div></details>')+
    '<div class="cnc-actions"><button type="button" class="button primary" data-cnc="calculate">'+say('Рассчитать нестинг','Calculate nesting')+'</button>'+
    '<button type="button" class="button secondary" data-cnc="reset-layout" hidden>'+say('Вернуть автоматическую раскладку','Restore automatic layout')+'</button></div></div>'+
    '<div class="cnc-map"><div class="cnc-map-header"><div class="cnc-map-heading"><h3 tabindex="-1">'+say('Карта раскроя','Cutting layout')+'</h3>'+
    '<p class="cnc-status" role="status" aria-live="polite"></p></div><div class="cnc-map-actions">'+
    '<details class="cnc-map-menu" data-cnc="export-menu" name="cnc-map-tools"><summary class="button secondary">'+say('Экспорт','Export')+'</summary>'+
    '<div class="cnc-map-menu-body"><label>'+say('Ориентация листа','Sheet orientation')+'<select data-cnc="orientation"><option value="landscape">'+say('Горизонтально','Landscape')+'</option><option value="portrait">'+say('Вертикально','Portrait')+'</option></select></label>'+
    '<div class="cnc-export-files">'+
    '<button type="button" class="button secondary" data-cnc="maps-pdf" disabled>'+say('Скачать карты PDF','Download layout PDF')+'</button>'+
    '<button type="button" class="button secondary" data-cnc="download" disabled>'+say('Скачать DXF и PDF','Download DXF and PDF')+'</button></div></div></details>'+
    '<details class="cnc-map-menu" data-cnc="labels-menu" name="cnc-map-tools"><summary class="button secondary">'+say('Бирки','Labels')+'</summary>'+
    '<div class="cnc-map-menu-body"><details class="cnc-label-settings" data-cnc="label-settings"></details><div class="cnc-label-output" data-cnc="label-print" hidden></div></div></details>'+
    '<button type="button" class="button primary" data-cnc="apply-layout" disabled>'+say('Применить раскрой','Apply layout')+'</button></div></div>'+
    '<div data-cnc="empty"></div><div class="cnc-results"></div></div></section>';
  const find=name=>container.querySelector('[data-cnc="'+name+'"]'), calculate=find('calculate'),download=find('download'),mapsPdf=find('maps-pdf');
  const readLabelSettings=mountCncLabelSettings(find('label-settings'),{say,canPrintQr:typeof context.getSourceSha256==='function',
    printer:cutting.labelFormat??{},onSave:context.saveLabelSettings});
  const apply=find('apply-layout'),orient=find('orientation');orient.value=orientation;
  const printBar=find('label-print'),exportMenu=find('export-menu'),menus=[exportMenu,find('labels-menu')];
  const closeOutside=event=>{
    for(const menu of menus)if(menu.open&&!menu.contains(event.target))menu.open=false;
  };
  function closeWithKey(event){
    if(event.key!=='Escape')return;
    const open=menus.find(menu=>menu.open);
    if(!open)return;
    event.preventDefault();event.stopPropagation();open.open=false;
    open.querySelector('summary').focus({preventScroll:true});
  }
  container.ownerDocument.addEventListener('pointerdown',closeOutside);
  container.addEventListener('keydown',closeWithKey);
  orient.onchange=()=>{try{localStorage.setItem(orientationKey,orient.value);}catch{}};
  const map=container.querySelector('.cnc-map'),status=map.querySelector('.cnc-status'),results=map.querySelector('.cnc-results');
  const formRows=[...container.querySelectorAll('[data-row]')];
  const edgeMode=find('edge-mode');
  const deductions=formRows.map(row=>row.querySelector('[data-cnc="subtractEdges"]'));
  function enabledMaterials(current=cutSettings()){
    if(context.sharedMaterials){
      return rows.flatMap(({group})=>{
        const sheet=materialSheetSettings(group,current.materials?.[group.key]);
        return sheet.included?[{group,sheet}]:[];
      });
    }
    return formRows.flatMap(row=>{
      const field=k=>row.querySelector('[data-cnc="'+k+'"]');
      if(!field('include').checked)return [];
      const {group,sheet}=rows[Number(row.dataset.row)],deduction=field('subtractEdges').value;
      return [{group,sheet:{...sheet,...current.materials?.[group.key],
        length:field('length').valueAsNumber,width:field('width').valueAsNumber,
        grainAxis:field('grainAxis').value,respectGrain:field('respectGrain').checked,
        subtractEdges:deduction==='inherit'?undefined:deduction==='on'}}];
    });
  }
  const hintText={
    diameter:say('Свою фрезу детали можно задать на карте.','Set a different part cutter on the map.'),
    'pick-fronts':say('Отметьте нужные детали на модели и нажмите «Готово».','Pick the parts on the model and press Done.'),
    grainAxis:say('Укажите, вдоль какой стороны идёт рисунок.','Choose the edge parallel to the grain.'),
    respectGrain:say('Ограничивает поворот деталей на этом материале.','Limits part rotations for this material.'),
    subtractEdges:say('Меняет размер заготовки на кромимых торцах.','Adjusts blank dimensions at banded edges.'),
    'reset-layout':say('Сбрасывает ручные перемещения и отдельные настройки фрезы и зазора.','Resets manual moves and individual cutter and gap settings.'),
    orientation:say('Поворачивает весь лист при экспорте.','Rotates the whole sheet on export.'),
  };
  for(const input of container.querySelectorAll('[data-cnc]')){
    const message=hintText[input.dataset.cnc];
    if(!message)continue;
    const hint=document.createElement('small');hint.className='cnc-field-hint';hint.textContent=message;
    if(input.dataset.cnc==='diameter'){
      hint.classList.add('cnc-main-tool-hint');hint.id='cnc-main-tool-hint';
      find('separate').closest('label').before(hint);input.setAttribute('aria-describedby',hint.id);
    }else if(input.tagName==='BUTTON'){
      const group=document.createElement('div');group.className='cnc-action-with-hint';
      input.before(group);group.append(input,hint);
    }else input.closest('label').append(hint);
  }
  function showFacadeCount(enabled=enabledMaterials()){
    if(!context.getFacades)return;
    const selected=context.getFacades();
    const count=enabled.reduce((sum,{group})=>sum+group.parts.filter(p=>selected.has(p)).length,0);
    find('facade-count').textContent=say('На включённых материалах: ','On enabled materials: ')+count+' / '+selected.size;
  }
  if(find('pick-fronts'))find('pick-fronts').onclick=context.openFacadePicker;
  function showEmptySheet(){
    const enabled=enabledMaterials(),count=find('material-count');
    if(count)count.textContent=enabled.length+' / '+rows.length;
    showFacadeCount(enabled);
    const empty=find('empty'),row=enabled[0];
    const {length,width}=row?.sheet.allowNewSheets===false?row.sheet.stock?.[0]??{}:row?.sheet??{};
    empty.hidden=false;
    empty.innerHTML='<div class="cnc-stage"><div class="cnc-empty-sheet"><strong>'+
      (length>0&&width>0?esc(length)+' × '+esc(width)+' '+say('мм','mm'):say('Лист материала','Material sheet'))+
      '</strong><span>'+(!row?say('Выберите материал для раскроя','Select material for nesting'):!length||!width?say('Укажите размеры листа','Enter the sheet size'):say('Рассчитайте нестинг, чтобы увидеть детали','Calculate nesting to see the parts'))+'</span></div></div>';
    if(length>0&&width>0)empty.querySelector('.cnc-empty-sheet').style.aspectRatio=length+' / '+width;
  }
  showEmptySheet();
  let worker=null,version=0,sheets=[],usedMargins,marginsEdited=!!saved,exportJob=null;
  let disposeEditor,redrawEditor,pendingMove,pendingTooling,signature,configuration,edits=[],dirty=false,runOptions;
  const editing=()=>Boolean(pendingMove||pendingTooling);
  function syncMargins(){
    const separate=find('separate').checked;
    find('margin').disabled=separate;
    find('sides').hidden=!separate;
    for(const side of sides)find(side).disabled=!separate;
  }
  syncMargins();
  function syncEdgeMode(){
    const useModel=cutSettings().edgeSettingsMode==='model';
    edgeMode.textContent=useModel
      ?say('Подрезка и прифуговка по торцам из БАЗИС.','Edge deduction and pre-milling from BAZIS.')
      :say('Подрезка и прифуговка по ручным настройкам.','Edge deduction and pre-milling use manual settings.');
    for(const select of deductions){
      select.disabled=useModel;
      select.closest('label').hidden=useModel;
    }
  }
  syncEdgeMode();
  function invalidate(){
    disposeEditor?.();disposeEditor=redrawEditor=pendingMove=pendingTooling=null;
    version++;worker?.terminate();worker=null;sheets=[];exportJob=null;syncExports();apply.disabled=true;dirty=false;signature=null;edits=[];find('reset-layout').hidden=true;
    find('reset-layout').disabled=false;
    printBar.hidden=true;printBar.replaceChildren();
    calculate.disabled=!rows.length;status.textContent='';results.replaceChildren();syncEdgeMode();showEmptySheet();
  }
  function failure(message){
    calculate.disabled=!rows.length;exportJob=null;download.disabled=mapsPdf.disabled=true;apply.disabled=true;status.textContent=message;
  }
  function hasExportableSheets(){
    return sheets.some(sheet=>sheet.placements.length)&&!sheets.some(sheet=>sheet.error);
  }
  function syncExports(){
    mapsPdf.disabled=download.disabled=!!exportJob||editing()||!hasExportableSheets();
  }
  function lockEditor(){
    syncExports();apply.disabled=calculate.disabled=find('reset-layout').disabled=true;
    results.querySelectorAll('button,input,select').forEach(control=>control.disabled=true);
    printBar.querySelectorAll('button').forEach(button=>button.disabled=true);
  }
  function submitMove(edit){
    if(!worker||editing())return;
    pendingMove=edit;lockEditor();
    status.textContent=say('Проверяем положение детали…','Checking the part position…');
    worker.postMessage({type:'move',edit});
  }
  function submitTooling(edit){
    if(!worker||editing())return false;
    pendingTooling=edit;lockEditor();
    status.textContent=say('Проверяем фрезу и зазор детали…','Checking the part cutter and gap…');
    const {id,toolDiameter,partGap}=edit;
    worker.postMessage({type:'configureTooling',id,toolDiameter,partGap});
    return true;
  }
  function rejectEdit(message,index,toolingFeedback){
    pendingMove=pendingTooling=null;
    if(find('page'))find('page').disabled=false;
    calculate.disabled=find('reset-layout').disabled=false;
    syncExports();
    apply.disabled=!sheets.length||sheets.some(s=>s.error)||!dirty;
    redrawEditor?.(index,toolingFeedback);
    status.textContent=message;
  }
  function display(data){
    disposeEditor?.();disposeEditor=redrawEditor=pendingMove=pendingTooling=null;
    find('empty').hidden=true;
    sheets=data.sheets;calculate.disabled=find('reset-layout').disabled=false;syncExports();
    apply.disabled=!sheets.length||sheets.some(s=>s.error)||!dirty;
    find('reset-layout').hidden=!edits.length;
    const count=sheets.reduce((n,s)=>n+s.placements.length,0);
    status.textContent=say('Листов: ','Sheets: ')+sheets.filter(sheet=>sheet.placements.length).length+say(' · Размещено деталей: ',' · Parts placed: ')+count;
    const issues=[...data.issues,...sheets.filter(s=>s.error).map(s=>({label:'#'+s.number,reason:s.error}))];
    results.innerHTML=(sheets.length?'<div class="cnc-sheet-bar"><label>'+say('Лист','Sheet')+' <select data-cnc="page">'+sheets.map((s,i)=>'<option value="'+i+'">№ '+s.number+' · '+esc(s.material)+' · '+s.width+' × '+s.height+
      (s.stock?.quantity?' · '+esc(s.stock.id):'')+'</option>').join('')+'</select></label><div class="cnc-sheet-tools" data-cnc="sheet-tools"></div></div>'+
      '<div class="cnc-map-body"><div class="cnc-map-canvas"><div data-cnc="preview"></div><div data-cnc="unplaced" hidden></div></div><div class="cnc-inspector" data-cnc="inspector"></div></div>'+
      '<p class="cnc-map-guide">'+say('В Aspire выберите обработку по линии и укажите диаметр фрезы для каждого слоя осей.','In Aspire, machine on the line using the matching cutter diameter for each toolpath layer.')+'</p>':'')+
      (issues.length?'<details class="cnc-map-issues" open><summary>'+say('Требуют проверки','Review required')+' ('+issues.length+')</summary><ul>'+issues.map(i=>'<li>'+esc(i.label)+' — '+esc(i.reason)+'</li>').join('')+'</ul></details>':'');
    printBar.hidden=!sheets.length;
    printBar.replaceChildren();
    if(sheets.length){
      const page=find('page'),preview=find('preview'),waiting=find('unplaced');
      const hint=document.createElement('small');
      hint.className='cnc-field-hint';
      hint.textContent=say('Бирки идут по листам, на каждом — сверху вниз и слева направо.','Labels follow the sheets, top to bottom and left to right on each.');
      const outputLabels=async(all,downloadPdf=false)=>{
        if(editing())return;
        const labelSettings=readLabelSettings();
        if(!labelSettings)return;
        const run=version,stamp=stampSettings(),quantity=Number(stamp?.quantity??1);
        const sheet=sheets[Number(page.value)];
        const title=say('Бирки деталей','Part labels')+(all?'':' · '+say('лист ','sheet ')+sheet.number);
        const filename=documentFileName([report.title,title].filter(Boolean).join(' - '))+'.pdf';
        const plan=cncCuttingLabelPlan(all?sheets.filter(s=>s.placements.length):[sheet],sourceFor,quantity);
        const makePages=async()=>{
          const {cuttingLabelFiles}=await import('./document-cutting-labels.js');
          const sourceSha256=labelSettings.content!=='info'?await context.getSourceSha256():undefined;
          const [file]=await cuttingLabelFiles(plan,stamp,{labelSettings,sourceSha256,productionQr:context.productionQr,cancelled:()=>run!==version});
          return file.pages;
        };
        if(!downloadPdf)return printDocumentPages(makePages,{title,filename,printLabel:say('Печать','Print')});
        status.textContent=say('Готовим PDF с бирками…','Preparing the label PDF…');
        await downloadDocumentPages(await makePages(),title,filename);
        if(run===version)status.textContent=say('PDF с бирками готов.','Label PDF ready.');
      };
      for(const downloadPdf of [false,true]){
        const group=document.createElement('fieldset'),caption=document.createElement('legend');
        caption.textContent=downloadPdf?say('Скачать PDF','Download PDF'):say('Печать','Print');
        group.append(caption);
        for(const all of [false,true]){
          if(all&&sheets.length===1)continue;
          const button=document.createElement('button');
          button.type='button';button.className='button secondary';
          button.dataset.cnc=(all?'all-labels':'sheet-labels')+(downloadPdf?'-pdf':'');
          button.textContent=all?say('Все листы','All sheets'):say('Текущий лист','Current sheet');
          button.onclick=async()=>{
            button.disabled=true;
            try{await outputLabels(all,downloadPdf);}
            catch(error){if(error.name!=='AbortError')status.textContent=error.message;}
            finally{button.disabled=editing();}
          };
          group.append(button);
        }
        printBar.append(group);
      }
      printBar.append(hint);
      if(data.selected)page.value=String(sheets.findIndex(s=>s.number===data.selected.sheetNumber));
      redrawEditor=(index,toolingFeedback)=>{
        disposeEditor?.();
        const sheet=sheets[Number(page.value)];
        const margins=sheet.margins??usedMargins;
        preview.innerHTML=sheetPreview(sheet,margins,say,sourceFor,runOptions);
        disposeEditor=mountCncLayoutEditor(preview,{sheet,sheets,selectedIndex:index,say,options:runOptions,
          inspector:find('inspector'),snapTools:find('sheet-tools'),
          onSettings:context.onPartSettings&&((placement)=>{
            const {part}=sourceFor(placement);
            if(part)context.onPartSettings(part);
          }),onMove:submitMove,onTooling:submitTooling,toolingFeedback});
        const compatible=(data.detached??[]).filter(part=>part.material===sheet.material&&part.thickness===sheet.thickness);
        waiting.replaceChildren();
        waiting.hidden=!compatible.length;
        if(compatible.length){
          const title=document.createElement('p');
          title.textContent=say('Неразмещённые детали этого материала','Unplaced parts in this material');
          waiting.append(title);
          for(const part of compatible){
            const button=document.createElement('button');
            button.type='button';button.className='button secondary';
            button.textContent=say('Разместить','Place')+' '+part.label+' · '+part.rotation+'°';
            button.disabled=!cncAllowedRotations(part,sheet).includes(part.rotation);
            button.onclick=()=>submitMove({unplacedId:part.id,targetSheetNumber:sheet.number,
              x:margins.left,y:sheet.height-margins.top,nearest:true});
            waiting.append(button);
          }
        }
        printBar.querySelectorAll('button').forEach(button=>{
          button.disabled=button.dataset.cnc.startsWith('all-')?!sheets.some(s=>s.placements.length):!sheet.placements.length;
        });
      };
      page.onchange=()=>redrawEditor();
      redrawEditor(data.selected?.placementIndex);
    }
  }
  function saveFile(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;
    container.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  const projectName=documentFileName(report.title??say('Раскрой','Nesting'));
  async function exportMaps(withDxf){
    if(!worker||download.disabled)return;
    const snapshot=sheets,job={run:version};
    const orientation=orient.value,diameter=runOptions.toolDiameter;
    exportJob=job;
    exportMenu.open=false;exportMenu.querySelector('summary').focus({preventScroll:true});
    syncExports();
    const cancelled=()=>exportJob!==job||job.run!==version||sheets!==snapshot||editing();
    const title=say('Карты нестинга','Nesting layouts'),name=title+'.pdf';
    let waitingForArchive=false;
    status.textContent=say('Готовим карты нестинга…','Preparing nesting layouts…');
    try{
      const [{cncSheetDocumentPages},{documentPDF}]=await Promise.all([
        import('./cnc-sheet-documents.js'),import('./document-pdf.js')
      ]);
      const pages=await cncSheetDocumentPages(snapshot,sourceFor,{title:report.title||title,orientation,
        toolDiameter:diameter,stamp:stampSettings(),cutting:context.getPrintSettings?.()??cutSettings(),cancelled});
      const blob=await documentPDF(pages,title,{cancelled});
      if(cancelled())return;
      if(withDxf){
        status.textContent=say('Формируем архив DXF и PDF…','Preparing DXF and PDF archive…');
        worker.postMessage({type:'download',orientation,pdf:{name,blob}});
        waitingForArchive=true;
      }else{
        saveFile(blob,projectName+' - '+name);
        status.textContent=say('Карты PDF готовы.','Layout PDF ready.');
      }
    }catch(error){
      if(!cancelled()&&error.name!=='AbortError')status.textContent=error.message;
    }finally{
      if(exportJob===job&&!waitingForArchive){exportJob=null;syncExports();}
    }
  }
  async function calculateLayout(restore,reveal=false){
    invalidate();const run=version;
    const facadesOnly=find('facades-only')?.checked===true,facades=facadesOnly?context.getFacades():null;
    const currentCutting=cutSettings();
    const enabled=enabledMaterials(currentCutting).filter(({group})=>!facades||group.parts.some(p=>facades.has(p)));
    if(!enabled.length){failure(facades?say('Выберите фасады в 3D и включите их материалы.','Select fronts in 3D and enable their materials.'):say('Выберите хотя бы один материал.','Select at least one material.'));return;}
    const separate=find('separate').checked;
    for(const input of [find('diameter'),...(separate?sides.map(find):[find('margin')])]){
      if(!input.reportValidity())return;
    }
    const toolDiameter=find('diameter').valueAsNumber;
    const margin=Number.isFinite(find('margin').valueAsNumber)?find('margin').valueAsNumber:0;
    usedMargins=Object.fromEntries(sides.map(side=>[side,separate?find(side).valueAsNumber:margin]));
    if(!Number.isFinite(toolDiameter)||toolDiameter<=0)return;
    const quantity=Number(stampSettings()?.quantity??1);
    const activeMaterials={...currentCutting.materials};
    for(const {group,sheet} of enabled)activeMaterials[group.key]=sheet;
    const effectiveCutting={...currentCutting,materials:activeMaterials};
    configuration={materials:enabled.map(({group})=>group.key),diameter:toolDiameter,margin:{separate,margin,...usedMargins},facadesOnly};
    const partCount=enabled.reduce((n,{group})=>n+(facades?group.parts.filter(p=>facades.has(p)).length:group.partCount),0);
    if(!(Number.isSafeInteger(quantity)&&quantity>0)||partCount*quantity>MAX_CUTTING_PARTS){failure(say('Проверьте количество изделий для раскроя.','Check the number of products to nest.'));return;}
    try{localStorage.setItem(cutterKey,String(toolDiameter));}catch{}
    if(marginsEdited){
      const preference={separate,margin,...usedMargins};
      sessionMargins.set(project,preference);
      try{if(marginKey)localStorage.setItem(marginKey,JSON.stringify(preference));}catch{}
    }
    calculate.disabled=true;status.textContent=say('Подготавливаем контуры…','Preparing outlines…');
    try{
      const parts=[],issues=(facades?[]:excluded).map(x=>({label:x.part?.name||'',reason:language==='en'?'Excluded from sheet cutting':x.reason})),stocks=[];
      let lastYield=performance.now();
      const noMargin={left:0,right:0,top:0,bottom:0};
      for(const {group,sheet} of enabled){
        function checkSize(length,width,margins){
          if(!(length>0&&length<=100000&&width>0&&width<=100000))throw Error(group.material+' · '+say('Укажите размеры листа или остатка.','Enter the sheet or offcut size.'));
          if(length<=margins.left+margins.right||width<=margins.top+margins.bottom)throw Error(group.material+' · '+say('Поля занимают весь лист. Проверьте размеры.','Margins consume the entire sheet. Check its size.'));
        }
        const stock=(sheet.stock??[]).map(item=>{
          const margins=item.trim===false?noMargin:usedMargins;
          checkSize(item.length,item.width,margins);
          if(!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>100000)throw Error(group.material+' · '+say('Укажите количество листов или остатков.','Enter the number of sheets or offcuts.'));
          return {id:item.id,kind:item.kind,sheetWidth:item.length,sheetHeight:item.width,quantity:item.quantity,margins,grainAxis:item.grainAxis||sheet.grainAxis};
        });
        const allowNewSheets=sheet.allowNewSheets!==false;
        if(allowNewSheets)checkSize(sheet.length,sheet.width,usedMargins);
        else if(!stock.length)throw Error(group.material+' · '+say('Добавьте лист или остаток либо разрешите новые листы.','Add sheets or offcuts, or allow new sheets.'));
        stocks.push({material:group.material,thickness:group.thickness,sheetWidth:sheet.length,sheetHeight:sheet.width,grainAxis:sheet.grainAxis,allowNewSheets,stock});
        for(let i=0;i<group.parts.length;i+=16){
          if(i===0||performance.now()-lastYield>30){await nextFrame();if(run!==version)return;lastYield=performance.now();}
          const batch=cncPartsForMaterial({...group,parts:group.parts.slice(i,i+16)},effectiveCutting,sheet,quantity,language,i,
            facades&&((p)=>facades.has(p)),resolveFastener);
          parts.push(...batch.parts);issues.push(...batch.issues);
        }
      }
      if(!parts.length){display({sheets:[],issues});return;}
      status.textContent=say('Размещаем детали и строим оси фрезы…','Nesting parts and calculating cutter centrelines…');
      worker=new Worker(new URL('./cnc-worker.js?v=20261204-cnc-part-tooling',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{
        if(run!==version)return;
        if(data.type==='ready'){
          configuration.origin=data.origin;
          signature=data.signature;edits=data.restored?applied.edits.slice():[];
          dirty=Boolean(applied&&!data.restored);display(data);
          if(data.restored)status.textContent=say('Ручной раскрой восстановлен.','Saved layout restored.');
          else if(restore&&applied)status.textContent=say('Параметры изменились. Построена новая карта.','Settings changed. A new layout was calculated.');
          else if(dirty)status.textContent=say('Восстановлена автоматическая раскладка. Нажмите «Применить раскрой», чтобы сохранить её.','Automatic placement restored. Choose Apply layout to keep it.');
          if(reveal&&sheets.length&&matchMedia('(max-width:820px)').matches){
            map.scrollIntoView({block:'start',inline:'nearest'});map.querySelector('h3').focus({preventScroll:true});
          }
        }
        if(data.type==='moved'){
          const rotated=pendingMove?.detachIfBlocked;
          edits.push(data.edit);dirty=true;display(data);
          status.textContent=data.detachedPart
            ?say('Деталь повёрнута и снята с листа. Выберите лист и разместите её из списка.','Part rotated and taken off the sheet. Select a sheet and place it from the list.')
            :rotated?say('Деталь повёрнута. Примените раскрой, чтобы сохранить положение.','Part rotated. Apply the layout to save its position.')
            :say('Деталь перемещена. Примените раскрой, чтобы сохранить расположение.','Part moved. Apply the layout to save its position.');
        }
        if(data.type==='moveRejected'){
          rejectEdit(data.message,pendingMove?.placementIndex);
        }
        if(data.type==='configuredTooling'){
          edits.push(data.edit);dirty=true;display(data);
          status.textContent=say('Настройки детали применены. Нажмите «Применить раскрой», чтобы сохранить их.','Part settings applied. Choose Apply layout to save them.');
        }
        if(data.type==='toolingRejected'){
          if(!pendingTooling)return;
          rejectEdit(data.message,pendingTooling.placementIndex,{...pendingTooling,message:data.message});
        }
        if(data.type==='error')failure(data.message);
        if(data.type==='download'){
          saveFile(data.blob,projectName+'-CNC-DXF.zip');exportJob=null;syncExports();
          if(!editing())status.textContent=say('Архив DXF и PDF готов.','DXF and PDF archive ready.');
        }
      };
      worker.onerror=()=>failure(say('Не удалось выполнить расчёт. Повторите попытку.','Calculation failed. Please try again.'));
      runOptions={stocks,toolDiameter,clearance:0,margin,margins:usedMargins,origin:'top-left'};
      worker.postMessage({type:'calculate',parts,issues,language,options:runOptions,saved:restore&&applied?{signature:applied.signature,edits:applied.edits,origin:applied.origin}:null});
    }catch(e){if(run===version)failure(e.message);}
  }
  calculate.onclick=()=>{
    // Editing a parameter already invalidates the plan. An unchanged form
    // must never discard an unapplied placement on an extra Calculate click.
    if(dirty&&edits.length){
      status.textContent=say('Раскладка готова. Нажмите «Применить раскрой», чтобы сохранить правки.','Layout ready. Choose Apply layout to save your edits.');
    }else void calculateLayout(true,true);
  };
  find('reset-layout').onclick=()=>calculateLayout(false);
  apply.onclick=()=>{
    if(!signature||apply.disabled)return;
    applied={...configuration,signature,edits:edits.slice()};
    layouts.set(scope,applied);
    let persisted=false;
    try{if(model?.id){localStorage.setItem(layoutKey,JSON.stringify(applied));persisted=true;}}catch{}
    dirty=false;apply.disabled=true;
    status.textContent=persisted?say('Раскрой применён и сохранён в этом браузере.','Layout applied and saved in this browser.'):
      say('Раскрой применён для этой вкладки.','Layout applied for this tab.');
  };
  download.onclick=()=>exportMaps(true);
  mapsPdf.onclick=()=>exportMaps(false);
  const syncMaterialRows=new Map();
  for(const row of formRows){
    const materialKey=rows[Number(row.dataset.row)].group.key;
    const sync=()=>{
      const included=row.querySelector('[data-cnc="include"]').checked;
      row.classList.toggle('is-included',included);
      row.querySelector('.cnc-stock-size').hidden=!included;
      for(const input of row.querySelectorAll('[type=number]'))input.disabled=!included;
    };
    syncMaterialRows.set(materialKey,included=>{
      row.querySelector('[data-cnc="include"]').checked=included;sync();
    });
    sync();
    row.querySelector('[data-cnc="include"]').onchange=e=>{
      sync();context.onMaterialChange?.(materialKey,'included',e.target.checked);
    };
    for(const field of ['grainAxis','respectGrain','subtractEdges']){
      row.querySelector('[data-cnc="'+field+'"]').onchange=e=>{
        context.onMaterialChange?.(materialKey,field,field==='respectGrain'?e.target.checked:e.target.value);
      };
    }
    for(const input of row.querySelectorAll('[type=number]'))input.onchange=()=>{
      const [length,width]=[...row.querySelectorAll('[type=number]')].map(el=>el.valueAsNumber);
      if(length>0&&width>0)onSheetChange?.(rows[Number(row.dataset.row)].group.key,{length,width});
    };
  }
  const edit=event=>{
    if(!event.target.matches('.cnc-config input,.cnc-config select'))return;
    if(['separate','margin',...sides].includes(event.target.dataset.cnc))marginsEdited=true;
    if(event.target===find('separate'))syncMargins();
    if(event.target===find('margin'))for(const side of sides)find(side).value=event.target.value;
    invalidate();
  };
  container.addEventListener('input',edit);
  if(!rows.length){calculate.disabled=true;status.textContent=say('Нет плитных деталей для раскроя.','There are no sheet parts to nest.');}
  if(applied&&rows.length)void calculateLayout(true);
  const dispose=()=>{
    container.removeEventListener('input',edit);
    container.removeEventListener('keydown',closeWithKey);
    container.ownerDocument.removeEventListener('pointerdown',closeOutside);
    invalidate();container.replaceChildren();
  };
  dispose.invalidate=invalidate;
  dispose.syncMaterial=(key,included)=>syncMaterialRows.get(key)?.(included);
  dispose.facadesChanged=()=>{if(find('facades-only')?.checked)invalidate();else showFacadeCount();};
  dispose.materialSheets=key=>{
    const group=rows.find(row=>row.group.key===key)?.group;
    if(!group)return;
    return {sheets:sheets.filter(s=>s.material===group.material&&s.thickness===group.thickness).map(s=>({
      number:s.number,stock:{length:s.width,width:s.height},
      placements:s.placements.map(p=>({part:group.parts[JSON.parse(p.id)[1]]}))
    }))};
  };
  return dispose;
}
