import {Vector3} from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';
import {SceneNoteAnchors} from './scene-note-anchor.js';

const noteIcon = '<svg aria-hidden="true"><use href="#i-scene-note"/></svg>';
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

function requestedNote() {
  const model = /^#model\/([^/]+)$/.exec(location.hash)?.[1];
  const note = new URLSearchParams(location.search).get('note') ?? '';
  return uuid.test(model ?? '') && uuid.test(note) ? {model,note} : null;
}

const noteHeaders = {'X-Requested-With':'BazisView'};

export class SceneNotes {
  constructor({host, viewport, buttons, beforePlace, focusAnchor, invalidate}) {
    Object.assign(this, {host, viewport, buttons, beforePlace, focusAnchor, invalidate});
    this.requested = requestedNote();
    this.point = new Vector3();
    this.layer = document.createElement('div');
    this.layer.id = 'scene-note-markers';
    this.layer.className = 'scene-note-markers';
    host.append(this.layer);
    this.placement = document.createElement('div');
    this.placement.className = 'scene-note-placement';
    this.placement.hidden = true;
    this.placement.innerHTML = '<span role="status">Нажмите на поверхность модели</span><button type="button" class="button secondary">Отмена</button>';
    this.placement.querySelector('button').onclick = () => this.cancelPlacement();
    viewport.append(this.placement);
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'app-dialog scene-notes-dialog';
    this.dialog.setAttribute('aria-labelledby', 'scene-notes-title');
    this.dialog.innerHTML = `
      <button type="button" class="icon-button dialog-close" aria-label="Закрыть заметки"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
      <h2 id="scene-notes-title">Заметки на модели</h2>
      <p class="form-error" role="alert" hidden></p>
      <p class="scene-note-location" data-feedback role="status" hidden></p>
      <section class="scene-notes-list">
        <p data-intro></p>
        <button type="button" class="button secondary scene-notes-visibility" id="scene-notes-visibility" aria-controls="scene-note-markers" hidden>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5 10 6.5 10 6.5-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/><path class="scene-notes-visibility-slash" d="M4 3l16 18"/></svg>
          Метки заметок на модели
        </button>
        <div data-notes></div>
        <button class="button primary" data-add type="button">Добавить заметку</button>
        <button class="button primary" data-add-guest type="button" hidden>Оставить заметку автору</button>
        <button class="button secondary" data-retry type="button" hidden>Обновить список</button>
        <section data-guest hidden>
          <p>Войдите, чтобы оставлять личные заметки.</p>
          <button class="button secondary" type="button" data-sign-in>Войти</button>
        </section>
      </section>
      <section data-note-view hidden>
        <h3 data-note-number></h3>
        <p class="scene-note-location" data-note-location hidden></p>
        <p data-note-body></p>
        <div class="dialog-actions">
          <button class="button secondary" data-back type="button">К списку</button>
          <button class="button secondary" data-focus-note type="button" hidden>Показать на модели</button>
          <button class="button secondary" data-edit type="button" hidden>Редактировать</button>
          <button class="button secondary" data-delete-guest type="button" hidden>Удалить</button>
        </div>
      </section>
      <form hidden>
        <label class="form-field">Текст заметки<textarea rows="4" maxlength="1000" required></textarea></label>
        <p class="scene-note-location" data-guest-audience hidden>Вашу заметку увидит владелец модели.</p>
        <div data-visibility hidden>
          <label><input name="shared" type="checkbox" aria-describedby="scene-note-audience"> Видна по ссылке</label>
          <small id="scene-note-audience">С этой отметкой заметку увидит любой, у кого есть ссылка на модель.</small>
        </div>
        <p data-old-revision hidden>Выберите место для заметки на текущей редакции модели.</p>
        <div class="scene-note-edit-actions">
          <button class="button secondary" data-move type="button">Указать место</button>
          <button class="button secondary" data-delete type="button">Удалить</button>
        </div>
        <div class="dialog-actions">
          <button class="button secondary" data-back type="button">К списку</button>
          <button class="button primary" type="submit">Сохранить</button>
        </div>
      </form>`;
    viewport.append(this.dialog);
    const $ = selector => this.dialog.querySelector(selector);
    this.list = $('.scene-notes-list');
    this.markerToggle = $('#scene-notes-visibility');
    this.markerToggle.onclick = () => this.setMarkerVisibility(this.layer.hidden);
    this.intro = $('[data-intro]');
    this.items = $('[data-notes]');
    this.add = $('[data-add]');
    this.addGuest = $('[data-add-guest]');
    this.retry = $('[data-retry]');
    this.form = $('form');
    this.input = $('textarea');
    this.visibility = $('[data-visibility]');
    this.shared = $('[name=shared]');
    this.noteView = $('[data-note-view]');
    this.noteNumber = $('[data-note-number]');
    this.noteLocation = $('[data-note-location]');
    this.noteBody = $('[data-note-body]');
    this.focusNote = $('[data-focus-note]');
    this.editButton = $('[data-edit]');
    this.removeGuest = $('[data-delete-guest]');
    this.guestAudience = $('[data-guest-audience]');
    this.error = $('[role=alert]');
    this.feedback = $('[data-feedback]');
    this.save = $('[type=submit]');
    this.remove = $('[data-delete]');
    this.move = $('[data-move]');
    this.oldRevision = $('[data-old-revision]');
    this.guest = $('[data-guest]');
    for (const button of this.buttons) button.onclick = () => this.open();
    $('[data-sign-in]').onclick = () => {
      this.dialog.close();
      this.signIn?.();
    };
    $('.dialog-close').onclick = () => this.dialog.close();
    this.add.onclick = () => this.beginPlacement({
      id:crypto.randomUUID(), version:0, body:'', canEdit:true, shared:this.canShare
    });
    this.addGuest.onclick = () => this.beginPlacement({
      id:crypto.randomUUID(), version:0, body:'', source:'guest'
    });
    this.retry.onclick = () => this.load();
    this.move.onclick = () => this.beginPlacement({...this.editing, body:this.input.value, shared:this.shared.checked});
    this.remove.onclick = () => this.write('DELETE');
    for (const back of this.dialog.querySelectorAll('[data-back]')) back.onclick = () => this.showList();
    this.form.onsubmit = event => {
      event.preventDefault();
      this.write('PUT');
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.load();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) this.load();
    });
    this.reset();
  }

  reset() {
    this.context?.controller.abort();
    this.context = null;
    this.signIn = null;
    this.canShare = false;
    this.canCreateGuest = false;
    this.notes = [];
    this.meshes = [];
    this.loadError = '';
    this.markers = [];
    this.anchors = null;
    this.layer.replaceChildren();
    this.setMarkerVisibility(true);
    this.markerToggle.hidden = true;
    for (const button of this.buttons) button.hidden = true;
    this.cancelPlacement();
    this.editing = null;
    if (this.dialog.open) this.dialog.close();
  }

  setModel(root, meshes) {
    this.reset();
    this.meshes = meshes;
    this.anchors = new SceneNoteAnchors(root,meshes);
  }

  setContext(model, base, user, signIn) {
    if (!base || !this.anchors) return;
    // Earlier library modules omitted the user argument. Private model routes
    // only open with a session, and the notes API checks access on every request.
    const canWrite = user === undefined
      ? base.startsWith('/api/models/')
      : !!user?.id && user.approvalStatus !== 'pending';
    if (!canWrite && !base.startsWith('/api/public/')) return;
    this.context?.controller.abort();
    this.canShare = false;
    this.canCreateGuest = false;
    this.signIn = signIn;
    this.context = {
      url:base+'/scene-notes', revision:model.revision, canWrite, hasSurfaces:this.anchors.owners.size>0,
      ownerModelId:model.canManage && base.startsWith('/api/models/') ? model.id : null,
      controller:new AbortController()
    };
    for (const button of this.buttons) button.hidden = false;
    this.load();
  }

  async request(context, suffix = '', method = 'GET', data) {
    const response = await fetch(context.url+suffix, {
      method, signal:context.controller.signal, cache:'no-store',
      headers:{...noteHeaders, ...(data ? {'Content-Type':'application/json'} : {})},
      ...(data ? {body:JSON.stringify(data)} : {})
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(result?.notes)) {
      throw Object.assign(new Error(result?.error || 'Не удалось загрузить или сохранить заметки.'), {status:response.status});
    }
    return result;
  }

  canRefresh() {
    return !this.placing && (!this.dialog.open || !this.list.hidden);
  }

  async load() {
    const context = this.context;
    if (!context || this.loading === context || this.saving === context || !this.canRefresh()) return;
    this.loading = context;
    this.showList();
    try {
      const result = await this.request(context);
      if (this.context === context) {
        this.setNotes(result);
      }
    } catch (error) {
      if (this.context === context) {
        if ([401,403,404].includes(error.status)) this.setNotes({notes:[],canShare:false});
        this.loadError = error.message;
      }
    } finally {
      if (this.loading === context) this.loading = null;
      if (this.context === context && this.canRefresh() &&
        (this.loadError || !this.openRequestedNote(context))) this.showList();
    }
  }

  message(text = '') {
    this.error.textContent = text;
    this.error.hidden = !text;
    this.feedback.hidden = true;
  }

  canEdit(note) {
    return note?.source === 'guest' ? this.canCreateGuest && note.version === 0 : this.context?.canWrite && note?.canEdit;
  }

  canPlace(note) {
    return this.context?.hasSurfaces && this.canEdit(note);
  }

  openRequestedNote(context) {
    const requested = this.requested;
    if (!requested || requested.model !== context.ownerModelId) return false;
    this.requested = null;
    const url = new URL(location.href);
    url.searchParams.delete('note');
    history.replaceState(history.state,'',url);
    const index = this.notes.findIndex(note => note.id === requested.note && note.source === 'guest');
    if (index >= 0) {
      this.view(this.notes[index], index+1, {focus:true});
    } else {
      this.showList();
      this.message('Эта заметка больше недоступна.');
      if (!this.dialog.open) this.dialog.showModal();
    }
    return true;
  }

  open() {
    if (!this.context) return;
    this.cancelPlacement();
    this.showList();
    if (!this.dialog.open) this.dialog.showModal();
    this.load();
  }

  showList() {
    this.editing = null;
    this.guest.hidden = !this.signIn;
    this.noteView.hidden = true;
    this.form.hidden = true;
    this.list.hidden = false;
    this.intro.textContent = this.canCreateGuest ? 'Выберите место на модели, чтобы отправить заметку автору.'
      : this.canShare ? 'Заметки с отметкой «По ссылке» видны получателям ссылки на модель.'
      : this.context.canWrite ? 'Личные заметки видны только вам.' : 'Заметки, которыми поделился автор модели.';
    this.message(this.loadError);
    this.retry.hidden = !this.loadError;
    this.add.hidden = !this.context.canWrite;
    this.addGuest.hidden = !this.canCreateGuest;
    this.add.disabled = this.addGuest.disabled = !this.context.hasSurfaces || this.loading === this.context || this.saving === this.context || !!this.loadError;
    this.items.replaceChildren();
    for (const [index,note] of this.notes.entries()) {
      const item = document.createElement('button');
      item.className = 'button secondary scene-note-list-item';
      item.classList.toggle('scene-note-guest',note.source === 'guest');
      item.type = 'button';
      const number = document.createElement('span');
      number.className = 'scene-note-list-number';
      number.textContent = '№'+(index+1);
      const body = document.createElement('span');
      body.className = 'scene-note-list-body';
      body.textContent = note.body;
      item.append(number,body);
      if (note.source === 'guest' || this.context.canWrite) {
        const audience = document.createElement('small');
        audience.textContent = note.source === 'guest' ? 'От гостя' : note.shared ? 'По ссылке' : 'Личная';
        item.append(audience);
      }
      item.onclick = () => this.canEdit(note) ? this.edit(note) : this.view(note,index+1);
      this.items.append(item);
    }
    if (!this.notes.length) {
      const status = document.createElement('p');
      status.textContent = this.loading === this.context ? 'Загружаем заметки…'
        : this.context.canWrite || this.canCreateGuest ? 'Заметок пока нет.' : 'По этой ссылке пока нет открытых заметок.';
      this.items.append(status);
    }
  }

  view(note, number, {focus=false}={}) {
    const context = this.context;
    if (!context) return;
    this.editing = null;
    this.list.hidden = this.form.hidden = true;
    this.noteView.hidden = false;
    const guest = note.source === 'guest';
    this.noteNumber.textContent = guest ? 'Заметка гостя №'+number : 'Заметка №'+number;
    this.noteNumber.classList.toggle('scene-note-guest',guest);
    this.noteBody.textContent = note.body;
    this.editButton.hidden = !this.canEdit(note);
    this.editButton.onclick = () => this.edit(note);
    this.removeGuest.hidden = !guest || !note.canDelete;
    this.removeGuest.disabled = false;
    this.removeGuest.onclick = () => this.deleteGuestNote(note);
    const resolved = this.anchors.resolve(note,context.revision);
    this.focusNote.hidden = !resolved;
    this.noteLocation.hidden = Boolean(resolved);
    this.noteLocation.textContent = 'Место заметки не найдено в этой редакции модели.';
    this.focusNote.onclick = () => {
      if (this.reveal(resolved)) this.dialog.close();
      else {
        this.noteLocation.hidden = false;
        this.noteLocation.textContent = 'Не удалось показать место заметки.';
      }
    };
    if (focus && resolved && !this.reveal(resolved)) {
      this.noteLocation.hidden = false;
      this.noteLocation.textContent = 'Не удалось показать место заметки.';
    }
    this.message();
    if (!this.dialog.open) this.dialog.showModal();
    this.noteView.querySelector('[data-back]').focus();
    if (guest && context.ownerModelId && note.canDelete) this.markRead(context,note);
  }

  reveal(resolved) {
    if (!resolved || !this.focusAnchor?.(resolved.node,resolved.anchor.point,this.anchors.surfaces.get(resolved.node))) return false;
    this.setMarkerVisibility(true);
    return true;
  }

  markRead(context,note) {
    void fetch('/api/scene-note-notifications/'+encodeURIComponent(context.ownerModelId)+'/'+encodeURIComponent(note.id),{
      method:'PUT', signal:context.controller.signal, cache:'no-store',
      headers:{...noteHeaders,'Content-Type':'application/json'}, body:'{}'
    }).then(response=>{
      if (response.ok && this.context === context) window.dispatchEvent(new Event('scene-note-read'));
    }).catch(()=>{});
  }

  edit(note) {
    if (!this.canEdit(note)) return;
    const resolved = this.anchors.resolve(note,this.context.revision);
    this.editing = resolved ? {...note,revision:this.context.revision,anchor:resolved.anchor} : note;
    this.list.hidden = true;
    this.noteView.hidden = true;
    this.form.hidden = false;
    this.input.value = note.body;
    const guest = note.source === 'guest';
    this.visibility.hidden = guest || !this.canShare;
    this.guestAudience.hidden = !guest;
    this.save.textContent = guest ? 'Отправить заметку' : 'Сохранить';
    this.shared.checked = note.shared === true;
    this.oldRevision.hidden = Boolean(resolved&&!resolved.review);
    this.oldRevision.textContent = resolved?.review
      ? 'Проверьте место заметки после обновления. Нажмите «Сохранить», чтобы подтвердить точку.'
      : 'Выберите место для заметки на текущей редакции модели.';
    this.save.disabled = !resolved;
    this.move.disabled = !this.canPlace(note);
    this.remove.hidden = !note.version;
    this.message();
    if (!this.dialog.open) this.dialog.showModal();
    this.input.focus();
  }

  beginPlacement(note) {
    if (!this.canPlace(note) || this.saving === this.context) return;
    this.beforePlace();
    this.placing = note;
    if (this.dialog.open) this.dialog.close();
    this.placement.hidden = false;
    this.viewport.classList.add('placing-scene-note');
    this.viewport.scrollIntoView({block:'start', behavior:'instant'});
    this.host.querySelector('canvas')?.focus({preventScroll:true});
    this.invalidate();
  }

  cancelPlacement() {
    const wasPlacing = Boolean(this.placing);
    this.placing = null;
    this.placement.hidden = true;
    this.viewport.classList.remove('placing-scene-note');
    return wasPlacing;
  }

  pick(ray) {
    if (!this.placing || !this.canPlace(this.placing)) return;
    const hit = ray.intersectObjects(this.meshes.filter(visibleInHierarchy), false)[0];
    if (!hit) return;
    const anchor = this.anchors.fromHit(hit);
    if (!anchor) return;
    const note = this.placing;
    this.cancelPlacement();
    this.edit({
      ...note, revision:this.context.revision, anchor
    });
  }

  async write(method) {
    const context = this.context, note = this.editing;
    if (!context || !this.canEdit(note) || this.saving === context) return;
    const guest = note.source === 'guest';
    if (guest && method !== 'PUT') return;
    this.saving = context;
    this.save.disabled = this.remove.disabled = this.move.disabled = this.shared.disabled = true;
    this.message();
    try {
      const content = {revision:note.revision, anchor:note.anchor, body:this.input.value};
      const result = guest ? await this.request(context, '', 'POST', {id:note.id,...content})
        : await this.request(context, '/'+note.id, method, {
          version:note.version,...content,...(method === 'PUT' && this.canShare ? {shared:this.shared.checked} : {})
        });
      if (this.context === context) {
        this.setNotes(result);
        this.showList();
        if (guest) {
          this.feedback.textContent = 'Заметка отправлена автору.';
          this.feedback.hidden = false;
        }
      }
    } catch (error) {
      if (this.context === context) {
        if (error.status === 409) this.loadError = error.message;
        this.message(error.message);
      }
    } finally {
      if (this.saving === context) this.saving = null;
      if (this.context === context) {
        this.save.disabled = !this.editing || !this.anchors.resolve(this.editing,context.revision);
        this.remove.disabled = this.shared.disabled = false;
        this.move.disabled = !this.canPlace(this.editing);
        this.add.disabled = this.addGuest.disabled = !context.hasSurfaces || !!this.loadError;
      }
    }
  }

  async deleteGuestNote(note) {
    const context = this.context;
    if (!context || note.source !== 'guest' || !note.canDelete || this.saving === context) return;
    this.saving = context;
    this.removeGuest.disabled = true;
    this.message();
    try {
      const result = await this.request(context, '/'+encodeURIComponent(note.id)+'/guest', 'DELETE', {version:note.version});
      if (this.context === context) {
        this.setNotes(result);
        this.showList();
        window.dispatchEvent(new Event('scene-note-read'));
      }
    } catch(error) {
      if (this.context === context) this.message(error.message);
    } finally {
      if (this.saving === context) this.saving = null;
      if (this.context === context) {
        this.removeGuest.disabled = false;
        this.add.disabled = this.addGuest.disabled = !context.hasSurfaces || !!this.loadError;
      }
    }
  }

  setMarkerVisibility(visible) {
    this.layer.hidden = !visible;
    this.markerToggle.setAttribute('aria-pressed', String(visible));
    this.markerToggle.title = visible ? 'Скрыть метки заметок' : 'Показать метки заметок';
    if (visible) this.invalidate();
  }

  setNotes({notes,canShare,canCreateGuest}) {
    this.notes = notes;
    this.canShare = this.context.canWrite && canShare === true;
    this.canCreateGuest = canCreateGuest === true;
    this.loadError = '';
    this.layer.replaceChildren();
    this.markers = [];
    for (const [index,note] of notes.entries()) {
      const resolved = this.anchors.resolve(note,this.context.revision);
      if (!resolved) continue;
      const number = index+1;
      const marker = document.createElement('button');
      marker.type = 'button';
      marker.className = 'scene-note-marker';
      marker.classList.toggle('scene-note-marker-guest',note.source === 'guest');
      marker.innerHTML = '<span class="scene-note-badge" aria-hidden="true">'+noteIcon+number+'</span>';
      const label = 'Открыть заметку №'+number;
      marker.setAttribute('aria-label', label);
      if (note.source === 'guest') marker.setAttribute('aria-description','От гостя');
      marker.setAttribute('aria-haspopup', 'dialog');
      marker.title = resolved.review && note.canEdit ? label+' · Проверьте место' : label;
      marker.classList.toggle('scene-note-marker-review',resolved.review);
      marker.hidden = true;
      marker.onclick = () => this.view(note,number);
      this.layer.append(marker);
      this.markers.push({marker,node:resolved.node,point:resolved.anchor.point});
    }
    this.markerToggle.hidden = this.markers.length===0;
    this.invalidate();
  }

  render(camera, width, height) {
    if (this.layer.hidden) return;
    for (const {marker,node,point} of this.markers) {
      this.point.fromArray(point).applyMatrix4(node.matrixWorld).project(camera);
      const {x,y,z} = this.point;
      marker.hidden = !visibleInHierarchy(node) || Math.abs(x)>1 || Math.abs(y)>1 || Math.abs(z)>1;
      if (!marker.hidden) {
        marker.style.left = ((x+1)*width/2)+'px';
        marker.style.top = ((1-y)*height/2)+'px';
      }
    }
  }
}
