import {DESKTOP_SHORTCUT_MEDIA,SHORTCUT_ACTIONS,defaultShortcuts,readShortcuts,bindingFromEvent,bindingLabel,shortcutConflict,canUseShortcuts} from './viewer-shortcuts.js';

export class ViewerShortcuts {
  constructor({container,viewport,ready,run,cancel,openSettings=()=>{}}) {
    this.ready=ready;this.run=run;this.cancel=cancel;this.viewport=viewport;
    this.media=matchMedia(DESKTOP_SHORTCUT_MEDIA);this.scope='guest';this.recording=null;
    this.settings=document.createElement('details');this.settings.id='viewer-shortcuts';this.settings.className='viewer-shortcuts';
    this.settings.innerHTML='<summary><span>Горячие клавиши</span><span class="shortcut-summary-mark" aria-hidden="true"></span></summary><div class="shortcut-settings-body"><label class="toggle-row"><span>Использовать горячие клавиши</span><input id="shortcuts-enabled" type="checkbox"><span class="switch" aria-hidden="true"></span></label><p class="control-hint">Нажмите на сочетание и задайте своё. Доступны буквы и цифры, в том числе с Shift, а также пробел и +/−. Работают в обеих раскладках.</p><p class="control-hint">Настройки сохраняются для вас в этом браузере. В сборочном чертеже можно снять выделение детали той же клавишей.</p><div class="shortcut-rows"></div><p class="shortcut-message" role="status" aria-live="polite"></p><p class="control-hint">Esc — завершить текущий выбор или измерение. Ctrl, Alt, ⌘ и служебные клавиши оставлены браузеру.</p><button type="button" class="button secondary shortcut-reset">Вернуть стандартные</button></div>';
    this.settings.querySelector('.shortcut-summary-mark').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M5 9h2m2 0h2m2 0h2m2 0h2M5 12h2m2 0h2m2 0h2m2 0h2M7 15h10"/></svg>';
    container.append(this.settings);
    this.message=this.settings.querySelector('.shortcut-message');
    this.enabled=this.settings.querySelector('#shortcuts-enabled');
    const hintsToggle=document.createElement('label');hintsToggle.className='toggle-row';
    hintsToggle.innerHTML='<span>Показывать подсказки</span><input id="shortcuts-show-hints" type="checkbox"><span class="switch" aria-hidden="true"></span>';
    this.enabled.closest('label').after(hintsToggle);this.showHints=hintsToggle.querySelector('input');
    this.buttons=new Map();let group;
    const rows=this.settings.querySelector('.shortcut-rows');
    for(const action of SHORTCUT_ACTIONS){
      if(group!==action.group){group=action.group;const heading=document.createElement('h4');heading.textContent=group;rows.append(heading);}
      const row=document.createElement('div');row.className='shortcut-row';
      const label=document.createElement('span');label.id='shortcut-label-'+action.id;label.textContent=action.label;
      const button=document.createElement('button');button.type='button';button.className='shortcut-key';button.dataset.shortcut=action.id;
      button.setAttribute('aria-label','Изменить клавиши: '+action.label);
      button.onclick=()=>this.record(action.id);
      button.addEventListener('blur',()=>{if(this.recording===action.id)this.stopRecording();});
      const clear=document.createElement('button');clear.type='button';clear.className='shortcut-clear';clear.textContent='×';clear.setAttribute('aria-label','Убрать клавиши: '+action.label);
      clear.onclick=()=>{this.stopRecording();row.after(this.message);this.preferences.bindings[action.id]=null;this.save('Клавиша отключена: '+action.label+'.');};
      row.append(label,button,clear);rows.append(row);this.buttons.set(action.id,{button,clear});
    }
    this.feedback=document.createElement('div');this.feedback.className='shortcut-feedback';this.feedback.hidden=true;this.feedback.setAttribute('role','status');this.feedback.setAttribute('aria-live','polite');viewport.append(this.feedback);
    this.hints=document.createElement('div');this.hints.className='shortcut-hints';this.hints.setAttribute('role','group');this.hints.setAttribute('aria-label','Основные горячие клавиши');
    this.hintKeys=document.createElement('div');this.hintKeys.className='shortcut-hint-keys';
    const allKeys=document.createElement('button');allKeys.type='button';allKeys.className='shortcut-hints-settings';allKeys.textContent='Все клавиши';allKeys.title='Посмотреть и настроить горячие клавиши';
    allKeys.onclick=async()=>{
      if(document.fullscreenElement)await document.exitFullscreen();
      openSettings();this.settings.open=true;
      // Scroll only the sidebar, with the settings heading below its sticky tabs.
      // scrollIntoView also scrolls the page and can leave empty space below the scene.
      const sidebar=this.settings.closest('.sidebar'),tabs=sidebar?.querySelector('.mobile-sections');
      if(sidebar){
        const top=sidebar.scrollTop+this.settings.getBoundingClientRect().top-sidebar.getBoundingClientRect().top-(tabs?.offsetHeight||0)-12;
        sidebar.scrollTo({top:Math.max(0,top),behavior:'instant'});
      }
      this.settings.querySelector('summary').focus({preventScroll:true});
    };
    this.hints.append(this.hintKeys,allKeys);viewport.append(this.hints);
    // Keep hints next to views; selection/restore tools stack above them.
    // Observe wrapped hints too, so narrow and short desktop windows stay clear.
    const views=viewport.querySelector('.views');
    this.hintObserver=new ResizeObserver(()=>{
      if(!views||views.hidden)return;
      const bottom=viewport.clientHeight-views.offsetTop+8,height=this.hints.offsetHeight;
      this.hints.style.bottom=bottom+'px';
      viewport.style.setProperty('--shortcut-tools-bottom',(bottom+(height?height+8:0))+'px');
    });
    this.hintObserver.observe(viewport);this.hintObserver.observe(this.hints);if(views)this.hintObserver.observe(views);
    this.enabled.onchange=()=>{this.stopRecording();this.enabled.closest('label').after(this.message);this.preferences.enabled=this.enabled.checked;this.save(this.enabled.checked?'Горячие клавиши включены.':'Горячие клавиши отключены.');};
    this.showHints.onchange=()=>{this.stopRecording();hintsToggle.after(this.message);this.preferences.showHints=this.showHints.checked;this.save(this.showHints.checked?'Подсказки показаны.':'Подсказки скрыты.');};
    this.settings.querySelector('.shortcut-reset').onclick=()=>{this.stopRecording();this.settings.querySelector('.shortcut-reset').before(this.message);this.preferences=defaultShortcuts();this.save('Стандартные сочетания восстановлены.');};
    this.settings.addEventListener('toggle',()=>{if(!this.settings.open)this.stopRecording();});
    this.media.addEventListener('change',()=>this.updateDesktop());
    window.addEventListener('blur',()=>this.stopRecording());
    window.addEventListener('hashchange',()=>{this.stopRecording();this.feedback.hidden=true;});
    document.addEventListener('keydown',event=>this.keydown(event),true);
    this.setScope('guest');this.updateDesktop();
  }
  get storageKey(){return 'mebelview.viewer-shortcuts.v1.'+this.scope;}
  setScope(scope){
    this.stopRecording();this.scope=String(scope||'guest');let raw;
    try{raw=localStorage.getItem(this.storageKey);}catch{}
    this.preferences=readShortcuts(raw);this.message.textContent='';this.render();
  }
  updateDesktop(){this.settings.hidden=!this.media.matches;if(!this.media.matches){this.stopRecording();this.feedback.hidden=true;}this.render();}
  render(){
    this.enabled.checked=this.preferences.enabled;
    this.showHints.checked=this.preferences.showHints;
    this.hints.hidden=!this.media.matches||!this.preferences.showHints;
    const hintItems=[];
    for(const [id,label] of [['xray','Рентген'],['ruler','Линейка'],['hideSelected','Выбрать / скрыть'],['facades','Скрыть фасады'],['backs','Скрыть задники'],['restore','Показать скрытое'],['highlight','Подсветить крепёж'],['animate','Анимация']]){
      const binding=this.preferences.bindings[id];if(!this.preferences.enabled||!binding)continue;
      const item=document.createElement('span');item.className='shortcut-hint';item.title=SHORTCUT_ACTIONS.find(a=>a.id===id).label;
      const key=document.createElement('kbd');key.textContent=bindingLabel(binding);
      const name=document.createElement('span');name.textContent=label;item.append(key,name);hintItems.push(item);
    }
    if(!hintItems.length){const text=document.createElement('span');text.className='shortcut-hints-empty';text.textContent=this.preferences.enabled?'Настройте клавиши для быстрых действий':'Горячие клавиши отключены';hintItems.push(text);}
    this.hintKeys.replaceChildren(...hintItems);
    const hints={fit:'#fit',iso:'[data-view="iso"]',front:'[data-view="front"]',side:'[data-view="side"]',top:'[data-view="top"]',isometric:'[data-view="isometric"]',fullscreen:'#fullscreen',zoomIn:'#zoom-in',zoomOut:'#zoom-out'};
    for(const [id,selector] of Object.entries(hints)){
      const control=document.querySelector(selector);if(!control)continue;
      const label=SHORTCUT_ACTIONS.find(a=>a.id===id).label;
      const binding=this.media.matches&&this.preferences.enabled?this.preferences.bindings[id]:null;
      control.title=label+(binding?' · '+bindingLabel(binding):'');
      if(binding)control.setAttribute('aria-keyshortcuts',binding.replace('Key','').replace('Digit','').replace('Equals','Plus').replace('Minus','-'));
      else control.removeAttribute('aria-keyshortcuts');
    }
    for(const [id,{button,clear}] of this.buttons){
      const recording=this.recording===id,binding=this.preferences.bindings[id];
      button.textContent=recording?'Нажмите клавиши…':bindingLabel(binding);
      button.setAttribute('aria-pressed',String(recording));
      button.title=recording?'Esc — отмена; Delete или Backspace — убрать':bindingLabel(binding);
      clear.disabled=!binding;
    }
  }
  save(message){
    try{localStorage.setItem(this.storageKey,JSON.stringify({version:1,...this.preferences}));this.message.textContent=message;}
    catch{this.message.textContent='Настройки действуют до закрытия страницы: браузер не разрешил их сохранить.';}
    this.render();
  }
  record(id){
    this.buttons.get(id).button.parentElement.after(this.message);this.recording=id;this.message.textContent='Нажмите пробел, +/−, букву или цифру. К буквам и цифрам можно добавить Shift. Esc — отмена, Delete — убрать.';this.render();this.buttons.get(id).button.focus();
  }
  stopRecording(){if(!this.recording)return;this.recording=null;this.message.textContent='';this.render();}
  keydown(event){
    if(!this.media.matches)return;
    if(this.recording){
      if(event.key==='Tab'){this.stopRecording();return;}
      event.preventDefault();event.stopPropagation();
      if(event.repeat||event.isComposing)return;
      if(event.key==='Escape'){this.stopRecording();return;}
      if(['Shift','Control','Alt','Meta'].includes(event.key))return;
      const id=this.recording,binding=['Backspace','Delete'].includes(event.key)?null:bindingFromEvent(event);
      if(binding===null&&!['Backspace','Delete'].includes(event.key)){this.message.textContent='Выберите пробел, +/−, букву или цифру. К буквам и цифрам можно добавить Shift. Это сочетание оставлено браузеру.';return;}
      const conflict=shortcutConflict(this.preferences.bindings,id,binding);
      if(conflict){this.message.textContent='Уже используется: «'+conflict.label+'». Выберите другое сочетание.';return;}
      this.preferences.bindings[id]=binding;this.recording=null;this.save('Сохранено: '+bindingLabel(binding)+'.');return;
    }
    const binding=bindingFromEvent(event);
    const action=binding&&SHORTCUT_ACTIONS.find(a=>this.preferences.bindings[a.id]===binding);
    const inBlockDrawing=action?.id==='clearSelection'&&event.target.closest?.('dialog[open]')?.id==='assembly-dialog';
    if(!canUseShortcuts(event,{desktop:true,ready:this.ready(),enabled:true,dialogOpen:!inBlockDrawing&&Boolean(document.querySelector('dialog[open]')),editing:Boolean(event.target.closest?.('#viewer-shortcuts, [role=menu], .account-menu[open]'))}))return;
    // Escape remains the standard way to leave a tool even when shortcuts are disabled.
    if(event.key==='Escape'&&!event.ctrlKey&&!event.altKey&&!event.metaKey){if(this.cancel()){event.preventDefault();event.stopPropagation();}return;}
    if(!this.preferences.enabled||!action)return;
    if(binding==='Space'&&event.target.closest?.('button, a[href], input, summary, [role=button], [role=checkbox], [role=radio], [role=switch], [role=tab]')){
      const selectedRow=event.target.closest('#assembly-items button[aria-pressed="true"], .model-tree-name[aria-pressed="true"]');
      if(action.id!=='clearSelection'||!selectedRow)return;
    }
    const message=this.run(action.id);
    if(message===false)return;
    event.preventDefault();event.stopPropagation();
    if(inBlockDrawing)return;
    this.feedback.textContent=message||action.label;this.feedback.hidden=false;
    clearTimeout(this.feedbackTimer);this.feedbackTimer=setTimeout(()=>{this.feedback.hidden=true;},2400);
  }
}
