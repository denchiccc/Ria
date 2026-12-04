import { roomWallElevation } from './room-survey-geometry.js';
import { rectifyRoomPhoto } from './room-survey-photo.js';

const svgNs = 'http://www.w3.org/2000/svg';
const presets = [0, .5, 1];
const axes = [
  ['distance', 'Между точками'],
  ['horizontal', 'По горизонтали'],
  ['vertical', 'По вертикали'],
];
const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2, useGrouping: false });
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const snap = value => Math.round(clamp(value) * 1000) / 1000;
const position = (start, end, fraction) => start.map((value, axis) => value + (end[axis] - value) * fraction);
const newId = () => globalThis.crypto?.randomUUID?.() || 'wall-mark-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
const rectified = new WeakMap();

function html(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function svg(tag, attrs = {}) {
  const node = document.createElementNS(svgNs, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

function button(text, className, click) {
  const node = html('button', className, text);
  node.type = 'button';
  node.addEventListener('click', click);
  return node;
}

function sampleTitle(kind, at) {
  const width = kind === 'widths';
  const labels = width ? ['внизу', 'посередине', 'вверху'] : ['слева', 'посередине', 'справа'];
  const title = width ? 'Ширина' : 'Высота';
  const index = presets.indexOf(at);
  return index === -1 ? title + ' · ' + format.format(at * 100) + '%' : title + ' ' + labels[index];
}

function sampleValue(wall, kind, at) {
  return wall.measurements?.[kind]?.find(sample => sample.at === at)?.value;
}

function writeSample(wall, kind, at, value) {
  const measurements = wall.measurements ||= {};
  const samples = measurements[kind] ||= [];
  const index = samples.findIndex(sample => sample.at === at);
  if (index !== -1) samples.splice(index, 1);
  if (value !== undefined) {
    samples.push({ at, value });
    samples.sort((a, b) => a.at - b.at);
  }
}

function photoRectified(photo, corners) {
  const key = JSON.stringify(corners?.map(corner => corner.map(value => Math.round(value * 1e5) / 1e5)));
  const cache = rectified.get(photo);
  if (cache?.key === key && cache.image === photo.image && cache.corners === JSON.stringify(photo.corners)) return cache.promise;
  const promise = rectifyRoomPhoto(photo, corners);
  rectified.set(photo, { key, image: photo.image, corners: JSON.stringify(photo.corners), promise });
  return promise;
}

function annotationLine(a, b, type) {
  const mid = position(a, b, .5);
  if (type === 'horizontal') return { a: [a[0], mid[1]], b: [b[0], mid[1]], extensions: [[a, [a[0], mid[1]]], [b, [b[0], mid[1]]]] };
  if (type === 'vertical') return { a: [mid[0], a[1]], b: [mid[0], b[1]], extensions: [[a, [mid[0], a[1]]], [b, [mid[0], b[1]]]] };
  return { a, b, extensions: [] };
}

function distanceToSegment(point, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const along = dx || dy ? clamp(((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy)) : 0;
  return Math.hypot(point[0] - a[0] - dx * along, point[1] - a[1] - dy * along);
}

function nearestStation(point, endpoints) {
  let best = 0, distance = Infinity;
  const search = (start, end, steps) => {
    for (let i = 0; i <= steps; i++) {
      const at = start + (end - start) * i / steps;
      const [a, b] = endpoints(at);
      const next = distanceToSegment(point, a, b);
      if (next < distance) {
        distance = next;
        best = at;
      }
    }
  };
  search(0, 1, 32);
  search(clamp(best - 1 / 32), clamp(best + 1 / 32), 32);
  const preset = presets.find(at => Math.abs(at - best) < .012);
  return preset ?? snap(best);
}

function labelPosition(wanted, bounds, occupied, text) {
  const w = Math.max(46, text.length * 7.1 + 16), h = 44;
  let best, penalty = Infinity;
  for (const dy of [0, -29, 29, -54, 54, -78, 78]) {
    for (const dx of [0, -57, 57, -106, 106]) {
      const x = clamp(wanted[0] + dx, w / 2 + 3, bounds.width - w / 2 - 3);
      const y = clamp(wanted[1] + dy, h / 2 + 3, bounds.height - h / 2 - 3);
      const overlap = occupied.reduce((area, other) => area + Math.max(0, (w + other.w) / 2 + 4 - Math.abs(x - other.x)) *
        Math.max(0, (h + other.h) / 2 + 4 - Math.abs(y - other.y)), 0);
      const score = Math.hypot(x - wanted[0], y - wanted[1]) + 3 * overlap;
      if (score >= penalty) continue;
      penalty = score;
      best = { x, y, w, h };
    }
  }
  occupied.push(best);
  return best;
}

export function mountSurveyWall(container, data, wall, side = 'front', options = {}) {
  const { onChange = () => {} } = options;
  const back = side === 'back';
  const uid = newId();
  const toolbar = html('div', 'survey-wall-canvas-tools');
  const hint = html('div', 'survey-wall-canvas-hint');
  hint.setAttribute('aria-live', 'polite');
  const stage = html('div', 'survey-wall-canvas-stage');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'Фасад стены');
  const canvas = svg('svg', { 'aria-hidden': 'true' });
  const cursorLayer = svg('g');
  const labels = html('div', 'survey-wall-canvas-labels');
  const popup = html('div', 'survey-wall-canvas-popup');
  popup.hidden = true;
  stage.append(canvas, labels, popup);
  const root = html('div', 'survey-wall-canvas');
  root.append(toolbar, hint, stage);
  container.replaceChildren(root);

  let elevation = null, plane = null, size = null;
  let tool = null, editor = null, anchor = null, cursor = null;
  let photo = null, photoUrl = null, photoGeneration = 0, photoError = false, mirrorPhoto = false;
  let dead = false;
  const modeButtons = new Map([
    ['widths', button('+ Ширина', 'button secondary', () => changeTool('widths'))],
    ['heights', button('+ Высота', 'button secondary', () => changeTool('heights'))],
    ['photo', button('+ Размер по фото', 'button secondary', () => changeTool('photo'))],
  ]);
  toolbar.append(...modeButtons.values());

  function refreshHint() {
    let text = 'Нажмите на размер, чтобы изменить его.';
    if (!elevation) text = 'Добавьте начало и конец стены.';
    else if (photoError) text = 'Проверьте углы фотографии стены.';
    else if (tool === 'widths') text = 'Выберите на стене высоту замера ширины.';
    else if (tool === 'heights') text = 'Выберите на стене место замера высоты.';
    else if (tool === 'photo') text = anchor ? 'Укажите вторую точку размера.' : 'Укажите первую точку размера.';
    hint.textContent = text;
    for (const [mode, control] of modeButtons) {
      control.disabled = !elevation || mode === 'photo' && !photoUrl;
      control.setAttribute('aria-pressed', String(mode === tool));
    }
  }

  function loadElevation() {
    elevation = roomWallElevation(data, wall.id, side);
    photo = options.photo !== undefined ? options.photo : elevation?.photo ?? wall.photos?.[side] ?? (!back ? wall.photo : null);
    const generation = ++photoGeneration;
    if (!photo?.image || !elevation) {
      photoUrl = null;
      photoError = false;
      refreshHint();
      return;
    }
    photoError = false;
    mirrorPhoto = Boolean(elevation.photoMirrorX && photo === elevation.photo);
    const corners = elevation.textureCorners;
    const destination = mirrorPhoto && corners ? [corners[1], corners[0], corners[3], corners[2]].map(([u, v]) => [1 - u, v]) : corners;
    photoRectified(photo, destination).then(url => {
      if (dead || generation !== photoGeneration) return;
      photoUrl = url;
      refreshHint();
      draw();
    }).catch(() => {
      if (dead || generation !== photoGeneration) return;
      photoUrl = null;
      photoError = true;
      refreshHint();
      draw();
    });
    refreshHint();
  }

  function closeEditor(restore = false) {
    const origin = editor?.origin;
    const kind = editor?.kind;
    editor = null;
    popup.replaceChildren();
    popup.hidden = true;
    draw();
    if (restore && origin) {
      const focus = [...labels.children].find(node => node.dataset.key === origin);
      (focus || modeButtons.get(kind))?.focus({ preventScroll: true });
    }
  }

  function changeTool(next) {
    if (editor) closeEditor();
    tool = tool === next ? null : next;
    anchor = null;
    cursor = null;
    stage.tabIndex = tool ? 0 : -1;
    labels.inert = Boolean(tool);
    refreshHint();
    draw();
    if (tool) stage.focus({ preventScroll: true });
  }

  function adjustPopup(point) {
    if (!size || !editor) return;
    const w = popup.offsetWidth || 230;
    const h = popup.offsetHeight || 146;
    popup.style.left = clamp(point[0] - w / 2, 6, Math.max(6, size.width - w - 6)) + 'px';
    popup.style.top = clamp(point[1] + 27, 6, Math.max(6, size.height - h - 6)) + 'px';
  }

  function openEditor(spec, visualPoint) {
    const annotation = spec.kind === 'photo';
    const title = annotation ? 'Размер по фото' : sampleTitle(spec.kind, spec.visualAt);
    const value = annotation ? spec.mark.value : sampleValue(wall, spec.kind, spec.at);
    const form = html('form', 'survey-wall-canvas-form');
    form.setAttribute('aria-label', title);
    const field = html('label', 'survey-wall-canvas-field', title + ', мм');
    const input = html('input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.required = true;
    input.value = Number.isFinite(value) ? String(value).replace('.', ',') : '';
    field.append(input);
    form.append(field);
    let axis;
    if (annotation) {
      const type = html('label', 'survey-wall-canvas-field', 'Направление');
      axis = html('select');
      for (const [id, label] of axes) {
        const option = html('option', '', label);
        option.value = id;
        axis.append(option);
      }
      axis.value = spec.mark.type ?? 'distance';
      axis.onchange = () => { editor.mark.type = axis.value; draw(); };
      type.append(axis);
      form.append(type);
    }
    const error = html('div', 'survey-wall-canvas-error');
    error.id = uid + '-error';
    error.setAttribute('aria-live', 'polite');
    input.setAttribute('aria-describedby', error.id);
    form.append(error);
    const actions = html('div', 'survey-wall-canvas-actions');
    const save = html('button', 'button primary', 'Применить');
    save.type = 'submit';
    actions.append(save, button('Отмена', 'button secondary', () => closeEditor(true)));
    if (value !== undefined || annotation && spec.saved) {
      actions.append(button('Убрать', 'button secondary survey-wall-canvas-remove', () => commit(undefined)));
    }
    form.append(actions);

    function commit(amount) {
      if (annotation) {
        const list = wall.annotations ||= [];
        const index = list.findIndex(item => item.id === spec.mark.id);
        if (amount === undefined) {
          if (index !== -1) list.splice(index, 1);
        } else {
          const mark = { ...editor.mark, value: amount };
          if (index === -1) list.push(mark);
          else list[index] = mark;
        }
      } else {
        writeSample(wall, spec.kind, spec.at, amount);
      }
      loadElevation();
      closeEditor(true);
      onChange(wall, { kind: spec.kind });
    }

    form.onsubmit = event => {
      event.preventDefault();
      const raw = input.value.trim().replace(',', '.');
      const amount = Number(raw);
      if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !(Number.isFinite(amount) && amount > 0)) {
        input.setAttribute('aria-invalid', 'true');
        error.textContent = 'Введите размер больше нуля.';
        input.focus();
        adjustPopup(editor.point);
        return;
      }
      if (annotation) {
        const a = editor.mark.a, b = editor.mark.b, type = editor.mark.type;
        if ((type === 'horizontal' && a[0] === b[0]) || (type === 'vertical' && a[1] === b[1])) {
          error.textContent = 'У этих точек нет расстояния в выбранном направлении.';
          adjustPopup(editor.point);
          return;
        }
      }
      commit(amount);
    };
    input.oninput = () => { input.removeAttribute('aria-invalid'); error.textContent = ''; };
    popup.replaceChildren(form);
    popup.hidden = false;
    editor = { ...spec, mark: annotation ? { ...spec.mark } : null, point: visualPoint };
    adjustPopup(visualPoint);
    input.focus({ preventScroll: true });
    input.select();
    draw();
  }

  function endpoints(kind, at) {
    const points = kind === 'widths' ? [elevation.point(0, at), elevation.point(1, at)]
      : [elevation.point(at, 0), elevation.point(at, 1)];
    return points.map(([x, y]) => [plane.x + x * plane.scale, plane.y + y * plane.scale]);
  }

  function toPixels([u, v]) {
    return [plane.x + u * plane.width, plane.y + v * plane.height];
  }

  function pick(point) {
    if (!tool || !plane || editor) return;
    if (tool !== 'photo') {
      const kind = tool;
      const visualAt = nearestStation(toPixels(point), at => endpoints(kind, at));
      const reference = elevation.stationReversed && kind === 'heights' ? snap(1 - visualAt) : visualAt;
      const existing = wall.measurements?.[kind]?.find(sample => Math.abs(sample.at - reference) < .002);
      const at = existing?.at ?? reference;
      const origin = kind + ':' + at;
      changeTool(kind);
      openEditor({ kind, at, visualAt, origin }, toPixels(point));
      return;
    }
    if (!anchor) {
      anchor = point;
      refreshHint();
      draw();
      return;
    }
    if (Math.hypot(anchor[0] - point[0], anchor[1] - point[1]) < .004) return;
    const mark = { id: newId(), side, type: 'distance', a: anchor, b: point };
    changeTool('photo');
    openEditor({ kind: 'photo', mark, origin: mark.id }, toPixels(position(mark.a, mark.b, .5)));
  }

  function stagePoint(event) {
    if (!plane) return null;
    const bounds = stage.getBoundingClientRect();
    const u = (event.clientX - bounds.left - stage.clientLeft - plane.x) / plane.width;
    const v = (event.clientY - bounds.top - stage.clientTop - plane.y) / plane.height;
    if (u < -.045 || u > 1.045 || v < -.045 || v > 1.045) return null;
    return [snap(u), snap(v)];
  }

  stage.addEventListener('click', event => {
    if (event.target.closest('button, form')) return;
    if (!tool && editor) closeEditor(true);
    const point = stagePoint(event);
    if (point) pick(point);
  });
  stage.addEventListener('pointermove', event => {
    if (!tool || event.pointerType === 'touch') return;
    cursor = stagePoint(event);
    drawCursor();
  });
  stage.addEventListener('pointerleave', () => {
    if (!cursor) return;
    cursor = null;
    drawCursor();
  });
  stage.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (editor || tool)) {
      event.preventDefault();
      event.stopPropagation();
      if (editor) closeEditor(true);
      else changeTool(tool);
      return;
    }
    if (!tool || event.target !== stage) return;
    const delta = event.shiftKey ? .005 : .025;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      pick(cursor ?? [.5, .5]);
      return;
    }
    const offsets = { ArrowLeft: [-delta, 0], ArrowRight: [delta, 0], ArrowUp: [0, -delta], ArrowDown: [0, delta] };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    cursor = (cursor ?? [.5, .5]).map((value, axis) => snap(value + offset[axis]));
    drawCursor();
  });

  function drawCursor() {
    const elements = [];
    const line = (a, b, style) => elements.push(svg('line', {
      x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'survey-wall-canvas-line ' + style,
    }));
    const dot = ([x, y]) => elements.push(svg('circle', {
      cx: x, cy: y, r: 3, class: 'survey-wall-canvas-dot survey-wall-canvas-mark',
    }));
    if (tool && cursor && plane) {
      const p = toPixels(cursor);
      if (tool === 'photo') {
        dot(p);
        if (anchor) line(toPixels(anchor), p, 'survey-wall-canvas-mark survey-wall-canvas-leader');
      } else {
        const at = nearestStation(p, station => endpoints(tool, station));
        line(...endpoints(tool, at), 'survey-wall-canvas-guide');
      }
    }
    if (anchor && plane) dot(toPixels(anchor));
    cursorLayer.replaceChildren(...elements);
  }

  function draw() {
    if (dead) return;
    const focusedChip = labels.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const width = stage.clientWidth, height = stage.clientHeight;
    size = { width, height };
    if (!width || !height || !elevation) {
      plane = null;
      canvas.replaceChildren();
      labels.replaceChildren();
      return;
    }
    const insetX = width < 460 ? 44 : 64;
    const scale = Math.min(Math.max(1, width - insetX * 2) / elevation.width, Math.max(1, height - 98) / elevation.height);
    const w = elevation.width * scale, h = elevation.height * scale;
    plane = { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h, scale };
    canvas.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    stage.dataset.picking = String(Boolean(tool));
    const path = elevation.triangles.map(triangle => 'M' + triangle.map(index => {
      const [x, y] = elevation.points[index];
      return [plane.x + x * scale, plane.y + y * scale].join(' ');
    }).join('L') + 'Z').join('');
    const clip = svg('clipPath', { id: uid + '-clip' });
    clip.append(svg('path', { d: path }));
    const defs = svg('defs');
    defs.append(clip);
    const scene = [defs, svg('path', { d: path, class: 'survey-wall-canvas-surface' })];
    if (photoUrl) {
      const group = svg('g', { 'clip-path': 'url(#' + uid + '-clip)' });
      const attrs = { href: photoUrl, x: plane.x, y: plane.y, width: w, height: h,
        preserveAspectRatio: 'none', class: 'survey-wall-canvas-photo' };
      if (mirrorPhoto) attrs.transform = 'translate(' + (2 * plane.x + w) + ' 0) scale(-1 1)';
      group.append(svg('image', attrs));
      scene.push(group);
    }
    const outline = elevation.outline.map(edge => 'M' + edge.map(([x, y]) => [plane.x + x * scale, plane.y + y * scale].join(' ')).join('L')).join('');
    scene.push(svg('path', { d: outline, class: 'survey-wall-canvas-outline' }));

    const controls = [], placed = [];
    const drawLine = (a, b, style = '') => scene.push(svg('line', {
      x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'survey-wall-canvas-line ' + style,
    }));
    const pointDot = (point, className = '') => scene.push(svg('circle', { cx: point[0], cy: point[1], r: 3, class: 'survey-wall-canvas-dot ' + className }));
    function measureLine(a, b, style) {
      drawLine(a, b, style);
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const tick = [3 * (dx - dy) / len, 3 * (dy + dx) / len];
      for (const point of [a, b]) {
        drawLine([point[0] - tick[0], point[1] - tick[1]], [point[0] + tick[0], point[1] + tick[1]], style);
      }
    }
    function addLabel(point, preferred, spec, value, title, style) {
      const display = Number.isFinite(value) ? format.format(value) : '—';
      const box = labelPosition(preferred, size, placed, display);
      const center = [box.x, box.y];
      if (Math.hypot(point[0] - center[0], point[1] - center[1]) > 11) drawLine(point, center, 'survey-wall-canvas-leader ' + style);
      if (editor?.origin === spec.origin) editor.point = center;
      const chip = button(display, 'survey-wall-canvas-chip ' + style, () => {
        if (tool) changeTool(tool);
        openEditor(spec, center);
      });
      chip.dataset.key = spec.origin;
      chip.setAttribute('aria-label', title + (display === '—' ? ', ввести размер' : ', ' + display + ' мм'));
      chip.title = title + (display === '—' ? '' : ' · ' + display + ' мм');
      chip.dataset.empty = String(display === '—');
      chip.style.left = box.x - box.w / 2 + 'px';
      chip.style.top = box.y - box.h / 2 + 'px';
      chip.style.width = box.w + 'px';
      chip.style.height = box.h + 'px';
      controls.push(chip);
    }
    const samples = [];
    for (const kind of ['widths', 'heights']) {
      const width = kind === 'widths';
      const stations = new Set(presets);
      for (const sample of wall.measurements?.[kind] ?? []) {
        if (Number.isFinite(sample.at) && sample.at >= 0 && sample.at <= 1) stations.add(sample.at);
      }
      for (const at of stations) {
        const visualAt = elevation.stationReversed && !width ? 1 - at : at;
        samples.push({ kind, at, visualAt, origin: kind + ':' + at });
      }
    }
    samples.sort((a, b) => Number(presets.includes(b.at)) - Number(presets.includes(a.at)));
    for (const spec of samples) {
      const width = spec.kind === 'widths';
      const [a, b] = endpoints(spec.kind, spec.visualAt);
      const style = width ? 'survey-wall-canvas-width' : 'survey-wall-canvas-height';
      const value = sampleValue(wall, spec.kind, spec.at);
      measureLine(a, b, Number.isFinite(value) ? style : style + ' survey-wall-canvas-empty');
      const point = position(a, b, width ? .5 : .65);
      const shift = spec.visualAt === 0 ? -25 : spec.visualAt === 1 ? 25 : 0;
      const preferred = width ? [point[0], point[1] - shift] : [point[0] + shift, point[1]];
      addLabel(point, preferred, spec, value, sampleTitle(spec.kind, spec.visualAt), style);
    }
    const isPoint = point => Array.isArray(point) && point.length === 2 && point.every(value => Number.isFinite(value) && value >= 0 && value <= 1);
    const marks = (wall.annotations ?? []).filter(mark => mark?.side === side && isPoint(mark.a) && isPoint(mark.b));
    if (editor?.kind === 'photo') {
      const index = marks.findIndex(mark => mark.id === editor.mark.id);
      if (index === -1) marks.push(editor.mark);
      else marks[index] = editor.mark;
    }
    for (const mark of marks) {
      const a = toPixels(mark.a), b = toPixels(mark.b);
      const line = annotationLine(a, b, mark.type);
      const style = 'survey-wall-canvas-mark';
      for (const [from, to] of line.extensions) drawLine(from, to, 'survey-wall-canvas-leader ' + style);
      measureLine(line.a, line.b, style);
      pointDot(a, style);
      pointDot(b, style);
      const point = position(line.a, line.b, .5);
      addLabel(point, [point[0], point[1] - 25], { kind: 'photo', mark, saved: Number.isFinite(mark.value), origin: mark.id },
        mark.value, 'Размер по фото', style);
    }
    canvas.replaceChildren(...scene, cursorLayer);
    labels.replaceChildren(...controls);
    if (focusedChip) controls.find(control => control.dataset.key === focusedChip)?.focus({ preventScroll: true });
    drawCursor();
  }

  const observer = new ResizeObserver(() => { draw(); if (editor) adjustPopup(editor.point); });
  observer.observe(stage);
  loadElevation();
  draw();
  return () => {
    dead = true;
    observer.disconnect();
    root.remove();
  };
}
