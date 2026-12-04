import {Vector2,Vector3,Raycaster,Box3} from '/vendor/three.module.js';
import {visibleInHierarchy} from './panel-visibility.js';

export function rulerPointWorld(anchor) {
  anchor.object.updateWorldMatrix(true,false);
  return anchor.object.localToWorld(anchor.local.clone());
}

export function rulerDistance(a,b) {
  const delta=rulerPointWorld(b).sub(rulerPointWorld(a));
  return {distance:delta.length(),width:Math.abs(delta.x),height:Math.abs(delta.y),depth:Math.abs(delta.z)};
}

export function projectRulerPoint(world,camera,width,height) {
  const p=world.clone().project(camera);
  if(![p.x,p.y,p.z].every(Number.isFinite)||p.z<-1||p.z>1)return null;
  return new Vector2((p.x+1)*width/2,(1-p.y)*height/2);
}

export const RULER_MODES=[
  {id:'floor',label:'По вертикали до пола',hint:'Нажмите на элемент: размер от его самой нижней точки до нулевой высоты проекта БАЗИС появится автоматически. Положение сетки на замер не влияет.'},
  {id:'elements',label:'Между элементами',hint:'Выберите две детали или два объекта фурнитуры. Размер — кратчайший зазор между поверхностями. При касании или пересечении — 0 мм.'},
  {id:'vertices',label:'Вершины',hint:'Только угловые точки на концах рёбер. Середина ребра и поверхность не выбираются.',vertices:true},
  {id:'edges',label:'Рёбра',hint:'Ближайшая точка вдоль ребра, без притягивания к его вершинам. Внутри поверхности точка не выбирается.',edges:true},
  {id:'surface',label:'Поверхности',hint:'Точка на поверхности точно под пальцем или указателем, без привязки к вершинам и рёбрам.',surface:true},
  {id:'surface-edges',label:'Вершины и поверхности',hint:'Рядом с углом — вершина. В остальных местах — точка на поверхности. Без привязки вдоль рёбер.',vertices:true,surface:true},
  {id:'centers-edges',label:'Центры панелей и вершины',hint:'Центры лицевой и обратной сторон панели по её габаритам, а также угловые точки.',centers:true,vertices:true},
  {id:'midpoints',label:'Середины рёбер',hint:'Точная середина прямого ребра. Для выбора приблизьте нужный край.',midpoints:true},
  {id:'holes',label:'Центры отверстий',hint:'Центр входа сверления, для сквозных — также выхода. По данным присадки; скрытый крепёж можно убрать во вкладке «Видимость».',holes:true},
  {id:'holes-edges',label:'Отверстия и вершины',hint:'Центры отверстий и угловые точки — для замера отступов присадки.',holes:true,vertices:true},
  {id:'all',label:'Все привязки',hint:'Отверстия, центры панелей, середины рёбер, вершины и рёбра. В остальных местах — поверхность.',holes:true,centers:true,midpoints:true,vertices:true,edges:true,surface:true},
];
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const priority={hole:0,center:1,midpoint:2,vertex:3,edge:4};

