// Reuse the existing controls and their listeners; changing screen size must not
// rebuild the model or reset the camera, animation, or visibility choices.
export class ViewerLayout {
  constructor({onSelect = () => {}} = {}) {
    const $ = selector => document.querySelector(selector);
    this.media = matchMedia('(max-width: 900px)');
    this.sidebar = $('.sidebar');
    this.moves = [];
    this.active = 'view';
    this.onSelect = onSelect;
    this.tabs = document.createElement('div');
    this.tabs.className = 'mobile-sections';
    this.tabs.id = 'mobile-model-tools';
    const menu=$('.viewer-scroll-grip'),header=$('.header');
    menu?.addEventListener('click', event => {
      this.tabs.scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      if (event.detail===0) this.tabs.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
    });
    if(menu&&header&&typeof ResizeObserver==='function'){
      const viewport=menu.closest('.viewport');
      const updateHeaderHeight=()=>viewport?.style.setProperty('--viewer-header-height',`${header.offsetHeight}px`);
      new ResizeObserver(updateHeaderHeight).observe(header);
      updateHeaderHeight();
    }
    this.tabs.setAttribute('role', 'tablist');
    this.tabs.setAttribute('aria-label', 'Инструменты модели');
    this.panels = new Map();
    const sections = [
      ['ruler', 'Линейка', 'ruler'],
      ['view', 'Вид', 'cube'],
      ['motion', 'Анимации', 'play'],
      ['drawings', 'Чертежи', 'drawing'],
      ['project', 'Проект', 'folder'],
      ['analysis', 'Проверка модели', 'check'],
    ];
    for (const [id, name, icon] of sections) {
      const button = document.createElement('button');
      button.id = `mobile-tab-${id}`;
      button.type = 'button';
      button.textContent = name;
      button.insertAdjacentHTML('afterbegin', `<svg aria-hidden="true" focusable="false"><use href="#i-${icon}"/></svg>`);
      if (id === 'analysis') {
        button.hidden = true;
        button.className = 'model-analysis-tab';
      }
      if(id==='ruler'){
        button.className='model-ruler-tab';
      }
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', `mobile-panel-${id}`);
      button.addEventListener('click', () => this.select(id));
      this.tabs.append(button);
      const panel = document.createElement('section');
      panel.id = `mobile-panel-${id}`;
      panel.className = 'mobile-panel';
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', button.id);
      this.panels.set(id, panel);
      this.sidebar.append(panel);
    }
    const visibility = document.createElement('section');
    visibility.id = 'mobile-panel-visibility';
    visibility.className = 'mobile-panel';
    visibility.setAttribute('role', 'region');
    visibility.setAttribute('aria-label', 'Скрытие элементов модели');
    visibility.tabIndex = -1;
    this.panels.set('visibility', visibility);
    this.sidebar.append(visibility);
    this.sidebar.prepend(this.tabs);
    this.tabs.addEventListener('keydown', event => {
      const buttons = [...this.tabs.children].filter(button => !button.hidden), index = buttons.indexOf(document.activeElement);
      if (index < 0) return;
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
      else if (event.key === 'ArrowLeft') next = (index + buttons.length - 1) % buttons.length;
      else if (!this.media.matches && event.key === 'ArrowDown') next = (index + 2) % buttons.length;
      else if (!this.media.matches && event.key === 'ArrowUp') next = (index + buttons.length - 2) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      else return;
      event.preventDefault();
      buttons[next].click();
      buttons[next].focus();
    });
    const plan = (node, destination) => {
      if (!node) return;
      this.moves.push({node, destination});
    };
    const view = this.panels.get('view'), motion = this.panels.get('motion');
    const drawings = this.panels.get('drawings'), project = this.panels.get('project');
    const display = $('#xray').closest('.sidebar-section');
    const environment = $('.environment-controls');
    const roomControls = document.createElement('div');
    roomControls.className = 'sidebar-section';
    const heading = document.createElement('h3');
    heading.textContent = 'Окружение и комплектующие';
    roomControls.append(heading);
    view.append(roomControls);
    // Reuse the same controls on every screen, including nested toggles.
    for (const id of ['textures-visible', 'dimensions-visible', 'auto-dimensions-visible']) plan($(`#${id}`)?.closest('label'), display);
    plan($('#auto-dimension-font-control'), display);
    for (const label of environment.querySelectorAll('.toggle-row')) {
      plan(label, roomControls);
      if(label.id==='room-toggle'){
        const hint=document.createElement('p');hint.id='room-hint';hint.className='control-hint';hint.hidden=true;
        $('#room-visible').setAttribute('aria-describedby','room-hint');plan(hint,roomControls);
      }
    }
    plan($('#helpers-visible').closest('label'),roomControls);
    plan(display, view);
    plan($('#model-analysis'), this.panels.get('analysis'));
    plan($('#ruler-controls'), this.panels.get('ruler'));
    plan($('.panel-visibility-controls'), visibility);
    plan($('.panel-area-controls'), view);
    plan($('.animation-controls'), motion);
    plan(environment, motion);
    plan($('#documents-open'), drawings);
    plan($('#documents-block-open'), drawings);
    plan($('#documents-cutting-open'), drawings);
    plan($('#documents-pack-entries'), drawings);
    plan($('#overall-open'), drawings);
    plan($('.drawing-controls'), drawings);
    plan($('#assembly-controls'), drawings);
    for (const selector of ['.sidebar-heading', '#model-info', '#model-source-info', '#no-model', '#components-open', '.detail-controls', '.navigation', '#project-guide', '#import-note', '#project-contacts', '.private-note']) plan($(selector), project);
    for (const {node, destination} of this.moves) destination.append(node);
    visibility.prepend($('.panel-visibility-controls'));
    this.bindVisibilityShortcut($('#viewer-open-visibility'), $('#viewport'));
    view.prepend(display);
    view.prepend($('#ar-controls'));
    environment.querySelector('h3').textContent = 'Разнесение деталей';
    environment.querySelector('.control-hint').textContent = 'Стены, пол и декор остаются на месте. Ручки и фурнитура фасадов перемещаются вместе с деталями.';
    $('#objects-visible').closest('label').title = 'Окружение и декор: кровати, розетки и другие 3D-объекты. Мебельная фурнитура управляется отдельно.';
    this.sidebar.addEventListener('click', event => {
      if (this.media.matches && event.target.closest('#assembly-pick-block')) {
        $('#viewport').scrollIntoView({block: 'start', behavior: 'instant'});
      }
    });
    this.select(this.active);
  }

