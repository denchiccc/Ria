import {UnbandedHighlight} from './unbanded-highlight.js';
import {ModelAnalysisHighlight} from './model-analysis-highlight.js';
import {filterAnalysisMaterials,loadMaterialExclusions} from './analysis-material-filters.js';
import {ANALYSIS_CLIENT_TIMEOUT_MS} from './model-analysis-limits.js';
const $=id=>document.getElementById(id);
const labels={'panel-collision':'Пересечение деталей','hardware-collision':'Фурнитура задевает деталь','floating-hardware':'Крепёж в воздухе','back-gap':'Щель в заднике',unbanded:'Торцы без кромки'};
const levels={error:'Ошибка',warning:'Проверьте',review:'Замечание'};
const edgeDirections={vertical:'Вертикальная кромка',horizontal:'Горизонтальная кромка',other:'Наклонная или криволинейная кромка'};
const edgeDirection=issue=>Object.hasOwn(edgeDirections,issue.edge?.orientation)?issue.edge.orientation:'other';

export async function readAnalysisResponse(response){
  let result;
  try{result=await response.json();}catch(error){
    if(error.name==='AbortError')throw error;
    throw new Error([502,503,504].includes(response.status)?'Сервер временно недоступен. Подождите немного и нажмите «Проверить модель» ещё раз.':'Не удалось получить результат проверки. Повторите попытку.');
  }
  if(!response.ok)throw new Error(typeof result?.error==='string'?result.error:'Не удалось проверить модель. Повторите попытку.');
  if(!result?.analysis||!Array.isArray(result.analysis.issues)||!Array.isArray(result.analysis.limitations)||!result.analysis.stats)throw new Error('Сервер вернул неполный результат проверки. Обновите страницу и повторите попытку.');
  return result.analysis;
}

