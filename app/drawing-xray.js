import * as THREE from '/vendor/three.module.js';
import {projectPoint,holeInView,groovePoints} from './drawing-data.js';

const project=(p,side,size)=>projectPoint(p.toArray(),side,size);
function hull(points){
  const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const unique=sorted.filter((p,i)=>!i||Math.hypot(p[0]-sorted[i-1][0],p[1]-sorted[i-1][1])>1e-7);
  if(unique.length<3)return unique;
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const half=values=>{const out=[];for(const p of values){while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=1e-9)out.pop();out.push(p);}return out;};
  return [...half(unique).slice(0,-1),...half(unique.slice().reverse()).slice(0,-1)];
}
export function hiddenOperation(op,side,size){
  return op.kind==='hole'?!holeInView(op,side):op.kind==='groove'?!groovePoints(op,side,size).length:false;
}
export function holeProjection(h,side,size){
  const start=new THREE.Vector3(...h.entry),axis=new THREE.Vector3(...h.direction).normalize();
  // h.exit is the opposite solid surface even for blind drilling. Stop at the
  // actual depth instead, otherwise a blind hole becomes a false through-hole.
  const end=start.clone().addScaledVector(axis,h.depth);
  const a=project(start,side,size),b=project(end,side,size),point=h.through&&h.exitSide===side?b:a;
  const along=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(along<1e-7)return {point,end:b,circle:true,outline:[]};
  const u=new THREE.Vector3().crossVectors(axis,Math.abs(axis.z)<.9?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0)).normalize(),v=new THREE.Vector3().crossVectors(axis,u),points=[];
  for(const center of [start,end])for(let i=0;i<48;i++){
    const angle=i*Math.PI/24;
    points.push(project(center.clone().addScaledVector(u,Math.cos(angle)*h.diameter/2).addScaledVector(v,Math.sin(angle)*h.diameter/2),side,size));
  }
  return {point,end:b,circle:false,outline:hull(points)};
}
export function grooveProjection(g,side,size){
  if(side==='A'||side==='B')return g.points.map(p=>projectPoint(p,side,size));
  const points=g.z.flatMap(z=>g.points.map(p=>projectPoint([p[0],p[1],z],side,size)));
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
}
