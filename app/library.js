import './presence.js';
import {withRequestTimeout} from './request-abort.js';
import {uploadModel,newUploadId} from './model-upload.js';
import {startLocalModelScene,firstUploadScene} from './local-model-scene.js';
import {viewerLoadTiming} from './viewer-load-timing.js';
import {downloadModelFile,modelFileFormat,modelSourceFormat,modelFormatLabel} from './model-download.js';
import { loadViewer, clearModel } from './viewer-loader.js';
import {getLabelScanner} from './label-scanner.js';
import {loadPreparedScene,sceneWaitProgress} from './prepared-scene.js';
import {fetchOriginalModel} from './download-progress.js';
import {modelLoadingProgress} from './loading-progress.js';
import { openTextureManager, imageFiles } from './texture-ui.js';
import {prefetchTextures} from './texture-prefetch.js';
import { openGroup, openSharing, roleNames } from './access-ui.js';
import { openAdmin, closeAdmin } from './admin-ui.js';
import {openServerHealth} from './admin-server-health.js';
import { openPublicShare } from './public-share-ui.js';
import { openEmbed } from './embed-ui.js';
import { AuthCaptcha } from './auth-captcha.js';
import { RegistrationLegal } from './registration-legal.js';
import { installAccountOptions } from './account-options.js';
import { formatPrice } from './model-price.js';
import { installAccountMenu } from './account-menu.js';
import {setLanguage} from './site-locale.js';
import { EmailVerification } from './email-verification.js';
import { PasswordReset } from './password-reset.js';
import {installConverterUsage} from './converter-usage-ui.js';
import {installServiceAccess} from './service-access-ui.js';
import {createAuthReturn,authReturnTarget} from './auth-return.js';
import { installProduction } from './production-ui.js';
import { installLibraryFolderDialog } from './library-folders.js';
import {installSketchLibrary} from './library-sketches.js';
import {clearSketchArchives} from './sketch-archive-cache.js';

function canReadModelLocally(model){
  return model.canDownload===true&&model.canCreateDrawings!==false&&
    Number.isFinite(model.stats?.objects)&&model.stats.objects<=5000&&canBuildOnDesktop(model.bytes);
}
function canBuildOnDesktop(bytes){
  return bytes<=32*1024**2&&typeof Worker==='function'&&matchMedia('(pointer: fine)').matches&&
    navigator.hardwareConcurrency>=4&&(navigator.deviceMemory??8)>=4;
}
function matchesUpload(upload,model){
  return upload && upload.id===model.id && upload.revision===model.revision && upload.file.size===model.bytes &&
    model.canManage===true && model.canDownload===true && model.canCreateDrawings===true;
}

