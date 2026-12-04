import {LEGAL_VERSION} from './legal-version.js';

export class RegistrationLegal {
  constructor(form,onConsentChange){
    this.section=document.createElement('fieldset');this.section.id='auth-legal';this.section.hidden=true;
    this.section.innerHTML='<legend>Документы сервиса</legend><label class="legal-check"><input id="auth-terms" type="checkbox" disabled><span>Принимаю <a href="./terms.html" target="_blank" rel="noopener noreferrer">условия использования</a>.</span></label><label class="legal-check"><input id="auth-consent" type="checkbox" disabled><span>Даю <a href="./consent.html" target="_blank" rel="noopener noreferrer">согласие на обработку персональных данных</a>.</span></label><p class="legal-hint">О порядке обработки — в <a href="./privacy.html" target="_blank" rel="noopener noreferrer">политике конфиденциальности</a>. После отметки согласия загрузится проверка Yandex SmartCaptcha.</p>';
    form.insertBefore(this.section,document.getElementById('auth-captcha'));
    this.terms=this.section.querySelector('#auth-terms');this.consent=this.section.querySelector('#auth-consent');
    this.consent.addEventListener('change',()=>onConsentChange(this.consent.checked));
  }
  setActive(active){this.section.hidden=!active;for(const input of [this.terms,this.consent]){input.checked=false;input.disabled=!active;input.required=active;}}
  payload(){
    if(!this.terms.checked)throw Error('Примите условия использования.');
    if(!this.consent.checked)throw Error('Подтвердите согласие на обработку персональных данных.');
    return {termsAccepted:true,personalDataConsent:true,legalVersion:LEGAL_VERSION};
  }
}
