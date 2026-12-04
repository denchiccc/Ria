import {BufferGeometry, Float32BufferAttribute, Vector3} from '/vendor/three.module.js';
import {bendGeometry} from './bent-panel.js';

const skipped = () => ({positions: [], count: 0, skipped: true});

// Index the sampled contour in XY. Most machined triangles are nowhere near
// an original edge, especially on panels with several rows of drilling.
function contourIndex(segments) {
  const box = {left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity};
  for (const s of segments) {
    box.left = Math.min(box.left, s.left);
    box.right = Math.max(box.right, s.right);
    box.bottom = Math.min(box.bottom, s.bottom);
    box.top = Math.max(box.top, s.top);
  }
  if (segments.length <= 8) return {...box, segments};
  const horizontal = box.right - box.left >= box.top - box.bottom;
  segments.sort(horizontal ? (a,b) => (a.left+a.right)-(b.left+b.right)
    : (a,b) => (a.bottom+a.top)-(b.bottom+b.top));
  const mid = Math.floor(segments.length / 2);
  return {...box, first: contourIndex(segments.slice(0, mid)), second: contourIndex(segments.slice(mid))};
}

function overlaps(a,b) {
  return a.right >= b.left && b.right >= a.left && a.top >= b.bottom && b.top >= a.bottom;
}

function visitSegments(index, box, visit) {
  if (!overlaps(index, box)) return;
  if (index.segments) {
    for (const segment of index.segments) if (overlaps(segment, box)) visit(segment);
  } else {
    visitSegments(index.first, box, visit);
    visitSegments(index.second, box, visit);
  }
}

// Each point carries its signed distance along the chord in its fourth slot.
function clipAlong(polygon, limit, sign) {
  const result = [];
  let a = polygon[polygon.length - 1];
  for (const b of polygon) {
    const da = (a[3]-limit)*sign, db = (b[3]-limit)*sign;
    if ((da >= 0) !== (db >= 0)) {
      const t = da/(da-db);
      result.push([a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1]), a[2]+t*(b[2]-a[2]), limit]);
    }
    if (db >= 0) result.push(b);
    a = b;
  }
  return result;
}

function appendSegment(segment, vertices, normal, tolerance, positions) {
  // The triangle must be in this specific vertical contour plane. The normal
  // check also rejects tiny adjacent hole facets that happen to fit its epsilon.
  if (Math.abs(normal.x*segment.ux + normal.y*segment.uy) > .002) return false;
  const polygon = [];
  for (const p of vertices) {
    const x = p.x-segment.x, y = p.y-segment.y;
    if (Math.abs(x*segment.uy-y*segment.ux) > tolerance) return false;
    polygon.push([p.x, p.y, p.z, x*segment.ux+y*segment.uy]);
  }
  // A single triangle can span several collinear BAZIS contour elements with
  // different band assignments. Keep only the interval owned by this element.
  let clipped = polygon;
  if (clipped.some(v => v[3] < -tolerance)) clipped = clipAlong(clipped, 0, 1);
  if (clipped.length < 3) return false;
  if (clipped.some(v => v[3] > segment.length+tolerance)) clipped = clipAlong(clipped, segment.length, -1);
  let added = false;
  for (let i = 1; i+1 < clipped.length; i++) {
    const a = clipped[0], b = clipped[i], c = clipped[i+1];
    if (Math.abs((b[3]-a[3])*(c[2]-a[2]) - (b[2]-a[2])*(c[3]-a[3])) < 1e-9) continue;
    positions.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);
    added = true;
  }
  return added;
}

