import { requestJSON, uploadTexture, withDeadline,textureURL } from './texture-io.js';
import { matchTextures } from './texture-match.js';
import { prepareTextureFiles } from './texture-folder.js';
import { canAutoTexture } from './material-defaults.js';
import { applyModelTextures } from './viewer-loader.js';
import { LIMITS } from './limits.js';
import { ImagePreviews } from './image-previews.js';
import { normalizeMaterial } from './texture-match.js';
import { materialNeedsSave, validMaterialColor, textureRotation, initialTextureRotation } from './material-appearance.js';
import { TextureScaleEditor } from './texture-scale-editor.js';
import { textureMapping } from './texture-mapping.js';
const $ = id => document.getElementById(id);
let project = null, materials = [], files = [], matches = [], saving = false, manualSlot = null;
let matching=false,folderIndex=[];
const busy=()=>saving||matching;
const previews = new ImagePreviews();
let textureJobId = 0, completedCount = 0;
let rowPage = 1, pickerPage = 1, pickerMatch = null, loadId = 0;
let pickerTarget = null;
const expandedSlots = new Set(), rowEditors = new Set();
function disposeRowEditors(){ for(const editor of rowEditors)editor.dispose();rowEditors.clear(); }
const invalidSize = match => match.mode==='texture' && (match.selected!==null || match.material.hasTexture) && ![match.material.scaleWidth,match.material.scaleHeight].every(x=>Number.isFinite(x)&&x>=1&&x<=50000);
const sheet = name => /лдсп|дсп|мдф|лмдф|двп|хдф|фанер|мебельный щит|плита|laminate|chipboard|mdf/i.test(name);
const contains = (name, query) => normalizeMaterial(query).split(' ').filter(Boolean).every(word => normalizeMaterial(name).includes(word));
export function imageFiles(input) { return [...input].filter(f => /\.(png|jpe?g|webp|bmp)$/i.test(f.name)).slice(0, 10000); }
const request = requestJSON;
export async function refreshTextures(id, apply = true, resourceBase = `/api/models/${id}`) {
  const result = await request(`${resourceBase}/materials`);
  if (apply) await applyModelTextures(id, result.materials, resourceBase);
  return result.materials;
}
function revokePreviews() { previews.clear(); }
function recalculate(preserve = false) {
  const previous = new Map(matches.map(m => [m.material.slot,m]));
  matches = matchTextures(materials, folderIndex, {fuzzy:$('texture-fuzzy').checked, threshold:Number($('texture-threshold').value)});
  for (const match of matches) {
    match.mode=match.material.mode||'texture';match.color=match.material.color||'#e2dfd7';match.rotation=initialTextureRotation(match.material);
    match.mapping=textureMapping(match.material.mapping);
    match.savedScaleWidth=match.material.scaleWidth;match.savedScaleHeight=match.material.scaleHeight;
    if (!canAutoTexture(match.material)||match.material.colorSource==='name'&&!match.candidates.some(c=>c.index===match.selected&&c.rank>=4)) { match.selected = null; match.status = 'saved'; }
    else if(match.selected!==null)match.mode='texture';
    const old=previous.get(match.material.slot);
    if(old&&(old.manual||old.scaleDirty)){match.mode=old.mode;match.color=old.color;match.colorText=old.colorText;match.invalidColor=old.invalidColor;match.scaleDirty=old.scaleDirty;match.rotation=old.rotation;match.manual=old.manual;
      match.savedScaleWidth=old.savedScaleWidth;match.savedScaleHeight=old.savedScaleHeight;match.mapping=old.mapping;
      if(preserve&&old.manual){match.selected=old.selected;match.manual=true;}
    }
  }
  rowPage=1;
  render();
}
const needsSave=materialNeedsSave;
function updateSaveButton() {
  const count=matches.filter(needsSave).length;
  if(!saving&&count&&$('texture-job').dataset.state==='success')$('texture-job').hidden=true;
  $('texture-save').disabled=busy()||!count||matches.some(m=>m.mode==='color'&&m.invalidColor || invalidSize(m));
  $('texture-save').textContent=matching?'Подбираем…':saving?'Сохраняем…':count?`Сохранить материалы · ${count}`:completedCount?`Сохранено · ${completedCount}`:'Сохранить материалы';
}
function jobStatus(text,value,total,state='loading') {
  $('texture-job').hidden=false;$('texture-job').dataset.state=state;
  $('texture-job-status').textContent=text;
  $('texture-progress').max=Math.max(1,total);$('texture-progress').value=value;
  $('texture-progress').hidden=state!=='loading';
}
function render() {
  disposeRowEditors();
  const fragment = document.createDocumentFragment();
  const filter=$('texture-filter').value, query=$('texture-search').value;
  const filtered=matches.filter(m=>contains(m.material.name,query) && (!$('texture-sheet').checked || sheet(m.material.name)) && (filter==='all' || filter==='missing'&&!m.material.hasTexture&&m.material.mode!=='color' || filter==='saved'&&m.material.hasTexture&&m.material.mode!=='color' || filter==='color'&&m.material.mode==='color' || filter==='review'&&!m.material.hasTexture&&m.material.mode!=='color'&&m.selected===null));
  rowPage=Math.min(rowPage,Math.max(1,Math.ceil(filtered.length/40)));
  for (const match of filtered.slice((rowPage-1)*40,rowPage*40)) {
    const m=match.material, row=document.createElement('details');
    row.className='texture-row texture-card';row.dataset.slot=m.slot;row.open=expandedSlots.has(m.slot);
    const header=document.createElement('summary');header.className='texture-card-header';
    const image=document.createElement('img');image.className='texture-swatch';image.alt='';
    const info=document.createElement('span'),title=document.createElement('span'),status=document.createElement('span'),repeat=document.createElement('span'),toggle=document.createElement('span');
    info.className='texture-card-info';title.className='texture-name';title.textContent=m.name.replace(/[\r\n]+/g,' · ');
    status.className='texture-status';repeat.className='texture-repeat-summary';toggle.className='texture-card-toggle';toggle.textContent='Настроить';
    info.append(title,status,repeat);header.append(image,info,toggle);row.append(header);
    const updateSummary=()=>{
      const pending=needsSave(match),invalid=match.mode==='color'?match.invalidColor:invalidSize(match);
      row.classList.toggle('has-image',!!(m.hasTexture||match.mode==='color'));row.classList.toggle('has-changes',pending);row.classList.toggle('has-error',!!invalid);
      if(match.mode==='color'){image.src=colorSwatch(match.color);image.style.transform='';}
      else{
        if(match.selected!==null)previews.set(image,files[match.selected]);
        else if(m.hasTexture){image.loading='lazy';image.src=textureURL('/api/models/'+project,m,'preview');}
        else image.removeAttribute('src');
        image.style.transform='rotate('+(-textureRotation(match.rotation))+'deg)';
      }
      status.className='texture-status '+(invalid?'invalid':pending?'pending':match.status);
      status.textContent=invalid?'Проверьте настройки — есть ошибка':match.mode==='color'?(pending?'К сохранению: ':'Цвет: ')+match.color.toUpperCase():match.selected!==null?'К сохранению: '+files[match.selected].name:m.hasTexture?(pending?'Изменено: ':'Текстура: ')+(m.filename||'Изображение'):match.status==='ambiguous'?'Нужно выбрать изображение из похожих вариантов':'Изображение пока не выбрано';
      repeat.hidden=match.mode!=='texture'||(!m.hasTexture&&match.selected===null);
      repeat.textContent=invalid?'':(match.mapping==='stretch'?'На всю деталь':'Повтор: '+Number((m.scaleWidth||1000).toFixed(2))+' × '+Number((m.scaleHeight||1000).toFixed(2))+' мм')+' · '+textureRotation(match.rotation)+'°';
    };
    updateSummary();
    if(m.colorSource==='name'&&match.mode==='color'&&!needsSave(match))status.textContent='Цвет определён по названию · '+match.color.toUpperCase();
    const body=document.createElement('fieldset');body.className='texture-card-settings';body.disabled=busy();row.append(body);
    const buildSettings=()=>{
      if(body.childNodes.length)return;
      const modes=document.createElement('div');modes.className='material-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','Вид материала: '+m.name);
      for(const [value,label] of [['texture','Текстура'],['color','Цвет']]){
        const button=document.createElement('button');button.type='button';button.textContent=label;button.id='texture-mode-'+m.slot+'-'+value;button.setAttribute('aria-pressed',String(match.mode===value));
        button.onclick=()=>{match.mode=value;match.manual=true;render();$(button.id)?.focus({preventScroll:true});};modes.append(button);
      }
      body.append(modes);
      if(match.mode==='texture'){
        const actions=document.createElement('div');actions.className='texture-image-actions';
        const choose=document.createElement('button');choose.type='button';choose.className='button secondary';choose.textContent=m.hasTexture||match.selected!==null?'Заменить изображение':'Загрузить изображение';
        choose.onclick=()=>{manualSlot=m.slot;$('texture-image-input').click();};actions.append(choose);
        if(files.length){
          const browse=document.createElement('button');browse.type='button';browse.className='button secondary';browse.textContent='Выбрать из папки';browse.onclick=()=>openPicker(match);actions.append(browse);
        }
        body.append(actions);
        if(match.candidates.length){
          const label=document.createElement('label');label.className='texture-candidate-label';label.textContent='Подходящие изображения';
          const select=document.createElement('select');select.className='texture-select';select.setAttribute('aria-label','Текстура для '+m.name);
          select.append(new Option(m.hasTexture?'Оставить сохранённую':'Не загружать',''));
          for(const c of match.candidates)select.append(new Option((files[c.index].webkitRelativePath||files[c.index].name)+' · '+c.reason,String(c.index)));
          select.value=match.selected===null?'':String(match.selected);
          select.onchange=()=>{match.selected=select.value===''?null:Number(select.value);match.manual=true;render();};label.append(select);body.append(label);
        }
        const editor=new TextureScaleEditor({width:m.scaleWidth,height:m.scaleHeight,rotation:match.rotation,mapping:match.mapping,onChange:({width,height,rotation,mapping})=>{
          match.scaleDirty=!!match.scaleDirty||m.scaleWidth!==width||m.scaleHeight!==height;
          m.scaleWidth=width;m.scaleHeight=height;match.rotation=rotation;match.mapping=mapping;match.manual=true;updateSummary();updateSaveButton();
        }});
        rowEditors.add(editor);body.append(editor.element);
        editor.setImage(match.selected!==null?img=>previews.set(img,files[match.selected]):m.hasTexture?img=>{img.src=textureURL('/api/models/'+project,m);}:null);
        const hint=document.createElement('p');hint.className='texture-direction-hint';hint.textContent='Направление каждой детали из БАЗИС учитывается автоматически. Здесь задаётся дополнительный поворот изображения; для новой текстуры — 0°.';body.append(hint);
      }else{
        const label=document.createElement('span'),editor=document.createElement('div'),color=document.createElement('input'),hex=document.createElement('input'),error=document.createElement('small');
        label.textContent='Цвет материала';label.className='material-color-label';editor.className='material-color-editor';
        color.type='color';color.value=match.color;color.setAttribute('aria-label','Выбрать цвет для '+m.name);
        hex.type='text';hex.value=match.colorText??match.color.toUpperCase();hex.maxLength=7;hex.spellcheck=false;hex.setAttribute('aria-label','HEX цвета для '+m.name);hex.setAttribute('aria-invalid',String(!!match.invalidColor));
        error.textContent='Введите # и 6 знаков: 0–9, A–F';error.className='material-color-error';error.hidden=!match.invalidColor;
        const update=()=>{match.manual=true;updateSummary();updateSaveButton();};
        color.oninput=()=>{match.color=color.value;match.colorText=hex.value=color.value.toUpperCase();match.invalidColor=false;hex.setAttribute('aria-invalid','false');error.hidden=true;update();};
        hex.oninput=()=>{match.colorText=hex.value;const value=hex.value.startsWith('#')?hex.value:'#'+hex.value;match.invalidColor=!validMaterialColor(value);hex.setAttribute('aria-invalid',String(match.invalidColor));error.hidden=!match.invalidColor;if(!match.invalidColor){match.color=value.toLowerCase();color.value=match.color;}update();};
        editor.append(color,hex);body.append(label,editor,error);
        const hint=document.createElement('p');hint.className='texture-direction-hint';hint.textContent=m.colorSource==='name'?'Базовый цвет подобран по названию материала. При необходимости уточните оттенок вручную.':'Цвет заменяет текстуру. Сохранённое изображение останется — его можно включить снова.';body.append(hint);
      }
    };
    row.addEventListener('toggle',()=>{if(!row.isConnected)return;if(row.open){expandedSlots.add(m.slot);buildSettings();}else expandedSlots.delete(m.slot);});
    if(row.open)buildSettings();fragment.append(row);
  }
  if(!filtered.length){const empty=document.createElement('p');empty.textContent='Материалов по этому фильтру нет. Попробуйте «Все материалы» или измените поиск.';empty.className='control-hint';fragment.append(empty);}
  $('texture-rows').replaceChildren(fragment);updateSaveButton();
  const rowPages=Math.max(1,Math.ceil(filtered.length/40));
  $('texture-count').textContent='Материалов: '+filtered.length+' из '+matches.length+' · Без оформления: '+matches.filter(m=>!m.material.hasTexture&&m.material.mode!=='color').length+(rowPages>1?' · Страница '+rowPage+' из '+rowPages:'');
  $('texture-prev').hidden=$('texture-next').hidden=rowPages<=1;
  $('texture-prev').disabled=rowPage<=1||busy();$('texture-next').disabled=rowPage*40>=filtered.length||busy();
  for(const id of ['texture-search','texture-filter','texture-sheet','texture-fuzzy','texture-threshold','texture-close','texture-folder','texture-server-library'])$(id).disabled=busy();
}
function colorSwatch(color){return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><path fill="${validMaterialColor(color)?color:'#e2dfd7'}" d="M0 0h64v64H0z"/></svg>`);}
function openPicker(match){
  pickerTarget=match;
  // Image selection stays local until Apply; scale and rotation live in the material card.
  pickerMatch={...match,material:{...match.material},candidates:[...match.candidates]};pickerPage=1;
  $('texture-picker-title').textContent=match.material.name.replace(/[\r\n]+/g,' · ');
  $('texture-picker-search').value='';$('texture-picker-suggested').checked=true;$('texture-picker-error').hidden=true;
  renderPicker();$('texture-picker').showModal();
}
function updatePickerApply(){ $('texture-picker-apply').disabled=pickerMatch.selected===null; }
function applyPicker(){
  if(!pickerMatch||$('texture-picker-apply').disabled)return;
  const slot=pickerTarget.material.slot;
  for(const key of ['selected','manual','candidates'])pickerTarget[key]=pickerMatch[key];
  $('texture-picker').close();render();
  document.querySelector('.texture-card[data-slot="'+slot+'"] > summary')?.focus({preventScroll:true});
}
function renderPicker(){
  const query=$('texture-picker-search').value, suggested=$('texture-picker-suggested').checked;
  const candidates=new Map(pickerMatch.candidates.map(c=>[c.index,c]));
  const items=files.map((f,index)=>({f,index})).filter(({f,index})=>(!suggested||candidates.has(index))&&contains(f.webkitRelativePath||f.name,query));
  pickerPage=Math.min(pickerPage,Math.max(1,Math.ceil(items.length/24)));
  $('texture-picker-grid').replaceChildren(...items.slice((pickerPage-1)*24,pickerPage*24).map(({f,index})=>{
    const button=document.createElement('button');button.className='texture-choice';button.type='button';button.setAttribute('aria-label',`Назначить ${f.webkitRelativePath||f.name}`);button.setAttribute('aria-pressed',String(pickerMatch.selected===index));
    const image=document.createElement('img');image.alt='';previews.set(image,f);
    const name=document.createElement('strong');name.textContent=f.webkitRelativePath||f.name;
    const reason=document.createElement('small');reason.textContent=candidates.get(index)?.reason||'Выбор вручную';
    button.append(image,name,reason);button.onclick=()=>{pickerMatch.selected=index;pickerMatch.manual=true;if(!candidates.has(index))pickerMatch.candidates.push({index,reason:'Выбрано вручную'});updatePickerApply();for(const choice of $('texture-picker-grid').children)choice.setAttribute('aria-pressed',String(choice===button));};return button;
  }));
  const pages=Math.max(1,Math.ceil(items.length/24));
  $('texture-picker-count').textContent=items.length?`Изображений: ${items.length}${pages>1?` · Страница ${pickerPage} из ${pages}`:' · Все на одной странице'}`:files.length?'Подходящих изображений нет. Отключите «Предложенные» или измените поиск.':'Выберите изображение с компьютера или добавьте папку в окне материалов.';
  $('texture-picker-pagination').hidden=pages<=1;
  $('texture-picker-search').parentElement.hidden=$('texture-picker-suggested').parentElement.hidden=!files.length;
  updatePickerApply();
  $('texture-picker-prev').disabled=pickerPage<=1;$('texture-picker-next').disabled=pickerPage*24>=items.length;
}
async function normalizedImage(file) {
  if (file.size > LIMITS.textureBytes) throw new Error(`${file.name}: изображение больше 12 МБ.`);
  // The browser handles BMP and downscales large photos before upload. No other folder files are read.
  const bitmap = await createImageBitmap(file);
  try {
    if(bitmap.width*bitmap.height>LIMITS.texturePixels) throw Error(`${file.name}: изображение больше 16 мегапикселей. Уменьшите его перед загрузкой.`);
    const ratio = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * ratio)); canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Не удалось подготовить изображение.')), 'image/png'));
  } finally { bitmap.close(); }
}
async function saveSelected(only=null) {
  if(busy()||!project)return;
  const selected=(only||matches).filter(needsSave);if(!selected.length||selected.some(invalidSize))return;
  const job=++textureJobId,id=project,total=selected.length,changed=new Set();let done=0,error=null;
  saving=true;completedCount=0;$('texture-error').hidden=true;$('texture-done').hidden=true;
  $('texture-close').disabled=true;$('texture-folder').disabled=true;if($('texture-server-library'))$('texture-server-library').disabled=true;$('texture-dialog').setAttribute('aria-busy','true');
  $('texture-message').textContent='Сохраняем материалы на сервер.';render();
  try {
    for(const match of selected){
      const m=match.material;
      if(match.mode==='color'){
        if(match.invalidColor||!validMaterialColor(match.color))throw Error('Укажите цвет в формате #RRGGBB.');
        jobStatus(`Сохраняем цвет · ${done+1} из ${total}`,done,total);
        await request(`/api/models/${id}/materials/${m.slot}/appearance`,{method:'PATCH',headers:{'X-Requested-With':'BazisView','Content-Type':'application/json'},body:JSON.stringify({mode:'color',color:match.color})});
        m.mode='color';m.color=match.color;delete m.colorSource;
        // Color saving ignores texture drafts; the card must show the stored
        // repeat size when the saved image is enabled again.
        m.scaleWidth=match.savedScaleWidth;m.scaleHeight=match.savedScaleHeight;
      }else{
        if((match.selected!==null||match.scaleDirty)&&![m.scaleWidth,m.scaleHeight].every(x=>Number.isFinite(x)&&x>=1&&x<=50000))throw Error('Размер рисунка должен быть от 1 до 50000 мм.');
        if(match.selected===null&&m.hasTexture&&(match.scaleDirty||match.rotation!==textureRotation(m.rotation)||match.mapping!==textureMapping(m.mapping))){
          jobStatus(`Сохраняем размер и поворот текстуры · ${done+1} из ${total}`,done,total);
          await request(`/api/models/${id}/materials/${m.slot}/texture`,{method:'PATCH',headers:{'X-Requested-With':'BazisView','Content-Type':'application/json'},body:JSON.stringify({scaleWidth:m.scaleWidth,scaleHeight:m.scaleHeight,rotation:match.rotation,mapping:match.mapping})});
          m.rotation=match.rotation;m.mapping=match.mapping;
        } else if(match.selected!==null){
          const file=files[match.selected];
          jobStatus(`Подготавливаем ${done+1} из ${total}: ${file.name}`,done,total);
          const image=await withDeadline(normalizedImage(file),30000,'Не удалось подготовить изображение за 30 секунд. Уменьшите его и повторите.');
          jobStatus(`Загружаем ${done+1} из ${total}: ${file.name} · 0%`,done,total);
          const saved=await uploadTexture(`/api/models/${id}/materials/${m.slot}/texture`,image,{
            headers:{'X-Requested-With':'BazisView','Content-Type':'image/png','X-Filename':encodeURIComponent(file.name),'X-Texture-Width':String(m.scaleWidth),'X-Texture-Height':String(m.scaleHeight),'X-Texture-Rotation':String(match.rotation),'X-Texture-Mapping':match.mapping},
            onProgress:({loaded,total:bytes})=>{
              const ratio=bytes?Math.min(1,loaded/bytes):0;
              jobStatus(ratio>=1?`Файл ${done+1} из ${total} передан. Ожидаем подтверждение сервера…`:`Загружаем ${done+1} из ${total}: ${file.name} · ${Math.round(ratio*100)}%`,done+ratio*.9,total);
            }
          });
          if(!file._fromServerLibrary && $('texture-save-to-library')?.checked){fetch('/api/texture-library',{method:'POST',headers:{'X-Requested-With':'BazisView','Content-Type':'image/png','X-Filename':encodeURIComponent(file.name)},body:image}).catch(()=>{});}
          match.selected=null;m.hasTexture=true;m.filename=file.name;m.mode='texture';m.rotation=match.rotation;m.mapping=match.mapping;m.textureVersion=saved.textureVersion;delete m.colorSource;
        }
        if(m.mode!=='texture'){
          await request(`/api/models/${id}/materials/${m.slot}/appearance`,{method:'PATCH',headers:{'X-Requested-With':'BazisView','Content-Type':'application/json'},body:JSON.stringify({mode:'texture'})});m.mode='texture';
        }
      }
      match.selected=null;
      match.rotation=initialTextureRotation(m);
      match.savedScaleWidth=m.scaleWidth;match.savedScaleHeight=m.scaleHeight;
      match.scaleDirty=false;match.manual=false;match.status='saved';changed.add(m.slot);done++;completedCount=done;
      jobStatus(`Сохранено на сервере: ${done} из ${total}`,done,total);render();
    }
  }catch(e){error=e;$('texture-error').textContent=e.message;$('texture-error').hidden=false;}
  finally {
    saving=false;$('texture-dialog').setAttribute('aria-busy','false');$('texture-close').disabled=false;$('texture-folder').disabled=false;if($('texture-server-library'))$('texture-server-library').disabled=false;$('texture-done').hidden=false;render();
  }
  const summary=error?`Сохранено ${done} из ${total}. Остальные изменения можно сохранить повторно.`:`Сохранено ${done} из ${total}. Материалы доступны на других устройствах.`;
  $('texture-message').textContent=summary;jobStatus(summary,done,total,error?'error':'success');
  // Saving has finished. Refresh only changed images without locking this dialog.
  if(changed.size){
    const base=`/api/models/${id}`;
    const progress=({done:loaded,total:count})=>{if(job===textureJobId && $('texture-dialog').open)jobStatus(`${summary} Обновляем вид модели: ${loaded} из ${count}.`,loaded,count);};
    try {
      const result=await applyModelTextures(id,materials,base,{slots:changed,onProgress:progress});
      if(job===textureJobId && $('texture-dialog').open){
        const warning=result?.failed||result?.cancelled;
        jobStatus(warning?`${summary} Для обновления вида переоткройте модель.`:summary,done,total,error?'error':'success');
      }
    }catch{
      if(job===textureJobId && $('texture-dialog').open)jobStatus(`${summary} Не удалось обновить вид. Переоткройте модель.`,done,total,error?'error':'success');
    }
  }
}
async function matchFolder(automatic){
  matching=true;$('texture-dialog').setAttribute('aria-busy','true');render();
  try{
    folderIndex=await prepareTextureFiles(materials,files,{onProgress:(done,total)=>jobStatus(total?`Проверяем одинаковые изображения: ${done} из ${total}`:'Сопоставляем названия материалов…',done,total)});
    recalculate(true);
  }finally{matching=false;$('texture-dialog').setAttribute('aria-busy','false');render();}
  // A weak fuzzy match remains a draft for review. Auto-apply only exact
  // identity/decor matches or a very close, unambiguous name.
  const selected=matches.filter(m=>!m.manual&&!m.scaleDirty&&canAutoTexture(m.material)&&m.mode==='texture'&&m.selected!==null&&m.candidates.some(c=>c.index===m.selected&&(c.rank>=2||c.score>=.9)));
  const unresolved=matches.filter(m=>canAutoTexture(m.material)&&m.material.colorSource!=='name'&&!selected.includes(m)).length;
  const summary=`Найдено текстур: ${selected.length}. Цветов по названию: ${materials.filter(m=>m.colorSource==='name').length}. Требуют выбора: ${unresolved}.`;
  $('texture-message').textContent=summary;jobStatus(summary,selected.length,selected.length,'success');
  if(automatic&&selected.length){await saveSelected(selected);$('texture-message').textContent+=' '+`Требуют выбора: ${unresolved}.`;}
}
export async function matchServerLibrary(automatic = false) {
  if (busy() || !materials.length) return 0;
  matching = true; $('texture-dialog').setAttribute('aria-busy', 'true'); render();
  try {
    jobStatus('Читаем общую базу текстур сервера…', 0, 1);
    const { items = [] } = await request('/api/texture-library');
    if (!items.length) {
      $('texture-message').textContent = 'База текстур сервера (storage/textures) пока пуста. Выберите папку или загрузите текстуру вручную — она сохранится в общую базу.';
      $('texture-job').hidden = true;
      return 0;
    }
    const descriptors = items.map(item => ({ name: item.name, path: item.path, size: item.size }));
    const preliminary = matchTextures(materials, descriptors, { fuzzy: $('texture-fuzzy').checked, threshold: Number($('texture-threshold').value) });
    const needed = new Set();
    for (const m of preliminary) {
      if (m.selected !== null) needed.add(m.selected);
      for (const c of m.candidates.slice(0, 6)) needed.add(c.index);
    }
    const neededList = [...needed];
    if (!neededList.length) {
      $('texture-message').textContent = `В базе сервера ${items.length} текстур, но совпадений для оставшихся материалов не найдено.`;
      $('texture-job').hidden = true;
      return 0;
    }
    const loadedFiles = [];
    let done = 0;
    for (const idx of neededList) {
      const item = items[idx];
      jobStatus(`Загружаем из базы сервера: ${done + 1} из ${neededList.length}`, done, neededList.length);
      const resp = await fetch('/api/texture-library/file?path=' + encodeURIComponent(item.path), { cache: 'no-store' });
      if (!resp.ok) continue;
      const blob = await resp.blob();
      const file = new File([blob], item.name, { type: blob.type || 'image/png' });
      Object.defineProperty(file, 'webkitRelativePath', { value: item.path });
      file._fromServerLibrary = true;
      loadedFiles.push(file);
      done++;
    }
    files = loadedFiles; folderIndex = []; revokePreviews();
    $('texture-folder-label').textContent = `База сервера: ${items.length} файлов`;
    matching = false;
    await matchFolder(automatic);
    return loadedFiles.length;
  } finally {
    matching = false; $('texture-dialog').setAttribute('aria-busy', 'false'); render();
  }
}
export async function openTextureManager(id, folderFiles = [], automatic = false) {
  if (busy()) return;
  const call=++loadId;textureJobId++;completedCount=0;$('texture-job').hidden=true;$('texture-done').hidden=true;
  if(project!==id||folderFiles.length){files=imageFiles(folderFiles);folderIndex=[];revokePreviews();}
  project = id; materials=[];matches=[];expandedSlots.clear();rowPage=1;$('texture-search').value='';$('texture-filter').value='all';$('texture-sheet').checked=false;
  $('texture-message').textContent = 'Читаем материалы проекта…'; $('texture-error').hidden = true; render();
  $('texture-folder-label').textContent = files.length ? `Изображений в папке: ${files.length}` : 'JPG, PNG, WEBP, BMP';
  if (!$('texture-dialog').open) $('texture-dialog').showModal();
  try {
    const loaded = await refreshTextures(id, false); if(call!==loadId)return; materials=loaded;
    if(files.length)await matchFolder(automatic);else{recalculate();if(materials.some(canAutoTexture)){await matchServerLibrary(false);if(!files.length)$('texture-message').textContent='Выберите папку или нажмите «Из базы сервера» — найденные текстуры применятся автоматически.';}else $('texture-message').textContent='Все материалы уже оформлены.';}
  } catch (error) { $('texture-error').textContent = error.message; $('texture-error').hidden = false; }
}
$('texture-folder').onclick = () => $('texture-folder-input').click();
if ($('texture-server-library')) $('texture-server-library').onclick = () => matchServerLibrary(true).catch(error => { $('texture-error').textContent = error.message; $('texture-error').hidden = false; });
$('texture-folder-input').onchange = async e => {
  const incoming=imageFiles(e.target.files);e.target.value='';if(busy()||!incoming.length)return;
  // Keep unsaved manual image choices when another folder is selected.
  const drafts=matches.filter(m=>m.manual&&m.selected!==null).map(m=>({match:m,file:files[m.selected]}));
  files=incoming;for(const {match,file} of drafts){let i=files.indexOf(file);if(i<0)i=files.push(file)-1;match.selected=i;}
  revokePreviews();$('texture-folder-label').textContent=`Изображений в папке: ${incoming.length}`;
  try{await matchFolder(true);}catch(error){$('texture-error').textContent=error.message;$('texture-error').hidden=false;}
};
$('texture-image-input').onchange = e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  const inPicker=$('texture-picker').open,match=inPicker?pickerMatch:matches.find(m => m.material.slot === manualSlot); if (!match) return;
  const error=$(inPicker?'texture-picker-error':'texture-error');error.hidden=true;
  if(file.size>LIMITS.textureBytes){error.textContent='Изображение больше 12 МБ.';error.hidden=false;return;}
  match.selected = files.push(file) - 1; match.manual=true; match.candidates.push({ index: match.selected, reason: 'Выбрано вручную', score: 1 });
  if(inPicker){renderPicker();}else render();
};
$('texture-save').onclick = ()=>saveSelected();
$('texture-done').onclick=()=>{if(!busy())$('texture-dialog').close();};
$('texture-close').onclick = () => { if (!busy()) $('texture-dialog').close(); };
$('texture-dialog').addEventListener('cancel', e => { if (busy()) e.preventDefault(); });
$('texture-dialog').addEventListener('close',()=>{loadId++;disposeRowEditors();revokePreviews();$('texture-picker').close();});
for(const id of ['texture-search','texture-filter','texture-sheet'])$(id).addEventListener(id==='texture-search'?'input':'change',()=>{rowPage=1;render();});
for(const id of ['texture-fuzzy','texture-threshold'])$(id).onchange=()=>recalculate(true);
$('texture-prev').onclick=()=>{rowPage--;render();};$('texture-next').onclick=()=>{rowPage++;render();};
$('texture-picker-close').onclick=()=>$('texture-picker').close();
$('texture-picker-cancel').onclick=()=>$('texture-picker').close();
$('texture-picker-apply').onclick=applyPicker;
$('texture-picker').addEventListener('close',()=>{pickerTarget=null;pickerMatch=null;});
$('texture-picker-file').onclick=()=>$('texture-image-input').click();
$('texture-picker-search').oninput=()=>{pickerPage=1;renderPicker();};$('texture-picker-suggested').onchange=()=>{pickerPage=1;renderPicker();};
$('texture-picker-prev').onclick=()=>{pickerPage--;renderPicker();};$('texture-picker-next').onclick=()=>{pickerPage++;renderPicker();};
