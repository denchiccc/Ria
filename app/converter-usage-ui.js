export function installConverterUsage({api,visible,document=globalThis.document}){
  const $=id=>document.getElementById(id),count=$('admin-converter-count'),status=$('admin-converter-status'),error=$('admin-converter-error'),refresh=$('admin-converter-refresh');
  let generation=0,controller=null;
  function close(){generation++;controller?.abort();controller=null;count.textContent='—';status.textContent='';error.hidden=true;error.textContent='';refresh.disabled=false;}
  async function open(){
    close();if(!visible())return;
    const current=generation;controller=new AbortController();refresh.disabled=true;status.textContent='Загружаем статистику…';
    try{
      const data=await api('/api/admin/converter-usage',{signal:controller.signal});
      if(current!==generation||!visible())return;
      if(![data.total,data.uniqueAccounts,data.guestSessions].every(n=>Number.isSafeInteger(n)&&n>=0)||!Number.isFinite(data.startedAt))throw Error('Некорректный ответ статистики.');
      count.textContent=data.total.toLocaleString('ru-RU');
      status.textContent=`Аккаунты: ${data.uniqueAccounts.toLocaleString('ru-RU')} · Гостевые сеансы: ${data.guestSessions.toLocaleString('ru-RU')}. Учёт с ${new Date(data.startedAt).toLocaleDateString('ru-RU')}.`;
    }catch(e){if(current===generation&&visible()&&e.name!=='AbortError'){status.textContent='';error.textContent='Не удалось загрузить статистику конвертера. Попробуйте обновить.';error.hidden=false;}}
    finally{if(current===generation){refresh.disabled=false;controller=null;}}
  }
  refresh.addEventListener('click',()=>void open());
  return {open,close};
}
