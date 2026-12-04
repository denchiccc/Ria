import {quotaBalance,moscowDate} from './service-access-ui.js';
export async function showServiceAccess(host,user,request,isCurrent,refresh) {
  host.replaceChildren();
  host.hidden=false;
  const heading=document.createElement('h3');heading.textContent='Доступ и подписка';
  const detail=document.createElement('p');detail.className='control-hint';detail.setAttribute('role','status');
  host.append(heading,detail);detail.textContent='Проверяем доступ…';
  let q;
  try{({quota:q}=await request('/api/admin/service-quota/'+user.id));}
  catch(e){if(isCurrent())detail.textContent=e.message;return;}
  if(!isCurrent())return;
  const amount=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2});
  const subscription=q.paidUntil?'Оплаченный срок до '+moscowDate(q.paidUntil)+'.':'Оплаченного срока нет.';
  const renewal=q.renewal?'Автопродление '+amount.format(q.renewal.amountKopecks/100)+' · '+moscowDate(q.renewal.nextAt)+'.':'Автопродление выключено.';
  detail.textContent=[quotaBalance(q),q.mode==='subscription'?'':subscription,renewal].filter(Boolean).join(' · ');
  if(q.mode==='lifetime'){detail.textContent+=' Выдан '+moscowDate(q.lifetimeSince)+(q.grantedBy?' · '+q.grantedBy:'')+(q.reason?' · '+q.reason:'');return;}
  const open=document.createElement('button');open.type='button';open.className='button secondary';open.textContent='Выдать пожизненный доступ бесплатно';host.append(open);
  open.onclick=()=>{
    open.disabled=true;
    const form=document.createElement('form'),name=document.createElement('p'),label=document.createElement('label'),reason=document.createElement('input'),actions=document.createElement('div');
    name.textContent='Выдать доступ для '+user.name+' ('+user.email+'). '+subscription+' '+renewal+' При выдаче будущие автосписания отключатся.';
    label.className='form-field';label.textContent='Основание';reason.required=true;reason.maxLength=400;label.append(reason);
    const confirm=document.createElement('button'),cancel=document.createElement('button');confirm.type='submit';confirm.className='button primary';confirm.textContent='Подтвердить выдачу';cancel.type='button';cancel.className='button secondary';cancel.textContent='Отмена';
    actions.className='dialog-actions';actions.append(cancel,confirm);form.append(name,label,actions);host.append(form);reason.focus();
    cancel.onclick=()=>{form.remove();open.disabled=false;open.focus();};
    form.onsubmit=async event=>{
      event.preventDefault();if(!isCurrent() || !reason.value.trim() || confirm.disabled)return;
      confirm.disabled=true;cancel.disabled=true;
      try{
        await request('/api/admin/service-quota/'+user.id+'/lifetime','POST',{reason:reason.value.trim()});
        if(isCurrent()){await refresh();}
      }catch(e){if(isCurrent())detail.textContent=e.message;}
      finally{confirm.disabled=false;cancel.disabled=false;}
    };
  };
}
