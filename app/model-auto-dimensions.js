import * as THREE from '/vendor/three.module.js';
import {createOverallModel} from './overall-data.js';
import {originalWorldMatrix} from './explosion.js';
import {documentInventoryPart} from './document-inventory-part.js';
import {isPurchasedDocumentPart} from './document-module-filter.js';

const axes=['x','y','z'];
const minSpan=4;
const precision=.01;
const nonCabinet=/(?:^|[^\p{L}])(?:ящик[а-яё]*|выдвиж[а-яё]*|drawer|pull[ -]?out|фасад[а-яё]*|двер[а-яё]*|facade|door|цокол[а-яёь]*|plinth)(?=$|[^\p{L}])/iu;
const horizontalTrim=/(?:^|[^\p{L}])(?:царг[а-яё]*|планк[а-яё]*|рейк[а-яё]*|rib|rail|strut|стяжк[а-яё]*|столешниц[а-яё]*|worktop)(?=$|[^\p{L}])/iu;

function panelFrame(node,module,inverse){
  if(node.userData.type!==4002||isPurchasedDocumentPart(documentInventoryPart(node)))return null;
  const bounds=new THREE.Box3(),point=new THREE.Vector3();
  const visit=child=>{
    if(child!==node&&child.isGroup&&['part','hardware','object'].includes(child.userData.category))return;
    if(child.isMesh&&['panel','edge'].includes(child.userData.category)){
      const position=child.geometry.getAttribute('position');
      if(position?.count){
        const local=originalWorldMatrix(child).premultiply(inverse);
        for(let i=0;i<position.count;i++){
          point.fromBufferAttribute(position,i).applyMatrix4(local);
          if(Number.isFinite(point.x+point.y+point.z))bounds.expandByPoint(point);
        }
      }
    }
    child.children.forEach(visit);
  };
  visit(node);
  if(bounds.isEmpty())return null;
  let interior=true;
  for(let owner=node;owner&&owner!==module;owner=owner.parent){
    if(owner.userData.animation||nonCabinet.test(owner.name)){interior=false;break;}
  }
  return {node,bounds,size:bounds.getSize(new THREE.Vector3()),interior};
}

const overlap=(a,b,axis)=>Math.min(a.max[axis],b.max[axis])-Math.max(a.min[axis],b.min[axis]);
const midpoint=(a,b)=>(a+b)/2;

function shelfZones(frames,moduleBounds){
  const size=moduleBounds.getSize(new THREE.Vector3());
  const walls=frames.filter(({interior,size:s})=>interior&&s.x<=Math.min(s.y,s.z)*.25&&s.y>=size.y*.45&&s.z>=size.z*.25)
    .sort((a,b)=>a.bounds.min.x-b.bounds.min.x);
  const zones=[];
  for(let i=1;i<walls.length;i++){
    const left=walls[i-1],right=walls[i],a=left.bounds,b=right.bounds;
    if(b.min.x-a.max.x<=minSpan||overlap(a,b,'y')<=minSpan||overlap(a,b,'z')<=minSpan)continue;
    zones.push({left,right,bounds:new THREE.Box3(
      new THREE.Vector3(a.max.x,Math.max(a.min.y,b.min.y),Math.max(a.min.z,b.min.z)),
      new THREE.Vector3(b.min.x,Math.min(a.max.y,b.max.y),Math.min(a.max.z,b.max.z))
    )});
  }
  return zones;
}

const frontPanelName=/(?:^|[^\p{L}])(?:фасад[а-яё]*|двер[а-яё]*|facade|door|front)(?=$|[^\p{L}])/iu;
const rearPanelName=/(?:^|[^\p{L}])(?:задн[а-яё]*(?:[\s_-]+стен[а-яё]*)?|задник[а-яё]*|з[\s/.]*с|backboard|back(?:[\s_-]+panel)?|rear(?:[\s_-]+panel)?)(?=$|[^\p{L}])/iu;
const depthPanel=({size})=>size.z<=Math.min(size.x,size.y)*.25;

