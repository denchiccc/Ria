export class PasswordReset {
  constructor({api,back,complete,changed=()=>{}}) {
    this.api=api;this.back=back;this.complete=complete;this.changed=changed;
    this.active=false;this.busy=false;this.generation=0;
    this.panel=document.createElement('section');this.panel.id='password-reset';this.panel.hidden=true;
    this.panel.innerHTML=`<h2>Восстановление пароля</h2>
      <p id="reset-description">Укажите почту своего аккаунта. Код восстановления отправим через почтовый сервис Яндекса.</p>
      <form id="reset-email-form" method="post"><div class="form-field"><label for="reset-email">Электронная почта</label><input id="reset-email" name="email" type="email" autocomplete="username" maxlength="254" required></div><button id="reset-start" class="button primary" type="submit">Получить код</button></form>
      <form id="reset-password-form" method="post" hidden>
        <p id="reset-address" role="status" aria-live="polite"></p>
        <div class="form-field"><label for="reset-code">Код из письма</label><input id="reset-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6" required aria-describedby="reset-code-help"><span id="reset-code-help">Шесть цифр. Код действует 10 минут.</span></div>
        <div class="form-field"><label for="reset-password">Новый пароль</label><input id="reset-password" name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required aria-describedby="reset-password-help"><span id="reset-password-help">От 8 до 128 символов.</span></div>
        <div class="form-field"><label for="reset-confirm">Повторите новый пароль</label><input id="reset-confirm" name="confirmation" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></div>
        <button id="reset-complete" class="button primary" type="submit">Сохранить новый пароль</button>
      </form>
      <p id="reset-error" class="form-error" role="alert" hidden></p>
      <p id="reset-status" role="status" aria-live="polite"></p>
      <button id="reset-resend" class="button secondary" type="button" hidden>Отправить код ещё раз</button>
      <button id="reset-change-email" class="button subtle" type="button" hidden>Изменить почту</button>
      <button id="reset-back" class="button subtle" type="button">Вернуться ко входу</button>`;
    document.getElementById('auth-card').append(this.panel);
    this.el=id=>this.panel.querySelector('#reset-'+id);
    this.el('email-form').onsubmit=event=>{event.preventDefault();return this.run(async request=>{
      const result=await request('/api/password-reset/start',{email:this.el('email').value.trim()});
      this.reset=result.reset;this.el('code').value='';this.render();this.el('code').focus();
    });};
    this.el('password-form').onsubmit=event=>{
      event.preventDefault();
      if(this.busy)return;
      if(this.el('password').value!==this.el('confirm').value){this.error('Пароли не совпадают.');this.el('confirm').focus();return;}
      return this.run(async request=>{
        const password=this.el('password').value;this.clearPasswords();
        await request('/api/password-reset/complete',{code:this.el('code').value.trim(),password});
        const email=this.el('email').value;this.hide();await this.complete(email);
      });
    };
    this.el('resend').onclick=()=>this.run(async request=>{
      const result=await request('/api/password-reset/resend',{});this.reset=result.reset;
      this.el('code').value='';this.clearPasswords();this.render();this.el('code').focus();
    });
    this.el('change-email').onclick=()=>this.run(async request=>{
      await request('/api/password-reset/cancel',{});this.reset=null;this.el('code').value='';this.clearPasswords();this.render();this.el('email').focus();
    });
    this.el('back').onclick=()=>this.run(async request=>{
      if(this.reset)await request('/api/password-reset/cancel',{});
      this.hide();this.back();
    });
  }
  error(message){this.el('error').textContent=message;this.el('error').hidden=false;}
  clearPasswords(){this.el('password').value='';this.el('confirm').value='';}
  async run(action){
    if(this.busy||!this.active)return;
    this.generation++;
    const generation=this.generation,controller=new AbortController();this.controller=controller;
    this.busy=true;this.el('error').hidden=true;this.render();
    const timeout=setTimeout(()=>controller.abort(),20000);
    const request=async(path,data)=>{
      const result=await this.api(path,{method:'POST',data,signal:controller.signal});
      if(generation!==this.generation||!this.active)throw Object.assign(new Error('Stale recovery response'),{name:'AbortError'});
      return result;
    };
    try{await action(request);}
    catch(error){if(generation===this.generation&&this.active){
      this.error(error.name==='AbortError'?'Сервер не ответил вовремя. Проверьте соединение и повторите попытку.':error.message==='Failed to fetch'?'Нет связи с сервером. Повторите попытку.':error.message);
      if(this.reset&&error.name!=='AbortError')try{
        const current=await this.api('/api/password-reset',{signal:AbortSignal.timeout(5000)});
        if(generation===this.generation&&this.active)this.reset=current.reset;
      }catch{/* Keep the error and allow a later manual attempt when status is unavailable. */}
    }}
    finally{
      clearTimeout(timeout);
      if(this.controller===controller)this.controller=null;
      if(generation===this.generation){this.busy=false;if(this.active)this.render();}
    }
  }
  show(reset=null,email=''){
    this.generation++;this.controller?.abort();this.controller=null;this.busy=false;
    if(!this.active){
      this.original=[...document.querySelectorAll('#auth-form,#auth-title,#auth-description,#auth-startup,#auth-card>.auth-tabs,#auth-card>.auth-switch,#auth-card>.auth-guide,#auth-forgot-wrap')].map(el=>({el,hidden:el.hidden}));
      for(const {el}of this.original)el.hidden=true;
    }
    this.reset=reset;this.active=true;this.panel.hidden=false;this.el('error').hidden=true;
    this.el('email').value=email;this.el('code').value='';this.clearPasswords();
    history.replaceState(null,'','#forgot-password');document.title='Восстановление пароля — МЕБЕЛЬ VIEW';this.render();this.changed();
    this.el(reset?'code':'email').focus();
    clearInterval(this.timer);this.timer=setInterval(()=>this.render(),1000);
  }
  async restore(email=''){
    this.show(null,email);
    const generation=this.generation;
    try{
      const result=await this.api('/api/password-reset',{signal:AbortSignal.timeout(10000)});
      if(generation===this.generation&&this.active&&result.reset){this.reset=result.reset;this.render();this.el('code').focus();}
    }catch(error){if(generation===this.generation&&this.active)this.error(error.message==='Failed to fetch'?'Нет связи с сервером. Попробуйте ещё раз.':error.message);}
  }
  render(){
    if(!this.active)return;
    const r=this.reset,code=!!r,seconds=code?Math.max(0,Math.ceil((r.resendAt-Date.now())/1000)):0;
    this.el('email-form').hidden=code;this.el('password-form').hidden=!code;
    this.el('resend').hidden=!code;this.el('change-email').hidden=!code;
    for(const name of ['email','start','back','change-email'])this.el(name).disabled=this.busy;
    for(const name of ['code','password','confirm','complete'])this.el(name).disabled=this.busy||!!r?.locked||!!r?.codeLocked;
    this.el('start').textContent=this.busy&&!code?'Отправляем запрос…':'Получить код';
    this.el('complete').textContent=this.busy&&code?'Пожалуйста, подождите…':'Сохранить новый пароль';
    this.el('resend').disabled=this.busy||seconds>0||!!r?.locked;
    this.el('resend').textContent=seconds?`Отправить снова через ${seconds} с`:'Отправить код ещё раз';
    this.el('description').textContent=code?'Введите код из письма и задайте новый пароль. Библиотека и доступы к моделям сохранятся.':'Укажите почту своего аккаунта. Код восстановления отправим через почтовый сервис Яндекса.';
    this.el('address').textContent=code?`Если аккаунт с почтой ${r.emailMasked} существует, код отправится на этот адрес. Проверьте входящие и папку «Спам».`:'';
    this.el('status').textContent=!code?'':r.locked?'Слишком много неверных попыток. Попробуйте восстановить пароль позже.':r.codeLocked?'Слишком много неверных кодов. Запросите новый код.':r.expiresAt<=Date.now()?'Срок действия кода истёк. Запросите новый код.':'Повторное письмо отправляется только по вашей кнопке. После смены пароля потребуется войти заново на всех устройствах.';
  }
  hide(){
    this.active=false;this.generation++;this.controller?.abort();this.controller=null;this.busy=false;clearInterval(this.timer);
    this.panel.hidden=true;this.el('code').value='';this.clearPasswords();this.el('email').value='';this.reset=null;
    for(const {el,hidden}of this.original||[])el.hidden=hidden;
    this.original=null;this.changed();
  }
}