function flatPanelEdges(d,geometry,matrix) {
  if (!d.contour?.length || !Array.isArray(d.butts) || !Array.isArray(d.origin) ||
      !Number.isFinite(d.origin[0]) || !Number.isFinite(d.origin[1])) return skipped();
  const low = d.zOffset ?? 0, thickness = d.dimensions?.[2];
  if (!Number.isFinite(low) || !Number.isFinite(thickness) || thickness <= 0) return skipped();
  const banded = new Set();
  for (const butt of d.butts) {
    if (!String(butt?.material || '').trim()) continue;
    if (!Number.isInteger(butt?.element) || butt.element < 0 || butt.element >= d.contour.length) return skipped();
    banded.add(butt.element);
  }
  const positions = [], segments = [], matched = new Set();
  for (let element = 0; element < d.contour.length; element++) {
    if (banded.has(element)) continue;
    const points = d.contour[element]?.points;
    if (!Array.isArray(points) || points.length < 2 ||
        points.some(p => !Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return skipped();
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i];
      const dx = b[0]-a[0], dy = b[1]-a[1], length = Math.hypot(dx,dy);
      if (length < 1e-8) continue;
      const x = a[0]+d.origin[0], y = a[1]+d.origin[1];
      segments.push({element, x, y, ux: dx/length, uy: dy/length, length,
        left: Math.min(x,x+dx), right: Math.max(x,x+dx), bottom: Math.min(y,y+dy), top: Math.max(y,y+dy)});
    }
  }
  if (!segments.length) return {positions, count: 0, skipped: false};
  const coords = geometry?.attributes.position;
  if (!coords?.count) return skipped();
  const index = contourIndex(segments);
  const tolerance = Math.max(.00015, 2e-7*Math.max(Math.abs(index.left),Math.abs(index.right),
    Math.abs(index.top),Math.abs(index.bottom), Math.abs(low), Math.abs(low+thickness)));
  const vertices = [new Vector3(), new Vector3(), new Vector3()];
  const normal = new Vector3(), side = new Vector3();
  const total = geometry.index?.count ?? coords.count;
  for (let i = 0; i+2 < total; i+=3) {
    for (let j = 0; j < 3; j++) {
      vertices[j].fromBufferAttribute(coords, geometry.index ? geometry.index.getX(i+j) : i+j);
      if (matrix) vertices[j].applyMatrix4(matrix);
    }
    const [a,b,c] = vertices;
    const zMin = Math.min(a.z,b.z,c.z), zMax = Math.max(a.z,b.z,c.z);
    if (zMax-zMin < 1e-7 || zMin < low-tolerance || zMax > low+thickness+tolerance) continue;
    normal.subVectors(b,a).cross(side.subVectors(c,a)).normalize();
    if (Math.abs(normal.z) > .002 || normal.lengthSq() === 0) continue;
    const box = {left: Math.min(a.x,b.x,c.x)-tolerance, right: Math.max(a.x,b.x,c.x)+tolerance,
      bottom: Math.min(a.y,b.y,c.y)-tolerance, top: Math.max(a.y,b.y,c.y)+tolerance};
    visitSegments(index, box, segment => {
      if (appendSegment(segment, vertices, normal, tolerance, positions)) matched.add(segment.element);
    });
  }
  return {positions, count: matched.size, skipped: false};
}

// The same bend mapper subdivides an overlay and its finished closed body at
// exactly the same stations. Save contiguous runs of existing body triangles
// instead of serializing a second copy of curved surfaces in every drawing.
export function prepareBentPanelEdges(d,flat,body,panel,mapper) {
  const result = flatPanelEdges(d,flat);
  if (result.skipped) return;
  const stored = {count: result.count, runs:[], fragments:[]};
  if (!result.positions.length) return stored;
  const overlay = new BufferGeometry();
  overlay.setAttribute('position',new Float32BufferAttribute(result.positions,3));
  const curved = bendGeometry(overlay,panel,mapper);
  overlay.dispose();
  const wanted = curved.attributes.position.array, source = body.attributes.position.array;
  const remainder = new Map();
  for (let i=0; i<wanted.length; i+=9) {
    const key = wanted.subarray(i,i+9).join(',');
    remainder.set(key,i);
  }
  let lastEnd = -1;
  for (let i=0; i<source.length && remainder.size; i+=9) {
    if (!remainder.delete(source.subarray(i,i+9).join(','))) continue;
    const tri = i/9, runs = stored.runs;
    if (tri===lastEnd) runs[runs.length-1]++;
    else runs.push(tri,1);
    lastEnd=tri+1;
  }
  // Clipping a collinear band boundary through a finished triangle can create
  // genuinely new vertices. Keep those few triangles in drawing coordinates.
  for (const i of remainder.values()) stored.fragments.push(...wanted.subarray(i,i+9));
  curved.dispose();
  return stored;
}

export function unbandedPanelEdges(node) {
  const d = node?.userData?.drawing;
  if (node?.userData?.type !== 4002 || !d || d.error) return skipped();
  // For laminated panels this is the closed reference mesh. Its decorative
  // surfaces, edge overlays and any nested parts are separate children.
  const mesh = node.children.find(c => c.isMesh && c.userData.category === 'panel');
  if (d.bent || node.userData.bentPanel) {
    const stored = d.bentUnbanded, coords = mesh?.geometry.attributes.position;
    if (!stored || !coords || !Array.isArray(stored.fragments) || !Array.isArray(stored.runs)) return skipped();
    const positions = stored.fragments.slice();
    for (let i=0; i<stored.runs.length; i+=2) {
      const first = stored.runs[i]*3, end = first+stored.runs[i+1]*3;
      if (!Number.isSafeInteger(first) || !Number.isSafeInteger(end) || first<0 || end>coords.count || end<=first) return skipped();
      for (let v=first; v<end; v++) positions.push(coords.getX(v),coords.getY(v),coords.getZ(v));
    }
    return {positions,count:stored.count,skipped:false};
  }
  if (mesh?.matrixAutoUpdate) mesh.updateMatrix();
  return flatPanelEdges(d,mesh?.geometry,mesh?.matrix);
}
