import {createARModel,arChoices,AR_LIMITS} from './ar-model.js';
import {ARAdjustments} from './ar-controls.js';

const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
function deadline(promise,ms,message){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})]).finally(()=>clearTimeout(timer));}
export class ARViewer {
  constructor(context){
    this.context=context;this.serial=0;this.url=null;this.viewer=null;this.ready=false;
    this.dialog=document.getElementById('ar-dialog');
    this.scope=document.getElementById('ar-scope');this.host=document.getElementById('ar-preview');
    this.status=document.getElementById('ar-status');this.launch=document.getElementById('ar-launch');
    this.error=document.getElementById('ar-error');this.retry=document.getElementById('ar-retry');
    document.getElementById('ar-open').addEventListener('click',()=>this.open());
    document.getElementById('ar-close').addEventListener('click',()=>this.dialog.close());
    this.dialog.addEventListener('close',()=>this.clear());
    this.scope.addEventListener('change',()=>this.prepare());this.retry.addEventListener('click',()=>this.prepare());
    this.launch.addEventListener('click',()=>this.activate());
  }
  open(){
    const context=this.context();if(!context)return;
    this.choices=arChoices(context.model.root,context);
    this.scope.replaceChildren(new Option('Всё изделие','all'),...this.choices.map((b,i)=>new Option(b.path,String(i))));
    document.getElementById('ar-model-title').textContent=context.title||document.getElementById('model-title')?.textContent||'Мебель';
    this.dialog.showModal();this.prepare();
  }
  release(){
    this.launching=false;
    this.adjustments?.dispose();this.adjustments=null;
    clearInterval(this.capabilityTimer);this.capabilityTimer=null;
    this.viewer?.remove();this.viewer=null;this.host.replaceChildren();
    if(this.url)URL.revokeObjectURL(this.url);this.url=null;this.ready=false;this.launch.disabled=true;
  }
  clear(){++this.serial;this.release();this.scope.disabled=false;this.host.removeAttribute('aria-busy');}
  reset(){if(this.dialog.open)this.dialog.close();this.clear();}
  async prepare(){
    const serial=++this.serial,context=this.context();this.release();
    this.error.hidden=true;this.retry.hidden=true;this.scope.disabled=true;this.host.setAttribute('aria-busy','true');
    this.status.textContent='Подготавливаем мебель для просмотра…';document.getElementById('ar-size').textContent='';
    document.getElementById('ar-motion-note').textContent='';document.getElementById('ar-material-note').textContent='';
    let prepared;
    const active=()=>serial===this.serial&&this.dialog.open&&context?.model===this.context()?.model;
    try{
      if(!context)throw Error('Откройте модель повторно.');
      if(context.model.texturePending?.size)throw Error('Не все текстуры загрузились. Дождитесь загрузки материалов и нажмите «Повторить».');
      const modules=await deadline(Promise.all([import('./vendor/model-viewer.min.js'),import('./vendor/GLTFExporter.js')]),30000,'Не удалось загрузить просмотрщик. Проверьте соединение и повторите.');
      if(!active())return;
      customElements.get('model-viewer').modelCacheSize=0;
      await nextPaint();if(!active())return;
      const scope=this.scope.value==='all'?context.model.root:this.choices[Number(this.scope.value)]?.node;
      if(!scope)throw Error('Выберите блок изделия.');
      prepared=createARModel(context.model.root,{...context,scope});
      const size=[...prepared.size].map(n=>Math.round(n*1000).toLocaleString('ru-RU')).join(' × ');
      this.status.textContent='Сохраняем форму, размеры и текстуры…';await nextPaint();
      if(!active())return;
      const bytes=await deadline(new modules[1].GLTFExporter().parseAsync(prepared.root,{binary:true,onlyVisible:true,maxTextureSize:AR_LIMITS.textureSide,animations:prepared.animations}),90000,'Подготовка заняла слишком много времени. Выберите отдельный блок.');
      if(!active())return;
      if(bytes.byteLength>AR_LIMITS.bytes)throw Error('Модель для AR получилась слишком большой. Выберите отдельный блок.');
      this.url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
      const viewer=document.createElement('model-viewer');this.viewer=viewer;
      for(const [name,value] of Object.entries({ar:'','ar-modes':'webxr quick-look','ar-scale':'fixed','ar-placement':'floor','camera-controls':'','touch-action':'pan-y','shadow-intensity':'1','loading':'eager','reveal':'auto',alt:'Мебель в собранном положении для просмотра в комнате'}))viewer.setAttribute(name,value);
      for(const [name,value] of Object.entries({'xr-environment':'','environment-image':'./environments/furniture-studio.hdr','tone-mapping':'neutral',exposure:'1.15','shadow-softness':'.8','ar-usdz-max-texture-size':'2048','animation-crossfade-duration':'0'}))viewer.setAttribute(name,value);
      viewer.setAttribute('camera-orbit','35deg 70deg auto');
      // Suppress the library's second AR button; our labelled button below
      // reports support/errors and preserves the required click gesture.
      const hiddenButton=document.createElement('span');hiddenButton.slot='ar-button';hiddenButton.hidden=true;viewer.append(hiddenButton);
      const prompt=document.createElement('p');prompt.className='ar-placement-prompt';prompt.textContent='Наведите камеру на пол и немного перемещайте телефон.';viewer.append(prompt);
      viewer.addEventListener('ar-status',event=>{
        if(!active())return;
        if(event.detail.status==='failed')this.showError('Не удалось запустить AR. Проверьте разрешение камеры и откройте проект в Safari на iPhone или Chrome на Android.');
        if(event.detail.status==='object-placed')prompt.textContent='Мебель установлена в масштабе 1:1. Перемещайте и поворачивайте её на полу.';
      });
      viewer.addEventListener('ar-tracking',event=>{if(event.detail.status==='not-tracking')prompt.textContent='Камера потеряла поверхность. Наведите телефон на освещённый участок пола.';});
      const loaded=new Promise((resolve,reject)=>{viewer.addEventListener('load',resolve,{once:true});viewer.addEventListener('error',()=>reject(Error('Не удалось показать AR-модель. Попробуйте отдельный блок.')),{once:true});});
      viewer.src=this.url;this.host.append(viewer);this.status.textContent='Открываем предпросмотр…';
      await deadline(loaded,45000,'Предпросмотр не загрузился. Повторите или выберите другой блок.');
      if(!active())return;
      const nativeIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
      this.adjustments=new ARAdjustments(viewer,{animatedBlocks:prepared.animatedBlocks,nativeIOS,host:document.getElementById('ar-adjustments')});
      document.getElementById('ar-motion-note').textContent=nativeIOS?'Выберите положение дверей здесь — iPhone откроет мебель в этом положении. Для изменения закройте камеру и снова откройте примерку. Освещением в AR управляет iPhone.':'Двери и ящики можно открывать здесь и кнопками поверх камеры в браузерном AR. Свет комнаты учитывается, если телефон поддерживает его оценку.';
      document.getElementById('ar-material-note').textContent=prepared.texturedMaterials?'Текстуры сохранены с их направлением и масштабом.':context.readOnly?'В этой модели используются однотонные материалы.':'В этой модели используются однотонные материалы. Для древесного рисунка сначала назначьте текстуры в настройках материалов.';
      this.ready=true;document.getElementById('ar-size').textContent=`${size} мм · масштаб 1:1`;
      const support=()=>{if(!active()||!this.ready||this.launching)return;
        this.launch.disabled=!viewer.canActivateAR;
        const policy=document.permissionsPolicy||document.featurePolicy;
        const blocked=context.embedded&&policy?.allowsFeature?.('xr-spatial-tracking')===false;
        this.status.textContent=viewer.canActivateAR?'Готово. Нажмите «Открыть камеру» и укажите место на полу.':blocked?'Страница ограничивает запуск AR. Нажмите «Открыть примерку отдельно» ниже.':!isSecureContext?'Для камеры откройте проект на https://mebelview.ru.':'AR недоступен в этом браузере или на устройстве. На телефоне откройте проект в Safari (iPhone) или Chrome (Android с поддержкой AR).';
      };
      support();this.capabilityTimer=setInterval(support,500);
    }catch(error){if(active()){this.release();this.status.textContent='Подготовка не завершена.';this.showError(error.message);this.retry.hidden=false;}}
    finally{prepared?.dispose();if(active()){this.scope.disabled=false;this.host.removeAttribute('aria-busy');}}
  }
  showError(message){this.error.textContent=message;this.error.hidden=false;}
  async activate(){
    const viewer=this.viewer,serial=this.serial;if(!this.ready||!viewer?.canActivateAR||this.launching)return;
    this.launching=true;this.error.hidden=true;this.launch.disabled=true;this.status.textContent='Открываем камеру…';
    this.adjustments?.freeze();
    try{await viewer.activateAR();}catch{if(this.dialog.open&&this.serial===serial)this.showError('Не удалось открыть AR. Разрешите доступ к камере и попробуйте ещё раз.');}
    finally{if(this.viewer===viewer&&this.serial===serial){this.adjustments?.unlock();this.launching=false;this.launch.disabled=!viewer.canActivateAR;}}
  }
}
