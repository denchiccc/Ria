import {documentEdgeInventory} from './document-edge-inventory.js';

const decimal = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:3});
const metres = (value, approximate) => (approximate ? '≈ ' : '') + decimal.format(value) + ' м';

export function renderProjectEdges(content, partNumbers, unresolvedEdging) {
  const parts = partNumbers.map(({node,number}) => ({node,number,name:node.name,drawing:node.userData.drawing}));
  const inventory = documentEdgeInventory({parts});
  const incomplete = !inventory.complete || unresolvedEdging;
  content.replaceChildren();

  const note = text => {
    const p = document.createElement('p');
    p.className = 'control-hint';
    p.textContent = text;
    content.append(p);
  };
  if (!inventory.rows.length) {
    note(incomplete ? 'В модели недостаточно данных для расчёта метража кромок.' : 'В модели нет назначенных кромок.');
    return;
  }

  const list = document.createElement('dl');
  list.className = 'project-edge-lengths';
  const addRow = (label, length, detail = '') => {
    const row = document.createElement('div'), name = document.createElement('dt'), value = document.createElement('dd');
    name.textContent = label;
    if (detail) {
      const size = document.createElement('small');
      size.textContent = detail;
      name.append(size);
    }
    value.textContent = length;
    row.append(name,value);
    list.append(row);
    return row;
  };
  const seen = new Set(), repeated = new Set();
  for (const {material} of inventory.rows) {
    if (seen.has(material)) repeated.add(material);
    seen.add(material);
  }
  for (const row of inventory.rows) {
    const dimensions = repeated.has(row.material) ? [
      row.width != null && 'ширина ' + decimal.format(row.width) + ' мм',
      row.thickness != null && 'толщина ' + decimal.format(row.thickness) + ' мм',
    ].filter(Boolean).join(' · ') || 'Размеры не указаны' : '';
    const length = row.unmeasuredAssignments && !row.segments ? '—' : metres(row.cleanMetres,row.approximate);
    addRow(row.material,length,dimensions);
  }
  const measured = inventory.rows.some(row => row.segments);
  addRow(incomplete ? 'Учтено' : 'Итого', incomplete && !measured ? '—' :
    metres(inventory.cleanMetres,inventory.rows.some(row => row.approximate))).className = 'project-edge-total';
  content.append(list);
  if (incomplete) note('Часть данных о кромлении не прочитана или не привязана к контуру. В сумму вошли только измеренные участки.');
}
