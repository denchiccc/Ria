import {embedCode} from './embed-code.js';
const dialog=document.createElement('dialog');dialog.className='app-dialog embed-dialog';dialog.setAttribute('aria-labelledby','embed-dialog-title');
dialog.innerHTML=`<h2 id="embed-dialog-title">Вставить на сайт</h2><p id="embed-project-name"></p><p class="control-hint">Вставьте код в HTML-блок страницы товара. Посетители смогут рассмотреть модель без регистрации. Обновление проекта сохраняет код вставки. Для AR в ранее установленном окне скопируйте код заново.</p><p id="embed-progress" role="status"></p><div id="embed-fields" hidden><label class="form-field" for="embed-code">Код iframe<textarea id="embed-code" readonly rows="5" spellcheck="false"></textarea></label><div class="embed-actions"><button id="embed-copy-code" class="button primary">Скопировать код</button><a id="embed-preview" class="button secondary" target="_blank" rel="noopener noreferrer">Предпросмотр ↗</a></div><label class="form-field" for="embed-url">Ссылка для вставки<input id="embed-url" readonly></label><button id="embed-copy-url" class="button secondary">Скопировать ссылку</button><p class="control-hint">Модель доступна всем, у кого есть эта ссылка. «Отключить вставку» закроет её на всех сайтах; обычная ссылка «Поделиться ссылкой» продолжит работать.</p><button id="embed-revoke" class="button secondary">Отключить вставку</button></div><div id="embed-revoke-confirm" hidden><p>Отключить просмотр на сайтах, где установлен этот код?</p><div class="embed-actions"><button id="embed-revoke-yes" class="button primary">Отключить</button><button id="embed-revoke-no" class="button secondary">Отмена</button></div></div><button id="embed-create" class="button primary" hidden>Создать новый код</button><p id="embed-error" class="form-error" role="alert" hidden></p><div class="dialog-actions"><button id="embed-close" class="button secondary">Закрыть</button></div>`;
document.body.append(dialog);
const $=id=>dialog.querySelector('#'+id);
let model=null,link=null,busy=false;
function render(){
  $('embed-fields').hidden=!link;$('embed-create').hidden=!!link||busy;
  $('embed-code').value=link?embedCode(link.url):'';$('embed-url').value=link?.url||'';
  if(link)$('embed-preview').href=link.url;else $('embed-preview').removeAttribute('href');
  for(const button of dialog.querySelectorAll('button'))button.disabled=busy;
}
async function request(method){
  const r=await fetch(`/api/models/${model.id}/embed-link`,{method,cache:'no-store',headers:{'X-Requested-With':'BazisView'}});
  const data=await r.json();if(!r.ok)throw Error(data.error||'Не удалось создать код вставки.');return data;
}
async function create(){
  if(busy)return;busy=true;$('embed-error').hidden=true;$('embed-progress').textContent='Готовим код вставки…';render();
  try{link=(await request('POST')).link;$('embed-progress').textContent='Код готов. Скопируйте его на свой сайт.';}
  catch(e){$('embed-error').textContent=e.message;$('embed-error').hidden=false;$('embed-progress').textContent='';}
  finally{busy=false;render();}
}
export async function openEmbed(next){
  if(busy||!next.canManage)return;model=next;link=null;$('embed-project-name').textContent=next.title;$('embed-revoke-confirm').hidden=true;dialog.showModal();await create();
}
async function copy(id){
  if(!link)return;
  fetch(`/api/models/${model.id}/embed-link/prepare`,{method:'POST',headers:{'X-Requested-With':'BazisView'}}).catch(()=>{});
  try{await navigator.clipboard.writeText($(id).value);$('embed-progress').textContent=id==='embed-code'?'Код скопирован.':'Ссылка скопирована.';}
  catch{$(id).focus();$(id).select();$('embed-progress').textContent='Скопируйте выделенный текст.';}
}
$('embed-copy-code').onclick=()=>copy('embed-code');$('embed-copy-url').onclick=()=>copy('embed-url');$('embed-create').onclick=create;
$('embed-revoke').onclick=()=>{$('embed-revoke-confirm').hidden=false;};$('embed-revoke-no').onclick=()=>{$('embed-revoke-confirm').hidden=true;};
$('embed-revoke-yes').onclick=async()=>{
  if(busy)return;busy=true;render();$('embed-error').hidden=true;
  try{await request('DELETE');link=null;$('embed-revoke-confirm').hidden=true;$('embed-progress').textContent='Вставка отключена. Старый код больше не работает.';}
  catch(e){$('embed-error').textContent=e.message;$('embed-error').hidden=false;}
  finally{busy=false;render();}
};
$('embed-close').onclick=()=>dialog.close();dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
