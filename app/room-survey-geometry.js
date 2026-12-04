export const DEFAULT_WALL_THICKNESS = 120;

const stations = [0, 0.5, 1];
const epsilon = 1e-6;
const between = (a, b, t) => a + (b - a) * t;
const validNumber = value => typeof value === 'number' && Number.isFinite(value);
const number = (value, fallback = 0) => validNumber(value) ? value : fallback;
const positive = value => validNumber(value) && value > 0;
const sorted = values => [...new Set(values)].sort((a, b) => a - b);

function measurements(wall, key) {
  const samples = new Map();
  for (const sample of wall.measurements?.[key] ?? []) {
    if (validNumber(sample?.at) && sample.at >= 0 && sample.at <= 1 && positive(sample.value)) {
      samples.set(sample.at, sample.value);
    }
  }
  return [...samples].map(([at, value]) => ({ at, value })).sort((a, b) => a.at - b.at);
}

function sampleAt(samples, at, fallback) {
  const right = samples.findIndex(sample => sample.at >= at);
  if (!samples.length) return fallback;
  if (right === -1) return samples.at(-1).value;
  if (right === 0) return samples[0].value;
  const left = samples[right - 1];
  const next = samples[right];
  return between(left.value, next.value, (at - left.at) / (next.at - left.at));
}

const radians = Math.PI / 180;
const normalizeAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

function angleConstraints(walls) {
  const byId = new Map(walls.map(wall => [wall.id, wall]));
  return walls.flatMap(wall => {
    const constraint = wall.angleFrom;
    const previous = byId.get(constraint?.wallId);
    const joint = constraint?.nodeId ?? wall.start;
    if (!previous || previous === wall || !validNumber(constraint.turn) ||
      ![wall.start, wall.end].includes(joint) || ![previous.start, previous.end].includes(joint)) return [];
    const incoming = previous.start === joint ? previous.end : previous.start;
    const outgoing = wall.start === joint ? wall.end : wall.start;
    if (incoming === outgoing) return [];
    return [{ wall, previous, joint, incoming, outgoing, angle: normalizeAngle(constraint.turn * radians) }];
  });
}

