import {DOCUMENT_COVER_VIEWS,createDocumentCoverRenderer,orbitDocumentCoverView} from './document-cover.js';

const defaults=['iso','rear'];
const previewWidth=600,previewHeight=312;
const keyRotation={
  ArrowLeft:[1,0],
  ArrowRight:[-1,0],
  ArrowUp:[0,-1],
  ArrowDown:[0,1],
};
const isVector=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);
const isCamera=view=>isVector(view?.direction)&&isVector(view?.up)&&['perspective','orthographic'].includes(view.projection);
const validView=(view,index)=>typeof view==='string'&&Object.hasOwn(DOCUMENT_COVER_VIEWS,view)||isCamera(view)?view:defaults[index];

export class DocumentCoverSettings {
  constructor(parent,{report,defaults:defaultText,captureView,onSave}){
    const dialog=document.createElement('dialog');
    dialog.className='app-dialog documents-cover-dialog';
    dialog.setAttribute('aria-labelledby','documents-cover-title');
    const angle=(label,index)=>`<fieldset>
      <legend>${label}</legend>
      <label class="documents-field">Ракурс<select data-cover-angle="${index}"></select></label>
      <div class="documents-cover-preview"><canvas data-cover-image width="${previewWidth}" height="${previewHeight}" tabindex="0" aria-label="${label} модели" aria-describedby="documents-cover-orbit-hint" hidden></canvas></div>
      <button type="button" class="button secondary" data-cover-current="${index}">Взять текущий ракурс модели</button>
    </fieldset>`;
    dialog.innerHTML=`<h2 id="documents-cover-title">Титульный лист</h2>
      <label class="documents-field">Название<input data-cover-title maxlength="160"></label>
      <div class="documents-cover-angles">${angle('Первый вид',0)}${angle('Второй вид',1)}</div>
      <p class="documents-option-note" id="documents-cover-orbit-hint">Перетащите модель в превью или используйте стрелки, чтобы повернуть её.</p>
      <label class="documents-field">Компания<input data-cover-company maxlength="120" autocomplete="organization"></label>
      <p class="documents-option-note">Габариты модели добавятся на титульный лист автоматически.</p>
      <p class="documents-option-note" role="status" data-cover-status hidden>Готовим ракурсы…</p>
      <p class="form-error" role="alert" data-cover-error hidden></p>
      <div class="dialog-actions"><button type="button" class="button secondary" data-cover-cancel>Отмена</button><button type="button" class="button primary" data-cover-save>Готово</button></div>`;
    parent.append(dialog);
    this.dialog=dialog;
    this.report=report;
    this.defaultText=defaultText;
    this.title=dialog.querySelector('[data-cover-title]');
    this.company=dialog.querySelector('[data-cover-company]');
    this.error=dialog.querySelector('[data-cover-error]');
    this.status=dialog.querySelector('[data-cover-status]');
    this.angles=[...dialog.querySelectorAll('[data-cover-angle]')];
    this.canvases=[...dialog.querySelectorAll('[data-cover-image]')];
    this.pendingViews=new Set();
    this.previewFrame=null;
    this.previewRenderer=null;
    this.captureButtons=[...dialog.querySelectorAll('[data-cover-current]')];
    this.angles.forEach((select,index)=>{
      select.onchange=()=>{
        if(select.value==='custom')return;
        const wasCustom=isCamera(this.draftViews[index]);
        this.draftViews[index]=validView(select.value,index);
        if(wasCustom)this.renderChoices();
        this.queuePreview(index);
      };
      this.captureButtons[index].onclick=()=>{
        const view=captureView();
        if(!isCamera(view))return;
        this.draftViews[index]=view;
        this.renderChoices();
        this.queuePreview(index);
      };
    });
    this.canvases.forEach((canvas,index)=>this.bindOrbit(canvas,index));
    dialog.querySelector('[data-cover-cancel]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
      if(!dialog.open)this.disposePreview();
    });
    dialog.querySelector('[data-cover-save]').onclick=()=>{
      this.restore({title:this.title.value.trim(),company:this.company.value.trim(),views:this.draftViews});
      dialog.close();
      onSave();
    };
    this.restore();
  }

  restore(settings){
    this.saved={
      title:typeof settings?.title==='string'?settings.title.slice(0,160):'',
      company:typeof settings?.company==='string'?settings.company.slice(0,120):'',
      views:defaults.map((_,index)=>validView(settings?.views?.[index],index)),
    };
  }

  settings(){
    const {title,company,views}=this.saved, fallback=this.defaultText();
    return {title:title||fallback.title,company:company||fallback.company,views:views.slice()};
  }

  show(hasViewer){
    if(this.dialog.open||!this.report())return;
    const fallback=this.defaultText();
    this.title.value=this.saved.title;
    this.title.placeholder=fallback.title;
    this.company.value=this.saved.company;
    this.company.placeholder=fallback.company;
    this.disposePreview();
    this.draftViews=this.saved.views.slice();
    this.status.hidden=false;
    this.error.hidden=true;
    this.captureButtons.forEach(button=>{button.hidden=!hasViewer;});
    this.renderChoices();
    this.dialog.showModal();
    this.queuePreview(0,1);
  }

  renderChoices(){
    this.angles.forEach((select,index)=>{
      const view=this.draftViews[index];
      const options=Object.entries(DOCUMENT_COVER_VIEWS).map(([value,name])=>new Option(name,value));
      if(isCamera(view))options.push(new Option('Свободный ракурс','custom'));
      select.replaceChildren(...options);
      select.value=isCamera(view)?'custom':view;
    });
  }

  bindOrbit(canvas,index){
    let drag;
    const orbit=(yaw,elevation)=>{
      const view=this.draftViews[index];
      this.draftViews[index]=orbitDocumentCoverView(view,yaw,elevation);
      if(!isCamera(view))this.renderChoices();
      this.queuePreview(index);
    };
    canvas.addEventListener('pointerdown',event=>{
      if(drag||!event.isPrimary||event.button!==0)return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY};
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove',event=>{
      if(drag?.id!==event.pointerId)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      drag.x=event.clientX;
      drag.y=event.clientY;
      if(dx||dy)orbit(-dx*Math.PI/Math.max(1,canvas.clientWidth),dy*Math.PI/Math.max(1,canvas.clientHeight));
    });
    const stop=event=>{
      if(drag?.id!==event.pointerId)return;
      drag=null;
      canvas.classList.remove('is-dragging');
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,stop);
    canvas.addEventListener('keydown',event=>{
      if(!Object.hasOwn(keyRotation,event.key))return;
      event.preventDefault();
      const [x,y]=keyRotation[event.key];
      orbit(x*Math.PI/18,y*Math.PI/18);
    });
  }

  queuePreview(...indices){
    for(const index of indices)this.pendingViews.add(index);
    if(this.previewFrame===null)this.previewFrame=requestAnimationFrame(()=>this.drawPreviews());
  }

  drawPreviews(){
    this.previewFrame=null;
    if(!this.dialog.open)return;
    this.error.hidden=true;
    try{
      this.previewRenderer??=createDocumentCoverRenderer(this.report(),{width:previewWidth,height:previewHeight});
      if(!this.previewRenderer)return;
      for(const index of this.pendingViews){
        const canvas=this.canvases[index];
        const rendered=this.previewRenderer.draw(this.draftViews[index]);
        canvas.getContext('2d').drawImage(rendered,0,0);
        canvas.hidden=false;
      }
    }catch(error){
      this.error.textContent=error.message;
      this.error.hidden=false;
    }finally{
      this.pendingViews.clear();
      this.status.hidden=true;
    }
  }

  disposePreview(){
    if(this.previewFrame!==null)cancelAnimationFrame(this.previewFrame);
    this.previewFrame=null;
    this.pendingViews.clear();
    this.previewRenderer?.dispose();
    this.previewRenderer=null;
    for(const canvas of this.canvases)canvas.hidden=true;
  }
}
