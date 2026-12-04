import {createCncDragResolver} from './cnc-layout-move.js';
import {cncBlankBounds} from './cnc-sheet-labels.js';
import {cncAllowedRotations} from './cnc-nesting.js';
import {mm} from './drawing-svg.js';

const snapPreference='mebelview.cutting.snapToCuts';
let snapToCuts=true;

// The preview uses the same Cartesian geometry as the DXF. The inspector
// measures from the top-left corner of the sheet to the top of the blank.
export function mountCncLayoutEditor(container,{sheet,sheets,selectedIndex,say,options,onMove,onSettings,onTooling,toolingFeedback,inspector,snapTools}){
  const svg=container.querySelector('svg.cnc-preview'),plane=svg.querySelector('g');
  const groups=[...svg.querySelectorAll('g[data-placement-index]')];
  const zones=[...svg.querySelectorAll('[data-clearance-index]')];
  const snapBar=document.createElement('div'),snapLabel=document.createElement('label'),snap=document.createElement('input');
  snapBar.className='cnc-snap-tools';
  snap.type='checkbox';snap.dataset.edit='snap-to-cuts';
  try{snapToCuts=localStorage.getItem(snapPreference)!=='off';}catch{}
  snap.checked=snapToCuts;
  snap.onchange=()=>{
    snapToCuts=snap.checked;
    try{localStorage.setItem(snapPreference,snap.checked?'on':'off');}catch{}
  };
  snapLabel.append(snap,say('Привязка к линиям фрезы','Snap to cutter centrelines'));
  snapBar.append(snapLabel);
  if(snapTools)snapTools.append(snapBar);
  else svg.before(snapBar);
  const bar=document.createElement('section');
  bar.className='cnc-part-inspector';
  bar.innerHTML='<header class="cnc-inspector-heading"><h4 data-edit="label"></h4><p data-edit="part-meta" hidden></p></header>'+
    (onTooling?'<fieldset class="cnc-part-tooling" data-edit="tooling" hidden><legend>'+
    say('Фреза и зазор детали','Part cutter and clearance')+'</legend><div class="cnc-inspector-fields">'+
    '<label>'+say('Фреза, мм','Cutter, mm')+
    '<input type="number" inputmode="decimal" min="0.000001" max="100000" step="any" data-edit="tool-diameter" aria-describedby="cnc-tooling-hint cnc-tooling-feedback"></label>'+
    '<label>'+say('Зазор, мм','Gap, mm')+
    '<input type="number" inputmode="decimal" min="0" max="100000" step="any" data-edit="part-gap" aria-describedby="cnc-tooling-hint cnc-tooling-feedback"></label></div>'+
    '<small id="cnc-tooling-hint" class="cnc-inspector-hint">'+
    say('Зазор до соседей и края листа. Пустые поля используют общие значения.','Gap from neighboring parts and the sheet edge. Blank fields use general settings.')+'</small>'+
    '<div class="cnc-inspector-actions"><button type="button" class="button primary" data-edit="apply-tooling">'+
    say('Применить','Apply')+'</button><button type="button" class="button secondary" data-edit="reset-tooling">'+
    say('Сбросить','Reset')+'</button></div><p id="cnc-tooling-feedback" data-edit="tooling-feedback" role="status" hidden></p></fieldset>':'')+
    '<fieldset class="cnc-layout-fields cnc-part-position" hidden><legend>'+say('Положение на листе','Position on sheet')+'</legend>'+
    '<div class="cnc-inspector-fields">'+
    '<label>X, '+say('мм','mm')+'<input type="number" step="any" inputmode="decimal" data-edit="x"></label>'+
    '<label>Y, '+say('мм','mm')+'<input type="number" step="any" inputmode="decimal" data-edit="y"></label>'+
    '<label>'+say('Поворот','Rotation')+'<select data-edit="rotation"></select></label>'+
    '<label>'+say('Лист','Sheet')+'<select data-edit="sheet"></select></label></div>'+
    '<small class="cnc-inspector-hint">'+say('X вправо, Y вниз от левого верхнего угла.','X goes right and Y goes down from the top-left corner.')+'</small>'+
    '<div class="cnc-inspector-actions"><button type="button" class="button secondary" data-edit="apply">'+say('Переместить','Move')+'</button></div></fieldset>'+
    (onSettings?'<button type="button" class="button secondary cnc-inspector-settings" data-edit="settings" hidden>'+say('Настройки детали','Part settings')+'</button>':'');
  (inspector??container).append(bar);
  if(inspector)inspector.hidden=false;
  const el=name=>bar.querySelector('[data-edit="'+name+'"]'),fields=bar.querySelector('.cnc-layout-fields');
  const label=el('label'),inputX=el('x'),inputY=el('y'),rotation=el('rotation'),destination=el('sheet');
  const tooling=el('tooling'),tool=el('tool-diameter'),gap=el('part-gap'),feedback=el('tooling-feedback');
  const meta=el('part-meta'),partSettings=el('settings'),resetTooling=el('reset-tooling');
  snapLabel.title=say('Совмещает траектории фрезы при перетаскивании.','Aligns cutter paths when you drag a part.');
  rotation.title=say('Доступные углы зависят от текстуры.','Available angles depend on grain direction.');
  destination.title=say('Тот же материал и толщина.','Same material and thickness.');
  if(partSettings)partSettings.onclick=()=>{if(!busy&&current!==undefined)onSettings(sheet.placements[current]);};
  let current,drag,busy=false;
  const compact=value=>String(Number(value.toFixed(6)));
  const targetSheet=()=>sheets.find(s=>s.number===Number(destination.value))??sheet;
  function engineY(part,turn,fromTop){
    const {width,height}=cncBlankBounds(part);
    return targetSheet().height-fromTop-(Math.abs(turn-part.rotation)%180===90?width:height);
  }
  const stopDrag=()=>{
    if(!drag)return;
    const {id,group,frame,overlay}=drag;drag=null;
    cancelAnimationFrame(frame);overlay?.remove();
    group.classList.remove('cnc-drag-source');svg.classList.remove('cnc-dragging');
    if(svg.hasPointerCapture(id))svg.releasePointerCapture(id);
  };
  function select(index){
    current=sheet.placements[index]?index:undefined;
    for(const g of groups){
      const selected=Number(g.dataset.placementIndex)===current;
      g.classList.toggle('cnc-selected',selected);g.setAttribute('aria-pressed',String(selected));
    }
    for(const zone of zones)zone.classList.toggle('cnc-clearance-selected',Number(zone.dataset.clearanceIndex)===current);
    fields.hidden=meta.hidden=current===undefined;
    bar.dataset.selected=String(!fields.hidden);
    if(tooling)tooling.hidden=fields.hidden;
    if(partSettings)partSettings.hidden=fields.hidden;
    if(fields.hidden){
      label.textContent=say('Выберите деталь на карте.','Select a part on the sheet.');
      return;
    }
    const p=sheet.placements[current],bounds=cncBlankBounds(p);
    label.textContent=p.label??groups[current].getAttribute('aria-label');
    meta.textContent=mm(bounds.width)+' × '+mm(bounds.height)+' '+say('мм','mm')+
      (p.topFace?' · '+say('Сверху пласть ','Top face ')+p.topFace:'');
    inputX.value=compact(p.x);inputY.value=compact(sheet.height-bounds.top);
    const compatible=sheets.filter(s=>s.material===sheet.material&&s.thickness===sheet.thickness);
    destination.replaceChildren(...compatible.map(s=>new Option('№ '+s.number,s.number,false,s.number===sheet.number)));
    destination.parentElement.hidden=compatible.length<2;
    setRotations(p);
    if(tooling)setTooling(p);
  }
  function updateToolingDefaults(){
    const diameter=tool.valueAsNumber||options.toolDiameter;
    gap.min=String(diameter);
    gap.placeholder=String(Math.max(diameter,options.toolDiameter+(options.clearance??0)));
    const part=sheet.placements[current];
    resetTooling.disabled=!tool.value&&!gap.value&&part.toolDiameter==null&&part.partGap==null;
  }
  function setTooling(part){
    const previous=toolingFeedback?.id===part.id?toolingFeedback:null;
    tool.value=(previous?previous.toolDiameter:part.toolDiameter)??'';
    gap.value=(previous?previous.partGap:part.partGap)??'';
    tool.placeholder=String(options.toolDiameter);
    updateToolingDefaults();
    feedback.hidden=!previous;
    feedback.textContent=previous?.message??'';
  }
  function applyTooling(reset){
    if(busy||current===undefined)return;
    const part=sheet.placements[current];
    if(!reset&&(!tool.reportValidity()||!gap.reportValidity()))return;
    const toolDiameter=!reset&&tool.value?tool.valueAsNumber:undefined;
    const partGap=!reset&&gap.value?gap.valueAsNumber:undefined;
    if(toolDiameter===part.toolDiameter&&partGap===part.partGap){
      tool.value=toolDiameter??'';gap.value=partGap??'';updateToolingDefaults();
      feedback.hidden=true;return;
    }
    busy=onTooling({id:part.id,placementIndex:current,toolDiameter,partGap})!==false;
  }
  if(tooling){
    tool.oninput=()=>{updateToolingDefaults();feedback.hidden=true;};
    gap.oninput=()=>{updateToolingDefaults();feedback.hidden=true;};
    el('apply-tooling').onclick=()=>applyTooling(false);
    resetTooling.onclick=()=>applyTooling(true);
  }
  function setRotations(part){
    const turns=cncAllowedRotations(part,targetSheet());
    rotation.replaceChildren(...turns.map(r=>new Option(r+'°',r,false,r===part.rotation)));
    rotation.disabled=turns.length<=1;
  }
  select(selectedIndex);
  function submit(x,y,snapDistance,targetSheetNumber,turn,rotate=false){
    if(busy||current===undefined)return;
    busy=true;
    onMove({sheetNumber:sheet.number,placementIndex:current,targetSheetNumber,rotation:turn,x,y,snapDistance,nearest:rotate,detachIfBlocked:rotate});
  }
  rotation.onchange=()=>{
    const part=sheet.placements[current],turn=Number(rotation.value);
    if(part&&targetSheet()===sheet&&turn!==part.rotation)submit(part.x,engineY(part,turn,sheet.height-cncBlankBounds(part).top),0,Number(destination.value),turn,true);
  };
  destination.onchange=()=>{if(current!==undefined)setRotations(sheet.placements[current]);};
  el('apply').onclick=()=>{
    if(!Number.isFinite(inputX.valueAsNumber)||!Number.isFinite(inputY.valueAsNumber)){
      const missing=Number.isFinite(inputX.valueAsNumber)?inputY:inputX;
      missing.required=true;missing.reportValidity();return;
    }
    const turn=Number(rotation.value);
    submit(inputX.valueAsNumber,engineY(sheet.placements[current],turn,inputY.valueAsNumber),0,Number(destination.value),turn);
  };
  function location(evt){return new DOMPoint(evt.clientX,evt.clientY).matrixTransform(plane.getScreenCTM().inverse());}
  function down(evt){
    if(busy||drag||evt.button!==0||!evt.isPrimary)return;
    const group=evt.target.closest('g[data-placement-index]');
    select(group?Number(group.dataset.placementIndex):undefined);
    if(!group)return;
    evt.preventDefault();
    group.focus({preventScroll:true});
    const p=sheet.placements[current];
    drag={id:evt.pointerId,group,start:location(evt),startX:evt.clientX,startY:evt.clientY,x:p.x,y:p.y};
    svg.setPointerCapture(evt.pointerId);
  }
  function showTarget(evt){
    if(!drag.moved&&Math.hypot(evt.clientX-drag.startX,evt.clientY-drag.startY)<3)return;
    const at=location(evt),x=drag.x+at.x-drag.start.x,y=drag.y+at.y-drag.start.y;
    if(!drag.moved){
      drag.moved=true;
      drag.resolve=createCncDragResolver(sheet,current,options);
      const ctm=plane.getScreenCTM();
      drag.snapDistance=snap.checked?24/Math.hypot(ctm.a,ctm.b):0;
      const overlay=document.createElementNS(svg.namespaceURI,'g'),guides=document.createElementNS(svg.namespaceURI,'path');
      const ghost=document.createElementNS(svg.namespaceURI,'g');
      ghost.append(...[...drag.group.children].map(child=>child.cloneNode(true)));
      overlay.setAttribute('pointer-events','none');overlay.setAttribute('aria-hidden','true');
      ghost.classList.add('cnc-drag-ghost');guides.classList.add('cnc-drag-guides');
      overlay.append(ghost,guides);plane.append(overlay);
      Object.assign(drag,{overlay,guides,ghost});
      drag.group.classList.add('cnc-drag-source');svg.classList.add('cnc-dragging');
    }
    if(x===drag.rawX&&y===drag.rawY)return;
    drag.rawX=x;drag.rawY=y;
    drag.target=drag.resolve(x,y,{nearest:true,snapDistance:drag.snapDistance});
    const target=drag.target??{x,y};
    drag.ghost.classList.toggle('cnc-invalid',!drag.target);
    drag.ghost.setAttribute('transform','translate('+(target.x-drag.x)+' '+(target.y-drag.y)+')');
    drag.guides.setAttribute('d',(drag.target?.guides??[]).map(({axis,value})=>
      axis==='x'?'M'+value+' 0V'+sheet.height:'M0 '+value+'H'+sheet.width).join(' '));
    inputX.value=compact(target.x);
    inputY.value=compact(sheet.height-target.y-cncBlankBounds(sheet.placements[current]).height);
  }
  function move(evt){
    if(!drag||evt.pointerId!==drag.id)return;
    drag.pointer=evt;
    if(!drag.frame)drag.frame=requestAnimationFrame(()=>{
      drag.frame=0;
      showTarget(drag.pointer);
    });
  }
  function up(evt){
    if(!drag||drag.id!==evt.pointerId)return;
    showTarget(evt);
    const {moved,x,y,target}=drag;
    stopDrag();
    if(!moved)return;
    if(!target||Math.hypot(target.x-x,target.y-y)<1e-7){select(current);return;}
    // Validate the exact coordinates shown in the ghost again in the worker.
    submit(target.x,target.y,0,sheet.number,sheet.placements[current].rotation);
  }
  function cancel(evt){
    if(!drag||(evt?.pointerId!==undefined&&drag.id!==evt.pointerId))return;
    stopDrag();select(current);
  }
  function key(evt){
    if(evt.key==='Escape'){cancel();return;}
    const group=evt.target.closest('g[data-placement-index]');
    if(!group||busy||drag||evt.altKey||evt.ctrlKey||evt.metaKey)return;
    const index=Number(group.dataset.placementIndex);
    if([' ','Enter'].includes(evt.key)){evt.preventDefault();select(index);return;}
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[evt.key];
    if(!delta)return;
    evt.preventDefault();evt.stopPropagation();select(index);
    const step=evt.shiftKey?10:1,p=sheet.placements[index];
    submit(p.x+delta[0]*step,p.y+delta[1]*step,0,sheet.number,p.rotation);
  }
  for(const g of groups){
    g.setAttribute('tabindex','0');g.setAttribute('role','button');
  }
  if(current!==undefined&&document.activeElement===document.body)groups[current].focus({preventScroll:true});
  const listeners={pointerdown:down,pointermove:move,pointerup:up,pointercancel:cancel,lostpointercapture:cancel,keydown:key};
  for(const [type,fn] of Object.entries(listeners))svg.addEventListener(type,fn);
  return ()=>{
    for(const [type,fn] of Object.entries(listeners))svg.removeEventListener(type,fn);
    stopDrag();snapBar.remove();bar.remove();
    if(inspector)inspector.hidden=true;
  };
}
