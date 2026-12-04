const TAU = Math.PI * 2;
const positive = a => (a % TAU + TAU) % TAU;
export function contourBounds(contour) {
  const points = [];
  for (const e of contour || []) {
    if (e.type === 'line') points.push(e.a, e.b);
    else if (e.type === 'circle') {
      if (!(e.radius > 0)) throw Error('Некорректный радиус панели.');
      points.push([e.c[0] - e.radius,e.c[1] - e.radius],[e.c[0] + e.radius,e.c[1] + e.radius]);
    } else if (e.type === 'arc') {
      const start = Math.atan2(e.a[1]-e.c[1],e.a[0]-e.c[0]), end = Math.atan2(e.b[1]-e.c[1],e.b[0]-e.c[0]);
      const radius = Math.hypot(e.a[0]-e.c[0],e.a[1]-e.c[1]);
      let span = e.direction ? positive(end-start) : positive(start-end); if (span < 1e-10) span = TAU;
      points.push(e.a,e.b);
      for (const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]) if ((e.direction ? positive(angle-start) : positive(start-angle)) <= span + 1e-10) points.push([e.c[0]+Math.cos(angle)*radius,e.c[1]+Math.sin(angle)*radius]);
    } else throw Error('Неизвестный элемент контура панели.');
  }
  if (!points.length || points.some(p=>!p || !p.every(Number.isFinite))) throw Error('Некорректные размеры панели.');
  const min = [Infinity,Infinity], max = [-Infinity,-Infinity];
  for (const p of points) for (let i=0;i<2;i++) { min[i]=Math.min(min[i],p[i]); max[i]=Math.max(max[i],p[i]); }
  const width=max[0]-min[0],height=max[1]-min[1];
  if (!(width > 0 && height > 0)) throw Error('Нулевая площадь панели.');
  return { min,max,width,height };
}
// Rendered instances keep their original contour dimensions, independent of
// rotation, opening animations, machining and edge-band meshes.
export function selectedPanelArea(panels) {
  let areaM2=0,count=0,missing=0;
  for(const panel of new Set(panels)) {
    if(panel.userData?.type!==4002)continue;
    count++;
    const size=panel.userData.panelAreaSize;
    if(!size || ![size.width,size.height].every(n=>Number.isFinite(n)&&n>0)) {missing++;continue;}
    const area=size.width*size.height/1e6;
    if(!Number.isFinite(area)){missing++;continue;}
    areaM2+=area;
  }
  return {areaM2,count,missing};
}

export function panelArea(objects) {
  let panelAreaM2=0,panelAreaCount=0,panelAreaMissing=0;
  const seen=new Set();
  function visit(n) {
    if (seen.has(n) || n.booleanOperation) return; seen.add(n);
    if (n.type===4002) {
      // A later machining read error does not invalidate the panel's already
      // decoded outline. This total uses rectangular dimensions only.
      try { const b=contourBounds(n.contour); panelAreaM2+=b.width*b.height/1e6; panelAreaCount++; }
      catch { panelAreaMissing++; }
    }
    (n.children||[]).forEach(visit);
  }
  objects.forEach(visit);
  return {panelAreaM2:panelAreaMissing ? null : panelAreaM2,panelAreaCount,panelAreaMissing};
}