function turnAt(points, { joint, incoming, outgoing }) {
  const a = points.get(incoming), b = points.get(joint), c = points.get(outgoing);
  return normalizeAngle(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
}

function rotatePoint(point, pivot, angle) {
  const x = point[0] - pivot[0], y = point[1] - pivot[1];
  const cos = Math.cos(angle), sin = Math.sin(angle);
  point[0] = pivot[0] + x * cos - y * sin;
  point[1] = pivot[1] + x * sin + y * cos;
}

function fitPlan(nodes, walls, level, baseline) {
  const points = new Map([...nodes].map(([id, node]) => [id, [
    (baseline?.get(id)[0] ?? node.x) + level * number(node.leanX),
    (baseline?.get(id)[1] ?? node.y) + level * number(node.leanY),
  ]]));
  const fixed = nodes.keys().next().value;
  const targets = walls.map(wall => {
    const a = points.get(wall.start);
    const b = points.get(wall.end);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { wall, width: sampleAt(wall.widths, level, length) };
  });
  const angles = level === 0 ? angleConstraints(walls) : [];
  for (let pass = 0; pass < 120; pass++) {
    let maxError = 0;
    for (const { wall, width } of targets) {
      const a = points.get(wall.start);
      const b = points.get(wall.end);
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const length = Math.hypot(dx, dy);
      if (length < epsilon) continue;
      const error = width - length;
      maxError = Math.max(maxError, Math.abs(error));
      let moveA = wall.widthAnchor === 'start' ? 0.1 : wall.widthAnchor === 'end' ? 0.9 : 0.5;
      if (wall.start === fixed) moveA = 0;
      if (wall.end === fixed) moveA = 1;
      a[0] -= dx / length * error * moveA;
      a[1] -= dy / length * error * moveA;
      b[0] += dx / length * error * (1 - moveA);
      b[1] += dy / length * error * (1 - moveA);
    }
    for (const constraint of angles) {
      const delta = normalizeAngle(constraint.angle - turnAt(points, constraint));
      maxError = Math.max(maxError, Math.abs(delta) * 1000);
      const pivot = points.get(constraint.joint);
      const moveIncoming = constraint.incoming === fixed ? 0 : constraint.outgoing === fixed ? 1 : 0.5;
      rotatePoint(points.get(constraint.incoming), pivot, -delta * moveIncoming);
      rotatePoint(points.get(constraint.outgoing), pivot, delta * (1 - moveIncoming));
    }

    if (maxError < 0.001) break;
  }
  return points;
}

function solve(data) {
  const nodes = new Map((data?.nodes ?? []).filter(node => node?.id && validNumber(node.x) && validNumber(node.y)).map(node => [node.id, node]));
  const walls = (data?.walls ?? []).filter(wall => wall?.id && wall.start !== wall.end && nodes.has(wall.start) && nodes.has(wall.end)).map(wall => ({
    ...wall,
    widths: measurements(wall, 'widths'),
    heights: measurements(wall, 'heights'),
  }));
  const levels = sorted([...stations, ...walls.flatMap(wall => wall.widths.map(sample => sample.at))]);
  const lower = fitPlan(nodes, walls, 0);
  const plans = [lower, ...levels.slice(1).map(level => fitPlan(nodes, walls, level, lower))];
  const tops = new Map([...nodes.keys()].map(id => [id, []]));
  for (const wall of walls) {
    for (const [id, at] of [[wall.start, 0], [wall.end, 1]]) {
      const height = wall.heights.find(sample => sample.at === at);
      if (height) tops.get(id).push(number(nodes.get(id).floor) + height.value);
    }
  }
  return { nodes, walls, levels, plans, tops };
}

function wallSection(state, wall) {
  const start = state.nodes.get(wall.start);
  const end = state.nodes.get(wall.end);
  const floorStart = number(start.floor);
  const floorEnd = number(end.floor);
  const ceilingAt = (node, floor) => {
    const heights = state.tops.get(node.id);
    return heights.length ? heights.reduce((sum, value) => sum + value, 0) / heights.length : number(node.ceiling, floor + 2500);
  };
  const heights = [
    { at: 0, value: ceilingAt(start, floorStart) - floorStart },
    ...wall.heights.filter(sample => sample.at > 0 && sample.at < 1),
    { at: 1, value: ceilingAt(end, floorEnd) - floorEnd },
  ];
  const floor = s => between(floorStart, floorEnd, s);
  const ceiling = s => floor(s) + sampleAt(heights, s, 2500);
  const point = (s, t) => {
    const index = Math.max(1, state.levels.findIndex(level => level >= t));
    const mix = (t - state.levels[index - 1]) / (state.levels[index] - state.levels[index - 1]);
    const low = state.plans[index - 1];
    const high = state.plans[index];
    const a = low.get(wall.start);
    const b = low.get(wall.end);
    const c = high.get(wall.start);
    const d = high.get(wall.end);
    return [
      between(between(a[0], b[0], s), between(c[0], d[0], s), mix),
      between(between(a[1], b[1], s), between(c[1], d[1], s), mix),
      between(floor(s), ceiling(s), t),
    ];
  };
  const a = point(0, 0);
  const b = point(1, 0);
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { point, floor, ceiling, width, stations: heights.map(sample => sample.at) };
}

function clipHeight(polygon, height, above) {
  const output = [];
  for (let index = 0; index < polygon.length; index++) {
    const a = polygon[index];
    const b = polygon[(index + 1) % polygon.length];
    const isIn = point => above ? point[1] >= height - epsilon : point[1] <= height + epsilon;
    if (isIn(a)) output.push(a);
    if (isIn(a) !== isIn(b) && Math.abs(b[1] - a[1]) > epsilon) {
      output.push([between(a[0], b[0], (height - a[1]) / (b[1] - a[1])), height]);
    }
  }
  return output;
}

function appendPolygon(surface, points, uvs = []) {
  if (points.length < 3) return;
  const first = surface.points.length;
  surface.points.push(...points);
  surface.uvs.push(...uvs);
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[0];
    const q = points[i];
    const r = points[i + 1];
    const x = (q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]);
    const y = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
    const z = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (Math.hypot(x, y, z) > epsilon) surface.triangles.push([first, first + i, first + i + 1]);
  }
}