  bindVisibilityShortcut(shortcut, viewport) {
    if (!shortcut) return;
    this.visibilityShortcut = shortcut;
    const controls = this.panels.get('visibility').querySelector('.panel-visibility-controls');
    const popup = document.createElement('dialog');
    popup.id = 'viewer-hide-dialog';
    popup.className = 'app-dialog viewer-hide-dialog';
    popup.setAttribute('aria-labelledby', 'viewer-hide-title');
    popup.innerHTML = `
      <button type="button" class="icon-button dialog-close" aria-label="Закрыть меню скрытия" autofocus><svg aria-hidden="true"><use href="#i-close"/></svg></button>
      <h2 id="viewer-hide-title">Скрыть</h2>
      <div data-visibility-controls></div>
      <button type="button" class="button secondary" data-visibility-pick hidden>Выбрать на модели</button>`;
    viewport.append(popup);
    this.visibilityPopup = popup;

    const pick = popup.querySelector('[data-visibility-pick]');
    const returnToModel = () => {
      this.closeVisibilityPopup();
      viewport.scrollIntoView({block:'start'});
      viewport.querySelector('canvas')?.focus({preventScroll:true});
    };
    popup.querySelector('.dialog-close').onclick = () => this.closeVisibilityPopup();
    pick.onclick = returnToModel;
    popup.addEventListener('close', () => {
      if (popup.open) return;
      this.panels.get('visibility').prepend(controls);
      this.syncVisibilityShortcut();
    });
    popup.addEventListener('click', event => {
      if (event.target.closest('#hide-mode-parts')) returnToModel();
      if (event.target.closest('#hide-mode-blocks')) pick.hidden = false;
    });
    popup.addEventListener('change', event => {
      if (event.target.id === 'hide-block-list' && event.target.value !== '') {
        queueMicrotask(() => { if (popup.open) returnToModel(); });
      }
    }, true);

    shortcut.addEventListener('click', event => {
      if (this.sidebar.inert) return;
      if (this.media.matches) {
        if (this.active === 'ruler' || this.active === 'analysis') this.select('view');
        else this.onSelect('visibility');
        pick.hidden = true;
        popup.querySelector('[data-visibility-controls]').append(controls);
        popup.showModal();
        this.syncVisibilityShortcut();
      } else {
        this.select('visibility');
        if (event.detail === 0) this.panels.get('visibility').focus({preventScroll:true});
      }
    });
    this.media.addEventListener('change', () => {
      if (!this.media.matches) this.closeVisibilityPopup();
      else if (this.active === 'visibility') this.select('view');
      this.syncVisibilityShortcut();
    });
  }

  closeVisibilityPopup() {
    if (this.visibilityPopup?.open) this.visibilityPopup.close();
  }

  syncVisibilityShortcut() {
    const {visibilityShortcut:shortcut,visibilityPopup:popup}=this;
    if (!shortcut) return;
    const mobile = this.media.matches;
    shortcut.setAttribute('aria-controls', mobile ? popup.id : this.panels.get('visibility').id);
    shortcut.setAttribute('aria-expanded', String(mobile ? popup.open : this.active === 'visibility'));
    if (mobile) shortcut.setAttribute('aria-haspopup', 'dialog');
    else shortcut.removeAttribute('aria-haspopup');
  }

  setAvailable(id, available) {
    const button = document.getElementById(`mobile-tab-${id}`);
    button.hidden = !available;
    if (!available && this.active === id) this.select('view');
  }

  select(id) {
    if (!this.panels.has(id) || document.getElementById(`mobile-tab-${id}`)?.hidden ||
        (id === 'visibility' && this.media.matches)) return;
    const changed = this.active !== id;
    this.active = id;
    for (const [key, panel] of this.panels) {
      const button = document.getElementById(`mobile-tab-${key}`);
      if (button) {
        button.setAttribute('aria-selected', String(key === id));
        button.tabIndex = key === (id === 'visibility' ? 'view' : id) ? 0 : -1;
      }
      panel.hidden = key !== id;
    }
    if (changed && !this.media.matches) this.sidebar.scrollTop = 0;
    this.syncVisibilityShortcut();
    this.onSelect(id);
  }
}
