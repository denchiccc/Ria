export function installBazisPublish({ api }) {
  const element = name => document.getElementById(`bazis-publish-${name}`);
  const dialog = element('dialog'), key = element('key'), status = element('status'), error = element('error');
  const generate = element('generate'), revoke = element('revoke'), secret = element('secret');
  const endpoint = '/api/bazis-publish/key';
  let generation = 0;

  function render({ createdAt, key: newKey = '' }) {
    const active = !!createdAt;
    key.value = newKey;
    secret.hidden = !newKey;
    status.textContent = active
      ? 'Ключ активен. Если создать новый, скрипт запросит его при следующей загрузке.'
      : 'Создайте личный ключ для скрипта.';
    generate.textContent = active ? 'Создать новый ключ' : 'Создать ключ';
    revoke.hidden = !active;
  }

  async function request(method) {
    const current = ++generation;
    generate.disabled = revoke.disabled = true;
    error.hidden = true;
    try {
      const result = await api(endpoint,{method});
      if (current === generation && dialog.open) render(result);
    } catch (e) {
      if (current === generation && dialog.open) {
        error.textContent = e.message;
        error.hidden = false;
      }
    } finally {
      if (current === generation && dialog.open) generate.disabled = revoke.disabled = false;
    }
  }

  element('open').onclick = () => {
    render({createdAt:null});
    status.textContent = 'Проверяем ключ…';
    dialog.showModal();
    void request('GET');
  };
  element('close').onclick = () => dialog.close();
  generate.onclick = () => void request('POST');
  revoke.onclick = () => void request('DELETE');
  element('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(key.value);
      if (dialog.open) status.textContent = 'Ключ скопирован.';
    } catch {
      if (dialog.open) {
        key.focus();
        key.select();
        status.textContent = 'Ключ выделен. Скопируйте его вручную.';
      }
    }
  };
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    generation++;
    key.value = '';
    secret.hidden = true;
  });
}