function wallMesh(state, wall, section, frame) {
  const surface = { key: wall.id, wallId: wall.id, side: 'front', name: wall.name || 'Стена', kind: 'wall', points: [], triangles: [], uvs: [] };
  const { point, floor, ceiling, width } = section;
  if (width < epsilon) return surface;
  const openings = (wall.openings ?? []).filter(opening => positive(opening?.width) && positive(opening.height) && validNumber(opening.offset)).map(opening => ({
    start: Math.max(0, opening.offset / width),
    end: Math.min(1, (opening.offset + opening.width) / width),
    bottom: number(opening.bottom),
    top: number(opening.bottom) + opening.height,
  })).filter(opening => opening.start < opening.end);
  const cuts = sorted([...section.stations, ...openings.flatMap(opening => [opening.start, opening.end])]);
  const { minZ, maxZ } = frame;
  const span = maxZ - minZ;
  if (span <= epsilon) return surface;
  surface.textureCorners = [[0, (maxZ - ceiling(0)) / span], [1, (maxZ - ceiling(1)) / span], [1, (maxZ - floor(1)) / span], [0, (maxZ - floor(0)) / span]];
  const edges = sorted([minZ, maxZ, ...openings.flatMap(hole => [Math.max(minZ, hole.bottom), Math.min(maxZ, hole.top)]).filter(z => z > minZ && z < maxZ)]);
  for (let i = 1; i < cuts.length; i++) {
    const left = cuts[i - 1];
    const right = cuts[i];
    const holes = openings.filter(opening => opening.start < (left + right) / 2 && opening.end > (left + right) / 2);

    for (let j = 1; j < state.levels.length; j++) {
      const lower = state.levels[j - 1];
      const upper = state.levels[j];
      const polygon = [[left, point(left, lower)[2]], [right, point(right, lower)[2]], [right, point(right, upper)[2]], [left, point(left, upper)[2]]];
      for (let k = 1; k < edges.length; k++) {
        const middle = (edges[k - 1] + edges[k]) / 2;
        if (holes.some(hole => middle >= hole.bottom && middle <= hole.top)) continue;
        const clipped = clipHeight(clipHeight(polygon, edges[k - 1], true), edges[k], false);
        const points = clipped.map(([s, z]) => point(s, Math.max(0, Math.min(1, (z - floor(s)) / (ceiling(s) - floor(s))))));
        appendPolygon(surface, points, clipped.map(([s, z]) => [s, (z - minZ) / span]));
      }
    }
  }
  return surface;
}

function wallInteriorSides(loops) {
  const sides = new Map();
  for (const loop of loops) for (const edge of loop) {
    const side = edge.reverse ? 'right' : 'left';
    const previous = sides.get(edge.wall.id);
    sides.set(edge.wall.id, previous && previous !== side ? 'both' : side);
  }
  return sides;
}

function orientedWall(wall, sides) {
  return wall.inside ? wall : { ...wall, inside: sides.get(wall.id) === 'right' ? 'right' : 'left' };
}

