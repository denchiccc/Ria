import {withRequestTimeout} from './request-abort.js';
import { COMPONENT_CATEGORIES, filterComponents, withManualComponents } from './model-components.js';
import {COMPONENT_UNITS,MAX_MANUAL_COMPONENTS,componentGroupLabel,unitLabel} from './component-fields.js';
const $=id=>document.getElementById(id),format=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:3});
const pageSize=40,fields=['name','code','material','note','category','quantity','unit'];
const el=(tag,text,className)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;};
export class ComponentsDialog {
  constructor() {
    this.report=null;this.manual=[];this.context=null;this.page=0;this.generation=0;this.loading=false;this.saving=false;this.loaded=false;
    const dialog=document.createElement('dialog');this.dialog=dialog;
    dialog.id='components-dialog';dialog.className='components-dialog';dialog.setAttribute('aria-labelledby','components-title');
    dialog.innerHTML=`<header class="components-header"><div><span class="eyebrow">СОСТАВ ПРОЕКТА</span><h2 id="components-title">Комплектующие, крепёж и фурнитура</h2><p id="components-model"></p></div><button id="components-close" class="button secondary">Закрыть</button></header>
      <div class="components-content"><p class="components-intro">Панели указаны общим количеством. Одинаковые комплектующие объединены по наименованию и артикулу. Скрытые элементы тоже учитываются.</p>
      <div id="components-totals" class="components-totals" aria-label="Количество по разделам"></div>
      <div class="components-tools"><button id="components-add" class="button primary" hidden>Добавить позицию</button><button id="components-refresh" class="button secondary">Обновить список</button></div>
      <p id="components-status" class="components-status" role="status" aria-live="polite"></p>
      <form id="components-form" class="components-form" hidden><fieldset id="components-fields"><legend id="components-form-title">Новая позиция</legend>
        <p class="components-hint">Позиция будет видна всем, у кого есть доступ к проекту.</p>
        <div class="components-form-grid"><label class="components-wide">Наименование<input id="component-name" maxlength="200" required placeholder="Например, светодиодная лента"></label>
        <label>Раздел<select id="component-category"></select></label><label>Артикул <span class="components-optional">(необязательно)</span><input id="component-code" maxlength="100"></label>
        <label>Количество<input id="component-quantity" type="number" min="0.001" max="1000000" step="0.001" inputmode="decimal" value="1" required></label><label>Единица<select id="component-unit"></select></label>
        <label class="components-wide">Материал <span class="components-optional">(необязательно)</span><input id="component-material" maxlength="200"></label>
        <label class="components-wide">Примечание <span class="components-optional">(необязательно)</span><textarea id="component-note" maxlength="500" rows="2"></textarea></label></div>
        <p id="components-form-error" class="form-error" role="alert" hidden></p><div class="components-form-actions"><button id="components-save" type="submit" class="button primary">Сохранить позицию</button><button id="components-cancel" type="button" class="button secondary">Отмена</button></div>
      </fieldset></form>
      <details id="components-manual-manager" class="components-manual-manager" hidden><summary id="components-manual-summary">Ручные позиции</summary><div id="components-manual-rows"></div></details>
      <div class="components-filters"><label>Поиск по списку<input id="components-search" type="search" placeholder="Название, артикул или материал"></label><label>Раздел<select id="components-category"><option value="all">Все комплектующие</option></select></label></div>
      <p id="components-count" class="components-count" role="status" aria-live="polite"></p>
      <table class="components-table"><caption class="sr-only">Комплектующие текущей модели</caption><thead><tr><th scope="col">Наименование</th><th scope="col">Материал и примечание</th><th scope="col">Количество</th></tr></thead><tbody id="components-rows"></tbody></table>
      <p id="components-empty" class="components-empty" hidden>Ничего не найдено. Измените поиск или выберите другой раздел.</p>
      <div id="components-pagination" class="components-pagination"><button id="components-prev" class="button secondary">Назад</button><span id="components-page"></span><button id="components-next" class="button secondary">Далее</button></div>
      <footer class="components-notes"><p>Панели — готовые детали, а не количество листов для раскроя. Составное изделие считается целиком; число пар и упаковок сверяйте с комплектацией поставщика.</p><p>Дополнения технолога включены в общий список и сохраняются при обновлении модели.</p><p id="components-review-note" hidden></p></footer></div>`;
    $('viewport').append(dialog);
    for(const [key,label] of COMPONENT_CATEGORIES){
      const option=el('option',componentGroupLabel(label));option.value=key;$('components-category').append(option);
      if(key!=='review')$('component-category').append(option.cloneNode(true));
    }
    for(const unit of COMPONENT_UNITS){const option=el('option',unitLabel(unit));option.value=unit;$('component-unit').append(option);}
    $('components-open').onclick=()=>this.show();$('components-close').onclick=()=>dialog.close();
    $('components-search').oninput=$('components-category').onchange=()=>{this.page=0;this.render();};
    const turnPage=delta=>{this.page+=delta;this.render();dialog.querySelector('.components-table').scrollIntoView({block:'start'});};
    $('components-prev').onclick=()=>turnPage(-1);$('components-next').onclick=()=>turnPage(1);
    $('components-add').onclick=()=>this.edit();$('components-cancel').onclick=()=>this.cancelEdit();
    $('component-category').onchange=()=>this.updateUnits();
    $('components-form').onsubmit=e=>{e.preventDefault();this.save();};
    $('components-refresh').onclick=()=>this.refresh();
    dialog.addEventListener('close',()=>{clearInterval(this.timer);this.cancelEdit();});
    dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  }
  setModel(report,title){this.reset();this.report=report;this.title=title;$('components-open').disabled=!report;}
  setContext(model,base){this.context={base,canManage:!!model.canManage};}
  reset(){
    this.generation++;this.abort?.abort();clearInterval(this.timer);
    if(this.dialog.open)this.dialog.close();
    this.context=null;this.report=null;this.manual=[];this.loaded=false;this.loading=false;this.saving=false;this.page=0;this.editing=null;
    $('components-form').hidden=true;$('components-rows').replaceChildren();$('components-open').disabled=true;
  }
  show(){
    if(!this.report)return;
    this.page=0;$('components-search').value='';$('components-category').value='all';$('components-model').textContent=this.title||'Модель';$('components-status').textContent='';
    this.render();this.dialog.showModal();this.refresh();
    clearInterval(this.timer);this.timer=setInterval(()=>{if(!document.hidden&&this.dialog.open&&!this.editing)this.refresh(true);},10000);
  }
  status(text,error=false){$('components-status').textContent=text;$('components-status').classList.toggle('is-error',error);}
  async request(suffix='',method='GET',data){
    return withRequestTimeout(this.abort.signal,15000,async signal=>{
      const response=await fetch(this.context.base+'/components'+suffix,{method,cache:'no-store',headers:method==='GET'?{}:{'Content-Type':'application/json','X-Requested-With':'BazisView'},body:data?JSON.stringify(data):undefined,signal});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Не удалось сохранить позицию.');
      return result.items;
    });
  }
  async refresh(silent=false){
    if(!this.context||this.loading||this.saving||this.editing)return;
    const generation=this.generation;this.loading=true;this.abort=new AbortController();
    if(!silent)this.status('Загружаем ручные позиции…');this.controls();
    try{const items=await this.request();if(generation!==this.generation)return;
      const changed=JSON.stringify(items)!==JSON.stringify(this.manual);this.manual=items;this.loaded=true;
      if(changed||!silent)this.render();if(!silent||$('components-status').classList.contains('is-error'))this.status('Список актуален.');
    }catch(e){if(generation===this.generation)this.status('Не удалось загрузить ручные позиции. '+e.message,true);}
    finally{if(generation===this.generation){this.loading=false;this.controls();}}
  }
  controls(){
    const owner=!!this.context?.canManage;
    $('components-add').hidden=!owner;$('components-add').disabled=!this.loaded||this.loading||this.saving||!!this.editing||this.manual.length>=MAX_MANUAL_COMPONENTS;
    $('components-refresh').hidden=!this.context;$('components-refresh').disabled=this.loading||this.saving||!!this.editing;
    $('components-fields').disabled=this.saving;
    $('components-save').textContent=this.saving?'Сохраняем…':'Сохранить позицию';
    $('components-manual-manager').hidden=!owner||!this.manual.length;
    for(const b of $('components-manual-rows').querySelectorAll('button'))b.disabled=this.loading||this.saving||!!this.editing;
  }
  updateUnits(){
    const panels=$('component-category').value==='panels';
    for(const option of $('component-unit').options)option.disabled=panels&&option.value!=='шт.';
    if(panels)$('component-unit').value='шт.';
    $('component-quantity').min=panels?'1':'0.001';$('component-quantity').step=panels?'1':'0.001';
  }
  edit(row=null){
    if(!this.context?.canManage||!this.loaded||this.loading||this.saving)return;
    this.editing=row?{...row}:{id:crypto.randomUUID()};
    $('components-form').reset();$('components-form-title').textContent=row?'Изменить позицию':'Новая позиция';
    for(const field of fields)$('component-'+field).value=row?.[field]??({category:'hardware',quantity:1,unit:'шт.'}[field]||'');
    $('components-form-error').hidden=true;$('components-form').hidden=false;this.updateUnits();this.controls();
    $('component-name').focus();$('components-form').scrollIntoView({block:'start'});
  }
  cancelEdit(){this.editing=null;$('components-form').hidden=true;this.controls();}
  async save(){
    if(!this.editing||this.saving||!$('components-form').reportValidity())return;
    const row={...this.editing};for(const field of fields)row[field]=field==='quantity'?Number($('component-'+field).value):$('component-'+field).value;
    const generation=this.generation;this.saving=true;this.abort=new AbortController();$('components-form-error').hidden=true;this.controls();
    try{const items=await this.request(row.revision?'/'+row.id:'',row.revision?'PATCH':'POST',row);if(generation!==this.generation)return;
      this.manual=items;this.cancelEdit();this.render();this.status('Позиция сохранена. Она доступна всем зрителям проекта.');$('components-add').focus();
    }catch(e){if(generation===this.generation){$('components-form-error').textContent=e.message;$('components-form-error').hidden=false;}}
    finally{if(generation===this.generation){this.saving=false;this.controls();}}
  }
  async remove(row){
    if(this.loading||this.saving||this.editing)return;const generation=this.generation;this.saving=true;this.abort=new AbortController();this.controls();this.status('Удаляем позицию…');
    try{const items=await this.request('/'+row.id,'DELETE',{revision:row.revision});if(generation!==this.generation)return;this.manual=items;this.render();this.status('Ручная позиция удалена.');}
    catch(e){if(generation===this.generation){this.status(e.message,true);this.render();}}
    finally{if(generation===this.generation){this.saving=false;this.controls();}}
  }
  renderManual(){
    $('components-manual-summary').textContent=`Ручные позиции — ${this.manual.length}. Изменить или удалить`;
    const rows=$('components-manual-rows');rows.replaceChildren();
    for(const row of this.manual){
      const item=el('div',undefined,'components-manual-row'),info=el('div');info.append(el('strong',row.name),el('span',`${format(row.quantity)} ${unitLabel(row.unit)}${row.code?' · '+row.code:''}`));
      const actions=el('div',undefined,'components-row-actions'),edit=el('button','Изменить','button secondary'),remove=el('button','Удалить','button secondary');edit.type=remove.type='button';
      edit.setAttribute('aria-label','Изменить '+row.name);remove.setAttribute('aria-label','Удалить '+row.name);edit.onclick=()=>this.edit(row);
      remove.onclick=()=>{const confirm=el('button','Да, удалить','button secondary'),cancel=el('button','Отмена','button secondary');confirm.type=cancel.type='button';confirm.onclick=()=>this.remove(row);cancel.onclick=()=>{this.renderManual();this.controls();};actions.replaceChildren(el('span','Удалить эту позицию?'),confirm,cancel);};
      actions.append(edit,remove);item.append(info,actions);rows.append(item);
    }
  }
  render(){
    if(!this.report)return;
    const report=withManualComponents(this.report,this.manual),category=$('components-category').value,items=filterComponents(report.items,{query:$('components-search').value,category,groupLabel:componentGroupLabel});
    const totals=$('components-totals');totals.replaceChildren();
    for(const [key,label] of COMPONENT_CATEGORIES){
      const units=report.totalsByUnit[key];if(!Object.keys(units).length&&['objects','review'].includes(key))continue;
      const button=el('button');button.type='button';button.dataset.category=key;button.setAttribute('aria-pressed',String(key===category));
      button.append(el('span',componentGroupLabel(label)),el('strong',Object.entries(units).map(([unit,n])=>`${format(n)} ${unitLabel(unit)}`).join(' · ')||'0 шт.'));
      button.onclick=()=>{$('components-category').value=key;this.page=0;this.render();};totals.append(button);
    }
    $('components-review-note').textContent=report.totals.review?'В разделе «Уточнить» показаны записи, назначение которых нужно проверить перед закупкой.':'';
    $('components-review-note').hidden=!report.totals.review;
    const pages=Math.max(1,Math.ceil(items.length/pageSize));this.page=Math.max(0,Math.min(this.page,pages-1));
    const start=this.page*pageSize,end=Math.min(start+pageSize,items.length),tbody=$('components-rows');tbody.replaceChildren();
    $('components-count').textContent=`Позиций: ${format(items.length)} из ${format(report.items.length)}${items.length?` · Показаны ${start+1}–${end}`:''}`;
    for(const row of items.slice(start,end)){
      const tr=el('tr'),name=el('td'),details=el('td'),quantity=el('td');name.dataset.label='Наименование';details.dataset.label='Материал и примечание';quantity.dataset.label='Количество';
      name.append(el('small',componentGroupLabel(row.group),'components-group'),el('strong',row.category==='panels'?componentGroupLabel(row.name):row.name));
      if(row.code)name.append(el('span','Код / артикул: '+row.code));
      if(row.manualQuantity)name.append(el('small',`Добавлено технологом: ${format(row.manualQuantity)} ${unitLabel(row.unit)}`,'components-manual-badge'));
      if(row.material)details.append(el('span',row.material));if(row.note)details.append(el('small',row.note));if(!details.childNodes.length)details.textContent='—';
      quantity.className='components-quantity';quantity.textContent=`${format(row.quantity)} ${unitLabel(row.unit)}`;tr.append(name,details,quantity);tbody.append(tr);
    }
    $('components-empty').hidden=!!items.length;$('components-pagination').hidden=pages<=1;
    $('components-page').textContent=`${this.page+1} / ${pages}`;$('components-prev').disabled=this.page===0;$('components-next').disabled=this.page===pages-1;
    this.renderManual();this.controls();
  }
}

