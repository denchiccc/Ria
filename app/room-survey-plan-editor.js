const svgNamespace = 'http://www.w3.org/2000/svg';
const radians = Math.PI / 180;
const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const round = value => Math.round(value * 1000) / 1000;
const length = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function html(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function svg(tag, attributes, text) {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (text) element.textContent = text;
  return element;
}

function button(label, action) {
  const element = html('button', 'button secondary', label);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function field(form, label, value) {
  const wrap = html('label', 'survey-field', label);
  const input = html('input');
  input.inputMode = 'decimal';
  input.value = String(round(value)).replace('.', ',');
  input.required = true;
  wrap.append(input);
  form.append(wrap);
  return input;
}

function decimal(input, min, max) {
  const text = input.value.trim().replace(',', '.');
  const value = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/u.test(text) ? Number(text) : NaN;
  const valid = Number.isFinite(value) && value >= min && value <= max;
  input.setAttribute('aria-invalid', String(!valid));
  return valid ? value : NaN;
}

function boundaryGraph(data) {
  const graph = new Map();
  for (const { start, end, boundary } of data.walls) {
    if (boundary === false || start === end) continue;
    if (!graph.has(start)) graph.set(start, []);
    if (!graph.has(end)) graph.set(end, []);
    graph.get(start).push(end);
    graph.get(end).push(start);
  }
  return graph;
}

function trace(graph, first) {
  const path = [];
  const seen = new Set();
  let previous, next = first;
  while (next && !seen.has(next)) {
    const adjacent = graph.get(next) ?? [];
    path.push(next);
    if (adjacent.length > 2) return { path, closed: false };
    seen.add(next);
    [previous, next] = [next, adjacent.find(id => id !== previous)];
  }
  return { path, closed: next === first && path.length > 2 };
}

const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

function segmentsConflict(a, b, c, d) {
  const epsilon = .001;
  const common = [a, b].find(node => node.id && (node.id === c.id || node.id === d.id));
  if (common) {
    const u = common === a ? b : a;
    const v = common.id === c.id ? d : c;
    return Math.abs(cross(common, u, v)) < epsilon &&
      (u.x - common.x) * (v.x - common.x) + (u.y - common.y) * (v.y - common.y) > 0;
  }
  const overlaps = axis => Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis])) <=
    Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis])) + epsilon;
  if (!overlaps('x') || !overlaps('y')) return false;
  const side = (p, q, r) => Math.abs(cross(p, q, r)) < epsilon ? 0 : Math.sign(cross(p, q, r));
  return side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0;
}