function wallFrame(state, section) {
  const origin = section.point(0, 0);
  const end = section.point(1, 0);
  const tangent = [(end[0] - origin[0]) / section.width, (end[1] - origin[1]) / section.width];
  const along = point => (point[0] - origin[0]) * tangent[0] + (point[1] - origin[1]) * tangent[1];
  const stations = state.levels.flatMap(level => [along(section.point(0, level)), along(section.point(1, level))]);
  return {
    tangent, along, minX: Math.min(...stations), maxX: Math.max(...stations),
    minZ: Math.min(section.floor(0), section.floor(1)), maxZ: Math.max(...section.stations.map(section.ceiling)),
  };
}

function wallFaceView(wall, section, frame, side) {
  const reverse = (wall.inside !== 'right') === (side === 'front');
  const width = frame.maxX - frame.minX;
  const height = frame.maxZ - frame.minZ;
  const project = point => [reverse ? frame.maxX - frame.along(point) : frame.along(point) - frame.minX, frame.maxZ - point[2]];
  const point = (s, t) => project(section.point(reverse ? 1 - s : s, t));
  const ratio = (value, size) => Math.max(0, Math.min(1, value / size));
  const textureCorners = [[0, 1], [1, 1], [1, 0], [0, 0]].map(([s, t]) => {
    const [x, y] = point(s, t);
    return [ratio(x, width), ratio(y, height)];
  });
  const photo = wall.photos?.[side] ?? (side === 'front' ? wall.photo : undefined);
  const legacyPhoto = side === 'front' && photo && !wall.photos?.front;
  return { width, height, project, point, textureCorners, photo, stationReversed: reverse, photoMirrorX: Boolean(legacyPhoto && reverse),
    uv: source => {
      const [x, y] = project(source);
      return [ratio(x, width), 1 - ratio(y, height)];
    } };
}

function wallOutline(surface) {
  const keys = surface.points.map(point => point.map(value => Math.round(value / epsilon)).join(','));
  const boundary = new Map();
  for (const [a, b, c] of surface.triangles) {
    for (const [from, to] of [[a, b], [b, c], [c, a]]) {
      const start = keys[from], end = keys[to];
      if (start === end) continue;
      const key = start < end ? start + ':' + end : end + ':' + start;
      if (boundary.has(key)) boundary.delete(key);
      else boundary.set(key, [from, to]);
    }
  }
  return [...boundary.values()];
}

const wallThickness = wall => positive(wall.thickness) ? wall.thickness : DEFAULT_WALL_THICKNESS;

function wallFaces(state, wall, section, frame) {
  const front = wallMesh(state, wall, section, frame);
  if (!front.triangles.length) return [];
  const insideLeft = wall.inside !== 'right';
  const thickness = wallThickness(wall);
  const sign = insideLeft ? 1 : -1;
  const [tx, ty] = frame.tangent;
  const outward = [ty * sign, -tx * sign, 0];
  const backPoint = point => point.map((value, axis) => value + thickness * outward[axis]);
  const reverse = triangles => triangles.map(([a, b, c]) => [a, c, b]);
  if (insideLeft) front.triangles = reverse(front.triangles);
  const back = {
    ...front, key: wall.id + ':back', side: 'back', name: front.name + ' · обратная сторона',
    points: front.points.map(backPoint), triangles: reverse(front.triangles),
  };
  for (const face of [front, back]) {
    const view = wallFaceView(wall, section, frame, face.side);
    face.photo = view.photo;
    // Existing records use the original start-to-end UVs regardless of viewing side.
    if (face.side === 'front' && wall.photo && !wall.photos?.front) continue;
    face.uvs = face.points.map(view.uv);
    face.textureCorners = view.textureCorners;
  }
  const edges = { key: wall.id + ':edges', wallId: wall.id, name: front.name + ' · торцы', kind: 'wall-edge', points: [], triangles: [], uvs: [] };
  for (const [a, b] of wallOutline(front)) {
    appendPolygon(edges, [front.points[b], front.points[a], back.points[a], back.points[b]]);
  }
  const [x, y] = front.points[0];
  if (front.points.every(point => Math.abs((point[0] - x) * outward[0] + (point[1] - y) * outward[1]) < epsilon)) {
    front.nativeThickness = thickness;
    back.previewOnly = edges.previewOnly = true;
  } else {
    front.nativeThickness = back.nativeThickness = edges.nativeThickness = Math.min(1, thickness / 2);
  }
  return [front, back, edges];
}

