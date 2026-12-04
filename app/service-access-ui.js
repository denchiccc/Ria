const dateFormatter = new Intl.DateTimeFormat('ru-RU', {day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
export function moscowDate(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? dateFormatter.format(date)+' МСК' : '—';
}
export function quotaBalance(q) {
  if (q.mode === 'lifetime') return 'Пожизненный доступ · бесплатно';
  if (q.mode === 'subscription') return 'Подписка «Конструктор» до '+moscowDate(q.paidUntil);
  return 'Доступно '+q.remaining+' из '+q.max+' бесплатных загрузок';
}
export function quotaNext(q, now = Date.now()) {
  if (q.mode !== 'free' || !q.nextAt) return '';
  const mins = Math.max(0,Math.ceil((new Date(q.nextAt).getTime()-now)/60000));
  if (!mins) return 'Проверяем пополнение…';
  const days = Math.floor(mins/1440), hours = Math.floor(mins%1440/60);
  const countdown = days ? days+' дн. '+hours+' ч.' : hours ? hours+' ч. '+mins%60+' мин.' : mins+' мин.';
  return 'Следующая загрузка '+moscowDate(q.nextAt)+' · через '+countdown;
}
export function installServiceAccess({element,getAccount,canUpload,hasFile,updateExisting,onRefund}) {
  let quotaEnabled = false, billingEnabled = false, quota = null, owner = null, generation = 0, timer, scheduled = false;
  let quotaUnavailable = false;
  const seenRefunds=new Set();
  const available = () => quotaEnabled && canUpload();
  function paint() {
    const visible = available() && !!quota;
    const balance = visible ? quotaBalance(quota) : '';
    const next = visible ? quotaNext(quota) : '';
    element('subscription-manage').hidden = !billingEnabled || !canUpload();
    element('admin-lifetime-filter').hidden = !quotaEnabled;
    element('admin-lifetime-by-email').hidden = !quotaEnabled;
    element('admin-billing-support').dataset.enabled=String(billingEnabled);
    let summary = '', details = '';
    if (available() && quotaUnavailable) {
      summary = 'Загрузки: нет данных';
    } else if (visible) {
      summary = quota.mode === 'free' ? 'Загрузок: '+quota.remaining+' из '+quota.max : 'Загрузки: без лимита';
      details = [balance,next].filter(Boolean).join(' · ');
    }
    for (const id of ['library-quota','empty-upload-quota']) {
      const label = element(id);
      if (!label) continue;
      label.textContent = summary;
      label.title = details;
      label.hidden = !summary;
    }
    element('upload-quota').hidden = !visible;
    const exhausted = visible && quota.mode === 'free' && quota.remaining === 0;
    element('quota-actions').hidden = !exhausted;
    element('quota-buy').hidden = !exhausted || !billingEnabled;
    element('new-model-start').disabled = exhausted || !hasFile();
    if (!visible) return;
    element('quota-balance').textContent = balance;
    element('quota-next').textContent = quota.mode === 'lifetime' ? 'Спасибо за помощь в развитии МЕБЕЛЬ VIEW!' : next;
  }
  function apply(q) {
    clearTimeout(timer); quota = q; quotaUnavailable = false; paint();
    if(q?.lastRefund && owner){
      const key='mebelview.returned-upload.'+owner;
      if(!seenRefunds.has(key+q.lastRefund.at)){
        let seen=false;
        try{seen=localStorage.getItem(key)===q.lastRefund.at;localStorage.setItem(key,q.lastRefund.at);}catch{}
        seenRefunds.add(key+q.lastRefund.at);
        if(!seen)onRefund?.();
      }
    }
    if (available() && quota?.mode === 'free' && quota.nextAt) {
      const wait = new Date(quota.nextAt).getTime() - Date.now();
      timer = setTimeout(()=> wait <= 60000 ? refresh() : apply(quota),Math.max(1000,Math.min(wait,60000)));
    } else if (available() && quota?.mode === 'subscription' && quota.paidUntil) {
      const wait = Date.parse(quota.paidUntil) - Date.now();
      timer = setTimeout(refresh,Math.max(1000,Math.min(wait,2_147_483_647)));
    }
  }
  async function refresh() {
    const accountId = getAccount()?.id;
    if (owner !== accountId) { owner = accountId; apply(null); }
    const id = ++generation;
    if (!available()) { apply(null); return; }
    try {
      const res = await fetch('/api/service-quota',{cache:'no-store'});
      if (!res.ok) throw Error();
      const {quota:q} = await res.json();
      if (id === generation && getAccount()?.id === accountId) apply(q);
    } catch {
      if (id !== generation || getAccount()?.id !== accountId) return;
      quotaUnavailable = true;
      paint();
      clearTimeout(timer);
      timer = setTimeout(refresh,60000);
    }
  }
  element('quota-update').onclick = updateExisting;
  return {
    configure(config) { quotaEnabled = config?.serviceQuota === true; billingEnabled = config?.serviceBilling === true; this.changed(); },
    changed() { if (!scheduled) { scheduled = true; queueMicrotask(()=>{scheduled=false;refresh();}); } },
    refresh, paint, apply,
    enabled:()=>quotaEnabled,
    exhausted:()=>available() && quota?.mode==='free' && quota.remaining===0,
  };
}
