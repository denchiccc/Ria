import * as THREE from '/vendor/three.module.js';

const tolerance = 0.04; // millimetres, used only for stitching coincident contour endpoints
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < tolerance;
const exact = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-8;
export const CONTOUR_SAMPLING_LIMITS = Object.freeze({ errorMm: .05, arcSegments: 4096, contourPoints: 200000 });
const TAU = Math.PI * 2;
const positive = angle => (angle % TAU + TAU) % TAU;
function curvePoints(center, radius, start, delta, minimumSteps = 4) {
  if (!(radius > 0) || !Number.isFinite(radius) || !Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite) || !Number.isFinite(start) || !Number.isFinite(delta) || !delta) throw Error('Некорректная дуга контура.');
  // A fixed angular step visibly facets large furniture radii. Bound the chord
  // error in millimetres; asin remains stable when error/radius is very small.
  const step = Math.min(Math.PI / 24, 4 * Math.asin(Math.sqrt(Math.min(1, CONTOUR_SAMPLING_LIMITS.errorMm / (2 * radius)))));
  const span = Math.abs(delta), direction = Math.sign(delta), steps = Math.max(minimumSteps, Math.ceil(span / step));
  if (!Number.isSafeInteger(steps) || steps > CONTOUR_SAMPLING_LIMITS.arcSegments) throw Error('Слишком сложная дуга контура: превышен предел точности отображения.');
  const entries = Array.from({ length: steps + 1 }, (_, i) => {
    const progress = span * i / steps, angle = start + direction * progress;
    return { progress, point: [center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius] };
  });
  // Exact extrema preserve the physical panel bounds as well as its silhouette.
  for (const [angle, offset] of [[0, [radius, 0]], [Math.PI / 2, [0, radius]], [Math.PI, [-radius, 0]], [Math.PI * 1.5, [0, -radius]]]) {
    const progress = positive(direction * (angle - start));
    if (progress > 1e-12 && progress < span - 1e-12) {
      const point = [center[0] + offset[0], center[1] + offset[1]], coincident = entries.find(entry => Math.abs(entry.progress - progress) < 1e-12);
      if (coincident) coincident.point = point; else entries.push({ progress, point });
    }
  }
  if (entries.length - 1 > CONTOUR_SAMPLING_LIMITS.arcSegments) throw Error('Слишком сложная дуга контура: превышен предел точности отображения.');
  return entries.sort((a, b) => a.progress - b.progress).map(entry => entry.point);
}
export function sample(element) {
  if (element.type === 'line') return [element.a, element.b];
  if (element.type === 'circle') {
    if (!(element.radius > 0)) throw new Error('Некорректный радиус окружности.');
    const points = curvePoints(element.c, element.radius, 0, (element.direction === 0 ? -1 : 1) * TAU, 64);
    points[0] = [element.c[0] + element.radius, element.c[1]]; points[points.length - 1] = points[0];
    return points;
  }
  const start = Math.atan2(element.a[1] - element.c[1], element.a[0] - element.c[0]);
  const end = Math.atan2(element.b[1] - element.c[1], element.b[0] - element.c[0]);
  const radius = Math.hypot(element.a[0] - element.c[0], element.a[1] - element.c[1]);
  const endRadius = Math.hypot(element.b[0] - element.c[0], element.b[1] - element.c[1]);
  if (Math.abs(radius - endRadius) > tolerance || ![0, 1].includes(element.direction)) throw new Error('Неподдерживаемая дуга.');
  let delta = end - start;
  if (element.direction && delta <= 0) delta += 2 * Math.PI;
  if (!element.direction && delta >= 0) delta -= 2 * Math.PI;
  const points = curvePoints(element.c, radius, start, delta);
  points[0] = element.a; points[points.length - 1] = element.b;
  return points;
}
function contains(p, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
export function contourShapes(elements) {
  const pending = [], loops = []; let pointCount = 0;
  for (const element of elements) {
    const points = sample(element); pointCount += points.length;
    if (pointCount > CONTOUR_SAMPLING_LIMITS.contourPoints) throw Error('Слишком сложный контур: превышен предел точек отображения.');
    pending.push(points);
  }
  while (pending.length) {
    let points = pending.shift().slice();
    while (!exact(points[0], points[points.length - 1])) {
      const end = points[points.length - 1];
      // A short real edge can be smaller than the legacy stitch tolerance.
      // Follow an exact continuation before considering approximate closure;
      // otherwise a 0.03 mm rectangle is mistaken for a one-edge closed loop.
      let index = pending.findIndex(p => exact(end, p[0]) || exact(end, p[p.length - 1]));
      if(index < 0){
        if(near(points[0],end))break;
        index = pending.findIndex(p => near(end, p[0]) || near(end, p[p.length - 1]));
      }
      if (index < 0) throw new Error('Контур детали не замкнут.');
      let next = pending.splice(index, 1)[0];
      if (!exact(end,next[0]) && (exact(end,next[next.length-1]) || !near(end,next[0]))) next = next.slice().reverse();
      points.push(...next.slice(1));
    }
    points = points.slice(0, -1).filter((p, i, all) => !i || !exact(p, all[i - 1]));
    if (points.length < 3) throw new Error('Пустой контур детали.');
    const vectors = points.map(p => new THREE.Vector2(...p));
    const area = Math.abs(THREE.ShapeUtils.area(vectors));
    if (area < 1e-10) throw new Error('Контур нулевой площади.');
    loops.push({ points, vectors, area });
  }
  loops.sort((a, b) => b.area - a.area);
  const shapes = [];
  for (let i = 0; i < loops.length; i++) {
    const loop = loops[i];
    const parents = loops.slice(0, i).filter(p => contains(loop.points[0], p.points));
    if (parents.length % 2 === 0) {
      loop.shape = new THREE.Shape(loop.vectors);
      shapes.push(loop.shape);
    } else {
      const parent = parents.reverse().find(p => p.shape);
      parent.shape.holes.push(new THREE.Path(loop.vectors));
    }
  }
  return shapes;
}

