import * as THREE from '/vendor/three.module.js';
import {PanelVisibility} from './panel-visibility.js';
import {originalWorldMatrix} from './assembly-data.js';
import {GROOVE_DEPTH_WARNING} from './drawing-data.js';
import {escapeText,mm} from './drawing-svg.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const finite=values=>Array.isArray(values)&&values.every(Number.isFinite);
const inside=(node,parent)=>{for(let n=node;n;n=n.parent)if(n===parent)return true;return false;};
const hingeName=/(?:петл|hinge)/i;
const vector=a=>new THREE.Vector3(...a);
const round=n=>Math.abs(n)<.00001?0:Math.round(n*1000)/1000;
const facadePositionName=/(?:^|[^\p{L}])(?:фасад(?:а|ы|ов)?|дверь|двери|дверца|дверцы|дверка|дверки|facades?|doors?)(?=$|[^\p{L}])/iu;
const cabinetPositionName=/(?:шкаф|пенал|тумб|корпус|кухн|модул|cabinet|wardrobe|kitchen|module)/iu;
function framePosition(frame,owner,frames){
  const position=node=>typeof node.userData?.bazisPosition==='string'?node.userData.bazisPosition.trim():'';
  if(position(frame))return {node:frame,number:position(frame)};
  // The collector may select the inner profile assembly. A facade wrapper
  // can carry its production position; the cabinet or a wrapper shared by
  // several doors cannot identify this particular facade.
  for(let node=frame.parent;node&&node!==owner?.node;node=node.parent){
    const number=position(node),name=clean(node.name);
    if(number&&facadePositionName.test(name)&&!cabinetPositionName.test(name)&&frames.filter(other=>inside(other,node)).length===1)return {node,number};
  }
  return null;
}

// A drilling datum belongs to one actual hinge instance. Identical names and
// nearby small holes are not evidence that two operations form a hinge pair.
function hingeDatums(holes,width,height,warnings){
  const groups=new Map(),centers=[];
  for(const hole of holes){
    if(!hole.fastenerKey||!hingeName.test(hole.fastenerName||''))continue;
    if(!groups.has(hole.fastenerKey))groups.set(hole.fastenerKey,[]);
    groups.get(hole.fastenerKey).push(hole);
  }
  for(const [key,group] of groups){
    // A groove affects drilling depth and operation order. The source XY
    // and hinge ownership still determine the mounting centre on this face.
    const valid=group.filter(h=>h.face!=='Торец / наклонное'&&h.uncertain.every(warning=>warning===GROOVE_DEPTH_WARNING));
    const cups=valid.filter(h=>h.diameter>=25&&h.diameter<=40.5).sort((a,b)=>b.diameter-a.diameter);
    let source,used,x,y,spacing,diameter;
    if(cups.length===1){source='cup';used=[cups[0]];x=used[0].x;y=used[0].y;diameter=used[0].diameter;}
    else if(!cups.length&&group.length===2&&valid.length===2&&valid.every(h=>h.diameter<25)&&Math.abs(valid[0].diameter-valid[1].diameter)<.05&&valid[0].face===valid[1].face&&valid[0].partSourceId===valid[1].partSourceId&&Math.abs(valid[0].plane-valid[1].plane)<.1&&vector(valid[0].worldDirection).dot(vector(valid[1].worldDirection))>.999){
      source='mounting-pair';used=valid;x=(used[0].x+used[1].x)/2;y=(used[0].y+used[1].y)/2;spacing=Math.hypot(used[0].x-used[1].x,used[0].y-used[1].y);
      if(spacing<.1)continue;
    }
    else {warnings.push('У части петель центр нельзя однозначно определить по сверлениям. Он не подставлен по габаритам фурнитуры.');continue;}
    centers.push({x:round(x),y:round(y),left:round(x),right:round(width-x),bottom:round(y),top:round(height-y),face:used[0].face,side:used[0].side,source,name:used[0].fastenerName,fastenerKey:key,fastenerSourceId:used[0].fastenerSourceId,partNumber:[...new Set(used.map(h=>h.partNumber))].join(', '),holeNumbers:used.map(h=>h.number),...(spacing?{spacing:round(spacing)}:{}),...(diameter?{diameter}:{}),uncertain:[]});
  }
  centers.sort((a,b)=>a.y-b.y||a.x-b.x);centers.forEach((center,i)=>{center.number=`П${i+1}`;});
  return centers;
}

