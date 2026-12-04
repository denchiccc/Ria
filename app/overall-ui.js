import {createOverallModel,OVERALL_VIEWS} from './overall-data.js';
import {renderOverallViews} from './overall-render.js';
import {overallSheet,overallDocument} from './overall-svg.js';
import {escapeText,mm} from './drawing-svg.js';

export class OverallDrawings{
  constructor({invalidate}){
    this.invalidate=invalidate;this.generation=0;this.source=null;this.model=null;this.renders=null;this.zoom=1;this.roomSettings=new WeakMap();
    const dialog=document.createElement('dialog');dialog.id='overall-dialog';dialog.className='overall-dialog';dialog.setAttribute('aria-labelledby','overall-title');
    dialog.innerHTML=`<header class="overall-header"><div><span class="eyebrow">ОБЩИЙ ЧЕРТЁЖ</span><h2 id="overall-title"></h2></div><button id="overall-close" class="button secondary">Закрыть</button></header>
      <div class="overall-toolbar"><div class="overall-views" aria-label="Виды изделия"><button class="button secondary" data-overall-view="all" aria-pressed="true">Все виды</button>${Object.entries(OVERALL_VIEWS).map(([id,v])=>`<button class="button secondary" data-overall-view="${id}" aria-pressed="false">${v.name}</button>`).join('')}</div><label><input id="overall-rooms" type="checkbox"> Показывать стены и пол</label><button id="overall-download" class="button secondary" disabled>Скачать SVG</button></div>
      <p class="overall-caption">Рентген: видимые контуры чёрные, скрытые — серые. Стены и пол можно включить как окружение. Размеры модулей отмечены М1, М2…; общие размеры — «Габарит». Все значения в миллиметрах, по панелям и профилям, без размеров стен, пола и выступающей фурнитуры.</p>
      <p id="overall-status" class="overall-caption" role="status"></p><p id="overall-error" class="form-error" role="alert" hidden></p>
      <div id="overall-content" hidden><div class="overall-options"><label><input id="overall-dimensions" type="checkbox" checked> Размеры модулей</label><label for="overall-module">Модуль</label><select id="overall-module"><option value="all">Все модули</option></select><div class="overall-zoom"><button id="overall-smaller" class="button secondary" aria-label="Уменьшить общий чертёж">−</button><button id="overall-fit" class="button secondary">Вписать</button><button id="overall-larger" class="button secondary" aria-label="Увеличить общий чертёж">+</button><span id="overall-zoom-value">100%</span></div></div>
      <div id="overall-sheets" class="overall-sheets"></div><section class="overall-modules"><h3>Модули изделия</h3><p>Ширина × высота × глубина в осях модели. Выберите строку, чтобы оставить размеры этого модуля.</p><div id="overall-module-list"></div></section></div>`;
    document.getElementById('viewport').append(dialog);this.dialog=dialog;
    const $=id=>dialog.querySelector(`#overall-${id}`);this.$=$;
    document.getElementById('overall-open').onclick=()=>this.open();
    $('close').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{if(dialog.open)return;this.generation++;this.model?.dispose();this.model=null;this.renders=null;this.activeSource=null;$('sheets').replaceChildren();this.invalidate();});
    dialog.querySelector('.overall-views').onclick=e=>{const id=e.target.closest('[data-overall-view]')?.dataset.overallView;if(id){this.view=id;this.updateViews();}};
    $('module').onchange=()=>this.draw();$('dimensions').onchange=()=>this.draw();
    $('rooms').onchange=()=>{if(this.activeSource)this.roomSettings.set(this.activeSource.root,$('rooms').checked);this.rebuild();};
    $('module-list').onclick=e=>{const number=e.target.closest('[data-module]')?.dataset.module;if(number){$('module').value=number;$('dimensions').checked=true;this.draw();$('sheets').scrollIntoView({block:'start'});}};
    $('smaller').onclick=()=>this.setZoom(this.zoom-.5);$('larger').onclick=()=>this.setZoom(this.zoom+.5);$('fit').onclick=()=>this.setZoom(1);
    $('download').onclick=()=>{
      if(!this.model||!this.renders)return;
      const title=this.activeSource.title,svg=overallDocument(this.model,this.renders,title,this.options()),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
      const a=document.createElement('a');a.href=url;a.download=`${title}-общий-чертёж.svg`.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_');a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
  }
  setModel(root,rooms,title){this.reset();this.source={root,rooms:new Set(rooms),title:title||'Изделие'};this.$('rooms').checked=this.roomSettings.get(root)===true;document.getElementById('overall-open').disabled=false;}
  reset(){this.generation++;if(this.dialog.open)this.dialog.close();this.model?.dispose();this.model=null;this.renders=null;this.source=null;this.activeSource=null;document.getElementById('overall-open').disabled=true;}
  async open(source=this.source){
    if(!this.source||!source?.root||this.dialog.open)return;
    this.activeSource=source;this.$('rooms').checked=this.roomSettings.get(source.root)===true;
    this.view='all';this.zoom=1;this.$('module').value='all';this.$('dimensions').checked=true;this.$('title').textContent=source.title;this.dialog.showModal();await this.rebuild();
  }
  async rebuild(){
    const source=this.activeSource;
    if(!source||!this.dialog.open)return;
    const $=this.$,generation=++this.generation,cancelled=()=>generation!==this.generation||!this.dialog.open;
    const selected=$('module').value;let model;
    this.model?.dispose();this.model=null;this.renders=null;$('error').hidden=true;$('content').hidden=true;$('download').disabled=true;$('rooms').disabled=true;
    $('status').textContent='Строим общий чертёж…';
    try{
      await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));if(cancelled())return;
      model=createOverallModel(source.root,{rooms:source.rooms,includeRooms:$('rooms').checked});
      if(model.bounds.isEmpty())throw new Error('В модели не найдены панели или профили для общего чертежа.');
      const renders=await renderOverallViews(model,{cancelled,onProgress:name=>{$('status').textContent=`Строим вид: ${name.toLocaleLowerCase('ru')}…`;}});
      if(cancelled())return;this.model=model;this.renders=renders;
      $('module').innerHTML='<option value="all">Все модули</option>'+model.modules.map(m=>`<option value="${m.number}">М${m.number} · ${escapeText(m.name)}</option>`).join('');
      $('module').value=model.modules.some(m=>String(m.number)===selected)?selected:'all';$('module').disabled=!model.modules.length;$('dimensions').disabled=!model.modules.length;
      $('module-list').innerHTML=model.modules.length?model.modules.map(m=>`<button type="button" data-module="${m.number}" aria-pressed="false"><span><strong>М${m.number} · ${escapeText(m.name)}</strong><small>Блок №${escapeText(m.id??'')}</small></span><span>${[...m.size].map(mm).join(' × ')} мм</span></button>`).join(''):'<p>Блоки модулей не найдены. Показаны три вида с общими габаритами изделия.</p>';
      $('status').textContent=`Габариты изделия: ${[...model.bounds.getSize(model.bounds.min.clone())].map(mm).join(' × ')} мм · Модулей: ${model.modules.length}`;
      $('content').hidden=false;$('download').disabled=false;this.draw();
    }catch(error){if(!cancelled()){$('status').textContent='';$('error').textContent=error.message||'Не удалось построить общий чертёж.';$('error').hidden=false;}}
    finally{if(model!==this.model)model?.dispose();if(!cancelled())$('rooms').disabled=false;}
  }
  options(){return {module:this.$('module').value,dimensions:this.$('dimensions').checked};}
  draw(){
    if(!this.renders)return;
    this.$('sheets').innerHTML=Object.entries(this.renders).map(([id,r])=>`<section class="overall-sheet" data-sheet="${id}" aria-label="${OVERALL_VIEWS[id].name}"><div class="overall-paper"><div class="overall-svg-host">${overallSheet(this.model,r,id,this.options()).svg}</div></div></section>`).join('');
    this.$('module-list').querySelectorAll('[data-module]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.module===this.$('module').value)));
    this.updateViews();this.setZoom(this.zoom);
  }
  updateViews(){
    this.dialog.querySelectorAll('[data-overall-view]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.overallView===this.view)));
    this.dialog.querySelectorAll('[data-sheet]').forEach(e=>e.hidden=this.view!=='all'&&e.dataset.sheet!==this.view);
  }
  setZoom(value){
    this.zoom=Math.max(1,Math.min(4,value));this.$('zoom-value').textContent=`${this.zoom*100}%`;
    this.$('smaller').disabled=this.zoom===1;this.$('larger').disabled=this.zoom===4;
    this.dialog.querySelectorAll('.overall-svg-host').forEach(e=>{e.style.width=`${this.zoom*100}%`;});
    if(this.zoom===1)this.dialog.querySelectorAll('.overall-paper').forEach(e=>e.scrollTo(0,0));
  }
}
