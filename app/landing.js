import './presence.js';
// Preserve every existing model/share URL while keeping the public home lightweight.
export function appLocation(hash,search='') {
  return /^#(?:library|login|register|admin|model\/[a-f0-9-]{36}|share\/[a-f0-9]{64})$/.test(hash) ? './app.html'+search+hash : null;
}
export function connectLandingAccount(header, getSession = () => fetch('/api/session', {credentials:'same-origin', cache:'no-store'})) {
  const link = header?.querySelector('[data-library-link]');
  if (!link) return;
  const desktop = link.querySelector('.desktop-label'), mobile = link.querySelector('.mobile-label');
  const guestLinks = header.querySelectorAll('[data-guest-link]');
  const doc = header.ownerDocument, win = doc.defaultView;
  let generation = 0;

  function render(state) {
    for (const item of guestLinks) item.hidden = state !== 'guest';
    desktop.textContent = state === 'member' ? 'Моя библиотека' : 'Открыть сервис';
    mobile.textContent = state === 'guest' ? 'Войти' : desktop.textContent;
  }
  function reset() {
    generation++;
    render('unknown');
  }
  async function refresh() {
    if (doc.hidden) return;
    const request = ++generation;
    try {
      const response = await getSession();
      if (!response.ok) throw Error();
      const {user} = await response.json();
      if (request === generation) render(user === null ? 'guest' : user?.id ? 'member' : 'unknown');
    } catch {
      if (request === generation) render('unknown');
    }
  }
  doc.addEventListener('visibilitychange', () => doc.hidden ? reset() : refresh());
  win.addEventListener('pagehide', reset);
  win.addEventListener('pageshow', event => { if (event.persisted) void refresh(); });
  win.addEventListener('focus', refresh);
  void refresh();
}
export async function connectSubscriptionLink(link, getConfig = () => fetch('/api/auth-config',{cache:'no-store'})) {
  if(!link)return;
  try {
    const response=await getConfig();
    if(!response.ok || (await response.json())?.serviceBilling!==true)return;
    link.href='./subscription.html';
    link.firstChild.textContent='Выбрать срок подписки ';
  } catch { /* The public terms remain accessible while billing is unavailable. */ }
}
if(typeof document!=='undefined'){
  void connectSubscriptionLink(document.querySelector('[data-subscription-link]'));
  const route=()=>{const target=appLocation(location.hash,location.search);if(target)location.replace(target);};
  route();window.addEventListener('hashchange',route);
  if (!appLocation(location.hash, location.search)) connectLandingAccount(document.querySelector('.site-header'));
  const video=document.querySelector('#demo-video'),playback=document.querySelector('#demo-playback');
  if(video&&playback){
    // Play the tour 60% faster; labels continue to follow media time.
    video.defaultPlaybackRate=1.6;video.playbackRate=1.6;
    const motion=matchMedia('(prefers-reduced-motion: reduce)'),card=video.closest('.demo');
    const caption=document.querySelector('#demo-caption'),step=document.querySelector('#demo-step');
    const captions=['Рассмотрите со всех сторон','Загляните внутрь: рентген','Найдите каждое крепление','Разберите на детали'];
    let inView=false,requested=false,manualPause=false,manualPlay=false,failed=false;
    const paint=()=>{
      const paused=video.paused;
      playback.classList.toggle('is-paused',paused);
      playback.setAttribute('aria-label',paused?'Запустить анимацию':'Приостановить анимацию');
      const t=video.currentTime,index=t<4.5?0:t<9.2?1:t<13.5?2:t<19.5?3:0;
      caption.textContent=captions[index];step.textContent=`0${index+1} / 04`;
    };
    const sync=()=>{
      const shouldPlay=inView&&!document.hidden&&!manualPause&&!failed&&(!motion.matches||manualPlay);
      if(!shouldPlay){video.pause();return;}
      if(!requested){video.querySelectorAll('source').forEach(source=>source.src=source.dataset.src);video.muted=true;video.load();requested=true;}
      video.play().catch(error=>{if(error.name==='AbortError'||!video.paused||!inView||document.hidden)return;manualPause=true;paint();});
    };
    playback.hidden=false;paint();
    playback.addEventListener('click',()=>{manualPause=!video.paused;manualPlay=!manualPause;sync();});
    video.addEventListener('playing',()=>{card.classList.add('demo-is-playing');paint();});
    for(const event of ['pause','timeupdate'])video.addEventListener(event,paint);
    video.addEventListener('error',()=>{failed=true;card.classList.remove('demo-is-playing');playback.hidden=true;caption.textContent=captions[0];step.textContent='01 / 04';});
    document.addEventListener('visibilitychange',sync);
    motion.addEventListener('change',()=>{manualPlay=false;sync();});
    if('IntersectionObserver' in window){new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:.1}).observe(card);}
    else{inView=true;sync();}
  }
  const menu=document.querySelector('#mobile-navigation');
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{if(a.getAttribute('aria-disabled')!=='true')menu.open=false;}));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}});
  const screenshotDialog=document.querySelector('#screenshot-dialog');
  if(screenshotDialog&&typeof screenshotDialog.showModal==='function'){
    const fullImage=screenshotDialog.querySelector('#screenshot-full');
    const sizeButton=screenshotDialog.querySelector('#screenshot-size'),scroll=screenshotDialog.querySelector('#screenshot-scroll');
    const fitScreenshot=()=>{scroll.classList.remove('screenshot-native-size');sizeButton.setAttribute('aria-pressed','false');sizeButton.textContent='Масштаб 100%';scroll.scrollTo(0,0);};
    document.querySelectorAll('[data-screenshot]').forEach(link=>link.addEventListener('click',event=>{
      if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      fullImage.src=link.href;fullImage.alt=link.querySelector('img').alt;
      screenshotDialog.querySelector('#screenshot-title').textContent=link.dataset.caption;
      fitScreenshot();
      screenshotDialog.showModal();document.body.classList.add('screenshot-is-open');
    }));
    screenshotDialog.addEventListener('close',()=>document.body.classList.remove('screenshot-is-open'));
    sizeButton.addEventListener('click',()=>{if(scroll.classList.contains('screenshot-native-size'))fitScreenshot();else{scroll.classList.add('screenshot-native-size');sizeButton.setAttribute('aria-pressed','true');sizeButton.textContent='Вписать';}});
    screenshotDialog.addEventListener('click',event=>{if(event.target===screenshotDialog){const r=screenshotDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)screenshotDialog.close();}});
  }
}