export function roomWallElevation(data, wallId, side = 'front') {
  const state = solve(data);
  const source = state.walls.find(entry => entry.id === wallId);
  if (!source || !['front', 'back'].includes(side)) return null;
  const wall = orientedWall(source, wallInteriorSides(findLoops(state)));
  const section = wallSection(state, wall);
  if (section.width < epsilon) return null;
  const frame = wallFrame(state, section);
  const face = wallMesh(state, wall, section, frame);
  if (!face.triangles.length) return null;
  const { width, height, point, project, uv, textureCorners, photo, stationReversed, photoMirrorX } = wallFaceView(wall, section, frame, side);
  const points = face.points.map(project);
  return {
    wallId, side, width, height, points, triangles: face.triangles,
    outline: wallOutline(face).map(edge => edge.map(index => points[index])),
    point, uvs: face.points.map(uv), textureCorners, photo, stationReversed, photoMirrorX,
  };
}

function cross(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function area(points) {
  return points.reduce((sum, point, i) => {
    const next = points[(i + 1) % points.length];
    return sum + point[0] * next[1] - point[1] * next[0];
  }, 0) / 2;
}

function pointInTriangle(p, a, b, c) {
  return cross(a, b, p) >= -epsilon && cross(b, c, p) >= -epsilon && cross(c, a, p) >= -epsilon;
}

function triangulate(points) {
  const remaining = points.map((_, index) => index);
  if (area(points) < 0) remaining.reverse();
  const triangles = [];
  while (remaining.length > 3) {
    const ear = remaining.findIndex((index, i) => {
      const prev = remaining.at(i - 1);
      const next = remaining[(i + 1) % remaining.length];
      const a = points[prev], b = points[index], c = points[next];
      return cross(a, b, c) > epsilon && !remaining.some(other =>
        other !== prev && other !== index && other !== next && pointInTriangle(points[other], a, b, c));
    });
    if (ear < 0) return [];
    triangles.push([remaining.at(ear - 1), remaining[ear], remaining[(ear + 1) % remaining.length]]);
    remaining.splice(ear, 1);
  }
  if (remaining.length === 3 && cross(...remaining.map(index => points[index])) > epsilon) triangles.push(remaining);
  return triangles;
}

function findLoops(state) {
  let walls = state.walls.filter(wall => wall.boundary !== false);
  while (walls.length) {
    const degrees = new Map();
    for (const wall of walls) for (const id of [wall.start, wall.end]) degrees.set(id, (degrees.get(id) ?? 0) + 1);
    const pruned = walls.filter(wall => degrees.get(wall.start) > 1 && degrees.get(wall.end) > 1);
    if (pruned.length === walls.length) break;
    walls = pruned;
  }
  const lower = state.plans[0];
  const entries = new Map();
  for (const wall of walls) for (const reverse of [false, true]) {
    const start = reverse ? wall.end : wall.start;
    const end = reverse ? wall.start : wall.end;
    const a = lower.get(start), b = lower.get(end);
    if (!entries.has(start)) entries.set(start, []);
    entries.get(start).push({ wall, reverse, start, end, key: wall.id + (reverse ? ':b' : ':a'), angle: Math.atan2(b[1] - a[1], b[0] - a[0]) });
  }
  for (const edges of entries.values()) edges.sort((a, b) => a.angle - b.angle);
  const visited = new Set();
  const loops = [];
  for (const edges of entries.values()) for (const origin of edges) {
    if (visited.has(origin.key)) continue;
    const loop = [];
    let edge = origin;
    while (edge && !visited.has(edge.key)) {
      visited.add(edge.key);
      loop.push(edge);
      const next = entries.get(edge.end);
      const reverse = next.findIndex(entry => entry.wall.id === edge.wall.id);
      edge = next.at(reverse - 1);
    }
    if (edge?.key === origin.key && loop.length >= 3 && new Set(loop.map(item => item.start)).size === loop.length
      && area(loop.map(item => lower.get(item.start))) > epsilon) loops.push(loop);
  }
  return loops;
}

function horizontalMesh(state, loop, kind, key, interior) {
  const level = kind === 'floor' ? 0 : 1;
  const points = loop.flatMap(({ wall, reverse }) => {
    const section = wallSection(state, wall);
    const samples = level ? section.stations : [0, 1];
    return (reverse ? [...samples].reverse() : samples).slice(0, -1).map(s => section.point(s, level));
  });
  const triangles = triangulate(points);
  for (const sample of interior) {
    if (![sample?.x, sample?.y, sample?.[kind]].every(validNumber)) continue;
    const point = [sample.x, sample.y, sample[kind]];
    if (points.some(existing => Math.hypot(existing[0] - point[0], existing[1] - point[1]) < epsilon)) continue;
    // A point on a triangle edge belongs to both neighbouring triangles.
    for (const triangle of [...triangles]) {
      const [a, b, c] = triangle;
      if (!pointInTriangle(point, points[a], points[b], points[c])) continue;
      if (points.at(-1) !== point) points.push(point);
      const index = points.length - 1;
      const splits = [[a, b, index], [b, c, index], [c, a, index]].filter(([i, j, k]) => cross(points[i], points[j], points[k]) > epsilon);
      triangles.splice(triangles.indexOf(triangle), 1, ...splits);
    }
  }
  return { key, kind, name: level ? 'Потолок' : 'Пол', points, triangles };
}

const boxTriangles = [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];

function box(key, name, kind, origin, xAxis, yAxis, height) {
  const [x, y, z] = origin;
  const [dx, dy] = xAxis;
  const [ex, ey] = yAxis;
  const base = [[x,y,z],[x+dx,y+dy,z],[x+dx+ex,y+dy+ey,z],[x+ex,y+ey,z]];
  return { key, name, kind, points: [...base, ...base.map(([a,b,c]) => [a,b,c+height])], triangles: boxTriangles };
}

function cylinder(key, name, center, tangent, normal, diameter, depth) {
  const points = [];
  const radius = diameter / 2;
  const sides = 20;
  for (const d of [0, depth]) for (let i = 0; i < sides; i++) {
    const angle = 2 * Math.PI * i / sides;
    points.push([center[0] + radius * Math.cos(angle) * tangent[0] + d * normal[0], center[1] + radius * Math.cos(angle) * tangent[1] + d * normal[1], center[2] + radius * Math.sin(angle)]);
  }
  const triangles = [];
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    triangles.push([i, next, next + sides], [i, next + sides, i + sides]);
    if (i > 0 && i < sides - 1) triangles.push([0, i + 1, i], [sides, i + sides, i + sides + 1]);
  }
  return { key, name, kind: 'feature', points, triangles };
}

