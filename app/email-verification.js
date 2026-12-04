export class EmailVerification {
  constructor({api,complete,back}) {
    this.api=api;this.complete=complete;this.back=back;this.active=false;this.generation=0;this.busy=false;
    this.panel=document.createElement('section');this.panel.id='email-verification';this.panel.hidden=true;
    this.panel.innerHTML='<h2>Подтвердите почту</h2><p>Код для регистрации придёт на <strong id="verification-email"></strong>.</p><form id="verification-form"><div class="form-field"><label for="verification-code">Код из письма</label><input id="verification-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6" required aria-describedby="verification-help"><span id="verification-help">Шесть цифр. Код действует 10 минут.</span></div><p id="verification-error" class="form-error" role="alert" hidden></p><button id="verification-submit" class="button primary" type="submit">Подтвердить почту</button></form><p id="verification-delivery" role="status" aria-live="polite"></p><button id="verification-resend" type="button" class="button secondary">Отправить код ещё раз</button><button id="verification-back" type="button" class="button subtle">Изменить почту или данные</button>';
    document.getElementById('auth-card').append(this.panel);
    this.el=id=>this.panel.querySelector('#verification-'+id);
    this.el('form').onsubmit=event=>{event.preventDefault();this.run(async()=>{
      const result=await api('/api/registration/verify',{method:'POST',data:{code:this.el('code').value.trim()}});
      this.hide();await complete(result.user);
    });};
    this.el('resend').onclick=()=>this.run(async()=>{
      const result=await api('/api/registration/resend',{method:'POST',data:{}});
      this.registration=result.registration;this.refreshFailed=false;this.el('code').value='';this.render();this.el('code').focus();
    });
    this.el('back').onclick=()=>this.run(async()=>{
      await api('/api/registration/cancel',{method:'POST',data:{}});this.hide();back();
    });
  }
  async run(action) {
    if(this.busy)return;
    this.cancelRefresh();
    this.busy=true;this.el('error').hidden=true;this.render();
    try{await action();}catch(e){this.el('error').textContent=e.message==='Failed to fetch'?'Нет связи с сервером. Повторите попытку.':e.message;this.el('error').hidden=false;}
    finally{this.busy=false;if(this.active)this.render();}
  }
  show(registration) {
    this.cancelRefresh();this.refreshFailed=false;
    if(!this.active){
      this.original=[...document.querySelectorAll('#auth-form,#auth-title,#auth-description,#auth-startup,#auth-card>.auth-tabs,#auth-card>.auth-switch,#auth-card>.auth-guide,#auth-forgot-wrap')].map(el=>({el,hidden:el.hidden}));
      for(const {el} of this.original)el.hidden=true;
    }
    this.registration=registration;this.active=true;this.panel.hidden=false;this.el('error').hidden=true;this.el('code').value='';
    history.replaceState(null,'','#verify-email');this.render();this.el('code').focus();
    clearInterval(this.timer);this.timer=setInterval(()=>{this.render();},1000);
    clearInterval(this.poll);this.poll=setInterval(()=>this.refresh(),5000);
  }
  async refresh() {
    if(!this.active||this.busy||this.refreshController||document.hidden)return;
    const generation=this.generation,controller=new AbortController();this.refreshController=controller;
    const timeout=setTimeout(()=>controller.abort(),10000);
    try{const data=await this.api('/api/registration',{signal:controller.signal});if(generation===this.generation&&this.active){
      this.refreshFailed=false;
      if(data.registration){this.registration=data.registration;this.render();}
      else{this.el('delivery').textContent='Регистрация завершена или устарела. Вернитесь к форме регистрации или войдите в аккаунт.';this.el('submit').disabled=true;this.el('resend').disabled=true;clearInterval(this.poll);clearInterval(this.timer);}
    }}catch{if(generation===this.generation&&this.active){this.refreshFailed=true;this.render();}}
    finally{clearTimeout(timeout);if(this.refreshController===controller)this.refreshController=null;}
  }
  cancelRefresh() {
    this.generation++;this.refreshController?.abort();this.refreshController=null;
  }
  render() {
    if(!this.active)return;
    const r=this.registration,seconds=Math.max(0,Math.ceil((r.resendAt-Date.now())/1000));
    this.el('email').textContent=r.email;
    this.el('submit').disabled=this.busy||r.locked;this.el('back').disabled=this.busy;
    this.el('resend').disabled=this.busy||seconds>0||r.locked;
    this.el('resend').textContent=seconds?`Отправить снова через ${seconds} с`:'Отправить код ещё раз';
    this.el('delivery').textContent=r.locked?'Слишком много неверных кодов. Начните регистрацию заново.':r.expiresAt<=Date.now()?(r.deliveryDelayed||r.delivery==='expired'?'Не удалось отправить письмо до истечения срока действия кода. Попробуйте запросить новый код позже.':'Срок действия кода истёк. Запросите новый.'):this.refreshFailed?'Не удалось проверить отправку письма. Проверим снова автоматически.':r.delivery==='sent'?'Письмо отправлено. Если его нет, проверьте папку «Спам» и правильность почты.':['failed','cancelled','expired'].includes(r.delivery)?'Не удалось отправить код. Запросите письмо ещё раз или попробуйте позже.':r.deliveryDelayed?'Отправка письма задерживается: почтовый сервис Яндекса временно недоступен. Мы повторяем отправку автоматически.':'Отправляем письмо. Обычно это занимает несколько секунд.';
  }
  hide() {
    this.active=false;this.cancelRefresh();clearInterval(this.timer);clearInterval(this.poll);this.panel.hidden=true;this.el('code').value='';
    for(const {el,hidden} of this.original||[])el.hidden=hidden;
    this.original=null;
  }
}
