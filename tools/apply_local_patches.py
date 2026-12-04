"""Idempotent local patcher for frontend files synced from mebelview.ru.

Re-applies our offline/LAN/library/template enhancements after tools/crawler.py
downloads a fresh upstream release into app/, normalizing line endings to LF.
"""

from pathlib import Path
import re

BASE_DIR = Path(__file__).resolve().parent.parent
APP_DIR = BASE_DIR / "app"


def read_text_lf(path: Path) -> tuple[str, str]:
    raw = path.read_text(encoding="utf-8")
    normalized = raw.replace("\r\r\n", "\n").replace("\r\n", "\n")
    return normalized, raw


def write_if_changed(path: Path, new_text: str, raw_before: str) -> bool:
    if new_text == raw_before:
        return False
    path.write_text(new_text, encoding="utf-8", newline="\n")
    return True


def patch_local_model_scene(app_dir: Path) -> str:
    path = app_dir / "local-model-scene.js"
    text, raw = read_text_lf(path)
    if "STALL_TIMEOUT_MS" in text:
        write_if_changed(path, text, raw)
        return "already applied"

    replacement = """// The uploaded File stays in this tab. The same worker builds a scene when
// opening an original normally or while its upload is being validated.
const STALL_TIMEOUT_MS = 120000;
const MAX_TIMEOUT_MS = 900000;

export function startLocalModelScene(file) {
  const controller = new AbortController();
  const {signal} = controller;
  let worker, stallTimer, maxTimer, latest, listener;
  const result = (async () => {
    try {
      worker = new Worker('./vendor/model-worker.js', {type:'module'});
      return await new Promise((resolve, reject) => {
        const resetStall = () => {
          clearTimeout(stallTimer);
          stallTimer = setTimeout(() => reject(Error('Обработка модели остановилась. Попробуйте открыть модель ещё раз.')), STALL_TIMEOUT_MS);
        };
        signal.addEventListener('abort', () => reject(signal.reason), {once:true});
        maxTimer = setTimeout(() => reject(Error('Чтение заняло больше 15 минут. Попробуйте модель меньшего размера.')), MAX_TIMEOUT_MS);
        resetStall();
        worker.onmessage = ({data}) => {
          if (data.progress) {
            resetStall();
            latest = {label:data.progress, loaded:data.loaded, total:data.total, detail:data.total ? `${data.loaded} из ${data.total} объектов` : ''};
            listener?.(latest);
          } else if (data.error || !data.result) reject(Error(data.error || 'Не удалось прочитать модель.'));
          else resolve(data.result);
        };
        worker.onerror = worker.onmessageerror = () => reject(Error('Не удалось обработать модель в браузере.'));
        file.arrayBuffer().then(bytes => {
          if (worker && !signal.aborted) {
            resetStall();
            worker.postMessage({bytes, filename:file.name}, [bytes]);
          }
        }).catch(reject);
      });
    } finally {
      clearTimeout(stallTimer);
      clearTimeout(maxTimer);
      worker?.terminate();
      worker = null;
      listener = null;
    }
  })();
  // Upload validation can finish after a worker failure. The caller still gets
  // the original rejection when it consumes the task.
  result.catch(() => {});
  return {
    result,
    cancel: () => controller.abort(),
    onProgress(callback) {
      listener = callback;
      if (latest) callback(latest);
    },
  };
}
"""
    if "export function startLocalModelScene" not in text:
        return "WARN: startLocalModelScene not found"
    write_if_changed(path, replacement, raw)
    return "patched"


def patch_app_html(app_dir: Path) -> str:
    path = app_dir / "app.html"
    text, raw = read_text_lf(path)
    changed = False

    if "texture-server-library" not in text:
        anchor = '<button id="texture-folder" class="button secondary">Подобрать из папки</button>'
        if anchor not in text:
            return "WARN: #texture-folder anchor not found"
        text = text.replace(
            anchor,
            anchor + '<button id="texture-server-library" class="button secondary" type="button">Из базы сервера</button>',
            1,
        )
        changed = True

    if "texture-save-to-library" not in text:
        anchor2 = '<input id="texture-folder-input"'
        if anchor2 not in text:
            return "WARN: #texture-folder-input anchor not found"
        text = text.replace(
            anchor2,
            '<label class="texture-library-save"><input id="texture-save-to-library" type="checkbox" checked> Сохранять новые текстуры в общую базу сервера</label>' + anchor2,
            1,
        )
        changed = True

    wrote = write_if_changed(path, text, raw)
    return "patched" if (changed or wrote) else "already applied"


