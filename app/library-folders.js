export function installLibraryFolderDialog({element, api, folders, saved}) {
  const dialog = element('library-folder-dialog');
  const name = element('folder-name');
  const target = element('folder-target');
  const save = element('folder-save');
  const error = element('folder-error');
  const cancel = element('folder-cancel');
  const remove = element('folder-delete');
  let action = null;
  let working = false;

  function showName(visible) {
    element('folder-name-field').hidden = !visible;
    name.required = visible;
  }
  function show(mode, item = null) {
    action = {mode, item};
    const moving = mode === 'move';
    const deleting = mode === 'delete';
    const titles = {create:'Новая папка', edit:'Настройки папки', move:'Переместить в папку', delete:'Удалить папку?'};
    const labels = {create:'Создать', edit:'Сохранить', move:'Переместить', delete:'Удалить папку'};
    element('folder-dialog-title').textContent = titles[mode];
    const description = element('folder-description');
    description.hidden = !moving && !deleting;
    description.textContent = moving ? item.title : deleting ? 'Модели из папки «' + item.name + '» останутся в библиотеке в разделе «Без папки».' : '';
    element('folder-target-field').hidden = !moving;
    if (moving) {
      target.replaceChildren(new Option('Без папки','none'), ...folders().map(f => new Option(f.name, f.id)), new Option('Новая папка…','new'));
      target.value = item.folderId || (folders().length ? 'none' : 'new');
    }
    name.value = mode === 'edit' ? item.name : '';
    showName(!deleting && (!moving || target.value === 'new'));
    error.hidden = true;
    remove.hidden = mode !== 'edit';
    save.className = 'button ' + (deleting ? 'danger' : 'primary');
    save.textContent = labels[mode];
    if (!dialog.open) dialog.showModal();
    (deleting ? cancel : moving ? target : name).focus();
  }
  target.onchange = () => { showName(target.value === 'new'); if (target.value === 'new') name.focus(); };
  cancel.onclick = () => dialog.close();
  remove.onclick = () => show('delete', action.item);
  dialog.addEventListener('cancel', e => { if (working) e.preventDefault(); });
  function setBusy(value) {
    working = value;
    save.disabled = cancel.disabled = remove.disabled = target.disabled = name.disabled = value;
  }
  element('folder-form').onsubmit = async event => {
    event.preventDefault();
    if (working || !action) return;
    const current = action;
    const {mode, item} = current;
    const folderName = name.value.trim();
    if (name.required && !folderName) { name.focus(); error.textContent = 'Введите название папки.'; error.hidden = false; return; }
    setBusy(true);
    error.hidden = true;
    try {
      if (mode === 'move') {
        if (target.value === 'new') {
          const {folder} = await api('/api/library/folders', {method:'POST', data:{name:folderName}});
          if (current !== action) return;
          target.add(new Option(folder.name, folder.id));
          target.value = folder.id;
          showName(false);
          saved({folder});
        }
        const {folderId} = await api('/api/library/models/' + encodeURIComponent(item.id) + '/folder', {method:'PUT', data:{folderId:target.value === 'none' ? null : target.value}});
        if (current === action) saved({modelId:item.id, folderId});
      } else if (mode === 'delete') {
        await api('/api/library/folders/' + encodeURIComponent(item.id), {method:'DELETE'});
        if (current === action) saved({removed:item.id});
      } else {
        const {folder} = mode === 'edit'
          ? await api('/api/library/folders/' + encodeURIComponent(item.id), {method:'PATCH', data:{name:folderName}})
          : await api('/api/library/folders', {method:'POST', data:{name:folderName}});
        if (current === action) saved({folder, select:folder.id});
      }
      if (current === action) dialog.close();
    } catch (err) {
      if (current === action) { error.textContent = err.message; error.hidden = false; }
    } finally {
      if (current === action) setBusy(false);
    }
  };
  return {
    create:() => show('create'),
    edit:folder => show('edit', folder),
    move:model => show('move', model),
    close() { action = null; setBusy(false); if (dialog.open) dialog.close(); }
  };
}
