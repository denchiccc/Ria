import {ModelAnimations} from './animation-data.js';
const $=id=>document.getElementById(id);
const mm=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1});
export class AnimationControls {
  constructor({invalidate,beforeChange,focus}) {
    this.invalidate=invalidate;this.beforeChange=beforeChange;this.focus=focus;this.controller=null;
    this.quickButton=document.createElement('button');this.quickButton.id='animation-quick-toggle';this.quickButton.className='icon-button animation-quick-toggle';this.quickButton.hidden=true;
    this.quickButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 3h18v18H3zM12 3v18M12 3l-6 3v12l6 3m0-18 6 3v12l-6 3"/><path d="M9 11v2m6-2v2"/></svg>';
    this.quickButton.onclick=()=>{if(!this.controller?.entries.length)return;$('animation-block').value='all';this.play(this.openTarget()?0:1);};
    document.querySelector('.zoom-tools').insertBefore(this.quickButton,$('part-numbers'));
    this.section=document.createElement('section');this.section.id='animation-controls';this.section.className='sidebar-section animation-controls';this.section.hidden=true;
    this.section.innerHTML='<h3>Анимация блоков</h3><label for="animation-block">Открывать</label><select id="animation-block"></select><p id="animation-info" class="control-hint"></p><div class="animation-buttons"><button id="animation-open" class="button secondary">Открыть</button><button id="animation-close" class="button secondary">Закрыть</button><button id="animation-pause" class="button secondary" disabled>Пауза</button></div><label class="explode-label" for="animation-position">Положение <output id="animation-value">0%</output></label><input id="animation-position" type="range" min="0" max="100" step="1" value="0"><button id="animation-focus" class="button secondary">Показать блок</button>';
    document.querySelector('.drawing-controls').before(this.section);
    $('animation-block').onchange=()=>{this.pause();this.render();};
    $('animation-open').onclick=()=>this.play(1);$('animation-close').onclick=()=>this.play(0);
    $('animation-pause').onclick=()=>this.pause();
    $('animation-position').oninput=()=>{const amount=Number($('animation-position').value)/100;this.beforeChange();this.controller.set(this.selected(),amount);this.render();this.invalidate();};
    $('animation-focus').onclick=()=>{this.pause();this.focus(this.selected().length===1?this.selected()[0].node:this.controller.root);};
  }
  selected(){if(!this.controller)return [];const value=$('animation-block').value;return value==='all'?this.controller.entries:[this.controller.entries[Number(value)]].filter(Boolean);}
  openTarget(){return this.controller?.entries.some(e=>(this.controller.tracks.get(e)?.target??e.amount)>.5)||false;}
  setModel(root){
    this.reset();this.controller=new ModelAnimations(root);const entries=this.controller.entries;
    this.section.hidden=!entries.length;if(!entries.length)return;
    const option=(value,text)=>{const o=document.createElement('option');o.value=value;o.textContent=text;$('animation-block').append(o);};
    option('all',`Все блоки с анимацией (${entries.length})`);
    entries.forEach((e,i)=>option(String(i),`${e.path} · №${e.node.userData.objectId}`));this.render();
  }
  play(target){
    if(!this.controller)return;this.beforeChange();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)this.controller.set(this.selected(),target);
    else this.controller.play(this.selected(),target);
    this.render();this.invalidate();
  }
  toggleEntry(entry){
    this.beforeChange();
    const target=this.controller.toggleEntry(entry,{instant:matchMedia('(prefers-reduced-motion: reduce)').matches});
    this.render();this.invalidate();
    return target;
  }
  pause(){this.controller?.pause();this.render();}
  closeAll(){this.controller?.reset();this.render();this.invalidate();}
  update(time){if(this.controller?.update(time)){this.render();this.invalidate();}}
  render(){
    this.quickButton.hidden=!this.controller?.entries.length;
    const open=this.openTarget(),label=open?'Закрыть все блоки':'Открыть все блоки';
    this.quickButton.setAttribute('aria-label',label);this.quickButton.title=label;this.quickButton.setAttribute('aria-pressed',String(open));
    const entries=this.selected();if(!entries.length)return;
    const average=entries.reduce((n,e)=>n+e.amount,0)/entries.length,mixed=entries.some(e=>Math.abs(e.amount-average)>.001);
    $('animation-position').value=Math.round(average*100);$('animation-value').textContent=mixed?'Разные положения':`${Math.round(average*100)}%`;
    $('animation-pause').disabled=!this.controller.playing;
    $('animation-open').disabled=!this.controller.playing&&entries.every(e=>e.amount===1);
    $('animation-close').disabled=!this.controller.playing&&entries.every(e=>e.amount===0);
    const e=entries.length===1?entries[0]:null;
    $('animation-info').textContent=e?(e.animation.type===2?`Выдвижение: ${mm(Math.hypot(...e.animation.end.map((v,i)=>v-e.animation.start[i])))} мм`:`Поворот: ${mm(e.animation.angle)}°`):`Блоков: ${entries.length}. Выберите отдельный блок или открывайте все вместе.`;
    $('animation-focus').textContent=e?'Показать блок':'Вписать модель';
  }
  reset(){this.controller?.reset();this.controller=null;this.section.hidden=true;this.quickButton.hidden=true;$('animation-block').replaceChildren();}
}
