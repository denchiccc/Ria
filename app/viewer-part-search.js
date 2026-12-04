import {documentInventoryPart} from './document-inventory-part.js';

const MAX_RESULTS = 80;
const normalize = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').trim().replace(/\s+/gu, ' ');
const cleanNumber = value => normalize(value).replace(/^(?:поз(?:иция)?[.\s:№#]*|no[.\s:]*|#)\s*/u, '');
const cleanDesignation = value => normalize(value).replace(/^(?:обозн\.|обозначение\s*:)\s*/u, '');

export function viewerPartReference(node, fallback = '') {
  const designation = String(node?.userData?.bazisDesignation ?? '').trim();
  const nativePosition = String(node?.userData?.bazisPosition ?? '').trim();
  const record = fallback && typeof fallback === 'object' ? fallback : null;
  const assigned = String((record ? record.displayNumber || record.number : fallback) || '');
  const position = nativePosition || (designation ? '' : assigned);
  const value = nativePosition || designation || assigned;
  const kind = nativePosition ? 'position' : designation ? 'designation' : 'inventory';
  return {designation, position, value, kind};
}

function catalog(parts, numbers) {
  const positions = new Map(numbers.map(record => [record.node, record]));
  return parts.map(node => {
    const {name, material, drawing} = documentInventoryPart(node);
    const blocks = [];
    for (let parent = node.parent; parent; parent = parent.parent) {
      if ([1002, 1005].includes(parent.userData.type) && parent.name.trim()) blocks.unshift(parent.name.trim());
    }
    const {designation, position, value} = viewerPartReference(node, positions.get(node));
    const id = String(node.userData.objectId ?? drawing?.id ?? '');
    const title = name || drawing?.name || 'Деталь';
    return {
      node, title, designation, position, value, id, material, block: blocks.join(' / '),
      fields: {
        name: normalize(title), position: cleanNumber(position), id: cleanNumber(id),
        reference: cleanDesignation(cleanNumber(value)), designation: cleanDesignation(designation),
        material: normalize(material), block: normalize(blocks.join(' / '))
      }
    };
  });
}

function matchScore(fields, mode, query) {
  const score = (value, term) => {
    if (!term || !value) return 0;
    if (value === term) return 3;
    if (value.startsWith(term)) return 2;
    return value.includes(term) ? 1 : 0;
  };
  if (mode === 'position' || mode === 'id') return score(fields[mode], cleanNumber(query));
  if (mode !== 'all' && mode !== 'designation') return score(fields[mode], query);
  const number = cleanNumber(query);
  const referenceTerm = cleanDesignation(number);
  let referenceScore = Math.max(score(fields.reference, referenceTerm), score(fields.designation, referenceTerm));
  // A numbered branch is a dot-delimited prefix. Searching 01.02 must
  // include 01.02.03, while leaving 01.021 and 11.01.02 out.
  if (referenceScore < 3 && /^\d+(?:\.\d+)*$/u.test(referenceTerm)) {
    referenceScore = [fields.reference,fields.designation].some(value=>value.startsWith(referenceTerm + '.')) ? 2 : 0;
  }
  if (mode === 'designation') return referenceScore;
  return Math.max(
    referenceScore, score(fields.id, number), score(fields.name, query),
    score(fields.material, query), score(fields.block, query)
  );
}

export class ViewerPartSearch {
  constructor({button, viewport, visibility, select}) {
    this.button = button;
    this.visibility = visibility;
    this.select = select;
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'app-dialog part-search-dialog';
    this.dialog.setAttribute('aria-labelledby', 'part-search-title');
    this.dialog.innerHTML = `
      <button class="icon-button dialog-close" type="button" aria-label="Закрыть поиск"><svg aria-hidden="true"><use href="#i-close"/></svg></button>
      <h2 id="part-search-title">Поиск детали</h2>
      <form class="part-search-form">
        <label>Искать по
          <select name="field">
            <option value="designation">Обозначению / позиции</option>
            <option value="all">Всем параметрам</option>
            <option value="position">Позиции</option>
            <option value="name">Названию детали</option>
            <option value="id">ID детали в файле</option>
            <option value="material">Материалу</option>
            <option value="block">Названию блока или группы</option>
          </select>
        </label>
        <label>Запрос
          <input type="search" name="query" autocomplete="off" maxlength="180" required>
        </label>
        <button class="button primary" type="submit"><svg aria-hidden="true"><use href="#i-search"/></svg>Найти</button>
      </form>
      <p class="part-search-status" role="status"></p>
      <ul class="part-search-results" aria-label="Найденные детали"></ul>`;
    viewport.append(this.dialog);
    this.form = this.dialog.querySelector('form');
    this.mode = this.form.elements.field;
    this.input = this.form.elements.query;
    this.status = this.dialog.querySelector('[role=status]');
    this.results = this.dialog.querySelector('ul');
    this.request = 0;
    this.button.onclick = () => {
      if (!this.parts.length || this.button.disabled || this.dialog.open) return;
      this.dialog.showModal();
    };
    this.dialog.querySelector('.dialog-close').onclick = () => this.dialog.close();
    this.form.onsubmit = event => {
      event.preventDefault();
      void this.search();
    };
    this.form.oninput = () => this.clearResults();
    this.reset();
  }

  reset() {
    this.parts = [];
    this.getNumbers = null;
    this.catalog = null;
    this.clearResults();
    this.form.reset();
    this.button.hidden = true;
    if (this.dialog.open) this.dialog.close();
  }

  setParts(parts, getNumbers) {
    this.reset();
    this.parts = parts;
    this.getNumbers = getNumbers;
    this.button.hidden = !parts.length;
  }

  setBusy(busy) {
    this.button.disabled = busy;
    if (busy && this.dialog.open) this.dialog.close();
  }

  clearResults() {
    this.request++;
    this.status.textContent = '';
    this.results.replaceChildren();
  }

  async search() {
    this.clearResults();
    const query = normalize(this.input.value);
    if (!query) {
      this.status.textContent = 'Введите запрос для поиска.';
      return;
    }
    const request = this.request, mode = this.mode.value;
    if (!this.catalog) {
      this.status.textContent = 'Читаем детали модели…';
      const parts = this.parts;
      this.catalog = this.getNumbers().then(numbers => catalog(parts, numbers));
    }
    const pending = this.catalog;
    let rows;
    try {
      rows = await pending;
    } catch (error) {
      if (this.catalog === pending) this.catalog = null;
      if (request === this.request) this.status.textContent = 'Не удалось прочитать детали. Попробуйте ещё раз.';
      console.error('Ошибка поиска деталей', error);
      return;
    }
    if (request !== this.request) return;
    const matches = rows.map(row => ({row, score: matchScore(row.fields, mode, query)}))
      .filter(match => match.score).sort((a, b) => b.score - a.score);
    if (!matches.length) {
      this.status.textContent = 'Детали не найдены.';
      return;
    }
    const total = matches.length.toLocaleString('ru-RU');
    this.status.textContent = matches.length > MAX_RESULTS
      ? 'Найдено: ' + total + '. Показаны первые ' + MAX_RESULTS + '. Уточните запрос.'
      : 'Найдено: ' + total + '.';
    this.results.replaceChildren(...matches.slice(0, MAX_RESULTS).map(({row}) => this.result(row)));
  }

  result({node, title, designation, position, id, block, material}) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'part-search-result';
    const visibility = this.visibility(node);
    button.disabled = visibility === 'unavailable';
    const heading = document.createElement('strong');
    heading.textContent = title;
    const identity = document.createElement('span');
    identity.textContent = [
      position && 'Поз. ' + position,
      designation && 'Обозн. ' + designation,
      id && 'ID ' + id, block,
      visibility === 'hidden' && 'Скрыта · нажмите, чтобы показать',
      visibility === 'unavailable' && 'Скрыта настройками вида'
    ].filter(Boolean).join(' · ');
    button.append(heading);
    if (identity.textContent) button.append(identity);
    if (material) {
      const info = document.createElement('span');
      info.textContent = material;
      button.append(info);
    }
    button.onclick = () => {
      if (this.visibility(node) === 'unavailable') return;
      this.dialog.close();
      this.select(node);
    };
    row.append(button);
    return row;
  }
}
