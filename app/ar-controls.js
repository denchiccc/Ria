// Controls use only public model-viewer APIs, shared between preview and WebXR.
export class ARAdjustments {
  constructor(viewer,{animatedBlocks=0,nativeIOS=false,host}){
    this.viewer=viewer;this.amount=0;this.exposure=1.15;this.frames=0;this.controls=[];
    this.main=this.create(false,animatedBlocks,nativeIOS);host.append(this.main);
    this.overlay=this.create(true,animatedBlocks,false);viewer.append(this.overlay);
    this.setAmount(0);this.sync();
  }
  create(overlay,count,nativeIOS){
    const section=document.createElement('section');section.className=overlay?'ar-live-controls':'ar-adjustments';
    section.setAttribute('aria-label',overlay?'Управление мебелью в AR':'Положение мебели и свет');
    section.addEventListener('beforexrselect',e=>e.preventDefault());
    const controls={};
    if(count){
      const label=document.createElement('label');label.textContent='Дверцы и ящики';
      const row=document.createElement('div');row.className='ar-door-buttons';
      for(const [name,value] of [['Закрыть',0],['Открыть',1]]){const b=document.createElement('button');b.type='button';b.className='button secondary';b.textContent=name;b.onclick=()=>this.move(value);row.append(b);controls[value?'open':'close']=b;}
      const range=document.createElement('input');range.type='range';range.min='0';range.max='100';range.step='1';range.setAttribute('aria-label','Открывание дверей и ящиков');
      range.oninput=()=>{cancelAnimationFrame(this.frames);this.setAmount(Number(range.value)/100);};
      const output=document.createElement('output');output.className='ar-opening-value';label.append(output);label.append(range);controls.range=range;controls.output=output;section.append(label,row);
    }else if(!overlay){const p=document.createElement('p');p.className='ar-note';p.textContent='В выбранном изделии нет блоков с настроенной анимацией.';section.append(p);}
    if(!nativeIOS){
      const label=document.createElement('label');label.className='ar-light-control';label.textContent='Яркость освещения';
      const range=document.createElement('input');range.type='range';range.min='75';range.max='175';range.step='5';range.setAttribute('aria-label','Яркость освещения');
      range.oninput=()=>{this.exposure=Number(range.value)/100;this.viewer.exposure=this.exposure;this.sync();};label.append(range);controls.light=range;section.append(label);
    }
    this.controls.push(controls);return section;
  }
  setAmount(amount){
    this.amount=Math.max(0,Math.min(1,amount));
    if(this.viewer.availableAnimations.length){
      // Re-enable a clamped action before seeking backwards from its final frame.
      this.viewer.timeScale=1;this.viewer.play({repetitions:1});this.viewer.currentTime=this.viewer.duration*this.amount;this.viewer.pause();
    }
    this.sync();
  }
  move(target){
    cancelAnimationFrame(this.frames);const from=this.amount;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){this.setAmount(target);return;}
    const start=performance.now(),duration=Math.max(150,Math.min(1500,this.viewer.duration*1000)*Math.abs(target-from));
    const tick=time=>{const t=Math.min(1,(time-start)/duration);this.setAmount(from+(target-from)*t);if(t<1)this.frames=requestAnimationFrame(tick);};
    this.frames=requestAnimationFrame(tick);
  }
  sync(){for(const c of this.controls){if(c.range){c.range.value=String(Math.round(this.amount*100));c.output.value=` ${Math.round(this.amount*100)}%`;c.open.disabled=this.amount>=1;c.close.disabled=this.amount<=0;}if(c.light)c.light.value=String(this.exposure*100);}}
  freeze(){cancelAnimationFrame(this.frames);this.main.inert=true;}
  unlock(){this.main.inert=false;}
  dispose(){cancelAnimationFrame(this.frames);this.main.remove();this.overlay.remove();this.controls=[];}
}
