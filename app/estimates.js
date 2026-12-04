import { unpackScene } from './scene-binary.js';
import { restoreScene } from './restore-scene.js';
import { startLocalModelScene } from './local-model-scene.js';
import { documentData } from './document-data.js';
import { documentProductionOrderData } from './document-production-order-data.js';

const $ = id => document.getElementById(id);
const fmtMoney = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
const fmtQty = n => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 3 });

let models = [];
let prices = { markupPercent: 35, workPerPart: 0, assemblyCost: 0, deliveryCost: 0, companyName: '', items: {} };
let currentReport = null;
let currentRows = [];
let currentPartCount = 0;
let activeModel = null;

function priceKey(row) {
  return `${row.name.trim().toLowerCase()}|${row.unit}`;
}

function setStatus(text = '') { $('est-status').textContent = text; }
function setError(text = '') {
  $('est-error').textContent = text;
  $('est-error').hidden = !text;
}

async function apiJson(url, opts = {}) {
  const res = await fetch(url, { cache: 'no-store', ...opts });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw Error(data?.error || `Ошибка сервера (${res.status})`);
  return data;
}

async function loadModelSceneData(model) {
  setStatus(`Загружаем модель «${model.title}»…`);
  let sceneData = null;
  try {
    const resp = await fetch(`/api/models/${model.id}/scene`, { cache: 'no-store', headers: { 'X-Model-Revision': String(model.revision) } });
    if (resp.status === 200) {
      const buf = new Uint8Array(await resp.arrayBuffer());
      sceneData = unpackScene(buf).data;
    }
  } catch { /* Fall back to original file */ }

  if (!sceneData) {
    setStatus('Читаем исходный файл модели…');
    const resp = await fetch(`/api/models/${model.id}/file`, { cache: 'no-store' });
    if (!resp.ok) throw Error('Не удалось скачать файл модели.');
    const blob = await resp.blob();
    const file = new File([blob], model.filename);
    const task = startLocalModelScene(file);
    task.onProgress(p => { if (p?.label) setStatus(`${p.label} ${p.detail || ''}`); });
    sceneData = await task.result;
  }

  const { items: manual } = await apiJson(`/api/models/${model.id}/components`).catch(() => ({ items: [] }));
  const root = restoreScene(sceneData);
  const report = documentData(root, { title: model.title, revision: model.revision, manual });
  return report;
}

function buildRows() {
  if (!currentReport) return;
  const qty = Math.max(1, Math.floor(Number($('est-qty').value) || 1));
  const edgeReservePercent = Math.max(0, Number($('est-edge-reserve').value) || 0);
  const order = documentProductionOrderData(currentReport, {
    edgeReservePercent,
    stamp: { product: currentReport.title, quantity: qty },
  });
  currentPartCount = (currentReport.parts || []).length * qty;

  const grouped = [];
  for (const m of order.materials || []) {
    const orderQty = m.orderQuantity ?? m.quantity ?? 0;
    const key = priceKey(m);
    const savedPrice = Number(prices.items?.[key]);
    grouped.push({
      category: m.category || 'Материалы и фурнитура',
      name: m.name,
      code: m.code || '',
      unit: m.unit || 'шт.',
      quantity: orderQty,
      key,
      unitPrice: Number.isFinite(savedPrice) ? savedPrice : 0,
    });
  }

  for (const f of order.facades || []) {
    const areaM2 = ((f.length || 0) * (f.width || 0) / 1e6) * (f.quantity || 1);
    const key = priceKey({ name: f.material || 'Фасад', unit: 'м²' });
    const savedPrice = Number(prices.items?.[key]);
    grouped.push({
      category: 'Фасады (расчёт по м²)',
      name: `${f.name} (${f.material})`,
      code: f.position || '',
      unit: 'м²',
      quantity: Math.round(areaM2 * 1000) / 1000,
      key,
      unitPrice: Number.isFinite(savedPrice) ? savedPrice : 0,
    });
  }

  currentRows = grouped;
  renderTable();
}

function recalculateTotals() {
  const matSum = currentRows.reduce((sum, r) => sum + r.quantity * (Number(r.unitPrice) || 0), 0);
  const workPerPart = Math.max(0, Number($('est-work-part').value) || 0);
  const assembly = Math.max(0, Number($('est-assembly').value) || 0);
  const delivery = Math.max(0, Number($('est-delivery').value) || 0);
  const markup = Math.max(0, Number($('est-markup').value) || 0);

  const workSum = currentPartCount * workPerPart + assembly + delivery;
  const cost = matSum + workSum;
  const total = cost * (1 + markup / 100);

  $('est-sum-materials').textContent = fmtMoney(matSum);
  $('est-sum-work').textContent = fmtMoney(workSum);
  $('est-sum-cost').textContent = fmtMoney(cost);
  $('est-sum-total').textContent = fmtMoney(total);
  const company = $('est-company').value.trim();
  $('est-print-title').textContent = (company ? company + ' — ' : '') + 'Коммерческое предложение';
  $('est-print-meta').textContent = `Проект: ${activeModel?.title || ''} · Изделий: ${$('est-qty').value} шт. · Дата: ${new Date().toLocaleDateString('ru-RU')}`;
  return { matSum, workSum, cost, total };
}