export function mountSurveyPlan(container, data, { onChange } = {}) {
  const area = html('section', 'survey-sketch');
  const tools = html('div', 'survey-sketch-tools');
  const status = html('p', 'survey-sketch-status');
  status.setAttribute('role', 'status');
  const stage = html('div', 'survey-sketch-stage');
  const picture = svg('svg', { tabindex: 0, role: 'group', 'aria-label': 'План помещения. Стрелки двигают указатель, Enter ставит точку или выбирает ближайший угол.' });
  const marks = svg('g', {});
  const preview = svg('g', { class: 'survey-sketch-preview' });
  picture.append(marks, preview);
  stage.append(picture);
  const zoomTools = html('div', 'survey-sketch-zoom');
  const zoomOut = button('−', () => zoom(1 / 1.35));
  const zoomIn = button('+', () => zoom(1.35));
  zoomOut.setAttribute('aria-label', 'Уменьшить план');
  zoomIn.setAttribute('aria-label', 'Увеличить план');
  zoomTools.append(zoomOut, zoomIn, button('Вписать', fit));
  stage.append(zoomTools);
  const formHost = html('div', 'survey-sketch-selection');
  const history = [];
  let mode = data.walls.length ? 'edit' : 'draw';
  let anchorId, pending, selected, moving, cursor;
  let w = 320, h = 360, scale = .045, cx = 0, cy = 0, ready = false;

  const drawButton = button('Рисовать', () => changeMode('draw'));
  const editButton = button('Править', () => changeMode('edit'));
  const undoButton = button('', undo);
  undoButton.setAttribute('aria-label', 'Отменить');
  undoButton.append(html('span', 'survey-sketch-undo-label', 'Отменить'), svg('svg', {
    viewBox: '0 0 24 24', class: 'survey-sketch-undo-icon', 'aria-hidden': 'true',
  }));
  undoButton.lastChild.append(svg('path', { d: 'M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-2' }));
  const closeButton = button('Замкнуть', () => place(nodeById(closeTarget())));
  closeButton.setAttribute('aria-label', 'Замкнуть контур');
  tools.append(drawButton, editButton, undoButton, closeButton);
  area.append(tools, status, stage, formHost);
  container.replaceChildren(area);

  const nodeById = id => data.nodes.find(node => node.id === id);
  const anchor = () => nodeById(anchorId) ?? pending;
  const screen = ({ x, y }) => [w / 2 + (x - cx) * scale, h / 2 - (y - cy) * scale];
  const world = ([x, y]) => ({ x: cx + (x - w / 2) / scale, y: cy + (h / 2 - y) / scale });
  const grid = () => scale >= .05 ? 100 : scale >= .02 ? 200 : scale >= .009 ? 500 : 1000;

  function closeTarget(graph = boundaryGraph(data)) {
    if (mode !== 'draw' || !anchorId) return null;
    if (graph.get(anchorId)?.length !== 1) return null;
    const path = trace(graph, anchorId).path;
    const end = path.at(-1);
    return path.length >= 3 && graph.get(end)?.length === 1 ? end : null;
  }

  function changeMode(value) {
    if (mode === value && !moving) return;
    mode = value;
    anchorId = pending = moving = cursor = null;
    render();
  }

  function showStatus(text) {
    status.textContent = text || (moving ? 'Нажмите на новое место угла.' : mode === 'edit'
      ? 'Выберите стену или угол на плане.' : anchor()
        ? closeTarget() ? 'Поставьте следующий угол или нажмите на первый, чтобы замкнуть контур.' : 'Поставьте следующий угол.'
        : 'Нажмите на сетку, чтобы начать контур, или на конец незамкнутой стены.');
    status.classList.toggle('is-error', Boolean(text));
  }

  function saveUndo() {
    history.push({ nodes: data.nodes.map(node => ({ ...node })), walls: data.walls.map(wall => ({ ...wall })), mode, anchorId, pending, selected });
    if (history.length > 40) history.shift();
  }

  function commit() {
    cursor = null;
    render();
    onChange?.(data);
  }

  function undo() {
    if (pending) {
      pending = cursor = null;
      render();
      return;
    }
    const state = history.pop();
    if (!state) return;
    ({ nodes: data.nodes, walls: data.walls, mode, anchorId, pending, selected } = state);
    moving = null;
    commit();
  }

  function point(value) {
    return { id: crypto.randomUUID(), x: value.x, y: value.y, floor: 0, ceiling: Number(data.defaultCeiling) > 0 ? Number(data.defaultCeiling) : 2500 };
  }

  function place(value) {
    if (!value) return;
    const from = anchor();
    const graph = boundaryGraph(data);
    if (value.id && (graph.get(value.id)?.length ?? 0) > 1) {
      showStatus('Этот угол уже соединён с двух сторон. Начните с конца контура или со свободной точки.');
      return;
    }
    if (!from) {
      anchorId = value.id ?? null;
      pending = value.id ? null : value;
      render();
      return;
    }
    if (length(from, value) < 1) return;
    const start = from.id ? from : point(from);
    const end = value.id ? value : point(value);
    for (const wall of data.walls) {
      if (wall.boundary === false) continue;
      const a = nodeById(wall.start), b = nodeById(wall.end);
      if (a && b && segmentsConflict(start, end, a, b)) {
        showStatus('Стена пересекается с контуром. Выберите другую точку.');
        return;
      }
    }
    const closing = end.id === closeTarget();
    saveUndo();
    if (!from.id) data.nodes.push(start);
    if (!value.id) data.nodes.push(end);
    const names = new Set(data.walls.map(wall => wall.name));
    let index = 1;
    while (names.has('Стена ' + index)) index++;
    const wall = { id: crypto.randomUUID(), start: start.id, end: end.id, name: 'Стена ' + index, openings: [], features: [], measurements: { widths: [], heights: [] } };
    data.walls.push(wall);
    pending = null;
    anchorId = closing ? null : end.id;
    selected = { wall: wall.id };
    if (closing) mode = 'edit';
    commit();
  }

  function moveNode(node, location, angleWall, turn) {
    if (length(node, location) < .001) return true;
    const moved = { ...node, ...location, id: node.id };
    const at = id => id === node.id ? moved : nodeById(id);
    const changedWalls = data.walls.filter(wall => wall.start === node.id || wall.end === node.id);
    for (const wall of changedWalls) {
      const a = at(wall.start), b = at(wall.end);
      if (!a || !b || length(a, b) < 1) {
        showStatus('После переноса длина каждой стены должна быть хотя бы 1 мм.');
        return false;
      }
      if (wall.boundary === false) continue;
      for (const other of data.walls) {
        if (other === wall || other.boundary === false) continue;
        const c = at(other.start), d = at(other.end);
        if (c && d && segmentsConflict(a, b, c, d)) {
          showStatus('После переноса стены пересекутся. Выберите другое место.');
          return false;
        }
      }
    }
    saveUndo();
    node.x = moved.x;
    node.y = moved.y;
    if (angleWall?.angleFrom && Number.isFinite(turn)) angleWall.angleFrom = { ...angleWall.angleFrom, turn };
    moving = null;
    if (screen(node).some((value, index) => value < 15 || value > (index ? h : w) - 15)) fit(false);
    commit();
    return true;
  }

  function removeWall(wall) {
    saveUndo();
    data.walls = data.walls.filter(item => item !== wall);
    const used = new Set(data.walls.flatMap(item => [item.start, item.end]));
    data.nodes = data.nodes.filter(node => ![wall.start, wall.end].includes(node.id) || used.has(node.id));
    for (const item of data.walls) if (item.angleFrom?.wallId === wall.id) delete item.angleFrom;
    selected = null;
    commit();
  }

  function fit(renderNow = true) {
    const nodes = data.nodes.filter(node => Number.isFinite(node.x) && Number.isFinite(node.y));
    const xs = nodes.map(node => node.x), ys = nodes.map(node => node.y);
    const left = nodes.length ? Math.min(...xs) : -2500;
    const right = nodes.length ? Math.max(...xs) : 2500;
    const bottom = nodes.length ? Math.min(...ys) : -1600;
    const top = nodes.length ? Math.max(...ys) : 1600;
    cx = (left + right) / 2;
    cy = (bottom + top) / 2;
    scale = clamp(Math.min((w - 68) / Math.max(1200, right - left), (h - 82) / Math.max(1200, top - bottom)), .001, .3);
    if (renderNow) paint();
  }

  function zoom(factor) {
    scale = clamp(scale * factor, .001, .3);
    paint();
  }

  function addLine(target, a, b, className) {
    const [x1, y1] = screen(a), [x2, y2] = screen(b);
    target.append(svg('line', { x1, y1, x2, y2, class: className }));
  }

  function addSize(target, a, b) {
    const [x1, y1] = screen(a), [x2, y2] = screen(b);
    const distance = Math.hypot(x2 - x1, y2 - y1);
    if (distance < 25) return;
    const sign = x2 < x1 || x1 === x2 && y2 > y1 ? -1 : 1;
    const x = (x1 + x2) / 2 + sign * (y2 - y1) * 11 / distance;
    const y = (y1 + y2) / 2 - sign * (x2 - x1) * 11 / distance;
    target.append(svg('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: 'survey-sketch-size' }, format.format(length(a, b))));
  }

  function paint() {
    const gridSize = grid();
    const largeGrid = gridSize * 5;
    const origin = world([0, h]), end = world([w, 0]);
    const background = document.createDocumentFragment();
    const visualStep = gridSize * scale >= 5 ? gridSize : largeGrid;
    for (let x = Math.ceil(origin.x / visualStep) * visualStep; x < end.x; x += visualStep) {
      addLine(background, { x, y: origin.y }, { x, y: end.y }, x % largeGrid === 0 ? 'survey-sketch-grid major' : 'survey-sketch-grid');
    }
    for (let y = Math.ceil(origin.y / visualStep) * visualStep; y < end.y; y += visualStep) {
      addLine(background, { x: origin.x, y }, { x: end.x, y }, y % largeGrid === 0 ? 'survey-sketch-grid major' : 'survey-sketch-grid');
    }
    const graph = boundaryGraph(data);
    const nodesById = new Map(data.nodes.map(node => [node.id, node]));
    const closeAt = closeTarget(graph);
    const traced = new Set();
    for (const [first, adjacent] of graph) {
      if (traced.has(first) || adjacent.length !== 2) continue;
      const path = trace(graph, first);
      for (const id of path.path) traced.add(id);
      if (!path.closed) continue;
      const nodes = path.path.map(id => nodesById.get(id)).filter(Boolean);
      if (nodes.length === path.path.length) background.append(svg('polygon', { points: nodes.map(node => screen(node).join(',')).join(' '), class: 'survey-sketch-room' }));
    }
    for (const wall of data.walls) {
      const a = nodesById.get(wall.start), b = nodesById.get(wall.end);
      if (!a || !b) continue;
      addLine(background, a, b, 'survey-sketch-wall' + (wall.id === selected?.wall ? ' selected' : '') + (wall.boundary === false ? ' partition' : ''));
      addSize(background, a, b);
    }
    const activeAnchor = anchor();
    for (const node of [...data.nodes, ...(pending ? [pending] : [])]) {
      const [x, y] = screen(node);
      const active = node === activeAnchor || node.id && node.id === selected?.node;
      background.append(svg('circle', { cx: x, cy: y, r: active ? 6 : 4, class: 'survey-sketch-point' + (active ? ' selected' : '') + (node.id && node.id === closeAt ? ' closing' : '') }));
    }
    const bar = Math.min(largeGrid, gridSize * Math.max(1, Math.floor((w - 38) / scale / gridSize)));
    background.append(svg('path', { d: 'M 14 29 v 6 h ' + bar * scale + ' v -6', class: 'survey-sketch-scale' }), svg('text', { x: 14, y: 21, class: 'survey-sketch-size' }, format.format(bar) + ' мм'));
    marks.replaceChildren(background);
    paintPreview(cursor);
  }

  function paintPreview(value) {
    preview.replaceChildren();
    if (!value) return;
    const from = moving ? nodeById(moving) : anchor();
    if (from && length(from, value) > .001) {
      addLine(preview, from, value, 'survey-sketch-guide');
      addSize(preview, from, value);
    }
    const [x, y] = screen(value);
    preview.append(svg('circle', { cx: x, cy: y, r: value.id ? 8 : 5, class: 'survey-sketch-cursor' }));
  }

  function renderSelection() {
    formHost.replaceChildren();
    if (mode !== 'edit' || !selected) return;
    const node = nodeById(selected.node);
    const wall = data.walls.find(item => item.id === selected.wall);
    if (!node && !wall) return;
    const form = html('form', 'survey-sketch-edit');
    form.append(html('strong', 'survey-sketch-edit-title', wall?.name || 'Угол'));
    const apply = html('button', 'button secondary', 'Изменить');
    apply.type = 'submit';
    if (node) {
      const xInput = field(form, 'X, мм', node.x), yInput = field(form, 'Y, мм', node.y);
      form.onsubmit = event => {
        event.preventDefault();
        const x = decimal(xInput, -1000000, 1000000), y = decimal(yInput, -1000000, 1000000);
        if (Number.isFinite(x) && Number.isFinite(y)) moveNode(node, { x, y });
        else showStatus('Введите координаты угла в миллиметрах.');
      };
      form.append(apply, button('Перенести на плане', () => {
        moving = node.id;
        showStatus();
        picture.focus();
      }));
    } else {
      const a = nodeById(wall.start), b = nodeById(wall.end);
      if (!a || !b) return;
      const previous = data.walls.find(item => item.id === wall.angleFrom?.wallId && (item.start === a.id || item.end === a.id)) ||
        data.walls.slice(0, data.walls.indexOf(wall)).findLast(item => item.end === a.id);
      const before = previous ? nodeById(previous.start === a.id ? previous.end : previous.start) : null;
      const baseAngle = before ? direction(before, a) : 0;
      const delta = direction(a, b) - baseAngle;
      const currentAngle = Math.atan2(Math.sin(delta), Math.cos(delta)) / radians;
      const lengthInput = field(form, 'Длина, мм', length(a, b));
      const angleInput = field(form, before ? 'Поворот, °' : 'Направление, °', currentAngle);
      angleInput.title = 'Положительный угол поворачивает налево, отрицательный направо.';
      if (data.walls.some(item => item !== wall && [item.start, item.end].includes(b.id))) {
        form.append(html('p', 'survey-sketch-edit-hint', 'Изменение сдвигает конечный угол и связанную с ним стену.'));
      }
      form.onsubmit = event => {
        event.preventDefault();
        const distance = decimal(lengthInput, 1, 1000000), angle = decimal(angleInput, -180, 180);
        if (!Number.isFinite(distance) || !Number.isFinite(angle)) {
          showStatus('Укажите длину от 1 мм и угол от −180° до 180°.');
          return;
        }
        const heading = baseAngle + angle * radians;
        moveNode(b, { x: round(a.x + distance * Math.cos(heading)), y: round(a.y + distance * Math.sin(heading)) }, before && wall.angleFrom?.wallId === previous.id ? wall : null, angle);
      };
      form.append(apply, button('Удалить стену', () => removeWall(wall)));
    }
    formHost.append(form);
  }

  function render() {
    drawButton.setAttribute('aria-pressed', String(mode === 'draw'));
    editButton.setAttribute('aria-pressed', String(mode === 'edit'));
    undoButton.disabled = !pending && !history.length;
    closeButton.disabled = !closeTarget();
    showStatus();
    paint();
    renderSelection();
  }

  function nearestNode(value, excluded) {
    let nearest, best = 17 / scale;
    for (const node of data.nodes) {
      const distance = length(value, node);
      if (node.id !== excluded && distance < best) { nearest = node; best = distance; }
    }
    return nearest;
  }

  function snapped(value, input = 'mouse') {
    if (!moving) {
      const node = nearestNode(value);
      if (node) return node;
    }
    const step = grid();
    const x = Math.round(value.x / step) * step, y = Math.round(value.y / step) * step;
    const a = anchor();
    if (!a) return { x, y };
    const dx = Math.abs(value.x - a.x), dy = Math.abs(value.y - a.y);
    const reach = (input === 'touch' ? 14 : 9) / scale;
    if (dx < dy && dx <= reach) return { x: a.x, y };
    if (dy < dx && dy <= reach) return { x, y: a.y };
    return { x, y };
  }

  function selectAt(value) {
    const node = nearestNode(value);
    if (node) selected = { node: node.id };
    else {
      let closest, best = 16 / scale;
      for (const wall of data.walls) {
        const a = nodeById(wall.start), b = nodeById(wall.end);
        if (!a || !b) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const t = clamp(((value.x - a.x) * dx + (value.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
        const distance = length(value, { x: a.x + t * dx, y: a.y + t * dy });
        if (distance < best) { closest = wall; best = distance; }
      }
      selected = closest ? { wall: closest.id } : null;
    }
    render();
  }

  function act(value, input) {
    if (moving) moveNode(nodeById(moving), snapped(value, input));
    else if (mode === 'draw') place(snapped(value, input));
    else selectAt(value);
  }

  function local(event) {
    const rect = picture.getBoundingClientRect();
    return world([event.clientX - rect.left, event.clientY - rect.top]);
  }

  picture.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || mode === 'edit' && !moving) return;
    cursor = snapped(local(event), event.pointerType);
    paintPreview(cursor);
  });
  picture.addEventListener('pointerleave', () => { cursor = null; paintPreview(null); });
  picture.addEventListener('click', event => { if (event.detail) act(local(event), event.pointerType); });
  picture.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey)) undo();
    else if (event.key === 'Escape') { anchorId = pending = moving = cursor = null; render(); }
    else if (event.key === 'Enter' || event.key === ' ') act(cursor ?? world([w / 2, h / 2]), 'keyboard');
    else if (event.key.startsWith('Arrow')) {
      const position = cursor ?? { x: cx, y: cy };
      const step = grid();
      cursor = {
        x: position.x + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0),
        y: position.y + (event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0),
      };
      paintPreview(cursor);
    } else return;
    event.preventDefault();
  });

  const resize = new ResizeObserver(([entry]) => {
    w = Math.max(1, entry.contentRect.width);
    h = Math.max(1, entry.contentRect.height);
    if (w < 2 || h < 2) return;
    picture.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    if (!ready) { fit(false); ready = true; }
    paint();
  });
  resize.observe(stage);
  render();
  const cleanup = () => { resize.disconnect(); area.remove(); };
  cleanup.refresh = () => render();
  return cleanup;
}
