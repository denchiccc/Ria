import * as THREE from '/vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { roomPlan, roomSurfaces } from './room-survey-geometry.js';
import { editRoomPhoto, rectifyRoomPhoto } from './room-survey-photo.js';

export { editRoomPhoto };

const svgNamespace = 'http://www.w3.org/2000/svg';
function svgElement(name, attributes) {
  const node = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

export function renderRoomPlan(container, data, { selectedWallId, onSelectWall, onSelectPoint, onPlacePoint } = {}) {
  const plan = roomPlan(data);
  if (!plan.nodes.length) {
    container.textContent = 'Добавьте первую стену, чтобы построить план.';
    return;
  }
  const zones = (data.zones ?? []).filter(zone => [zone.x, zone.y, zone.width, zone.depth].every(Number.isFinite));
  const surfacePoints = (data.surfacePoints ?? []).filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
  const all = [
    ...plan.nodes.map(node => node.point),
    ...zones.flatMap(zone => [[zone.x, zone.y], [zone.x + zone.width, zone.y + zone.depth]]),
    ...surfacePoints.map(point => [point.x, point.y]),
  ];
  const minX = Math.min(...all.map(point => point[0]));
  const maxX = Math.max(...all.map(point => point[0]));
  const minY = Math.min(...all.map(point => point[1]));
  const maxY = Math.max(...all.map(point => point[1]));
  const w = 640, h = 350, padding = 58;
  const scale = Math.min((w - padding * 2) / Math.max(1, maxX - minX), (h - padding * 2) / Math.max(1, maxY - minY));
  const translateX = w / 2 - (minX + maxX) * scale / 2;
  const translateY = h / 2 + (minY + maxY) * scale / 2;
  const project = ([x, y]) => [x * scale + translateX, -y * scale + translateY];
  const svg = svgElement('svg', { viewBox: '0 0 ' + w + ' ' + h, class: 'survey-plan-svg', 'aria-label': 'План помещения' });
  if (onPlacePoint) svg.onclick = event => {
    const position = svg.createSVGPoint();
    position.x = event.clientX;
    position.y = event.clientY;
    const point = position.matrixTransform(svg.getScreenCTM().inverse());
    onPlacePoint({ x: Math.round((point.x - translateX) / scale), y: Math.round((translateY - point.y) / scale) });
  };
  for (const room of plan.rooms) svg.append(svgElement('polygon', { class: 'survey-plan-room', points: room.map(point => project(point).join(',')).join(' ') }));
  for (const zone of zones) {
    const [x, y] = project([zone.x, zone.y + zone.depth]);
    svg.append(svgElement('rect', { class: 'survey-plan-obstacle', x, y, width: zone.width * scale, height: zone.depth * scale }));
  }
  for (const wall of plan.walls) {
    const [x1, y1] = project(wall.a);
    const [x2, y2] = project(wall.b);
    const length = Math.hypot(wall.b[0] - wall.a[0], wall.b[1] - wall.a[1]);
    const group = svgElement('g', { class: 'survey-plan-wall' + (selectedWallId === wall.id ? ' is-selected' : ''), role: 'button', tabindex: '0', 'aria-label': wall.name || 'Стена' });
    const select = event => {
      if (onPlacePoint) return;
      event.stopPropagation();
      onSelectWall?.(wall.id);
    };
    group.onclick = select;
    group.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        select(event);
      }
    };
    group.append(svgElement('line', { x1, y1, x2, y2, class: 'survey-plan-target' }), svgElement('line', { x1, y1, x2, y2, class: 'survey-plan-wall-line' }));
    for (const opening of wall.openings) {
      if (!length || !Number.isFinite(opening.offset) || !(opening.width > 0)) continue;
      const start = Math.max(0, opening.offset / length);
      const end = Math.min(1, (opening.offset + opening.width) / length);
      if (end <= start) continue;
      group.append(svgElement('line', { x1: x1 + (x2-x1)*start, y1: y1+(y2-y1)*start, x2: x1+(x2-x1)*end, y2: y1+(y2-y1)*end, class: 'survey-plan-opening' }));
    }
    if (Math.hypot(x2-x1, y2-y1) > 40 || wall.id === selectedWallId) {
      const label = svgElement('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 12, class: 'survey-plan-label', 'text-anchor': 'middle' });
      label.textContent = (wall.name ? wall.name + ' · ' : '') + new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(length);
      group.append(label);
    }
    svg.append(group);
  }
  for (const angle of plan.angles) {
    if (angle.degrees > 179.9) continue;
    const [cx, cy] = project(angle.point);
    const [ax, ay] = project(angle.from), [bx, by] = project(angle.to);
    const da = Math.hypot(ax-cx, ay-cy), db = Math.hypot(bx-cx, by-cy);
    if (da < 25 || db < 25) continue;
    const radius = Math.min(22, da * 0.3, db * 0.3);
    const ux = (ax-cx)/da, uy = (ay-cy)/da, vx = (bx-cx)/db, vy = (by-cy)/db;
    const turn = ux*vy-uy*vx;
    const edge = svgElement('path', {
      class: 'survey-plan-angle', d: ['M',cx+ux*radius,cy+uy*radius,'A',radius,radius,0,0,turn>0?1:0,cx+vx*radius,cy+vy*radius].join(' '),
    });
    const bisector = Math.hypot(ux+vx, uy+vy) || 1;
    const label = svgElement('text', { x:cx+(ux+vx)/bisector*(radius+17), y:cy+(uy+vy)/bisector*(radius+17)+4,
      'text-anchor':'middle', class:'survey-plan-label' });
    label.textContent = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:1}).format(angle.degrees) + '°';
    svg.append(edge,label);
  }
  for (const node of [...plan.nodes, ...surfacePoints.map(point => ({ ...point, point: [point.x, point.y], interior: true }))]) {
    const [cx, cy] = project(node.point);
    const mark = svgElement('circle', { cx, cy, r: node.interior ? 5 : 4, class: 'survey-plan-point' + (node.interior ? ' is-interior' : '') });
    if (onSelectPoint && !onPlacePoint) {
      mark.setAttribute('role', 'button');
      mark.setAttribute('tabindex', '0');
      mark.setAttribute('aria-label', node.name || 'Точка');
      mark.onclick = event => {
        event.stopPropagation();
        onSelectPoint(node.id);
      };
      mark.onkeydown = event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelectPoint(node.id);
        }
      };
    }
    const title = svgElement('title', {});
    title.textContent = node.name || 'Точка';
    mark.append(title);
    svg.append(mark);
  }
  container.replaceChildren(svg);
}

