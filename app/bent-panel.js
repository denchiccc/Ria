import * as THREE from '/vendor/three.module.js';
import {contourBounds} from './panel-area.js';
import {panelLayers} from './panel-layers.js';

const TAU=2*Math.PI,EPS=.04,MAX_STOPS=4096,MAX_VERTICES=1_500_000;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const pointValid=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<100000);
function upperBound(values,value){let lo=0,hi=values.length;while(lo<hi){const mid=(lo+hi)>>>1;if(values[mid]<=value)lo=mid+1;else hi=mid;}return lo;}

// BAZIS keeps both the cutting blank (XY) and an ordered bending section (XZ).
// Its start corresponds to the leftmost blank coordinate, including negative
// and shifted origins. Direction selects which side receives the thickness.
export function createPanelBend(panel) {
  if(!panel.bent)return null;
  const {contour,direction=0,interlayerThickness=0}=panel.bent;
  if(!Array.isArray(contour)||!contour.length||![0,1].includes(direction)||!Number.isFinite(interlayerThickness)||interlayerThickness!==0)throw Error('Неподдерживаемые параметры гнутой панели.');
  const {min,max}=contourBounds(panel.contour),width=max[0]-min[0];
  const layers=panelLayers(panel),offset=Math.max(Math.abs(layers.low),Math.abs(layers.high));
  const segments=[],stops=[min[0]];let length=0,previous;
  for(const e of contour){
    if(!['line','arc'].includes(e.type)||!pointValid(e.a)||!pointValid(e.b)||(previous&&distance(previous,e.a)>EPS))throw Error('Некорректный контур изгиба панели.');
    let segment;
    if(e.type==='line'){
      const size=distance(e.a,e.b);if(size<1e-7)continue;
      const tangent=e.b.map((v,i)=>(v-e.a[i])/size);
      segment={length:size,at:s=>({p:e.a.map((v,i)=>v+tangent[i]*s),t:tangent,k:0})};
    }else{
      if(!pointValid(e.c)||![0,1].includes(e.direction))throw Error('Некорректная дуга изгиба панели.');
      const radius=distance(e.a,e.c);if(radius<EPS||Math.abs(radius-distance(e.b,e.c))>EPS)throw Error('Некорректный радиус изгиба панели.');
      const start=Math.atan2(e.a[1]-e.c[1],e.a[0]-e.c[0]),end=Math.atan2(e.b[1]-e.c[1],e.b[0]-e.c[0]);
      let angle=end-start;if(e.direction&&angle<=0)angle+=TAU;if(!e.direction&&angle>=0)angle-=TAU;
      const sign=Math.sign(angle),size=Math.abs(angle)*radius;
      segment={length:size,radius,angle,at:s=>{const a=start+sign*s/radius;return {p:[e.c[0]+radius*Math.cos(a),e.c[1]+radius*Math.sin(a)],t:[-sign*Math.sin(a),sign*Math.cos(a)],k:sign/radius};}};
    }
    if(segments.length){
      const previous=segments.at(-1),a=previous.at(previous.length).t,b=segment.at(0).t;
      if(a[0]*b[0]+a[1]*b[1]<.99999)throw Error('Участки контура изгиба не сопряжены плавно.');
    }
    segment.start=length;segments.push(segment);
    // At most .025 mm chord error and 3 degrees between adjacent strips.
    const step=segment.radius?Math.min(Math.PI/60,2*Math.acos(Math.max(-1,1-.025/(segment.radius+offset)))):Infinity;
    const count=segment.radius?Math.ceil(Math.abs(segment.angle)/step):1;
    if(stops.length+count>MAX_STOPS)throw Error('Контур изгиба слишком сложный.');
    for(let i=1;i<=count;i++)stops.push(min[0]+length+segment.length*i/count);
    length+=segment.length;previous=e.b;
  }
  if(!segments.length||Math.abs(length-width)>Math.max(EPS,width*1e-5))throw Error('Длина контура изгиба не совпадает с развёрткой панели.');
  // Avoid a Float32 blank endpoint spilling past a mathematically exact arc.
  stops[stops.length-1]=max[0];
  if(distance(contour[0].a,previous)<EPS)throw Error('Контур изгиба должен быть незамкнутым.');
  const sign=direction===1?-1:1,starts=segments.map(e=>e.start);
  const frame=x=>{const s=Math.min(length,Math.max(0,x-min[0]));const e=segments[Math.max(0,upperBound(starts,s)-1)];return e.at(s-e.start);};
  return {stops,sign,point:([x,y,z])=>{const {p,t}=frame(x);return [p[0]-sign*t[1]*z,y,p[1]+sign*t[0]*z];},normal:([x,y,z],[nx,ny,nz])=>{
    const {t,k}=frame(x),scale=1-sign*k*z;
    if(scale<=1e-6)throw Error('Толщина панели превышает внутренний радиус изгиба.');
    const v=new THREE.Vector3(t[0]*nx/scale-sign*t[1]*nz,ny,t[1]*nx/scale+sign*t[0]*nz);return v.normalize().toArray();
  }};
}