function featureMeshes(wall, section) {
  const result = [];
  const a = section.point(0, 0);
  const b = section.point(1, 0);
  const tangent = [(b[0] - a[0]) / section.width, (b[1] - a[1]) / section.width];
  const inward = wall.inside === 'right' ? -1 : 1;
  const normal = [-tangent[1] * inward, tangent[0] * inward];
  for (const [index, feature] of (wall.features ?? []).entries()) {
    if (!validNumber(feature?.offset) || !validNumber(feature.height)) continue;
    const count = Math.min(100, Math.max(1, Math.floor(number(feature.count, 1))));
    const spacing = number(feature.spacing);
    for (let i = 0; i < count; i++) {
      const vertical = feature.direction === 'vertical';
      const offset = feature.offset + (vertical ? 0 : i * spacing);
      const z = feature.height + (vertical ? i * spacing : 0);
      const s = offset / section.width;
      if (s < 0 || s > 1 || z < section.floor(s) || z > section.ceiling(s)) continue;
      const t = (z - section.floor(s)) / (section.ceiling(s) - section.floor(s));
      const center = section.point(s, t);
      const name = feature.name || 'Коммуникация';
      const key = wall.id + ':feature:' + index + ':' + i;
      const depth = Math.max(1, number(feature.depth, 10)) * (feature.type === 'socket-box' ? -1 : 1);
      if (positive(feature.diameter)) {
        result.push(cylinder(key, name, center, tangent, normal, feature.diameter, depth));
      } else {
        const w = positive(feature.width) ? feature.width : 20;
        const h = positive(feature.sizeHeight) ? feature.sizeHeight : w;
        result.push(box(key, name, 'feature', [center[0] - w * tangent[0] / 2, center[1] - w * tangent[1] / 2, z - h / 2], [w * tangent[0], w * tangent[1]], [depth * normal[0], depth * normal[1]], h));
      }
    }
  }
  return result;
}

