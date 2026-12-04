import {installBazisPublish} from './bazis-publish-ui.js?v=20261203-upload-script';
import {purchaseAttempts,checkoutTarget} from './payment-client.js';
import {moscowDate} from './service-access-ui.js';
export {purchaseAttempts,checkoutTarget} from './payment-client.js';
const base = '/api/service-billing';
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const rubles = new Intl.NumberFormat('ru-RU', {style:'currency',currency:'RUB',maximumFractionDigits:2,minimumFractionDigits:0});

async function request(path, payload) {
  const response = await fetch(base+path, {
    method:payload ? 'POST' : 'GET', credentials:'same-origin', cache:'no-store',
    headers:payload ? {'Content-Type':'application/json','X-Requested-With':'BazisView'} : {},
    body:payload ? JSON.stringify(payload) : undefined,
    signal:AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Object.assign(new Error(),{status:response.status});
  return response.json();
}

function showShop() {
  const list = document.getElementById('script-products');
  const uploadCard = document.getElementById('bazis-publish-card');
  installBazisPublish();
  const intro = document.getElementById('shop-intro');
  const catalogDescription = intro.textContent;
  const status = document.getElementById('shop-status');
  const refresh = document.getElementById('shop-refresh');
  const signin = document.getElementById('shop-signin');
  let storage;
  try { storage = sessionStorage; } catch {}
  const attempts = purchaseAttempts(storage);
  let commerceEnabled = false;
  let activeOrder = new URLSearchParams(location.search).get('order');
  if (!activeOrder)try{activeOrder=storage?.getItem('mebelview.shop.return');}catch{}
  if (!uuid.test(activeOrder || '')) activeOrder = null;
  let scripts = [], scriptAccess = null, checkoutAvailable = false, buying = false, loading = false, returnTimer;
  let pollCount = 0, scriptAccessUntil = null, accessTimer;

  function message(text, {retry = false, login = false} = {}) {
    status.textContent = text;
    refresh.hidden = !retry;
    signin.hidden = !login;
  }

  function render() {
    const included = scriptAccess === 'annual' || scriptAccess === 'lifetime';
    if(scriptAccess === 'lifetime') {
      intro.textContent = 'У вас пожизненный доступ ко всем скриптам. Скачивайте их без доплаты. Новые скрипты будут доступны здесь сразу после публикации.';
    } else if(scriptAccess === 'annual') {
      intro.textContent = 'Весь каталог и новинки доступны без доплаты до '+moscowDate(scriptAccessUntil)+'. После окончания оплаченного года вы сможете скачивать скрипты, купленные отдельно.';
    } else {
      intro.textContent = catalogDescription;
    }
    const cards = scripts.map(script => {
      const li = document.createElement('li');
      const kind = document.createElement('p');
      kind.className = 'file-kind';
      const downloadable = script.owned || included;
      kind.textContent = script.owned ? 'Куплено' : included ? 'Включено в ваш доступ' : 'Разовая покупка';
      const title = document.createElement('h2');
      title.textContent = script.title;
      const price = document.createElement('p');
      price.className = 'price';
      price.textContent = rubles.format(script.priceKopecks/100);
      const action = document.createElement(downloadable ? 'a' : 'button');
      action.className = 'primary';
      if (downloadable) {
        action.href = base+'/scripts/'+encodeURIComponent(script.sku)+'/download';
        action.textContent = 'Скачать скрипт';
        if (scriptAccess === 'annual' && !script.owned) action.onclick = async event => {
          if (Date.now() < Date.parse(scriptAccessUntil)) return;
          event.preventDefault();
          try {
            await loadCatalog();
            if (scriptAccess || scripts.some(item => item.sku === script.sku && item.owned)) location.assign(action.href);
            else message('Срок доступа по годовой подписке истёк.');
          } catch (error) { handleError(error); }
        };
      } else {
        action.type = 'button';
        action.disabled = !checkoutAvailable;
        action.textContent = checkoutAvailable ? 'Купить за '+price.textContent : 'Оплата пока недоступна';
        action.addEventListener('click', () => buy(script));
      }
      const description=document.createElement('p');
      description.className='script-purpose';
      description.textContent={
        'bazis-grooves-selection':'Применяет настройки пазов к выбранным деталям модели.',
        'bazis-screenshot':'Помогает сохранить снимок модели в БАЗИС.',
        'bazis-delete-dimensions':'Удаляет размеры из модели БАЗИС.',
      }[script.sku]??'';
      li.append(kind,title);
      if(description.textContent)li.append(description);
      if (!downloadable) li.append(price);
      li.append(action);
      return li;
    });
    list.replaceChildren(uploadCard,...cards);
  }

  function handleError(error) {
    if (error.status === 401) {
      if(activeOrder)try{storage?.setItem('mebelview.shop.return',activeOrder);}catch{}
      scripts = []; scriptAccess = null; render();
      message('Для просмотра своих покупок войдите в аккаунт.',{login:true});
    } else {
      message('Не удалось получить ответ. Проверьте соединение и повторите попытку.',{retry:true});
    }
  }

  function rememberOrder(orderId) {
    activeOrder = orderId;
    pollCount = 0;
    const url = new URL(location.href);
    url.searchParams.set('order',orderId);
    history.replaceState(null,'',url);
  }

  async function buy(script) {
    if (!checkoutAvailable || buying || loading || script.owned || scriptAccess) return;
    buying = true;
    clearTimeout(returnTimer);
    list.querySelectorAll('li:not(#bazis-publish-card) button').forEach(button => { button.disabled = true; });
    message('Готовим заказ…');
    try {
      const {order} = await request('/orders',{
        kind:'script', sku:script.sku, idempotencyKey:attempts.key(script.sku),
      });
      if (!uuid.test(order?.orderId || '')) throw Error();
      attempts.identify(script.sku,order.orderId);
      rememberOrder(order.orderId);
      if (order.status === 'pending' && order.confirmationUrl) {
        const target = checkoutTarget(order.confirmationUrl);
        if (!target) throw Error();
        location.assign(target);
        return;
      }
      await load();
    } catch (error) {
      if (error.status === 409) await load();
      else handleError(error);
    } finally {
      buying = false;
      if (checkoutAvailable) list.querySelectorAll('li:not(#bazis-publish-card) button').forEach(button => { button.disabled = false; });
    }
  }

  async function loadCatalog() {
    const catalog = await request('/scripts');
    if (!Array.isArray(catalog.scripts)) throw Error();
    scripts = catalog.scripts;
    scriptAccess = ['annual','lifetime'].includes(catalog.scriptAccess) ? catalog.scriptAccess : null;
    scriptAccessUntil = catalog.scriptAccessUntil;
    clearTimeout(accessTimer);
    if (scriptAccess === 'annual') {
      const remaining = Date.parse(scriptAccessUntil) - Date.now();
      // Recheck with the server if the browser clock is ahead or the annual period was extended.
      accessTimer = setTimeout(load, remaining > 0 ? Math.min(remaining, 2_147_483_647) : 60_000);
    }
    checkoutAvailable = catalog.checkoutAvailable === true;
    render();
  }

  async function load() {
    if (loading) return;
    loading = true;
    refresh.disabled = true;
    list.querySelectorAll('li:not(#bazis-publish-card) button').forEach(button => { button.disabled = true; });
    clearTimeout(returnTimer);
    try {
      await loadCatalog();
      let order, unknownOrder = false;
      if (activeOrder && !scriptAccess) {
        try {
          ({order} = await request('/orders/'+activeOrder));
        } catch (error) {
          if (error.status !== 404) throw error;
          unknownOrder = true;
        }
      }
      if(activeOrder)try{storage?.removeItem('mebelview.shop.return');}catch{}
      if (order?.status === 'succeeded' && order.kind === 'script') {
        attempts.complete(order.sku,order.orderId);
        // Checking the payment may just have granted the single-script purchase.
        if (!scripts.some(script => script.sku === order.sku && script.owned)) await loadCatalog();
        const purchased = scripts.some(script => script.sku === order.sku && script.owned);
        message(purchased ? 'Оплата подтверждена. Ваш скрипт готов к скачиванию.' : 'Оплата подтверждена. Обновите каталог, чтобы проверить доступ к файлу.', {retry:!purchased});
      } else if (order?.status === 'canceled') {
        if (order.kind === 'script') attempts.complete(order.sku,order.orderId);
        message('Платёж отменён. При желании вы можете оформить заказ ещё раз.');
      } else if (order && ['creating','pending','waiting_for_capture'].includes(order.status)) {
        message('Ожидаем подтверждение платежа.', {retry:true});
        if (++pollCount <= 5) returnTimer = setTimeout(load, 3500);
      } else if (unknownOrder) message('Заказ не найден в вашем аккаунте.');
      else if (!scripts.length) message('Скрипты появятся здесь после добавления в каталог.');
      else if (!checkoutAvailable && !scriptAccess) message('Каталог открыт для просмотра. Новые покупки пока выключены.');
      else message('');
    } catch (error) {
      if (error.status === 404) {
        scripts = []; scriptAccess = null; render();
        message('Каталог сейчас недоступен.');
      } else handleError(error);
    } finally {
      loading = false;
      refresh.disabled = false;
      if (checkoutAvailable && !buying) list.querySelectorAll('li:not(#bazis-publish-card) button').forEach(button => { button.disabled = false; });
    }
  }

  async function configureShop(){
    try {
      const response=await fetch('/api/auth-config',{cache:'no-store',signal:AbortSignal.timeout(20000)});
      if(!response.ok)throw Error();
      const config=await response.json();
      commerceEnabled=config.scriptShop===true;
      intro.hidden=document.getElementById('shop-terms').hidden=!commerceEnabled;
      document.getElementById('shop-subscription').hidden=config.serviceBilling!==true;
      if(commerceEnabled)await load();
      else message('');
    } catch(error) { handleError(error); }
  }
  refresh.addEventListener('click', () => { pollCount = 0; void (commerceEnabled?load():configureShop()); });
  window.addEventListener('pageshow', event => { if(event.persisted&&commerceEnabled)load(); });
  window.addEventListener('pagehide', () => { clearTimeout(returnTimer); clearTimeout(accessTimer); });
  void configureShop();
}

if (typeof document !== 'undefined' && document.getElementById('script-products')) showShop();