async function modelDetails(base,signal){
  try{return await withRequestTimeout(signal,30000,requestSignal=>api(base,{signal:requestSignal}));}
  catch(error){
    if(!signal.aborted&&error?.name==='TimeoutError')throw Error('Сервер не ответил. Проверьте соединение и откройте модель ещё раз.');
    throw error;
  }
}
const $ = id => document.getElementById(id);
installAccountMenu();
const publicTitle='Вход — МЕБЕЛЬ VIEW';
const authCaptcha = new AuthCaptcha($('auth-form'));
const registrationLegal = new RegistrationLegal($('auth-form'),()=>syncAuthCaptcha());
let sessionChecked=false;
const pageLanguage=document.documentElement.lang;
let constructorApprovalRequired=true;
function syncRegistrationApprovalHint(){
  $('auth-approval-hint').hidden=mode!=='register'||!constructorApprovalRequired;
}
let user = null, mode = 'login', models = [], pendingDelete = null, uploading = false, routeId = 0, routeAbort = null;
const sceneNoteNotifications=installSceneNoteNotifications();
const converterUsage=installConverterUsage({api,visible:()=>!!user?.isAdmin&&!$('admin-page').hidden});
const authReturn=createAuthReturn();
let libraryLoadId=0;
let libraryHasSnapshot=false, foregroundLibraryRoute=null, restoringLibraryRoute=null;
let libraryFolders = [], libraryFolderFilter = 'all';
const libraryTabs=['b3d','pro100','sketch'];
let libraryFormat='b3d';
try{const saved=localStorage.getItem('mebelview.libraryFormat');if(libraryTabs.includes(saved))libraryFormat=saved;}catch{}
const modelDownloads=new Map();
const emailVerification=new EmailVerification({api,complete:async next=>{account(next);await finishAuthentication();},back:()=>{history.replaceState(null,'','#register');authMode('register');$('auth-email').focus();}});
const passwordReset=new PasswordReset({api,changed:()=>syncAuthCaptcha(),back:()=>{history.replaceState(null,'','#login');document.title=publicTitle;authMode('login');$('auth-email').focus();},complete:email=>{
  history.replaceState(null,'','#login');document.title=publicTitle;authMode('login');if(email)$('auth-email').value=email;
  toast('Пароль изменён. Войдите с новым паролем.');$('auth-password').focus();
}});
let pendingFile = null, pendingFolder = [], mismatchToken = null, createToken = null;
let activeResourceBase = null, activePublicToken = null, pendingShare = null;
try { pendingShare = sessionStorage.getItem('bazis.pendingShare'); } catch {}
function shareIntent(value) { pendingShare = value; try { if(value) sessionStorage.setItem('bazis.pendingShare',value); else sessionStorage.removeItem('bazis.pendingShare'); } catch {} }
const notesShareToken = () => /^notes:([a-f0-9]{64})$/.exec(pendingShare)?.[1];
let activeModel = null, pendingUpdate = null, replacementFile = null, loadingRoute = false, updateDialogId = 0;
let pendingLabel=null,orderModel=null;
const modelSelectionTimes=new WeakMap();
const isPending = () => user?.approvalStatus === 'pending';
const isConstructor = () => user?.role === 'constructor' && !isPending();
const uploadIds = new Map();
const serviceAccess = installServiceAccess({element:$,getAccount:()=>user,canUpload:isConstructor,hasFile:()=>!!pendingFile,
  onRefund:()=>toast('Бесплатная загрузка возвращена. При подготовке одной из моделей произошла ошибка.'),
  updateExisting:()=>{
    const selector = $('quota-existing');
    const own = models.filter(m=>m.canManage);
    selector.replaceChildren(...own.map(model=>new Option(model.title,model.id)));
    if (!own.length) { $('new-model-error').textContent='В библиотеке пока нет своих моделей для обновления.'; $('new-model-error').hidden=false; return; }
    $('quota-existing-wrap').hidden=false; selector.focus();
  }
});
$('quota-edit-existing').onclick=()=>{
  const model=models.find(m=>m.canManage && m.id===$('quota-existing').value);
  if(model){$('new-model-dialog').close();updateDialog(model);}
};
const production=installProduction({api,changed:(id,status)=>{
  models=models.map(model=>model.id===id?{...model,production:status}:model);renderLibrary();
  if(activeModel?.id===id){activeModel={...activeModel,production:status};production.show(activeModel,activeResourceBase);}
  toast(status.visible?'Этап производства сохранён. Получатели увидят обновление.':'Этап скрыт у получателей.');
  if(!$('library-page').hidden)loadLibrary(routeId,true);
}});
const formatSize = n => n >= 1024 ** 3 ? `${(n / 1024 ** 3).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} ГБ` : n < 1024 * 1024 ? `${Math.round(n / 1024)} КБ` : `${(n / 1024 / 1024).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} МБ`;
const toast = text => { $('toast-text').textContent = text; $('toast').hidden = false; };
const sketchLibrary=installSketchLibrary({
  element:$,request:timedLibraryRequest,api,icon,account:()=>user,
  active:()=>!!user&&currentLibraryFormat()==='sketch',toast
});
async function uploadSketchFromLibrary(){
  try{
    const {openSketchUpload}=await import('./library-sketch-upload.js');
    if(user&&!$('library-page').hidden&&currentLibraryFormat()==='sketch'){
      await openSketchUpload({userId:user.id,models:libraryHasSnapshot?models:undefined});
    }
  }catch(e){toast(e.message);}
}
const folderDialog = installLibraryFolderDialog({element:$, api, folders:() => libraryFolders, saved:change => {
  if (change.folder) setLibraryFolders([...libraryFolders.filter(f => f.id !== change.folder.id), change.folder]);
  if (change.select) libraryFolderFilter = change.select;
  if (change.removed) {
    setLibraryFolders(libraryFolders.filter(f => f.id !== change.removed));
    models = models.map(m => m.folderId === change.removed ? {...m, folderId:null} : m);
  }
  if (change.modelId) models = models.map(m => m.id === change.modelId ? {...m, folderId:change.folderId} : m);
  renderLibrary();
  loadLibrary(routeId, foregroundLibraryRoute !== routeId);
}});
$('library-folder-create').onclick = folderDialog.create;
$('library-folder-edit').onclick = () => {
  const folder = libraryFolders.find(f => f.id === libraryFolderFilter);
  if (folder) folderDialog.edit(folder);
};
$('library-folder-filter').onchange = event => { libraryFolderFilter = event.target.value; renderLibrary(); };
$('folder-show-all').onclick = () => {
  libraryFolderFilter = 'all';
  $('model-search').value = '';
  renderLibrary();
  $('library-folder-filter').focus();
};
$('toast-close').onclick = () => { $('toast').hidden = true; };
const accountOptions=installAccountOptions({api,getModel:()=>activeModel,busy:()=>uploading,
  priceChanged:model=>{if(activeModel?.id===model.id){activeModel=model;accountOptions.showPrice(model);}models=models.map(m=>m.id===model.id?{...m,...model}:m);toast(model.priceKopecks==null?'Стоимость скрыта.':'Стоимость сохранена.');}
});
function syncAuthCaptcha() { authCaptcha.setActive(sessionChecked&&!user&&!emailVerification.active&&!passwordReset.active&&!$('auth-page').hidden&&(mode==='login'||registrationLegal.consent.checked)); }
function page(id) {
  for(const name of ['auth-page','approval-page','library-page','admin-page','workspace','boot-state'])$(name).hidden=name!==id;
  if(id!=='library-page')sketchLibrary.cancel();
  syncUploadButton(id==='library-page'&&currentLibraryFormat()==='sketch');
  syncAuthCaptcha();
  delete document.documentElement.dataset.startingShare;
  delete document.documentElement.dataset.startingLibrary;
  $('page-robots').content='noindex,nofollow';
  window.dispatchEvent(new Event('mebelview:page'));
  if(id==='admin-page')void converterUsage.open();else converterUsage.close();
}
function sharedError(message) {
  page('boot-state'); document.title = 'Модель недоступна — МЕБЕЛЬ VIEW';
  $('boot-spinner').hidden = true; $('boot-message').textContent = message; $('boot-actions').hidden = false;
}
function loggedOut(preserveAuth = false) {
  if(user)void clearSketchArchives(user.id);
  sceneNoteNotifications.setAccount(null);
  cancelModelDownloads();
  production.clear();
  if(!preserveAuth)emailVerification.hide();
  if(!preserveAuth)passwordReset.hide();
  accountOptions.clear();
  closeAdmin();converterUsage.close(); for(const id of ['admin-users','admin-metrics','admin-connections','admin-projects','admin-person-title','admin-person-info'])$(id).replaceChildren(); $('admin-detail').hidden = true; $('public-actions').hidden = true;
  user = null; uploadIds.clear(); serviceAccess.changed(); models = []; activeModel = null; routeId++; routeAbort?.abort(); clearModel(); if (!preserveAuth) authMode('login'); $('toast').hidden = true;
  $('model-grid').replaceChildren(); $('account-nav').hidden = true;
  resetLibrarySummary();
  for (const id of ['upload-dialog', 'delete-dialog', 'phone-dialog', 'texture-dialog', 'new-model-dialog', 'update-model-dialog', 'group-dialog', 'share-dialog', 'public-share-dialog']) if ($(id).open) $(id).close();
  page('auth-page'); document.title = publicTitle;
}
async function api(path, { method = 'GET', data, signal, headers } = {}) {
  const response = await fetch(path, { method, credentials: 'same-origin', cache: 'no-store', signal, headers: { 'X-Requested-With': 'BazisView', ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}),...headers }, body: data !== undefined ? JSON.stringify(data) : undefined });
  const result = await response.json();
  if (!response.ok) { if (response.status === 401 && !['/api/login', '/api/register'].includes(path)) loggedOut(); throw Object.assign(new Error(result.error || 'Не удалось выполнить запрос.'),{status:response.status}); }
  return result;
}
function authMode(next, resetPassword = true) {
  passwordReset.hide();
  if(next==='register')refreshRegistrationPolicy();
  mode = next; const register = mode === 'register';
  const destination = !pendingShare && authReturnTarget(location);
  const forConverter = destination === '/converter/';
  const paymentLabel = destination === '/subscription.html' ? 'к тарифам и оплате' : destination === '/script-shop.html' ? 'к скриптам для БАЗИС' : '';
  const forNotes = Boolean(notesShareToken());
  registrationLegal.setActive(register);
  authCaptcha.setActive(false);
  document.querySelectorAll('[data-auth]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.auth === mode)));
  $('name-field').hidden = !register; $('confirm-field').hidden = !register;
  syncRegistrationApprovalHint();
  $('auth-name').disabled = !register; $('auth-name').required = register;
  $('auth-confirm').disabled = !register; $('auth-confirm').required = register;
  $('password-hint').hidden = !register;
  $('auth-password').autocomplete = register ? 'new-password' : 'current-password';
  $('auth-title').textContent = register ? 'Создайте аккаунт' : 'Рады видеть вас';
  $('auth-description').textContent = forNotes ? 'После входа вы вернётесь к модели и сможете открыть свои заметки.' : pendingShare ? 'После входа проект по ссылке добавится в вашу библиотеку.' : forConverter ? 'После входа вы вернётесь к конвертеру PRO100 → БАЗИС.' : paymentLabel ? 'После входа вы вернётесь '+paymentLabel+'.' : register ? 'Ваша библиотека начнётся здесь.' : 'Войдите, чтобы открыть свои модели.';
  $('auth-submit').textContent = register ? forConverter ? 'Зарегистрироваться' : 'Создать аккаунт' : forNotes ? 'Войти' : forConverter ? 'Войти в конвертер' : paymentLabel ? 'Войти' : 'Войти в библиотеку';
  $('auth-switch-text').textContent = register ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?';
  $('auth-switch').textContent = register ? 'Войти' : 'Зарегистрироваться';
  $('auth-forgot-wrap').hidden=register;
  $('auth-error').hidden = true;
  if (resetPassword) { $('auth-password').value = ''; $('auth-confirm').value = ''; }
  syncAuthCaptcha();
}
function account(next) {
  if(next.preferences?.language)setLanguage(next.preferences.language);
  user = next; serviceAccess.changed(); $('account-nav').hidden = false; $('admin-open').hidden = !user.isAdmin || isPending();
  sceneNoteNotifications.setAccount(isPending()?null:user.id);
  $('nav-library').hidden = isPending();
  $('account-name').textContent = user.name; $('account-name').title = `${user.email} · ${roleNames[user.role]}`;
  $('account-avatar').textContent = user.name.split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase();
  $('account-role').textContent = roleNames[user.role];
  for (const id of ['open-file','group-open','library-upload','upload-limit','empty-open','estimates-open']) $(id).hidden = !isConstructor();
  $('library-storage').hidden = !isConstructor();
  $('library-description').textContent = isConstructor() ? 'Ваши модели и проекты, к которым вам открыли доступ.' : 'Модели, к которым вам открыли доступ.';
  $('library-empty-description').textContent = isConstructor() ? 'Загрузите B3D или исходный STO. Добавьте участников в группу и откройте им доступ к нужным моделям.' : 'Загрузите модель или попросите другого пользователя открыть вам доступ.';
}
document.querySelectorAll('[data-auth]').forEach(b => b.onclick = () => authMode(b.dataset.auth));
$('auth-switch').onclick = () => authMode(mode === 'login' ? 'register' : 'login');
$('auth-forgot').onclick=()=>{
  emailVerification.hide();$('auth-password').value='';$('auth-confirm').value='';
  passwordReset.restore($('auth-email').value.trim());
};
$('auth-form').onsubmit = async e => {
  e.preventDefault(); $('auth-error').hidden = true;
  if ($('auth-submit').disabled) return;
  if (mode === 'register' && $('auth-password').value !== $('auth-confirm').value) { $('auth-error').textContent = 'Пароли не совпадают.'; $('auth-error').hidden = false; return; }
  const registering=mode==='register';let captchaToken,legal={};
  try {if(registering)legal=registrationLegal.payload();captchaToken=authCaptcha.getToken();}
  catch(e){$('auth-error').textContent=e.message;$('auth-error').hidden=false;return;}
  const switches=[...document.querySelectorAll('[data-auth]'),$('auth-switch'),$('auth-forgot')];switches.forEach(b=>b.disabled=true);
  const button = $('auth-submit'), label = button.textContent; button.disabled = true; button.textContent = 'Пожалуйста, подождите…';
  try {
    const result = await api(registering ? '/api/register' : '/api/login', { method: 'POST', data: { name: $('auth-name').value, email: $('auth-email').value, password: $('auth-password').value, captchaToken, ...(registering?legal:{}) } });
    authCaptcha.setActive(false);
    $('auth-password').value = ''; $('auth-confirm').value = '';
    if(result.registration){emailVerification.show(result.registration);return;}
    account(result.user);
    await finishAuthentication();
  } catch (e) { $('auth-error').textContent = e.message === 'Failed to fetch' ? 'Нет связи с сервером. Проверьте, что сайт запущен.' : e.message; $('auth-error').hidden = false; }
  finally { authCaptcha.reset();switches.forEach(b=>b.disabled=false);button.disabled = false; button.textContent = label; }
};
async function finishAuthentication() {
    const language=user?.preferences?.language,reloadKey='mebelview.language-reload';
    if(language&&language!==pageLanguage){
      // Invalidate the current JS and HTML after login. A proxy returning an
      // old representation, or a blocked device cookie, must not loop reloads.
      const requested=user.id+'/'+language;
      try{if(sessionStorage.getItem(reloadKey)!==requested){sessionStorage.setItem(reloadKey,requested);location.reload();return;}}catch{}
    }else{try{sessionStorage.removeItem(reloadKey);}catch{}}
    if (isPending()) { await route(); return; }
    const notesShare = notesShareToken();
    if (notesShare) {
      shareIntent(null);
      authReturn.discard();
      history.replaceState(null,'',`#share/${notesShare}`);
      await route();
      return;
    }
    let saved = false, message = '';
    if (pendingShare && /^[a-f0-9]{64}$/.test(pendingShare)) {
      try { const result = await api(`/api/public/${pendingShare}/save`, {method:'POST'}); history.replaceState(null,'',`#model/${result.modelId}`); saved = true; }
      catch(e) { message = e.message; history.replaceState(null,'','#library'); }
      shareIntent(null);
      authReturn.discard();
    }
    if (!saved && !message && authReturn.redirect()) return;
    await route(); if(saved) toast('Проект добавлен в библиотеку.'); else if(message) toast(message);
}
$('logout').onclick = async () => { if (uploading) return; try { await api('/api/logout', { method: 'POST' }); history.replaceState(null, '', '#library'); loggedOut(); } catch (e) { toast(e.message); } };
function syncModelDownloadButton(button,id){
  const pending=modelDownloads.get(id),busy=!!pending;button.disabled=busy;button.setAttribute('aria-busy',String(busy));
  const model=models.find(model=>model.id===id)??(typeof activeModel!=='undefined'?activeModel:null);
  button.replaceChildren(icon('download'),busy?(pending.progressText||'Скачиваем…'):`Скачать ${modelFormatLabel(model)}`);
}
function cancelModelDownloads(){for(const controller of modelDownloads.values())controller.abort();modelDownloads.clear();}
async function downloadLibraryModel(model,{publicToken}={}){
  if((!user&&!publicToken)||(model.isOwn!==true&&model.canDownload!==true)||modelDownloads.has(model.id))return;
  const controller=new AbortController(),accountId=user?.id??null;modelDownloads.set(model.id,controller);
  const sync=()=>document.querySelectorAll('[data-model-download]').forEach(button=>{if(button.dataset.modelDownload===model.id)syncModelDownloadButton(button,model.id);});
  sync();toast(`Получаем исходный файл ${modelFormatLabel(model)}…`);
  try{
    const result=await downloadModelFile(model,{signal:controller.signal,...(publicToken?{publicToken}:{}),onProgress:({loaded,total,done})=>{
      if(controller.signal.aborted||modelDownloads.get(model.id)!==controller||(user?.id??null)!==accountId)return;
      const text=done?'Проверяем файл…':total?`Скачиваем… ${Math.min(99,Math.floor(loaded/total*100))}%`:'Скачиваем…';
      if(text!==controller.progressText){controller.progressText=text;sync();}
    }});
    if(!controller.signal.aborted&&(user?.id??null)===accountId)toast(`Браузер начал скачивание файла «${result.filename}».`);
  }catch(error){
    if(error.name==='AbortError'||controller.signal.aborted||(user?.id??null)!==accountId)return;
    if(error.status===401)loggedOut();
    toast(error.message||'Не удалось скачать исходный файл. Повторите попытку.');
    if(error.status===409&&!$('library-page').hidden)await loadLibrary(routeId,true);
  }finally{if(modelDownloads.get(model.id)===controller)modelDownloads.delete(model.id);sync();}
}
function icon(name) { const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), use = document.createElementNS('http://www.w3.org/2000/svg', 'use'); use.setAttribute('href', '#i-' + name); svg.setAttribute('aria-hidden', 'true'); svg.append(use); return svg; }
function installSceneNoteNotifications(){
  const endpoint='/api/scene-note-notifications';
  const clock=new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeStyle:'short'});
  const button=document.createElement('button'),count=document.createElement('span'),dialog=document.createElement('dialog');
  button.type='button';button.id='scene-note-notifications-open';button.className='icon-button';
  button.title='Уведомления';button.hidden=true;button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-controls','scene-note-notifications');
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';
  count.className='scene-note-notifications-count';count.setAttribute('aria-hidden','true');button.append(count);
  $('mobile-menu-toggle').before(button);
  dialog.id='scene-note-notifications';dialog.className='app-dialog scene-note-notifications';
  dialog.setAttribute('aria-labelledby','scene-note-notifications-title');
  dialog.innerHTML=`<h2 id="scene-note-notifications-title">Уведомления</h2>
    <button type="button" class="icon-button dialog-close" aria-label="Закрыть уведомления"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
    <p role="status" class="scene-note-notifications-status"></p>
    <ul class="scene-note-notifications-list" aria-label="Заметки по ссылкам"></ul>
    <button type="button" class="button secondary" data-retry hidden>Повторить</button>`;
  document.body.append(dialog);
  const close=dialog.querySelector('.dialog-close'),status=dialog.querySelector('[role=status]');
  const list=dialog.querySelector('ul'),retry=dialog.querySelector('[data-retry]');
  let accountId=null,request=null;
  function updateCount(unread){
    count.hidden=!unread;
    count.textContent=unread>99?'99+':String(unread);
    button.setAttribute('aria-label',unread?`Уведомления, непрочитанных: ${unread}`:'Уведомления');
  }
  function render(notes){
    status.textContent=notes.length?'':'Новых заметок пока нет.';
    list.replaceChildren(...notes.map(note=>{
      const row=document.createElement('li'),link=document.createElement('a'),title=document.createElement('strong');
      const detail=document.createElement('span'),preview=document.createElement('span');
      const url=new URL('app.html',location.href);
      url.searchParams.set('note',note.id);url.hash='model/'+note.modelId;
      link.href=url.href;link.className='scene-note-notifications-item';
      title.textContent=note.modelTitle;
      detail.className='scene-note-notifications-meta';
      detail.textContent=(note.readAt==null?'Новая заметка · ':'Заметка · ')+clock.format(note.createdAt);
      if(note.readAt==null)link.dataset.unread='';
      preview.className='scene-note-notifications-preview';preview.textContent=note.body;
      link.addEventListener('click',()=>dialog.close());
      link.append(title,detail,preview);row.append(link);return row;
    }));
  }
  async function load(full=false,force=false){
    if(!accountId||document.hidden||!full&&(dialog.open||request&&!force))return;
    request?.abort();
    const current=new AbortController();request=current;
    if(full){status.textContent='Загружаем уведомления…';list.replaceChildren();retry.hidden=true;}
    try{
      const result=await timedLibraryRequest(endpoint+(full?'':'?count=1'),10000,current.signal);
      if(request!==current||current.signal.aborted)return;
      updateCount(result.unread);
      if(full&&dialog.open)render(result.notifications);
    }catch{
      if(full&&request===current&&!current.signal.aborted&&dialog.open){
        status.textContent='Не удалось загрузить уведомления.';retry.hidden=false;
      }
    }finally{if(request===current)request=null;}
  }
  const refresh=()=>{void load();};
  button.onclick=()=>{dialog.showModal();void load(true);};
  close.onclick=()=>dialog.close();
  retry.onclick=()=>{close.focus();void load(true);};
  dialog.addEventListener('close',()=>{if(!dialog.open&&request){request.abort();request=null;}});
  window.addEventListener('mebelview:page',refresh);
  window.addEventListener('focus',refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('scene-note-read',()=>{void load(false,true);});
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,30000);
  return {setAccount(id){
    if(id===accountId)return;
    request?.abort();request=null;
    accountId=id;button.hidden=!id;updateCount(0);
    list.replaceChildren();
    if(dialog.open)dialog.close();
    if(id)void load();
  }};
}
async function timedLibraryRequest(path,timeoutMs,signal) {
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,timeoutMs);
  try { return await api(path,{signal:controller.signal}); }
  finally { clearTimeout(timer);signal?.removeEventListener('abort',abort); }
}
function currentLibraryFormat(){return libraryTabs.includes(libraryFormat)?libraryFormat:'b3d';}
function resetLibrarySummary(){
  sketchLibrary.reset();
  libraryHasSnapshot=false;foregroundLibraryRoute=null;restoringLibraryRoute=null;
  setLibraryFolders([]);
  libraryFolderFilter = 'all';
  folderDialog.close();
  for(const id of ['library-count','library-b3d-count','library-pro100-count']){$(id).textContent='';$(id).hidden=true;}
  $('library-storage').textContent='';
  $('library-empty').hidden=true;$('no-results').hidden=true;
  setLibraryLoadState('idle');
  $('library-tab-status').textContent='';$('model-search').value='';
}
function setLibraryFormat(format,{focus=false,hash=true}={}){
  if(!libraryTabs.includes(format))return;
  const previous=currentLibraryFormat();
  libraryFormat=format;
  try{localStorage.setItem('mebelview.libraryFormat',format);}catch{}
  if(hash&&typeof location!=='undefined'&&/^#library(?:\/(?:b3d|pro100|sketch))?$/.test(location.hash))history.replaceState(null,'',`#library/${format}`);
  renderLibrary();
  if(!$('library-page').hidden)syncUploadButton(format==='sketch');
  if(hash&&format!==previous){
    if(format==='sketch')void sketchLibrary.reload();
    else if(previous==='sketch'){
      sketchLibrary.cancel();
      if(!libraryHasSnapshot&&foregroundLibraryRoute!==routeId)void loadLibrary(routeId);
    }
  }
  if(focus)$(`library-tab-${format}`).focus();
}
function libraryTabKey(event,format){
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  const formats=libraryTabs,index=formats.indexOf(format);let next;
  if(event.key==='ArrowRight')next=formats[(index+1)%formats.length];
  if(event.key==='ArrowLeft')next=formats[(index+formats.length-1)%formats.length];
  if(event.key==='Home')next=formats[0];if(event.key==='End')next=formats.at(-1);
  if(!next)return;event.preventDefault();setLibraryFormat(next,{focus:true});
}
function showLibraryTab(format){
  const sketch=format==='sketch';
  $('library-format-panel').hidden=sketch;
  $('library-sketch-panel').hidden=!sketch;
  for(const kind of libraryTabs){
    const tab=$('library-tab-'+kind),selected=kind===format;
    tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
  }
}
function syncUploadButton(sketch){
  $('header-model-upload').hidden=sketch;
  $('header-sketch-upload').hidden=!sketch;
  $('open-file').hidden=!(sketch&&user)&&!isConstructor();
}
function setLibraryLoadState(state) {
  const pending=state==='pending';
  $('library-format-panel').dataset.loadState=state;
  $('model-grid').setAttribute('aria-busy',String(pending));
  $('library-loading').hidden=!pending;
  $('library-loading-text').textContent=libraryHasSnapshot?'Обновляем список моделей…':'Загружаем модели…';
  $('refresh-library').disabled=pending;
  $('library-error').hidden=state!=='error';
  $('library-folders').hidden = !libraryHasSnapshot;
  if(state!=='ready'){$('library-empty').hidden=true;$('no-results').hidden=true;$('folder-empty').hidden=true;}
}
function setLibraryFolders(folders) {
  const sorted = [...folders].sort((a,b) => a.name.localeCompare(b.name,'ru'));
  if (JSON.stringify(libraryFolders) === JSON.stringify(sorted)) return false;
  libraryFolders = sorted;
  if (libraryFolderFilter !== 'none' && !sorted.some(f => f.id === libraryFolderFilter)) libraryFolderFilter = 'all';
  $('library-folder-filter').replaceChildren(new Option('Все модели','all'), new Option('Без папки','none'), ...sorted.map(f => new Option(f.name,f.id)));
  return true;
}
function renderLibrary() {
  const format=currentLibraryFormat();
  showLibraryTab(format);
  if(libraryHasSnapshot){
    for(const kind of ['b3d','pro100']){
      const count=$(`library-${kind}-count`);
      count.hidden=false;count.textContent=models.filter(model=>modelSourceFormat(model)===kind).length;
    }
  }
  if(format==='sketch'){sketchLibrary.render();return;}
  const tabModels=models.filter(model=>modelSourceFormat(model)===format);
  $('library-count').hidden=!libraryHasSnapshot;
  const query = $('model-search').value.trim().toLocaleLowerCase('ru-RU');
  const allFolders = libraryFolderFilter === 'all';
  const folderNames = new Map(libraryFolders.map(f => [f.id, f.name]));
  const scope = allFolders ? tabModels : tabModels.filter(m => (m.folderId || 'none') === libraryFolderFilter);
  const filtered = scope.filter(m => (m.title + ' ' + m.filename + ' ' + (m.productionOrder||'') + ' ' + (folderNames.get(m.folderId) || '')).toLocaleLowerCase('ru-RU').includes(query));
  $('library-format-panel').setAttribute('aria-labelledby',`library-tab-${format}`);
  $('model-search').placeholder=format==='pro100'?'Найти модель PRO100…':'Найти модель БАЗИС…';
  $('model-search').setAttribute('aria-label',format==='pro100'?'Поиск во вкладке PRO100':'Поиск во вкладке БАЗИС');
  if(!libraryHasSnapshot)return;
  $('library-folder-filter').value = libraryFolderFilter;
  $('library-folder-edit').hidden = !folderNames.has(libraryFolderFilter);
  $('library-count').hidden=false;$('library-count').textContent = models.length;
  $('library-tab-status').textContent=`${format==='pro100'?'PRO100':'БАЗИС'}: ${filtered.length} из ${tabModels.length} моделей`;
  const confirmed=$('library-format-panel').dataset.loadState==='ready';
  $('library-empty').hidden = !confirmed || !allFolders || tabModels.length > 0;
  $('no-results').hidden = !confirmed || !scope.length || !!filtered.length;
  $('folder-empty').hidden = !confirmed || allFolders || !!scope.length;
  if (!$('folder-empty').hidden) {
    const formatName = format === 'pro100' ? 'PRO100' : 'БАЗИС';
    $('folder-empty-message').textContent = libraryFolderFilter === 'none'
      ? 'Моделей ' + formatName + ' без папки пока нет.'
      : 'В этой папке пока нет моделей ' + formatName + '. Откройте «Все модели» и в меню нужной модели (…) выберите «Переместить в папку».';
  }
  $('library-empty-title').textContent=format==='pro100'?'Здесь будут модели PRO100':'Здесь будут модели БАЗИС';
  $('library-empty-description').textContent=user?.role==='constructor'
    ? format==='pro100'?'Загрузите исходный .sto или .~sto. Он сохранится в формате PRO100 без преобразования в B3D.':'Загрузите .b3d. Здесь также появятся B3D, сохранённые конвертером.'
    : 'В этой вкладке пока нет доступных моделей. Загрузите свою модель или попросите другого пользователя открыть вам доступ.';
  const fragment = document.createDocumentFragment();
  const sections = new Map();
  if (allFolders && filtered.some(m => folderNames.has(m.folderId))) {
    for (const id of [...folderNames.keys(), null]) sections.set(id, document.createDocumentFragment());
  }
  for (const model of filtered) {
    const card = document.createElement('article'); card.className = 'library-model';
    const open = document.createElement('button'); open.className = 'card-open'; open.setAttribute('aria-label', `Открыть ${model.title}`); open.onclick = () => navigateModel(model.id);
    const picture = document.createElement('span'); picture.className = 'card-picture'; picture.dataset.format=modelFormatLabel(model);
    if (model.hasThumbnail) { const img = document.createElement('img'); img.src = `/api/models/${model.id}/thumbnail`; img.alt = ''; img.loading = 'lazy'; picture.append(img); } else picture.append(icon('cube'));
    const text = document.createElement('span'); text.className = 'card-details';
    const title = document.createElement('strong'); title.textContent = model.title;
    const formatBadge=document.createElement('small');formatBadge.className='card-format';formatBadge.textContent=modelSourceFormat(model)==='pro100'?'PRO100 · STO':'БАЗИС · B3D';text.append(formatBadge);
    const name = document.createElement('span'); name.textContent = model.canManage ? model.filename : `От пользователя: ${model.ownerName}`; name.title = model.filename; text.append(title, name); open.append(picture, text);
    if(model.priceKopecks!=null){const price=document.createElement('span');price.className='card-price';price.textContent=formatPrice(model.priceKopecks);text.append(price);}
    const bottom = document.createElement('div'); bottom.className = 'card-bottom';
    const detail = document.createElement('span'); detail.textContent = `${formatSize(model.bytes)} · ${model.revision > 1 ? 'Обновлена ' : ''}${new Date(model.updatedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })} · Ред. ${model.revision}`;
    const actions = document.createElement('div'); actions.className = 'card-actions';
    const primary = document.createElement('div'); primary.className = 'card-primary-actions';
    const view = document.createElement('button'); view.className = 'button card-view'; view.append(icon('cube'), 'Смотреть'); view.onclick = open.onclick;
    primary.append(view); actions.append(primary);
    {
      const more = document.createElement('details'); more.className = 'card-more';
      const toggle = document.createElement('summary'); toggle.title = 'Ещё'; toggle.setAttribute('aria-label', `Ещё действия: ${model.title}`); toggle.append(icon('more'));
      const menu = document.createElement('div'); menu.className = 'card-more-panel';
      const menuAction = (label, symbol, run, danger = false) => {
        const button = document.createElement('button'); button.className = 'card-menu-action' + (danger ? ' card-menu-danger' : '');
        button.append(icon(symbol), label); button.setAttribute('aria-label', `${label}: ${model.title}`);
        button.onclick = () => { if(button.disabled)return;more.open = false; toggle.focus(); return run(); }; menu.append(button); return button;
      };
      menuAction('Переместить в папку', 'folder', () => folderDialog.move(model));
      if(model.isOwn===true||model.canDownload===true){const download=menuAction(`Скачать ${modelFormatLabel(model)}`,'download',()=>downloadLibraryModel(model));download.dataset.modelDownload=model.id;syncModelDownloadButton(download,model.id);}
      if(model.canManage){
        menuAction('Номер заказа для QR', 'part-numbers', () => showProductionOrder(model));
        menuAction('Переименовать', 'info', () => renameModelDialog(model));
        menuAction('Дублировать', 'cube', () => duplicateLibraryModel(model));
        menuAction('Поделиться ссылкой', 'link', () => openPublicShare(model));
        menuAction('Вставить на сайт', 'code', () => openEmbed(model));
        menuAction('Доступ', 'user', () => openSharing(model));
        menuAction('Обновить модель', 'upload', () => updateDialog(model));
        menuAction('Удалить модель', 'trash', () => deleteDialog(model), true);
      }
      more.append(toggle, menu); primary.append(more);
      more.addEventListener('toggle', () => { if (more.open) document.querySelectorAll('.card-more[open]').forEach(other => { if (other !== more) other.open = false; }); });
    }
    if(model.isBookmarked && !model.canManage) { const forget=document.createElement('button'); forget.className='button'; forget.textContent='Убрать из библиотеки'; forget.onclick=async()=>{forget.disabled=true;try{await api(`/api/library/${model.id}`,{method:'DELETE'});await loadLibrary(routeId);toast('Сохранённая ссылка убрана из вашей библиотеки.');}catch(e){toast(e.message);}finally{forget.disabled=false;}};actions.append(forget); }
    bottom.append(detail);const stage=production.card(model);if(stage)bottom.append(stage);bottom.append(actions); card.append(open, bottom);
    (sections.get(model.folderId || null) || fragment).append(card);
  }
  for (const [folderId, cards] of sections) {
    if (!cards.childElementCount) continue;
    const heading = document.createElement('h2');
    heading.className = 'model-folder-heading';
    heading.append(icon('folder'), folderNames.get(folderId) || 'Без папки');
    fragment.append(heading, cards);
  }
  $('model-grid').replaceChildren(fragment);
}
document.addEventListener('click', event => {
  document.querySelectorAll('.card-more[open]').forEach(menu => { if (!menu.contains(event.target)) menu.open = false; });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = document.querySelector('.card-more[open]');
  if (menu) { menu.open = false; menu.querySelector('summary').focus(); event.preventDefault(); }
});
async function loadLibrary(id, silent = false) {
  if(silent&&(foregroundLibraryRoute===id || restoringLibraryRoute===id))return;
  const foreground=!silent || !libraryHasSnapshot;
  const requestId=++libraryLoadId, current=()=>requestId===libraryLoadId && id===routeId && !!user;
  if(foreground){
    foregroundLibraryRoute=id;setLibraryLoadState('pending');serviceAccess.changed();
  }
  try {
    const result = await timedLibraryRequest('/api/models',30000,routeAbort?.signal);
    if(!current())return;
    const foldersChanged = setLibraryFolders(result.folders || []);
    const repaint=foreground || foldersChanged || $('library-format-panel').dataset.loadState!=='ready' || JSON.stringify(models)!==JSON.stringify(result.models);
    models=result.models;libraryHasSnapshot=true;setLibraryLoadState('ready');
    if(repaint)renderLibrary();
    $('library-storage').textContent = `${formatSize(result.usedBytes)} из ${formatSize(result.storageLimit)}`;
    const projectLimit=$('model-project-limit');
    if(projectLimit&&Number.isInteger(result.projectLimit))projectLimit.textContent=String(result.projectLimit);
  } catch {
    if(foreground && current() && !routeAbort?.signal.aborted)setLibraryLoadState('error');
  } finally {
    if(requestId===libraryLoadId && foreground)foregroundLibraryRoute=null;
  }
}
async function route(upload = null) {
  const label=pendingLabel?.userId===user?.id&&location.hash==='#model/'+pendingLabel?.id?pendingLabel:null;
  pendingLabel=null;
  if($('model-order-dialog')?.open)$('model-order-dialog').close();
  folderDialog.close();
  cancelModelDownloads();
  production.clear();
  accountOptions.clear();
  const id = ++routeId; routeAbort?.abort(); routeAbort = new AbortController(); closeAdmin();converterUsage.close(); clearModel(); activeModel = null; activeResourceBase = null; activePublicToken = null;
  const signal = routeAbort.signal; loadingRoute = false;
  const publicMatch = /^#share\/([a-f0-9]{64})$/.exec(location.hash);
  if (isPending() && !publicMatch) {
    page('approval-page'); $('nav-library').hidden=true;
    $('approval-account').textContent=`${user.name} · ${user.email}`;
    $('approval-status').textContent=notesShareToken()?'Проверяем статус автоматически. После одобрения вы вернётесь к модели.':!pendingShare&&authReturnTarget(location)==='/converter/'?'Проверяем статус автоматически. После одобрения вы вернётесь к конвертеру.':!pendingShare&&authReturnTarget(location)?'Проверяем статус автоматически. После одобрения откроется выбранный раздел.':'Проверяем статус автоматически. После одобрения откроется библиотека.';
    document.title='Заявка на рассмотрении — МЕБЕЛЬ VIEW'; return;
  }
  for(const control of ['manage-access','manage-textures','update-model','public-share-open','public-actions']) $(control).hidden = true;
  $('model-revision').textContent = '';
  $('model-drawings-restriction').hidden=true;
  $('model-source-info').hidden=true;
  const match = /^#model\/([a-f0-9-]{36})$/.exec(location.hash);
  if(!user&&location.hash==='#forgot-password'){
    page('auth-page');$('account-nav').hidden=true;document.title='Восстановление пароля — МЕБЕЛЬ VIEW';
    if(!passwordReset.active)await passwordReset.restore($('auth-email').value.trim());return;
  }
  if (!user && !publicMatch) { authMode(location.hash==='#register'?'register':location.hash==='#login'?'login':mode); document.title=publicTitle; page('auth-page'); $('account-nav').hidden=true; return; }
  $('account-nav').hidden = !user;
  if (location.hash === '#admin') {
    if(!user?.isAdmin) { library(); toast('Доступно только администратору.'); return; }
    page('admin-page'); $('nav-library').hidden=false; document.title='Админка — МЕБЕЛЬ VIEW'; openServerHealth(signal); await openAdmin(navigateModel); return;
  }
  if (!match && !publicMatch) {
    if(/^#library\/surveys(?:\/|$)/.test(location.hash))history.replaceState(null,'','#library/'+(currentLibraryFormat()==='pro100'?'pro100':'b3d'));
    if(['','#login','#register','#verify-email','#forgot-password'].includes(location.hash))history.replaceState(null,'','#library');
    const tab=/^#library\/(b3d|pro100|sketch)$/.exec(location.hash)?.[1];
    if(tab){libraryFormat=tab;try{localStorage.setItem('mebelview.libraryFormat',tab);}catch{}}
    renderLibrary(); page('library-page'); $('nav-library').hidden = true; document.title = 'Моя библиотека — МЕБЕЛЬ VIEW'; await loadActiveLibrary(id); return;
  }
  const base = publicMatch ? `/api/public/${publicMatch[1]}` : `/api/models/${match[1]}`;
  page('workspace'); $('nav-library').hidden = false; $('empty-state').hidden = true; $('loading').hidden = false;
  const progress=modelLoadingProgress();progress.update({label:'Подключаемся к модели…'});
  const showProgress=(label,event)=>{if(id===routeId)progress.update({label,...event});};
  loadingRoute = true;
  const viewerReady=loadViewer();
  viewerReady.catch(()=>{});
  let textureLoad;
  const localTask=!publicMatch && upload?.id===match?.[1] ? upload.task : null;
  const timing=viewerLoadTiming(upload?'upload':publicMatch?'share':'library',upload?.started);
  if(localTask)signal.addEventListener('abort',localTask.cancel,{once:true});
  try {
    let result, original, prepared, selectedFile;
    for (let attempt=0;attempt<3;attempt++) {
      result=await modelDetails(base,signal);
      const {model}=result;
      const sameUpload=!publicMatch && matchesUpload(upload,model);
      if(!sameUpload)localTask?.cancel();
      showProgress('Запрашиваем 3D-сцену…');
      let waiting=true;
      const readServer=requestSignal=>loadPreparedScene(base,model,requestSignal,event=>showProgress('Получаем 3D-сцену…',event),{
          serverOnly:!!(sameUpload && localTask),
          queuedFallbackMs:canReadModelLocally(model)?6500:undefined,
          onPreparing:(...state)=>{if(id===routeId){timing.building();progress.update(sceneWaitProgress(...state));}},
          onPreview:async preview=>{
            const viewer=await viewerReady;
            if(waiting && id===routeId && !requestSignal.aborted && viewer.showModelPreview(preview,model.id)){
              timing.interactive();
            }
          },
      });
      try{
        if(sameUpload && localTask){
          localTask.onProgress(event=>{if(id===routeId && waiting)progress.update(event);});
          prepared=await firstUploadScene(localTask,readServer,signal);
          selectedFile=upload.file;
        }else prepared=await readServer(signal);
      }catch(error){
        if(error.status!==409 || attempt===2)throw error;
        if(id===routeId){clearModel();$('empty-state').hidden=true;$('loading').hidden=false;}
        continue;
      }
      finally{waiting=false;}
      if(prepared)break;
      if(model.canDownload===false||model.canCreateDrawings===false)throw Error('Подготовленный 3D-просмотр пока недоступен. Обновите страницу немного позже.');
      if(sameUpload){selectedFile=upload.file;break;}
      const label=`Получаем исходный файл ${modelFormatLabel(model)}…`;
      showProgress(label);
      original=await fetchOriginalModel(base,model,signal,event=>showProgress(label,event));
      if(original.status!==409)break;
    }
    if(!prepared&&original?.status===409)throw Error('Модель обновляется. Откройте её ещё раз через несколько секунд.');
    if(!prepared&&!original?.bytes&&!selectedFile)throw Error('Модель недоступна. Возможно, она удалена или доступ закрыт.');
    if(id!==routeId)return;
    showProgress('Открываем просмотрщик…');
    const viewer=await viewerReady; if(id!==routeId)return;
    const file=selectedFile??(prepared?{name:result.model.filename,size:result.model.bytes}:new File([original.bytes],result.model.filename));
    const canCreateDrawings=result.model.canCreateDrawings!==false;
    const canCreateDocumentPacks=result.model.canCreateDocumentPacks!==false;
    const rendered=await viewer.openModel(file,result.model.id,prepared,{canCreateDrawings,canCreateDocumentPacks});
    if(rendered && id===routeId){
      timing.complete(prepared===localTask?.ready && prepared?'worker':prepared?'server':'file');
      activeModel=result.model;activeResourceBase=base;activePublicToken=publicMatch?.[1]||null;
      $('model-source-info').hidden=modelSourceFormat(activeModel)!=='pro100';
      accountOptions.showPrice(activeModel);
      production.show(activeModel,base);
      const signInForNotes = !user && publicMatch ? () => {
        shareIntent('notes:'+publicMatch[1]);
        location.hash='login';
      } : null;
      viewer.setComponentsContext(activeModel,base,user,signInForNotes);
      viewer.setAnalysisContext(activeModel,base,user);
      const scanner=getLabelScanner(labelScannerCallbacks);
      if(label&&!scanner.showProductionPart(label.target))toast('Деталь с бирки не найдена в выбранной модели.');
      for(const control of ['manage-access','manage-textures','update-model','public-share-open'])$(control).hidden=!activeModel.canManage;
      $('public-actions').hidden=!publicMatch;$('public-login').hidden=!!user;
      $('public-download').hidden=!publicMatch||activeModel.canDownload!==true;
      $('public-download').dataset.modelDownload=activeModel.id;syncModelDownloadButton($('public-download'),activeModel.id);
      $('public-add').textContent=activeModel.inLibrary ? 'Открыть в моей библиотеке' : 'Добавить проект в библиотеку';
      $('model-access-note').textContent=activeModel.canManage ? 'Модель видна вам и тем, кому вы открыли доступ.' : `Владелец: ${activeModel.ownerName}. ${publicMatch?'Просмотр по публичной ссылке.':'Доступ только для просмотра.'}`;
      $('model-drawings-restriction').hidden=canCreateDrawings;
      $('model-revision').textContent=`Редакция ${activeModel.revision} · ${activeModel.revision>1?'обновлена':'загружена'} ${new Date(activeModel.updatedAt).toLocaleString('ru-RU')}`;
      document.title=`${activeModel.title} — МЕБЕЛЬ VIEW`;
      try{
        textureLoad=prefetchTextures(base,{signal,revision:activeModel.revision});
        const materials=await textureLoad.catalog;
        if(id===routeId)await viewer.applyModelTextures(activeModel.id,materials,base,{prefetch:textureLoad});
      }catch(e){if(id===routeId&&!signal.aborted)toast(e.message);}
      if(id===routeId && !activeModel.hasThumbnail && activeModel.canManage && base===`/api/models/${activeModel.id}`){
        void viewer.captureModelThumbnail?.().then(async blob=>{
          if(!blob || id!==routeId || !activeModel)return;
          const resp=await fetch(`/api/models/${activeModel.id}/thumbnail`,{method:'POST',headers:{'Content-Type':'image/png','X-Requested-With':'BazisView'},body:blob});
          if(resp.ok){activeModel.hasThumbnail=true;const entry=models.find(m=>m.id===activeModel.id);if(entry)entry.hasThumbnail=true;}
        }).catch(()=>{});
      }
    }
  }catch(e){if(e.name!=='AbortError'&&id===routeId){clearModel();activeResourceBase=null;activePublicToken=null;$('public-actions').hidden=true;if(publicMatch)sharedError(e.message === 'Failed to fetch' ? 'Не удалось загрузить модель. Проверьте интернет и попробуйте ещё раз.' : e.message);else{if(user)library();else page('auth-page');toast(e.message);}}}
  finally{timing.finish();if(localTask){signal.removeEventListener('abort',localTask.cancel);localTask.cancel();}textureLoad?.dispose();if(id===routeId){$('loading').hidden=true;loadingRoute=false;}}
}
$('admin-open').onclick=()=>{location.hash='admin';};
$('public-share-open').onclick=()=>{if(activeModel?.canManage)openPublicShare(activeModel);};
$('public-download').onclick=()=>{if(activeModel?.canDownload&&activePublicToken)return downloadLibraryModel(activeModel,{publicToken:activePublicToken});};
$('public-login').onclick=()=>{if(notesShareToken())shareIntent(null);location.hash='login';};
$('share-retry').onclick=()=>route();
$('public-add').onclick=async()=>{
  if(!activePublicToken || !activeModel)return;
  if(!user){shareIntent(activePublicToken);location.hash='login';return;}
  if(activeModel.inLibrary){navigateModel(activeModel.id);return;}
  const button=$('public-add');button.disabled=true;
  try{const result=await api(`/api/public/${activePublicToken}/save`,{method:'POST'});navigateModel(result.modelId);toast('Проект добавлен в библиотеку.');}
  catch(e){toast(e.message);}finally{button.disabled=false;}
};

function library() { const hash=`#library/${currentLibraryFormat()}`;if(location.hash!==hash)location.hash=hash;else route(); }
function loadActiveLibrary(id,silent=false){
  return currentLibraryFormat()==='sketch'?sketchLibrary.reload({silent}):loadLibrary(id,silent);
}
function navigateModel(id) { location.hash = `model/${id}`; }
const labelScannerCallbacks={
  lookupProductionOrder:async(order,signal)=>(await api('/api/models/by-production-order?'+new URLSearchParams({order}),{signal})).models,
  openProductionModel(id,target){
    if(!user)return;
    if(location.hash==='#model/'+id&&activeModel?.id===id){
      const scanner=getLabelScanner();
      if(!scanner.showProductionPart(target))scanner.status('Деталь с бирки не найдена в выбранной модели.');
      return;
    }
    pendingLabel={id,target,userId:user.id};
    navigateModel(id);
  },
};
$('library-qr').onclick=()=>{
  const labelScanner=getLabelScanner(labelScannerCallbacks);
  labelScanner.signedIn=!!user;labelScanner.productionFormat=user?.preferences?.productionQr;
  labelScanner.open(true);
};
function showProductionOrder(model){
  orderModel=model;
  $('model-order').value=model.productionOrder||'';
  $('model-order-status').hidden=true;
  $('model-order-dialog').showModal();
}
$('model-order-close').onclick=()=>$('model-order-dialog').close();
$('model-order-form').onsubmit=async event=>{
  event.preventDefault();
  const model=orderModel,owner=user?.id,form=$('model-order-form'),button=$('model-order-save'),status=$('model-order-status');
  if(!model||!owner||form.getAttribute('aria-busy')==='true')return;
  form.setAttribute('aria-busy','true');button.disabled=true;status.hidden=true;
  try{
    const saved=await api(`/api/models/${model.id}/production-order`,{method:'PATCH',data:{order:$('model-order').value},headers:{'X-Account-Id':owner}});
    if(user?.id!==owner)return;
    models=models.map(item=>item.id===model.id?{...item,productionOrder:saved.productionOrder}:item);
    if(orderModel===model)$('model-order-dialog').close();
    if(!$('library-page').hidden)renderLibrary();
  }catch(error){
    if(orderModel===model&&$('model-order-dialog').open){status.textContent=error.message;status.hidden=false;}
  }finally{
    button.disabled=false;form.removeAttribute('aria-busy');
  }
};
window.addEventListener('hashchange', () => route());
$('nav-library').onclick = library; $('library-retry').onclick=$('refresh-library').onclick = () => loadLibrary(routeId); $('model-search').oninput = renderLibrary;
for(const format of libraryTabs){
  $(`library-tab-${format}`).onclick=()=>setLibraryFormat(format);
  $(`library-tab-${format}`).onkeydown=event=>libraryTabKey(event,format);
}

function modelUploadError(file,target=null){
  const format=modelFileFormat(file?.name);
  if(!format)return 'Выберите .b3d, .sto или .~sto.';
  if(!Number.isSafeInteger(file.size)||file.size<1||file.size>64*1024*1024)return 'Выберите непустой файл размером до 64 МБ.';
  if(target&&format!==modelSourceFormat(target))return `Для обновления ${modelFormatLabel(target)} выберите файл того же формата. Другой формат загрузите новой моделью.`;
  return '';
}

async function upload(file, folder = [], target = null, price = null) {
  if (!isConstructor() || uploading) return;
  const started=modelSelectionTimes.get(file)??performance.now();
  const error=modelUploadError(file,target);if(error){if(target){$('update-error').textContent=error;$('update-error').hidden=false;}else toast(error);return;}
  uploading = true; $('open-file').disabled = true; $('logout').disabled = true;
  $('upload-title').textContent = target ? 'Обновляем модель' : 'Сохраняем модель';
  $('upload-filename').textContent = file.name; $('upload-progress').value = 0; $('upload-status').textContent = 'Загружаем файл на сервер…'; $('upload-dialog').showModal();
  const origin=routeAbort?.signal, owner=user.id;
  const task=canBuildOnDesktop(file.size)?startLocalModelScene(file):null;
  if(task)origin?.addEventListener('abort',task.cancel,{once:true});
  try {
    const headers={'Content-Type':'application/octet-stream','X-Filename':encodeURIComponent(file.name),'X-Requested-With':'BazisView'};
    if(target)headers['X-Model-Revision']=String(target.revision);
    else {
      const key=JSON.stringify([user.id,file.name,file.size,file.lastModified,price]);
      if(!uploadIds.has(key))uploadIds.set(key,newUploadId());
      headers['X-Upload-Id']=uploadIds.get(key);
      if(createToken)headers['X-Model-Confirmation']=createToken;
      if(price!==null)headers['X-Model-Price']=price.replace(',','.');
    }
    const result=await uploadModel(target?`/api/models/${target.id}/file`:'/api/models',file,{
      method:target?'PUT':'POST',headers,onUnauthorized:loggedOut,
      onProgress:({loaded,total,processing})=>{const p=total?Math.round(loaded/total*100):0;$('upload-progress').value=p;$('upload-status').textContent=processing||p===100?'Проверяем модель и сохраняем в библиотеку…':`Загружаем файл… ${p}%`;}
    });
    $('upload-dialog').close();
    if (target) $('update-model-dialog').close();
    else { uploadIds.delete(JSON.stringify([user?.id,file.name,file.size,file.lastModified,price])); serviceAccess.changed(); }
    if(origin?.aborted || user?.id!==owner)return;
    if(task)origin?.removeEventListener('abort',task.cancel);
    // A replay can refer to a project that has since been revised. Its latest
    // geometry is authoritative even if the uploaded File has the same size.
    const upload={id:result.model.id,revision:target?target.revision+1:1,file,started};
    if(matchesUpload(upload,result.model) && canReadModelLocally(result.model))upload.task=task;
    else task?.cancel();
    $('model-search').value = '';
    setLibraryFormat(modelSourceFormat(result.model),{hash:false});
    if (location.hash !== `#model/${result.model.id}`) history.pushState(null,'',`#model/${result.model.id}`);
    await route(upload);
    if (activeModel?.id === result.model.id) toast(target ? 'Модель обновлена. Ссылка и доступы сохранены; новая редакция доступна всем получателям.' : 'Модель сохранена в вашей библиотеке.');
    if (folder.length) { $('upload-dialog').close(); await openTextureManager(result.model.id, folder, true); }
  } catch (e) {
    if(e.quota && user)serviceAccess.apply(e.quota);
    if (target && user) {
      $('update-error').textContent=e.message; $('update-error').hidden=false;
      mismatchToken=e.confirmationToken??null; $('update-as-new').hidden=e.code!=='MODEL_DIFFERENT';
    } else if(user && e.code==='MODEL_QUOTA_EXHAUSTED') {
      $('upload-dialog').close();
      $('new-model-error').textContent=e.message; $('new-model-error').hidden=false;
      $('new-model-dialog').showModal(); serviceAccess.paint();
    }
    else toast(e.message);
  }
  finally {
    if(task){origin?.removeEventListener('abort',task.cancel);task.cancel();}
    uploading = false; $('open-file').disabled = false; $('logout').disabled = false; if ($('upload-dialog').open) $('upload-dialog').close();
  }
}
function newModel(file = null) {
  if (!isConstructor() || uploading) return;
  if(file){const error=modelUploadError(file);if(error)return toast(error);modelSelectionTimes.set(file,performance.now());}
  pendingFile = file; pendingFolder = []; createToken=null;
  $('quota-existing-wrap').hidden=true; serviceAccess.refresh();
  accountOptions.resetUpload();
  $('new-model-error').hidden=true;
  $('new-model-name').textContent = file?.name || 'Файл не выбран'; $('new-folder-name').textContent = 'Необязательно. Подходящие текстуры применятся автоматически.';
  $('new-model-start').disabled = !file; $('new-model-dialog').showModal(); serviceAccess.paint();
}
async function updateDialog(model) {
  if (!model.canManage || !isConstructor() || uploading) return;
  const dialogId = ++updateDialogId;
  pendingUpdate = null; replacementFile = null; mismatchToken=null; $('update-as-new').hidden=true;
  const format=modelSourceFormat(model);
  $('update-file-input').accept=format==='pro100'?'.sto,.~sto':'.b3d';
  $('update-choose-file').textContent=format==='pro100'?'Выбрать исправленный STO':'Выбрать исправленный B3D';
  $('update-format-note').textContent=format==='pro100'?'Выберите исправленный .sto или .~sto. Исходный формат PRO100 сохранится.':'Выберите исправленный B3D.';
  $('update-name').textContent = model.title; $('update-current').textContent = 'Проверяем текущую редакцию…'; $('update-file-name').textContent = 'Файл не выбран'; $('update-error').hidden = true; $('update-start').disabled = true;
  $('update-model-dialog').showModal();
  try {
    const result = await api(`/api/models/${model.id}`);
    if (dialogId !== updateDialogId || !$('update-model-dialog').open || !user) return;
    pendingUpdate = result.model; $('update-current').textContent = `Сейчас: ${pendingUpdate.filename} · редакция ${pendingUpdate.revision}`;
    const error=replacementFile?modelUploadError(replacementFile,pendingUpdate):'';
    if(error){replacementFile=null;$('update-error').textContent=error;$('update-error').hidden=false;}
    $('update-start').disabled = !replacementFile;
  } catch (e) { if (dialogId === updateDialogId && user) { $('update-error').textContent = e.message; $('update-error').hidden = false; } }
}
$('update-model-dialog').addEventListener('close', () => { updateDialogId++; pendingUpdate = null; replacementFile = null; });
$('update-model').onclick = () => { if (activeModel) updateDialog(activeModel); };
$('update-choose-file').onclick = () => $('update-file-input').click();
$('update-file-input').onchange = e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  replacementFile = null; $('update-as-new').hidden=true; $('update-start').disabled = true; $('update-error').hidden = true;
  $('update-file-name').textContent = file.name;
  const error=modelUploadError(file,pendingUpdate);
  if(error){$('update-error').textContent=error;$('update-error').hidden=false;return;}
  modelSelectionTimes.set(file,performance.now());
  replacementFile = file; $('update-start').disabled = !pendingUpdate;
};
$('update-as-new').onclick = () => {
  const file=replacementFile;
  if(!file || uploading)return;
  const token=mismatchToken; $('update-model-dialog').close();newModel(file);createToken=token;
};
$('update-cancel').onclick = () => $('update-model-dialog').close();
$('update-start').onclick = () => { if (pendingUpdate && replacementFile) { $('update-error').hidden = true; upload(replacementFile,[],pendingUpdate); } };
$('open-file').onclick=()=>!$('library-page').hidden&&currentLibraryFormat()==='sketch'?uploadSketchFromLibrary():newModel();
for (const id of ['library-upload', 'empty-open']) $(id).onclick = () => newModel();
$('sketch-empty-upload').onclick=uploadSketchFromLibrary;
$('choose-model').onclick = () => $('file-input').click();
$('choose-upload-folder').onclick = () => $('upload-folder-input').click();
$('upload-folder-input').onchange = e => { pendingFolder = imageFiles(e.target.files); e.target.value = ''; $('new-folder-name').textContent = `Изображений: ${pendingFolder.length}. Найденные текстуры применятся автоматически.`; };
$('new-model-cancel').onclick = () => $('new-model-dialog').close();
$('new-model-start').onclick = () => {
  if (!pendingFile || serviceAccess.exhausted()) return;
  try{const price=accountOptions.uploadPrice();$('new-model-dialog').close();upload(pendingFile,pendingFolder,null,price);}
  catch(e){$('new-model-error').textContent=e.message;$('new-model-error').hidden=false;$('new-model-price').focus();}
};
$('manage-textures').onclick = () => { if (activeModel?.canManage) openTextureManager(activeModel.id); };
$('manage-access').onclick = () => { if (activeModel?.canManage) openSharing(activeModel); };
$('group-open').onclick = () => { if (isConstructor()) openGroup(); };
$('sample-open').hidden = true;
$('file-input').onchange = e => {
  const file=e.target.files[0];e.target.value='';if(!file)return;
  createToken=null;
  const error=modelUploadError(file);$('new-model-error').hidden=!error;$('new-model-start').disabled=!!error;pendingFile=error?null:file;serviceAccess.paint();
  if(error){$('new-model-error').textContent=error;return;}
  modelSelectionTimes.set(file,performance.now());
  $('new-model-name').textContent=`${file.name} · ${modelFileFormat(file.name)==='pro100'?'PRO100, исходный STO':'БАЗИС, B3D'}`;
};
$('upload-dialog').addEventListener('cancel', e => e.preventDefault());
let dragging = 0;
window.addEventListener('dragenter', e => { if (isConstructor() && e.dataTransfer.types.includes('Files')) { e.preventDefault(); dragging++; if (!$('workspace').hidden) $('drop-overlay').hidden = false; $('library-page').classList.add('dragging'); } });
window.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = isConstructor() && !uploading ? 'copy' : 'none'; } });
window.addEventListener('dragleave', () => { dragging = Math.max(0, dragging - 1); if (!dragging) { $('drop-overlay').hidden = true; $('library-page').classList.remove('dragging'); } });
window.addEventListener('drop', e => { e.preventDefault(); dragging = 0; $('drop-overlay').hidden = true; $('library-page').classList.remove('dragging'); if (!isConstructor() || uploading) return; if (e.dataTransfer.files.length !== 1) return toast('Загружайте по одной модели за раз.'); newModel(e.dataTransfer.files[0]); });
const renameDialog = (() => {
  const dialog = document.createElement('dialog');
  dialog.id = 'rename-model-dialog';
  dialog.className = 'app-dialog';
  dialog.setAttribute('aria-labelledby', 'rename-model-title');
  dialog.innerHTML = `<h2 id="rename-model-title">Переименовать модель</h2>
    <form id="rename-model-form">
      <label class="form-field" for="rename-model-input">Название<input id="rename-model-input" type="text" maxlength="160" required></label>
      <p id="rename-model-error" class="form-error" role="alert" hidden></p>
      <div class="dialog-actions">
        <button id="rename-model-cancel" type="button" class="button secondary">Отмена</button>
        <button id="rename-model-save" type="submit" class="button primary">Сохранить</button>
      </div>
    </form>`;
  document.body.append(dialog);
  let target = null, saving = false;
  const input = $('rename-model-input'), error = $('rename-model-error'), save = $('rename-model-save'), cancel = $('rename-model-cancel');
  cancel.onclick = () => { if (!saving) dialog.close(); };
  dialog.addEventListener('cancel', e => { if (saving) e.preventDefault(); });
  $('rename-model-form').onsubmit = async e => {
    e.preventDefault();
    if (!target || saving) return;
    const title = input.value.trim();
    if (!title) { input.focus(); return; }
    saving = true; save.disabled = cancel.disabled = true; error.hidden = true;
    try {
      const result = await api(`/api/models/${target.id}`, { method: 'PATCH', data: { title } });
      models = models.map(m => m.id === target.id ? result.model : m);
      if (activeModel?.id === target.id) activeModel = result.model;
      renderLibrary();
      dialog.close();
      toast('Название модели обновлено.');
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    } finally {
      saving = false; save.disabled = cancel.disabled = false;
    }
  };
  return model => {
    if (!model?.canManage) return;
    target = model;
    input.value = model.title || '';
    error.hidden = true;
    dialog.showModal();
    input.focus();
    input.select();
  };
})();
function renameModelDialog(model) { renameDialog(model); }
async function duplicateLibraryModel(model) {
  if (!model?.canManage) return;
  try {
    const result = await api(`/api/models/${model.id}/duplicate`, { method: 'POST' });
    models = [result.model, ...models];
    renderLibrary();
    toast('Копия модели создана.');
  } catch (err) {
    toast(err.message);
  }
}
function deleteDialog(model) { if (!model.canManage) return; pendingDelete = model; $('delete-quota-note').hidden=!serviceAccess.enabled(); $('delete-name').textContent = model.title; $('delete-error').hidden = true; $('delete-dialog').showModal(); $('delete-cancel').focus(); }
$('delete-cancel').onclick = () => $('delete-dialog').close();
$('delete-confirm').onclick = async () => {
  if (!pendingDelete) return;
  $('delete-confirm').disabled = true; $('delete-cancel').disabled = true;
  try { await api(`/api/models/${pendingDelete.id}`, { method: 'DELETE' }); models = models.filter(m => m.id !== pendingDelete.id); renderLibrary(); $('delete-dialog').close(); pendingDelete = null; toast('Модель удалена из библиотеки.'); await loadLibrary(routeId); }
  catch (e) { $('delete-error').textContent = e.message; $('delete-error').hidden = false; }
  finally { $('delete-confirm').disabled = false; $('delete-cancel').disabled = false; }
};
$('phone-open').onclick = async () => {
  try {
    const config = await api('/api/config'); const links = $('phone-links'); links.replaceChildren();
    const urls = config.publicUrl ? [config.publicUrl] : config.lanUrls;
    $('phone-description').textContent = config.publicUrl ? 'Откройте этот адрес на телефоне и войдите в свой аккаунт.' : 'Подключите телефон к той же сети Wi-Fi, откройте адрес ниже и войдите в свой аккаунт.';
    $('phone-note').textContent = config.publicUrl ? 'Сайт доступен через Wi-Fi и мобильный интернет. Компьютер можно выключить.' : 'Компьютер и сайт должны быть включены. Для доступа через мобильный интернет сайт нужно разместить на постоянном сервере.';
    if (urls.length) for (const url of urls) { const link = document.createElement('a'); link.className = 'phone-address'; link.href = url; link.textContent = url; links.append(link); }
    else links.textContent = 'Адрес Wi-Fi не найден. Подключите компьютер к сети и перезапустите сайт.';
    $('phone-dialog').showModal();
  } catch (e) { toast(e.message); }
};
$('phone-close').onclick = () => $('phone-dialog').close();
async function resumeLibrary() {
  const id=routeId;
  if(restoringLibraryRoute===id)return;
  if(currentLibraryFormat()==='sketch'){
    restoringLibraryRoute=id;
    try{if(!await refreshAccount()&&routeId===id)await loadActiveLibrary(id);}
    catch{if(routeId===id&&user)await loadActiveLibrary(id);}
    finally{if(restoringLibraryRoute===id)restoringLibraryRoute=null;}
    return;
  }
  restoringLibraryRoute=id;foregroundLibraryRoute=null;
  libraryLoadId++;
  setLibraryLoadState('pending');
  try {
    if(!await refreshAccount() && routeId===id)await loadLibrary(id);
  } catch {
    if(routeId===id && user)setLibraryLoadState('error');
  } finally {
    if(restoringLibraryRoute===id)restoringLibraryRoute=null;
  }
}
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || uploading) return;
  if(isPending()){await checkApproval();return;}
  if(user && !$('library-page').hidden){await resumeLibrary();return;}
  try { if(user && await refreshAccount())return;await checkViewAccess(); } catch { /* Retry when the connection returns. */ }
});
window.addEventListener('pageshow',event=>{
  if(event.persisted && !document.hidden && user && !$('library-page').hidden)void resumeLibrary();
});
async function refreshAccount(){
  if(!user)return false;
  const previous=user,result=await timedLibraryRequest('/api/session',10000);
  if(user!==previous)return true;
  if(!result.user||result.user.id!==previous.id){loggedOut();return true;}
  if(result.user.role!==previous.role||result.user.approvalStatus!==previous.approvalStatus||
    (result.user.preferences?.language&&result.user.preferences.language!==pageLanguage)){
    models=[];$('model-grid').replaceChildren();resetLibrarySummary();for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();account(result.user);await finishAuthentication();return true;
  }
  return false;
}
let checkingApproval=false;
async function checkApproval(manual=false) {
  if(!isPending()||checkingApproval||(!manual&&document.hidden))return;
  checkingApproval=true;const accountId=user.id;$('approval-refresh').disabled=true;
  if(manual)$('approval-status').textContent='Проверяем заявку…';
  try {
    const result=await withRequestTimeout(null,10000,signal=>api('/api/session',{signal}));
    if(user?.id!==accountId)return;
    if(!result.user||result.user.id!==accountId){loggedOut();return;}
    if(result.user.approvalStatus!=='pending'){
      account(result.user);await finishAuthentication();toast('Заявка одобрена. Добро пожаловать в МЕБЕЛЬ VIEW!');
    }else if(manual)$('approval-status').textContent='Заявка ещё на рассмотрении. Мы автоматически проверим статус снова.';
  }catch{if(user?.id===accountId)$('approval-status').textContent='Нет связи с сервером. Проверка повторится автоматически.';}
  finally{checkingApproval=false;$('approval-refresh').disabled=false;}
}
$('approval-refresh').onclick=()=>checkApproval(true);
setInterval(checkApproval,15000);
let checkingAccess = false;
async function checkViewAccess() {
  if (checkingAccess || uploading || loadingRoute || document.hidden || (!user && !activePublicToken)) return;
  checkingAccess=true;
  try{if(await refreshAccount())return;}catch{return;}finally{checkingAccess=false;}
  if(isPending())return;
  if (!$('library-page').hidden) {
    checkingAccess = true;
    try { await loadActiveLibrary(routeId,true); } finally { checkingAccess = false; }
    return;
  }
  if (!activeModel || $('workspace').hidden) return;
  checkingAccess = true; const id = routeId, model = activeModel;
  try {
    const response = await fetch(activeResourceBase || `/api/models/${model.id}`, {cache:'no-store'});
    if (id !== routeId) return;
    if (response.status === 401) { loggedOut(); return; }
    if (response.status === 404 || response.status === 403) { clearModel(); activeModel = null; toast('Доступ к модели закрыт или она удалена.'); activeResourceBase=null;activePublicToken=null;$('public-actions').hidden=true;if(user)library();else page('auth-page'); return; }
    if (response.ok) {
      const result = await response.json();
      if (id !== routeId) return;
      if ((result.model.canCreateDrawings !== false) !== (model.canCreateDrawings !== false) ||
          (result.model.canCreateDocumentPacks !== false) !== (model.canCreateDocumentPacks !== false)) {
        await route();
        return;
      }
      if (result.model.revision !== model.revision) {
        if ($('update-model-dialog').open || $('texture-dialog').open) return;
        toast('Доступна новая редакция модели. Загружаем обновление…');
        await route();
        if (activeModel?.id === model.id) toast(`Модель обновлена до редакции ${activeModel.revision}.`);
      }else{activeModel=result.model;$('public-download').hidden=!activePublicToken||activeModel.canDownload!==true;accountOptions.showPrice(activeModel);production.show(activeModel,activeResourceBase);}
    }
  } catch { /* Retry after a transient connection failure. */ }
  finally { checkingAccess = false; }
}
setInterval(checkViewAccess, 10000);
function refreshRegistrationPolicy(){
  return fetch('/api/auth-config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(config=>{
    constructorApprovalRequired=config?.constructorApprovalRequired!==false;
    serviceAccess.configure(config);
    syncRegistrationApprovalHint();
  }).catch(()=>{});
}
refreshRegistrationPolicy();
// Allow typing and switching tabs while checking the session. Only submission
// waits, so a late session response cannot overwrite a new login or typed data.
authMode(location.hash === '#register' ? 'register' : 'login', false);
document.querySelectorAll('[data-auth], #auth-switch').forEach(button => button.disabled = false);
function authReady() { sessionChecked=true;$('auth-submit').disabled = false;$('auth-forgot').disabled=false; $('auth-startup').hidden = true; }
try {
  const result = await timedLibraryRequest('/api/session',10000);
  authReady();
  if (result.user) { account(result.user); await finishAuthentication(); }
  else if (/^#share\/[a-f0-9]{64}$/.test(location.hash)) { await route(); }
  else { loggedOut(true); }
  if(!result.user&&location.hash==='#verify-email'){
    const pending=await api('/api/registration');
    if(pending.registration){emailVerification.show(pending.registration);syncAuthCaptcha();}
    else{history.replaceState(null,'','#register');authMode('register',false);}
  }
  if(!result.user&&location.hash==='#forgot-password'){await passwordReset.restore($('auth-email').value.trim());syncAuthCaptcha();}
} catch {
  authReady();
  // Public viewing does not require a session. A session timeout must not
  // send a visitor to registration instead of their shared model.
  if (/^#share\/[a-f0-9]{64}$/.test(location.hash)) { await route(); }
  else {
    loggedOut(true);
    $('auth-error').textContent = 'Не удалось проверить вход. Можно попробовать войти или зарегистрироваться ещё раз.';
    $('auth-error').hidden = false;
    if(location.hash==='#forgot-password')await passwordReset.restore($('auth-email').value.trim());
  }
}
