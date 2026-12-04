// Geometry is expressed in millimetres, Y up. A bulge is tan(signed sweep / 4).
const EPS = 1e-7;
const TAU = Math.PI * 2;
const add = (p, v, k = 1) => [p[0] + k * v[0], p[1] + k * v[1]];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
const cross = (p, q) => p[0] * q[1] - p[1] * q[0];
const dist = (p, q) => Math.hypot(...sub(p, q));
const unit = v => { const n = Math.hypot(...v); return [v[0] / n, v[1] / n]; };
const left = v => [-v[1], v[0]];
const angle = (p, c) => Math.atan2(p[1] - c[1], p[0] - c[0]);
const mod = t => (t % TAU + TAU) % TAU;
const onCircle = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
const line = (start,end) => ({kind:'line',start,end});
const arc = (start,end,center,radius,sweep) => ({kind:'arc',start,end,center,radius,sweep});
const fail = message => { throw new Error(message); };

function makeEdge(start, end, b) {
  const v = sub(end,start), length = Math.hypot(...v);
  if (length < EPS) fail('Нулевая длина сегмента контура.');
  if (!b) return line(start,end);
  const center = add(add(start,v,.5), left(v), (1-b*b)/(4*b));
  const radius = length*(1+b*b)/(4*Math.abs(b));
  if (!Number.isFinite(radius) || !center.every(Number.isFinite)) fail('Недопустимая дуга контура.');
  return arc(start,end,center,radius,4*Math.atan(b));
}

export function placedLoop(vertices, transform) {
  if (!Array.isArray(vertices) || vertices.length < 2 || !vertices.every(p =>
    Array.isArray(p) && p.length >= 2 && p.length <= 3 && p.every(Number.isFinite))) fail('Некорректный замкнутый контур.');
  const loop = vertices.map(([x,y,b=0]) => [...placedPoint([x,y],transform),b]);
  if (dist(loop[0],loop.at(-1)) <= EPS) {
    if (loop.at(-1)[2]) fail('Повторная точка замыкания содержит дугу.');
    loop.pop();
  }
  if (loop.length < 2 || (loop.length === 2 && !loop.some(p => p[2]))) fail('Контур имеет нулевую площадь.');
  return loop;
}

export function validateTransform(t) {
  if (!Array.isArray(t) || t.length !== 6 || !t.every(Number.isFinite) ||
    Math.abs(Math.hypot(t[0],t[1])-1) > EPS || Math.abs(Math.hypot(t[2],t[3])-1) > EPS ||
    Math.abs(t[0]*t[2]+t[1]*t[3]) > EPS || t[0]*t[3]-t[1]*t[2] < 1-EPS)
    fail('Размещение должно сохранять масштаб 1:1 и направление координат.');
}
export const cncTurnSheet=({width,height},orientation)=>
  orientation==='portrait'&&width>height||orientation==='landscape'&&height>width;

export function placedPoint(p,t) {
  return [t[0]*p[0]+t[2]*p[1]+t[4],t[1]*p[0]+t[3]*p[1]+t[5]];
}
function edges(loop) {
  return loop.map((p,i) => makeEdge(p.slice(0,2),loop[(i+1)%loop.length].slice(0,2),p[2]));
}
export {edges as cncLoopSegments};
function signedArea(path) {
  return path.reduce((sum,e) => sum + cross(e.start,e.end)/2 +
    (e.kind === 'arc' ? e.radius**2*(e.sweep-Math.sin(e.sweep))/2 : 0),0);
}
function reversed(e) {
  return e.kind === 'line' ? line(e.end,e.start) : arc(e.end,e.start,e.center,e.radius,-e.sweep);
}
function atAngle(e, a) {
  const start = angle(e.start,e.center), sign = Math.sign(e.sweep), t = mod((a-start)*sign);
  return t <= Math.abs(e.sweep)+EPS/e.radius || (TAU-t)*e.radius <= EPS;
}
function onEdge(e,p) {
  if (e.kind === 'arc') return Math.abs(dist(e.center,p)-e.radius) < EPS*4 && atAngle(e,angle(p,e.center));
  const v = sub(e.end,e.start), n = Math.hypot(...v), w = sub(p,e.start);
  return Math.abs(cross(w,v))/n <= EPS && dot(w,v)/n >= -EPS && dot(sub(p,e.end),v)/n <= EPS;
}

