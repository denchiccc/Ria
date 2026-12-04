import {LabelHighlight} from './label-highlight.js';

export class CuttingPartPicker {
  constructor({viewport,invalidate}) {
    this.viewport=viewport;
    this.invalidate=invalidate;
    this.highlight=new LabelHighlight();
    this.tools=document.createElement('section');
    this.tools.className='cutting-pick-tools';
    this.tools.hidden=true;
    this.tools.setAttribute('aria-labelledby','cutting-pick-title');
    this.tools.innerHTML=`
      <div class="cutting-pick-summary">
        <strong id="cutting-pick-title" tabindex="-1"></strong>
        <span data-count></span>
      </div>
      <div class="cutting-pick-actions">
        <button type="button" class="button secondary" data-undo aria-label="Отменить последнее нажатие" title="Отменить последнее нажатие">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 5-6 6 6 6M3 11h10a7 7 0 0 1 7 7"/></svg>
        </button>
        <button type="button" class="button secondary" data-cancel>Отмена</button>
        <button type="button" class="button primary" data-done>Готово</button>
      </div>
      <p class="cutting-pick-note" role="status" aria-live="polite"></p>`;
    this.title=this.tools.querySelector('#cutting-pick-title');
    this.count=this.tools.querySelector('[data-count]');
    this.note=this.tools.querySelector('.cutting-pick-note');
    this.undo=this.tools.querySelector('[data-undo]');
    this.done=this.tools.querySelector('[data-done]');
    this.undo.onclick=()=>this.undoLast();
    this.tools.querySelector('[data-cancel]').onclick=()=>this.cancel();
    this.done.onclick=()=>{
      if(this.session&&this.session.keys.length>=this.session.minimum)this.finish([...this.session.keys]);
    };
    viewport.append(this.tools);
    document.addEventListener('keydown',event=>{
      if(!this.active||event.key!=='Escape')return;
      event.preventDefault();
      event.stopPropagation();
      this.cancel();
    },true);
  }

  get active() {return Boolean(this.session);}

  pick({title,parts,selectedKeys=[],canSelect,minimum=1,hint}) {
    if(this.active||!parts.length)return Promise.resolve(null);
    const byKey=new Map(parts.map(part=>[part.key,part]));
    const byNode=new Map(parts.map(part=>[part.node,part]));
    const keys=[...new Set(selectedKeys)].filter(key=>byKey.has(key));
    return new Promise(resolve=>{
      // A reopened selection can be undone in reverse order before any new clicks.
      const history=keys.map(key=>({key,index:-1}));
      this.session={byKey,byNode,keys,history,minimum,canSelect,resolve,hint:hint||'Нажмите на нужные детали. Повторное нажатие снимает выбор.'};
      this.title.textContent=title;
      this.tools.hidden=false;
      this.viewport.classList.add('cutting-picking');
      this.refresh();
      if(matchMedia('(max-width:900px)').matches)this.viewport.scrollIntoView({block:'start'});
      this.title.focus({preventScroll:true});
    });
  }

  choose(node) {
    const session=this.session;
    if(!session)return;
    const part=session.byNode.get(node);
    if(!part){
      this.note.textContent=node?'Эта деталь недоступна в текущем выборе.':'Нажмите на деталь модели.';
      return;
    }
    const index=session.keys.indexOf(part.key);
    if(index<0){
      const available=session.canSelect?.(part.key,[...session.keys]);
      if(available===false||typeof available==='string'&&available){
        this.note.textContent=available||'Эту деталь нельзя добавить к выбранным.';
        return;
      }
      session.keys.push(part.key);
    }else session.keys.splice(index,1);
    session.history.push({key:part.key,index});
    this.refresh(part.label?part.label+(index<0?' — выбрано.':' — выбор снят.'):undefined);
  }

  undoLast() {
    const session=this.session,previous=session?.history.pop();
    if(!previous)return;
    const {key,index}=previous;
    if(index<0)session.keys.pop();
    else session.keys.splice(index,0,key);
    this.refresh();
  }

  refresh(message) {
    const {keys,byKey,history,minimum,hint}=this.session;
    this.count.textContent='Выбрано: '+keys.length;
    this.note.textContent=message||hint;
    this.undo.disabled=history.length===0;
    this.done.disabled=keys.length<minimum;
    this.highlight.select(keys.map(key=>byKey.get(key).node));
    this.invalidate();
  }

  render(renderer,camera) {this.highlight.render(renderer,camera);}

  finish(result) {
    const session=this.session;
    if(!session)return false;
    this.session=null;
    this.highlight.clear();
    this.tools.hidden=true;
    this.viewport.classList.remove('cutting-picking');
    this.invalidate();
    session.resolve(result);
    return true;
  }

  cancel() {return this.finish(null);}
}