// Keep an index per loaded model. Geometry is decoded lazily near the pointer;
// camera motion and opening animations only transform the existing local targets.
export function createRulerIndex(meshes){
  return meshes.filter(m=>m.isMesh&&['panel','hardware','object'].includes(m.userData.category)).map(mesh=>({mesh}));
}
function panelTargets(mesh){
  const part=mesh.parent,d=part?.userData.drawing;
  // Drawing coordinates describe the flat blank. Until those targets have an
  // explicit bend-space mapping, never offer them on the curved solid.
  if(part?.userData.bentPanel)return [];
  if(mesh.userData.category!=='panel'||part?.userData.type!==4002||!d||d.error||!validPoint(d.dimensions)||d.dimensions.some(n=>n<=0)||d.origin?.length!==2||!d.origin.every(Number.isFinite))return [];
  const box=mesh.geometry.boundingBox,targets=[];
  // Older prepared scenes store drawing coordinates relative to the extrusion
  // origin. Recover that offset only if both bounds agree, never guess a shift.
  const zs=(d.sideOutline||[]).map(p=>p[2]).filter(Number.isFinite);
  let zOffset=d.zOffset;
  if(!Number.isFinite(zOffset)&&zs.length){
    let min=Infinity,max=-Infinity;for(const z of zs){min=Math.min(min,z);max=Math.max(max,z);}
    const low=box.min.z-min,high=box.max.z-max;
    if(Math.abs(low-high)<.025)zOffset=(low+high)/2;
  }
  if(!Number.isFinite(zOffset))return targets;
  const local=p=>new Vector3(p[0]+d.origin[0],p[1]+d.origin[1],p[2]+zOffset);
  for(const [z,sign] of [[0,-1],[d.dimensions[2],1]])targets.push({object:part,local:local([d.dimensions[0]/2,d.dimensions[1]/2,z]),normal:new Vector3(0,0,sign),kind:'center'});
  for(const hole of d.holes||[]){
    if(!validPoint(hole.entry)||!validPoint(hole.direction)||hole.uncertain?.length||!(hole.diameter>0))continue;
    const direction=new Vector3(...hole.direction).normalize();if(direction.lengthSq()<.9)continue;
    const label=`${hole.label||hole.id||'Отверстие'} · Ø ${hole.diameter.toLocaleString('ru-RU',{maximumFractionDigits:2})} мм`;
    targets.push({object:part,local:local(hole.entry),normal:direction.clone().negate(),kind:'hole',label});
    if(hole.through&&validPoint(hole.exit))targets.push({object:part,local:local(hole.exit),normal:direction,kind:'hole',label});
  }
  return targets;
}
function outlineSegments(outline){
  const p=outline.geometry.attributes.position,groups=new Map();
  // Join touching collinear fragments left by drilling/CSG: their split points
  // are neither real corners nor meaningful midpoints. Preserve actual gaps.
  for(let i=0;i+1<p.count;i+=2){
    const a=new Vector3().fromBufferAttribute(p,i),b=new Vector3().fromBufferAttribute(p,i+1),direction=b.clone().sub(a);
    if(direction.lengthSq()<1e-10)continue;direction.normalize();
    const first=direction.toArray().find(v=>Math.abs(v)>1e-7);if(first<0)direction.negate();
    const origin=a.clone().addScaledVector(direction,-a.dot(direction));
    const key=[...direction.toArray().map(v=>v.toFixed(5)),...origin.toArray().map(v=>v.toFixed(4))].join(',');
    if(!groups.has(key))groups.set(key,{direction,segments:[]});
    const da=a.dot(direction),db=b.dot(direction);
    groups.get(key).segments.push(da<db?{a,b,start:da,end:db}:{a:b,b:a,start:db,end:da});
  }
  const segments=[];
  for(const group of groups.values()){
    group.segments.sort((a,b)=>a.start-b.start);let previous;
    for(const s of group.segments){
      if(previous&&s.start<=previous.end+.001){if(s.end>previous.end){previous.b=s.b;previous.end=s.end;}}
      else{previous={...s};segments.push(previous);}
    }
  }
  return segments;
}

