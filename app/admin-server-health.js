// Only the authenticated admin route mounts and refreshes this card.
export function openServerHealth(signal){
  const panel=document.getElementById('admin-server-health');
  if(!panel||signal.aborted)return;
  const en=document.documentElement.lang.toLowerCase().startsWith('en'),locale=en?'en-US':'ru-RU';
  const translate=(ru,english)=>en?english:ru;
  const num=new Intl.NumberFormat(locale,{maximumFractionDigits:1});
  const time=new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const date=new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short'});
  const n=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;};
  const h=n('h2',translate('Состояние сервера','Server health'));h.id='admin-server-health-title';
  panel.setAttribute('aria-labelledby',h.id);
  const grid=n('div');grid.className='server-health-values';
  function metric(title){
    const box=n('section'),heading=n('h3',title),value=n('strong','—'),bar=n('meter'),detail=n('p');
    bar.min=0;bar.max=100;bar.hidden=true;bar.setAttribute('aria-label',title);
    box.append(heading,value,bar,detail);grid.append(box);return {value,bar,detail};
  }
  const cpu=metric(translate('Процессор','CPU')),ram=metric(translate('Оперативная память','Memory')),disk=metric(translate('Диск с данными сайта','Site data volume'));
  const serverCopy=metric(translate('Резервная копия на сервере','Server backup'));
  const pcCopy=metric(translate('Независимая копия на ПК','Independent PC backup'));
  const host=n('p'),status=n('p');status.setAttribute('role','status');status.textContent=translate('Получаем показатели…','Reading metrics…');
  panel.replaceChildren(h,grid,host,status);panel.hidden=false;
  let timer,request,enabled=true;
  function storage(v){return Number.isFinite(v)?num.format(v/1024**3)+translate(' ГиБ',' GiB'):'—';}
  function render(metric,text,percent,detail){
    metric.value.textContent=text;metric.bar.hidden=!Number.isFinite(percent);
    if(!metric.bar.hidden)metric.bar.value=percent;
    metric.detail.textContent=detail;
  }
  const unavailable=translate('Показатель недоступен','Metric unavailable');
  function renderBackup(card, copy, measuredAt) {
    if (copy?.status === 'pending' || copy?.status === 'pendingOverdue') {
      const overdue = copy.status === 'pendingOverdue';
      render(card,overdue ? translate('⚠ Первая копия просрочена','⚠ First copy overdue') : translate('Ожидаем первую копию','Awaiting first copy'),null,
        overdue ? translate('За 48 ч ПК не подтвердил проверенную копию.','The PC has not confirmed a verified copy within 48 hours.') :
          translate('ПК ещё не подтвердил проверку резервной копии.','The PC has not confirmed a verified backup yet.'));
      return;
    }
    if (copy?.status === 'missing') {
      render(card,translate('⚠ Нет готовой копии','⚠ No completed backup'),null,
        translate('Завершённый серверный снимок ещё не найден.','No completed server snapshot found.'));
      return;
    }
    if (!['overdue','current'].includes(copy?.status) || !Number.isFinite(copy.snapshotAt)) {
      render(card,translate('Нет данных','Unavailable'),null,translate('Не удалось проверить состояние копии.','Backup status could not be read.'));
      return;
    }
    const age = num.format(Math.max(0, measuredAt - copy.snapshotAt) / 3600000);
    const details = [translate('Снимок от ','Snapshot from ')+date.format(copy.snapshotAt), age+translate(' ч назад',' h ago')];
    if (Number.isFinite(copy.checkedAt)) details.push(translate('Подтверждение ПК получено ','PC confirmation received ')+date.format(copy.checkedAt));
    const overdue = copy.status === 'overdue';
    render(card,overdue ? translate('⚠ Копия устарела','⚠ Backup overdue') : translate('Актуальна','Up to date'),null,details.join(' · '));
  }
  function update(data){
    const {cpu:c,memory:m,disk:d}=data;
    render(cpu,c?num.format(c.percent)+'%':'—',c?.percent,c?
      [c.logicalCpus&&translate('Логических процессоров ','Logical CPUs ')+c.logicalCpus,translate('Интервал ','Sample ')+num.format(c.intervalMs/1000)+translate(' с',' s')].filter(Boolean).join(' · '):unavailable);
    render(ram,m?translate('Занято ','Used ')+storage(m.used):'—',m?100*m.used/m.total:null,m?
      (m.source==='free'?translate('Свободно ','Free '):translate('Доступно ','Available '))+storage(m.available)+' · '+translate('всего ','total ')+storage(m.total):unavailable);
    render(disk,d?translate('Занято ','Used ')+storage(d.used):'—',d?100*d.used/d.total:null,d?
      translate('Свободно ','Free ')+storage(d.free)+' · '+translate('всего ','total ')+storage(d.total)
      +(d.available<d.free?' · '+translate('доступно сайту ','available to site ')+storage(d.available):''):unavailable);
    renderBackup(serverCopy,data.backups?.server,data.measuredAt);
    renderBackup(pcCopy,data.backups?.pc,data.measuredAt);
    const secs=data.uptimeSeconds,extra=[];
    if(Number.isFinite(secs))extra.push(translate('Время работы ','Uptime ')+Math.floor(secs/86400)+translate(' д ',' d ')+Math.floor(secs%86400/3600)+translate(' ч',' h'));
    if(data.loadAverage?.length===3)extra.push(translate('Средняя нагрузка (1, 5, 15 мин) ','Load average (1, 5, 15 min) ')+data.loadAverage.map(v=>num.format(v)).join(' / '));
    host.textContent=extra.join(' · ');status.textContent=translate('Обновлено в ','Updated at ')+time.format(data.measuredAt);
  }
  function stop(){
    enabled=false;clearTimeout(timer);request?.abort();request=null;panel.replaceChildren();panel.hidden=true;
  }
  async function refresh(){
    if(!enabled||signal.aborted||document.hidden||request)return;
    clearTimeout(timer);
    const controller=new AbortController();request=controller;
    const timeout=setTimeout(()=>controller.abort(),10000);
    try{
      const response=await fetch('/api/admin/server-health',{signal:controller.signal,cache:'no-store'});
      if(request!==controller)return;
      if(response.status===401||response.status===403){stop();return;}
      if(!response.ok)throw Error();
      const data=await response.json();if(request===controller)update(data);
    }catch{
      if(request===controller){
        for(const value of [cpu,ram,disk,serverCopy,pcCopy])render(value,'—',null,'');host.textContent='';
        status.textContent=translate('Не удалось обновить показатели. Повторим автоматически.','Unable to refresh. Retrying automatically.');
      }
    }finally{
      clearTimeout(timeout);
      if(request===controller){request=null;if(enabled&&!document.hidden)timer=setTimeout(refresh,15000);}
    }
  }
  signal.addEventListener('abort',stop,{once:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){clearTimeout(timer);request?.abort();request=null;}else void refresh();
  },{signal});
  document.getElementById('admin-refresh')?.addEventListener('click',refresh,{signal});
  void refresh();
}
