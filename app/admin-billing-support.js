import {moscowDate} from './service-access-ui.js';
const rub=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'});
const text=(tag,value)=>Object.assign(document.createElement(tag),{textContent:value??''});
const receiptLabels={succeeded:'зарегистрирован',canceled:'ошибка регистрации',pending:'формируется'};
export function configureBillingSupport($,user,request,isCurrent) {
  const panel=$('admin-billing-support'),query=$('admin-billing-query'),list=$('admin-billing-orders'),message=$('admin-billing-message');
  let requestId=0;
  panel.hidden=false;panel.open=false;query.value=user.id;message.textContent='';list.replaceChildren();
  function renderOrder(order) {
    const row=text('article'),id=order.orderId,price=rub.format(order.amountKopecks/100);
    row.append(text('strong',price+' · '+order.sku),text('p',moscowDate(order.createdAt)+' · '+order.status),text('p','Заказ '+id));
    row.append(text('p','Почта при оформлении: '+(order.buyerEmail || 'не сохранена')));
    if(order.paymentId)row.append(text('p','Платёж '+order.paymentId));
    if(order.receiptStatus)row.append(text('p','Чек · '+(receiptLabels[order.receiptStatus]??order.receiptStatus)));
    if(order.refundedKopecks)row.append(text('p','Возвращено '+rub.format(order.refundedKopecks/100)));
    if(order.receiptReview)row.append(text('p','Ручная проверка чека · '+moscowDate(order.receiptReview.createdAt)+' · '+order.receiptReview.reason));
    for(const issue of order.issues??[])row.append(text('p','Событие платежа · '+issue.kind+' · '+issue.status+' · '+issue.paymentId));
    for(const entry of order.history??[])row.append(text('p',moscowDate(entry.createdAt)+' · '+entry.action+' · '+entry.operator+' · '+entry.reason));
    const actions=text('details'),summary=text('summary','Сверка и ручная проверка'),label=text('label','Основание проверки'),reason=text('input');
    label.className='form-field';reason.required=true;reason.maxLength=400;label.append(reason);
    const buttonRow=text('div');buttonRow.className='dialog-actions';actions.append(summary,label,buttonRow);row.append(actions);
    for(const [path,title] of [['reconcile','Сверить с ЮKassa'],['receipt-review','Записать результат проверки чека']]){
      const button=text('button',title);button.type='button';button.className='button secondary';
      button.onclick=async()=>{
        if(!reason.value.trim()){reason.reportValidity();reason.focus();return;}
        for(const item of buttonRow.children)item.disabled=true;
        try {
          const response=await request('/api/service-billing/support/'+encodeURIComponent(id)+'/'+path,'POST',{reason:reason.value.trim()});
          if(isCurrent() && row.isConnected){row.replaceWith(renderOrder(response.order));message.textContent='Проверка записана.';}
        }catch(e){if(isCurrent())message.textContent=e.message;}
        finally{for(const item of buttonRow.children)item.disabled=false;}
      };
      buttonRow.append(button);
    }
    return row;
  }
  async function search(){
    const id=++requestId;
    list.replaceChildren();message.textContent='Ищем платежи…';
    try{
      const {orders}=await request('/api/service-billing/support/search','POST',{query:query.value.trim()});
      if(!isCurrent()||id!==requestId)return;
      list.replaceChildren(...orders.map(renderOrder));message.textContent=orders.length?'Найдено платежей: '+orders.length:'Платежей не найдено.';
    }catch(e){if(isCurrent()&&id===requestId)message.textContent=e.message;}
  }
  $('admin-billing-search').onsubmit=e=>{e.preventDefault();search();};
  panel.ontoggle=()=>{if(panel.open && !requestId)search();};
}