export class ModelAnalysisUI{
  constructor({prepare,invalidate,focus,onAvailabilityChange=()=>{}}){
    this.onAvailabilityChange=onAvailabilityChange;this.unbanded=new UnbandedHighlight(invalidate);
    this.prepare=prepare;this.invalidate=invalidate;this.focus=focus;this.highlight=new ModelAnalysisHighlight();this.context=null;this.root=null;this.result=null;this.selected=null;this.request=null;
    this.excludedMaterials=new Set();this.materials=[];this.exclusionStorageKey=null;
    this.section=document.createElement('section');this.section.id='model-analysis';this.section.className='sidebar-section model-analysis';this.section.hidden=true;
    this.section.innerHTML=`<div id="analysis-panel" hidden><p class="analysis-intro">Проверка сохранённой модели в закрытом положении. Замечания можно увидеть красным в рентгене.</p>
      <div id="analysis-quick-edges" class="analysis-quick-edges"><button type="button" class="button secondary" id="analysis-quick-toggle" aria-pressed="false">Показать незакромлённые участки</button><input id="analysis-quick-color" type="color" value="#ed2929" aria-label="Цвет подсветки незакромлённых участков" title="Цвет подсветки"></div>
      <p id="analysis-quick-status" class="control-hint" role="status" hidden></p>
      <label for="analysis-min-thickness">Кромки: толщина панели от, мм</label><input id="analysis-min-thickness" type="number" min="0" max="100" step="0.5" value="8">
      <label for="analysis-back-gap">Задник: допустимый зазор, мм</label><input id="analysis-back-gap" type="number" min="0" max="20" step="0.5" value="1">
      <details class="analysis-material-exclusions"><summary>Исключения материалов <span id="analysis-excluded-count"></span></summary>
        <p class="control-hint">Отметьте материалы, для которых не нужно показывать замечания и необлицованные кромки. Пересечения с такими деталями тоже будут скрыты. Детали остаются в расчёте крепежа и задников.</p>
        <p id="analysis-materials-loading" class="control-hint">Список материалов появится после проверки модели.</p>
        <fieldset id="analysis-excluded-fields" hidden><legend class="sr-only">Не показывать замечания по материалам</legend>
          <label for="analysis-material-search">Найти материал</label><input id="analysis-material-search" type="search" placeholder="Название материала">
          <div id="analysis-material-list" class="analysis-material-list"></div>
          <button id="analysis-material-reset" class="button secondary" type="button">Убрать все исключения</button>
        </fieldset><p id="analysis-material-storage" class="control-hint"></p>
      </details>
      <div class="analysis-actions"><button id="analysis-run" class="button primary">Проверить модель</button><button id="analysis-cancel" class="button secondary" hidden>Отменить</button></div>
      <p id="analysis-status" role="status" aria-live="polite">Нажмите «Проверить модель».</p>
      <div id="analysis-results" hidden><label class="analysis-check"><input id="analysis-show" type="checkbox" checked>Красная подсветка</label>
      <fieldset class="analysis-edge-options"><legend>Необлицованные кромки</legend>
      <label class="analysis-check"><input id="analysis-edge-vertical" type="checkbox">Вертикальные <span id="analysis-edge-vertical-count"></span></label>
      <label class="analysis-check"><input id="analysis-edge-horizontal" type="checkbox">Горизонтальные <span id="analysis-edge-horizontal-count"></span></label>
      <label class="analysis-check" id="analysis-edge-other-row" hidden><input id="analysis-edge-other" type="checkbox">Наклонные и криволинейные <span id="analysis-edge-other-count"></span></label>
      <p class="control-hint">Направление в собранной модели, независимо от ракурса.</p></fieldset>
      <label for="analysis-filter">Показать замечания</label><select id="analysis-filter"><option value="all">Все категории</option></select>
      <button id="analysis-all" class="button secondary" hidden>Подсветить весь список</button><p id="analysis-selection" class="control-hint"></p><div id="analysis-list" class="analysis-list" aria-label="Замечания по модели"></div>
      <details class="analysis-limitations"><summary>Что проверено и ограничения</summary><p id="analysis-coverage"></p><ul id="analysis-limit-list"></ul><p>Отсутствие замечаний не заменяет технологическую проверку в БАЗИС. Проверяются пересечения деталей, фурнитура вне мест крепления, крепёж в воздухе и щели у задников. Правила производителя фурнитуры автоматически не проверяются. Торец без кромки или зазор может быть предусмотрен конструкцией.</p></details></div></div>`;
    document.querySelector('.environment-controls').before(this.section);
    $('analysis-quick-toggle').onclick=()=>this.setQuickEdges(!this.quickEdges);
    $('analysis-quick-color').oninput=()=>{this.unbanded.material.color.set($('analysis-quick-color').value);this.invalidate();};
    $('analysis-min-thickness').oninput=()=>{if(this.quickEdges)this.updateQuickEdges();};
    $('analysis-run').onclick=()=>this.run();$('analysis-cancel').onclick=()=>this.cancel();
    $('analysis-show').onchange=()=>{if(this.quickEdges&&$('analysis-show').checked)this.setQuickEdges(false);else this.refreshHighlight();};
    for(const direction of Object.keys(edgeDirections))$(`analysis-edge-${direction}`).onchange=()=>{this.selected=null;this.renderResults();};
    $('analysis-filter').onchange=()=>{if($('analysis-filter').value==='unbanded')for(const direction of Object.keys(edgeDirections))$(`analysis-edge-${direction}`).checked=true;this.selected=null;this.renderResults();};
    $('analysis-all').onclick=()=>{if(this.quickEdges)this.setQuickEdges(false);this.selected=null;this.renderResults();};
    $('analysis-material-search').oninput=()=>this.renderMaterials();
    $('analysis-material-reset').onclick=()=>{this.excludedMaterials.clear();this.saveExclusions();this.selected=null;this.renderMaterials();this.renderResults();};
  }
  setContext(model,base,user,root,visibility){
    this.reset();
    const publicView=/^\/api\/public\/[a-f0-9]{64}$/.test(base);
    if(!publicView&&(user?.role!=='constructor'||user.approvalStatus==='pending'||!/^\/api\/models\/[a-f0-9-]{36}$/.test(base)))return;
    this.visibility=visibility;this.quickAvailable=model.canCreateDrawings!==false&&root?.userData?.sourceFormat!=='pro100';
    this.context={id:model.id,revision:model.revision,base};this.root=root;this.section.hidden=false;
    this.exclusionStorageKey=`mebelview.analysis.materials.${publicView?'public':user.id}.${model.id}`;
    try{this.excludedMaterials=loadMaterialExclusions(localStorage,this.exclusionStorageKey);}catch{}
    this.onAvailabilityChange(true);
  }
  setQuickEdges(enabled){
    this.quickEdges=enabled;
    this.updateQuickToggle();
    if(enabled){this.highlight.clear();this.updateQuickEdges();}
    else{this.unbanded.clear();this.refreshHighlight();}
    this.invalidate();
  }
  updateQuickToggle(){
    const button=$('analysis-quick-toggle');
    button.setAttribute('aria-pressed',String(this.quickEdges));
    button.textContent=(this.quickEdges?'Скрыть':'Показать')+' незакромлённые участки';
    $('analysis-quick-status').hidden=!this.quickEdges;
  }
  updateQuickEdges(){
    const field=$('analysis-min-thickness'),minimum=field.valueAsNumber,status=$('analysis-quick-status');
    if(!field.value||!Number.isFinite(minimum)||minimum<0||minimum>100){
      this.unbanded.clear();status.textContent='Укажите толщину от 0 до 100 мм.';this.invalidate();return;
    }
    status.textContent='Проверяем кромки…';
    this.unbanded.show(this.root,this.visibility,{minimum,excluded:this.excludedMaterials,onProgress:({count,skipped,done})=>{
      status.textContent=(done?'Участков без кромки: ':'Проверяем кромки… Найдено: ')+count+(skipped?'. Панелей без полных данных: '+skipped:'');
    }});
  }
  setOpen(open){
    $('analysis-panel').hidden=!open||!this.context;
    $('analysis-quick-edges').hidden=!this.quickAvailable;
    if(!open)this.cancel();
    this.refreshHighlight();
  }
  async run(){
    if(!this.context||this.request)return;
    const minimum=Number($('analysis-min-thickness').value);
    if(!Number.isFinite(minimum)||minimum<0||minimum>100||!$('analysis-min-thickness').value){$('analysis-status').textContent='Укажите толщину от 0 до 100 мм.';return;}
    const backGapTolerance=Number($('analysis-back-gap').value);
    if(!Number.isFinite(backGapTolerance)||backGapTolerance<0||backGapTolerance>20||!$('analysis-back-gap').value){$('analysis-status').textContent='Укажите допустимый зазор задника от 0 до 20 мм.';return;}
    if(this.quickEdges)this.setQuickEdges(false);
    const context=this.context,controller=new AbortController();this.request=controller;this.result=null;this.selected=null;this.highlight.clear();this.prepare();
    $('analysis-results').hidden=true;this.busy(true);
    const started=Date.now();let timedOut=false;
    const progress=()=>{if(this.request!==controller)return;const seconds=Math.floor((Date.now()-started)/1000),elapsed=seconds>=60?`${Math.floor(seconds/60)} мин ${seconds%60} с`:`${seconds} с`;$('analysis-status').textContent=`Проверяем геометрию, крепёж, задники и кромки… Сложная модель может занять до 5 минут.${seconds>=5?` Прошло: ${elapsed}.`:''}`;};
    progress();const progressTimer=setInterval(progress,1000);
    const timeout=setTimeout(()=>{timedOut=true;controller.abort();},ANALYSIS_CLIENT_TIMEOUT_MS);
    try{
      const response=await fetch(context.base+'/analysis',{method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json','X-Requested-With':'BazisView'},body:JSON.stringify({revision:context.revision,minEdgeThickness:minimum,backGapTolerance})});
      const result=await readAnalysisResponse(response);
      if(this.request!==controller||this.context!==context)return;
      this.result=result;$('analysis-show').checked=true;
      this.materials=Array.isArray(result.materials)?result.materials:[];this.renderMaterials();
      $('analysis-filter').replaceChildren(new Option('Все категории','all'));
      for(const code of Object.keys(labels))if(this.result.issues.some(i=>i.code===code))$('analysis-filter').append(new Option(labels[code],code));
      this.renderResults();
    }catch(e){if(this.request===controller)$('analysis-status').textContent=e.name==='AbortError'?(timedOut?'Сервер не вернул результат проверки вовремя. Повторите попытку.':'Проверка остановлена. Результат не получен.'):e instanceof TypeError?'Не удалось связаться с сервером. Проверьте соединение и повторите попытку.':e.message;}
    finally{clearTimeout(timeout);clearInterval(progressTimer);if(this.request===controller){this.request=null;this.busy(false);}}
  }
  saveExclusions(){
    if(this.quickEdges)this.updateQuickEdges();
    try{localStorage.setItem(this.exclusionStorageKey,JSON.stringify([...this.excludedMaterials]));$('analysis-material-storage').textContent='Выбор сохранён для этой модели в этом браузере.';}
    catch{$('analysis-material-storage').textContent='Выбор действует до закрытия страницы: браузер не разрешил сохранить настройки.';}
  }
  renderMaterials(){
    const query=$('analysis-material-search').value.trim().toLocaleLowerCase('ru-RU'),list=$('analysis-material-list');list.replaceChildren();
    $('analysis-excluded-fields').hidden=!this.materials.length;$('analysis-materials-loading').hidden=!!this.materials.length;
    const count=this.materials.filter(m=>this.excludedMaterials.has(m.key)).length;$('analysis-excluded-count').textContent=count?`(${count})`:'';
    $('analysis-material-reset').disabled=!this.excludedMaterials.size;
    for(const material of this.materials.filter(m=>m.name.toLocaleLowerCase('ru-RU').includes(query))){
      const row=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span'),count=document.createElement('small');
      row.className='analysis-check analysis-material-option';input.type='checkbox';input.checked=this.excludedMaterials.has(material.key);input.setAttribute('aria-label',`Исключить материал: ${material.name}`);name.textContent=material.name;count.textContent=`${material.count} дет.`;
      input.onchange=()=>{input.checked?this.excludedMaterials.add(material.key):this.excludedMaterials.delete(material.key);this.saveExclusions();this.selected=null;this.renderResults();$('analysis-excluded-count').textContent=this.materials.some(m=>this.excludedMaterials.has(m.key))?`(${this.materials.filter(m=>this.excludedMaterials.has(m.key)).length})`:'';$('analysis-material-reset').disabled=!this.excludedMaterials.size;};
      row.append(input,name,count);list.append(row);
    }
    if(!list.childElementCount&&this.materials.length){const p=document.createElement('p');p.className='control-hint';p.textContent='Материалы не найдены.';list.append(p);}
  }
  materialIssues(){return filterAnalysisMaterials(this.result?.issues||[],this.excludedMaterials);}
  visibleIssues(){return this.materialIssues().filter(i=>(i.code!=='unbanded'||$(`analysis-edge-${edgeDirection(i)}`).checked)&&($('analysis-filter').value==='all'||i.code===$('analysis-filter').value));}
  renderResults(){
    if(!this.result)return;
    const all=this.materialIssues(),hidden=this.result.issues.length-all.length,edges=all.filter(i=>i.code==='unbanded').length,errors=all.filter(i=>i.level==='error').length,other=all.length-edges-errors;
    $('analysis-results').hidden=false;
    for(const direction of Object.keys(edgeDirections)){
      const count=all.filter(i=>i.code==='unbanded'&&edgeDirection(i)===direction).length;
      $(`analysis-edge-${direction}-count`).textContent=`(${count})`;
      if(direction==='other')$('analysis-edge-other-row').hidden=!count;
    }
    $('analysis-status').textContent=`${this.result.complete?'Проверка завершена':'Проверка выполнена частично'}. Ошибок: ${errors} · Замечаний: ${other} · Торцов без кромки: ${edges}.${hidden?` Скрыто по материалам: ${hidden}.`:''}`;
    const list=$('analysis-list');list.replaceChildren();const visible=this.visibleIssues();
    if(!visible.length){const p=document.createElement('p');p.textContent=$('analysis-filter').value==='unbanded'&&edges?'Необлицованные кромки выбранных направлений не показаны. Включите нужные переключатели выше.':hidden?'Для выбранных настроек замечаний не показано. Проверьте исключения материалов и категории.':this.result.complete?'В выбранных категориях замечаний не найдено.':'В выбранных категориях замечаний не показано. Проверка неполная — это не подтверждает отсутствие ошибок. См. ограничения ниже.';list.append(p);}
    for(const issue of visible){
      const button=document.createElement('button');button.type='button';button.className='analysis-issue';button.setAttribute('aria-pressed',String(this.selected===issue.id));
      const type=document.createElement('strong'),name=document.createElement('span'),message=document.createElement('span');
      type.textContent=`${levels[issue.level]} · ${issue.code==='unbanded'?edgeDirections[edgeDirection(issue)]:labels[issue.code]}`;name.textContent=issue.names.join(' ↔ ');message.textContent=issue.message;
      button.title=issue.paths.join('\n');button.append(type,name,message);
      button.onclick=()=>{if(this.quickEdges)this.setQuickEdges(false);this.selected=issue.id;$('analysis-show').checked=true;this.renderResults();const keys=new Set(issue.keys),parts=[];this.root.traverse(n=>{if(keys.has(n.userData.analysisKey))parts.push(n);});this.focus(parts,issue.bounds);};list.append(button);
    }
    $('analysis-all').hidden=!this.selected;
    $('analysis-selection').textContent=this.selected?'Выбрано одно замечание. Красным показаны место пересечения, щель или крепёж.':'Нажмите на замечание, чтобы приблизить связанные детали. Красным показаны пересечения, щели и крепёж.';
    const s=this.result.stats;$('analysis-coverage').textContent=`Панелей и профилей: ${s.panels}. Объектов фурнитуры: ${s.fittings}. Мест установки проверено: ${s.drillingChecked}. Пар геометрии: ${s.pairs}.${s.skippedPairs?` Пропущено сложных пар: ${s.skippedPairs}.`:''} Задников: ${s.backPanels??0}, проёмов проверено: ${s.backOpeningsChecked??0}. Редакция: ${this.result.revision}.`;
    $('analysis-limit-list').replaceChildren(...this.result.limitations.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
    document.querySelector('.analysis-limitations').open=!this.result.complete;
    this.refreshHighlight();
  }
  refreshHighlight(){
    this.highlight.clear();
    if(!this.quickEdges&&this.root&&this.result&&!$('analysis-panel').hidden&&$('analysis-show').checked){this.prepare();this.highlight.set(this.root,this.visibleIssues().filter(i=>!this.selected||i.id===this.selected));}
    this.invalidate();
  }
  poseChanged(){if(this.highlight.entries.length){this.highlight.clear();$('analysis-show').checked=false;$('analysis-selection').textContent='Положение модели изменено. Включите подсветку, чтобы вернуться к проверенному закрытому положению.';this.invalidate();}}
  render(renderer,camera){if(this.quickEdges)this.unbanded.render(renderer,camera);else this.highlight.render(renderer,camera);}
  busy(value){$('analysis-quick-toggle').disabled=value;$('analysis-run').disabled=value;$('analysis-min-thickness').disabled=value;$('analysis-back-gap').disabled=value;$('analysis-excluded-fields').disabled=value;$('analysis-cancel').hidden=!value;this.section.setAttribute('aria-busy',String(value));}
  cancel(){if(this.request){const request=this.request;this.request=null;request.abort();this.busy(false);$('analysis-status').textContent='Проверка отменена. Результат не получен.';}}
  reset(){this.cancel();this.quickEdges=false;this.quickAvailable=false;this.visibility=null;this.unbanded.reset();this.updateQuickToggle();this.context=null;this.root=null;this.result=null;this.selected=null;this.materials=[];this.excludedMaterials=new Set();this.exclusionStorageKey=null;$('analysis-material-search').value='';$('analysis-material-storage').textContent='';this.renderMaterials();this.highlight.clear();this.section.hidden=true;$('analysis-panel').hidden=true;$('analysis-results').hidden=true;$('analysis-list').replaceChildren();for(const direction of Object.keys(edgeDirections))$(`analysis-edge-${direction}`).checked=false;$('analysis-status').textContent='Нажмите «Проверить модель».';this.onAvailabilityChange(false);this.invalidate();}
}
