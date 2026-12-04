import {PRESENCE_PAGES} from './presence-pages.js';
import {roleNames} from './access-ui.js';
const $=id=>document.getElementById(id);
let active=false,timer,controller,generation=0,onActivity=()=>{};
const node=(tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
function reset(){
  $('admin-online-users').replaceChildren();
  $('admin-online-registered').textContent='—';$('admin-online-guests').textContent='—';
}
export async function refreshOnline(){
  if(!active||document.visibilityState!=='visible'||$('admin-page').hidden||controller)return;
  clearTimeout(timer);const current=++generation;
  controller=new AbortController();const requestController=controller;
  const timeout=setTimeout(()=>requestController.abort(),10000);
  try{
    const response=await fetch('/api/admin/online',{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error('Не удалось обновить список');
    const data=await response.json();if(current!==generation)return;
    $('admin-online-registered').textContent=String(data.registered);
    $('admin-online-guests').textContent=String(data.guestTabs);
    const rows=data.users.map(user=>{
      const row=node('li','','admin-online-person');
      const who=node('div','','admin-online-identity');
      who.append(node('strong',user.name),node('span',roleNames[user.role]+(user.isAdmin?' · Администратор':'')));
      const where=node('div','','admin-online-where');
      const seconds=Math.max(0,Math.floor((data.generatedAt-user.lastSeen)/1000));
      where.append(node('span',PRESENCE_PAGES[user.page]||'На сайте'),node('small',seconds<45?'Только что':'Менее 2 минут назад'));
      row.append(who,where);return row;
    });
    $('admin-online-users').replaceChildren(...rows);
    onActivity(data.users);
    $('admin-online-empty').hidden=rows.length>0;
    $('admin-online-status').textContent=`Обновлено в ${new Date(data.generatedAt).toLocaleTimeString('ru-RU')}`;
  }catch{
    if(current===generation){reset();$('admin-online-empty').hidden=true;$('admin-online-status').textContent='Не удалось обновить список. Повторим автоматически.';}
  }finally{
    clearTimeout(timeout);
    if(current===generation){controller=null;if(active)timer=setTimeout(refreshOnline,15000);}
  }
}
export function stopOnline(){onActivity=()=>{};active=false;generation++;clearTimeout(timer);controller?.abort();controller=null;reset();}
export function startOnline(activityListener=()=>{}){stopOnline();onActivity=activityListener;active=true;$('admin-online-empty').hidden=true;$('admin-online-status').textContent='Загружаем…';void refreshOnline();}
document.addEventListener('visibilitychange',()=>{
  if(!active)return;
  if(document.visibilityState==='visible')void refreshOnline();
  else{clearTimeout(timer);generation++;controller?.abort();controller=null;}
});