function supportCrossings(a,b) {
  if (a.kind === 'line' && b.kind === 'line') {
    const v = unit(sub(a.end,a.start)), w = unit(sub(b.end,b.start)), d = cross(v,w);
    return Math.abs(d)<1e-12 ? [] : [add(a.start,v,cross(sub(b.start,a.start),w)/d)];
  }
  if (a.kind === 'arc' && b.kind === 'line') return supportCrossings(b,a);
  if (a.kind === 'line') {
    const v = unit(sub(a.end,a.start)), base = add(a.start,v,dot(sub(b.center,a.start),v));
    const distance = dist(base,b.center);
    if (distance>b.radius+EPS) return [];
    const half = Math.sqrt(Math.max(0,(b.radius-distance)*(b.radius+distance)));
    return half < EPS ? [base] : [add(base,v,half),add(base,v,-half)];
  }
  const delta = sub(b.center,a.center), d = Math.hypot(...delta);
  if (d<EPS || d>a.radius+b.radius+EPS || d+EPS<Math.abs(a.radius-b.radius)) return [];
  const v = unit(delta), along=((a.radius-b.radius)*(a.radius+b.radius)+d*d)/(2*d);
  const half = Math.sqrt(Math.max(0,(a.radius-along)*(a.radius+along))), base=add(a.center,v,along);
  return half<EPS ? [base] : [add(base,left(v),half),add(base,left(v),-half)];
}
function crossings(a,b) {
  return [...supportCrossings(a,b),a.start,a.end,b.start,b.end].filter(p=>onEdge(a,p)&&onEdge(b,p));
}
function bounds(e) {
  const ps=[e.start,e.end];
  if (e.kind==='arc') for (const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]) if (atAngle(e,a)) ps.push(onCircle(e.center,e.radius,a));
  return [Math.min(...ps.map(p=>p[0])),Math.min(...ps.map(p=>p[1])),Math.max(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[1]))];
}
function boxDistance(a,b) {
  return Math.hypot(Math.max(0,a[0]-b[2],b[0]-a[2]),Math.max(0,a[1]-b[3],b[1]-a[3]));
}
export function pathBounds(path) {
  return path.reduce((a,e)=>[Math.min(a[0],e.box[0]),Math.min(a[1],e.box[1]),Math.max(a[2],e.box[2]),Math.max(a[3],e.box[3])],
    [Infinity,Infinity,-Infinity,-Infinity]);
}
function withBoxes(path) { for (const e of path) e.box=bounds(e); return path; }
function simple(path) {
  const sorted=path.map((e,i)=>({e,i})).sort((a,b)=>a.e.box[0]-b.e.box[0]);
  for (let i=0;i<sorted.length;i++) for (let j=i+1;j<sorted.length;j++) {
    const {e:a,i:ia}=sorted[i],{e:b,i:ib}=sorted[j];
    if (b.box[0]>a.box[2]+EPS) break;
    if (boxDistance(a.box,b.box)>EPS) continue;
    const joints=[];
    if ((ia+1)%path.length===ib) joints.push(a.end);
    if ((ib+1)%path.length===ia) joints.push(b.end);
    if (crossings(a,b).some(p=>!joints.some(joint=>dist(p,joint)<=EPS*4))) return false;
  }
  return true;
}
export function validatedPath(loop) {
  const path=withBoxes(edges(loop)), area=signedArea(path);
  if (Math.abs(area)<EPS || !simple(path)) fail('В контуре есть самопересечение или нулевая площадь.');
  return area>0 ? path : withBoxes(path.reverse().map(reversed));
}
function tangent(e,p) {
  if (e.kind==='line') return unit(sub(e.end,e.start));
  const radial=unit(sub(p,e.center));
  return left(radial).map(n=>n*Math.sign(e.sweep));
}
function offsetEdge(e,r) {
  if (e.kind==='line') {
    const normal=left(tangent(e,e.start));
    return line(add(e.start,normal,-r),add(e.end,normal,-r));
  }
  const radius=e.radius+Math.sign(e.sweep)*r;
  if (radius<=EPS) fail('Радиус фрезы слишком велик для вогнутой дуги детали.');
  return arc(add(e.center,unit(sub(e.start,e.center)),radius),add(e.center,unit(sub(e.end,e.center)),radius),e.center,radius,e.sweep);
}
export function offsetPath(path,r) {
  const tooTight=path.filter(e=>e.kind==='arc' && e.sweep<0 && e.radius<r-EPS).sort((a,b)=>a.radius-b.radius)[0];
  if(tooTight) {
    const mm=n=>Number(n.toFixed(4));
    fail('Внутренний радиус '+mm(tooTight.radius)+' мм. Для этой дуги нужен диаметр фрезы не более '+mm(2*tooTight.radius)+' мм (выбран '+mm(2*r)+' мм).');
  }
  const offsets=path.map(e=>e.kind==='arc' && e.sweep<0 && Math.abs(e.radius-r)<=EPS ?
    {kind:'point',start:e.center,end:e.center}:offsetEdge(e,r));
  const starts=offsets.map(e=>e.start), ends=offsets.map(e=>e.end), joins=new Map();
  for (let i=0;i<path.length;i++) {
    const j=(i+1)%path.length, joint=path[i].end;
    const v=tangent(path[i],joint), w=tangent(path[j],joint), turn=Math.atan2(cross(v,w),dot(v,w));
    if (Math.abs(Math.abs(turn)-Math.PI) < 1e-8) fail('Острый возврат контура недоступен фрезе.');
    if (dist(ends[i],starts[j])<=EPS) continue;
    if (offsets[i].kind==='point'||offsets[j].kind==='point') fail('Переход к внутренней дуге требует меньшего диаметра фрезы.');
    if (turn>0) {
      const join=arc(ends[i],starts[j],joint,r,turn);
      if(offsets[i].kind==='line'&&offsets[j].kind==='line')
        join.cornerTip=supportCrossings(offsets[i],offsets[j])[0];
      joins.set(i,join);
    } else {
      const hits=supportCrossings(offsets[i],offsets[j]).filter(p=>onEdge(offsets[i],p)&&onEdge(offsets[j],p));
      hits.sort((a,b)=>dist(a,joint)-dist(b,joint));
      if (!hits.length) fail('Фреза не помещается в изгиб внешнего контура.');
      ends[i]=starts[j]=hits[0];
    }
  }
  const result=[];
  for (let i=0;i<offsets.length;i++) {
    const e=offsets[i],a=starts[i],b=ends[i];
    if (e.kind==='point') continue;
    if (dist(a,b)<=EPS) fail('При компенсации фрезы исчез участок внешнего контура.');
    if (e.kind==='line') {
      if (dot(sub(b,a),sub(e.end,e.start))<=0) fail('Фреза не помещается между углами детали.');
      result.push(line(a,b));
    } else {
      const sign=Math.sign(e.sweep), sweep=sign*mod(sign*(angle(b,e.center)-angle(a,e.center)));
      if (Math.abs(sweep)>Math.abs(e.sweep)+EPS/e.radius) fail('При компенсации изменилось направление дуги.');
      result.push(arc(a,b,e.center,e.radius,sweep));
    }
    if (joins.has(i)) result.push(joins.get(i));
  }
  if (!simple(withBoxes(result))) fail('Траектория самопересекается. Уменьшите диаметр фрезы или исправьте контур.');
  return result;
}
function pointDistance(p,e) {
  if (e.kind==='arc') {
    if (atAngle(e,angle(p,e.center))) return Math.abs(dist(p,e.center)-e.radius);
    return Math.min(dist(p,e.start),dist(p,e.end));
  }
  const v=sub(e.end,e.start), t=Math.max(0,Math.min(1,dot(sub(p,e.start),v)/dot(v,v)));
  return dist(p,add(e.start,v,t));
}
// Interior extrema in addition to the endpoints: common normals of the two
// supports. This includes the closest point of a major arc to another part.
function edgeDistance(a,b) {
  if (crossings(a,b).length) return 0;
  let d=Math.min(pointDistance(a.start,b),pointDistance(a.end,b),pointDistance(b.start,a),pointDistance(b.end,a));
  if (a.kind==='arc' && b.kind==='line') [a,b]=[b,a];
  if (a.kind==='line' && b.kind==='arc') {
    const n=left(unit(sub(a.end,a.start)));
    for (const sign of [-1,1]) { const p=add(b.center,n,sign*b.radius); if (onEdge(b,p)) d=Math.min(d,pointDistance(p,a)); }
  } else if (a.kind==='arc' && dist(a.center,b.center)>EPS) {
    const n=unit(sub(b.center,a.center));
    for (const sign of [-1,1]) { const p=add(a.center,n,sign*a.radius); if (onEdge(a,p)) d=Math.min(d,pointDistance(p,b)); }
  }
  return d;
}
function encloses(path,p) {
  let inside=false;
  for (const e of path) {
    if (e.kind==='line') {
      const [a,b]=[e.start,e.end];
      if ((a[1]>p[1])!==(b[1]>p[1]) && a[0]+(p[1]-a[1])*(b[0]-a[0])/(b[1]-a[1])>p[0]) inside=!inside;
    } else {
      // Monotone sections use the same half-open vertex rule as line edges.
      const a0=angle(e.start,e.center), sign=Math.sign(e.sweep), span=Math.abs(e.sweep);
      const cuts=[0,span,...[Math.PI/2,3*Math.PI/2].map(a=>mod(sign*(a-a0))).filter(t=>t>1e-12&&t<span-1e-12)].sort((a,b)=>a-b);
      for (let i=1;i<cuts.length;i++) {
        const a=a0+sign*cuts[i-1], b=a0+sign*cuts[i];
        const y0=i===1?e.start[1]:onCircle(e.center,e.radius,a)[1];
        const y1=i===cuts.length-1?e.end[1]:onCircle(e.center,e.radius,b)[1];
        if ((y0>p[1])===(y1>p[1])) continue;
        const dy=p[1]-e.center[1], dx=Math.sqrt(Math.max(0,(e.radius-dy)*(e.radius+dy)));
        if (e.center[0]+Math.sign(Math.cos((a+b)/2))*dx>p[0]) inside=!inside;
      }
    }
  }
  return inside;
}
const identity = [1,0,0,1,0,0];
const insideOrOn = (path,p) => encloses(path,p) || path.some(e=>onEdge(e,p));

