import {queueSketchFile} from './sketch-transfer.js';
import {canUseSketchSource, sketchFileTypes, sketchSourceType} from './sketch-sources.js';

const editorPath = '/sketch/index.html';
const t = (ru, en) => document.documentElement.lang === 'en' ? en : ru;
async function getJSON(path) {
  const response = await fetch(path, {credentials: 'same-origin', cache: 'no-store'});
  const result = await response.json();
  if (!response.ok) throw Error(result.error || t('Не удалось загрузить данные.', 'Unable to load data.'));
  return result;
}

export function openSketchUpload({userId, models} = {}) {
  if (document.getElementById('sketch-upload-dialog')?.open) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'sketch-upload-dialog';
  dialog.className = 'app-dialog';
  dialog.setAttribute('aria-labelledby', 'sketch-upload-title');
  const node = (tag, className, text) => {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    return item;
  };
  const button = (className, label, onClick) => {
    const item = node('button', className, label);
    item.type = 'button'; item.onclick = onClick;
    return item;
  };
  let preparing = false, fetching = false;
  const title = node('h2', '', t('Загрузить эскиз', 'Upload a sketch'));
  title.id = 'sketch-upload-title';
  const close = button('icon-button dialog-close', '×', () => dialog.close());
  close.setAttribute('aria-label', t('Закрыть', 'Close'));
  const input = document.createElement('input');
  input.type = 'file'; input.accept = sketchFileTypes; input.hidden = true;
  const pick = button('button primary', t('Выбрать файл модели', 'Choose a model file'), () => input.click());
  const drop = node('div', 'sketch-upload-drop');
  drop.append(pick, node('p', 'control-hint', t('БАЗИС (.b3d, .fr3d) или PRO100 (.sto, .~sto, .meb). Файл можно перетащить сюда.', 'BAZIS (.b3d, .fr3d) or PRO100 (.sto, .~sto, .meb). You can also drop a file here.')));
  const progress = node('progress');
  progress.hidden = true;
  const status = node('p', 'control-hint');
  status.hidden = true; status.setAttribute('role', 'status');
  const error = node('p', 'form-error');
  error.hidden = true; error.setAttribute('role', 'alert');
  const showError = e => { error.textContent = e.message || String(e); error.hidden = false; };
  const actions = node('div','sketch-upload-actions');
  const fresh = button('button secondary', t('Новый эскиз', 'New sketch'), () => location.assign(editorPath + '#new'));
  const modelsButton = button('button secondary', t('Из библиотеки моделей', 'From the model library'), selectModel);
  const list = node('section','sketch-upload-models');
  list.hidden = true;
  const reset = () => {
    error.hidden = status.hidden = progress.hidden = true;
    preparing = false;
    close.disabled = pick.disabled = fresh.disabled = modelsButton.disabled = false;
  };
  async function selectFile(file) {
    if (!file || preparing) return;
    error.hidden = true;
    if (!sketchSourceType(file.name) || !file.size) {
      showError(Error(t('Выберите непустой файл БАЗИС или PRO100.', 'Choose a non-empty BAZIS or PRO100 file.'))); return;
    }
    preparing = true; close.disabled = pick.disabled = fresh.disabled = modelsButton.disabled = true;
    progress.hidden = status.hidden = false; list.hidden = true;
    status.textContent = t('Подготавливаем файл для редактора', 'Preparing file for the editor') + ' · ' + file.name;
    try {
      const owner = userId || (await getJSON('/api/session')).user?.id;
      if (!owner) throw Error(t('Войдите в аккаунт, чтобы создать эскиз.', 'Sign in to create a sketch.'));
      const key = await queueSketchFile(owner, file);
      dialog.close();
      location.assign(editorPath + '#import/' + key);
    } catch (e) { reset(); showError(e); }
  }
  async function selectModel() {
    if (fetching || preparing) return;
    error.hidden = true;
    if (!list.hidden) { list.hidden = true; modelsButton.setAttribute('aria-expanded','false'); return; }
    fetching = true; modelsButton.disabled = true; status.hidden = false;
    status.textContent = t('Загружаем модели…', 'Loading models…');
    try {
      const available = (models || (await getJSON('/api/models')).models)
        .filter(canUseSketchSource);
      if (!dialog.open || preparing) return;
      list.replaceChildren(); list.hidden = false;
      modelsButton.setAttribute('aria-expanded','true');
      if (available.length) {
        const select = node('select');
        const label = node('label','form-field',t('Модель из библиотеки','Library model'));
        for (const [type,name] of [['b3d',t('БАЗИС','BAZIS')],['pro100','PRO100']]) {
          const group = node('optgroup');
          group.label = name;
          for (const m of available.filter(m => sketchSourceType(m.filename) === type))
            group.append(new Option(m.title || m.filename, m.id));
          if (group.childElementCount) select.append(group);
        }
        label.append(select);
        const open = button('button primary', t('Открыть в редакторе','Open in editor'), () => {
          location.assign(editorPath + '#model/' + encodeURIComponent(select.value));
        });
        list.append(label, open); select.focus();
      } else list.append(node('p','control-hint',t('В библиотеке пока нет доступных моделей для эскиза.', 'Your library has no models available for a sketch yet.')));
    } catch (e) { if (!preparing) showError(e); }
    finally { fetching = false; if (!preparing) { status.hidden = true; modelsButton.disabled = false; } }
  }
  input.onchange = () => { const file = input.files[0]; input.value = ''; selectFile(file); };
  dialog.ondragover = e => { e.preventDefault(); if (!preparing) drop.classList.add('is-dragging'); };
  dialog.ondragleave = e => { if (!dialog.contains(e.relatedTarget)) drop.classList.remove('is-dragging'); };
  dialog.ondrop = e => { e.preventDefault(); drop.classList.remove('is-dragging'); selectFile(e.dataTransfer.files[0]); };
  dialog.addEventListener('cancel', e => { if (preparing) e.preventDefault(); });
  dialog.addEventListener('close', () => dialog.remove(), {once:true});
  actions.append(fresh, modelsButton); modelsButton.setAttribute('aria-expanded','false');
  const hint=node('p','control-hint',t('При загрузке модели эскиз сразу сохраняется в библиотеке. На бесплатном тарифе это занимает одну загрузку. Последующие правки входят в неё.','Importing a model saves a sketch to your library. On the free plan this uses one upload. Later edits are included.'));
  dialog.append(close,title,input,drop,actions,hint,list,progress,status,error);
  document.body.append(dialog); dialog.showModal(); pick.focus();
}
