export function installBazisPublish() {
  const element = name => document.getElementById(`bazis-publish-${name}`);
  const dialog = element('dialog'), key = element('key'), status = element('status'), error = element('error');
  const generate = element('generate'), revoke = element('revoke'), secret = element('secret');
  const signin = element('signin');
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
    error.hidden = signin.hidden = true;
    let allowed = true;
    try {
      const response = await fetch('/api/bazis-publish/key', {
        method, cache:'no-store', credentials:'same-origin',
        headers:{'X-Requested-With':'BazisView'}, signal:AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (current !== generation || !dialog.open) return;
      if (!response.ok) {
        signin.hidden = response.status !== 401;
        allowed = response.status !== 401 && response.status !== 403;
        throw new Error(result.error || 'Не удалось выполнить запрос.');
      }
      render(result);
    } catch (e) {
      if (current === generation && dialog.open) {
        error.textContent = e.message;
        error.hidden = false;
      }
    } finally {
      if (current === generation && dialog.open) generate.disabled = revoke.disabled = !allowed;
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