function renderTable() {
  const tbody = $('est-rows');
  tbody.replaceChildren();
  let lastCat = null;
  for (const [idx, row] of currentRows.entries()) {
    if (row.category !== lastCat) {
      lastCat = row.category;
      const trCat = document.createElement('tr');
      trCat.className = 'est-cat';
      const td = document.createElement('td');
      td.colSpan = 6;
      td.textContent = row.category;
      trCat.append(td);
      tbody.append(trCat);
    }
    const tr = document.createElement('tr');
    const tdName = document.createElement('td'); tdName.textContent = row.name;
    const tdCode = document.createElement('td'); tdCode.textContent = row.code || '—';
    const tdUnit = document.createElement('td'); tdUnit.className = 'est-num'; tdUnit.textContent = row.unit;
    const tdQty = document.createElement('td'); tdQty.className = 'est-num'; tdQty.textContent = fmtQty(row.quantity);
    const tdPrice = document.createElement('td'); tdPrice.className = 'est-num';
    const input = document.createElement('input');
    input.type = 'number'; input.min = '0'; input.step = 'any'; input.className = 'est-price-input';
    input.value = String(row.unitPrice || 0);
    const tdSum = document.createElement('td'); tdSum.className = 'est-num';
    tdSum.textContent = fmtMoney(row.quantity * (row.unitPrice || 0));
    input.oninput = () => {
      const val = Math.max(0, Number(input.value) || 0);
      row.unitPrice = val;
      prices.items[row.key] = val;
      tdSum.textContent = fmtMoney(row.quantity * val);
      recalculateTotals();
    };
    tdPrice.append(input);
    tr.append(tdName, tdCode, tdUnit, tdQty, tdPrice, tdSum);
    tbody.append(tr);
  }
  $('est-result').hidden = false;
  $('est-save-model-price').disabled = !activeModel;
  $('est-export-csv').disabled = !currentRows.length;
  $('est-print').disabled = !currentRows.length;
  recalculateTotals();
}

async function selectModel(modelId) {
  setError('');
  activeModel = models.find(m => m.id === modelId) || null;
  if (!activeModel) return;
  try {
    $('est-recalc').disabled = true;
    currentReport = await loadModelSceneData(activeModel);
    buildRows();
    setStatus(`Расчёт готов: ${currentRows.length} позиций (${currentReport.parts.length} деталей).`);
  } catch (err) {
    setError(err.message);
    setStatus('');
  } finally {
    $('est-recalc').disabled = false;
  }
}

async function savePriceList() {
  setError('');
  const payload = {
    markupPercent: Number($('est-markup').value) || 0,
    workPerPart: Number($('est-work-part').value) || 0,
    assemblyCost: Number($('est-assembly').value) || 0,
    deliveryCost: Number($('est-delivery').value) || 0,
    companyName: $('est-company').value.trim(),
    items: prices.items || {},
  };
  const data = await apiJson('/api/prices', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BazisView' },
    body: JSON.stringify(payload),
  });
  prices = data.prices;
  setStatus('Прайс-лист и параметры расчёта сохранены на сервере.');
}

async function saveModelPrice() {
  if (!activeModel) return;
  const { total } = recalculateTotals();
  const rounded = Math.round(total);
  await apiJson(`/api/models/${activeModel.id}/price`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BazisView' },
    body: JSON.stringify({ priceRoubles: String(rounded) }),
  });
  setStatus(`Цена ${fmtMoney(rounded)} записана в карточку «${activeModel.title}».`);
}

function exportCSV() {
  if (!currentRows.length) return;
  const { matSum, workSum, cost, total } = recalculateTotals();
  const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = [
    ['Раздел', 'Наименование', 'Артикул', 'Ед.', 'Количество', 'Цена, ₽', 'Сумма, ₽'].map(esc).join(';'),
    ...currentRows.map(r => [r.category, r.name, r.code, r.unit, r.quantity, r.unitPrice, Math.round(r.quantity * r.unitPrice)].map(esc).join(';')),
    '',
    ['Материалы и фурнитура', Math.round(matSum)].map(esc).join(';'),
    ['Работы, сборка и доставка', Math.round(workSum)].map(esc).join(';'),
    ['Себестоимость', Math.round(cost)].map(esc).join(';'),
    ['Итого КП (' + $('est-markup').value + '% наценка)', Math.round(total)].map(esc).join(';'),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Смета — ${activeModel?.title || 'проект'}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function init() {
  try {
    const [modelsResp, pricesResp] = await Promise.all([apiJson('/api/models'), apiJson('/api/prices')]);
    models = modelsResp.models || [];
    prices = pricesResp.prices || prices;
    $('est-markup').value = prices.markupPercent ?? 35;
    $('est-work-part').value = prices.workPerPart ?? 0;
    $('est-assembly').value = prices.assemblyCost ?? 0;
    $('est-delivery').value = prices.deliveryCost ?? 0;
    $('est-company').value = prices.companyName ?? '';

    const select = $('est-model');
    if (!models.length) {
      select.innerHTML = '<option value="">В библиотеке нет моделей</option>';
      setStatus('Загрузите модель в библиотеку для расчёта сметы.');
      return;
    }
    select.innerHTML = models.map(m => `<option value="${m.id}">${m.title}</option>`).join('');
    const requestedId = new URLSearchParams(location.search).get('model');
    if (requestedId && models.some(m => m.id === requestedId)) select.value = requestedId;
    await selectModel(select.value);
  } catch (err) {
    setError(err.message);
  }
}

$('est-model').onchange = () => selectModel($('est-model').value);
$('est-recalc').onclick = () => selectModel($('est-model').value);
for (const id of ['est-qty', 'est-edge-reserve']) $(id).oninput = () => buildRows();
for (const id of ['est-markup', 'est-work-part', 'est-assembly', 'est-delivery', 'est-company']) $(id).oninput = () => recalculateTotals();
$('est-save-prices').onclick = () => savePriceList().catch(err => setError(err.message));
$('est-save-model-price').onclick = () => saveModelPrice().catch(err => setError(err.message));
$('est-export-csv').onclick = exportCSV;
$('est-print').onclick = () => window.print();

init();