def patch_texture_ui(app_dir: Path) -> str:
    path = app_dir / "texture-ui.js"
    text, raw = read_text_lf(path)
    changed = False

    if "texture-save-to-library" not in text:
        anchor = "match.selected=null;m.hasTexture=true;m.filename=file.name;"
        if anchor not in text:
            return "WARN: texture-save-to-library anchor not found"
        inject = (
            "if(!file._fromServerLibrary && $('texture-save-to-library')?.checked){"
            "fetch('/api/texture-library',{method:'POST',headers:{'X-Requested-With':'BazisView','Content-Type':'image/png','X-Filename':encodeURIComponent(file.name)},body:image}).catch(()=>{});}\n          "
        )
        text = text.replace(anchor, inject + anchor, 1)
        changed = True

    if "$('texture-server-library').disabled=false" not in text:
        fin_anchor = "$('texture-folder').disabled=false;"
        if fin_anchor in text:
            text = text.replace(
                fin_anchor,
                fin_anchor + "if($('texture-server-library'))$('texture-server-library').disabled=false;",
                1,
            )
            changed = True

    if "matchServerLibrary" not in text:
        open_anchor = "export async function openTextureManager("
        if open_anchor not in text:
            return "WARN: openTextureManager anchor not found"
        match_fn = """export async function matchServerLibrary(automatic = false) {
  if (busy() || !materials.length) return 0;
  matching = true; $('texture-dialog').setAttribute('aria-busy', 'true'); render();
  try {
    jobStatus('Читаем общую базу текстур сервера…', 0, 1);
    const { items = [] } = await request('/api/texture-library');
    if (!items.length) {
      $('texture-message').textContent = 'База текстур сервера (storage/textures) пока пуста. Выберите папку или загрузите текстуру вручную — она сохранится в общую базу.';
      $('texture-job').hidden = true;
      return 0;
    }
    const descriptors = items.map(item => ({ name: item.name, path: item.path, size: item.size }));
    const preliminary = matchTextures(materials, descriptors, { fuzzy: $('texture-fuzzy').checked, threshold: Number($('texture-threshold').value) });
    const needed = new Set();
    for (const m of preliminary) {
      if (m.selected !== null) needed.add(m.selected);
      for (const c of m.candidates.slice(0, 6)) needed.add(c.index);
    }
    const neededList = [...needed];
    if (!neededList.length) {
      $('texture-message').textContent = `В базе сервера ${items.length} текстур, но совпадений для оставшихся материалов не найдено.`;
      $('texture-job').hidden = true;
      return 0;
    }
    const loadedFiles = [];
    let done = 0;
    for (const idx of neededList) {
      const item = items[idx];
      jobStatus(`Загружаем из базы сервера: ${done + 1} из ${neededList.length}`, done, neededList.length);
      const resp = await fetch('/api/texture-library/file?path=' + encodeURIComponent(item.path), { cache: 'no-store' });
      if (!resp.ok) continue;
      const blob = await resp.blob();
      const file = new File([blob], item.name, { type: blob.type || 'image/png' });
      Object.defineProperty(file, 'webkitRelativePath', { value: item.path });
      file._fromServerLibrary = true;
      loadedFiles.push(file);
      done++;
    }
    files = loadedFiles; folderIndex = []; revokePreviews();
    $('texture-folder-label').textContent = `База сервера: ${items.length} файлов`;
    matching = false;
    await matchFolder(automatic);
    return loadedFiles.length;
  } finally {
    matching = false; $('texture-dialog').setAttribute('aria-busy', 'false'); render();
  }
}
"""
        text = text.replace(open_anchor, match_fn + open_anchor, 1)
        changed = True

    old_auto_re = re.compile(
        r"else\{recalculate\(\);\$\('texture-message'\)\.textContent=materials\.some\(canAutoTexture\)\?[^;]+;[^}]+\}"
    )
    if "await matchServerLibrary(false)" not in text and old_auto_re.search(text):
        text = old_auto_re.sub(
            "else{recalculate();if(materials.some(canAutoTexture)){await matchServerLibrary(false);if(!files.length)$('texture-message').textContent='Выберите папку или нажмите «Из базы сервера» — найденные текстуры применятся автоматически.';}else $('texture-message').textContent='Все материалы уже оформлены.';}",
            text,
            count=1,
        )
        changed = True

    if "$('texture-server-library').onclick" not in text:
        folder_btn = "$('texture-folder').onclick = () => $('texture-folder-input').click();"
        if folder_btn in text:
            text = text.replace(
                folder_btn,
                folder_btn + "\nif ($('texture-server-library')) $('texture-server-library').onclick = () => matchServerLibrary(true).catch(error => { $('texture-error').textContent = error.message; $('texture-error').hidden = false; });",
                1,
            )
            changed = True

    wrote = write_if_changed(path, text, raw)
    return "patched" if (changed or wrote) else "already applied"


