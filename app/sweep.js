import * as THREE from '/vendor/three.module.js';
import { contourShapes, sample } from './contours.js';

const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .04;

// BZ85 type 2001: trajectory in local XY, section X to its left and
// section Y along local +Z. Intersect adjacent offset lines at each corner
// so a moulding meets at a mitre instead of rounding or overlapping there.
export function sweepFrames(trajectory) {
  if (!trajectory?.length) throw new Error('Траектория отсутствует.');
  const pending = trajectory.map(sample);
  let points = pending.shift().slice();
  while (pending.length) {
    const end = points.at(-1), i = pending.findIndex(p => near(end, p[0]) || near(end, p.at(-1)));
    if (i < 0) throw new Error('Траектория состоит из несвязанных участков.');
    let next = pending.splice(i, 1)[0];
    if (!near(end, next[0])) next = next.slice().reverse();
    points.push(...next.slice(1));
  }
  points = points.filter((p, i, all) => !i || !near(p, all[i - 1]));
  if (points.length < 2 || points.length > 4096) throw new Error('Неподдерживаемая длина траектории.');
  const closed = near(points[0], points.at(-1));
  if (closed) points[points.length - 1] = points[0].slice();
  const count = points.length - 1;
  const directions = points.slice(1).map((p, i) => new THREE.Vector2(p[0] - points[i][0], p[1] - points[i][1]).normalize());
  const normals = directions.map(d => new THREE.Vector2(-d.y, d.x));
  const frames = points.map((p, i) => {
    const before = i ? normals[i - 1] : closed ? normals.at(-1) : normals[0];
    const after = i < count ? normals[i] : closed ? normals[0] : normals.at(-1);
    const divisor = 1 + before.dot(after);
    if (divisor < .01) throw new Error('Слишком острый разворот траектории.');
    return before.clone().add(after).divideScalar(divisor);
  });
  return {points,frames,closed,count};
}
export function sweepGeometry(section,trajectory){
  const {points,frames,closed,count}=sweepFrames(trajectory);
  const shapes = contourShapes(section);
  const sectionPoints = shapes.reduce((n, s) => n + s.getPoints().length + s.holes.reduce((h, p) => h + p.getPoints().length, 0), 0);
  if (sectionPoints * points.length > 200000) throw new Error('Тело по траектории слишком сложное.');
  const straight = new THREE.ExtrudeGeometry(shapes, { depth: count, steps: count, bevelEnabled: false });
  // A closed trajectory has no end caps. ExtrudeGeometry is non-indexed;
  // remove both caps before joining the identical first and last sections.
  let geometry = straight;
  if (closed) {
    geometry = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(straight.attributes)) {
      const values = [];
      for (let i = 0; i < attribute.count; i++) if (Math.abs(straight.attributes.normal.getZ(i)) < .5) {
        for (let j = 0; j < attribute.itemSize; j++) values.push(attribute.array[i * attribute.itemSize + j]);
      }
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, attribute.itemSize));
    }
    straight.dispose();
  }
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), ring = Math.round(position.getZ(i));
    position.setXYZ(i, points[ring][0] + frames[ring].x * x, points[ring][1] + frames[ring].y * x, y);
  }
  geometry.computeVertexNormals();
  return geometry;
}
