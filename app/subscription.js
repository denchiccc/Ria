import {checkoutTarget,purchaseAttempts} from './payment-client.js';
import {moscowDate,quotaBalance,quotaNext} from './service-access-ui.js';

const money = new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2});
const rub = kopecks => money.format(kopecks/100);
const validId = value => /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value??'');
export function lavaCheckoutTarget(value){
  if(typeof value!=='string'||!URL.canParse(value))return null;
  const url=new URL(value),host=url.hostname;
  return (host==='lava.top'||host.endsWith('.lava.top'))&&url.protocol==='https:'&&!url.username&&!url.password&&!url.port?url.href:null;
}
function lavaPrice({currency,amountMinor}){
  return new Intl.NumberFormat('ru-RU',{style:'currency',currency,currencyDisplay:'code',maximumFractionDigits:2}).format(amountMinor/100);
}
const lavaCadences={1:'ежемесячно',6:'раз в 180 дней',12:'ежегодно'};
const validLavaPrice=price=>['EUR','USD'].includes(price?.currency)&&Number.isSafeInteger(price.amountMinor)&&price.amountMinor>0;
export function savings(plan,monthly) {
  if (plan.months <= 1 || !monthly) return '';
  const saved=plan.months*monthly.amountKopecks-plan.amountKopecks;
  return '≈ '+rub(plan.amountKopecks/plan.months)+'/мес.'+(saved>0?' · экономия '+rub(saved):'');
}
export function paymentMethodState(account) {
  if(account.renewal) {
    const {paymentMethod,amountKopecks,nextAt}=account.renewal;
    const card=paymentMethod?.type==='bank_card';
    const digits=card && /^\d{4}$/.test(paymentMethod.last4) ? ' •••• '+paymentMethod.last4 : '';
    return {
      name:card?'Банковская карта'+digits:'Способ оплаты привязан',
      detail:'Следующее автосписание '+moscowDate(nextAt)+' · '+rub(amountKopecks)+'.',
      action:card?'Отвязать карту':'Отвязать способ оплаты',
      effect:'Автопродление отключится. Подписка сохранится до конца оплаченного срока.',
      success:card?'Карта отвязана. Автопродление отключено.':'Способ оплаты отвязан. Автопродление отключено.'
    };
  }
  if(account.pendingConsent) return {
    name:'Привязка ожидает подтверждения платежа',
    detail:'Вы дали согласие на автоматическое продление подписки.',
    action:'Отозвать согласие',
    effect:'Автопродление по этому заказу останется выключенным. При успешной оплате вы получите доступ на выбранный срок.',
    success:'Согласие на автопродление отозвано.'
  };
  return {name:'Способ оплаты не привязан',detail:'Автопродление выключено.'};
}
const statuses = {creating:'Готовится',pending:'Ожидает оплаты',waiting_for_capture:'Проверяется',succeeded:'Оплачен',canceled:'Отменён',refunded:'Возвращён',disputed:'Оспаривается'};
const isTerminal=order=>['succeeded','canceled','refunded','disputed'].includes(order?.status);
const receipts = {succeeded:'зарегистрирован',pending:'формируется',canceled:'ошибка регистрации'};
async function request(path,body) {
  const response=await fetch(path,{method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',
    headers:body?{'Content-Type':'application/json','X-Requested-With':'BazisView'}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Object.assign(Error(data.error||'Не удалось получить ответ. Обновите статус.'),{status:response.status});
  return data;
}
function install() {
  const $=id=>document.getElementById(id);
  const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text??''});
  const base='/api/service-billing';
  const lavaConsent=$('lava-renew');
  if(document.documentElement.lang==='en'){
    for(const link of document.querySelectorAll('.lava-cancel-help'))link.href='https://en.faq.lava.top/article/61220';
  }
  let storage;
  try{storage=sessionStorage;}catch{}
  const attempts=purchaseAttempts(storage,'mebelview.subscription.attempt.');
  const lavaAttempts=purchaseAttempts(storage,'mebelview.subscription.lava.attempt.');
  const query=new URLSearchParams(location.search);
  let lavaOrder=validId(query.get('lavaOrder')),resumeOrder=query.get(lavaOrder?'lavaOrder':'order');
  const returnKey=()=>lavaOrder?'mebelview.subscription.lava.return':'mebelview.subscription.return';
  if(!resumeOrder){
    try{
      resumeOrder=storage?.getItem(returnKey());
      if(!resumeOrder&&!lavaOrder){lavaOrder=true;resumeOrder=storage?.getItem(returnKey());}
    }catch{}
  }
  let orderId=validId(resumeOrder)?resumeOrder:null,account,quota,chosen='',polls=0,timer,busy=false,requestId=0;
  let lavaEnabled=false,lavaPlans=new Map(),lavaConsentVersion,lavaConsentFor;
  function intent(plan){return [plan.sku,plan.amountKopecks,$('renew').checked?account.consentVersion:'once'].join('.');}
  function terminal(order){
    if(!isTerminal(order))return;
    const international=order.provider==='lavatop';
    const id=international?order.id:order.orderId;
    const prefix=international?'mebelview.subscription.lava.order.':'mebelview.subscription.order.';
    let key;
    try{key=storage?.getItem(prefix+id);}catch{}
    if(key){
      (international?lavaAttempts:attempts).complete(key,id);
      try{storage.removeItem(prefix+id);}catch{}
    }else if(international)lavaAttempts.complete(order.sku,id);
  }
  function message(text,{retry=false,login=false,continueOrder}={}) {
    $('payment-message').textContent=text;$('payment-refresh').hidden=!retry;$('payment-login').hidden=!login;
    const link=$('lava-continue'),target=validLavaPrice(continueOrder)&&lavaCheckoutTarget(continueOrder.confirmationUrl);
    link.hidden=!target;
    if(target){link.href=target;link.textContent='Продолжить оплату через lava.top за '+lavaPrice(continueOrder);}
    else link.removeAttribute('href');
  }
  function rememberOrder(id,fromLava){
    orderId=id;lavaOrder=fromLava;polls=0;
    history.replaceState(null,'','?'+(lavaOrder?'lavaOrder':'order')+'='+encodeURIComponent(id));
  }
  function updatePlan(){
    const plan=account.plans.find(p=>p.sku===chosen);
    if(!plan)return;
    $('renewal-copy').textContent='Сохранить способ оплаты и включить автопродление на '+plan.title.toLowerCase()+' за '+rub(plan.amountKopecks)+'. Следующее списание '+moscowDate(plan.nextUntil)+'. Отвязать можно в разделе «Способ оплаты».';
    let detail='Сейчас к оплате '+rub(plan.amountKopecks)+' за '+plan.title.toLowerCase()+'. Подписка до '+moscowDate(plan.nextUntil)+'.';
    if(plan.months===12){
      if(Date.parse(account.subscriptionUntil)>Date.now()) detail+=' Новый годовой период начнётся после уже оплаченного срока.';
      detail+=' В течение оплаченного года вы сможете скачивать все скрипты, в том числе новинки, без доплаты и без ограничения числа скачиваний. После окончания года останутся доступны скрипты, купленные отдельно.';
    }
    $('payment-detail').textContent=detail;
    $('pay').textContent='Оплатить '+plan.title.toLowerCase()+' за '+rub(plan.amountKopecks);
    $('pay').disabled=busy||!account.checkoutAvailable;
    const international=plan.months===lavaPlans.get(chosen)?.months?lavaPlans.get(chosen):null;
    const consentFor=international?[international.sku,international.amountMinor,international.currency,lavaConsentVersion].join('.'):null;
    if(consentFor!==lavaConsentFor)lavaConsent.checked=false;
    lavaConsentFor=consentFor;
    const price=international?lavaPrice(international):'';
    $('lava-renewal-terms').hidden=!international;
    $('pay-lava').hidden=!international;
    $('pay-lava').disabled=busy||!international||!lavaConsent.checked;
    $('pay-lava').textContent='Оплатить через Lava.top за '+price;
    $('lava-payment-detail').textContent=international?'Первый платёж '+price+'. Затем Lava.top будет списывать '+price+' '+lavaCadences[international.months]+'.':'Международная оплата пока недоступна для выбранного срока.';
    $('lava-renewal-copy').textContent=international?'Согласен на автопродление и списание '+price+' '+lavaCadences[international.months]+'.':'';
  }
  function render() {
    const lifetime=account.lifetime||quota?.mode==='lifetime';
    const scriptsIncluded=account.scriptAccess==='annual'||account.scriptAccess==='lifetime';
    $('account-summary').hidden=false;
    $('access-mode').textContent=lifetime?'Пожизненный доступ · бесплатно':quota?quotaBalance(quota):account.subscriptionUntil && new Date(account.subscriptionUntil)>new Date()?'Подписка до '+moscowDate(account.subscriptionUntil):'Бесплатный доступ';
    $('access-next').textContent=lifetime?'Спасибо за вашу помощь в развитии МЕБЕЛЬ VIEW!':quota?quotaNext(quota):'';
    $('scripts-included').hidden=!scriptsIncluded;
    if(scriptsIncluded){
      $('script-access-period').textContent=account.scriptAccess==='lifetime'?'Вам пожизненно доступен весь каталог скриптов для БАЗИС.':'Все скрипты для БАЗИС доступны до '+moscowDate(account.scriptAccessUntil)+'.';
    }
    $('checkout-unavailable').hidden=lifetime||account.checkoutAvailable||lavaPlans.size>0;
    const method=paymentMethodState(account);
    $('payment-method').hidden=false;
    $('method-test-mode').hidden=account.testMode!==true;
    $('method-name').textContent=method.name;
    $('renewal-detail').textContent=method.detail;
    $('renewal-cancel').textContent=method.action??'';
    $('renewal-cancel').hidden=!method.action;
    $('renewal-cancel').setAttribute('aria-expanded','false');
    $('unlink-confirmation').hidden=true;
    $('renewal-in-flight').hidden=!account.automaticInFlight;
    const international=account.lavaRenewal;
    $('lava-payment-method').hidden=!international;
    if(international){
      $('lava-renewal-detail').textContent='Автопродление включено. Lava.top списывает '+lavaPrice(international)+' '+lavaCadences[international.months]+'.';
      $('lava-renewal-next').hidden=!international.nextAt;
      $('lava-renewal-next').textContent='Следующее списание '+moscowDate(international.nextAt)+'.';
    }
    $('lava-renewal-cancel').hidden=false;
    $('lava-renewal-cancel').setAttribute('aria-expanded','false');
    $('lava-unlink-confirmation').hidden=true;
    $('plan-picker').hidden=lifetime||!account.plans?.length||!(account.checkoutAvailable||lavaPlans.size);
    $('payment-form').hidden=!account.checkoutAvailable;
    $('lava-payment-form').hidden=!lavaPlans.size;
    if(!lifetime && account.plans?.length) {
      if(!account.plans.some(p=>p.sku===chosen))chosen=account.plans.find(p=>account.checkoutAvailable||lavaPlans.has(p.sku))?.sku??account.plans[0].sku;
      const monthly=account.plans.find(p=>p.months===1);
      $('plans').replaceChildren(...account.plans.map(p=>{
        const label=document.createElement('label');label.className='plan-choice';
        const radio=document.createElement('input');radio.type='radio';radio.name='plan';radio.checked=p.sku===chosen;radio.value=p.sku;radio.disabled=busy;
        radio.onchange=()=>{chosen=p.sku;$('renew').checked=false;lavaConsent.checked=false;updatePlan();};
        label.append(radio,node('span',p.title));
        const prices=node('strong');prices.className='plan-prices';
        if(account.checkoutAvailable)prices.append(node('span',rub(p.amountKopecks)));
        if(lavaPlans.has(p.sku))prices.append(node('span',lavaPrice(lavaPlans.get(p.sku))));
        if(prices.childElementCount)label.append(prices);
        if(account.checkoutAvailable&&p.months>1)label.append(node('small',savings(p,monthly)));
        const benefits=node('span');
        benefits.className='plan-benefits';
        benefits.append(node('span','Безлимитная загрузка моделей БАЗИС (B3D) и PRO100 (STO)'),
          node('span','Эскизы без ограничений в «МЕБЕЛЬ VIEW Эскиз»'),
          node('span','Раскрой для форматной пилы и нестинг ЧПУ с экспортом DXF'));
        if(p.months===12)benefits.append(node('span','Все скрипты для БАЗИС, включая новинки, без доплаты на оплаченный год'));
        label.append(benefits);
        return label;
      }));
      $('renewal-option').hidden=!account.recurringAvailable;
      if(!account.recurringAvailable)$('renew').checked=false;
      updatePlan();
    }
    $('payment-history').hidden=false;
    const orders=account.orders??[];
    $('payment-orders').replaceChildren(...orders.map(o=>{
      const li=node('li');const name=account.plans.find(p=>p.sku===o.sku)?.title;
      const title=o.kind==='subscription'?'Подписка'+(name?' · '+name:''):'Скрипт для БАЗИС';
      const international=o.provider==='lavatop',amount=international?lavaPrice(o):rub(o.amountKopecks);
      li.append(node('strong',title+' · '+amount),node('span',moscowDate(o.createdAt)+' · '+(statuses[o.status]??o.status)),node('small','Заказ '+(international?o.id:o.orderId)));
      if(o.receiptStatus)li.append(node('small','Электронный чек · '+(receipts[o.receiptStatus]??o.receiptStatus)));
      if(o.refundedKopecks>0)li.append(node('span','Возвращено '+rub(o.refundedKopecks)));
      if(international&&o.refundedAmountMinor>0)li.append(node('span','Возвращено '+lavaPrice({...o,amountMinor:o.refundedAmountMinor})));
      const target=(international?lavaCheckoutTarget:checkoutTarget)(o.confirmationUrl);
      if(o.status==='pending' && target && !lifetime && !(scriptsIncluded && o.kind==='script')) {
        const link=node('a',international?'Продолжить оплату через lava.top за '+amount:'Продолжить оплату');link.href=target;li.append(link);
      }
      terminal(o);return li;
    }));
    if(!orders.length)$('payment-orders').append(node('li','Платежей пока нет.'));
    $('billing-updates').hidden=!account.notices?.length;
    $('billing-notices').replaceChildren(...(account.notices??[]).map(n=>node('li',moscowDate(n.createdAt)+' · '+n.message)));
  }
  function error(e){
    if(e.status===401){
      if(orderId)try{storage?.setItem(returnKey(),orderId);}catch{}
      for(const id of ['account-summary','payment-method','lava-payment-method','plan-picker','payment-history','billing-updates'])$(id).hidden=true;
      message('Войдите, чтобы увидеть свой тариф, выбрать срок и посмотреть платежи.',{login:true});
    }else message(e.message||'Не удалось загрузить данные.',{retry:true});
  }
  function setLavaOptions(offers){
    lavaConsentVersion=typeof offers?.consentVersion==='string'?offers.consentVersion:null;
    const plans=lavaConsentVersion&&Array.isArray(offers?.plans)?offers.plans:[];
    lavaPlans=new Map(plans.filter(p=>validLavaPrice(p)&&[1,6,12].includes(p.months)&&account.plans.some(local=>local.sku===p.sku&&local.months===p.months)).map(p=>[p.sku,p]));
  }
  async function load(){
    clearTimeout(timer);const id=++requestId;
    try{
      const [data,quotaResult,config]=await Promise.all([request(base+'/account'),request('/api/service-quota').catch(()=>null),request('/api/auth-config').catch(()=>null)]);
      const offers=config?.serviceLavaTop===true?await request(base+'/lava/options').catch(()=>null):null;
      if(id!==requestId)return;
      account=data;quota=quotaResult?.quota;lavaEnabled=config?.serviceLavaTop===true;
      setLavaOptions(offers);
      render();
      if(orderId)try{storage?.removeItem(returnKey());}catch{}
      if(!orderId){
        const pending=account.lavaCheckoutPending;
        if(pending?.status==='pending'&&!account.lifetime)message('Заказ Lava.top ожидает оплаты.',{continueOrder:pending});
        else message('');
        return;
      }
      let order;
      try{({order}=await request(base+(lavaOrder?'/lava':'')+'/orders/'+orderId));}catch(e){if(e.status!==404)throw e;message('Заказ не найден в вашем аккаунте.');return;}
      if(id!==requestId)return;
      if(order?.kind!=='subscription'||lavaOrder&&order.provider!=='lavatop'){message('Этот заказ отсутствует в истории подписки.');return;}
      terminal(order);
      if(isTerminal(order)){
        const [latest,latestQuota,latestOffers]=await Promise.all([request(base+'/account'),request('/api/service-quota').catch(()=>null),
          lavaEnabled?request(base+'/lava/options').catch(()=>null):null]);
        if(id!==requestId)return;
        account=latest;quota=latestQuota?.quota;setLavaOptions(latestOffers);render();
        const result={succeeded:'Платёж подтверждён.',canceled:'Платёж отменён. Вы можете оформить новый заказ.',refunded:'Платёж возвращён.',disputed:'Платёж оспаривается.'};
        message(result[order.status]);
      }else{
        message('Проверяем платёж…',{retry:true,continueOrder:lavaOrder&&order.status==='pending'&&!account.lifetime?order:null});
        if(++polls<6)timer=setTimeout(load,3500);
      }
    }catch(e){if(id===requestId)error(e);}
  }
  function setCheckoutBusy(value){
    busy=value;updatePlan();
    $('plans').querySelectorAll('input').forEach(r=>r.disabled=value);$('renew').disabled=value;lavaConsent.disabled=value;
  }
  $('renew').onchange=()=>updatePlan();
  lavaConsent.onchange=()=>updatePlan();
  $('payment-refresh').onclick=()=>{polls=0;load();};
  $('payment-form').onsubmit=async event=>{
    event.preventDefault();const plan=account?.plans.find(p=>p.sku===chosen);
    if(!plan||busy||account.lifetime||!account.checkoutAvailable)return;
    clearTimeout(timer);++requestId;
    const key=intent(plan),autoRenew=account.recurringAvailable && $('renew').checked;
    setCheckoutBusy(true);message('Готовим платёж…');
    try{
      const {order}=await request(base+'/orders',{kind:'subscription',sku:chosen,idempotencyKey:attempts.key(key),autoRenew,consentVersion:account.consentVersion,expectedAmountKopecks:plan.amountKopecks});
      if(!validId(order?.orderId))throw Error('Не удалось проверить заказ.');
      attempts.identify(key,order.orderId);rememberOrder(order.orderId,false);
      try{storage?.setItem('mebelview.subscription.order.'+orderId,key);}catch{}
      if(order.status==='pending' && order.confirmationUrl) {
        const target=checkoutTarget(order.confirmationUrl);if(!target)throw Error('Не удалось проверить адрес оплаты.');
        location.assign(target);
      }else await load();
    }catch(e){error(e);}finally{setCheckoutBusy(false);}
  };
  $('lava-payment-form').onsubmit=async event=>{
    event.preventDefault();const plan=lavaPlans.get(chosen);
    if(!plan||busy||account.lifetime||!lavaEnabled||!lavaConsent.checked||!lavaConsentFor)return;
    clearTimeout(timer);++requestId;
    const key=lavaConsentFor;
    setCheckoutBusy(true);message('Готовим платёж…');
    try{
      const {order}=await request(base+'/lava/orders',{sku:plan.sku,idempotencyKey:lavaAttempts.key(key),autoRenew:true,
        consentVersion:lavaConsentVersion,expectedCurrency:plan.currency,expectedAmountMinor:plan.amountMinor});
      if(!validId(order?.id)||order.kind!=='subscription'||order.provider!=='lavatop'||order.sku!==plan.sku)throw Error('Не удалось проверить заказ.');
      if(order.autoRenew!==true||order.months!==plan.months||order.currency!==plan.currency||order.amountMinor!==plan.amountMinor)throw Error('Цена заказа или условия автопродления изменились. Обновите статус перед оплатой.');
      lavaAttempts.identify(key,order.id);rememberOrder(order.id,true);
      try{storage?.setItem('mebelview.subscription.lava.order.'+order.id,key);}catch{}
      if(order.status==='pending'&&order.confirmationUrl){
        const target=lavaCheckoutTarget(order.confirmationUrl);
        if(!target)throw Error('Не удалось проверить адрес оплаты.');
        location.assign(target);
      }else await load();
    }catch(e){error(e);}finally{setCheckoutBusy(false);}
  };
  $('lava-renewal-cancel').onclick=()=>{
    if(!account?.lavaRenewal||busy)return;
    clearTimeout(timer);++requestId;
    $('lava-renewal-cancel').hidden=true;
    $('lava-renewal-cancel').setAttribute('aria-expanded','true');
    $('lava-unlink-confirmation').hidden=false;
    $('lava-unlink-keep').focus();
  };
  $('lava-unlink-keep').onclick=()=>{
    render();$('lava-renewal-cancel').focus();
    if(orderId)load();
  };
  $('lava-unlink-confirm').onclick=async()=>{
    if(!account?.lavaRenewal||busy)return;
    const id=++requestId;
    setCheckoutBusy(true);
    $('lava-unlink-confirm').disabled=true;$('lava-unlink-keep').disabled=true;
    try{
      const updated=await request(base+'/lava/cancel-renewal',{});
      const offers=lavaEnabled?await request(base+'/lava/options').catch(()=>null):null;
      if(id!==requestId)return;
      account=updated;setLavaOptions(offers);lavaConsent.checked=false;render();
      message('Автопродление Lava.top отключено. Доступ сохранится до конца оплаченного срока.');
      $('payment-message').focus();
      if(orderId)timer=setTimeout(load,3500);
    }catch(e){if(id===requestId)error(e);}finally{
      $('lava-unlink-confirm').disabled=false;$('lava-unlink-keep').disabled=false;setCheckoutBusy(false);
    }
  };
  $('renewal-cancel').onclick=()=>{
    const method=paymentMethodState(account);
    if(!method.action||busy)return;
    clearTimeout(timer);++requestId;
    $('unlink-question').textContent=method.action+'?';
    $('unlink-effect').textContent=method.effect;
    $('renewal-cancel').hidden=true;
    $('renewal-cancel').setAttribute('aria-expanded','true');
    $('unlink-confirmation').hidden=false;
    $('unlink-keep').focus();
  };
  $('unlink-keep').onclick=()=>{
    render();
    $('renewal-cancel').focus();
    if(orderId)load();
  };
  $('unlink-confirm').onclick=async()=>{
    const method=paymentMethodState(account);
    if(!method.action||busy)return;
    busy=true;
    const id=++requestId;
    $('unlink-confirm').disabled=true;$('unlink-keep').disabled=true;updatePlan();
    try {
      const updated=await request(base+'/cancel-renewal',{});
      if(id!==requestId)return;
      account=updated;$('renew').checked=false;render();message(method.success);$('method-name').focus();
      if(orderId)timer=setTimeout(load,3500);
    }catch(e){if(id===requestId)error(e);}finally{
      busy=false;$('unlink-confirm').disabled=false;$('unlink-keep').disabled=false;updatePlan();
    }
  };
  window.addEventListener('pageshow',event=>{if(event.persisted)load();});
  window.addEventListener('pagehide',()=>{clearTimeout(timer);++requestId;});
  load();
}
if(typeof document!=='undefined')install();