def patch_app_js(app_dir: Path) -> str:
    path = app_dir / "app.js"
    text, raw = read_text_lf(path)
    if "captureModelThumbnail" in text:
        write_if_changed(path, text, raw)
        return "already applied"

    anchor = "export async function applyModelTextures("
    if anchor not in text:
        return "WARN: applyModelTextures anchor not found"
    fn = """export async function captureModelThumbnail(width = 480, height = 360) {
  if (!current || !renderer) return null;
  renderView();
  const src = renderer.domElement;
  if (!src.width || !src.height) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f6f7f5';
  ctx.fillRect(0, 0, width, height);
  const scale = Math.min(width / src.width, height / src.height);
  const dw = Math.round(src.width * scale), dh = Math.round(src.height * scale);
  ctx.drawImage(src, Math.round((width - dw) / 2), Math.round((height - dh) / 2), dw, dh);
  return await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}
"""
    text = text.replace(anchor, fn + anchor, 1)
    write_if_changed(path, text, raw)
    return "patched"


def patch_library_js(app_dir: Path) -> str:
    path = app_dir / "library.js"
    text, raw = read_text_lf(path)
    changed = False

    if "captureModelThumbnail" not in text:
        anchor = "      }catch(e){if(id===routeId&&!signal.aborted)toast(e.message);}"
        if anchor not in text:
            return "WARN: captureModelThumbnail anchor not found in library.js"
        thumb_block = """      if(id===routeId && !activeModel.hasThumbnail && activeModel.canManage && base===`/api/models/${activeModel.id}`){
        void viewer.captureModelThumbnail?.().then(async blob=>{
          if(!blob || id!==routeId || !activeModel)return;
          const resp=await fetch(`/api/models/${activeModel.id}/thumbnail`,{method:'POST',headers:{'Content-Type':'image/png','X-Requested-With':'BazisView'},body:blob});
          if(resp.ok){activeModel.hasThumbnail=true;const entry=models.find(m=>m.id===activeModel.id);if(entry)entry.hasThumbnail=true;}
        }).catch(()=>{});
      }"""
        text = text.replace(anchor, anchor + "\n" + thumb_block, 1)
        changed = True

    if "duplicateLibraryModel" not in text:
        menu_anchor = "menuAction('Поделиться ссылкой', 'link', () => openPublicShare(model));"
        del_anchor = "function deleteDialog(model) {"
        if menu_anchor not in text or del_anchor not in text:
            return "WARN: menu/deleteDialog anchors not found in library.js"
        text = text.replace(
            menu_anchor,
            "menuAction('Переименовать', 'info', () => renameModelDialog(model));\n"
            "        menuAction('Дублировать', 'cube', () => duplicateLibraryModel(model));\n"
            "        " + menu_anchor,
            1,
        )
        helpers = """const renameDialog = (() => {
  const dialog = document.createElement('dialog');
  dialog.id = 'rename-model-dialog';
  dialog.className = 'app-dialog';
  dialog.setAttribute('aria-labelledby', 'rename-model-title');
  dialog.innerHTML = `<h2 id="rename-model-title">Переименовать модель</h2>
    <form id="rename-model-form">
      <label class="form-field" for="rename-model-input">Название<input id="rename-model-input" type="text" maxlength="160" required></label>
      <p id="rename-model-error" class="form-error" role="alert" hidden></p>
      <div class="dialog-actions">
        <button id="rename-model-cancel" type="button" class="button secondary">Отмена</button>
        <button id="rename-model-save" type="submit" class="button primary">Сохранить</button>
      </div>
    </form>`;
  document.body.append(dialog);
  let target = null, saving = false;
  const input = $('rename-model-input'), error = $('rename-model-error'), save = $('rename-model-save'), cancel = $('rename-model-cancel');
  cancel.onclick = () => { if (!saving) dialog.close(); };
  dialog.addEventListener('cancel', e => { if (saving) e.preventDefault(); });
  $('rename-model-form').onsubmit = async e => {
    e.preventDefault();
    if (!target || saving) return;
    const title = input.value.trim();
    if (!title) { input.focus(); return; }
    saving = true; save.disabled = cancel.disabled = true; error.hidden = true;
    try {
      const result = await api(`/api/models/${target.id}`, { method: 'PATCH', data: { title } });
      models = models.map(m => m.id === target.id ? result.model : m);
      if (activeModel?.id === target.id) activeModel = result.model;
      renderLibrary();
      dialog.close();
      toast('Название модели обновлено.');
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
    } finally {
      saving = false; save.disabled = cancel.disabled = false;
    }
  };
  return model => {
    if (!model?.canManage) return;
    target = model;
    input.value = model.title || '';
    error.hidden = true;
    dialog.showModal();
    input.focus();
    input.select();
  };
})();
function renameModelDialog(model) { renameDialog(model); }
async function duplicateLibraryModel(model) {
  if (!model?.canManage) return;
  try {
    const result = await api(`/api/models/${model.id}/duplicate`, { method: 'POST' });
    models = [result.model, ...models];
    renderLibrary();
    toast('Копия модели создана.');
  } catch (err) {
    toast(err.message);
  }
}
"""
        text = text.replace(del_anchor, helpers + del_anchor, 1)
        changed = True

    wrote = write_if_changed(path, text, raw)
    return "patched" if (changed or wrote) else "already applied"