// Original geometry is used in both normal and x-ray views, including when
// render-only LODs are active. Triangle diagonals are never snap targets.
export function pickRulerPoint(meshes,raycaster,{camera,width,height,snap=true,mode=snap?'surface-edges':'surface',radius=14,index=createRulerIndex(meshes),xray=false}={}) {
  const settings=RULER_MODES.find(m=>m.id===mode)||RULER_MODES.find(m=>m.id==='surface-edges');
  const visible=meshes.filter(o=>o.isMesh&&['panel','edge','hardware','object'].includes(o.userData.category)&&visibleInHierarchy(o));
  for(const mesh of visible)mesh.updateWorldMatrix(true,false);
  const surface=()=>{const hit=raycaster.intersectObjects(visible,false)[0];return hit?{object:hit.object,local:hit.object.worldToLocal(hit.point.clone()),kind:'surface'}:null;};
  if(!camera||width<=0||height<=0||mode==='surface')return settings.surface?surface():null;
  camera.updateMatrixWorld(true);
  const pointer=projectRulerPoint(raycaster.ray.at(Math.max(camera.near*2,1),new Vector3()),camera,width,height);
  if(!pointer)return null;
  const candidates=[],worldBox=new Box3(),center=new Vector3(),nearest=new Vector3();
  const add=(object,point,kind,label,normal,edge)=>{
    const projected=projectRulerPoint(point,camera,width,height),distance=projected?.distanceToSquared(pointer);
    if(distance===undefined||distance>radius*radius)return;
    if(normal&&normal.dot(point.clone().sub(raycaster.ray.origin))>=0)return;
    candidates.push({object,point:point.clone(),kind,label,distance,projected,...(edge?{edge}: {})});
  };
  const visibleSet=new Set(visible);
  for(const entry of index){
    const mesh=entry.mesh;if(!visibleSet.has(mesh))continue;
    mesh.geometry.boundingBox||mesh.geometry.computeBoundingBox();
    worldBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);worldBox.getCenter(center);
    const projected=center.clone().project(camera);
    const worldRadius=new Vector3(projected.x+radius*2/width,projected.y,projected.z).unproject(camera).distanceTo(center);
    if(!Number.isFinite(worldRadius)||!raycaster.ray.intersectsBox(worldBox.expandByScalar(worldRadius*2)))continue;
    if(settings.centers||settings.holes){
      entry.targets??=panelTargets(mesh);
      for(const target of entry.targets){
        if(!(target.kind==='center'?settings.centers:settings.holes))continue;
        const point=rulerPointWorld(target),normal=target.normal.clone().transformDirection(target.object.matrixWorld);
        add(target.object,point,target.kind,target.label,normal);
      }
    }
    if(settings.vertices||settings.edges||settings.midpoints){
      entry.outlines??=mesh.children.filter(o=>o.userData.category==='outline'&&o.isLineSegments).map(object=>({object,segments:outlineSegments(object)}));
      for(const {object,segments} of entry.outlines){
        object.updateWorldMatrix(true,false);
        for(const segment of segments){
          const a=segment.a.clone().applyMatrix4(object.matrixWorld),b=segment.b.clone().applyMatrix4(object.matrixWorld);
          if(settings.midpoints)add(mesh,nearest.addVectors(a,b).multiplyScalar(.5),'midpoint');
          if(settings.vertices){add(mesh,a,'vertex');add(mesh,b,'vertex');}
          if(settings.edges){raycaster.ray.distanceSqToSegment(a,b,undefined,nearest);add(mesh,nearest,'edge',undefined,undefined,{a,b});}
        }
      }
    }
  }
  candidates.sort((a,b)=>priority[a.kind]-priority[b.kind]||a.distance-b.distance||a.point.distanceToSquared(raycaster.ray.origin)-b.point.distanceToSquared(raycaster.ray.origin));
  const probe=new Raycaster(),seen=new Set(),occluders=[],occluderKeys=new Set(),intersection=new Vector3();
  // A dense fitting may contribute hundreds of hidden vertices near one visible
  // panel corner. Do not stop after an arbitrary number of rejected targets.
  // Reuse the triangles already hit in this pick to reject covered candidates
  // cheaply instead of raycasting the whole scene once per hidden vertex.
  const rememberOccluder=hit=>{
    if(!hit.face||occluders.length>=64)return;
    const key=hit.object.id+':'+hit.faceIndex;if(occluderKeys.has(key))return;
    const p=hit.object.geometry.attributes.position,matrix=hit.object.matrixWorld;
    occluders.push([hit.face.a,hit.face.b,hit.face.c].map(i=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(matrix)));occluderKeys.add(key);
  };
  const belongsTo=(mesh,part)=>{
    for(let node=mesh;node;node=node.parent)if(node===part)return true;
    return false;
  };
  const anchor=({object,point,kind,label,edge})=>({object,local:object.worldToLocal(point.clone()),kind,...(label?{label}:{}),...(edge?{edge:{a:object.worldToLocal(edge.a.clone()),b:object.worldToLocal(edge.b.clone())}}:{})});
  for(const candidate of candidates){
    if(xray&&candidate.kind!=='center')return anchor(candidate);
    const key=candidate.point.toArray().map(v=>v.toFixed(5)).join(',');if(seen.has(key))continue;seen.add(key);
    probe.setFromCamera(new Vector2(candidate.projected.x/width*2-1,1-candidate.projected.y/height*2),camera);
    const target=candidate.point.distanceTo(probe.ray.origin),tolerance=Math.max(.025,target*1e-7);
    if(!xray&&occluders.some(([a,b,c])=>probe.ray.intersectTriangle(a,b,c,false,intersection)&&intersection.distanceTo(probe.ray.origin)<target-tolerance))continue;
    // In X-ray, other parts do not block a snap. A panel centre still has
    // to land on its own geometry, since the nominal centre may be a cutout.
    const obstruction=probe.intersectObjects(xray?visible.filter(mesh=>belongsTo(mesh,candidate.object)):visible,false)[0];
    if(!xray&&obstruction&&obstruction.distance<target-tolerance){rememberOccluder(obstruction);continue;}
    // Bounding-box centres may lie in a notch or outside a shaped panel.
    if(candidate.kind==='center'){
      if(!obstruction||Math.abs(obstruction.distance-target)>tolerance)continue;
      if(!belongsTo(obstruction.object,candidate.object))continue;
    }
    return anchor(candidate);
  }
  return settings.surface?surface():null;
}