function fractionOn(e,p) {
  if (dist(e.end,p)<=EPS) return 1;
  if (dist(e.start,p)<=EPS) return 0;
  if (e.kind==='line') return dist(e.start,p)/dist(e.start,e.end);
  return mod(Math.sign(e.sweep)*(angle(p,e.center)-angle(e.start,e.center)))/Math.abs(e.sweep);
}
function pointAt(e,t) {
  return e.kind==='line' ? add(e.start,sub(e.end,e.start),t)
    : onCircle(e.center,e.radius,angle(e.start,e.center)+t*e.sweep);
}
function containsBoundary(outer,loop) {
  const inner=validatedPath(placedLoop(loop,identity));
  // Endpoints alone cannot detect a pocket cutting across a concave notch.
  return inner.every(e=>{
    if (!insideOrOn(outer,e.start)) return false;
    const hits=[0,1];
    for (const b of outer) if (boxDistance(e.box,b.box)<=EPS) {
      for (const p of crossings(e,b)) hits.push(Math.max(0,Math.min(1,fractionOn(e,p))));
    }
    hits.sort((a,b)=>a-b);
    return hits.every((t,i)=>i===0 || t-hits[i-1]<=1e-12 || insideOrOn(outer,pointAt(e,(t+hits[i-1])/2)));
  });
}
export function filterCncMachining(part,language='ru') {
  const warnings=[],holes=[],grooves=[];
  if (!part.cutouts?.length && !part.holes?.length && !part.grooves?.length) return {holes,grooves,warnings};
  const outer=validatedPath(placedLoop(part.profile??part.outline,identity)), en=language==='en';
  for (const loop of part.cutouts??[]) if (!containsBoundary(outer,loop))
    fail(en?'A through cutout extends beyond the adjusted blank.':'Сквозной вырез выходит за контур заготовки с учётом припусков.');
  for (const h of part.holes??[]) {
    if (Array.isArray(h.center) && h.center.length===2 && h.center.every(Number.isFinite) && h.diameter>0 &&
        encloses(outer,h.center) && outer.every(e=>pointDistance(h.center,e)>=h.diameter/2-EPS)) holes.push(h);
    else warnings.push([h.label||'Ø'+h.diameter,en?'bore extends beyond the blank':'отверстие выходит за контур заготовки'].join(' · '));
  }
  for (const g of part.grooves??[]) {
    let fits=false;
    try { fits=containsBoundary(outer,g.points); } catch { /* invalid pocket is reported below */ }
    if (fits) grooves.push(g);
    else warnings.push([g.label,en?'check the pocket boundary against the blank':'контур паза требует проверки относительно заготовки'].filter(Boolean).join(' · '));
  }
  return {holes,grooves,warnings};
}

