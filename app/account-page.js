import {getLanguage,setLanguage} from './site-locale.js';
import {SHORTCUT_ACTIONS,bindingLabel,defaultShortcuts,shortcutConflict} from './viewer-shortcuts.js';
import {loadAccountShortcuts,saveAccountPreferences,saveShortcuts} from './account-preferences.js';
import {defaultProductionQr,parseProductionQr,validProductionQr} from './production-qr.js';

const text={
  account:['Личный кабинет','My account'],library:['Библиотека','Library'],billing:['Тариф и оплата','Plan and billing'],activity:['Моя статистика','My activity'],
  loading:['Загружаем…','Loading…'],unavailable:['Не удалось загрузить кабинет. Обновите страницу.','Could not load your account. Refresh the page to try again.'],
  language:['Язык интерфейса','Interface language'],shortcuts:['Горячие клавиши','Keyboard shortcuts'],
  shortcutDescription:['Сочетания для 3D-просмотрщика на компьютере. Настройки сохраняются в аккаунте.','Keyboard shortcuts for the desktop 3D viewer. Your settings are saved to your account.'],
  enabled:['Использовать горячие клавиши','Enable keyboard shortcuts'],hints:['Показывать подсказки','Show shortcut hints'],
  save:['Сохранить сочетания','Save shortcuts'],defaults:['Вернуть стандартные','Restore defaults'],registered:['Дата регистрации','Joined'],
  models:['Мои модели','My models'],publicLinks:['Публичные ссылки','Public links'],estimates:['КП и сметы','Quotes and estimates'],
  cuttingVariants:['Варианты раскроя','Cutting plans'],storage:['Занято в хранилище','Storage used'],
  reset:['Стандартные сочетания выбраны. Сохраните изменения.','Defaults selected. Save your changes to apply them.'],
  conflict:['Сочетание уже назначено','Shortcut already assigned'],none:['Не задано','Unassigned'],saved:['Сочетания сохранены.','Shortcuts saved.'],
  failure:['Не удалось сохранить. Попробуйте ещё раз.','Could not save. Please try again.'],
  changed:['Сочетания уже изменены на другом устройстве. Обновите страницу.','Shortcuts changed on another device. Refresh this page before editing.'],
  qrTitle:['QR на производственных бирках','Production label QR codes'],
  qrDescription:['Укажите, как в вашем QR записаны номер заказа и идентификатор детали. Номер заказа задаётся в меню модели в библиотеке.','Choose how the QR code stores the order number and part identifier. Set the order number in the model menu in the library.'],
  qrEnabled:['Искать по своему формату QR','Use a custom QR format'],
  qrPartField:['Искать деталь по полю БАЗИС','Match this BAZIS field'],
  qrPosition:['Позиция','Position'],qrDesignation:['Обозначение','Designation'],
  qrFirst:['Первое поле в QR','First field in the QR code'],
  qrOrder:['Номер заказа','Order number'],qrPart:['Идентификатор детали','Part identifier'],
  qrMethod:['Граница между полями','How to split the fields'],
  qrBySeparator:['По разделителю','By separator'],qrByLength:['По длине первого поля','By first field length'],
  qrSeparator:['Разделитель','Separator'],qrLength:['Символов в первом поле','Characters in the first field'],
  qrPrint:['Печатать бирки в этом формате','Print labels in this format'],
  qrPrintHelp:['Если для детали не хватает данных для своего формата, на бирке печатается обычный QR МЕБЕЛЬ VIEW.','If a part lacks data for this format, its label uses the standard MEBEL VIEW QR code.'],
  qrSample:['Проверить текст из QR','Test the text from a QR code'],
  qrSave:['Сохранить формат QR','Save QR format'],qrSaved:['Формат QR сохранён.','QR format saved.'],
  qrInvalid:['Проверьте разделитель и длину первого поля.','Check the separator and first field length.'],
  qrSampleInvalid:['Код не подходит под выбранный формат.','This code does not match the selected format.']
};
const englishGroups={'Просмотр':'Display','Измерения':'Measurements','Скрыть':'Visibility','Вид':'Scene','Движение':'Motion','Камера':'Camera'};
const englishActions={
  xray:'X-ray',highlight:'Highlight fasteners',textures:'Textures',edges:'Part outlines',grid:'Floor grid',dimensions:'BAZIS dimensions',clearSelection:'Clear part selection',
  ruler:'Start or finish measuring',rulerElements:'Distance between elements',rulerFloor:'Distance to project origin',rulerClear:'Clear measurements',area:'Panel area',
  hideSelected:'Select or hide parts and groups',facades:'Hide fronts',backs:'Hide back panels',restore:'Show hidden parts and groups',rooms:'Room environment',objects:'3D objects',hardware:'Hardware and fasteners',helpers:'Auxiliary objects',
  animate:'Open or close animated blocks',pause:'Pause animation',explode:'Explode or assemble parts',fit:'Fit model',iso:'Perspective',front:'Front view',side:'Left view',top:'Top view',isometric:'Isometric view',zoomIn:'Zoom in',zoomOut:'Zoom out',fullscreen:'Full screen'
};
const $=id=>document.getElementById(id);
const pageLanguage=document.documentElement.lang;
let language=getLanguage(),user,draft;
const t=id=>text[id][language==='en'?1:0];
const actionName=action=>language==='en'?(englishActions[action.id]||action.label):action.label;
function paintText(){
  const brand=language==='en'?'MEBEL':'МЕБЕЛЬ';
  document.documentElement.lang=language;document.title=t('account')+' — '+brand+' VIEW';$('brand-name').textContent=brand;
  document.querySelectorAll('[data-text]').forEach(node=>{node.textContent=t(node.dataset.text);});
}
function keyName(value){
  if(!value)return t('none');
  if(language==='en'&&value==='Space')return 'Space';
  return bindingLabel(value);
}
const alphaNumeric=[...Array.from({length:26},(_,i)=>'Key'+String.fromCharCode(65+i)),...Array.from({length:10},(_,i)=>'Digit'+i)];
const keys=['',...alphaNumeric,...alphaNumeric.map(k=>'Shift+'+k),'Space','Equals','Minus'];
function shortcutRows(){
  const body=$('actions');body.replaceChildren();let group,container;
  for(const action of SHORTCUT_ACTIONS){
    if(group!==action.group){
      group=action.group;container=document.createElement('details');const summary=document.createElement('summary');
      summary.textContent=language==='en'?(englishGroups[group]||group):group;container.append(summary);body.append(container);
    }
    const row=document.createElement('label');row.className='setting';
    const name=document.createElement('span');name.textContent=actionName(action);
    const select=document.createElement('select');select.dataset.action=action.id;select.translate=false;
    for(const key of keys)select.add(new Option(keyName(key),key));
    select.onchange=()=>{
      const collision=shortcutConflict(draft.bindings,action.id,select.value);
      if(collision){select.value=draft.bindings[action.id]||'';$('shortcut-status').textContent=t('conflict')+' · '+actionName(collision);return;}
      draft.bindings[action.id]=select.value||null;$('shortcut-status').textContent='';
    };
    row.append(name,select);container.append(row);
  }
}
function displayShortcuts(){
  $('enabled').checked=draft.enabled;$('hints').checked=draft.showHints;
  for(const select of $('actions').querySelectorAll('select'))select.value=draft.bindings[select.dataset.action]||'';
}
function paintStats(stats){
  const nf=new Intl.NumberFormat(language),items=['models','publicLinks','estimates','cuttingVariants'];
  const data=items.map(key=>[key,nf.format(stats[key])]);
  function byteSize(bytes){
    const units=language==='en'?['B','KiB','MiB','GiB']:['Б','КиБ','МиБ','ГиБ'];
    const power=Math.min(3,Math.floor(Math.log(Math.max(1,bytes))/Math.log(1024)));
    return new Intl.NumberFormat(language,{maximumFractionDigits:1}).format(bytes/1024**power)+' '+units[power];
  }
  data.push(['storage',byteSize(stats.usedBytes)+' / '+byteSize(stats.storageLimit)]);
  for(const [key,value] of data){const block=document.createElement('div'),term=document.createElement('dt'),count=document.createElement('dd');term.textContent=t(key);count.textContent=value;block.append(term,count);$('stats').append(block);}
}
function bindProductionQr(){
  let config={...defaultProductionQr,...user.preferences.productionQr};
  const form=$('qr-settings');
  $('qr-enabled').checked=config.enabled;$('qr-print').checked=config.print;
  $('qr-part-field').value=config.partField;$('qr-first').value=config.orderFirst?'order':'part';
  $('qr-method').value=config.method;$('qr-separator').value=config.separator;$('qr-length').value=config.length;
  const method=()=>$('qr-method').value;
  const read=()=>!$('qr-enabled').checked?{...config,enabled:false}:{
    enabled:true,print:$('qr-print').checked,partField:$('qr-part-field').value,
    orderFirst:$('qr-first').value==='order',method:method(),
    separator:method()==='separator'?$('qr-separator').value:config.separator,
    length:method()==='fixed'?$('qr-length').valueAsNumber:config.length,
  };
  function preview(){
    const value=read(),sample=$('qr-sample').value;
    $('qr-fields').disabled=!value.enabled;
    $('qr-separator-row').hidden=$('qr-separator').disabled=method()!=='separator';
    $('qr-length-row').hidden=$('qr-length').disabled=method()!=='fixed';
    const match=sample&&validProductionQr(value)?parseProductionQr(sample,value):null;
    $('qr-preview').textContent=!sample||!value.enabled?'':match
      ?t('qrOrder')+' '+match.order+' · '+t(match.field==='position'?'qrPosition':'qrDesignation')+' '+match.part
      :t('qrSampleInvalid');
  }
  form.addEventListener('input',preview);preview();
  form.onsubmit=async event=>{
    event.preventDefault();
    const value=read(),button=$('qr-save'),status=$('qr-status');
    if(!validProductionQr(value)){status.textContent=t('qrInvalid');return;}
    button.disabled=true;
    try{
      config=(await saveAccountPreferences(user.id,{productionQr:value})).productionQr;
      user.preferences.productionQr=config;status.textContent=t('qrSaved');
    }
    catch{status.textContent=t('failure');}
    finally{button.disabled=false;}
  };
}
async function open(){
  paintText();
  const response=await fetch('/api/account',{credentials:'same-origin',cache:'no-store'});
  if(response.status===401){location.replace('/app.html?returnTo=%2Faccount.html#login');return;}
  if(!response.ok)throw Error();
  const data=await response.json();user={...data.user,preferences:data.preferences};
  if(data.preferences.language){
    language=data.preferences.language;setLanguage(language);
    const key='mebelview.account-language-reload',requested=user.id+'/'+language;
    try{
      if(language!==pageLanguage&&sessionStorage.getItem(key)!==requested){sessionStorage.setItem(key,requested);location.reload();return;}
      if(language===pageLanguage)sessionStorage.removeItem(key);
    }catch{}
    paintText();
  }
  $('person').textContent=user.name;$('mail').textContent=user.email;
  $('since').textContent=t('registered')+' · '+new Intl.DateTimeFormat(language,{dateStyle:'long'}).format(user.createdAt);
  $('language').value=language;paintStats(data.stats);
  bindProductionQr();
  fetch('/api/auth-config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(config=>{$('billing').hidden=!config?.serviceBilling||user.approvalStatus==='pending';}).catch(()=>{});
  let edited=false;
  draft=loadAccountShortcuts(user,imported=>{if(!edited){draft=imported;displayShortcuts();}});
  shortcutRows();displayShortcuts();$('shortcuts').addEventListener('change',()=>{edited=true;});
  $('defaults').onclick=()=>{draft=defaultShortcuts();edited=true;displayShortcuts();$('shortcut-status').textContent=t('reset');};
  $('shortcuts').onsubmit=async event=>{
    event.preventDefault();const button=$('save');button.disabled=true;
    draft.enabled=$('enabled').checked;draft.showHints=$('hints').checked;
    try{await saveShortcuts(user,draft);$('shortcut-status').textContent=t('saved');}
    catch(error){$('shortcut-status').textContent=t(error.status===409?'changed':'failure');}finally{button.disabled=false;}
  };
  $('language').onchange=async event=>{
    const select=event.currentTarget,next=select.value;select.disabled=true;
    try{await saveAccountPreferences(user.id,{language:next});setLanguage(next);location.reload();}
    catch{select.value=language;select.disabled=false;$('language-status').textContent=t('failure');}
  };
  $('loading').hidden=true;$('content').hidden=false;
}
open().catch(()=>{$('loading').textContent=t('unavailable');});