export function roomSurfaces(data) {
  const state = solve(data);
  const loops = findLoops(state);
  const sides = wallInteriorSides(loops);
  const surfaces = [];
  for (const source of state.walls) {
    const wall = orientedWall(source, sides);
    const section = wallSection(state, wall);
    if (section.width < epsilon) continue;
    surfaces.push(...wallFaces(state, wall, section, wallFrame(state, section)), ...featureMeshes(wall, section));
  }
  for (const [index, loop] of loops.entries()) {
    for (const kind of ['floor', 'ceiling']) surfaces.push(horizontalMesh(state, loop, kind, kind + ':' + index, data.surfacePoints ?? []));
  }
  for (const [index, zone] of (data?.zones ?? []).entries()) {
    if ([zone?.x, zone?.y].every(validNumber) && [zone.width, zone.depth, zone.height].every(positive)) {
      surfaces.push(box(zone.id ?? 'zone:' + index, zone.name || 'Выступ', 'obstacle', [zone.x, zone.y, number(zone.bottom)], [zone.width, 0], [0, zone.depth], zone.height));
    }
  }
  return surfaces.filter(surface => surface.triangles.length);
}

export function roomPlan(data) {
  const state = solve(data);
  const lower = state.plans[0];
  return {
    walls: state.walls.map(wall => ({ id: wall.id, name: wall.name, a: lower.get(wall.start), b: lower.get(wall.end), openings: wall.openings ?? [] })),
    nodes: [...state.nodes].map(([id, node]) => ({ ...node, point: lower.get(id) })),
    angles: angleConstraints(state.walls).map(constraint => ({
      point: lower.get(constraint.joint),
      from: lower.get(constraint.incoming),
      to: lower.get(constraint.outgoing),
      degrees: 180 - Math.abs(turnAt(lower, constraint) / radians),
    })),
    rooms: findLoops(state).map(loop => loop.map(edge => lower.get(edge.start))),
  };
}


function intersectInPlan(a, b, c, d) {
  const first = cross(a, b, c), second = cross(a, b, d);
  const third = cross(c, d, a), fourth = cross(c, d, b);
  return first * second < -epsilon && third * fourth < -epsilon;
}