// Shift each physical edge of a stepped panel by its own BAZIS allowance.
// An arc can be trimmed along a tangent neighbour. When the arc itself
// has an allowance, require both tangent lines to share its exact offset:
// their shifted endpoints then meet the concentric arc at the same angles.
export function steppedBlankBoundary(profile,offsets) {
  const source=withBoxes(edges(placedLoop(profile,identity))), sign=Math.sign(signedArea(source));
  if (!sign||!simple(source)||source.length!==offsets.length) fail('Invalid stepped blank.');
  const isAxis=e=>Math.min(Math.abs(e.start[0]-e.end[0]),Math.abs(e.start[1]-e.end[1]))<=EPS;
  for(const [i,e] of source.entries()){
    if(e.kind==='line'){
      if(!isAxis(e))fail('Unsupported allowance on this contour.');
    }else if(offsets[i]!==0){
      const prev=(i+source.length-1)%source.length,next=(i+1)%source.length;
      if(source[prev].kind!=='line'||source[next].kind!=='line'||
         Math.abs(offsets[prev]-offsets[i])>EPS||Math.abs(offsets[next]-offsets[i])>EPS||
         dot(tangent(source[prev],e.start),tangent(e,e.start))<1-1e-10||
         dot(tangent(e,e.end),tangent(source[next],e.end))<1-1e-10)
        fail('Unsupported allowance on this contour.');
    }
  }
  const shifted=source.map((e,i)=>offsets[i]===0?e:offsetEdge(e,sign*offsets[i]));
  const joins=shifted.map((e,i)=>{
    const j=(i+source.length-1)%source.length,old=shifted[j];
    if (dist(old.end,e.start)<EPS) return e.start;
    if (old.kind==='arc' || e.kind==='arc') {
      const u=tangent(source[j],source[j].end),v=tangent(source[i],source[i].start);
      if (old.kind===e.kind || dot(u,v)<1-1e-10) fail('Unverified arc joint.');
      const curve=old.kind==='arc'?old:e;
      const hits=supportCrossings(old,e).filter(p=>onEdge(curve,p));
      if(hits.length!==1)fail('Ambiguous arc joint.');
      return hits[0];
    }
    const hits=supportCrossings(old,e);
    if(hits.length!==1)fail('Different allowances on collinear edges.');
    return hits[0];
  });
  const result=shifted.map((e,i)=>{
    const a=joins[i],b=joins[(i+1)%joins.length];
    if(dist(a,b)<=EPS)fail('Allowance removed a contour edge.');
    if(e.kind==='line') {
      if(dot(sub(b,a),sub(e.end,e.start))<=0)fail('Allowance reversed a contour edge.');
      return line(a,b);
    }
    const sign=Math.sign(e.sweep),sweep=sign*mod(sign*(angle(b,e.center)-angle(a,e.center)));
    if(Math.abs(sweep)>Math.abs(e.sweep)+EPS/e.radius)fail('Allowance reversed a contour arc.');
    return arc(a,b,e.center,e.radius,sweep);
  });
  if(Math.sign(signedArea(result))!==sign||!simple(withBoxes(result)))fail('Allowance changes contour topology.');
  // With perpendicular straight joins or a trim along a tangent circular
  // arc, each endpoint travels monotonically in both axes. Non-neighbours
  // must remain separate throughout the allowance, even if the final contour
  // looks simple again after two small steps would have passed each other.
  const envelopes=source.map((e,i)=>[Math.min(e.box[0],result[i].box[0]),Math.min(e.box[1],result[i].box[1]),
    Math.max(e.box[2],result[i].box[2]),Math.max(e.box[3],result[i].box[3])]);
  for (let i=0;i<envelopes.length;i++)for(let j=i+2;j<envelopes.length;j++){
    if(i===0&&j===envelopes.length-1)continue;
    if(boxDistance(envelopes[i],envelopes[j])<=EPS)fail('A contour step may collapse within its allowance.');
  }
  return result.map(e=>({type:e.kind,a:e.start,b:e.end,...(e.kind==='arc'?{c:e.center,sweep:e.sweep}:{})}));
}

