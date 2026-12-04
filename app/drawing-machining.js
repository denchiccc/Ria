import {documentLabel} from './document-locale.js';
export function machiningType(op){
  if(op.kind==='cutout'||op.sides?.includes('A')&&op.sides?.includes('B'))return documentLabel('Сквозной вырез');
  if(op.sourceKind==='pocket')return documentLabel('Углубление');
  if(op.section?.some(e=>e.type!=='line'))return documentLabel('Фигурная обработка');
  return documentLabel('Паз / выборка по траектории');
}
export function machiningBounds(points){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  return {x:Math.min(...xs),y:Math.min(...ys),right:Math.max(...xs),top:Math.max(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};
}
export function remainingThickness(op,thickness){
  if(op.kind==='cutout'||op.sides?.length===2)return 0;
  // This is the residual thickness for this one operation, not a guarantee
  // about intersecting cuts on the other side or a shaped profile's minimum.
  if(op.sides?.includes('A'))return Math.max(0,op.z[0]);
  if(op.sides?.includes('B'))return Math.max(0,thickness-op.z[1]);
  return null;
}
export function profileRadii(op){
  if(op.sourceKind==='pocket')return [];
  const finite=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
  return [...new Set((op.section||[]).filter(e=>e.type==='arc'||e.type==='circle').flatMap(e=>{
    const r=Number.isFinite(e.radius)&&e.radius>0?e.radius:e.type==='arc'&&finite(e.a)&&finite(e.c)?Math.hypot(e.a[0]-e.c[0],e.a[1]-e.c[1]):NaN;
    return Number.isFinite(r)&&r>0?[r]:[];
  }))];
}
export function boundaryLengths(op){
  return (op.segments||[]).filter(e=>e.type==='line').map((e,i)=>({...e,label:`С${i+1}`,length:Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])}));
}

// Plan arcs come only from analytic BAZIS elements. The sampled outline is
// deliberately never fitted to a circle; a milling section is a different plane.
export function analyticMachiningArcs(op){
  const finite=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
  const elements=op.kind==='contour'?[op]:op.segments||[];
  return elements.filter(e=>e.type==='arc'&&finite(e.a)&&finite(e.b)&&finite(e.c)).flatMap(e=>{
    const radius=Math.hypot(e.a[0]-e.c[0],e.a[1]-e.c[1]);
    return radius>.00001&&Math.abs(Math.hypot(e.b[0]-e.c[0],e.b[1]-e.c[1])-radius)<.05?[{...e,radius}]:[];
  });
}
export function machiningRadii(op){
  const radii=[...analyticMachiningArcs(op).map(a=>a.radius),...profileRadii(op)];
  return radii.filter(r=>Number.isFinite(r)&&r>0).filter((r,i,list)=>list.findIndex(other=>Math.abs(other-r)<.00001)===i);
}
