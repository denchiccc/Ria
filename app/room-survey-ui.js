
import {roomSurveyIssues,DEFAULT_WALL_THICKNESS} from './room-survey-geometry.js';
import {renderRoomPlan, mountRoomPreview, editRoomPhoto} from './room-survey-preview.js';
import {mountSurveyPlan} from './room-survey-plan-editor.js';
import {mountSurveyWall} from './room-survey-wall-editor.js';

const base = '/api/room-surveys';
const libraryHash = '#library/surveys';
const turnDirections = [['1','Налево'],['-1','Направо']];
const emptyData = () => ({schemaVersion:1,nodes:[],walls:[],zones:[],defaultCeiling:2500});
const id = () => crypto.randomUUID();
const featureNames = {
  socket:'Розетка', 'socket-box':'Подрозетник', wire:'Вывод провода', pipe:'Труба',
  vent:'Вентиляция', ac:'Кондиционер', other:'Другое'
};
function element(tag, className, ...children) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.append(...children.filter(child => child != null));
  return el;
}

function button(text, onClick, primary = false) {
  const el = element('button', 'button ' + (primary ? 'primary' : 'secondary'), text);
  el.type = 'button';
  el.onclick = onClick;
  return el;
}

function link(text, hash, primary = false) {
  const el = element('a', 'button ' + (primary ? 'primary' : 'secondary'), text);
  el.href = hash;
  return el;
}

function select(options, value) {
  const el = element('select');
  for (const [key,label] of options) {
    const option = element('option', '', label);
    option.value = key;
    el.append(option);
  }
  el.value = value;
  return el;
}

function field(label, control, help) {
  control.setAttribute('aria-label',label);
  return element('label', 'survey-field', element('span', '', label), control, help ? element('small', '', help) : null);
}

function editText(label, value, onChange, {required=false,placeholder='',maxLength=120}={}) {
  const el = element('input');
  el.value = value ?? '';
  el.required = required;
  el.placeholder = placeholder;
  el.maxLength = maxLength;
  if (onChange) el.oninput = () => onChange(el.value);
  return field(label, el);
}

function parseDecimal(value) {
  const text = value.trim().replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/u.test(text) ? Number(text) : NaN;
}

function editNumber(label, value, onChange, {optional=false,min=-100000,max=100000,integer=false}={}) {
  const el = element('input');
  el.inputMode = integer ? 'numeric' : 'decimal';
  el.value = value ?? '';
  const check = element('small','survey-field-error');
  check.hidden = true;
  const checkNumber = () => {
    const blank = !el.value.trim();
    const n = parseDecimal(el.value);
    const valid = blank && optional || Number.isFinite(n) && n>=min && n<=max && (!integer || Number.isInteger(n));
    el.setAttribute('aria-invalid', String(!valid));
    check.hidden = valid;
    check.textContent = blank ? 'Введите размер' : 'Допустимый диапазон ' + min + '–' + max;
    return {valid,value:blank ? undefined : n};
  };
  el.oninput = () => {
    const result = checkNumber();
    if (result.valid) onChange?.(result.value);
  };
  el.onblur = checkNumber;
  const wrap = field(label, el);
  wrap.append(check);
  return wrap;
}

