import { roleNames } from './access-ui.js';
const $ = id => document.getElementById(id);
const names = { yandex:'Яндекс', google:'Google', telegram:'Telegram', max:'MAX', bing:'Bing', mail:'Mail.ru', referral:'Другой сайт', campaign:'UTM-метка', unknown:'Источник не определён' };
const el = (tag, text, cls) => { const n=document.createElement(tag); n.textContent=text; if(cls)n.className=cls; return n; };
const fmt = value => new Date(value).toLocaleString('ru-RU', {day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
let controller, initialized = false;
function range() {
  const from = new Date(); from.setHours(0,0,0,0);
  const to = new Date(from); to.setDate(to.getDate()+1);
  const value=$('traffic-period').value;
  if(value==='yesterday') { from.setDate(from.getDate()-1); to.setDate(to.getDate()-1); }
  else from.setDate(from.getDate()-(Number(value)-1));
  return {from:+from,to:+to};
}
export function closeTraffic() {
  controller?.abort(); controller=null;
  for(const id of ['traffic-totals','traffic-sources','traffic-registrations'])$(id).replaceChildren();
  for(const id of ['traffic-status','traffic-error','traffic-truncated','traffic-registration-note','traffic-copy-status'])$(id).textContent='';
  $('traffic-error').hidden=true;
}
export async function openTraffic() {
  if(!initialized) {
    initialized=true;
    $('traffic-period').onchange=openTraffic;
    $('traffic-refresh').onclick=openTraffic;
    $('traffic-link-source').onchange=buildLink;
    $('traffic-link-campaign').oninput=buildLink;
    $('traffic-link-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('traffic-link').value);$('traffic-copy-status').textContent='Ссылка скопирована.';}catch{$('traffic-copy-status').textContent='Выделите и скопируйте ссылку из поля.';}};
    buildLink();
  }
  controller?.abort(); const current = controller = new AbortController();
  $('traffic-status').textContent='Загружаем статистику…'; $('traffic-error').hidden=true;
  for(const id of ['traffic-totals','traffic-sources','traffic-registrations'])$(id).replaceChildren();
  try {
    const {from,to}=range();
    const response=await fetch(`/api/admin/traffic?from=${from}&to=${to}`,{cache:'no-store',signal:current.signal});
    const data=await response.json(); if(!response.ok)throw Error(data.error||'Не удалось загрузить статистику.');
    if(current!==controller)return;
    const timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
    $('traffic-status').textContent=`${new Date(from).toLocaleDateString('ru-RU')} — ${new Date(to-1).toLocaleDateString('ru-RU')} · ${timeZone}. Учёт начат ${fmt(data.startedAt)}. Храним последние 90 дней.`;
    $('traffic-totals').replaceChildren(...[['Визиты, примерно',data.totals.visits],['Просмотры страниц',data.totals.pages],['Регистрации',data.totals.registrations]].map(([title,n])=>{const card=el('div','','admin-metric');card.append(el('span',title),el('strong',n.toLocaleString('ru-RU')));return card;}));
    $('traffic-sources').replaceChildren(...data.sources.map(row=>{
      const tr=el('tr',''),cell=el('td','');cell.append(el('strong',names[row.source]||'Другой источник'));
      for(const text of [row.referrer_host,row.utm_source&&`UTM: ${row.utm_source} / ${row.utm_medium||'—'} / ${row.utm_campaign||'без кампании'}`,row.landing_path&&`Вход: ${row.landing_path}`])if(text)cell.append(el('small',text));
      tr.append(cell,el('td',String(row.visits)),el('td',String(row.registrations)));return tr;
    }));
    if(!data.sources.length){const row=el('tr',''),cell=el('td','В этом периоде данных пока нет.');cell.colSpan=3;row.append(cell);$('traffic-sources').append(row);}
    $('traffic-truncated').textContent=data.sourceCount>200?`Показаны 200 из ${data.sourceCount} сочетаний источников. В итогах учтены все.`:'';
    $('traffic-registrations').replaceChildren(...data.registrations.map(row=>{
      const item=el('li','');item.append(el('strong',row.name),el('span',`${fmt(row.registered_at)} · ${roleNames[row.role]}`),el('span',`${names[row.source]||'Другой источник'}${row.referrer_host?' · '+row.referrer_host:''}${row.utm_source?' · UTM: '+row.utm_source:''}${row.utm_campaign?' · '+row.utm_campaign:''}`));return item;
    }));
    $('traffic-registration-note').textContent=data.totals.registrations?'Последние 50 регистраций выбранного периода. Источник закрепляется при успешном создании аккаунта.':'Новых регистраций в этом периоде нет.';
  } catch(error) { if(error.name==='AbortError'||current!==controller)return; $('traffic-error').textContent=error.message;$('traffic-error').hidden=false;$('traffic-status').textContent=''; }
}
function buildLink() {
  const source=$('traffic-link-source').value,campaign=$('traffic-link-campaign').value.trim();
  const input=$('traffic-link-campaign');
  input.setCustomValidity(campaign&&!/^[\p{L}\p{N}_. -]{1,80}$/u.test(campaign)?'Используйте буквы, цифры, пробел, точку, дефис или подчёркивание.':'');
  const url=new URL('/',location.origin);url.searchParams.set('utm_source',source);url.searchParams.set('utm_medium',source==='email'?'email':'messenger');
  if(campaign&&input.validity.valid)url.searchParams.set('utm_campaign',campaign);
  $('traffic-link').value=input.validity.valid?url.href:'';$('traffic-link-copy').disabled=!input.validity.valid;
  $('traffic-copy-status').textContent=input.validationMessage;
}