// Split the *flat* triangles at the same arc-length stations before bending.
// Moving only the four corners would leave a flat diagonal across the arc.
// Interpolate UVs here, after coating/banding ownership and texture direction.
export function bendGeometry(source,panel,mapper=createPanelBend(panel)) {
  if(!mapper)return source;
  const attrs=Object.entries(source.attributes),offsets=[];let stride=0;
  for(const [,a]of attrs){offsets.push(stride);stride+=a.itemSize;}
  const pOffset=offsets[attrs.findIndex(([name])=>name==='position')],nOffset=offsets[attrs.findIndex(([name])=>name==='normal')];
  const output=attrs.map(()=>[]),index=source.index,p=source.attributes.position;
  if((index?.count??p.count)>MAX_VERTICES)throw Error('Превышен предел геометрии гнутой панели.');
  const stops=mapper.stops;let work=0;
  function clip(poly,x,sign){const result=[];for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=(a[pOffset]-x)*sign,db=(b[pOffset]-x)*sign,inside=da>=0;
    if(inside)result.push(a);
    if(inside!==(db>=0)){const t=da/(da-db);const v=a.map((n,j)=>n+(b[j]-n)*t);v[pOffset]=x;result.push(v);}
  }return result;}
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  function append(poly){for(let j=1;j<poly.length-1;j++){
    const tri=mapper.sign<0?[poly[0],poly[j+1],poly[j]]:[poly[0],poly[j],poly[j+1]];
    a.fromArray(tri[0],pOffset);b.fromArray(tri[1],pOffset);c.fromArray(tri[2],pOffset);
    if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-18)continue;
    const mappedTri=tri.map(vertex=>{
      const v=vertex.slice(),point=v.slice(pOffset,pOffset+3),mapped=mapper.point(point);
      if(nOffset!==undefined){const normal=mapper.normal(point,v.slice(nOffset,nOffset+3));v.splice(nOffset,3,...normal);}
      v.splice(pOffset,3,...mapped);
      return v.map(Math.fround);
    });
    // Float32 endpoints can lie a few microns beyond an exact path station.
    // Clamping them must not leave zero-area faces or self-edges in the mesh.
    a.fromArray(mappedTri[0],pOffset);b.fromArray(mappedTri[1],pOffset);c.fromArray(mappedTri[2],pOffset);
    if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-18)continue;
    for(const v of mappedTri){
      attrs.forEach(([,attr],k)=>output[k].push(...v.slice(offsets[k],offsets[k]+attr.itemSize)));
    }
    if(output[0].length/attrs[0][1].itemSize>MAX_VERTICES)throw Error('Превышен предел геометрии гнутой панели.');
  }}
  for(let i=0;i<(index?.count??p.count);i+=3){
    const tri=[0,1,2].map(j=>{const k=index?index.getX(i+j):i+j;return attrs.flatMap(([,attr])=>Array.from({length:attr.itemSize},(_,c)=>attr.array[k*attr.itemSize+c]));});
    a.fromArray(tri[0],pOffset);b.fromArray(tri[1],pOffset);c.fromArray(tri[2],pOffset);
    if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-18)continue;
    const min=Math.min(...tri.map(v=>v[pOffset])),max=Math.max(...tri.map(v=>v[pOffset]));
    // End caps are not split: inclusive slabs would otherwise duplicate them.
    if(max-min<1e-7){append(tri);continue;}
    for(let s=Math.max(1,upperBound(stops,min));s<stops.length&&stops[s-1]<max;s++){
      if(++work>1_500_000)throw Error('Превышен предел расчёта гнутой панели.');
      if(stops[s]<=min||stops[s-1]>=max)continue;
      let poly=tri;if(stops[s-1]>min)poly=clip(poly,stops[s-1],1);if(stops[s]<max)poly=clip(poly,stops[s],-1);
      append(poly);
    }
  }
  const result=new THREE.BufferGeometry();attrs.forEach(([name,attr],i)=>result.setAttribute(name,new THREE.Float32BufferAttribute(output[i],attr.itemSize)));
  result.userData=structuredClone(source.userData);result.computeBoundingBox();result.computeBoundingSphere();return result;
}