def patch_document_ui(app_dir: Path) -> str:
    path = app_dir / "document-ui.js"
    text, raw = read_text_lf(path)
    if "/api/document-templates" in text:
        write_if_changed(path, text, raw)
        return "already applied"

    load_anchor = "this.renderTemplates();this.$('template-name').value='';this.$('template-status').textContent='';"
    write_anchor = "this.templates=templates;this.renderTemplates(selected);this.$('template-name').value=selected;this.$('template-status').textContent=message;"
    if load_anchor not in text or write_anchor not in text:
        return "WARN: template anchors not found in document-ui.js"

    server_load = """
    fetch('/api/document-templates',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{
      if(!data||!Array.isArray(data.templates))return;
      const serverTemplates=data.templates.filter(t=>typeof t?.name==='string'&&t.name.trim()&&t.name.length<=80&&t.settings&&typeof t.settings==='object').slice(0,50);
      if(serverTemplates.length){
        this.templates=serverTemplates;
        try{localStorage.setItem(TEMPLATE_STORAGE,JSON.stringify(serverTemplates));}catch{}
        if(this.dialog.open)this.renderTemplates(this.$('template-select').value);
      }else if(this.templates.length){
        fetch('/api/document-templates',{method:'PUT',headers:{'Content-Type':'application/json','X-Requested-With':'BazisView'},body:JSON.stringify({templates:this.templates})}).catch(()=>{});
      }
    }).catch(()=>{});"""
    server_write = "\n    fetch('/api/document-templates',{method:'PUT',headers:{'Content-Type':'application/json','X-Requested-With':'BazisView'},body:JSON.stringify({templates})}).catch(()=>{});"

    text = text.replace(load_anchor, load_anchor + server_load, 1)
    text = text.replace(write_anchor, write_anchor + server_write, 1)
    write_if_changed(path, text, raw)
    return "patched"


def apply_local_patches(app_dir: Path = APP_DIR) -> dict[str, str]:
    patchers = [
        ("local-model-scene.js", patch_local_model_scene),
        ("app.html", patch_app_html),
        ("texture-ui.js", patch_texture_ui),
        ("app.js", patch_app_js),
        ("library.js", patch_library_js),
        ("document-ui.js", patch_document_ui),
    ]
    results = {}
    for name, fn in patchers:
        status = fn(app_dir)
        results[name] = status
        print(f"[apply_local_patches] {name}: {status}")
    return results


if __name__ == "__main__":
    apply_local_patches()
