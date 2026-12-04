import * as THREE from '/vendor/three.module.js';
import { PanelVisibility, visibleInHierarchy } from './panel-visibility.js';
import { SIDES, viewSize, projectPoint } from './drawing-data.js';
import { drawingSVG, mm, escapeText, operationSummary, operationsInView, operationPoints, operationCircle } from './drawing-svg.js';
import {hiddenOperation} from './drawing-xray.js';
import {nearestHoleTarget} from './drawing-pick.js';
import {bandsInView,bandNote} from './drawing-bands.js';
import {holeDimensionReferences} from './drawing-dimensions.js';
import {drawingFastenerLabels,fastenerDimensions,nativeFastenerLookup} from './drawing-fastener-dimensions.js';
import {machiningType,machiningBounds,remainingThickness,machiningRadii,boundaryLengths} from './drawing-machining.js';
import {isDrawingFloor} from './room-names.js';
import {hardwareContourMaterial} from './hardware-contours.js';
import {partDrawingPng} from './viewer-screenshot.js';

const $=id=>document.getElementById(id);
const filterShowsHoles=filter=>['all','machining','hole'].includes(filter);
const drawingTabs={view:'Вид',dimensions:'Размеры',operations:'Обработки',bands:'Кромки'};
const layerCheckbox=(key,label)=>`<label><input type="checkbox" data-layer="${key}"> ${label}</label>`;