function addSectionDepth(node,world,frames,{left,right,bounds:zone},offset,add){
  const center=zone.getCenter(new THREE.Vector3());
  // A back must span the clear bay, reach into its vertical opening, and have
  // its thickness along the depth axis. This excludes trim and adjacent bays.
  const depthPanels=frames.filter(frame=>depthPanel(frame)&&
    frame.bounds.min.x<=zone.min.x+minSpan&&frame.bounds.max.x>=zone.max.x-minSpan&&
    overlap(frame.bounds,zone,'y')>=Math.min(100,(zone.max.y-zone.min.y)*.5));
  const fronts=depthPanels.filter(frame=>frontPanelName.test(frame.node.name));
  const namedBacks=depthPanels.filter(frame=>frame.interior&&rearPanelName.test(frame.node.name));
  const side=(frame)=>midpoint(frame.bounds.min.z,frame.bounds.max.z)-center.z;
  const farthest=frames=>frames.reduce((best,frame)=>!best||Math.abs(side(frame))>Math.abs(side(best))?frame:best,null);
  const facade=farthest(fronts),namedBack=farthest(namedBacks);
  const frontDirection=Math.sign(facade&&Math.abs(side(facade))>minSpan?side(facade):namedBack&&Math.abs(side(namedBack))>minSpan?-side(namedBack):1);
  const front=frontDirection>0?zone.max.z:zone.min.z,rear=frontDirection>0?zone.min.z:zone.max.z;
  const innerFace=frame=>frontDirection>0?frame.bounds.max.z:frame.bounds.min.z;
  const back=depthPanels.filter(frame=>{
    if(!frame.interior||frontPanelName.test(frame.node.name)||horizontalTrim.test(frame.node.name))return false;
    const fromRear=(innerFace(frame)-rear)*frontDirection;
    const depth=(front-innerFace(frame))*frontDirection;
    const verified=rearPanelName.test(frame.node.name)||Math.abs((frontDirection>0?frame.bounds.min.z:frame.bounds.max.z)-rear)<=minSpan;
    return verified&&fromRear>=-minSpan&&depth>minSpan;
  }).sort((a,b)=>(innerFace(b)-innerFace(a))*frontDirection)[0];
  const y=back?midpoint(Math.max(zone.min.y,back.bounds.min.y),Math.min(zone.max.y,back.bounds.max.y)):center.y;
  const parts=back?[left.node,right.node,back.node]:[left.node,right.node];
  add('section-depth',node,world,new THREE.Vector3(center.x,y,back?innerFace(back):rear),
    new THREE.Vector3(center.x,y,front),'x',-offset*.65,parts);
}

function addShelfDimensions(node,world,frames,bounds,add){
  const size=bounds.getSize(new THREE.Vector3());
  const offset=Math.max(8,Math.min(30,size.y*.035));
  const zones=shelfZones(frames,bounds);
  const decks=frames.filter(({interior,node:panel,size:s})=>interior&&!horizontalTrim.test(panel.name)&&s.y<=Math.min(s.x,s.z)*.25)
    .sort((a,b)=>a.bounds.min.y-b.bounds.min.y);
  for(const bay of zones){
    const {left,right,bounds:zone}=bay;
    const y=zone.max.y;
    add('section',node,world,new THREE.Vector3(zone.min.x,y,zone.max.z),new THREE.Vector3(zone.max.x,y,zone.max.z),'y',offset,[left.node,right.node]);
    addSectionDepth(node,world,frames,bay,offset,add);
  }

  for(const deck of decks){
    const b=deck.bounds;
    // Base/top participate in measuring clear openings but only an interior
    // horizontal board gets a shelf-width callout.
    const internal=b.min.y>bounds.min.y+precision&&b.max.y<bounds.max.y-precision;
    if(internal)add('shelf',node,world,new THREE.Vector3(b.min.x,b.max.y,b.max.z),new THREE.Vector3(b.max.x,b.max.y,b.max.z),'y',offset*.55,[deck.node]);
  }

  // Work within each bay. A short shelf on the right must not become a witness
  // for the left bay, nor mask the next real shelf above it.
  for(const zone of zones.length?zones.map(z=>z.bounds):[bounds]){
    const inZone=decks.filter(({bounds:b})=>overlap(b,zone,'x')>minSpan&&overlap(b,zone,'z')>minSpan);
    for(let i=0;i<inZone.length;i++){
      const lower=inZone[i],a=lower.bounds;
      const active=inZone.slice(i+1).filter(({bounds:b})=>b.min.y-a.max.y>precision&&overlap(a,b,'x')>minSpan&&overlap(a,b,'z')>minSpan);
      for(const upper of active){
        const b=upper.bounds;
        const x0=Math.max(a.min.x,b.min.x,zone.min.x),x1=Math.min(a.max.x,b.max.x,zone.max.x);
        const z0=Math.max(a.min.z,b.min.z,zone.min.z),z1=Math.min(a.max.z,b.max.z,zone.max.z);
        if(x1-x0<=minSpan||z1-z0<=minSpan)continue;
        const x=midpoint(x0,x1),z=midpoint(z0,z1);
        const blocked=inZone.some(({bounds:c},index)=>index!==i&&c!==b&&c.min.y<b.min.y-precision&&c.max.y>a.max.y+precision&&
          c.min.x<=x&&c.max.x>=x&&c.min.z<=z&&c.max.z>=z);
        if(blocked)continue;
        const face=Math.min(a.max.z,b.max.z,zone.max.z);
        add('gap',node,world,new THREE.Vector3(x,a.max.y,face),new THREE.Vector3(x,b.min.y,face),'x',offset*.45,[lower.node,upper.node]);
      }
    }
  }
}

