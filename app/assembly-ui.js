import {documentLabel,documentMessage} from './document-locale.js';
import {getLanguage} from './site-locale.js';
import * as THREE from '/vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { BlockSelection, createAssembly, pickAssemblyItem, assemblyViewBounds } from './assembly-data.js';
import { PanelVisibility, visibleInHierarchy } from './panel-visibility.js';
import { escapeText, mm } from './drawing-svg.js';
import { XRayView, configureViewPixelRatio } from './xray-view.js';
import { ViewerZoom } from './viewer-zoom.js';
import { HardwareHighlight, hardwareLegend } from './hardware-highlight.js';
import {MirrorView} from './mirror-view.js';
import {ASSEMBLY_VIEWS} from './assembly-views.js';
import {assemblyLabelLayout,clipAssemblyGuide} from './assembly-label-layout.js';
import {collectModelNoteRecords,modelNoteOwnerLabel} from './model-note-records.js';
import {assemblyBlockHardwareRows} from './assembly-block-hardware.js';
import {createDocumentModelLocator,modelLocatorSVG} from './document-model-locator.js';
import {documentData} from './document-data.js';
import {wrapDocumentText} from './document-pages.js';

const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const hardwareQuantity=Object.fromEntries(['ru','en'].map(language=>[language,new Intl.NumberFormat(language,{maximumFractionDigits:6})]));
const hardwareTitle='Фурнитура и крепёж блока';
const hardwareEmpty='В этом блоке нет фурнитуры и крепежа.';
const hardwareUnavailable='Не удалось сформировать список фурнитуры и крепежа.';
const formatHardwareQuantity=row=>`${hardwareQuantity[getLanguage()].format(row.quantity)} ${['шт.','компл.','м','м²'].includes(row.unit)?documentLabel(row.unit):row.unit}`;
function itemDescription(item){
  const drawing=item.source.userData.drawing,details=[item.kind==='hardware'?documentLabel('Крепёж / фурнитура'):item.kind==='object'?documentLabel('3D-объект'):documentLabel('Деталь'),`№${item.id}`];
  if(drawing?.dimensions?.length===3)details.push(drawing.dimensions.map(mm).join(' × ')+documentLabel(' мм'));
  if(drawing?.material)details.push(drawing.material);
  return details.join(' · ');
}
function machiningDescription(item){
  const d=item?.source.userData.drawing;if(!d||d.error)return '';
  return [['Отверстия',d.holes],['Пазы и выборки',d.grooves],['Вырезы',d.cutouts],['Участки с кромкой',d.butts]].filter(([,items])=>items?.length).map(([label,items])=>`${label}: ${items.length}`).join(' · ');
}
export class AssemblyDrawings {
  constructor({invalidate,cancelPanels,openPart,openDocuments,beforeDocumentPick,getModelInventory}) {
    this.getModelInventory=getModelInventory;
    this.openDocuments=openDocuments;this.beforeDocumentPick=beforeDocumentPick;
    this.invalidate=invalidate;this.cancelPanels=cancelPanels;this.openPart=openPart;this.picking=false;this.selection=null;this.dirty=true;
    const dialog=document.createElement('dialog');dialog.id='assembly-dialog';dialog.className='assembly-dialog';dialog.setAttribute('aria-labelledby','assembly-title');
    dialog.innerHTML=`<header class="assembly-header"><div><span class="eyebrow">СБОРОЧНЫЙ ЧЕРТЁЖ</span><h2 id="assembly-title"></h2><p id="assembly-summary"></p></div><button id="assembly-close" class="button secondary" aria-label="Закрыть сборочный чертёж">Закрыть</button></header>
      <div class="assembly-toolbar"><button id="assembly-assembled" class="button secondary">Собранный вид</button><button id="assembly-exploded" class="button secondary">Разнесённый вид</button><label class="assembly-range" for="assembly-distance">Разнесение <output id="assembly-percent">100%</output><input id="assembly-distance" type="range" min="0" max="200" step="5" value="100"></label><button id="assembly-fit" class="button secondary">Вписать блок</button><button id="assembly-save" class="button secondary">Скачать чертёж SVG</button></div>
      <div class="assembly-body"><section class="assembly-scene"><div class="assembly-stage"><div id="assembly-canvas" class="assembly-canvas"><svg id="assembly-labels" class="assembly-labels" aria-hidden="true"></svg><div id="assembly-locator" class="assembly-locator" hidden></div></div></div><p id="assembly-label-status" class="assembly-label-status" role="status" hidden></p><div class="assembly-view-tools"><div class="assembly-view-buttons" role="group" aria-label="Виды блока">${ASSEMBLY_VIEWS.map(v=>`<button class="button secondary" data-assembly-view="${v.id}" aria-pressed="${v.id==='iso'}">${v.label}</button>`).join('')}</div><label><input type="checkbox" id="assembly-panel-labels" checked> Номера панелей</label><label><input type="checkbox" id="assembly-fastener-labels"> Номера крепежа</label></div><p class="assembly-caption">Перетаскивайте для вращения, увеличивайте колесом или двумя пальцами. Номера вынесены по сторонам и соответствуют списку деталей. В разнесённом виде пунктир показывает исходное место только выбранной детали.</p></section>
      <aside class="assembly-inspector"><h3>Состав блока</h3><p id="assembly-selected" role="status">Выберите деталь в списке или на схеме.</p><p id="assembly-machining" class="assembly-machining" hidden></p><div class="assembly-item-actions"><button id="assembly-focus-part" class="button secondary" disabled>Приблизить деталь</button><button id="assembly-part-drawing" class="button secondary" disabled>Чертёж детали</button></div><ol id="assembly-items" class="assembly-items"></ol></aside></div>
      <section id="assembly-hardware-inventory" class="assembly-hardware-inventory" aria-labelledby="assembly-inventory-title" hidden>
        <h3 id="assembly-inventory-title">${hardwareTitle}</h3>
        <table aria-labelledby="assembly-inventory-title"><thead><tr><th scope="col">Наименование</th><th scope="col">Артикул</th><th scope="col">Количество</th></tr></thead><tbody></tbody></table>
        <p hidden></p>
      </section>
      <footer class="assembly-footer"><p>Разнесение — условное перемещение деталей. Линии показывают исходные места, но не задают порядок сборки или направление завинчивания. Для присадки откройте чертёж выбранной детали.</p><p id="assembly-notes"></p><p id="assembly-error" role="alert" hidden></p></footer>`;
    $('viewport').append(dialog);this.dialog=dialog;
    const modelNotes=document.createElement('details');modelNotes.id='assembly-model-notes';modelNotes.className='assembly-model-notes';modelNotes.hidden=true;
    const modelNotesTitle=document.createElement('summary');modelNotesTitle.id='assembly-model-notes-title';
    const modelNotesBody=document.createElement('div');modelNotesBody.id='assembly-model-notes-body';modelNotesBody.className='assembly-model-notes-body';modelNotes.append(modelNotesTitle,modelNotesBody);dialog.querySelector('.assembly-header').after(modelNotes);
    const xrayToggle=document.createElement('label');xrayToggle.className='assembly-xray-toggle';
    xrayToggle.innerHTML='<input id="assembly-xray" type="checkbox" aria-describedby="assembly-xray-hint"> Рентген';dialog.querySelector('.assembly-toolbar').append(xrayToggle);
    const xrayHint=document.createElement('p');xrayHint.id='assembly-xray-hint';xrayHint.className='assembly-xray-hint';xrayHint.textContent='Чёрные линии — видимые, серые — за деталями.';xrayHint.hidden=true;dialog.querySelector('.assembly-caption').before(xrayHint);
    $('assembly-xray').onchange=()=>{xrayHint.hidden=!$('assembly-xray').checked;this.dirty=true;};
    const hardwareToggle=document.createElement('label');hardwareToggle.className='assembly-hardware-toggle';
    hardwareToggle.innerHTML='<input id="assembly-hardware-highlight" type="checkbox" aria-describedby="assembly-hardware-legend"> Подсветить крепёж';dialog.querySelector('.assembly-toolbar').append(hardwareToggle);
    const hardwareHint=document.createElement('div');hardwareHint.id='assembly-hardware-legend';hardwareHint.className='hardware-legend';hardwareHint.hidden=true;dialog.querySelector('.assembly-caption').before(hardwareHint);
    $('assembly-hardware-highlight').onchange=()=>this.updateHardwareHighlight();
    const visibilityTools=document.createElement('div');visibilityTools.className='assembly-visibility-tools';
    visibilityTools.innerHTML='<button id="assembly-select-panels" class="button secondary" aria-pressed="false">Выбрать панели для скрытия</button><button id="assembly-show-hidden" class="button secondary" disabled>Показать скрытые панели</button><span id="assembly-hidden-count" role="status">Все панели показаны</span>';
    dialog.querySelector('.assembly-body').before(visibilityTools);
    const hideActions=document.createElement('div');hideActions.id='assembly-hide-actions';hideActions.className='assembly-hide-actions';hideActions.hidden=true;
    hideActions.innerHTML='<span id="assembly-hide-count" role="status">Выбрано: 0</span><span class="assembly-hide-hint">Нажимайте на панели или строки списка. Повторное нажатие снимает выбор.</span><button id="assembly-hide-selected" class="button primary" disabled>Скрыть выбранные</button><button id="assembly-hide-cancel" class="button secondary">Отмена</button>';$('assembly-canvas').after(hideActions);
    const hideHint=hideActions.querySelector('.assembly-hide-hint');hideHint.id='assembly-hide-hint';hideHint.hidden=true;visibilityTools.append(hideHint);
    $('assembly-select-panels').onclick=()=>this.setPanelSelection(!this.selectingPanels);
    $('assembly-hide-cancel').onclick=()=>this.setPanelSelection(false);
    $('assembly-hide-selected').onclick=()=>{if(!this.panelVisibility?.selected.size)return;this.panelVisibility.hideSelected();if(this.selected&&!visibleInHierarchy(this.selected.group))this.selected=null;this.setPanelSelection(false);};
    $('assembly-show-hidden').onclick=()=>{this.panelVisibility?.showHidden();this.setPanelSelection(false);};
    dialog.addEventListener('cancel',e=>{if(this.selectingPanels){e.preventDefault();this.setPanelSelection(false);}});
    const zoomTools=document.createElement('div');zoomTools.className='assembly-zoom-tools';zoomTools.setAttribute('aria-label','Масштаб блока');zoomTools.innerHTML='<button class="button secondary" id="assembly-zoom-in" aria-label="Увеличить сборочный вид">+</button><button class="button secondary" id="assembly-zoom-out" aria-label="Уменьшить сборочный вид">−</button>';dialog.querySelector('.assembly-view-tools').append(zoomTools);
    const zoom=factor=>{if(this.assembly)this.viewerZoom.step(factor);};
    $('assembly-zoom-in').onclick=()=>zoom(.8);$('assembly-zoom-out').onclick=()=>zoom(1.25);
    $('assembly-labels').onclick=e=>{
      const label=e.target.closest('[data-item]');
      if(!label||!this.assembly)return;
      this.renderer.domElement.focus({preventScroll:true});
      this.selectItem(this.assembly.items[Number(label.dataset.item)]);
    };
    const bar=document.createElement('div');bar.id='block-selection-tools';bar.className='block-selection-tools';bar.hidden=true;
    bar.innerHTML='<span id="block-selection-hint" role="status">Нажмите на блок модели.</span><select id="document-block-list" aria-label="Блок из структуры модели" hidden></select><button id="block-open-in-view" class="button primary" disabled>Сборочный чертёж</button><button id="block-cancel" class="button secondary">Готово</button>';$('viewport').append(bar);
    bar.tabIndex=-1;bar.setAttribute('aria-labelledby','block-selection-hint');
    bar.addEventListener('keydown',event=>{
      if(this.picking==='documents'&&event.key==='Escape'&&!event.defaultPrevented){
        event.preventDefault();event.stopPropagation();this.endPicking();
      }
    });
    $('assembly-pick-block').onclick=()=>this.startPicking('assembly');
    $('documents-block-open').onclick=()=>this.startPicking('documents');
    $('document-block-list').onchange=e=>this.select(this.documentSelection?.blocks[e.target.value]?.node);
    $('assembly-block').onchange=e=>{
      const block=this.selection?.blocks[e.target.value]?.node;
      if(this.picking==='documents')this.endPicking();
      this.cancelPanels();this.select(block);
    };
    $('assembly-open').onclick=()=>this.show();
    $('block-open-in-view').onclick=()=>{
      if(this.picking!=='documents')return this.show();
      const block=this.documentSelection?.selected;
      if(!block)return;
      this.endPicking();
      return this.openDocuments(block);
    };
    $('block-cancel').onclick=()=>this.endPicking();
    $('assembly-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>this.releaseView());
    $('assembly-distance').oninput=e=>{this.setAmount(Number(e.target.value)/100);this.fit();};
    $('assembly-assembled').onclick=()=>{this.setAmount(0);this.fit();};$('assembly-exploded').onclick=()=>{this.setAmount(1);this.fit();};
    $('assembly-fit').onclick=()=>this.fit();$('assembly-save').onclick=()=>this.save();
    $('assembly-panel-labels').onchange=()=>{this.dirty=true;};
    $('assembly-fastener-labels').onchange=()=>{this.dirty=true;};
    dialog.querySelectorAll('[data-assembly-view]').forEach(b=>b.onclick=()=>{this.view=b.dataset.assemblyView;this.fit(true);});
    $('assembly-focus-part').onclick=()=>{if(this.selected){this.fit(false,new THREE.Box3().setFromObject(this.selected.group));if(matchMedia('(max-width:900px)').matches)$('assembly-canvas').scrollIntoView({block:'start'});}};
    // Keep the assembly underneath the detail dialog so closing the top dialog
    // restores its camera, selection, explosion and label settings unchanged.
    $('assembly-part-drawing').onclick=()=>{const source=this.selected?.source;if(source?.userData.drawing)this.openPart(source);};
    $('assembly-items').onclick=e=>{const button=e.target.closest('[data-item]');if(button)this.selectItem(this.assembly.items[Number(button.dataset.item)]);};
    new ResizeObserver(()=>this.resize()).observe($('assembly-canvas'));
  }
  setModel(root,meshes,getPartNumbers,documentBlocks=[]){
    this.reset();this.modelRoot=root;this.getPartNumbers=getPartNumbers;this.selection=new BlockSelection(root,meshes);
    this.documentSelection=new BlockSelection(root,meshes,documentBlocks);
    const list=$('document-block-list');
    list.append(new Option('Выбрать блок из списка…',''));
    documentBlocks.forEach(({node,path},index)=>{
      const id=node.userData.objectId;
      list.append(new Option(id==null?path:`${path} · №${id}`,String(index)));
    });
    const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Выберите блок…';placeholder.disabled=true;placeholder.selected=true;$('assembly-block').append(placeholder);
    this.selection.blocks.forEach((b,i)=>{const option=document.createElement('option');option.value=i;option.textContent=`${b.path.replace(/\s+/g,' ')} · №${b.node.userData.objectId} · ${b.components.length} эл.`;$('assembly-block').append(option);});this.update();
  }
  reset(){
    if(this.dialog.open)this.dialog.close();
    this.releaseView();this.selection?.dispose();this.documentSelection?.dispose();
    this.locatorContext=null;this.selection=null;this.documentSelection=null;this.modelRoot=null;this.getPartNumbers=null;this.openRequest=null;this.picking=false;
    $('assembly-block').replaceChildren();$('document-block-list').replaceChildren();this.update();
  }
  startPicking(mode){
    if(this.picking===mode){this.endPicking();return;}
    if(mode==='documents'&&!this.documentSelection?.blocks.length)return;
    if(this.picking||mode==='documents')this.endPicking();
    this.cancelPanels();
    if(mode==='documents')this.beforeDocumentPick();
    this.picking=mode;this.update();
    if(matchMedia('(max-width:900px)').matches)$('viewport').scrollIntoView({block:'start'});
    if(mode==='documents')$('block-selection-tools').focus({preventScroll:true});
  }
  endPicking(){
    const restoreFocus=this.picking==='documents'&&$('block-selection-tools').contains(document.activeElement);
    this.picking=false;this.selection?.clear();this.documentSelection?.clear();
    $('assembly-block').value='';$('document-block-list').value='';this.update();
    if(restoreFocus)$('documents-block-open').focus({preventScroll:true});
  }
  pick(raycaster){
    const documents=this.picking==='documents';
    const block=documents?this.documentSelection?.pick(raycaster,{nearestBlock:true}):this.selection?.pick(raycaster);
    this.select(block);
    if(!block)$('block-selection-hint').textContent='Здесь нет доступного блока. Нажмите на другую деталь или выберите блок из списка.';
  }
  select(block){
    const documents=this.picking==='documents',selection=documents?this.documentSelection:this.selection;
    selection?.select(block);
    const i=selection?.blocks.findIndex(b=>b.node===block);
    $(documents?'document-block-list':'assembly-block').value=i>=0?String(i):'';
    this.update();
  }
  update(){
    const documents=this.picking==='documents',drawing=this.picking==='assembly';
    const selected=(documents?this.documentSelection:this.selection)?.selected;
    $('documents-block-open').hidden=!this.documentSelection?.blocks.length;
    $('documents-block-open').disabled=!this.documentSelection?.blocks.length;
    $('documents-block-open').setAttribute('aria-pressed',String(documents));
    $('assembly-controls').hidden=!this.selection?.blocks.length;
    $('assembly-pick-block').setAttribute('aria-pressed',String(drawing));$('assembly-pick-block').textContent=drawing?'Отменить выбор блока':'Выбрать блок на сцене';
    $('assembly-open').disabled=!this.selection?.selected||this.openRequest?.block===this.selection.selected;
    $('block-open-in-view').disabled=!selected||this.openRequest?.block===selected;
    $('block-open-in-view').textContent=documents?'Открыть комплект':'Сборочный чертёж';
    $('block-cancel').textContent=documents?'Отмена':'Готово';
    $('document-block-list').hidden=!documents;
    $('block-selection-tools').hidden=!this.picking;
    $('block-selection-hint').textContent=selected?`Блок «${selected.name}»${selected.userData.objectId!=null?' · №'+selected.userData.objectId:''}`:documents?'Выберите блок на модели для комплекта документов.':'Нажмите на блок модели. Вложенный блок можно выбрать в списке.';
    $('viewport').classList.toggle('block-picking',!!this.picking);this.invalidate();
  }
  initRenderer(){
    if(this.renderer)return;
    this.renderer=new THREE.WebGLRenderer({antialias:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setClearColor(0xf7f8f5);this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    const canvas=this.renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Сборочный вид блока. Перетаскивание вращает блок, колесо меняет масштаб. Детали доступны в списке.');$('assembly-canvas').prepend(canvas);
    this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(35,1,.1,100000);this.controls=new OrbitControls(this.camera,canvas);this.controls.screenSpacePanning=true;this.controls.addEventListener('change',()=>{this.dirty=true;});
    this.viewerZoom=new ViewerZoom(this.camera,this.controls,canvas,()=>this.zoomMeshes||[],()=>{this.dirty=true;});
    this.scene.add(new THREE.HemisphereLight(0xffffff,0x8b9687,3));const key=new THREE.DirectionalLight(0xffffff,3);key.position.set(3000,4000,5000);this.scene.add(key);const fill=new THREE.DirectionalLight(0xe5edff,1.4);fill.position.set(-3000,1500,-2000);this.scene.add(fill);
    const ray=new THREE.Raycaster();let tap=null;const pointers=new Set();
    canvas.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);if(pointers.size===1&&e.button===0)tap={id:e.pointerId,x:e.clientX,y:e.clientY};else tap=null;},true);
    canvas.addEventListener('pointermove',e=>{if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)tap=null;},true);
    canvas.addEventListener('pointerup',e=>{const choose=tap?.id===e.pointerId&&pointers.size===1;tap=null;pointers.delete(e.pointerId);if(!choose||!this.assembly)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);const item=pickAssemblyItem(this.assembly,ray,{panelsOnly:this.selectingPanels});if(item)this.selectItem(item);},true);
    canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);tap=null;},true);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('assembly-error').textContent='3D-контекст потерян. Обновите страницу, чтобы продолжить.';$('assembly-error').hidden=false;});
  }
  showBlockLocator(block){
    try{
      this.locatorContext??=createDocumentModelLocator(this.getModelInventory?.()??this.modelRoot);
      const projection=this.locatorContext.project({targetNodes:[block],width:132,height:85});
      if(!projection)return;
      const locator=$('assembly-locator');
      locator.innerHTML=modelLocatorSVG(projection);
      const svg=locator.firstElementChild,caption=svg.querySelector('text');
      // Keep the caption legible even at phone size; scale only the illustration.
      const label=document.createElement('span');
      label.textContent=projection.label;label.setAttribute('aria-hidden','true');
      locator.prepend(label);caption?.remove();svg.setAttribute('viewBox','0 9 132 76');
      svg.setAttribute('aria-label','Блок «'+block.name.trim()+'» выделен жёлтым на модели');
      locator.hidden=false;
    }catch(error){console.warn('Не удалось показать положение блока в модели.',error);}
  }
  showHardwareInventory(block){
    const inventory=$('assembly-hardware-inventory'),table=inventory.querySelector('table'),message=inventory.querySelector('p');
    try{
      const report=this.getModelInventory?.()??documentData(this.modelRoot);
      this.hardwareRows=assemblyBlockHardwareRows(report,block);
      for(const row of this.hardwareRows){
        const tr=table.tBodies[0].insertRow();
        for(const value of [row.name,row.code||'—',formatHardwareQuantity(row)])tr.insertCell().textContent=value;
      }
      message.textContent=hardwareEmpty;
    }catch(error){
      this.hardwareRows=null;
      message.textContent=hardwareUnavailable;
      console.warn(hardwareUnavailable,error);
    }
    table.hidden=!this.hardwareRows?.length;
    message.hidden=!table.hidden;
    inventory.hidden=false;
  }
  async show(){
    const selection=this.selection,block=selection?.selected;if(!block||this.openRequest?.block===block)return;
    const request={block};this.openRequest=request;this.update();
    const active=()=>this.openRequest===request&&this.selection===selection&&selection.selected===block;
    try{
      const numbers=await this.getPartNumbers?.();
      if(!active())return;
      const byNode=new Map((numbers||[]).map(record=>[record.node,record]));
      this.initRenderer();this.releaseView();this.assembly=createAssembly(block,byNode);this.scene.add(this.assembly.root);this.mirrors=new MirrorView(this.assembly.root);this.selected=null;this.view='iso';
      this.updateHardwareHighlight();
      const meshes=[];this.assembly.root.traverse(n=>{if(n.isMesh)meshes.push(n);});this.zoomMeshes=meshes;this.panelVisibility=new PanelVisibility(this.assembly.root,meshes,{includeProfiles:true});
      $('assembly-title').textContent=documentMessage`Блок «${block.name.replace(/\s+/g,' ')}»`;
      const parts=this.assembly.items.filter(i=>i.kind==='part').length;
      const objects=this.assembly.items.filter(i=>i.kind==='object').length;
      this.showHardwareInventory(block);
      this.showBlockLocator(block);
      $('assembly-summary').textContent=documentMessage`№${block.userData.objectId} · деталей: ${parts} · крепёж и фурнитура в 3D: ${this.assembly.items.length-parts-objects}${objects?documentMessage` · 3D-объектов: ${objects}`:''}`;
      const missing=[];block.traverse(n=>{if(n.userData.geometryStatus==='missing')missing.push(n.name);});
      $('assembly-notes').textContent=(missing.length?documentMessage`Объекты без доступной геометрии (${missing.length}): ${[...new Set(missing)].map(n=>n.replace(/[.\s]+$/g,'')).join(', ')}. `:'')+documentLabel('Состав взят из выбранного блока B3D. Составная фурнитура показана целиком. Форма параметрического крепежа может отличаться от изделия производителя.');
      this.showModelNotes();
      $('assembly-error').hidden=true;$('assembly-fastener-labels').checked=false;
      for(const item of this.assembly.items){const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.dataset.item=item.number-1;b.setAttribute('aria-pressed','false');const num=document.createElement('span');num.className='assembly-number';num.textContent=item.displayNumber||'—';const text=document.createElement('span'),name=document.createElement('strong'),detail=document.createElement('small');name.textContent=item.name.replace(/\s+/g,' ');detail.textContent=itemDescription(item);text.append(name,detail);b.append(num,text);li.append(b);$('assembly-items').append(li);}
      this.updateVisibilityControls();
      this.picking=false;this.selection.clearHighlights();this.update();
      if(!this.dialog.open)this.dialog.showModal();this.dialog.scrollTop=0;this.setAmount(0);this.resize();this.fit(true);
      this.renderer.setAnimationLoop(()=>{if(this.dialog.open&&this.dirty&&!document.hidden){this.render();this.dirty=false;}});
    }catch(e){if(active()){$('assembly-error').textContent=`Не удалось открыть сборочный чертёж: ${e.message}`;$('assembly-error').hidden=false;if(!this.dialog.open)this.dialog.showModal();}}
    finally{if(this.openRequest===request){this.openRequest=null;this.update();}}
  }
  releaseView(){
    const locator=$('assembly-locator');locator.hidden=true;locator.replaceChildren();
    this.hardwareRows=[];
    const inventory=$('assembly-hardware-inventory');
    inventory.hidden=true;inventory.querySelector('tbody').replaceChildren();
    this.zoomMeshes=[];
    this.mirrors?.dispose();this.mirrors=null;
    this.xrayView?.dispose();this.xrayView=null;
    this.hardwareHighlight?.dispose();this.hardwareHighlight=null;hardwareLegend($('assembly-hardware-legend'),null,false);
    this.panelVisibility?.dispose();this.panelVisibility=null;this.selectingPanels=false;
    this.renderer?.setAnimationLoop(null);if(this.highlight){this.highlight.removeFromParent();this.highlight.geometry.dispose();this.highlight.material.dispose();this.highlight=null;}
    this.assembly?.dispose();this.assembly=null;this.selected=null;this.renderer?.renderLists.dispose();
    $('assembly-machining').textContent='';$('assembly-machining').hidden=true;
    $('assembly-items').replaceChildren();$('assembly-labels').replaceChildren();$('assembly-focus-part').disabled=true;$('assembly-part-drawing').disabled=true;$('assembly-selected').textContent='Выберите деталь в списке или на схеме.';
    $('assembly-label-status').hidden=true;$('assembly-label-status').textContent='';this.lastLabelOmission=null;
    this.currentModelNotes=[];$('assembly-model-notes').hidden=true;$('assembly-model-notes').open=false;$('assembly-model-notes-title').textContent='';$('assembly-model-notes-body').replaceChildren();
    this.updateVisibilityControls();
  }
  resize(){if(!this.renderer||!this.dialog.open)return;const host=$('assembly-canvas'),w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const initialized=Number.isFinite(this.stageWidth),changed=w!==this.stageWidth||h!==this.stageHeight;this.stageWidth=w;this.stageHeight=h;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(initialized&&changed&&this.assembly)this.fit();this.dirty=true;}
  setAmount(amount){if(!this.assembly)return;this.amount=amount;this.assembly.setAmount(amount);$('assembly-distance').value=Math.round(amount*100);$('assembly-percent').textContent=`${Math.round(amount*100)}%`;$('assembly-assembled').setAttribute('aria-pressed',String(amount===0));$('assembly-exploded').setAttribute('aria-pressed',String(amount>0));this.highlight?.update();this.dirty=true;}
  fit(reset=false,bounds){
    if(!this.assembly)return;
    const box=bounds||assemblyViewBounds(this.assembly),center=box.getCenter(new THREE.Vector3()),radius=Math.max(box.getSize(new THREE.Vector3()).length()/2,1);
    const preset=ASSEMBLY_VIEWS.find(v=>v.id===this.view);
    const cameraUp=reset?new THREE.Vector3(...(preset.up||[0,1,0])):this.camera.up.clone();
    const direction=reset?new THREE.Vector3(...preset.direction):this.camera.position.clone().sub(this.controls.target).normalize();
    const host=$('assembly-canvas'),w=host.clientWidth,h=host.clientHeight,gutter=assemblyLabelLayout([],{width:w,height:h}).gutter;
    const horizontal=Math.max(.3,(w-gutter*2)/Math.max(w,1)),vertical=Math.max(.5,(h-32)/Math.max(h,1));
    direction.normalize();const right=cameraUp.clone().cross(direction).normalize(),up=direction.clone().cross(right),tan=Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2));let distance=radius;
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new THREE.Vector3(x,y,z).sub(center);distance=Math.max(distance,p.dot(direction)+Math.abs(p.dot(up))/(tan*vertical),p.dot(direction)+Math.abs(p.dot(right))/(tan*this.camera.aspect*horizontal));}
    this.dialog.querySelectorAll('[data-assembly-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.assemblyView===this.view)));
    this.controls.target.copy(center);this.camera.position.copy(center).addScaledVector(direction,distance*1.16);this.camera.up.copy(cameraUp);this.camera.far=Math.max(this.assembly.span*100,10000);this.camera.updateProjectionMatrix();this.controls.minDistance=.5;this.controls.maxDistance=this.assembly.span*50;this.controls.update();this.viewerZoom.syncClipping();this.dirty=true;
  }
  selectItem(item){
    if(!item)return;
    if(this.selectingPanels){this.panelVisibility?.toggle(item.group);this.updateVisibilityControls();return;}
    this.selected=item;if(!this.highlight){this.highlight=new THREE.BoxHelper(item.group,0xc57a0a);this.highlight.material.depthTest=false;this.highlight.renderOrder=8;this.scene.add(this.highlight);}else this.highlight.setFromObject(item.group);
    this.updateVisibilityControls();
  }
  clearSelectedItem(){
    if(!this.selected||this.selectingPanels)return false;
    this.selected=null;
    this.updateVisibilityControls();
    return true;
  }
  setPanelSelection(value){
    if(!this.panelVisibility)return;
    this.panelVisibility.clearSelection();this.selectingPanels=!!value;
    if(value&&this.selected)this.panelVisibility.toggle(this.selected.group);
    this.updateVisibilityControls();
    if(this.dialog.open&&matchMedia('(max-width:900px)').matches)$('assembly-canvas').scrollIntoView({block:'start'});
  }
  updateVisibilityControls(){
    const selectedCount=this.panelVisibility?.selected.size||0,hiddenCount=this.panelVisibility?.hidden.size||0;
    $('assembly-select-panels').disabled=!this.panelVisibility?.panelMeshes.size;
    $('assembly-select-panels').setAttribute('aria-pressed',String(!!this.selectingPanels));
    $('assembly-select-panels').textContent=this.selectingPanels?'Отменить выбор панелей':'Выбрать панели для скрытия';
    $('assembly-show-hidden').disabled=!hiddenCount;
    $('assembly-hidden-count').textContent=hiddenCount?`Скрыто панелей: ${hiddenCount}`:'Все панели показаны';
    $('assembly-hide-actions').hidden=!this.selectingPanels;
    $('assembly-hide-hint').hidden=!this.selectingPanels;
    $('assembly-hide-count').textContent=`Выбрано: ${selectedCount}`;$('assembly-hide-selected').disabled=!selectedCount;
    $('assembly-canvas').classList.toggle('assembly-panel-picking',!!this.selectingPanels);
    $('assembly-items').querySelectorAll('button').forEach(b=>{
      const item=this.assembly.items[Number(b.dataset.item)],hidden=this.panelVisibility?.hidden.has(item.group);
      b.setAttribute('aria-pressed',String(this.selectingPanels?this.panelVisibility.selected.has(item.group):item===this.selected));
      b.disabled=!!this.selectingPanels&&(!this.panelVisibility.panelMeshes.has(item.group)||hidden);
      b.closest('li').classList.toggle('is-hidden',!!hidden);
      b.querySelector('small').textContent=itemDescription(item)+(hidden?' · Скрыта':'');
    });
    if(this.highlight)this.highlight.visible=!!this.selected&&!this.selectingPanels&&visibleInHierarchy(this.selected.group);
    $('assembly-selected').textContent=this.selected?`${this.selected.displayNumber?this.selected.displayNumber+' · ':''}${this.selected.name.replace(/\s+/g,' ')} · ${itemDescription(this.selected)}${this.panelVisibility?.hidden.has(this.selected.group)?' · Скрыта':''}`:'Выберите деталь в списке или на схеме.';
    $('assembly-machining').textContent=machiningDescription(this.selected);$('assembly-machining').hidden=!$('assembly-machining').textContent;
    $('assembly-focus-part').disabled=!this.selected||!!this.selectingPanels||!visibleInHierarchy(this.selected.group);
    $('assembly-part-drawing').disabled=!this.selected?.source.userData.drawing||!!this.selectingPanels;
    this.dirty=true;
  }
  updateHardwareHighlight(){
    const enabled=$('assembly-hardware-highlight').checked;
    if(enabled&&this.assembly)this.hardwareHighlight??=new HardwareHighlight(this.assembly.root,{fittings:new Map(this.assembly.items.filter(i=>i.kind==='hardware').map(i=>[i.group,i.source]))});
    hardwareLegend($('assembly-hardware-legend'),this.hardwareHighlight,enabled&&!!this.assembly);this.dirty=true;
  }
  showModelNotes(){
    this.currentModelNotes=collectModelNoteRecords(this.modelRoot,{modules:(this.selection?.blocks||[]).map(block=>({node:block.node,name:block.path}))});
    const banner=$('assembly-model-notes'),body=$('assembly-model-notes-body');banner.hidden=!this.currentModelNotes.length;banner.open=false;body.replaceChildren();
    $('assembly-model-notes-title').textContent=this.currentModelNotes.length?`В модели есть заметки БАЗИС (${this.currentModelNotes.length})`:'';
    for(const note of this.currentModelNotes){
      const article=document.createElement('article'),title=document.createElement('h3'),text=document.createElement('p');title.textContent=modelNoteOwnerLabel(note);text.textContent=note.text||'В БАЗИСе отмечена заметка, но её текст не прочитан.';article.append(title,text);
      if(note.issue){const issue=document.createElement('p');issue.className='assembly-note-issue';issue.textContent=`Не удалось прочитать полностью: ${note.issue}`;article.append(issue);}
      body.append(article);
    }
  }
  render(forExport=false){
    if(!this.assembly)return;
    this.viewerZoom.syncClipping();
    configureViewPixelRatio(this.renderer,$('assembly-xray').checked);
    if($('assembly-xray').checked){this.xrayView??=new XRayView(this.assembly.root);this.xrayView.render(this.renderer,this.scene,this.camera);}
    else {this.mirrors?.update(this.renderer,this.scene,this.camera);this.renderer.render(this.scene,this.camera);}
    if($('assembly-hardware-highlight').checked)this.hardwareHighlight?.render(this.renderer,this.camera);
    return this.renderLabels(forExport);
  }
  renderLabels(forExport){
    const svg=$('assembly-labels'),w=$('assembly-canvas').clientWidth,h=$('assembly-canvas').clientHeight;
    const target=forExport?document.createElementNS(NS,'g'):svg;
    if(!forExport){svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.replaceChildren();}
    const project=p=>p.clone().project(this.camera),pixel=p=>[(p.x+1)*w/2,(1-p.y)*h/2];
    const candidates=[],panels=$('assembly-panel-labels').checked,hardware=$('assembly-fastener-labels').checked;
    for(const [order,item]of this.assembly.items.entries()){
      if(!item.displayNumber||!visibleInHierarchy(item.group)||!(item.kind==='part'&&panels||item.kind==='hardware'&&hardware||item===this.selected))continue;
      const end=project(item.center.clone().addScaledVector(item.delta,this.amount));if(end.z<-1||end.z>1||Math.abs(end.x)>1.05||Math.abs(end.y)>1.05)continue;
      const [x,y]=pixel(end);candidates.push({id:item.number,number:item.displayNumber,order,kind:item.kind,x,y,item});
    }
    const locator=$('assembly-locator'),rightTopInset=forExport||locator.hidden?0:locator.offsetTop+locator.offsetHeight+4;
    const layout=assemblyLabelLayout(candidates,{width:w,height:h,selected:this.selected?.number,rightTopInset});
    if(!forExport&&this.lastLabelOmission!==layout.omitted){this.lastLabelOmission=layout.omitted;$('assembly-label-status').hidden=!layout.omitted;$('assembly-label-status').textContent=layout.omitted?`На схеме показаны ${layout.labels.length} из ${candidates.length} номеров. Все детали доступны в списке «Состав блока».`:'';}
    for(const label of layout.labels){
      const item=label.item,[x,y]=label.anchor,group=document.createElementNS(NS,'g');
      function add(tag,attrs){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);group.append(n);return n;}
      if(item===this.selected&&this.amount>0){const guide=clipAssemblyGuide(pixel(project(item.center)),[x,y],w,h);if(guide)add('line',{x1:guide[0][0],y1:guide[0][1],x2:guide[1][0],y2:guide[1][1],stroke:'#7d8980','stroke-width':.7,'stroke-dasharray':'3 4'});}
      add('line',{x1:x,y1:y,x2:label.edge[0],y2:label.edge[1],stroke:item===this.selected?'#9c6208':'#718275','stroke-width':item===this.selected?1:.65,'stroke-opacity':item===this.selected?1:.7});
      add('circle',{cx:x,cy:y,r:item===this.selected?1.8:1.15,fill:item===this.selected?'#9c6208':'#718275',stroke:'none'});
      add('rect',{x:label.label.x,y:label.label.y,width:label.label.w,height:label.label.h,rx:4,fill:item===this.selected?'#bd7409':'#ffffff',stroke:item===this.selected?'#9c6208':'#b6c2b8','stroke-width':.7});
      const text=add('text',{x:label.x,y:label.y+label.font*.34,'text-anchor':'middle',fill:item===this.selected?'#fff':'#253426','font-family':'Arial, sans-serif','font-size':label.font,'font-weight':600,stroke:'none'});text.textContent=label.text;
      if(label.text!==item.displayNumber)add('title',{}).textContent=item.displayNumber;
      add('rect',{x:label.hit.x,y:label.hit.y,width:label.hit.w,height:label.hit.h,fill:'transparent',class:'assembly-label-hit','data-item':item.number-1});target.append(group);
    }
    if(forExport)return target.innerHTML;
  }
  save(){
    if(!this.assembly)return;
    try{
      const exportLabels=this.render(true),png=this.renderer.domElement.toDataURL('image/png'),w=$('assembly-canvas').clientWidth,h=$('assembly-canvas').clientHeight,width=Math.max(1000,w),scale=width/w;
      const nativeNotes=(this.currentModelNotes||[]).flatMap(note=>[modelNoteOwnerLabel(note),...(note.text||documentLabel('В БАЗИСе отмечена заметка, но её текст не прочитан.')).split(/\r?\n/),...(note.issue?[documentMessage`Не удалось прочитать полностью: ${note.issue}`]:[]),'']);
      const hardwareLines=this.hardwareRows?.map(row=>[row.name,row.code&&documentMessage`арт. ${row.code}`,formatHardwareQuantity(row)].filter(Boolean).join(' · '))??[documentLabel(hardwareUnavailable)];
      const lines=[
        ...this.assembly.items.map(i=>`${i.displayNumber?i.displayNumber+' · ':''}${i.name.replace(/\s+/g,' ')} · ${itemDescription(i)}${this.panelVisibility?.hidden.has(i.group)?documentLabel(' (скрыта)'):''}`),
        '',documentLabel(hardwareTitle),...(hardwareLines.length?hardwareLines:[documentLabel(hardwareEmpty)]),'',$('assembly-notes').textContent,
        ...(nativeNotes.length?['',documentLabel('ЗАМЕТКИ БАЗИС'),...nativeNotes]:[]),
      ];
      const legend=lines.flatMap(line=>wrapDocumentText(line,width-48,16));
      const top=84,imageHeight=h*scale,footer=top+imageHeight+30,height=footer+legend.length*23+120;
      const svg=`<svg xmlns="${NS}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="white"/><g font-family="Arial, sans-serif" fill="#253426"><text x="24" y="30" font-size="22">${escapeText($('assembly-title').textContent)}</text><text x="24" y="57" font-size="14">${escapeText($('assembly-summary').textContent)}${escapeText(documentLabel(' · разнесение '))}${Math.round(this.amount*100)}%${$('assembly-xray').checked ? documentLabel(' · Рентген') : ''}</text></g><svg y="${top}" width="${width}" height="${imageHeight}" viewBox="0 0 ${w} ${h}" overflow="hidden"><image href="${png}" width="${w}" height="${h}"/>${exportLabels}</svg><g font-family="Arial, sans-serif" font-size="16" fill="#253426">${legend.map((s,i)=>`<text x="24" y="${footer+i*23}">${escapeText(s)}</text>`).join('')}<text x="24" y="${height-62}">${escapeText(documentLabel('Номера обозначают детали, а не последовательность сборки.'))}</text><text x="24" y="${height-36}">${escapeText(documentLabel('Пунктир — исходное место выбранной детали. Геометрия и состав — из B3D.'))}</text></g></svg>`;
      const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=($('assembly-title').textContent+'.svg').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_');a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(e){$('assembly-error').textContent=documentMessage`Не удалось сохранить чертёж: ${e.message}`;$('assembly-error').hidden=false;}
  }
}