const colors = { wall: 0xe0ded2, 'wall-edge': 0xc8c6b9, floor: 0xbec9bb, ceiling: 0xeeeae0, obstacle: 0xb9a883, feature: 0x365f50 };

export function mountRoomPreview(container, data, {selectedWallId,selectedSide='front',onSelectWall,cameraPose,onCameraChange}={}) {
  const surfaces = roomSurfaces(data);
  if (!surfaces.length) {
    container.textContent = 'Добавьте стену, чтобы открыть 3D.';
    return () => {};
  }
  const stage = document.createElement('div');
  stage.className = 'survey-3d-stage';
  const toolbar = document.createElement('div');
  toolbar.className = 'survey-photo-controls';
  container.replaceChildren(stage, toolbar);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch {
    stage.textContent = '3D недоступно в этом браузере. Замер доступен на плане.';
    return () => {};
  }
  renderer.setClearColor(0xf1f2ed);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','Помещение в 3D');
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc2cabd, 2.3));
  const light = new THREE.DirectionalLight(0xffffff, 1.1);
  light.position.set(500, 3000, 1600);
  scene.add(light);
  const camera = new THREE.PerspectiveCamera(42, 1, 1, 1000000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  const bounds = new THREE.Box3();
  const models = [];
  let disposed = false;
  let showPhotos = true;
  let showCeiling = false;

  function paint() {
    if (!disposed) renderer.render(scene, camera);
  }

  for (const surface of surfaces) {
    const geometry = new THREE.BufferGeometry();
    const positions = surface.points.flatMap(([x, y, z]) => [x, z, -y]);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(surface.triangles.flat());
    if (surface.uvs?.length === surface.points.length) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(surface.uvs.flat(), 2));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox);
    const material = new THREE.MeshStandardMaterial({ color: colors[surface.kind], roughness: 1, side: THREE.DoubleSide });
    const object = new THREE.Mesh(geometry, material);
    object.userData.surveyFace=surface;
    const model = { surface, object, material, texture: null };
    object.visible = surface.kind !== 'ceiling';
    scene.add(object);
    if (surface.kind === 'wall' || surface.kind === 'obstacle') {
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 22), new THREE.LineBasicMaterial({ color: 0x6a766b, transparent: true, opacity: 0.5 }));
      object.add(lines);
    }
    models.push(model);
    updateModel(model);
    if (surface.photo?.image) {
      rectifyRoomPhoto(surface.photo, surface.textureCorners)
        .then(url => {
          if (disposed) return;
          new THREE.TextureLoader().load(url, texture => {
            if (disposed) {
              texture.dispose();
              return;
            }
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
            model.texture = texture;
            updateModel(model);
            paint();
          });
        }).catch(() => {});
    }
  }
  const visibleWalls = models.filter(model => model.surface.wallId && model.surface.side);
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const canvas = renderer.domElement;
  const pointers = new Map();

  function pointerDown(event) {
    if (event.button !== 0) return;
    for (const pointer of pointers.values()) pointer.moved = true;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,moved:pointers.size>0});
  }
  function pointerMove(event) {
    const pointer=pointers.get(event.pointerId);
    if (pointer && Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>7) pointer.moved=true;
  }
  function pointerEnd(event) {
    const pointer=pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    if (event.type!=='pointerup' || !pointer || pointer.moved || !onSelectWall) return;
    const rect=canvas.getBoundingClientRect();
    mouse.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(mouse,camera);
    const hit=ray.intersectObjects(visibleWalls.map(model=>model.object),false)[0];
    const face=hit?.object.userData.surveyFace;
    if (face) onSelectWall(face.wallId,face.side);
  }
  canvas.addEventListener('pointerdown',pointerDown);
  canvas.addEventListener('pointermove',pointerMove);
  canvas.addEventListener('pointerup',pointerEnd);
  canvas.addEventListener('pointercancel',pointerEnd);

  function updateModel({ surface, object, material, texture }) {
    object.visible = surface.kind !== 'ceiling' || showCeiling;
    material.map = showPhotos ? texture : null;
    material.color.set(material.map ? 0xffffff : colors[surface.kind]);
    material.emissive.set(surface.wallId===selectedWallId && surface.side===selectedSide ? 0x18482e : 0x000000);
    material.emissiveIntensity=.6;
    material.needsUpdate = true;
  }
  function fit() {
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3()).length();
    const view = new THREE.Vector3(0.95, 1.65, 1.5).normalize();
    const aspect = Math.min(1, camera.aspect);
    camera.position.copy(center).addScaledVector(view, Math.max(400, size / aspect * 1.42));
    camera.near = Math.max(0.5, size / 8000);
    camera.far = Math.max(10000, size * 20 / aspect);
    camera.updateProjectionMatrix();
    controls.target.copy(center);
    controls.update();
    paint();
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (width && height && !disposed) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      paint();
    }
  }
  const toggle = (label, value, change) => {
    const wrapper = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = value;
    input.onchange = () => {
      change(input.checked);
      models.forEach(updateModel);
      paint();
    };
    wrapper.append(input, document.createTextNode(label));
    toolbar.append(wrapper);
  };
  toggle('Фото стен', true, value => { showPhotos = value; });
  toggle('Потолок', false, value => { showCeiling = value; });
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'button secondary';
  reset.textContent = 'Вписать';
  reset.onclick = fit;
  toolbar.append(reset);
  function cameraChanged() {
    paint();
    onCameraChange?.({position:camera.position.toArray(),target:controls.target.toArray()});
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  controls.addEventListener('change', cameraChanged);
  resize();
  fit();
  if (cameraPose?.position && cameraPose?.target) {
    camera.position.fromArray(cameraPose.position);
    controls.target.fromArray(cameraPose.target);
    controls.update();
    paint();
  }

  const dispose = () => {
    disposed = true;
    observer.disconnect();
    controls.dispose();
    canvas.removeEventListener('pointerdown',pointerDown);
    canvas.removeEventListener('pointermove',pointerMove);
    canvas.removeEventListener('pointerup',pointerEnd);
    canvas.removeEventListener('pointercancel',pointerEnd);
    scene.traverse(object => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
    for (const model of models) model.texture?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  dispose.selectWall=(id,side) => {
    selectedWallId=id;
    selectedSide=side;
    models.forEach(updateModel);
    paint();
  };
  return dispose;
}