export function analyticPathsTooClose(a,b,gap) {
  if(encloses(a,b[0].start)||encloses(b,a[0].start)) return true;
  for (const u of a) for (const v of b) {
    if (boxDistance(u.box,v.box)<gap-EPS && edgeDistance(u,v)<gap-EPS) return true;
  }
  return false;
}

export function translatePath(path,x,y) {
  const move=([u,v])=>[x+u,y+v];
  return path.map(e=>({...e,start:move(e.start),end:move(e.end),...(e.kind==='arc'?{center:move(e.center)}:{}),
    box:[x+e.box[0],y+e.box[1],x+e.box[2],y+e.box[3]]}));
}

export function checkSheetPaths(paths,width,height,tooling) {
  const boxes=paths.map(pathBounds);
  for (let i=0;i<paths.length;i++) {
    const box=boxes[i],{gap,edgeGap}=tooling[i];
    if (box[0]<-EPS || box[1]<-EPS || box[2]>width+EPS || box[3]>height+EPS) fail('Контур детали выходит за исходный лист.');
    if (Math.min(box[0],box[1],width-box[2],height-box[3])<edgeGap-EPS)
      fail('Между деталью и краем листа недостаточно места для заданного зазора.');
    for (let j=0;j<i;j++) {
      const spacing=Math.max(gap,tooling[j].gap);
      if (boxDistance(box,boxes[j])>=spacing-EPS) continue;
      if (analyticPathsTooClose(paths[i],paths[j],spacing))fail('Детали перекрываются или между ними недостаточно места для фрезы.');
    }
  }
}
function groupInterval(groups,key,make,lo,hi) {
  let group=groups.get(key);
  if (!group) { group=make(); group.events=[]; groups.set(key,group); }
  group.events.push([lo,1],[hi,-1]);
}
const bucket=(v,precision=1e7)=>Math.round(v*precision);
function combinedPaths(paths) {
  const groups=new Map();
  for (const e of paths.flat()) {
    if (e.kind==='line') {
      let v=unit(sub(e.end,e.start)); if (v[0]<-1e-12 || (Math.abs(v[0])<=1e-12&&v[1]<0)) v=v.map(x=>-x);
      const n=left(v), offset=dot(n,e.start), a=dot(v,e.start), b=dot(v,e.end);
      const key=['L',bucket(v[0],1e10),bucket(v[1],1e10),bucket(offset)].join('/');
      groupInterval(groups,key,()=>({kind:'line',v,origin:n.map(x=>x*offset)}),Math.min(a,b),Math.max(a,b));
    } else {
      const key=['A',...e.center.map(x=>bucket(x)),bucket(e.radius)].join('/');
      const a=mod(angle(e.sweep>0?e.start:e.end,e.center)), b=a+Math.abs(e.sweep);
      const make=()=>({kind:'arc',center:e.center,radius:e.radius});
      groupInterval(groups,key,make,a,Math.min(b,TAU));
      if (b>TAU+EPS/e.radius) groupInterval(groups,key,make,0,b-TAU);
    }
  }
  const result=[];
  for (const g of groups.values()) {
    const events=g.events.sort((a,b)=>a[0]-b[0]);
    const tolerance=g.kind==='arc'?EPS/g.radius:EPS;
    let count=0, start=events[0][0];
    for(let i=0;i<events.length;) {
      const stop=events[i][0]; let delta=0;
      do { delta+=events[i++][1]; } while(i<events.length && events[i][0]-stop<=tolerance);
      if (delta===0 && i<events.length) continue;
      if (count>0 && stop-start>tolerance) {
        if (g.kind==='line') result.push({...line(add(g.origin,g.v,start),add(g.origin,g.v,stop)),shared:count>1});
        else {
          // A DXF ARC whose two angles coincide is ambiguous. Emit halves.
          const breaks=stop-start>=TAU-tolerance?[start,(start+stop)/2,stop]:[start,stop];
          for (let j=1;j<breaks.length;j++) result.push({...arc(onCircle(g.center,g.radius,breaks[j-1]),
            onCircle(g.center,g.radius,breaks[j]),g.center,g.radius,breaks[j]-breaks[j-1]),shared:count>1});
        }
      }
      count+=delta; start=stop;
    }
  }
  return result;
}