function addEnvelope(kind,node,world,box,add,coordinateMap=null){
  const size=box.getSize(new THREE.Vector3());
  const offset=Math.max(18,Math.min(115,Math.max(...size.toArray())*(kind==='overall'?.045:.035)));
  for(const [axis,away,sign] of [['x','y',-1],['y','x',1],['z','y',-1]]){
    const a=box.min.clone(),b=box.min.clone();
    if(axis==='x'||axis==='y')a.z=b.z=box.max.z;
    if(axis==='y')a.x=b.x=box.max.x;
    if(axis==='z')a.x=b.x=box.max.x;
    const above=kind==='overall'&&axis!=='y';
    if(above)a.y=b.y=box.max.y;
    b[axis]=box.max[axis];
    add(kind,node,world,a,b,away,(above?1:sign)*offset,undefined,coordinateMap);
  }
}

// A printed module can face a different direction from its source block.
// Measure the same panel solids and bays as the viewer, in the drawing frame.
export function moduleInteriorMeasurements(module,worldToDrawing=new THREE.Matrix4()){
  const frames=(module.parts??[]).filter(part=>part.node).map(part=>panelFrame(part.node,module.node,worldToDrawing)).filter(Boolean);
  const bounds=new THREE.Box3();
  for(const frame of frames)bounds.union(frame.bounds);
  const entries=[];
  if(!bounds.isEmpty())addShelfDimensions(module.node,null,frames,bounds,(kind,node,world,a,b,away,offset,parts)=>{
    entries.push({kind,a,b,away,offset,value:a.distanceTo(b),parts});
  });
  return entries;
}

export function buildModelAutoDimensions(root,{rooms=new Set()}={}){
  const entries=[],signatures=new Set();
  const add=(kind,node,world,a,b,away,offset,parts,coordinateMap)=>{
    const c=a.clone(),d=b.clone();c[away]+=offset;d[away]+=offset;
    const points=[a,b,c,d,c.clone().lerp(d,.5)];
    if(coordinateMap)for(const point of points)point.applyMatrix4(coordinateMap);
    const from=points[0].clone().applyMatrix4(world),to=points[1].clone().applyMatrix4(world);
    const value=from.distanceTo(to);
    if(!Number.isFinite(value)||value<=precision)return;
    const endpoints=[from,to].map(point=>point.toArray().map(coord=>Math.round(coord/precision)).join(',')).sort();
    const signature=endpoints.join('|');
    if(signatures.has(signature))return;
    signatures.add(signature);
    entries.push({node,points,value,kind,...(parts?{parts}: {})});
  };
  const overall=createOverallModel(root,{rooms});
  try{
    if(overall.bounds.isEmpty())return entries;
    const rootWorld=originalWorldMatrix(root);
    addEnvelope('overall',root,rootWorld,overall.bounds,add,rootWorld.clone().invert());
    const modules=overall.modules.map(({node,parts})=>({node,panels:parts.map(part=>part.node)}));
    const covered=new Set(modules.flatMap(module=>module.panels));
    const loose=[];
    root.traverse(node=>{
      if(node.userData.type!==4002||covered.has(node))return;
      for(let p=node;p&&p!==root;p=p.parent)if(overall.roomObjects.has(p)||rooms.has(p)||['hardware','object','helper'].includes(p.userData.category))return;
      loose.push(node);
    });
    if(loose.length)modules.push({node:root,panels:loose});

    const measured=modules.map(({node,panels})=>{
      const world=originalWorldMatrix(node),inverse=world.clone().invert(),bounds=new THREE.Box3();
      const frames=panels.map(panel=>panelFrame(panel,node,inverse)).filter(Boolean);
      for(const frame of frames)bounds.union(frame.bounds);
      return {node,world,bounds,frames};
    });
    for(const {node,world,bounds} of measured)if(node!==root&&!bounds.isEmpty())addEnvelope('module',node,world,bounds,add);
    for(const {node,world,bounds,frames} of measured)if(!bounds.isEmpty())addShelfDimensions(node,world,frames,bounds,add);
    // Envelope measurements outrank interior markings when labels overlap.
    const order={overall:0,module:1,'section-depth':2,section:3,gap:4,shelf:5};
    return entries.sort((a,b)=>order[a.kind]-order[b.kind]);
  }finally{
    overall.dispose();
  }
}