function surveyPointIssues(state, data, issues) {
  const boundary = state.walls.filter(wall => wall.boundary !== false);
  for (const [index, wall] of boundary.entries()) {
    for (const next of boundary.slice(index + 1)) {
      if ([wall.start, wall.end].some(id => id === next.start || id === next.end)) continue;
      if (state.plans.some(plan => intersectInPlan(plan.get(wall.start), plan.get(wall.end), plan.get(next.start), plan.get(next.end)))) {
        issues.push('Контуры пересекаются: «' + (wall.name || 'Стена') + '» и «' + (next.name || 'Стена') + '».');
      }
    }
  }
  const loops = findLoops(state);
  if (loops.some(loop => ['floor', 'ceiling'].some(kind => !horizontalMesh(state, loop, kind, '', []).triangles.length))) {
    issues.push('Проверьте порядок точек замкнутого контура.');
  }
  for (const [index, sample] of (data?.surfacePoints ?? []).entries()) {
    const label = sample.name || 'Точка ' + (index + 1);
    if (![sample.x, sample.y].every(validNumber) || !['floor', 'ceiling'].some(kind => validNumber(sample[kind]))) {
      issues.push(label + ' — укажите положение и отметку пола или потолка.');
      continue;
    }
    for (const kind of ['floor', 'ceiling']) {
      if (!validNumber(sample[kind])) continue;
      const point = [sample.x, sample.y];
      const inside = loops.some(loop => {
        const {points, triangles} = horizontalMesh(state, loop, kind, '', []);
        return triangles.some(([a, b, c]) => pointInTriangle(point, points[a], points[b], points[c]));
      });
      if (!inside) issues.push(label + ' — поставьте отметку внутри замкнутого контура.');
    }
  }
}

export function roomSurveyIssues(data) {
  const state = solve(data);
  const issues = [];
  const tolerance = Math.max(0.1, number(data?.tolerance, 3));
  if (!state.walls.length) issues.push('Добавьте хотя бы одну стену.');
  if (state.walls.length !== (data?.walls ?? []).length) issues.push('Проверьте начальные и конечные точки стен.');
  for (const wall of state.walls) {
    const name = wall.name || 'Стена';
    if (wall.thickness != null && !positive(wall.thickness)) issues.push(name + ' — укажите положительную толщину стены в мм.');
    for (const [key, label] of [['widths', 'ширину'], ['heights', 'высоту']]) {
      if (!stations.every(at => wall[key].some(sample => sample.at === at))) issues.push(name + ' — укажите ' + label + ' в трёх основных точках.');
    }
    for (const sample of wall.widths) {
      const plan = state.plans[state.levels.indexOf(sample.at)];
      const a = plan.get(wall.start), b = plan.get(wall.end);
      const discrepancy = Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - sample.value);
      if (discrepancy > tolerance) issues.push(name + ' — ширина на отметке ' + Math.round(sample.at * 100) + '% расходится с планом на ' + Math.round(discrepancy) + ' мм.');
    }
    const section = wallSection(state, wall);
    if (section.width < epsilon) issues.push(name + ' — начальная и конечная точки совпадают.');
    for (const opening of wall.openings ?? []) {
      const offset = number(opening.offset, -1);
      const bottom = number(opening.bottom);
      const right = offset + number(opening.width);
      if (offset < 0 || right > section.width + tolerance || !positive(opening.width) || !positive(opening.height) ||
        [offset, right].some(distance => bottom + opening.height > section.ceiling(distance / section.width) + tolerance)) {
        issues.push(name + ' — проверьте положение и габариты проёма ' + (opening.name || '') + '.');
      }
    }
  }
  for (const [id, heights] of state.tops) {
    const delta = Math.max(...heights) - Math.min(...heights);
    if (delta > tolerance) {
      const label = state.nodes.get(id).name || state.walls.find(wall => wall.start === id || wall.end === id)?.name || 'общий угол';
      issues.push('В общей точке «' + label + '» отметки потолка отличаются на ' + Math.round(delta) + ' мм.');
    }
  }
  const angles = angleConstraints(state.walls);
  for (const {wall} of angles) {
    const constraint = angles.find(entry => entry.wall === wall);
    const delta = Math.abs(normalizeAngle(constraint.angle - turnAt(state.plans[0], constraint))) / radians;
    if (delta > 0.1) issues.push((constraint.previous.name || 'Стена') + ' / ' + (wall.name || 'Стена') + ' — угол расходится с планом на ' + Math.round(delta * 10) / 10 + '°.');
  }

  surveyPointIssues(state, data, issues);
  return [...new Set(issues)];
}