// Collinear overlaps have already been combined. Split remaining intersections
// so the CAM chain can continue through a T junction or cross without a lift.
function splitAtJunctions(segments) {
  const entries=segments.map((edge,index)=>({edge,index,box:bounds(edge),cuts:[0,1]}));
  const sweep=entries.slice().sort((a,b)=>a.box[0]-b.box[0]);
  for(let i=0;i<sweep.length;i++)for(let j=i+1;j<sweep.length;j++){
    const a=sweep[i],b=sweep[j];
    if(b.box[0]>a.box[2]+EPS)break;
    if(boxDistance(a.box,b.box)>EPS)continue;
    for(const p of crossings(a.edge,b.edge)){
      a.cuts.push(fractionOn(a.edge,p));b.cuts.push(fractionOn(b.edge,p));
    }
  }
  const result=[];
  for(const {edge,cuts} of entries){
    const length=edge.kind==='arc'?edge.radius*Math.abs(edge.sweep):dist(edge.start,edge.end);
    const stops=cuts.filter(x=>x>EPS/length&&x<1-EPS/length).sort((a,b)=>a-b);
    let previous=0;
    for(const t of [...stops,1]){
      if((t-previous)*length<=EPS)continue;
      const a=previous===0?edge.start:pointAt(edge,previous),b=t===1?edge.end:pointAt(edge,t);
      result.push({...edge,start:a,end:b,...(edge.kind==='arc'?{sweep:edge.sweep*(t-previous)}:{})});
      previous=t;
    }
  }
  return result;
}

export function centerlinesFromPaths(paths,diameter,surroundings=paths) {
  const radius=diameter/2,parts=surroundings.map(path=>({path,box:pathBounds(path)}));
  function clearsCuttingEdge(segment){
    const box=bounds(segment);
    return parts.every(part=>boxDistance(box,part.box)>=radius-EPS ||
      part.path.every(edge=>boxDistance(box,edge.box)>=radius-EPS || edgeDistance(segment,edge)>=radius-EPS));
  }
  const pathsForTool=paths.map(path=>offsetPath(path,radius).flatMap(edge=>{
    if(!edge.cornerTip)return [edge];
    // Two offset straight edges meet at a straight mitre. At a crowded diagonal
    // corner the extension might nick a neighbour. Both edges already reach the
    // original corner tangencies, so end them separately when the tip is unsafe.
    if(dist(edge.center,edge.cornerTip)>4*radius)return [];
    const extensions=[line(edge.start,edge.cornerTip),line(edge.cornerTip,edge.end)];
    return extensions.every(clearsCuttingEdge)?extensions:[];
  }));
  return splitAtJunctions(combinedPaths(pathsForTool));
}