let draftDatabase;
function getDraftDatabase() {
  if (!draftDatabase) {
    draftDatabase = new Promise((resolve,reject) => {
      const request = indexedDB.open('mebelview-room-survey',1);
      request.onupgradeneeded = () => request.result.createObjectStore('drafts');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return draftDatabase;
}

async function draft(method, key, value) {
  const db = await getDraftDatabase();
  return new Promise((resolve,reject) => {
    const tx = db.transaction('drafts',method==='get' ? 'readonly' : 'readwrite');
    const store = tx.objectStore('drafts');
    const request = method==='put' ? store.put(value,key) : store[method](key);
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}

function getNode(data,nodeId) {
  return data.nodes.find(node => node.id===nodeId);
}

function newNode(x,y,reference) {
  return {id:id(),x,y,floor:reference?.floor ?? 0,ceiling:reference?.ceiling ?? 2500,leanX:0,leanY:0};
}

function newWall(data,start,end,boundary) {
  const names = new Set(data.walls.map(wall => wall.name));
  let index = 1;
  while (names.has('Стена ' + index)) index++;
  const wall = {id:id(),name:'Стена ' + index,start:start.id,end:end.id,openings:[],features:[]};
  if (!boundary) wall.boundary = false;
  data.walls.push(wall);
  return wall;
}

function jointTurn(data,previous,start,end) {
  const from=getNode(data,previous.start===start.id ? previous.end : previous.start);
  if (!from) return 0;
  const before=Math.atan2(start.y-from.y,start.x-from.x);
  const after=Math.atan2(end.y-start.y,end.x-start.x);
  const delta=after-before;
  return Math.round(Math.atan2(Math.sin(delta),Math.cos(delta))*180000/Math.PI)/1000;
}

function offsetNode(point,angle,length) {
  const round = n => Math.round(n*1000)/1000;
  return newNode(round(point.x + Math.cos(angle)*length),round(point.y + Math.sin(angle)*length),point);
}

export function installRoomSurveys(host,{api}) {
  let state, resumeAfterSave, generation = 0, teardownPreview, redraw;
  const details = new Map();
  const notice = element('p','survey-notice');
  notice.setAttribute('role','alert');
  notice.hidden = true;

  function say(message = '') {
    notice.textContent = message;
    notice.hidden = !message;
  }

  function leave() {
    generation++;
    state = null;
    details.clear();
    clearPreview();
    host.replaceChildren();
  }

  function clearPreview() {
    clearTimeout(redraw);
    teardownPreview?.();
    teardownPreview = null;
  }

  function localKey(userId,surveyId) {
    return userId + ':' + (surveyId || 'new');
  }

  function keepDraft(active = state) {
    if (!active) return;
    const version = ++active.localVersion;
    draft('put',active.key,{survey:structuredClone(active.survey),dirty:active.dirty}).then(() => {
      if (state!==active || version!==active.localVersion) return;
      active.hasDraft = true;
      updateStatus();
    }).catch(() => {
      if (state!==active || version!==active.localVersion) return;
      active.hasDraft = false;
      updateStatus();
    });
  }

  function updateStatus() {
    if (!state?.status) return;
    const active = state;
    active.status.textContent = active.saving ? 'Сохраняем…'
      : active.conflict ? 'Есть изменения с другого устройства'
      : active.dirty ? active.hasDraft ? 'Черновик на устройстве' : 'Есть несохранённые изменения'
      : active.offline ? 'Копия на устройстве'
      : active.survey.id ? 'Сохранено' : 'Новый замер';
  }

  function changed({preview=true}={}) {
    state.dirty = true;
    updateStatus();
    keepDraft();
    if (preview && !['photo','measure'].includes(state.view)) {
      clearTimeout(redraw);
      redraw = setTimeout(renderPreview,150);
    }
  }

  function change(name, target, {preview=true}={}) {
    return value => {
      if (value===undefined) delete target[name];
      else target[name] = value;
      changed({preview});
    };
  }

  async function open(surveyId,{userId,signal}) {
    leave();
    const version = generation;
    say();
    const loading = element('p','survey-status',surveyId?'Открываем замер…':'Загружаем замеры…');
    loading.setAttribute('role','status');
    host.append(loading);
    if (!surveyId) {
      try {
        const {surveys}=await api(base,{signal});
        if (version!==generation || signal.aborted) return;
        renderList(surveys);
      } catch (error) {
        if (version!==generation || signal.aborted) return;
        showLoadError(error.message,() => open(surveyId,{userId,signal}));
      }
      return;
    }
    const isNew = surveyId==='new';
    const key = localKey(userId,isNew ? null : surveyId);
    const [local,remote] = await Promise.allSettled([
      draft('get',key),
      isNew ? Promise.resolve({survey:{id:null,name:'',revision:0,data:emptyData()}}) : api(base+'/'+surveyId,{signal})
    ]);
    if (version!==generation || signal.aborted) return;
    const saved = local.status==='fulfilled' ? local.value : null;
    const original = remote.status==='fulfilled' ? remote.value.survey : null;
    const unavailable = !original && (!remote.reason.status || remote.reason.status>=500);
    if (!original && (!saved || !unavailable)) {
      showLoadError(remote.reason.message,() => open(surveyId,{userId,signal}));
      return;
    }
    const useDraft = !!saved && (saved.dirty || !original);
    const survey = useDraft ? saved.survey : original;
    const resumed = resumeAfterSave?.id===survey.id ? resumeAfterSave.view : null;
    resumeAfterSave=null;
    state = {
      userId,key,survey,dirty:useDraft && saved.dirty,offline:!original,hasDraft:!!saved,localVersion:0,
      conflict:useDraft && !!original && saved.survey.revision!==original.revision,remote:original,
      view:survey.data.planApplied?'3d':'plan',side:'front',wallId:null,...resumed
    };
    renderEditor();
    if (!useDraft && !isNew) keepDraft();
  }

  function showLoadError(message,retry) {
    say(message || 'Не удалось открыть замер.');
    host.replaceChildren(notice,element('div','survey-actions',link('К списку замеров',libraryHash),button('Повторить',retry)));
  }

  function renderList(surveys) {
    const list = element('div','survey-list');
    const top = element('div','survey-heading',element('h2','','Замеры помещений'),link('Новый замер',libraryHash+'/new',true));
    if (!surveys.length) list.append(element('p','survey-empty','Здесь появятся сохранённые замеры.'));
    for (const survey of surveys) {
      const card = element('a','survey-list-card',element('strong','',survey.name));
      card.href = libraryHash+'/'+survey.id;
      const updated = new Date(survey.updatedAt);
      if (Number.isFinite(updated.getTime())) card.append(element('span','',updated.toLocaleDateString('ru-RU')));
      list.append(card);
    }
    host.replaceChildren(top,list);
  }

  function confirmAction(title,description,action) {
    const dialog = element('dialog','app-dialog survey-dialog',element('h2','',title),element('p','',description));
    const close = () => dialog.close();
    const cancel = button('Отмена',close);
    const accept = button('Удалить',() => { close(); action(); },true);
    accept.classList.add('survey-danger');
    dialog.append(element('div','dialog-actions',cancel,accept));
    dialog.addEventListener('close',() => dialog.remove(),{once:true});
    host.append(dialog);
    dialog.showModal();
    cancel.focus();
  }

  function replaceFromServer() {
    const active = state;
    if (!active?.remote) return;
    active.survey = active.remote;
    active.wallId = null;
    active.side = 'front';
    active.view = active.survey.data.planApplied?'3d':'plan';
    active.dirty = false;
    active.conflict = false;
    active.offline = false;
    keepDraft();
    say();
    renderEditor();
  }

  async function save() {
    const active = state;
    if (active.saving || active.conflict) return;
    const {survey}=active;
    if (!survey.name.trim()) {
      say('Введите название замера.');
      host.querySelector('.survey-title-field input')?.focus();
      return;
    }
    const invalid = host.querySelector('[aria-invalid="true"]');
    if (invalid) {
      say('Исправьте отмеченный размер.');
      invalid.focus();
      return;
    }
    const currentDraft = structuredClone(survey);
    const saveVersion = active.localVersion;
    active.saving = true;
    active.saveButton.disabled = true;
    updateStatus();
    say();
    try {
      const route = survey.id ? base+'/'+survey.id : base;
      const method = survey.id ? 'PUT' : 'POST';
      const data = {name:currentDraft.name.trim(),data:currentDraft.data};
      if (survey.id) data.revision=currentDraft.revision;
      const {survey:saved}=await api(route,{method,data});
      if (state!==active) return;
      const changedDuringSave = active.localVersion!==saveVersion;
      active.survey.revision=saved.revision;
      active.survey.id=saved.id;
      active.remote=saved;
      active.dirty=changedDuringSave;
      active.offline=false;
      if (active.key!==localKey(active.userId,saved.id)) {
        const oldKey=active.key;
        active.key=localKey(active.userId,saved.id);
        keepDraft();
        draft('delete',oldKey).catch(() => {});
        const {view,side,wallId,cameraPose}=active;
        resumeAfterSave={id:saved.id,view:{view,side,wallId,cameraPose}};
        location.replace(libraryHash+'/'+saved.id);
        return;
      }
      keepDraft();
    } catch (error) {
      if (state!==active) return;
      if (error.status===409 && survey.id) {
        active.conflict=true;
        try {
          const result=await api(base+'/'+survey.id);
          if (state===active) active.remote=result.survey;
        } catch {}
        if (state===active) renderEditor();
      }
      if (state===active) say(error.message || 'Не удалось сохранить замер.');
    } finally {
      if (state===active) {
        active.saving=false;
        active.saveButton.disabled=active.conflict;
        updateStatus();
      }
    }
  }

  async function remove() {
    const active = state;
    if (active.saving) return;
    const {survey}=active;
    try {
      if (survey.id) await api(base+'/'+survey.id+'?revision='+survey.revision,{method:'DELETE'});
      await draft('delete',active.key).catch(() => {});
      if (state===active) location.replace(libraryHash);
    } catch (error) {
      if (state===active) say(error.message || 'Не удалось удалить замер.');
    }
  }

  async function exportSurvey() {
    const active = state;
    if (active.exporting) return;
    if (!active.survey.name.trim()) {
      say('Введите название замера.');
      return;
    }
    const issues = roomSurveyIssues(active.survey.data);
    for (const wall of active.survey.data.walls) for (const item of wall.features || []) {
      if (!Number.isFinite(item.offset) || !Number.isFinite(item.height)) {
        issues.push((wall.name || 'Стена')+' — укажите положение точки «'+(item.name || 'Вывод')+'».');
      }
    }
    if (issues.length) {
      say(issues.join(' '));
      return;
    }
    say();
    active.exporting=true;
    updateDownload(active);
    try {
      const {downloadRoomSurvey}=await import('./room-survey-export.js');
      if (state===active) await downloadRoomSurvey(active.survey);
    } catch (error) {
      if (state===active) say(error.message || 'Не удалось скачать замер.');
    } finally {
      if (state===active) {
        active.exporting=false;
        updateDownload(active);
      }
    }
  }

  function updateDownload(active) {
    active.downloadButton.disabled=!!active.exporting;
    active.downloadButton.textContent=active.exporting ? 'Готовим архив…' : 'Скачать для БАЗИСа';
  }

  function selectedWall() {
    return state.survey.data.walls.find(wall => wall.id===state.wallId);
  }


  function selectWall(wallId, side = 'front') {
    if (state.wallId===wallId && state.side===side) return;
    state.wallId=wallId;
    state.side=side;
    if (state.view==='3d') {
      teardownPreview?.selectWall?.(wallId,side);
      renderStageControls();
    } else renderEditor();
  }

  function photoFor(wall, side) {
    return wall.photos?.[side] ?? (side==='front' ? wall.photo : undefined);
  }

  function showView(view) {
    state.view=view;
    state.placePoint=null;
    say();
    renderEditor();
    if (host.getBoundingClientRect().top<0) window.scrollTo({top:0,behavior:'instant'});
  }

  function refreshCeiling(data, height) {
    const old = data.defaultCeiling ?? 2500;
    data.defaultCeiling=height;
    for (const node of data.nodes) {
      const floor=node.floor ?? 0;
      if (node.ceiling===undefined || Math.abs(node.ceiling-floor-old)<.01) node.ceiling=floor+height;
    }
    changed({preview:false});
    teardownPreview?.refresh?.();
  }

  function applyPlan() {
    if (!state.survey.data.walls.length) {
      say('Нарисуйте стены на плане.');
      return;
    }
    const invalid=state.stageControls.querySelector('[aria-invalid="true"]');
    if (invalid) {
      invalid.focus();
      return;
    }
    state.survey.data.planApplied=true;
    state.wallId=null;
    state.side='front';
    state.cameraPose=null;
    changed({preview:false});
    showView('3d');
  }

  function renderStageControls() {
    const active=state, wall=selectedWall(), data=active.survey.data;
    if (active.view==='plan') {
      const height=editNumber('Высота потолка, мм',data.defaultCeiling ?? 2500,value => {
        if (Number.isFinite(value)) refreshCeiling(data,value);
      },{min:1,max:100000});
      height.classList.add('survey-ceiling-input');
      active.applyButton=button('Применить план',applyPlan,true);
      active.applyButton.disabled=!data.walls.length;
      active.stageControls.replaceChildren(height,active.applyButton);
      return;
    }
    if (active.view==='photo' || active.view==='measure') {
      active.stageControls.replaceChildren(
        button('← Помещение 3D',() => showView('3d')),
        element('strong','survey-stage-label',(wall?.name || 'Стена')+' · '+(active.side==='back'?'Сторона Б':'Сторона А')),
        active.view==='photo'
          ? active.photoApply
          : button('Фото стороны',() => showView('photo')));
      return;
    }
    const wallPick=select([['','Выберите стену'],...data.walls.map(item=>[item.id,item.name || 'Стена'])],active.wallId || '');
    wallPick.onchange=() => selectWall(wallPick.value || null);
    const tools = [button('← План',() => showView('plan')),field('Стена',wallPick)];
    if (!wall) {
      tools.push(element('span','survey-hint','Выберите стену в 3D.'));
    } else {
      const side = select([['front','Сторона А'],['back','Сторона Б']],active.side);
      side.onchange=() => selectWall(wall.id,side.value);
      const thickness=editNumber('Толщина, мм',wall.thickness ?? DEFAULT_WALL_THICKNESS,value => {
        if (!Number.isFinite(value)) return;
        wall.thickness=value;
        changed();
      },{min:1,max:5000});
      thickness.classList.add('survey-thickness');
      tools.push(field('Сторона стены',side),thickness,
        button(photoFor(wall,active.side) ? 'Изменить фото' : 'Фото стороны',() => showView('photo')),
        button('Указать промер',() => showView('measure'),true));
    }
    active.stageControls.replaceChildren(...tools);
    renderStageDetails();
  }

  function renderStageDetails() {
    const active=state, wall=selectedWall(), data=active.survey.data;
    const visible=active.view==='plan' || (active.view==='3d' && wall);
    active.extras.hidden=!visible;
    if (!visible) {
      active.extras.replaceChildren();
      return;
    }
    if (active.view==='plan') {
      const controls=element('div','survey-group',wallBuilder(wall),surfaceEditor(),zonesEditor());
      if (wall) controls.append(section(wall.id+'coordinates','Углы и уровни стены',element('div','survey-group',
        wallAngleEditor(wall),editNode(wall,wall.start,'Начальный угол'),editNode(wall,wall.end,'Конечный угол'))));
      active.extras.replaceChildren(section('plan-details','Перегородки, уровни и препятствия',controls));
      return;
    }
    active.extras.replaceChildren(section(wall.id+'settings','Настройки стены',element('div','survey-group',
      editText('Название стены',wall.name,change('name',wall,{preview:false})),
      openingsEditor(wall),featuresEditor(wall),wallAngleEditor(wall))));
  }

  function renderPreview() {
    if (!state) return;
    clearPreview();
    const active=state, pane=active.pane, wall=selectedWall(), data=active.survey.data;
    pane.replaceChildren();
    active.placement.hidden=!active.placePoint;
    try {
      if (active.view==='photo' && wall) {
        let pending=photoFor(wall,active.side);
        active.photoApply.disabled=true;
        active.photoApply.onclick=() => {
          wall.photos ||= {};
          if (pending) wall.photos[active.side]=pending;
          else delete wall.photos[active.side];
          if (active.side==='front') delete wall.photo;
          changed({preview:false});
          showView('3d');
        };
        teardownPreview=editRoomPhoto(pane,pending,photo => {
          pending=photo;
          active.photoApply.disabled=false;
          active.photoApply.textContent=photo ? 'Применить фото' : 'Сохранить без фото';
        });
      } else if (active.view==='measure' && wall) {
        teardownPreview=mountSurveyWall(pane,data,wall,active.side,{
          photo:photoFor(wall,active.side),onChange:() => changed({preview:false})
        });
      } else if (active.view==='3d') {
        teardownPreview=mountRoomPreview(pane,data,{
          selectedWallId:active.wallId,selectedSide:active.side,onSelectWall:selectWall,cameraPose:active.cameraPose,
          onCameraChange:pose => {active.cameraPose=pose;}
        });
      } else if (active.placePoint) {
        renderRoomPlan(pane,data,{selectedWallId:active.wallId,onPlacePoint:point => {
          const action=active.placePoint;
          active.placePoint=null;
          action(point);
        }});
      } else {
        teardownPreview=mountSurveyPlan(pane,data,{onChange:() => {
          if (!selectedWall()) active.wallId=data.walls.at(-1)?.id ?? null;
          active.applyButton.disabled=!data.walls.length;
          changed({preview:false});
        }});
      }
    } catch (error) {
      console.error(error);
      pane.append(element('p','survey-empty','Не удалось открыть этот вид замера.'));
    }
  }

  function section(key,title,content,{open=false}={}) {
    const block = element('details','survey-section',element('summary','',title),content);
    block.open = details.has(key) ? details.get(key) : open;
    block.ontoggle = () => { if (block.isConnected) details.set(key,block.open); };
    return block;
  }

  function renderEditor() {
    const active=state, {survey}=active;
    clearPreview();
    active.status=element('span','survey-status');
    active.status.setAttribute('role','status');
    const name=editText('Название замера',survey.name,change('name',survey,{preview:false}),{required:true,placeholder:'Например, кухня'});
    name.classList.add('survey-title-field');
    const title=active.view==='plan'?'План помещения':active.view==='photo'?'Фото стены':active.view==='measure'?'Промеры стены':'Помещение 3D';
    const heading=element('div','survey-editor-heading',link('← Замеры',libraryHash),element('h2','',title),name);
    active.stageControls=element('div','survey-stage-controls');
    active.stageControls.setAttribute('aria-label','Инструменты замера');
    active.pane=element('div','survey-preview');
    active.pane.dataset.view=active.view;
    active.extras=element('div','survey-stage-details');
    active.placement=element('div','survey-placement',
      element('span','','Нажмите на план, чтобы поставить точку.'),
      button('Отмена',() => {active.placePoint=null;renderPreview();}));
    active.photoApply=button('Применить фото',() => {},true);
    const workbench=element('section','survey-preview-card survey-single-stage',active.stageControls,active.placement,active.pane,active.extras);
    active.saveButton=button('Сохранить',save,true);
    active.saveButton.disabled=active.saving || active.conflict;
    active.downloadButton=button('Скачать для БАЗИСа',exportSurvey);
    active.downloadButton.hidden=active.view==='plan' || active.view==='photo';
    updateDownload(active);
    const removeSurvey=button('Удалить замер',() => confirmAction('Удалить замер?','Замер будет удалён из библиотеки.',remove));
    removeSurvey.classList.add('survey-delete-link');
    const footer=element('div','survey-save-bar',active.status,element('div','survey-actions',removeSurvey,active.downloadButton,active.saveButton));
    footer.dataset.view=active.view;
    const conflict=active.conflict
      ? element('div','survey-conflict',element('p','','Откройте актуальную версию, чтобы продолжить редактирование.'),active.remote ? button('Открыть актуальную версию',replaceFromServer) : null)
      : null;
    host.replaceChildren(heading,notice,...(conflict?[conflict]:[]),workbench,footer);
    renderStageControls();
    if (active.view==='plan') renderStageDetails();
    updateStatus();
    renderPreview();
  }

  function wallBuilder(wall) {
    const data=state.survey.data;
    const mode=select([['wall','Стена'],['partition','Перегородка'],['step','Уступ из трёх стен']],'wall');
    const existingNodes=data.nodes.map((node,i) => [node.id,'Угол '+(i+1)]);
    const freeOption=['new','Новая точка'];
    const start=select([...existingNodes,freeOption],wall?.end || 'new');
    const end=select([['new','По длине'],...existingNodes],'new');
    const turn=select([['0','Прямо'],['90','Налево на 90°'],['-90','Направо на 90°'],['custom','Свой угол']],'0');
    let length, depth, thickness, insideAngle=90, originX=0, originY=0, turnEntered=false;
    const xOrigin=editNumber('X начала, мм',0,value => {originX=value;});
    const yOrigin=editNumber('Y начала, мм',0,value => {originY=value;});
    const coordinates=element('div','survey-field-grid',xOrigin,yOrigin);
    const chooseOrigin=button('Начало на плане',() => placePoint(({x,y}) => {
      for (const [field,value] of [[xOrigin,x],[yOrigin,y]]) {
        const input=field.querySelector('input');
        input.value=value;
        input.dispatchEvent(new Event('input'));
      }
      form.scrollIntoView({block:'center'});
    }));
    const finish=field('Куда вести',end);
    const distance=editNumber('Длина стены, мм','',value => {length=value;},{min:1});
    const stepDepth=editNumber('Смещение уступа, мм','',value => {depth=value;});
    const partitionThickness=editNumber('Толщина перегородки, мм','',value => {thickness=value;},{optional:true,min:1});
    const direction=select(turnDirections,'1');
    const partitionSide=field('Сторона толщины',direction);
    const rotation=field('Поворот',turn);
    const turnSide=select(turnDirections,'1');
    const custom=editNumber('Угол между стенами, °',insideAngle,value => {insideAngle=value;},{min:.1,max:180});
    const customDirection=field('Сторона поворота',turnSide);
    const endPoint=(point,heading,size,reference=point) => {
      const exact=offsetNode(point,heading,size);
      const existing=data.nodes.find(node => Math.hypot(node.x-exact.x,node.y-exact.y)<.001);
      if (existing) return existing;
      const node=newNode(exact.x,exact.y,reference);
      data.nodes.push(node);
      return node;
    };
    const form=element('form','survey-form');
    const refresh=() => {
      const step=mode.value==='step', newPoint=start.value==='new';
      finish.hidden=step;
      coordinates.hidden=!newPoint;
      chooseOrigin.hidden=!newPoint || !wall;
      distance.hidden=!step && end.value!=='new';
      stepDepth.hidden=!step;
      partitionThickness.hidden=partitionSide.hidden=mode.value!=='partition';
      rotation.hidden=step || !wall;
      custom.hidden=customDirection.hidden=rotation.hidden || turn.value!=='custom';
    };
    for(const control of [mode,start,end]) control.onchange=refresh;
    turn.onchange=() => {turnEntered=true;refresh();};
    const submit=element('button','button secondary','Добавить стену');
    submit.type='submit';
    form.append(element('div','survey-field-grid',field('Тип участка',mode),field('Начало',start),finish,distance,rotation,custom,customDirection,stepDepth,partitionThickness,partitionSide),
      coordinates,element('div','survey-actions',chooseOrigin),element('p','survey-hint','Чтобы замкнуть контур, выберите существующий угол в поле «Куда вести».'),
      element('div','survey-actions',submit));
    form.onsubmit=event => {
      event.preventDefault();
      const invalid=[...form.querySelectorAll('[aria-invalid="true"]')].find(el => !el.closest('[hidden]'));
      if (invalid) {invalid.focus();return;}
      const step=mode.value==='step', startPoint=getNode(data,start.value);
      const existingEnd=!step && end.value!=='new' ? getNode(data,end.value) : null;
      if (!existingEnd && !(length>0) || step && !depth) {
        say(step?'Укажите длину и смещение уступа.':'Укажите длину стены.');
        return;
      }
      const startNode=startPoint || newNode(originX,originY,{ceiling:data.defaultCeiling ?? 2500});
      if (existingEnd && Math.hypot(startNode.x-existingEnd.x,startNode.y-existingEnd.y)<.001) {
        say('Начало и конец стены должны различаться.');
        return;
      }
      const connected=item => item && (item.start===startNode.id || item.end===startNode.id);
      let previous=connected(wall) ? wall : data.walls.findLast(connected);
      const other=previous ? getNode(data,startNode.id===previous.start?previous.end:previous.start) : null;
      const heading=other ? Math.atan2(startNode.y-other.y,startNode.x-other.x) : 0;
      const turnValue=turn.value==='custom'?(180-insideAngle)*Number(turnSide.value):Number(turn.value);
      const adjusted=heading+turnValue*Math.PI/180;
      const boundary=mode.value!=='partition' && (!startPoint ? !data.walls.length : wall?.boundary!==false);
      if (!startPoint) data.nodes.push(startNode);
      const path = [startNode];
      if (step) {
        const a=endPoint(startNode,heading+Math.PI/2,depth);
        const b=endPoint(a,heading,length);
        path.push(a,b,endPoint(b,heading-Math.PI/2,depth));
      } else {
        const endNode=existingEnd || endPoint(startNode,adjusted,length);
        path.push(endNode);
        if (mode.value==='partition' && thickness>0) {
          const normal=Math.atan2(endNode.y-startNode.y,endNode.x-startNode.x)+Number(direction.value)*Math.PI/2;
          path.push(endPoint(endNode,normal,thickness),endPoint(startNode,normal,thickness));
        }
      }
      const last=path.at(-1);
      if (path.some((point,i) => i && data.walls.some(item =>
        item.start===path[i-1].id&&item.end===point.id || item.end===path[i-1].id&&item.start===point.id))) {
        trimUnusedNodes(data);
        say('Между этими углами уже есть стена.');
        return;
      }
      for (let index=1;index<path.length;index++) {
        const start=path[index-1], end=path[index];
        const next=newWall(data,start,end,boundary);
        if (previous && (step || index>1 || !existingEnd || turnEntered)) {
          next.angleFrom={wallId:previous.id,turn:step || index>1 ? jointTurn(data,previous,start,end) : turnValue};
        }
        previous=next;
      }
      state.wallId=data.walls.findLast(item => item.end===last.id)?.id;
      say();
      changed();
      details.set('builder',false);
      renderEditor();
    };
    refresh();
    return section('builder',wall?'Добавить стену, перегородку или уступ':'Добавить первую стену',form,{open:!wall});
  }

  function trimUnusedNodes(data) {
    const used=new Set(data.walls.flatMap(item => [item.start,item.end]));
    data.nodes=data.nodes.filter(node => used.has(node.id));
  }

  function removeWall(wall) {
    const data=state.survey.data;
    data.walls=data.walls.filter(item => item!==wall);
    for (const item of data.walls) if (item.angleFrom?.wallId===wall.id) delete item.angleFrom;
    trimUnusedNodes(data);
    state.wallId=data.walls[0]?.id || null;
    changed();
    renderEditor();
  }

  function editNode(wall,nodeId,label) {
    const node=getNode(state.survey.data,nodeId);
    if (!node) return null;
    const grid=element('div','survey-field-grid',
      editNumber('X, мм',node.x,change('x',node)),
      editNumber('Y, мм',node.y,change('y',node)),
      editNumber('Пол от нуля, мм',node.floor,change('floor',node)),
      editNumber('Потолок от нуля, мм',node.ceiling,change('ceiling',node)),
      editNumber('Смещение верха по X, мм',node.leanX,change('leanX',node),{optional:true}),
      editNumber('Смещение верха по Y, мм',node.leanY,change('leanY',node),{optional:true}));
    return section(wall.id+'node'+nodeId,label,grid);
  }

  function removeEntry(target,list,item) {
    target[list]=target[list].filter(value => value!==item);
    changed();
    renderEditor();
  }

  function openingsEditor(wall) {
    const group=element('div','survey-group');
    for (const item of wall.openings || []) {
      const controls=element('div','survey-field-grid',
        editText('Название проёма',item.name,change('name',item,{preview:false})),
        editNumber('От начала стены до края, мм',item.offset,change('offset',item),{min:0}),
        editNumber('Ширина, мм',item.width,change('width',item),{min:1}),
        editNumber('Низ от нуля, мм',item.bottom,change('bottom',item)),
        editNumber('Высота, мм',item.height,change('height',item),{min:1}));
      group.append(element('div','survey-record',controls,button('Убрать проём',() => removeEntry(wall,'openings',item))));
    }
    const add=name => {
      (wall.openings ||= []).push({name});
      details.set(wall.id+'openings',true);
      changed();
      renderEditor();
    };
    group.append(element('div','survey-actions',button('Дверь',() => add('Дверь')),button('Окно',() => add('Окно'))));
    return section(wall.id+'openings','Двери и окна',group);
  }

  function featuresEditor(wall) {
    const group=element('div','survey-group');
    const labelOptions=Object.entries(featureNames);
    for (const item of wall.features || []) {
      const kind=select(labelOptions,item.type);
      const direction=select([['horizontal','Горизонтально'],['vertical','Вертикально']],item.direction || 'horizontal');
      kind.onchange=() => {item.type=kind.value;changed();renderEditor();};
      direction.onchange=() => change('direction',item)(direction.value);
      const controls=element('div','survey-field-grid',
        field('Тип',kind),editText('Название',item.name,change('name',item,{preview:false})),
        editNumber('От начала стены до центра, мм',item.offset,change('offset',item),{min:0}),
        editNumber('Центр от нуля, мм',item.height,change('height',item)),
        editNumber('Ширина, мм',item.width,change('width',item),{optional:true,min:1}),
        editNumber('Высота объекта, мм',item.sizeHeight,change('sizeHeight',item),{optional:true,min:1}),
        editNumber('Диаметр, мм',item.diameter,change('diameter',item),{optional:true,min:1}),
        editNumber('Глубина или выступ, мм',item.depth,change('depth',item),{optional:true,min:0}));
      if (item.type==='socket' || item.type==='socket-box') controls.append(
        editNumber('Количество',item.count || 1,change('count',item),{min:1,max:20,integer:true}),
        editNumber('Шаг между центрами, мм',item.spacing,change('spacing',item),{optional:true,min:1}),
        field('Ориентация блока',direction));
      group.append(element('div','survey-record',controls,button('Убрать отметку',() => removeEntry(wall,'features',item))));
    }
    const addKind=select(labelOptions,'socket');
    group.append(element('div','survey-actions survey-add-feature',field('Добавить отметку',addKind),button('Добавить',() => {
      const type=addKind.value;
      (wall.features ||= []).push({type,name:featureNames[type],direction:'horizontal'});
      details.set(wall.id+'features',true);
      changed();
      renderEditor();
    })));
    return section(wall.id+'features','Розетки, трубы и выводы',group);
  }

  function wallAngleEditor(wall) {
    const data=state.survey.data;
    const references=data.walls.filter(item => item!==wall && (item.start===wall.start || item.end===wall.start));
    if (!references.length) return null;
    const prior=select([['','Без заданного угла'],...references.map(item=>[item.id,item.name || 'Стена'])],wall.angleFrom?.wallId || '');
    prior.onchange=() => {
      const previous=references.find(item=>item.id===prior.value);
      if (previous) {
        const start=getNode(data,wall.start), end=getNode(data,wall.end);
        wall.angleFrom={wallId:previous.id,turn:jointTurn(data,previous,start,end)};
      } else delete wall.angleFrom;
      changed();
      renderEditor();
    };
    const grid=element('div','survey-field-grid',field('Предыдущая стена',prior));
    if (wall.angleFrom) {
      let inside=180-Math.abs(wall.angleFrom.turn);
      const turnSide=select(turnDirections,wall.angleFrom.turn<0 ? '-1' : '1');
      const setTurn=() => change('turn',wall.angleFrom)((180-inside)*Number(turnSide.value));
      turnSide.onchange=setTurn;
      grid.append(editNumber('Угол между стенами, °',inside,value => {inside=value;setTurn();},{min:.1,max:180}),
        field('Сторона поворота',turnSide));
    }
    return grid;
  }

  function zonesEditor() {
    const data=state.survey.data;
    const group=element('div','survey-group');
    for (const zone of data.zones) {
      const controls=element('div','survey-field-grid',
        editText('Название зоны',zone.name,change('name',zone,{preview:false})),
        editNumber('X, мм',zone.x,change('x',zone)),
        editNumber('Y, мм',zone.y,change('y',zone)),
        editNumber('Ширина, мм',zone.width,change('width',zone),{min:1}),
        editNumber('Глубина, мм',zone.depth,change('depth',zone),{min:1}),
        editNumber('Низ от нуля, мм',zone.bottom,change('bottom',zone)),
        editNumber('Высота, мм',zone.height,change('height',zone),{min:1}));
      group.append(element('div','survey-record',controls,button('Убрать зону',() => removeEntry(data,'zones',zone))));
    }
    group.append(button('Добавить зону',() => {
      data.zones.push({id:id(),name:'Зона '+(data.zones.length+1),x:0,y:0,width:600,depth:600,bottom:0,height:900});
      details.set('zones',true);
      changed();
      renderEditor();
    }));
    return section('zones','Зоны и препятствия',group);
  }

  function surfaceEditor() {
    const data=state.survey.data;
    const group=element('div','survey-group',element('p','survey-hint','Добавьте контрольные точки внутри контура для пола или потолка.'));
    for (const point of data.surfacePoints || []) {
      const controls=element('div','survey-field-grid',
        editText('Название точки',point.name,change('name',point,{preview:false})),
        editNumber('X, мм',point.x,change('x',point)),
        editNumber('Y, мм',point.y,change('y',point)),
        editNumber('Пол от нуля, мм',point.floor,change('floor',point),{optional:true}),
        editNumber('Потолок от нуля, мм',point.ceiling,change('ceiling',point),{optional:true}));
      group.append(element('div','survey-record',controls,button('Убрать точку',() => removeEntry(data,'surfacePoints',point))));
    }
    const addPoint=({x,y}) => {
      const list=data.surfacePoints ||= [];
      list.push({id:id(),name:'Точка '+(list.length+1),x,y});
      details.set('surface',true);
      changed();
      renderEditor();
      host.querySelector('[data-surface-editor]')?.scrollIntoView({block:'center'});
    };
    group.append(element('div','survey-actions',button('Добавить точку',() => addPoint({x:0,y:0})),
      data.walls.length ? button('Поставить на плане',() => placePoint(addPoint)) : null));
    const editor=section('surface','Точки пола и потолка',group);
    editor.dataset.surfaceEditor='';
    return editor;
  }

  function placePoint(action) {
    state.placePoint=action;
    state.showView('plan');
    state.pane.scrollIntoView({block:'center'});
  }

  return {open,leave};
}
