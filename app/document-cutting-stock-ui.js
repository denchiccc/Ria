const endpoint = '/api/cutting-stock';
const perPage = 16;
const projectFilter = 'project';
const allFilter = 'all';
const format = new Intl.NumberFormat('ru', { maximumFractionDigits: 4 });
const kindName = { sheet: 'Лист', remnant: 'Остаток' };

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function option(value, label) {
  const node = element('option', null, label);
  node.value = value;
  return node;
}

function button(label, action, secondaryClass = '') {
  const node = element('button', 'button secondary' + (secondaryClass ? ' ' + secondaryClass : ''), label);
  node.type = 'button';
  node.dataset.action = action;
  return node;
}

export function createCuttingStockUI(container, { request, onSelect, onClose }) {
  container.classList.add('cutting-stock-panel');
  container.hidden = true;
  container.innerHTML = `
    <div class="cutting-stock-header">
      <div>
        <h3>Склад листов и остатков</h3>
        <p>Отметьте заготовки, которые можно использовать в этом раскрое.</p>
      </div>
      <div class="cutting-stock-actions">
        <button type="button" class="button primary" data-action="add">Добавить заготовку</button>
        <button type="button" class="button secondary" data-action="close">Закрыть склад</button>
      </div>
    </div>
    <form class="cutting-stock-form" hidden>
      <h4></h4>
      <div class="cutting-stock-form-fields">
        <label class="cutting-stock-wide">Материал<select name="material" required></select></label>
        <label>Тип<select name="kind"><option value="remnant">Остаток</option><option value="sheet">Лист</option></select></label>
        <label>Количество, шт.<input name="quantity" type="number" inputmode="numeric" min="1" max="100000" step="1" required></label>
        <label>Длина, мм<input name="length" type="number" inputmode="decimal" min="0.000001" max="100000" step="any" required></label>
        <label>Ширина, мм<input name="width" type="number" inputmode="decimal" min="0.000001" max="100000" step="any" required></label>
        <label>Рисунок<select name="grainAxis"><option value="x">Вдоль длины</option><option value="y">Вдоль ширины</option></select></label>
        <label>Название <input name="name" type="text" maxlength="160" placeholder="По размерам, если пусто" autocomplete="off"></label>
      </div>
      <label class="cutting-stock-check"><input name="trim" type="checkbox"> Обрезать края по настройкам раскроя</label>
      <p class="documents-option-note">Для уже подрезанной заготовки снимите галочку, чтобы использовать её полный формат.</p>
      <div class="cutting-stock-actions">
        <button type="submit" class="button primary">Сохранить на склад</button>
        <button type="button" class="button secondary" data-action="cancel-edit">Отмена</button>
      </div>
    </form>
    <div class="cutting-stock-filters">
      <label>Материал<select data-field="filter"></select></label>
      <label>Найти заготовку<input type="search" data-field="search" placeholder="Название или размер" autocomplete="off"></label>
      <button type="button" class="button secondary" data-action="refresh">Обновить</button>
    </div>
    <p class="cutting-stock-error" role="alert" hidden></p>
    <p class="cutting-stock-state" role="status" aria-live="polite"></p>
    <ul class="cutting-stock-list" aria-label="Заготовки на складе"></ul>
    <div class="cutting-stock-pagination" hidden>
      <button type="button" class="button secondary" data-action="prev">Назад</button>
      <span role="status"></span>
      <button type="button" class="button secondary" data-action="next">Далее</button>
    </div>
    <div class="cutting-stock-footer">
      <p role="status" aria-live="polite"></p>
      <button type="button" class="button primary" data-action="use">Подключить к раскрою</button>
    </div>`;

  const form = container.querySelector('form');
  const fields = form.elements;
  const list = container.querySelector('.cutting-stock-list');
  const state = container.querySelector('.cutting-stock-state');
  const error = container.querySelector('.cutting-stock-error');
  const filter = container.querySelector('[data-field=filter]');
  const search = container.querySelector('[data-field=search]');
  const pager = container.querySelector('.cutting-stock-pagination');
  const footer = container.querySelector('.cutting-stock-footer');
  const action = name => container.querySelector(`[data-action=${name}]`);
  let items = [], materials = new Map(), selected = new Set(), page = 0, opening = 0;
  let editing = null, deleteId = '', loading = false, ready = false, busy = false, totalPages = 0;
  let returnFocus;

  function materialsWithStock() {
    const combined = new Map(materials);
    for (const item of items) {
      if (!combined.has(item.materialKey)) combined.set(item.materialKey, item.material);
    }
    return combined;
  }

  function materialLabel(key, material) {
    let thickness;
    try { [, thickness] = JSON.parse(key); } catch { return material; }
    return Number.isFinite(thickness) ? material + ' · ' + format.format(thickness) + ' мм' : material;
  }

  function updateFilters() {
    const chosen = filter.value || (materials.size ? projectFilter : allFilter);
    const options = [option(projectFilter, 'Материалы проекта'), option(allFilter, 'Все материалы склада')];
    for (const [key, label] of materialsWithStock()) options.push(option(key, materialLabel(key, label)));
    filter.replaceChildren(...options);
    filter.value = options.some(entry => entry.value === chosen) ? chosen : allFilter;
  }

  function showError(message = '') {
    error.textContent = message;
    error.hidden = !message;
  }

  function rowFor(item) {
    const row = element('li', 'cutting-stock-row');
    row.dataset.id = item.id;
    const summary = element('div', 'cutting-stock-summary');
    const title = element('strong', null, item.name);
    const detail = element('span', null,
      `${kindName[item.kind]} · ${format.format(item.length)} × ${format.format(item.width)} мм · ${item.material}`);
    summary.append(title, detail);
    const amounts = element('div', 'cutting-stock-amounts');
    amounts.append(element('span', item.available ? 'cutting-stock-available' : null, `Доступно ${item.available} шт.`));
    if (item.reserved) amounts.append(element('span', null, `В резерве ${item.reserved} шт.`));
    row.append(summary, amounts);

    const actions = element('div', 'cutting-stock-actions cutting-stock-row-actions');
    if (materials.has(item.materialKey)) {
      const use = element('label', 'cutting-stock-check');
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.stockId = item.id;
      checkbox.checked = selected.has(item.id);
      checkbox.disabled = busy || !item.available && !checkbox.checked;
      checkbox.setAttribute('aria-label', `Включить в раскрой: ${item.name}`);
      use.append(checkbox, document.createTextNode('В раскрой'));
      actions.append(use);
    }
    if (deleteId === item.id) {
      actions.append(element('span', 'cutting-stock-delete-note', 'Удалить со склада?'),
        button('Удалить', 'confirm-delete', 'cutting-stock-delete'), button('Отмена', 'cancel-delete'));
    } else {
      const edit = button('Изменить', 'edit');
      const remove = button('Удалить', 'delete', 'cutting-stock-delete');
      edit.disabled = remove.disabled = busy || item.reserved > 0;
      if (item.reserved) edit.title = remove.title = 'Запись в резерве';
      actions.append(edit, remove);
    }
    row.append(actions);
    return row;
  }

  function picked() {
    return items.filter(item => selected.has(item.id) && item.available > 0 && materials.has(item.materialKey));
  }

  function updateFooter() {
    const count = picked().length;
    footer.querySelector('p').textContent = count ? `Выбрано позиций: ${count}` : 'Заготовки для расчёта не выбраны.';
    action('use').disabled = !ready || loading || busy;
    action('use').textContent = count ? 'Подключить к раскрою' : 'Применить выбор';
  }

  function render() {
    const query = search.value.trim().toLocaleLowerCase('ru');
    const match = items.filter(item => {
      if (filter.value === projectFilter && !materials.has(item.materialKey)) return false;
      if (![projectFilter, allFilter].includes(filter.value) && item.materialKey !== filter.value) return false;
      const searchText = `${item.name} ${item.material} ${item.length} × ${item.width}`.toLocaleLowerCase('ru');
      return !query || query.split(/\s+/u).every(term => searchText.includes(term));
    });
    totalPages = Math.ceil(match.length / perPage);
    page = Math.max(0, Math.min(page, totalPages - 1));
    list.replaceChildren(...match.slice(page * perPage, (page + 1) * perPage).map(rowFor));
    pager.hidden = totalPages <= 1;
    action('prev').disabled = page === 0;
    action('next').disabled = page + 1 >= totalPages;
    pager.querySelector('span').textContent = `Страница ${page + 1} из ${totalPages}`;
    action('add').disabled = !ready || busy || loading || !materialsWithStock().size;
    action('refresh').disabled = busy || loading;
    action('close').disabled = busy;
    state.textContent = loading ? 'Загружаем склад…' : !ready ? 'Склад пока недоступен.' : match.length ? ''
      : items.length ? 'По этому фильтру заготовок нет.' : 'Склад пуст. Добавьте лист или остаток материала.';
    updateFooter();
  }

  function hideForm() {
    editing = null;
    form.reset();
    form.hidden = true;
  }

  async function load() {
    const token = opening;
    loading = true;
    showError();
    render();
    try {
      const result = await request(endpoint);
      if (token !== opening) return;
      items = result.items;
      ready = true;
      updateFilters();
    } catch (cause) {
      if (token === opening) showError(cause.message || 'Не удалось загрузить склад.');
    } finally {
      if (token === opening) {
        loading = false;
        render();
      }
    }
  }

  function openForm(item = null, opener) {
    editing = item;
    returnFocus = opener;
    deleteId = '';
    form.reset();
    form.querySelector('h4').textContent = item ? 'Изменить заготовку' : 'Добавить заготовку';
    const labels = materialsWithStock();
    fields.material.replaceChildren(...[...labels].map(([key, label]) => option(key, materialLabel(key, label))));
    const initialMaterial = item?.materialKey ?? (labels.has(filter.value) ? filter.value : labels.keys().next().value);
    fields.material.value = initialMaterial;
    fields.kind.value = item?.kind ?? 'remnant';
    fields.grainAxis.value = item?.grainAxis ?? 'x';
    fields.quantity.value = item?.quantity || 1;
    fields.namedItem('length').value = item?.length ?? '';
    fields.width.value = item?.width ?? '';
    fields.name.value = item?.name ?? '';
    fields.trim.checked = item?.trim ?? false;
    form.hidden = false;
    showError();
    fields.material.focus();
  }

  async function save(event) {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    const token = opening, item = editing;
    const { value: materialKey } = fields.material;
    const { value: kind } = fields.kind;
    const length = fields.namedItem('length').valueAsNumber, width = fields.width.valueAsNumber;
    const body = {
      name: fields.name.value.trim() || `${kindName[kind]} ${format.format(length)} × ${format.format(width)}`,
      materialKey, material: materialsWithStock().get(materialKey), kind, length, width,
      quantity: fields.quantity.valueAsNumber, grainAxis: fields.grainAxis.value, trim: fields.trim.checked,
      ...(item && { version: item.version }),
    };
    busy = true;
    showError();
    render();
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      const response = await request(item ? endpoint + '/' + item.id : endpoint, { method: item ? 'PUT' : 'POST', body });
      if (token !== opening) return;
      items = [response.item, ...items.filter(row => row.id !== response.item.id)];
      page = 0;
      search.value = '';
      if (filter.value !== allFilter && filter.value !== materialKey) filter.value = materialKey;
      updateFilters();
      filter.value = filter.value || materialKey;
      hideForm();
    } catch (cause) {
      if (token === opening) showError(cause.message || 'Не удалось сохранить заготовку.');
    } finally {
      if (token === opening) {
        submit.disabled = false;
        busy = false;
        render();
        if (form.hidden) action('add').focus();
      }
    }
  }

  async function remove(item) {
    const token = opening;
    busy = true;
    showError();
    render();
    try {
      await request(`${endpoint}/${item.id}?version=${item.version}`, { method: 'DELETE' });
      if (token !== opening) return;
      items = items.filter(row => row.id !== item.id);
      selected.delete(item.id);
      deleteId = '';
      updateFilters();
    } catch (cause) {
      if (token === opening) showError(cause.message || 'Не удалось удалить заготовку.');
    } finally {
      if (token === opening) {
        busy = false;
        render();
        action('refresh').focus();
      }
    }
  }

  function close() {
    opening++;
    container.hidden = true;
    busy = false;
    hideForm();
    showError();
  }

  async function useSelection() {
    const token = opening;
    busy = true;
    showError();
    render();
    try {
      await onSelect(picked());
      if (token === opening) {
        close();
        onClose?.();
      }
    } catch (cause) {
      if (token === opening) {
        busy = false;
        showError(cause.message || 'Не удалось подключить заготовки к расчёту.');
        render();
      }
    }
  }

  form.addEventListener('submit', save);
  search.addEventListener('input', () => { page = 0; render(); });
  filter.addEventListener('change', () => { page = 0; render(); });
  container.addEventListener('change', event => {
    const input = event.target;
    if (!input.dataset.stockId) return;
    if (input.checked) selected.add(input.dataset.stockId);
    else selected.delete(input.dataset.stockId);
    updateFooter();
  });
  container.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target || !container.contains(target)) return;
    const type = target.dataset.action;
    const item = items.find(row => row.id === target.closest('[data-id]')?.dataset.id);
    if (type === 'close') { close(); onClose?.(); }
    else if (type === 'refresh') load();
    else if (type === 'add') openForm(null, target);
    else if (type === 'edit' && item) openForm(item, target);
    else if (type === 'cancel-edit' && !busy) { hideForm(); (returnFocus?.isConnected ? returnFocus : action('add')).focus(); }
    else if (type === 'prev' || type === 'next') { page += type === 'prev' ? -1 : 1; render(); }
    else if (type === 'delete' && item && !busy) {
      deleteId = item.id;
      render();
      action('confirm-delete').focus();
    } else if (type === 'cancel-delete' && item && !busy) {
      deleteId = '';
      render();
      list.querySelector(`[data-id="${item.id}"] [data-action=delete]`)?.focus();
    } else if (type === 'confirm-delete' && item && !busy) remove(item);
    else if (type === 'use' && !busy) useSelection();
  });

  function open(currentMaterials, selectedIds = []) {
    opening++;
    container.hidden = false;
    items = [];
    selected = new Set(selectedIds);
    materials = new Map(currentMaterials.map(material => [material.key, material.material]));
    page = 0;
    deleteId = '';
    busy = ready = false;
    form.querySelector('[type=submit]').disabled = false;
    hideForm();
    search.value = '';
    filter.replaceChildren();
    updateFilters();
    action('close').focus();
    return load();
  }

  return { open, close };
}
