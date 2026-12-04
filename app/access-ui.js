const $ = id => document.getElementById(id);
export const roleNames = { constructor: 'Пользователь', assembler: 'Пользователь', client: 'Пользователь' };
let group = [], selectedModel = null, sharing = [], selection = new Set(), busy = false, generation = 0;
async function request(path, method = 'GET', data) {
  const response = await fetch(path, { method, cache: 'no-store', headers: { 'X-Requested-With':'BazisView', ...(data === undefined ? {} : {'Content-Type':'application/json'}) }, body: data === undefined ? undefined : JSON.stringify(data) });
  const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Не удалось изменить доступ.'); return result;
}
function error(id, message = '') { $(id).textContent = message; $(id).hidden = !message; }
function person(member) {
  const block = document.createElement('div'); block.className = 'person-info';
  const name = document.createElement('strong'), email = document.createElement('span');
  name.textContent = member.name; email.textContent = member.email;
  block.append(name,email); return block;
}
function groupRows() {
  $('group-count').textContent = `Участников: ${group.length}`;
  const fragment = document.createDocumentFragment();
  for (const member of group) {
    const row = document.createElement('div'); row.className = 'member-row';
    const info = person(member), count = document.createElement('span'); count.textContent = `Моделей с доступом: ${member.modelCount}`; info.append(count);
    const remove = document.createElement('button'); remove.className = 'text-button'; remove.textContent = 'Убрать'; remove.setAttribute('aria-label', `Убрать из группы: ${member.name}`); remove.disabled = busy;
    remove.onclick = () => {
      const confirm = document.createElement('div'); confirm.className = 'member-confirm';
      const text = document.createElement('p'); text.textContent = `Убрать ${member.name} из группы и закрыть доступ ко всем вашим моделям?`;
      const yes = document.createElement('button'), no = document.createElement('button'); yes.className = 'button danger'; yes.textContent = 'Убрать из группы'; no.className = 'button secondary'; no.textContent = 'Отмена';
      no.onclick = groupRows; yes.onclick = async () => {
        busy = true; yes.disabled = no.disabled = true; $('group-add').disabled = true; error('group-error');
        try { group = (await request(`/api/group/${member.id}`, 'DELETE')).members; $('group-message').textContent = 'Участник убран. Доступ к вашим моделям закрыт.'; }
        catch(e) { error('group-error',e.message); }
        finally { busy = false; $('group-add').disabled = false; groupRows(); }
      };
      confirm.append(text,yes,no); row.replaceChildren(confirm); yes.focus();
    };
    row.append(info,remove); fragment.append(row);
  }
  $('group-list').replaceChildren(fragment); $('group-empty').hidden = group.length > 0;
}
export async function openGroup() {
  if (busy) return; const id = ++generation; error('group-error'); $('group-message').textContent = 'Загружаем участников…'; $('group-list').replaceChildren(); $('group-empty').hidden = true;
  if (!$('group-dialog').open) $('group-dialog').showModal(); $('group-add').disabled = true;
  try { const result = await request('/api/group'); if (id !== generation) return; group = result.members; groupRows(); $('group-message').textContent = ''; }
  catch(e) { if (id === generation) error('group-error',e.message); }
  finally { if (id === generation) $('group-add').disabled = false; }
}
$('group-form').onsubmit = async e => {
  e.preventDefault(); if (busy) return; busy = true; $('group-add').disabled = true; error('group-error'); groupRows();
  try { group = (await request('/api/group','POST',{email:$('group-email').value})).members; $('group-email').value = ''; $('group-message').textContent = 'Пользователь в группе. Откройте «Доступ» у нужной модели и выберите его.'; }
  catch(e) { error('group-error',e.message); }
  finally { busy = false; $('group-add').disabled = false; groupRows(); }
};
$('group-close').onclick = () => { if (!busy) { ++generation; $('group-dialog').close(); } };
$('group-dialog').addEventListener('cancel', e => { if (busy) e.preventDefault(); else ++generation; });
function shareRows() {
  const fragment = document.createDocumentFragment();
  for (const member of sharing) {
    const row = document.createElement('label'); row.className = 'share-person';
    const input = document.createElement('input'); input.type = 'checkbox'; input.value = member.id; input.checked = selection.has(member.id); input.disabled = busy;
    input.setAttribute('aria-label', `Доступ к модели: ${member.name}`);
    input.onchange = () => { input.checked ? selection.add(member.id) : selection.delete(member.id); $('share-count').textContent = `Выбрано: ${selection.size}`; };
    row.append(input,person(member)); fragment.append(row);
  }
  $('share-list').replaceChildren(fragment); $('share-empty').hidden = sharing.length > 0; $('share-count').textContent = `Выбрано: ${selection.size}`;
}
export async function openSharing(model) {
  if (busy || !model.canManage) return; const id = ++generation; selectedModel = model;
  $('share-title').textContent = model.title; $('share-save').disabled = true; $('share-message').textContent = 'Загружаем доступ…'; error('share-error'); $('share-list').replaceChildren(); $('share-empty').hidden = true;
  if (!$('share-dialog').open) $('share-dialog').showModal();
  try { const result = await request(`/api/models/${model.id}/access`); if (id !== generation) return; sharing = result.members; selection = new Set(result.memberIds); shareRows(); $('share-message').textContent = ''; $('share-save').disabled = false; }
  catch(e) { if (id === generation) error('share-error',e.message); }
}
$('share-save').onclick = async () => {
  if (busy || !selectedModel) return; busy = true; $('share-save').disabled = true; error('share-error'); shareRows();
  try { await request(`/api/models/${selectedModel.id}/access`, 'PUT', {memberIds:[...selection]}); $('share-message').textContent = selection.size ? `Доступ сохранён. Модель доступна выбранным пользователям: ${selection.size}.` : 'Доступ закрыт для всех участников. Модель осталась в вашей библиотеке.'; }
  catch(e) { error('share-error',e.message); }
  finally { busy = false; $('share-save').disabled = false; shareRows(); }
};
$('share-close').onclick = () => { if (!busy) { ++generation; $('share-dialog').close(); } };
$('share-dialog').addEventListener('cancel', e => { if (busy) e.preventDefault(); else ++generation; });
$('share-open-group').onclick = () => { if (!busy) { $('share-dialog').close(); openGroup(); } };