export class PartDrawings {
  constructor({invalidate,focusSide}) {
    this.invalidate=invalidate; this.focusSide=focusSide; this.parts=[];this.picker=null;this.part=null;this.side='A';this.selected=null;this.zoom=1;this.xray=false;
    this.nearestEdges=false;this.allHoleDimensions=false;this.dimensionHoleIds=null;this.fastenerDimension='';this.fastenerHoleIds=null;
    this.savingPng=false;
    this.hoverScene=new THREE.Scene();
    const hoverStyle={color:0xf2bc45,transparent:true,opacity:.85,depthWrite:false,toneMapped:false};
    this.hoverMaterial=new THREE.LineBasicMaterial(hoverStyle);
    this.hoverContourMaterial=hardwareContourMaterial(hoverStyle);
    this.hoverEdges=[];
    this.layers={showBands:true,operationLabels:false,isolate:false};
    try{const saved=JSON.parse(localStorage.getItem('bazisview.drawing.layers')||'{}');for(const key of Object.keys(this.layers))if(typeof saved[key]==='boolean')this.layers[key]=saved[key];}catch{}
    try {this.nearestEdges=localStorage.getItem('bazisview.drawing.nearestEdges')==='true';}catch{}
    const dialog=document.createElement('dialog');dialog.id='drawing-dialog';dialog.className='drawing-dialog';dialog.setAttribute('aria-labelledby','drawing-title');
    dialog.innerHTML=`<header class="drawing-header"><div><span class="eyebrow">ЧЕРТЁЖ ДЕТАЛИ</span><h2 id="drawing-title">Выберите деталь</h2><p id="drawing-material"></p></div><button id="drawing-close" class="button secondary" aria-label="Закрыть чертёж">Закрыть</button></header>
      <div class="drawing-part-picker"><label for="drawing-part">Деталь модели</label><select id="drawing-part"></select><span id="drawing-size"></span></div>
      <p id="drawing-error" class="form-error" role="alert" hidden></p>
      <div id="drawing-content" class="drawing-content">
        <aside class="drawing-inspector" aria-label="Настройки чертежа">
          <div id="drawing-tabs" class="drawing-tabs" role="tablist" aria-label="Настройки чертежа">${Object.entries(drawingTabs).map(([id,label])=>`<button id="drawing-tab-${id}" type="button" role="tab" aria-controls="drawing-panel-${id}" aria-selected="${id==='view'}" tabindex="${id==='view'?0:-1}">${label}</button>`).join('')}</div>
          <section id="drawing-panel-view" class="drawing-tab-panel" role="tabpanel" aria-labelledby="drawing-tab-view">
            <div id="drawing-sides" class="drawing-sides" role="group" aria-label="Стороны детали">${Object.entries(SIDES).map(([id,name])=>`<button type="button" class="button secondary" data-side="${id}" aria-pressed="false">${name}</button>`).join('')}</div>
            <select id="drawing-side" class="drawing-side-picker" aria-label="Сторона детали">${Object.entries(SIDES).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select>
            <div class="drawing-actions"><button id="drawing-focus" type="button" class="button secondary">Показать в модели</button><button id="drawing-save" type="button" class="button secondary">Скачать SVG</button></div>
            <label class="drawing-xray-toggle drawing-view-xray"><input id="drawing-xray" type="checkbox" aria-describedby="drawing-xray-hint"> Рентген</label>
            <p id="drawing-xray-hint" class="drawing-xray-hint" hidden>Серый пунктир — скрытая обработка.</p>
            <p id="drawing-orientation" class="drawing-orientation"></p>
          </section>
          <section id="drawing-panel-dimensions" class="drawing-tab-panel" role="tabpanel" aria-labelledby="drawing-tab-dimensions" hidden>
            <label class="drawing-xray-toggle"><input id="drawing-nearest-edges" type="checkbox"> Центры от ближайших краёв</label>
            <button id="drawing-all-hole-dimensions" type="button" class="button secondary drawing-all-hole-dimensions" aria-pressed="false">Показать все размеры присадки</button>
            <label for="drawing-fastener-dimensions">Размеры по типу крепежа</label>
            <select id="drawing-fastener-dimensions" aria-controls="drawing-svg"><option value="">Выберите тип крепежа</option></select>
            <button id="drawing-pick-dimensions" type="button" class="button secondary drawing-all-hole-dimensions" aria-pressed="false" aria-controls="drawing-svg">Выбрать размеры</button>
            <button id="drawing-clear-dimensions" type="button" class="button secondary" hidden>Очистить выбор</button>
            <button id="drawing-save-png" type="button" class="button primary">Скачать PNG</button>
          </section>
          <section id="drawing-panel-operations" class="drawing-tab-panel" role="tabpanel" aria-labelledby="drawing-tab-operations" hidden>
            <label for="drawing-filter">На чертеже и в списке</label>
            <select id="drawing-filter"><option value="machining">Все обработки</option><option value="hole">Отверстия</option><option value="groove">Пазы и углубления</option><option value="cutout">Сквозные вырезы</option><option value="contour">Участки контура</option><option value="clip">Подрезки</option><option value="all">Все элементы</option></select>
            <div class="drawing-layer-options">${layerCheckbox('operationLabels','Номера обработок')}${layerCheckbox('isolate','Только выбранная обработка')}</div>
            <label for="drawing-active-operation">Выбранный элемент</label><select id="drawing-active-operation"></select>
            <section id="drawing-operation" class="drawing-operation" aria-live="polite"></section>
            <div class="drawing-operation-list"><p id="drawing-count" role="status"></p><div id="drawing-operations" class="drawing-operations"></div></div>
          </section>
          <section id="drawing-panel-bands" class="drawing-tab-panel" role="tabpanel" aria-labelledby="drawing-tab-bands" hidden>
            <div class="drawing-layer-options">${layerCheckbox('showBands','Кромки на чертеже')}</div>
            <div class="drawing-band-info"><h3 id="drawing-bands-title">Кромки</h3><section id="drawing-bands" aria-labelledby="drawing-bands-title"></section></div>
          </section>
        </aside>
        <section class="drawing-paper-area" aria-label="Чертёж с размерами">
          <div class="drawing-zoom"><button id="drawing-smaller" type="button" class="button secondary" aria-label="Уменьшить чертёж">−</button><button id="drawing-fit" type="button" class="button secondary">Вписать</button><button id="drawing-larger" type="button" class="button secondary" aria-label="Увеличить чертёж">+</button><span id="drawing-zoom-value">100%</span><button id="drawing-zoom-selected" type="button" class="button secondary" disabled>Увеличить выбранное</button></div>
          <div id="drawing-selection-summary" class="drawing-selection-summary" aria-live="polite"></div>
          <div id="drawing-paper" class="drawing-paper"><div id="drawing-svg"></div></div>
          <p class="drawing-caption">Синий — паз или углубление. Фиолетовый пунктир — сквозной вырез. Зелёный — кромка. Оранжевый — выбранный элемент.</p>
        </section>
      </div>
      <footer class="drawing-footer"><p>Размеры указаны в миллиметрах. Отступы считаются от габарита контура этого вида, без добавления толщины кромки. Перед сверлением сверьте сторону и размеры с конструктором.</p><div id="drawing-notes"></div></footer>`;
    // Keeping the dialog inside the viewport also works while it is fullscreen.
    $('viewport').append(dialog);this.dialog=dialog;
    const hardware=document.createElement('section');hardware.className='drawing-part-hardware';hardware.hidden=true;
    hardware.innerHTML='<h3>Фурнитура и крепёж</h3><p id="drawing-hardware-status" role="status"></p><ul id="drawing-hardware-list"></ul>';
    dialog.querySelector('.drawing-footer').before(hardware);
    this.hardware=hardware;
    const tabs=[...$('drawing-tabs').querySelectorAll('[role="tab"]')];
    $('drawing-tabs').onclick=event=>{
      const tab=event.target.closest('[role="tab"]');
      if(tab)this.selectTab(tab);
    };
    $('drawing-tabs').onkeydown=event=>{
      const index=tabs.indexOf(event.target);
      const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if(index<0||next===undefined)return;
      event.preventDefault();
      this.selectTab(tabs[next]);
      tabs[next].focus();
    };
    const activeSelect=$('drawing-active-operation');
    activeSelect.onchange=()=>{this.fastenerDimension='';this.dimensionHoleIds=null;this.allHoleDimensions=false;this.selected=activeSelect.value||null;this.render();};
    dialog.querySelectorAll('[data-layer]').forEach(input=>{input.checked=this.layers[input.dataset.layer];input.onchange=()=>{this.layers[input.dataset.layer]=input.checked;try{localStorage.setItem('bazisview.drawing.layers',JSON.stringify(this.layers));}catch{}this.render();};});
    const zoomSelected=$('drawing-zoom-selected');
    zoomSelected.onclick=()=>{if(!this.selected)return;this.setZoom(4);const target=$('drawing-svg').querySelector(`[data-operation="${this.selected}"]`),paper=$('drawing-paper');if(target){const a=target.getBoundingClientRect(),b=paper.getBoundingClientRect();paper.scrollBy(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2);paper.scrollIntoView({block:'start'});}};
    $('drawing-nearest-edges').checked=this.nearestEdges;
    $('drawing-nearest-edges').onchange=()=>{this.nearestEdges=$('drawing-nearest-edges').checked;try{localStorage.setItem('bazisview.drawing.nearestEdges',String(this.nearestEdges));}catch{}this.render();};
    const allDimensions=$('drawing-all-hole-dimensions');
    allDimensions.onclick=()=>{
      this.fastenerDimension='';
      this.dimensionHoleIds=null;
      this.allHoleDimensions=!this.allHoleDimensions;
      this.selected=null;
      const filter=$('drawing-filter');
      if(this.allHoleDimensions&&!filterShowsHoles(filter.value))filter.value='hole';
      this.render();
    };
    $('drawing-fastener-dimensions').onchange=event=>{
      this.fastenerDimension=event.target.value;
      this.dimensionHoleIds=null;this.allHoleDimensions=false;this.selected=null;
      const filter=$('drawing-filter');
      if(this.fastenerDimension&&!filterShowsHoles(filter.value))filter.value='hole';
      this.render();
    };
    $('drawing-pick-dimensions').onclick=()=>{
      this.fastenerDimension='';
      this.dimensionHoleIds=this.dimensionHoleIds?null:new Set();
      this.allHoleDimensions=false;this.selected=null;
      const filter=$('drawing-filter');
      if(this.dimensionHoleIds&&!filterShowsHoles(filter.value))filter.value='hole';
      this.render();
    };
    $('drawing-clear-dimensions').onclick=()=>{
      this.dimensionHoleIds?.clear();this.render();
      $('drawing-pick-dimensions').focus({preventScroll:true});
    };
    $('drawing-xray').onchange=()=>{
      this.xray=$('drawing-xray').checked;
      if(this.dimensionHoleIds&&!this.xray){
        const visibleIds=new Set(operationsInView(this.part.userData.drawing,this.side,'hole').map(h=>h.id));
        for(const id of this.dimensionHoleIds)if(!visibleIds.has(id))this.dimensionHoleIds.delete(id);
        if(!visibleIds.size)this.dimensionHoleIds=null;
      }
      this.render();
    };
    $('drawing-close').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{this.picker?.clearSelection();this.invalidate();});
    $('drawing-part').onchange=e=>this.show(this.parts[Number(e.target.value)]);
    $('drawing-filter').onchange=()=>{if(!filterShowsHoles($('drawing-filter').value)){this.fastenerDimension='';this.allHoleDimensions=false;this.dimensionHoleIds=null;}this.render();};
    const selectSide=side=>{if(side!==this.side)this.dimensionHoleIds=null;this.side=side;this.selected=null;this.render();};
    $('drawing-sides').onclick=e=>{const side=e.target.closest('[data-side]')?.dataset.side;if(side)selectSide(side);};
    $('drawing-side').onchange=e=>selectSide(e.target.value);
    const choose=e=>{
      const target=e.target.closest('[data-operation]'),fromList=$('drawing-operations').contains(target),fromBand=$('drawing-bands').contains(target),focused=target===document.activeElement;
      let id=target?.dataset.operation;
      // Keep labels, list buttons and keyboard selection literal. For a click
      // on the hole/its enlarged target, choose the closest overlapping hole.
      if(!fromList&&e.type==='click'&&e.detail>0&&!e.target.closest('text')&&target?.querySelector('.hole-hit')){
        const svg=target.ownerSVGElement,matrix=target.getScreenCTM();
        if(matrix){
          const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
          const holes=[...svg.querySelectorAll('.hole-hit')].map(c=>({id:c.parentElement.dataset.operation,x:c.cx.baseVal.value,y:c.cy.baseVal.value,radius:c.r.baseVal.value}));
          id=nearestHoleTarget(holes,point.x,point.y,id);
        }
      }
      if(id){
        const fromDrawing=$('drawing-svg').contains(target);
        const chosen=operationsInView(this.part.userData.drawing,this.side,$('drawing-filter').value,{xray:this.xray}).find(o=>o.id===id);
        if(this.dimensionHoleIds&&(fromDrawing||fromList)){
          if(chosen?.kind!=='hole')return;
          if(!this.dimensionHoleIds.delete(id))this.dimensionHoleIds.add(id);
        }else{
          this.fastenerDimension='';
          this.dimensionHoleIds=null;
          if(!chosen)$('drawing-filter').value='all';
          this.allHoleDimensions=false;this.selected=id;
          if(!fromDrawing||!matchMedia('(max-width: 900px)').matches)this.selectTab($('drawing-tab-operations'));
        }
        this.render();
        if(focused){
          const focusTarget=fromBand?$('drawing-active-operation'):(fromList?$('drawing-operations'):$('drawing-svg')).querySelector(`[data-operation="${id}"]`);
          focusTarget?.focus({preventScroll:true});
        }
        if(!this.dimensionHoleIds&&(fromList||fromBand))$('drawing-content').scrollIntoView({block:'start'});
      }
    };
    $('drawing-operations').onclick=choose;$('drawing-svg').onclick=choose;
    $('drawing-bands').onclick=choose;
    $('drawing-operation').onclick=choose;
    $('drawing-svg').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(e);}};
    $('drawing-larger').onclick=()=>this.setZoom(Math.min(4,this.zoom+.5));
    $('drawing-smaller').onclick=()=>this.setZoom(Math.max(1,this.zoom-.5));
    $('drawing-fit').onclick=()=>{this.setZoom(1);$('drawing-paper').scrollTo(0,0);};
    $('drawing-focus').onclick=()=>{const part=this.part,side=this.side;if(!part||part.userData.bentPanel||part.userData.drawing?.bent)return;dialog.close();this.focusSide(part,side);};
    $('drawing-save').onclick=()=>this.downloadDrawing('svg');
    $('drawing-save-png').onclick=()=>this.downloadDrawing('png');
    $('drawing-choose-part').onclick=()=>{if(this.parts.length)this.show(this.part||this.parts[0]);};
  }
  reset(){this.clearHover();if(this.dialog.open)this.dialog.close();this.picker?.dispose();this.picker=null;this.parts=[];this.part=null;this.getPartNumbers=null;this.positions=null;this.pendingPositions=null;this.loadPartHardware=null;this.resolveFastener=null;this.hardware.hidden=true;for(const id of ['drawing-part','drawing-svg','drawing-operations','drawing-operation','drawing-notes','drawing-bands','drawing-hardware-list','drawing-hardware-status'])$(id).replaceChildren();}
  setModel(root,meshes,getPartNumbers,hardwareContext){
    this.reset();this.getPartNumbers=getPartNumbers;this.picker=new PanelVisibility(root,meshes,{includeProfiles:true});
    let lookup,fasteners;
    this.resolveFastener=(part,hole)=>(fasteners??=nativeFastenerLookup(root))(part,hole);
    this.loadPartHardware=()=>lookup??=import('./drawing-part-hardware.js')
      .then(({createPartHardwareLookup})=>createPartHardwareLookup(root,hardwareContext))
      .catch(error=>{lookup=null;throw error;});
    root.traverse(n=>{if(n.userData.drawing&&!isDrawingFloor(n))this.parts.push(n);});
    this.parts.sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true})||(a.userData.objectId-b.userData.objectId));
    this.parts.forEach((part,i)=>$('drawing-part').add(new Option(this.partOptionText(part),String(i))));
    $('drawing-choose-part').disabled=!this.parts.length;
  }
  position(part){return this.positions?.get(part)??(part.userData.bazisPosition||part.userData.bazisDesignation);}
  partOptionText(part){
    const d=part.userData.drawing,position=this.position(part);
    return `${d.name}${position?' · Поз. '+position:''}${d.bent?' · Развёртка':''}${d.dimensions?' · '+d.dimensions.map(mm).join(' × '):''}`;
  }
  loadPositions(){
    if(!this.getPartNumbers||this.positions||this.pendingPositions)return;
    const getPartNumbers=this.getPartNumbers;
    this.pendingPositions=getPartNumbers().then(parts=>{
      if(this.getPartNumbers!==getPartNumbers)return;
      this.positions=new Map(parts.map(({node,displayNumber,number})=>[node,displayNumber||number]));
      this.parts.forEach((part,index)=>{$('drawing-part').options[index].textContent=this.partOptionText(part);});
    }).catch(error=>console.error('Не удалось прочитать номера деталей',error)).finally(()=>{
      if(this.getPartNumbers!==getPartNumbers)return;
      this.pendingPositions=null;
      if(this.dialog.open)this.render();
    });
  }
  target(ray){
    const part=this.picker?.pick(ray);
    return part?.userData.drawing&&!isDrawingFloor(part)?part:null;
  }
  hover(ray){
    const part=this.target(ray);
    if(part===this.hoverPart)return;
    this.clearHover();
    if(!part)return;
    this.hoverPart=part;
    for(const mesh of this.picker.panelMeshes.get(part)||[]){
      const outlines=mesh.children.filter(child=>child.isLine&&child.userData.category==='outline');
      for(const source of outlines){
        const line=new THREE.LineSegments(source.geometry,source.geometry.getAttribute('contourAlways')?this.hoverContourMaterial:this.hoverMaterial);
        line.matrixAutoUpdate=false;
        this.hoverScene.add(line);
        this.hoverEdges.push({source,line});
      }
    }
    this.invalidate();
  }
  clearHover(){
    if(!this.hoverPart)return;
    this.hoverPart=null;this.hoverEdges.length=0;this.hoverScene.clear();this.invalidate();
  }
  renderHover(renderer,camera){
    if(!this.hoverEdges.length)return;
    for(const {source,line} of this.hoverEdges){
      line.visible=visibleInHierarchy(source.parent);
      if(!line.visible)continue;
      source.updateWorldMatrix(true,false);
      line.matrix.copy(source.matrixWorld);line.matrixWorldNeedsUpdate=true;
    }
    const autoClear=renderer.autoClear;
    try{renderer.autoClear=false;renderer.render(this.hoverScene,camera);}
    finally{renderer.autoClear=autoClear;}
  }
  show(part){
    if(!part||isDrawingFloor(part))return;
    if(!this.dialog.open)this.selectTab($('drawing-tab-view'));
    this.clearHover();this.loadPositions();this.part=part;this.selected=null;this.allHoleDimensions=false;this.dimensionHoleIds=null;this.fastenerDimension='';$('drawing-filter').value='machining';
    this.picker.clearSelection();this.picker.toggle(part);this.invalidate();
    const d=part.userData.drawing;
    this.side=!d.error&&operationsInView(d,'B').filter(o=>o.kind!=='contour').length>operationsInView(d,'A').filter(o=>o.kind!=='contour').length?'B':'A';
    if(!d.error&&d.dimensions[2]>Math.max(d.dimensions[0],d.dimensions[1])*2)this.side=d.dimensions[0]>=d.dimensions[1]?'top':'right';
    $('drawing-part').value=String(this.parts.indexOf(part));this.setZoom(1);this.render();
    if(!this.dialog.open)this.dialog.showModal();this.dialog.scrollTop=0;
    this.showHardware(part);
  }
  async showHardware(part){
    const load=this.loadPartHardware;
    if(!load)return;
    this.hardware.hidden=false;
    const status=$('drawing-hardware-status'),list=$('drawing-hardware-list');
    status.textContent='Определяем фурнитуру…';list.replaceChildren();
    try{
      const lookup=await load();
      if(this.part!==part||this.loadPartHardware!==load)return;
      const rows=lookup(part);
      list.innerHTML=rows.map(({name,code})=>`<li>${escapeText(name)}${code?` <small>· ${escapeText(code)}</small>`:''}</li>`).join('');
      status.textContent=rows.length?'':'Связанная фурнитура не найдена.';
    }catch(error){
      if(this.part!==part||this.loadPartHardware!==load)return;
      status.textContent='Не удалось определить фурнитуру для детали.';
      console.error(status.textContent,error);
    }
  }
  selectTab(tab){
    for(const button of $('drawing-tabs').children){
      const selected=button===tab;
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex=selected?0:-1;
      $(button.getAttribute('aria-controls')).hidden=!selected;
    }
    const details=$('drawing-selection-details');
    if(details)details.hidden=tab.id==='drawing-tab-operations';
  }
  setZoom(value){
    const paper=$('drawing-paper'),svg=$('drawing-svg'),x=svg.clientWidth?(paper.scrollLeft+paper.clientWidth/2)/svg.clientWidth:.5,y=svg.clientHeight?(paper.scrollTop+paper.clientHeight/2)/svg.clientHeight:.5;
    this.zoom=value;svg.style.width=`${value*100}%`;paper.classList.toggle('zoomed',value>1);
    paper.scrollLeft=x*svg.clientWidth-paper.clientWidth/2;paper.scrollTop=y*svg.clientHeight-paper.clientHeight/2;
    $('drawing-zoom-value').textContent=`${Math.round(value*100)}%`;$('drawing-smaller').disabled=value<=1;$('drawing-larger').disabled=value>=4;
  }
  svgMarkup(standalone=false){
    return drawingSVG(this.part.userData.drawing,this.side,this.selected,{
      standalone,position:this.position(this.part),xray:this.xray,nearestEdges:this.nearestEdges,
      allHoleDimensions:this.allHoleDimensions,dimensionHoleIds:this.fastenerHoleIds??this.dimensionHoleIds,
      ...this.layers,filter:$('drawing-filter').value
    });
  }
  updateDownloadButtons(){
    const unavailable=!this.part||!!this.part.userData.drawing.error||!!this.pendingPositions;
    $('drawing-save').disabled=unavailable;
    const button=$('drawing-save-png');
    button.disabled=unavailable||this.savingPng;
    button.setAttribute('aria-busy',String(this.savingPng));
    button.textContent=this.savingPng?'Готовим PNG…':'Скачать PNG';
  }
  async downloadDrawing(format){
    const part=this.part;
    if(!part||part.userData.drawing.error||this.pendingPositions)return;
    const png=format==='png';
    if(png&&this.savingPng)return;
    const d=part.userData.drawing,position=this.position(part);
    const filename=`${d.name}${position?'-'+position:''}-${this.side}${d.bent?'-развёртка':''}.${format}`.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_');
    if(png){this.savingPng=true;this.updateDownloadButtons();}
    const errorBox=$('drawing-error');
    errorBox.hidden=true;
    try{
      const svg=this.svgMarkup(true);
      const blob=png?await partDrawingPng(svg):new Blob([svg],{type:'image/svg+xml;charset=utf-8'});
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      try{
        link.href=url;link.download=filename;link.hidden=true;
        this.dialog.append(link);link.click();
      }finally{
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
      }
    }catch(error){
      console.error('Ошибка сохранения чертежа',error);
      if(this.part===part){
        errorBox.textContent=`Не удалось сохранить ${format.toUpperCase()}. Попробуйте ещё раз.`;
        errorBox.hidden=false;
      }
    }finally{
      if(png){this.savingPng=false;this.updateDownloadButtons();}
    }
  }
  render(){
    if(!this.part)return;const d=this.part.userData.drawing;
    const allDimensions=$('drawing-all-hole-dimensions');
    const holes=d.error?[]:operationsInView(d,this.side,'hole',{xray:this.xray}),holeCount=holes.length;
    const groups=fastenerDimensions(holes,hole=>this.resolveFastener?.(this.part,hole)),fastenerSelect=$('drawing-fastener-dimensions');
    if(this.fastenerDimension&&!groups.has(this.fastenerDimension))groups.set(this.fastenerDimension,new Set());
    this.fastenerHoleIds=groups.get(this.fastenerDimension)??null;
    fastenerSelect.replaceChildren(new Option(groups.size?'Выберите тип крепежа':'Крепёж на этом виде не определён',''),
      ...Object.entries(drawingFastenerLabels).filter(([type])=>groups.has(type)).map(([type,label])=>new Option(label+' · '+groups.get(type).size,type)));
    fastenerSelect.value=this.fastenerDimension;
    fastenerSelect.disabled=!groups.size;
    const pickDimensions=$('drawing-pick-dimensions'),clearDimensions=$('drawing-clear-dimensions');
    pickDimensions.disabled=!holeCount&&!this.dimensionHoleIds;
    pickDimensions.setAttribute('aria-pressed',String(!!this.dimensionHoleIds));
    clearDimensions.hidden=!this.dimensionHoleIds;
    clearDimensions.disabled=!this.dimensionHoleIds?.size;
    allDimensions.disabled=!!d.error||!holeCount&&!this.allHoleDimensions;
    allDimensions.textContent=this.allHoleDimensions?'Скрыть размеры присадки':'Показать все размеры присадки';
    allDimensions.setAttribute('aria-pressed',String(this.allHoleDimensions));
    $('drawing-xray-hint').hidden=!this.xray||!!d.error;$('drawing-xray').disabled=!!d.error;
    $('drawing-nearest-edges').disabled=!!d.error;
    $('drawing-title').textContent=d.name+(d.bent?' · Развёртка':'');$('drawing-material').textContent=d.material?.replace(/[\r\n]+/g,' · ')||'';
    $('drawing-error').hidden=!d.error;$('drawing-error').textContent=d.error||'';$('drawing-content').hidden=!!d.error;
    this.updateDownloadButtons();$('drawing-focus').disabled=!!d.error||!!d.bent;
    $('drawing-focus').title=d.bent?'Стороны развёртки не совпадают со сторонами гнутой детали.':'';
    if(d.error){$('drawing-size').textContent='Чертёж недоступен';$('drawing-notes').replaceChildren();return;}
    $('drawing-size').textContent=`${d.bent?'Заготовка до гибки · ':''}${d.dimensions.map(mm).join(' × ')} мм · отверстий: ${d.holes.length} · фрезеровок: ${d.grooves.length} · вырезов: ${(d.cutouts||[]).length}`;
    const datum=({A:'Ноль — слева снизу на стороне A. Толщина направлена от B к A.',B:'Сторона B показана с обратной стороны: расположение по горизонтали зеркальное относительно A.',left:'Торец X−: длина идёт от Y+ к Y−, толщина — от B к A.',right:'Торец X+: длина идёт от Y− к Y+, толщина — от B к A.',bottom:'Торец Y−: длина идёт от X+ к X−, толщина — от A к B.',top:'Торец Y+: длина идёт от X− к X+, толщина — от A к B.'})[this.side];
    $('drawing-orientation').textContent=datum+(d.bent?' Стороны относятся к развёртке до гибки.':'');
    $('drawing-side').value=this.side;
    $('drawing-sides').querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.side===this.side)));
    const bands=bandsInView(d,this.side);
    $('drawing-bands-title').textContent=`Кромки · ${bands.length}`;
    $('drawing-bands').innerHTML=`<p>${escapeText(bandNote(d,this.side))}</p>`+(bands.length?`<ul>${bands.map(b=>`<li><button class="drawing-band-pick" data-operation="${b.contourId}" aria-pressed="${this.selected===b.contourId}"><strong>${b.label} · ${b.location} · ${b.thickness>0?mm(b.thickness)+' мм':'толщина не указана'}</strong><span>${escapeText(b.material.replace(/[\r\n]+/g,' · '))}</span></button></li>`).join('')}</ul>`:'');

    const ops=operationsInView(d,this.side,$('drawing-filter').value,{xray:this.xray});
    const op=ops.find(o=>o.id===this.selected);if(!op)this.selected=null;
    $('drawing-active-operation').innerHTML='<option value="">Общий вид — без выбора</option>'+ops.map(o=>`<option value="${o.id}">${escapeText(o.label+' · '+o.name+' · '+operationSummary(o))}</option>`).join('');
    $('drawing-active-operation').value=this.selected||'';
    $('drawing-zoom-selected').disabled=!op;
    const summary=$('drawing-selection-summary');
    summary.hidden=!op&&!this.allHoleDimensions&&!this.dimensionHoleIds&&!this.fastenerHoleIds;
    if(this.fastenerHoleIds){
      const label=drawingFastenerLabels[this.fastenerDimension];
      summary.textContent=this.fastenerHoleIds.size?label+' · '+`Показано отверстий: ${this.fastenerHoleIds.size}.`:'На этом виде нет отверстий под выбранный крепёж.';
    }else if(this.dimensionHoleIds){
      summary.textContent=this.dimensionHoleIds.size
        ?`Выбрано отверстий: ${this.dimensionHoleIds.size}. Повторное нажатие снимает выбор.`
        :'Нажмите на отверстия, чтобы показать их размеры X и Y.';
    }else if(op){
      summary.innerHTML=`<span><strong>${op.label} · ${escapeText(operationSummary(op))}</strong>${op.name?' · '+escapeText(op.name):''}</span><div><button type="button" class="button secondary" id="drawing-selection-details" ${$('drawing-panel-operations').hidden?'':'hidden'}>Параметры</button><button type="button" class="button secondary" id="drawing-clear-selection">Снять выбор</button></div>`;
      $('drawing-clear-selection').onclick=()=>{this.selected=null;this.render();};
      $('drawing-selection-details').onclick=()=>{
        const tab=$('drawing-tab-operations');
        this.selectTab(tab);tab.focus({preventScroll:true});$('drawing-content').scrollIntoView({block:'start'});
      };
    }else if(this.allHoleDimensions){
      summary.textContent=holeCount?`Показаны отступы до центров отверстий: ${holeCount}. Нажмите на отверстие, чтобы посмотреть диаметр и глубину.`:'На этом виде нет отверстий.';
    }else summary.replaceChildren();
    const hidden=o=>this.xray&&hiddenOperation(o,this.side,d.dimensions);
    $('drawing-count').textContent=`${SIDES[this.side]} · элементов: ${ops.length}${this.xray?' · скрытых: '+ops.filter(hidden).length:''}`;
    const dimensionIds=this.fastenerHoleIds??this.dimensionHoleIds;
    $('drawing-operations').innerHTML=ops.length?ops.map(o=>`<button class="drawing-op${hidden(o)?' is-hidden-operation':''}" data-operation="${o.id}" aria-pressed="${dimensionIds?dimensionIds.has(o.id):o.id===this.selected}" ${this.dimensionHoleIds&&o.kind!=='hole'?'disabled':''}><strong>${o.label} · ${escapeText(operationSummary(o))}</strong><span>${escapeText(o.name)}${hidden(o)?' · скрыто на этом виде':''}${o.uncertain?.length?' · требует сверки':''}</span></button>`).join(''):'<p class="drawing-empty">На этом виде таких элементов не найдено.</p>';
    $('drawing-svg').innerHTML=this.svgMarkup();
    const notes=[...d.warnings,...d.holes.filter(h=>h.uncertain.length).map(h=>`${h.label}: ${h.uncertain.join(' ')}`),...d.grooves.filter(g=>g.uncertain.length).map(g=>`${g.label}: ${g.uncertain.join(' ')}`)];
    if(d.bent)notes.unshift('Развёртка гнутой панели: размеры относятся к заготовке до гибки. Присадка по собранной детали здесь не показана.');
    if(d.holes.some(h=>h.side==='angled'))notes.push(this.xray?'Наклонные отверстия показаны в проекции; направление сверления нужно сверить с исходным чертежом.':'Наклонные отверстия не нанесены на стандартные виды.');
    $('drawing-notes').innerHTML=notes.map(n=>`<p class="drawing-warning">${escapeText(n)}</p>`).join('');
    this.renderOperation(op,d);
  }
  renderOperation(op,d){
    const host=$('drawing-operation');if(!op){host.innerHTML='<h3>Параметры обработки</h3><p>Выберите элемент ниже или нажмите на его область на чертеже.</p>';return;}
    const [w,h]=viewSize(this.side,d.dimensions),p=operationPoints(op,this.side,d,{xray:this.xray})[0],rows=[];
    if(this.xray&&['hole','groove'].includes(op.kind))rows.push(['На этом виде',hiddenOperation(op,this.side,d.dimensions)?'Скрытая обработка':'Видимый вход']);
    if(op.kind==='hole'){
      rows.push(['Диаметр',`Ø${mm(op.diameter)} мм`],['Глубина',`${mm(op.depth)} мм${op.through?' · сквозное':''}`],['Сторона входа',SIDES[op.side]||'Наклонная'],['Центр от левого края',`${mm(p[0])} мм`],['Центр от правого края',`${mm(w-p[0])} мм`],['Центр от нижнего края',`${mm(p[1])} мм`],['Центр от верхнего края',`${mm(h-p[1])} мм`]);
      if(this.nearestEdges){
        const refs=holeDimensionReferences(p,w,h,true);
        rows.splice(rows.length-4,4,[`X · ${refs.x.label} до центра`,`${mm(refs.x.distance)} мм`],[`Y · ${refs.y.label} до центра`,`${mm(refs.y.distance)} мм`]);
      }
    }else if(op.kind==='groove'||op.kind==='cutout'){
      const b=machiningBounds(operationPoints(op,this.side,d,{xray:this.xray})),remaining=remainingThickness(op,d.dimensions[2]);
      rows.push(['Тип',machiningType(op)],['Толщина детали',`${mm(d.dimensions[2])} мм`],['Глубина обработки',`${mm(op.depth)} мм${remaining===0?' · насквозь':''}`]);
      if(op.kind==='groove')rows.push(['Сторона входа',op.sides.map(s=>SIDES[s]).join(', ')||'Внутри детали'],[op.sourceKind==='pocket'?'Габарит X углубления':'Ширина профиля',`${mm(op.width)} мм`],[op.sourceKind==='pocket'?'Габарит Y углубления':'Длина траектории',`${mm(op.length)} мм`]);
      if(op.kind==='cutout'&&(op.edge||op.edges)){
        const edges=(op.edges||[op.edge]).map(edge=>this.side==='B'?({left:'right',right:'left'})[edge]||edge:edge);
        rows.push(['Расположение на виде',edges.map(edge=>({left:'Слева',right:'Справа',bottom:'Снизу',top:'Сверху'})[edge]).join(' / ')],['Источник','Форма внешнего контура БАЗИС']);
      }
      const radii=machiningRadii(op);if(radii.length)rows.push([op.kind==='cutout'?'Радиусы контура':'Радиусы обработки',radii.map(r=>'R'+mm(r)).join(' / ')+' мм']);
      if(remaining!==null)rows.push(['Остаток по этой обработке',`${mm(remaining)} мм`]);
      const circle=operationCircle(op,this.side,d);
      if(circle){
        const [x,y]=circle.center;
        rows.push(['Диаметр',`Ø${mm(circle.radius*2)} мм`],['Радиус',`R${mm(circle.radius)} мм`]);
        if(this.nearestEdges){const refs=holeDimensionReferences(circle.center,w,h,true);rows.push([`X · ${refs.x.label} до центра`,`${mm(refs.x.distance)} мм`],[`Y · ${refs.y.label} до центра`,`${mm(refs.y.distance)} мм`]);}
        else rows.push(['Центр от левого края',`${mm(x)} мм`],['Центр от правого края',`${mm(w-x)} мм`],['Центр от нижнего края',`${mm(y)} мм`],['Центр от верхнего края',`${mm(h-y)} мм`]);
      }else rows.push(['Габарит обработки на виде',`${mm(b.width)} × ${mm(b.height)} мм`],['Слева до габарита · X',`${mm(b.x)} мм`],['Снизу до габарита · Y',`${mm(b.y)} мм`],['Справа до габарита',`${mm(w-b.right)} мм`],['Сверху до габарита',`${mm(h-b.top)} мм`]);
    }else if(op.kind==='clip'){
      rows.push(['Наклон плоскости к A',`${mm(op.angle)}°`]);op.points.forEach((p,i)=>rows.push([`Конец ${i+1} · X / Y`,`${mm(p[0])} / ${mm(p[1])} мм`]));
      rows.push(['Привязка','Линия в габарите вида; контур подрезан этой плоскостью.']);
    }else{
      rows.push(['Размер',operationSummary(op)+' мм']);
      for(const key of ['a','b','c'])if(op[key]){const p=projectPoint([...op[key],0],this.side,d.dimensions);rows.push([{a:'Начало · X / Y',b:'Конец · X / Y',c:'Центр · X / Y'}[key],`${mm(p[0])} / ${mm(p[1])} мм`]);}
      const butt=d.butts.find(b=>b.element===Number(op.id.slice(1))-1);if(butt)rows.push(['Кромка',butt.material],['Толщина кромки',`${mm(butt.thickness)} мм`]);
    }
    const lengths=boundaryLengths(op),segments=lengths.length&&['A','B'].includes(this.side)?`<h3 class="drawing-boundary-title">Стороны выреза</h3><div class="drawing-boundary-sides">${lengths.map((s,i)=>s.contourId?`<button class="drawing-band-pick" data-operation="${s.contourId}">Сторона ${i+1} · ${mm(s.length)} мм</button>`:`<p>Сторона ${i+1} · ${mm(s.length)} мм</p>`).join('')}</div>`:'';
    host.innerHTML=`<h3>${op.label} · ${escapeText(op.name)}</h3><dl>${rows.map(([label,value])=>`<div><dt>${escapeText(label)}</dt><dd>${escapeText(value)}</dd></div>`).join('')}</dl>${segments}${op.kind==='groove'?'<p class="drawing-caption">Остаток рассчитан для одной обработки; пересекающиеся выборки могут его уменьшить.</p>':''}${(op.uncertain||[]).map(n=>`<p class="drawing-warning">${escapeText(n)}</p>`).join('')}`;
  }
}
