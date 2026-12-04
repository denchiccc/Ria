import {configureBillingSupport} from './admin-billing-support.js';
import {installSubscriptionSummary} from './admin-subscription-summary.js';
import {showServiceAccess} from './admin-service-access.js';
import {modelFormatLabel} from './model-download.js';
import {openPublicShare} from './public-share-ui.js';
import {readModelResponse} from './download-progress.js';
import { roleNames } from './access-ui.js';
import {startOnline,stopOnline,refreshOnline} from './admin-online.js';
const $=id=>document.getElementById(id);
const size=n=>`${(n/1024**2).toLocaleString('ru-RU',{maximumFractionDigits:1})} МБ`;
const loginDate=new Intl.DateTimeFormat('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const recentActivity=new Map();
const activityLabel=time=>`Последняя активность: ${time==null?'пока нет данных':loginDate.format(time)}`;
function activityNode(user,tag){
  const recorded=user.lastActivityAt??null,live=recentActivity.get(user.id);
  const time=live==null?recorded:Math.max(recorded??0,live);
  const node=el(tag,activityLabel(time));node.dataset.activityUser=user.id;return node;
}
function userDates(user,tag){
  const dates=el('span','','admin-user-dates');
  dates.append(el(tag,`Регистрация: ${Number.isFinite(user.createdAt)?loginDate.format(user.createdAt):'пока нет данных'}`),activityNode(user,tag));
  return dates;
}
function updateActivity(users){
  for(const user of users)recentActivity.set(user.id,user.lastSeen);
  for(const node of document.querySelectorAll('[data-activity-user]')){
    const time=recentActivity.get(node.dataset.activityUser);
    if(time!=null)node.textContent=activityLabel(time);
  }
}
let generation=0,page=1,selected=null,goModel=()=>{},timer;
let subscriptionSummary;
const downloads=new Set();
const userStarRequests=new Set();
let trafficUI, trafficVisible=false, trafficGeneration=0;
let registrationState=null,registrationGeneration=0,registrationSaving=false;
let modelSearchUI,modelSearchGeneration=0,modelSearchPage=1,modelSearchQuery='',modelSearchTimer,modelSearchRequest;
function renderRegistrationPolicy(){
  $('admin-registration-required').checked=!!registrationState?.constructorApprovalRequired;
  $('admin-registration-required').disabled=!registrationState||registrationSaving;
  $('admin-registration-status').textContent=registrationSaving?'Сохраняем…':!registrationState?'Обновите данные':registrationState.constructorApprovalRequired?'По одобрению':'Свободный доступ';
}
async function loadRegistrationPolicy(){
  const current=++registrationGeneration;registrationState=null;renderRegistrationPolicy();
  try {const result=await request('/api/admin/registration-policy');if(current!==registrationGeneration)return;registrationState=result;renderRegistrationPolicy();}
  catch(e){if(current===registrationGeneration){$('admin-registration-error').textContent=e.message;$('admin-registration-error').hidden=false;}}
}
function clearTraffic(){trafficVisible=false;trafficGeneration++;trafficUI?.closeTraffic();}
function closeTrafficDialog(){clearTraffic();$('traffic-dialog').close();}
async function showTrafficDialog(){
  const dialog=$('traffic-dialog');if($('admin-page').hidden||dialog.open)return;
  trafficVisible=true;const current=++trafficGeneration;
  $('traffic-status').textContent='Загружаем статистику…';$('traffic-error').hidden=true;
  dialog.showModal();dialog.scrollTop=0;
  try{trafficUI ??= await import('./traffic-ui.js');if(trafficVisible&&current===trafficGeneration)await trafficUI.openTraffic();}
  catch{if(trafficVisible&&current===trafficGeneration){$('traffic-status').textContent='';$('traffic-error').textContent='Не удалось загрузить статистику. Закройте окно и попробуйте снова.';$('traffic-error').hidden=false;}}
}
const el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
async function request(path,method='GET',body,{signal}={}){const r=await fetch(path,{method,cache:'no-store',signal,headers:{'X-Requested-With':'BazisView',...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error(data.error||'Не удалось загрузить админку.');return data;}
function cancelUserStars(){for(const controller of userStarRequests)controller.abort();userStarRequests.clear();}
function userStarControl(user,current){
  let starred=user.isStarred===true,pending=false;
  const button=el('button','','admin-user-star');button.type='button';button.dataset.starUserId=user.id;
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','m12 3 2.78 5.63L21 9.54l-4.5 4.39 1.06 6.2L12 17.2l-5.56 2.93 1.06-6.2L3 9.54l6.22-.91Z');icon.append(path);button.append(icon);
  const status=el('p','','admin-user-star-status');status.setAttribute('role','status');status.hidden=true;
  const render=()=>{const label=`${starred?'Снять':'Поставить'} отметку: ${user.name||user.email}`;button.setAttribute('aria-pressed',String(starred));button.setAttribute('aria-label',label);button.title=label;};render();
  const active=()=>current===generation&&!$('admin-page').hidden&&button.isConnected;
  button.onclick=async event=>{
    event.stopPropagation();if(pending||!active())return;
    const wanted=!starred,controller=new AbortController();pending=true;button.disabled=true;userStarRequests.add(controller);status.className='admin-user-star-status';status.textContent='Сохраняем отметку…';status.hidden=false;
    try{
      const data=await request(`/api/admin/users/${encodeURIComponent(user.id)}/star`,'PUT',{starred:wanted},{signal:controller.signal});
      if(!active()||controller.signal.aborted)return;
      if(typeof data.starred!=='boolean')throw Error('Не удалось сохранить отметку. Попробуйте снова.');
      starred=data.starred;user.isStarred=starred;render();status.textContent=starred?'Отметка поставлена. Видна только вам.':'Отметка снята.';
      if(!starred&&$('admin-starred-only').checked){if(selected===user.id){selected=null;$('admin-detail').hidden=true;}await load();}
    }catch(error){if(active()&&!controller.signal.aborted){status.className='admin-user-star-status form-error';status.textContent=error.message;}}
    finally{userStarRequests.delete(controller);pending=false;if(active())button.disabled=false;}
  };
  return {button,status};
}
let lifetimeEmailVersion=0, lifetimeRecipient=null;
function clearLifetimeLookup(){
  lifetimeEmailVersion++;
  lifetimeRecipient=null;
  $('admin-lifetime-message').textContent='';
  $('admin-lifetime-find').disabled=false;
  $('admin-lifetime-grant').hidden=true;
  $('admin-lifetime-grant').disabled=false;
  $('admin-lifetime-email').disabled=false;
}
function recipientLabel(user){return user.name+' ('+user.email+')';}
async function lookupLifetime(event){
  event.preventDefault();
  if($('admin-lifetime-find').disabled)return;
  clearLifetimeLookup();
  const version=lifetimeEmailVersion, email=$('admin-lifetime-email').value.trim();
  const message=$('admin-lifetime-message');
  $('admin-lifetime-find').disabled=true;
  message.textContent='Ищем пользователя…';
  try{
    const {user}=await request('/api/admin/service-quota/lookup','POST',{email});
    if(version!==lifetimeEmailVersion)return;
    lifetimeRecipient=user;
    message.textContent=recipientLabel(user)+(user.lifetime?' — бесплатный пожизненный доступ уже действует.':' — после выдачи загрузки станут безлимитными. Автопродление подписки отключится.');
    $('admin-lifetime-grant').hidden=user.lifetime;
  }catch(error){
    if(version===lifetimeEmailVersion)message.textContent=error.message;
  }finally{
    if(version===lifetimeEmailVersion)$('admin-lifetime-find').disabled=false;
  }
}
async function grantLifetimeToRecipient(){
  const user=lifetimeRecipient, button=$('admin-lifetime-grant'), input=$('admin-lifetime-email');
  if(!user||user.lifetime||button.disabled||input.value.trim().toLowerCase()!==user.email.toLowerCase())return;
  const version=lifetimeEmailVersion, message=$('admin-lifetime-message'), label=recipientLabel(user);
  button.disabled=true;
  input.disabled=true;
  $('admin-lifetime-find').disabled=true;
  message.textContent='Выдаём доступ для '+label+'…';
  try{
    await request('/api/admin/service-quota/'+encodeURIComponent(user.id)+'/lifetime','POST',{reason:'Бесплатный пожизненный доступ по решению администратора'});
    if(version!==lifetimeEmailVersion)return;
    user.lifetime=true;
    button.hidden=true;
    message.textContent=label+' — пожизненный доступ выдан бесплатно.';
    if($('admin-lifetime-only').checked)await load();
    if(version===lifetimeEmailVersion&&selected&&!$('admin-detail').hidden)void detail(selected);
  }catch(error){
    if(version===lifetimeEmailVersion)message.textContent=label+' — '+error.message;
  }finally{
    if(version===lifetimeEmailVersion){
      input.disabled=false;
      $('admin-lifetime-find').disabled=false;
      button.disabled=false;
    }
  }
}
$('admin-lifetime-email').oninput=clearLifetimeLookup;
$('admin-lifetime-search').onsubmit=lookupLifetime;
$('admin-lifetime-grant').onclick=grantLifetimeToRecipient;
export function closeAdmin(){
  subscriptionSummary?.close();
  if(!$('admin-page').hidden&&$('public-share-dialog').open)$('public-share-dialog').close();clearLifetimeLookup();$('admin-lifetime-email').value='';stopOnline();recentActivity.clear();generation++;cancelUserStars();registrationGeneration++;registrationState=null;registrationSaving=false;clearTimeout(timer);resetModelSearch();for(const request of downloads)request.abort();downloads.clear();closeTrafficDialog();
}
let approvalFilter='pending';
export async function openAdmin(navigate){
  if($('admin-finance') && $('admin-finance-month')){
    subscriptionSummary ??= installSubscriptionSummary({element:$});
    void subscriptionSummary.open();
  }
  recentActivity.clear();startOnline(updateActivity);goModel=navigate;ensureModelSearch();resetModelSearch();page=1;selected=null;approvalFilter='pending';$('admin-search').value='';$('admin-sort').value='newest';$('admin-starred-only').checked=false;$('admin-lifetime-only').checked=false;$('admin-notice').textContent='';$('admin-detail').hidden=true;$('admin-registration-error').hidden=true;await loadRegistrationPolicy();if($('admin-page').hidden)return;if(registrationState?.constructorApprovalRequired===false)approvalFilter='all';await load();
}
function cancelModelSearch(){clearTimeout(modelSearchTimer);modelSearchGeneration++;modelSearchRequest?.abort();modelSearchRequest=null;}
function resetModelSearch(){
  cancelModelSearch();modelSearchPage=1;modelSearchQuery='';if(!modelSearchUI)return;
  const {input,results,status,error,prev,next,submit}=modelSearchUI;
  input.value='';results.replaceChildren();results.setAttribute('aria-busy','false');status.textContent='Введите название модели или имя файла. Пустой поиск покажет все модели.';error.hidden=true;prev.disabled=true;next.disabled=true;submit.disabled=false;
}
function ensureModelSearch(){
  if(modelSearchUI)return;
  const section=el('section','','admin-model-search');section.id='admin-model-search';section.setAttribute('aria-labelledby','admin-model-search-title');
  const heading=el('h2','Поиск моделей всех пользователей');heading.id='admin-model-search-title';
  const hint=el('p','Ищите по названию модели или имени исходного файла, например «кухня» или «шкаф». Регистр букв не важен.','control-hint');hint.id='admin-model-search-hint';
  const form=el('form','','admin-model-search-form'),label=el('label','Название модели или имя файла','form-field'),input=el('input','');
  input.id='admin-model-query';input.type='search';input.maxLength=100;input.placeholder='Например, кухня';input.setAttribute('aria-describedby',hint.id);label.htmlFor=input.id;label.append(input);
  const submit=el('button','Найти модели','button primary');submit.type='submit';form.append(label,submit);
  const error=el('p','','form-error');error.id='admin-model-search-error';error.setAttribute('role','alert');error.hidden=true;
  const results=el('div','','admin-model-results');results.id='admin-model-results';results.setAttribute('aria-busy','false');
  const nav=el('div','','admin-pagination'),prev=el('button','Назад','button secondary'),next=el('button','Далее','button secondary'),status=el('span','');
  prev.type=next.type='button';prev.setAttribute('aria-label','Предыдущая страница моделей');next.setAttribute('aria-label','Следующая страница моделей');status.id='admin-model-search-status';status.setAttribute('role','status');nav.append(prev,status,next);
  section.append(heading,hint,form,error,results,nav);$('admin-metrics').after(section);
  modelSearchUI={input,results,status,error,prev,next,submit};
  form.onsubmit=event=>{event.preventDefault();modelSearchQuery=input.value.trim();void searchModels(1);};
  input.oninput=()=>{
    cancelModelSearch();results.replaceChildren();results.setAttribute('aria-busy','false');error.hidden=true;prev.disabled=true;next.disabled=true;submit.disabled=false;
    modelSearchQuery=input.value.trim();status.textContent=modelSearchQuery?'Готовим поиск…':'Введите название модели или имя файла. Пустой поиск покажет все модели.';
    if(modelSearchQuery)modelSearchTimer=setTimeout(()=>{void searchModels(1);},300);
  };
  prev.onclick=()=>{if(!prev.disabled)void searchModels(modelSearchPage-1);};next.onclick=()=>{if(!next.disabled)void searchModels(modelSearchPage+1);};
}
async function searchModels(pageNumber){
  cancelModelSearch();const current=modelSearchGeneration,controller=new AbortController();modelSearchRequest=controller;
  const {input,results,status,error,prev,next,submit}=modelSearchUI;
  error.hidden=true;prev.disabled=true;next.disabled=true;submit.disabled=true;results.replaceChildren();results.setAttribute('aria-busy','true');status.textContent='Ищем модели…';
  try{
    const data=await request(`/api/admin/models?q=${encodeURIComponent(modelSearchQuery)}&page=${pageNumber}`,'GET',undefined,{signal:controller.signal});
    if(current!==modelSearchGeneration||$('admin-page').hidden)return;
    modelSearchPage=data.page;modelSearchQuery=data.q;input.value=data.q;
    results.replaceChildren(...data.models.map(model=>{
      const card=el('article','','admin-project'),name=el('strong',model.title);card.append(name,el('p',`Файл: ${model.filename}`,'control-hint'),el('p',`Владелец: ${model.ownerName} · ${model.ownerEmail}`,'control-hint'),el('p',`Загружено: ${loginDate.format(model.createdAt)} · ${modelFormatLabel(model)}: ${size(model.bytes)} · Ред. ${model.revision}`,'control-hint'));
      const actions=el('div','','admin-project-actions'),open=el('button','Открыть проект','button secondary');open.type='button';open.setAttribute('aria-label',`Открыть проект: ${model.title}`);open.onclick=()=>goModel(model.id);actions.append(open);
      const downloadStatus=el('p','','control-hint');downloadStatus.setAttribute('role','status');
      if(model.canDownload){const download=el('button','Скачать файл','button secondary');download.type='button';download.setAttribute('aria-label',`Скачать файл: ${model.title}`);download.onclick=()=>downloadModel(model,download,downloadStatus);actions.append(download);}
      actions.append(shareModelButton(model));
      card.append(actions,downloadStatus);return card;
    }));
    if(!data.total)results.append(el('p','Модели не найдены. Попробуйте другое название.','control-hint'));
    status.textContent=`Найдено моделей: ${data.total} · Страница ${data.page} из ${Math.max(1,Math.ceil(data.total/data.pageSize))}`;
    prev.disabled=data.page<=1;next.disabled=data.page*data.pageSize>=data.total;
  }catch(e){if(current===modelSearchGeneration&&!controller.signal.aborted){error.textContent=e.message;error.hidden=false;status.textContent='Поиск не выполнен. Повторите попытку.';}}
  finally{if(current===modelSearchGeneration){modelSearchRequest=null;submit.disabled=false;results.setAttribute('aria-busy','false');}}
}
async function load(){
  const id=++generation;cancelUserStars();$('admin-error').hidden=true;$('admin-status').textContent='Загружаем пользователей…';
  try{
    const data=await request(`/api/admin/users?page=${page}&approval=${approvalFilter}&sort=${encodeURIComponent($('admin-sort').value)}&q=${encodeURIComponent($('admin-search').value)}${$('admin-starred-only').checked?'&starred=1':''}${$('admin-lifetime-only').checked?'&lifetime=1':''}`);if(id!==generation)return;
    const lastPage=Math.max(1,Math.ceil(data.total/data.pageSize));if(page>lastPage){page=lastPage;return load();}
    $('admin-pending').textContent=`Заявки пользователей · ${data.summary.pendingConstructors||0}`;
    $('admin-pending').setAttribute('aria-pressed',String(approvalFilter==='pending'));$('admin-all').setAttribute('aria-pressed',String(approvalFilter==='all'));
    const s=data.summary;
    const metrics=[['Пользователей',s.users],['Моделей всего',s.projects],['Хранилище',size(s.usedBytes)],
      ['Модели БАЗИС',s.bazisModels],['Модели PRO100',s.pro100Models],['Сохранённые эскизы',s.sketches]];
    $('admin-metrics').replaceChildren(...metrics.map(([label,value])=>{
      const card=el('div','','admin-metric');card.append(el('span',label),el('strong',String(value)));return card;
    }));
    $('admin-users').replaceChildren(...data.users.map(u=>{
      const row=el('button','','admin-person');row.type='button';row.setAttribute('aria-label',`Пользователь ${u.name}, ${u.email}`);row.setAttribute('aria-pressed',String(u.id===selected));
      const who=el('span','','admin-identity');who.append(el('strong',u.name),el('span',u.email),el('small',roleNames[u.role]+(u.isAdmin?' · Администратор':'')));
      who.append(userDates(u,'small'));
      const info=el('span','','admin-user-numbers');if($('admin-lifetime-filter').hidden)info.append(el('span',u.plan==='free'?'Бесплатно':u.plan,'plan-badge'));info.append(el('span',`Загружено: ${u.ownProjects} · Назначено: ${u.assignedProjects} · По ссылке: ${u.savedProjects}`),el('small',`Занято: ${size(u.usedBytes)} · В группе: ${u.members} · Групп: ${u.constructors}`));
      if(u.approvalStatus==='pending')who.append(el('small','Ожидает одобрения','approval-badge'));
      row.dataset.userId=u.id;row.append(who,info);row.onclick=()=>detail(u.id);
      const wrap=el('div','','admin-person-wrap'),line=el('div','','admin-person-line'),star=userStarControl(u,id);line.append(row,star.button);wrap.append(line,star.status);
      if(u.approvalStatus==='pending'){
        const action=el('div','','admin-approval-action');const button=el('button','Одобрить доступ','button primary');button.type='button';button.setAttribute('aria-label',`Одобрить доступ: ${u.name}, ${u.email}`);
        button.onclick=async()=>{
          button.disabled=true;button.textContent='Одобряем…';const current=generation;
          try{await request(`/api/admin/users/${u.id}/approve`,'POST');if(current!==generation)return;$('admin-notice').textContent=`Доступ выдан: ${u.name} (${u.email}).`;selected=null;$('admin-detail').hidden=true;await load();}
          catch(e){if(current===generation){$('admin-error').textContent=e.message;$('admin-error').hidden=false;}}
          finally{button.disabled=false;button.textContent='Одобрить доступ';}
        };
        action.append(el('span',`Заявка от ${new Date(u.createdAt).toLocaleDateString('ru-RU')}`,'control-hint'),button);wrap.append(action);
      }
      return wrap;
    }));
    $('admin-status').textContent=`Найдено: ${data.total} · Страница ${page} из ${Math.max(1,Math.ceil(data.total/data.pageSize))}`;
    if(!data.total)$('admin-users').append(el('p',$('admin-starred-only').checked?'Отмеченных пользователей не найдено.':approvalFilter==='pending'?'Заявок на рассмотрении нет.':'Пользователи не найдены.','control-hint'));
    $('admin-prev').disabled=page<=1;$('admin-next').disabled=page*data.pageSize>=data.total;
    $('admin-capacity').textContent=`Общий предел хранения: ${data.limits.totalStorageBytes/1024**3} ГБ. Регистрация — дата создания аккаунта. Последняя активность — когда пользователь был на сайте, в том числе с сохранённым входом. Дата и время указаны по вашему устройству. Если посещения ещё не зафиксированы, показана дата последней авторизации; при отсутствии обеих дат — «пока нет данных».`;
    loadMailStatus(id);
  }catch(e){if(id===generation){$('admin-error').textContent=e.message;$('admin-error').hidden=false;$('admin-status').textContent='';}}
}
async function detail(userId){
  const id=generation;selected=userId;for(const row of $('admin-users').querySelectorAll('.admin-person'))row.setAttribute('aria-pressed',String(row.dataset.userId===userId));$('admin-detail').hidden=false;$('admin-billing-support').hidden=true;$('admin-billing-support').open=false;$('admin-service-access').hidden=true;$('admin-service-access').replaceChildren();$('admin-person-title').textContent='Загружаем…';$('admin-person-info').textContent='';$('admin-projects').replaceChildren();$('admin-connections').replaceChildren();
  try{
    const data=await request(`/api/admin/users/${userId}`);if(id!==generation||selected!==userId)return;
    const u=data.user;$('admin-person-title').textContent=u.name;$('admin-person-info').textContent=`${u.email} · ${roleNames[u.role]}${$('admin-lifetime-filter').hidden?' · '+(u.plan==='free'?'Бесплатно':u.plan):''}`;
    $('admin-person-info').append(el('br',''),userDates(u,'span'));
    if($('admin-billing-support').dataset.enabled==='true')configureBillingSupport($,u,request,()=>generation===id && selected===userId && !$('admin-detail').hidden);
    if(!$('admin-lifetime-filter').hidden)void showServiceAccess($('admin-service-access'),u,request,()=>generation===id && selected===userId && !$('admin-detail').hidden,()=>detail(userId));
    $('admin-connections').replaceChildren(...data.connections.map(c=>{const row=el('button',`${c.relation==='member'?'Участник группы':'В группе пользователя'}: ${c.name}`,'admin-connection');row.onclick=()=>detail(c.id);return row;}));
    if(!data.connections.length)$('admin-connections').append(el('p','Связей в группах пока нет.','control-hint'));
    $('admin-projects').replaceChildren(...data.projects.map(m=>{
      const card=el('article','','admin-project');const name=el('strong',m.title),info=el('p',`${m.isOwn?'Свой проект':(m.isBookmarked?'По ссылке':'Назначен')+' · Владелец: '+m.ownerName} · ${size(m.usedBytes)} · Ред. ${m.revision}`,'control-hint');
      const access=[...data.grants.filter(x=>x.modelId===m.id).map(x=>`${x.name} (${roleNames[x.role]})`),...data.savedBy.filter(x=>x.modelId===m.id).map(x=>`${x.name} (по ссылке)`)];
      const open=el('button','Открыть проект','button secondary');open.onclick=()=>goModel(m.id);
      const download=el('button','Скачать файл','button secondary');download.type='button';download.setAttribute('aria-label',`Скачать файл: ${m.title}`);
      const status=el('p','','control-hint');status.setAttribute('role','status');
      download.onclick=()=>downloadModel(m,download,status);
      const actions=el('div','','admin-project-actions');actions.append(open,download,shareModelButton(m));
      card.append(name,info);if(access.length)card.append(el('p','Доступ: '+access.join(', '),'control-hint'));card.append(actions,status);return card;
    }));
    if(!data.projects.length)$('admin-projects').append(el('p','Проектов в библиотеке нет.','control-hint'));
    $('admin-detail').scrollIntoView({behavior:'smooth',block:'nearest'});
  }catch(e){if(id===generation){$('admin-person-title').textContent='Не удалось загрузить';$('admin-person-info').textContent=e.message;}}
}
async function loadMailStatus(id){
  let panel=$('admin-mail-status');
  if(!panel){panel=el('p','','control-hint');panel.id='admin-mail-status';panel.setAttribute('role','status');$('admin-capacity').after(panel);}
  try{
    const status=await request('/api/admin/mail');if(id!==generation)return;
    if(!status.enabled){panel.textContent='Служебные письма: отправка ещё не подключена.';return;}
    const count=state=>status.queue.find(row=>row.state===state)?.count||0;
    panel.textContent=`Служебные письма: ${status.attemptsThisMonth} из ${status.monthlyLimit} попыток отправки за месяц. В очереди: ${count('queued')+count('sending')}. Ошибок отправки за 30 дней: ${count('failed')}.`;
    if(status.attemptsThisMonth>=status.monthlyLimit)panel.textContent+=' Лимит достигнут: отправка приостановлена до следующего месяца или изменения лимита.';
    else if(count('failed'))panel.textContent+=' Проверьте статусы отправки и стоп-лист в Yandex Postbox.';
  }catch{if(id===generation)panel.textContent='Не удалось проверить состояние служебных писем.';}
}
function shareModelButton(model){
  const button=el('button','Поделиться','button secondary');
  button.type='button';
  button.setAttribute('aria-label',`Поделиться: ${model.title}`);
  button.onclick=()=>openPublicShare(model,{admin:true});
  return button;
}
async function downloadModel(model,button,status){
  const controller=new AbortController();downloads.add(controller);
  button.disabled=true;button.textContent='Скачиваем…';status.className='control-hint';status.textContent='Получаем исходный файл…';
  try {
    const response=await fetch(`/api/admin/models/${model.id}/download`,{cache:'no-store',signal:controller.signal,headers:{'X-Model-Revision':String(model.revision)}});
    if(!response.ok){const error=await response.json().catch(()=>({}));throw Error(error.error||'Не удалось скачать исходный файл. Повторите попытку.');}
    const bytes=await readModelResponse(response,{totalBytes:model.bytes,onProgress:({loaded,total,done})=>{
      controller.signal.throwIfAborted();if(!button.isConnected)return;
      const text=done?'Проверяем файл…':total?`Скачиваем… ${Math.min(99,Math.floor(loaded/total*100))}%`:'Скачиваем…';
      if(button.textContent!==text){button.textContent=text;status.textContent=done?'Проверяем целостность исходного файла…':`Получено ${size(loaded)}${total?' из '+size(total):''}.`;}
    }}),blob=new Blob([bytes],{type:'application/octet-stream'});
    if(response.headers.get('X-Model-Id')!==model.id||Number(response.headers.get('X-Model-Revision'))!==model.revision)throw Error('Редакция файла не совпала. Обновите список проектов и повторите скачивание.');
    if(globalThis.crypto?.subtle){
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
      if(digest!==response.headers.get('X-Content-SHA256'))throw Error('Файл получен не полностью. Повторите скачивание.');
    }
    if(!button.isConnected||controller.signal.aborted)return;
    const encoded=/filename\*=UTF-8''([^;]+)/i.exec(response.headers.get('Content-Disposition')||'')?.[1];
    let filename=model.filename||'model.b3d';if(encoded){try{filename=decodeURIComponent(encoded);}catch{}}
    filename=filename.replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,'_');if(!/\.b3d$/i.test(filename))filename+='.b3d';
    const url=URL.createObjectURL(blob),link=el('a','');link.href=url;link.download=filename;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    status.textContent=`Редакция ${model.revision} проверена. Файл «${filename}» передан браузеру для сохранения.`;
  } catch(error) {if(error.name!=='AbortError'&&!controller.signal.aborted&&button.isConnected){status.className='form-error';status.textContent=error.message;}}
  finally{downloads.delete(controller);button.disabled=false;button.textContent='Скачать файл';}
}
$('admin-search').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{page=1;load();},250);};
$('admin-lifetime-only').onchange=()=>{clearTimeout(timer);page=1;selected=null;approvalFilter='all';$('admin-detail').hidden=true;load();};
$('admin-starred-only').onchange=()=>{clearTimeout(timer);page=1;selected=null;$('admin-detail').hidden=true;load();};
$('admin-sort').onchange=()=>{clearTimeout(timer);page=1;selected=null;$('admin-detail').hidden=true;load();};
for(const [id,filter] of [['admin-pending','pending'],['admin-all','all']])$(id).onclick=()=>{approvalFilter=filter;page=1;selected=null;$('admin-detail').hidden=true;load();};
$('admin-prev').onclick=()=>{if(page>1){page--;load();}};$('admin-next').onclick=()=>{page++;load();};
$('admin-refresh').onclick=()=>{
  void subscriptionSummary?.refresh();
  void refreshOnline();if(!registrationSaving){$('admin-registration-error').hidden=true;loadRegistrationPolicy();}load();
};
$('admin-registration-required').onchange=async()=>{
  if(!registrationState||registrationSaving)return;
  const required=$('admin-registration-required').checked,current=registrationGeneration;
  registrationSaving=true;$('admin-registration-error').hidden=true;$('admin-registration-required').disabled=true;$('admin-registration-status').textContent='Сохраняем…';
  try {
    const result=await request('/api/admin/registration-policy','PUT',{constructorApprovalRequired:required,expectedRevision:registrationState.revision});
    if(current!==registrationGeneration)return;
    registrationState=result;registrationSaving=false;renderRegistrationPolicy();
    $('admin-notice').textContent=required?'Одобрение новых заявок включено.':'Свободный доступ включён.'+(result.approvedCount?` Доступ открыт для ожидавших пользователей: ${result.approvedCount}.`:'');
    approvalFilter=required?'pending':'all';page=1;selected=null;$('admin-detail').hidden=true;await load();
  } catch(e){
    if(current!==registrationGeneration)return;
    registrationSaving=false;await loadRegistrationPolicy();if($('admin-page').hidden)return;
    $('admin-registration-error').textContent=e.message;$('admin-registration-error').hidden=false;
  }
};
$('admin-traffic-open').onclick=showTrafficDialog;
$('traffic-close').onclick=closeTrafficDialog;
$('traffic-dialog').addEventListener('cancel',event=>{event.preventDefault();closeTrafficDialog();});
$('traffic-dialog').addEventListener('close',()=>{if(!$('traffic-dialog').open)clearTraffic();});