// The same source assembly boundary as the facade visibility command. Do not
// promote a cabinet to a facade, or use a hinge body's centre as a drill centre.
export function collectFrameFacadeDrawings(report,{module='all'}={}){
  const meshes=[];report.root.traverse(n=>{if(n.isMesh)meshes.push(n);});
  const visibility=new PanelVisibility(report.root,meshes,{includeProfiles:true});
  let frames;
  try{frames=visibility.namedPanels('facades',{excluded:report.rooms||new Set()}).filter(n=>visibility.frameFacades.has(n)||visibility.frameParts.has(n));}
  finally{visibility.dispose();}
  const drawings=[];
  for(const frame of frames){
    const parts=report.parts.filter(p=>inside(p.node,frame));
    if(!parts.length)continue;
    const owner=parts[0].module;
    if(module!=='all'&&owner?.number!==module)continue;
    const reference=parts.filter(p=>p.drawing&&!p.drawing.error&&finite(p.drawing.dimensions)).sort((a,b)=>b.drawing.dimensions[0]*b.drawing.dimensions[1]-a.drawing.dimensions[0]*a.drawing.dimensions[1])[0];
    const warnings=[],referenceMatrix=originalWorldMatrix(reference?.node||frame);
    let localX=[1,0,0],localY=[0,1,0];
    if(!reference){
      // Extruded profiles have no panel drawing metadata. Recover the two
      // broad axes in the frame's own coordinates, not its world AABB.
      const inverse=referenceMatrix.clone().invert(),localBounds=new THREE.Box3();
      for(const mesh of meshes){
        if(!inside(mesh,frame)||mesh.userData.category!=='panel'||!parts.some(p=>inside(mesh,p.node)))continue;
        mesh.geometry.computeBoundingBox();localBounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(originalWorldMatrix(mesh))));
      }
      const sizes=localBounds.getSize(new THREE.Vector3()).toArray(),normalAxis=sizes.indexOf(Math.min(...sizes)),axes=[0,1,2].filter(axis=>axis!==normalAxis);
      localX=[0,0,0];localY=[0,0,0];localX[axes[0]]=1;localY[axes[1]]=1;
    }
    let x=vector(localX).transformDirection(referenceMatrix),y=vector(localY).transformDirection(referenceMatrix);
    const normal=new THREE.Vector3().crossVectors(x,y).normalize();
    const sourceHoles=parts.flatMap(part=>(part.drawing?.holes||[]).map(hole=>({part,hole})));
    // Look from outside the assembled cabinet. The drilling side must not
    // silently mirror the door; its hinges usually attach on the reverse.
    const frameBounds=new THREE.Box3();parts.forEach(p=>frameBounds.union(p.bounds));
    const viewNormal=normal.clone(),frameCenter=frameBounds.getCenter(new THREE.Vector3());
    const hasCabinet=owner?.node!==report.root&&owner?.parts?.some(p=>!inside(p.node,frame));
    const offset=hasCabinet?frameCenter.clone().sub(owner.bounds.getCenter(new THREE.Vector3())).dot(normal):0;
    const assembledView=hasCabinet&&Math.abs(offset)>1;
    if(assembledView&&offset<0)viewNormal.negate();
    const worldUp=new THREE.Vector3(0,1,0).addScaledVector(viewNormal,-viewNormal.y);
    if(worldUp.length()>.5){y=worldUp.normalize();x=new THREE.Vector3().crossVectors(y,viewNormal).normalize();}
    else {if(Math.abs(x.y)>Math.abs(y.y)+.001){const old=x;x=y.clone().negate();y=old;}if(y.y<-.001){x.negate();y.negate();}if(new THREE.Vector3().crossVectors(x,y).dot(viewNormal)<0)x.negate();}
    const side=viewNormal.dot(normal)<0?'B':'A',project=p=>[p.dot(x),p.dot(y)];
    const points=[],visuals=[];
    for(const mesh of meshes){
      if(!inside(mesh,frame)||mesh.userData.category!=='panel')continue;
      // Only parts present in the document inventory; helper/fitting geometry
      // must not enlarge the width to include a handle, hinge or corner joint.
      if(!parts.some(p=>inside(mesh,p.node)))continue;
      const position=mesh.geometry.getAttribute('position'),world=originalWorldMatrix(mesh);
      if(!position)continue;
      for(let i=0;i<position.count;i++){
        const p=project(new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(world));
        if(finite(p))points.push(p);
      }
    }
    if(!points.length)continue;
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(const p of points){minX=Math.min(minX,p[0]);minY=Math.min(minY,p[1]);maxX=Math.max(maxX,p[0]);maxY=Math.max(maxY,p[1]);}
    const width=maxX-minX,height=maxY-minY;
    if(!(width>.01&&height>.01&&Number.isFinite(width+height)))continue;
    const relative=p=>[round(p[0]-minX),round(p[1]-minY)];
    for(const part of parts){
      const d=part.drawing,world=originalWorldMatrix(part.node);
      if(!d||d.error)continue;
      const localNormal=new THREE.Vector3(0,0,1).transformDirection(world);
      const origin=d.origin||[0,0],z=d.zOffset||0;
      if(Math.abs(localNormal.dot(normal))<.99){
        // Profile panels are extruded across the facade plane. Their local
        // 2D loop is only a cross-section; project their real 3D edges instead.
        const segments=d.sideOutline||[];
        for(let i=0;i+1<segments.length;i+=2){
          const pts=[segments[i],segments[i+1]].filter(p=>finite(p)&&p.length>=3).map(p=>relative(project(vector([p[0]+origin[0],p[1]+origin[1],p[2]+z]).applyMatrix4(world))));
          if(pts.length===2&&Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1])>.02)visuals.push({points:pts,closed:false,partNumber:part.displayNumber||part.number});
        }
        continue;
      }
      for(const loop of d.loops||[]){
        const pts=loop.filter(p=>finite(p.slice(0,2))).map(p=>relative(project(vector([p[0]+origin[0],p[1]+origin[1],z]).applyMatrix4(world))));
        if(pts.length>1)visuals.push({points:pts,closed:true,partNumber:part.displayNumber||part.number});
      }
    }
    if(!visuals.length)warnings.push('Контуры элементов рамки недоступны: показан её общий габарит.');
    const holes=[],seen=new Set();
    for(const {part,hole} of sourceHoles){
      const d=part.drawing;
      if(!finite(hole.entry)||hole.entry.length<3||!finite(hole.direction)||!(hole.diameter>0)||!(hole.depth>0)){warnings.push('Отверстие без полных координат не показано.');continue;}
      const world=originalWorldMatrix(part.node),origin=d.origin||[0,0],position=vector([hole.entry[0]+origin[0],hole.entry[1]+origin[1],hole.entry[2]+(d.zOffset||0)]).applyMatrix4(world);
      const [hx,hy]=relative(project(position)),dir=vector(hole.direction).transformDirection(world),dot=dir.dot(viewNormal);
      const face=Math.abs(dot)<.99?'Торец / наклонное':hole.through||dot<0?'Видимая':'Обратная';
      if(hx<-.1||hy<-.1||hx>width+.1||hy>height+.1){warnings.push('Отверстие за пределами рамки не показано.');continue;}
      const key=[hx,hy,hole.diameter,hole.depth,face,hole.fastenerKey||''].map(v=>typeof v==='number'?Math.round(v*100):v).join(':');
      if(seen.has(key))continue;seen.add(key);
      holes.push({x:hx,y:hy,left:hx,right:round(width-hx),bottom:hy,top:round(height-hy),diameter:hole.diameter,depth:hole.depth,through:!!hole.through,face,side:hole.side,sourceName:clean(hole.name),partNumber:part.displayNumber||part.number,partSourceId:part.sourceId,sourceHoleId:hole.id,hinge:!!hole.fastenerKey&&hingeName.test(hole.fastenerName||''),fastenerKey:hole.fastenerKey,fastenerName:clean(hole.fastenerName),fastenerSourceId:hole.fastenerSourceId,worldEntry:position.toArray(),worldDirection:dir.toArray(),plane:position.dot(viewNormal),uncertain:hole.uncertain||[]});
    }
    holes.sort((a,b)=>a.y-b.y||a.x-b.x||a.diameter-b.diameter);
    holes.forEach((hole,i)=>{hole.number=`О${i+1}`;});
    const hingeCenters=hingeDatums(holes,width,height,warnings);
    if(holes.some(hole=>hole.uncertain.includes(GROOVE_DEPTH_WARNING)))warnings.push(GROOVE_DEPTH_WARNING);
    if(!hingeCenters.length)warnings.push('Точные центры петель отсутствуют: нужна связь сверлений с экземпляром петли. Положение по габаритам фурнитуры не подставляется.');
    else if(holes.some(h=>!h.hinge))warnings.push('Прочие отверстия не обозначены как центры петель. Их размеры доступны в чертежах деталей.');
    if(!assembledView)warnings.push('Наружная сторона по корпусу не определена: сохранена исходная сторона рамки.');
    if(hingeCenters.some(h=>h.face==='Обратная'))warnings.push('Центры петель обозначены в проекции; крепление находится на обратной стороне фасада.');
    const viewLabel=`${assembledView?'Наружный вид, как в собранной модели.':'Исходный вид рамки.'} Верх соответствует модели. Ноль — слева снизу.`;
    const position=framePosition(frame,owner,frames);
    const displayNumber=parts.find(part=>part.node===(position?.node||frame))?.displayNumber;
    const designation=clean((position?.node||frame).userData.bazisDesignation);
    drawings.push({node:frame,sourceId:frame.userData.objectId,name:clean(position?.node.name||frame.name)||'Рамочный фасад',number:position?.number||designation||`РФ${drawings.length+1}`,...(displayNumber?{displayNumber}:{}),...(designation?{designation}:{}),...(position?{sourcePosition:position.number,positionSourceId:position.node.userData.objectId,positionSourceName:clean(position.node.name)}:{}),moduleNumber:owner?.number||'',moduleName:owner?.name||'',width:round(width),height:round(height),side,referencePart:reference?.displayNumber||reference?.number||'',referenceSourceId:reference?.sourceId,material:[...new Set(parts.map(p=>p.material).filter(Boolean))].join('; '),parts,holes,hingeCenters,hinges:hingeCenters,outlines:visuals,warnings:[...new Set(warnings)],assembledView,viewLabel});
  }
  return drawings;
}

