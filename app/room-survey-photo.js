const fullImage = [[0, 0], [1, 0], [1, 1], [0, 1]];
const imageLimit = 600 * 1024;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Не удалось открыть фотографию.'));
    image.src = url;
  });
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function compressed(canvas) {
  for (const quality of [0.9, 0.8, 0.65, 0.5]) {
    const url = canvas.toDataURL('image/jpeg', quality);
    if ((url.length - 23) * 0.75 < imageLimit - 3) return url;
  }
  const smaller = makeCanvas(canvas.width / 2, canvas.height / 2);
  smaller.getContext('2d').drawImage(canvas, 0, 0, smaller.width, smaller.height);
  return smaller.toDataURL('image/jpeg', 0.7);
}

async function prepareImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const scale = Math.min(1, 1500 / Math.max(image.width, image.height));
    const canvas = makeCanvas(image.width * scale, image.height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return compressed(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function validQuad(corners) {
  return Array.isArray(corners) && corners.length === 4 && corners.every((point, index) => {
    const next = corners[(index + 1) % 4];
    const last = corners[(index + 2) % 4];
    return Array.isArray(point) && point.length === 2 && point.every(value => Number.isFinite(value) && value >= 0 && value <= 1) &&
      next?.length === 2 && last?.length === 2 &&
      (next[0] - point[0]) * (last[1] - next[1]) - (next[1] - point[1]) * (last[0] - next[0]) > 0.0001;
  });
}

function mapQuad(source, target) {
  const rows = source.flatMap(([x, y], index) => {
    const [u, v] = target[index];
    return [[x, y, 1, 0, 0, 0, -x * u, -y * u, u], [0, 0, 0, x, y, 1, -x * v, -y * v, v]];
  });
  for (let i = 0; i < 8; i++) {
    let pivot = i;
    for (let j = i + 1; j < 8; j++) if (Math.abs(rows[j][i]) > Math.abs(rows[pivot][i])) pivot = j;
    if (Math.abs(rows[pivot][i]) < 1e-10) throw new Error('Разведите углы рамки фотографии.');
    [rows[i], rows[pivot]] = [rows[pivot], rows[i]];
    const divisor = rows[i][i];
    for (let j = i; j < 9; j++) rows[i][j] /= divisor;
    for (let j = 0; j < 8; j++) {
      if (j === i) continue;
      const factor = rows[j][i];
      for (let k = i; k < 9; k++) rows[j][k] -= rows[i][k] * factor;
    }
  }
  return rows.map(row => row[8]);
}

export async function rectifyRoomPhoto(photo, destination = fullImage) {
  if (!validQuad(photo?.corners) || !validQuad(destination)) throw new Error('Проверьте четыре угла фото стены.');
  const image = await loadImage(photo.image);
  const source = makeCanvas(image.width, image.height);
  const context = source.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, source.width, source.height).data;
  const distance = (a, b) => Math.hypot((a[0] - b[0]) * source.width, (a[1] - b[1]) * source.height);
  const [tl, tr, br, bl] = photo.corners;
  const output = makeCanvas(Math.max(distance(tl, tr), distance(bl, br)), Math.max(distance(tl, bl), distance(tr, br)));
  const out = output.getContext('2d');
  const corrected = out.createImageData(output.width, output.height);
  const [a, b, c, d, e, f, g, h] = mapQuad(destination, photo.corners);
  for (let row = 0; row < output.height; row++) {
    const y = (row + 0.5) / output.height;
    for (let col = 0; col < output.width; col++) {
      const x = (col + 0.5) / output.width;
      const denominator = g * x + h * y + 1;
      const u = Math.max(0, Math.min(source.width - 1, ((a * x + b * y + c) / denominator) * (source.width - 1)));
      const v = Math.max(0, Math.min(source.height - 1, ((d * x + e * y + f) / denominator) * (source.height - 1)));
      const px = Math.floor(u), py = Math.floor(v);
      const fx = u - px, fy = v - py;
      const p = (py * source.width + px) * 4;
      const right = px < source.width - 1 ? 4 : 0;
      const down = py < source.height - 1 ? source.width * 4 : 0;
      const i = (row * output.width + col) * 4;
      for (let k = 0; k < 3; k++) {
        const top = pixels[p + k] * (1 - fx) + pixels[p + right + k] * fx;
        const bottom = pixels[p + down + k] * (1 - fx) + pixels[p + down + right + k] * fx;
        corrected.data[i + k] = top * (1 - fy) + bottom * fy;
      }
      corrected.data[i + 3] = 255;
    }
  }
  out.putImageData(corrected, 0, 0);
  return compressed(output);
}

const svgNs = 'http://www.w3.org/2000/svg';
const cornersLabels = ['Левый верхний угол', 'Правый верхний угол', 'Правый нижний угол', 'Левый нижний угол'];

export function editRoomPhoto(container, initial, onChange) {
  let current = initial ?? null;
  let active = true;
  const controls = document.createElement('div');
  controls.className = 'survey-photo-controls';
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'image/*';
  picker.hidden = true;
  const camera=picker.cloneNode();
  camera.setAttribute('capture','environment');
  const take=document.createElement('button');
  take.type='button';
  take.className='button secondary';
  take.textContent='Снять фото';
  take.hidden=!matchMedia('(pointer:coarse)').matches;
  take.onclick=() => camera.click();
  const choose = document.createElement('button');
  choose.type = 'button';
  choose.className = 'button secondary';
  choose.onclick = () => picker.click();
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'button secondary';
  remove.textContent = 'Убрать фото';
  remove.onclick = () => {
    current = null;
    draw();
    onChange(null);
  };
  const status = document.createElement('div');
  status.className = 'survey-photo-status';
  status.setAttribute('aria-live', 'polite');
  const stage = document.createElement('div');
  stage.className = 'survey-photo-stage';
  controls.append(take,choose,remove,picker,camera);
  container.replaceChildren(controls, status, stage);

  function draw() {
    choose.textContent = current ? 'Выбрать другое фото' : 'Выбрать фото';
    remove.hidden = !current;
    stage.replaceChildren();
    if (!current) return;
    const image = document.createElement('img');
    image.src = current.image;
    image.alt = 'Фотография стены';
    image.draggable = false;
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const outline = document.createElementNS(svgNs, 'polygon');
    outline.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.append(outline);
    let corners = validQuad(current.corners) ? current.corners : fullImage;
    const handles = corners.map((_, index) => {
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = 'survey-photo-handle';
      handle.setAttribute('aria-label', cornersLabels[index]);
      function move(x, y) {
        const next = corners.map((point, i) => i === index ? [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))] : point);
        if (!validQuad(next)) return false;
        corners = next;
        update();
        return true;
      }
      function save() {
        current = { ...current, corners };
        onChange(current);
      }
      handle.onpointerdown = event => {
        handle.setPointerCapture(event.pointerId);
        event.preventDefault();
      };
      handle.onpointermove = event => {
        if (!handle.hasPointerCapture(event.pointerId)) return;
        const rect = stage.getBoundingClientRect();
        move((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
      };
      handle.onpointerup = event => {
        if (handle.hasPointerCapture(event.pointerId)) save();
      };
      handle.onpointercancel = save;
      handle.onkeydown = event => {
        const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!delta) return;
        event.preventDefault();
        const step = event.shiftKey ? 0.025 : 0.005;
        if (move(corners[index][0] + delta[0] * step, corners[index][1] + delta[1] * step)) save();
      };
      return handle;
    });
    function update() {
      outline.setAttribute('points', corners.map(([x, y]) => x * 100 + ',' + y * 100).join(' '));
      for (const [index, handle] of handles.entries()) {
        handle.style.left = corners[index][0] * 100 + '%';
        handle.style.top = corners[index][1] * 100 + '%';
      }
    }
    stage.append(image, svg, ...handles);
    update();
  }
  async function pick(event) {
    const input=event.currentTarget;
    const file=input.files[0];
    input.value='';
    if (!file) return;
    choose.disabled = take.disabled = true;
    status.textContent = 'Готовим фото…';
    try {
      const image = await prepareImage(file);
      if (!active) return;
      current = { image, corners: [[0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94]] };
      draw();
      onChange(current);
      status.textContent = 'Перетащите четыре метки на углы стены.';
    } catch {
      status.textContent = 'Не удалось открыть фото. Выберите JPEG, PNG или WebP.';
    } finally {
      choose.disabled = take.disabled = false;
    }
  }
  picker.onchange = camera.onchange = pick;
  draw();
  if (current) status.textContent = 'Перетащите четыре метки на углы стены.';
  return () => { active = false; };
}
