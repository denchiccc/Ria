import * as THREE from '/vendor/three.module.js';
import {contourShapes,sample,CONTOUR_SAMPLING_LIMITS} from './contours.js';

const finitePoint=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite);
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=1e-4;
const fail=()=>{throw new Error('Некорректная фигурная обработка фурнитуры.');};
function direction(value){
  if(!finitePoint(value,3))fail();
  const length=Math.hypot(...value);
  if(!Number.isFinite(length)||length<1e-8)fail();
  return new THREE.Vector3(...value).divideScalar(length);
}

// The native 2D profile belongs to the fitting definition, with its +Z along
// the drilling axis. Keep these two axes through the COMPLETE fitting/owner
// transform; deriving them again from a world-space direction would lose roll.
export function holeProfileAxes(value){
  const normal=direction(value),rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
  return {x:new THREE.Vector3(1,0,0).applyQuaternion(rotation).toArray(),y:new THREE.Vector3(0,1,0).applyQuaternion(rotation).toArray()};
}

// Shared validated native section for solid and drawing consumers. Every
// returned point/vector/shape is independent of the input records.
export function shapedHoleProfile(hole){
  if(!hole||!finitePoint(hole.position,3)||!Number.isFinite(hole.depth)||hole.depth<=0||hole.depth>=100000||!Array.isArray(hole.contour)||!hole.contour.length||hole.contour.length>4096)fail();
  const normal=direction(hole.direction);
  if(!finitePoint(hole.profileX,3)||!finitePoint(hole.profileY,3))fail();
  const x=new THREE.Vector3(...hole.profileX),y=new THREE.Vector3(...hole.profileY);
  if(Math.abs(x.length()-1)>1e-6||Math.abs(y.length()-1)>1e-6||Math.abs(x.dot(y))>1e-6||Math.abs(x.dot(normal))>1e-6||Math.abs(y.dot(normal))>1e-6||x.clone().cross(y).dot(normal)<1-1e-6)fail();
  x.normalize();y.normalize();
  const nodes=[],degrees=[],samples=[];
  const vertex=p=>{
    const matches=nodes.flatMap((q,index)=>near(p,q)?[index]:[]);
    if(matches.length>1)fail();
    if(matches.length)return matches[0];
    nodes.push(p);degrees.push(0);return nodes.length-1;
  };
  for(const element of hole.contour){
    if(!element||!['line','arc','circle'].includes(element.type))fail();
    if(element.type==='circle'){
      if(!finitePoint(element.c,2)||!Number.isFinite(element.radius)||element.radius<=0)fail();
    }else{
      if(!finitePoint(element.a,2)||!finitePoint(element.b,2))fail();
      if(element.type==='line'&&Math.hypot(element.a[0]-element.b[0],element.a[1]-element.b[1])<1e-9)fail();
      if(element.type==='arc'&&(!finitePoint(element.c,2)||![0,1].includes(element.direction)||Math.abs(Math.hypot(element.a[0]-element.c[0],element.a[1]-element.c[1])-Math.hypot(element.b[0]-element.c[0],element.b[1]-element.c[1]))>1e-4))fail();
      degrees[vertex(element.a)]++;degrees[vertex(element.b)]++;
    }
    samples.push(...sample(element).map(p=>p.slice()));
    if(samples.length>CONTOUR_SAMPLING_LIMITS.contourPoints)fail();
  }
  if(degrees.some(count=>count!==2)||samples.some(p=>!finitePoint(p,2)))fail();
  const shapes=contourShapes(hole.contour);
  if(!shapes.length)fail();
  return {normal,x,y,samples,shapes,position:new THREE.Vector3(...hole.position)};
}

// Only the extrusion caps receive the same tiny CSG overlap as round drills.
// The native profile, its opening width and its in-plane coordinates stay exact.
export function shapedHoleGeometry(hole,extra=0){
  if(!Number.isFinite(extra)||extra<0||extra>1)fail();
  const {normal,x,y,shapes,position}=shapedHoleProfile(hole),matrix=new THREE.Matrix4().makeBasis(x,y,normal);
  matrix.setPosition(position.addScaledVector(normal,-extra));
  const geometry=new THREE.ExtrudeGeometry(shapes,{depth:hole.depth+extra*2,steps:1,bevelEnabled:false});
  geometry.applyMatrix4(matrix);geometry.computeBoundingBox();
  if(!geometry.attributes.position.count||![...geometry.boundingBox.min.toArray(),...geometry.boundingBox.max.toArray()].every(Number.isFinite)){geometry.dispose();fail();}
  return geometry;
}

// Radius is just a fallback envelope in native shaped-hole records: a tie's
// connecting channel can extend far beyond it. Bound the actual swept profile.
export function shapedHoleBounds(hole){
  const {normal,x,y,samples,position}=shapedHoleProfile(hole),bounds=new THREE.Box3();
  for(const p of samples)for(const depth of [0,hole.depth])bounds.expandByPoint(position.clone().addScaledVector(x,p[0]).addScaledVector(y,p[1]).addScaledVector(normal,depth));
  if(bounds.isEmpty()||![...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite))fail();
  return bounds;
}