// Shared vector primitives: no canvas/WebGL and no remote resources. The same
// dimensions, datum and hole labels are used by the preview and exported PDF.
export function drawFrameFacade(book,record,{x=30,y=80,w=780,h=340}={}){
  const ink='#303a34',muted='#66736a',scale=Math.min((w-132)/record.width,(h-72)/record.height);
  const left=x+(w-record.width*scale)/2,top=y+34,bottom=top+record.height*scale,right=left+record.width*scale;
  const xy=p=>[left+p[0]*scale,bottom-p[1]*scale],line=(a,b,color=ink,width=.55,dash=false)=>book.line(...a,...b,color,width,dash);
  book.rect(left,top,record.width*scale,record.height*scale,'none',ink);
  for(const outline of record.outlines){for(let i=1;i<outline.points.length;i++)line(xy(outline.points[i-1]),xy(outline.points[i]));if(outline.closed)line(xy(outline.points.at(-1)),xy(outline.points[0]));}
  const dimY=top-15,dimX=left-25;
  line([left,top],[left,dimY-4],muted);line([right,top],[right,dimY-4],muted);line([left,dimY],[right,dimY],muted);
  line([left-3,dimY+3],[left+3,dimY-3],muted);line([right-3,dimY+3],[right+3,dimY-3],muted);
  book.text(mm(record.width),(left+right)/2-12,dimY-4,9,true,ink);
  line([left,top],[dimX-4,top],muted);line([left,bottom],[dimX-4,bottom],muted);line([dimX,top],[dimX,bottom],muted);
  line([dimX-3,top+3],[dimX+3,top-3],muted);line([dimX-3,bottom+3],[dimX+3,bottom-3],muted);
  book.text(mm(record.height),dimX-30,(top+bottom)/2,9,true,ink);book.text('0',left-9,bottom+12,8,false,muted);
  const labels=[];
  for(const hole of record.hingeCenters||[]){
    const p=xy([hole.x,hole.y]),r=3;
    for(let i=0;i<20;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10;line([p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r],[p[0]+Math.cos(b)*r,p[1]+Math.sin(b)*r],ink,.6);}
    line([p[0]-5,p[1]],[p[0]+5,p[1]],ink,.6);line([p[0],p[1]-5],[p[0],p[1]+5],ink,.6);
    labels.push({hole,p,right:hole.x>=record.width/2});
  }
  for(const rightSide of [false,true]){
    const items=labels.filter(l=>l.right===rightSide).sort((a,b)=>a.p[1]-b.p[1]),spacing=Math.min(12,record.height*scale/Math.max(1,items.length));let last=top;
    items.forEach((item,index)=>{const ly=Math.max(last,Math.min(item.p[1],bottom-(items.length-index-1)*spacing));last=ly+spacing;const lx=rightSide?right+11:left-20;line(item.p,[rightSide?lx-3:lx+13,ly-2],muted,.4);book.text(item.hole.number,lx,ly+1,7,true,ink);});
  }
  book.text(record.viewLabel,x+5,y+h-8,7,false,muted);
  return {left,right,top,bottom,scale};
}

export function frameFacadeSVG(record,{width=780,height=360}={}){
  const items=[],e=escapeText,book={
    line(x1,y1,x2,y2,color,width,dash){items.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"${dash?' stroke-dasharray="2 2"':''}/>`);},
    rect(x,y,w,h,fill,stroke){items.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width=".6"/>`);},
    text(text,x,y,size,bold,color){items.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold?700:400}" fill="${color}">${e(text)}</text>`);}
  };
  drawFrameFacade(book,record,{x:0,y:0,w:width,h:height});
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial,sans-serif"><rect width="100%" height="100%" fill="white"/>${items.join('')}</svg>`;
}
