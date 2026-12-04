import {withRequestTimeout} from './request-abort.js';

let scriptPromise;
function loadScript() {
  if(window.smartCaptcha)return Promise.resolve(window.smartCaptcha);
  if(scriptPromise)return scriptPromise;
  scriptPromise=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const fail=()=>{clearTimeout(timer);script.remove();reject(new Error('Не удалось загрузить капчу. Проверьте подключение и повторите попытку.'));};
    const timer=setTimeout(fail,12000);
    window.bazisCaptchaLoaded=()=>{if(!window.smartCaptcha)return;clearTimeout(timer);resolve(window.smartCaptcha);};
    script.src='https://smartcaptcha.cloud.yandex.ru/captcha.js?render=onload&onload=bazisCaptchaLoaded';
    script.async=true;script.onerror=fail;document.head.append(script);
  }).catch(error=>{scriptPromise=null;throw error;});
  return scriptPromise;
}

export class AuthCaptcha {
  constructor(form) {
    this.active=false;this.ready=false;this.generation=0;this.widget=null;this.config=null;this.token='';
    this.section=document.createElement('div');this.section.id='auth-captcha';this.section.hidden=true;
    this.section.innerHTML='<div id="auth-captcha-widget" aria-label="Проверка капчи"></div><p id="auth-captcha-status" role="status" aria-live="polite"></p><button id="auth-captcha-retry" class="button secondary" type="button" hidden>Загрузить капчу снова</button><p class="control-hint">Защита входа и регистрации — Yandex SmartCaptcha. <a href="./privacy.html" target="_blank" rel="noopener noreferrer">Как обрабатываются данные</a></p>';
    form.insertBefore(this.section,document.getElementById('auth-error'));
    this.container=this.section.querySelector('#auth-captcha-widget');this.status=this.section.querySelector('#auth-captcha-status');this.retry=this.section.querySelector('#auth-captcha-retry');
    this.retry.onclick=()=>this.setActive(true,true);
  }
  destroy() {
    if(this.widget!==null)window.smartCaptcha?.destroy(this.widget);
    this.widget=null;this.token='';this.ready=false;this.container.replaceChildren();
  }
  message(text,error=false) {this.status.textContent=text;this.status.classList.toggle('form-error',error);this.retry.hidden=!error;}
  async setActive(active,force=false) {
    if(this.active===active&&!force)return;
    const generation=++this.generation;this.active=active;this.destroy();this.section.hidden=!active;
    if(!active)return;
    this.message('Загружаем проверку…');
    try {
      if(!this.config){
        const {captcha}=await withRequestTimeout(null,10000,async signal=>{
          const response=await fetch('/api/auth-config',{credentials:'same-origin',cache:'no-store',signal});
          if(!response.ok)throw Error();
          return response.json();
        });
        if(typeof captcha?.enabled!=='boolean'||(captcha.enabled&&!captcha.siteKey))throw Error();
        this.config=captcha;
      }
      if(generation!==this.generation)return;
      if(!this.config.enabled){this.section.hidden=true;this.ready=true;return;}
      const api=await loadScript();
      if(generation!==this.generation)return;
      this.widget=api.render(this.container,{sitekey:this.config.siteKey,hl:'ru',callback:token=>{
        if(generation!==this.generation)return;
        this.token=token||'';this.message(token?'Проверка пройдена.':'Подтвердите, что вы не робот.');
      }});
      api.subscribe(this.widget,'token-expired',()=>{if(generation!==this.generation)return;this.token='';this.message('Проверка устарела. Пройдите капчу ещё раз.');});
      for(const event of ['network-error','javascript-error'])api.subscribe(this.widget,event,()=>{
        if(generation!==this.generation)return;
        this.token='';this.ready=false;this.message('Не удалось выполнить проверку. Загрузите капчу снова.',true);
      });
      this.ready=true;this.message('Подтвердите, что вы не робот.');
    } catch {if(generation===this.generation)this.message('Не удалось загрузить капчу. Проверьте подключение и повторите попытку.',true);}
  }
  getToken() {
    if(!this.ready)throw new Error('Дождитесь загрузки капчи или загрузите её снова.');
    if(!this.config.enabled)return '';
    // Events clear stale or invalid tokens; getResponse alone is insufficient
    // after a critical widget error.
    if(!this.token)throw new Error('Пройдите проверку капчи.');
    return this.token;
  }
  reset() {
    this.token='';
    if(this.widget!==null&&this.ready){window.smartCaptcha.reset(this.widget);this.message('Подтвердите, что вы не робот.');}
  }
}
