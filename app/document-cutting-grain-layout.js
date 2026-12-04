import {Vector3} from '/vendor/three.module.js';
import {cuttingGrain,cuttingPartKey} from './document-cutting-data.js';
import {crossGrainAxis,rotateCuttingPoint} from './document-cutting-orientation.js';
import {originalWorldMatrix} from './explosion.js';

const axisTolerance=1e-5;
const faceTolerance=.025;
const overlapTolerance=1e-7;
const sameDirection=(a,b)=>a.distanceToSquared(b)<=axisTolerance**2;
const roundMillimetres=value=>Math.round(value*1e7)/1e7;
const layoutError=(code,message)=>Object.assign(new Error(message),{code:'grain-layout-'+code});

function panelFace(part){
  const node=part?.node,drawing=part?.drawing??node?.userData?.drawing;
  const {origin,dimensions,zOffset=0}=drawing||{};
  if(!node?.isObject3D||drawing?.error||drawing?.bent||node.userData.bentPanel
      ||!Array.isArray(origin)||origin.length<2||!origin.slice(0,2).every(Number.isFinite)
      ||!Array.isArray(dimensions)||dimensions.length!==3||!dimensions.every(size=>Number.isFinite(size)&&size>0)
      ||!Number.isFinite(zOffset)){
    throw layoutError('part','Для непрерывного рисунка нужны плоские детали с исходными размерами и координатами.');
  }

  const world=originalWorldMatrix(node),[width,height,thickness]=dimensions;
  const x=new Vector3().setFromMatrixColumn(world,0),y=new Vector3().setFromMatrixColumn(world,1);
  const normal=new Vector3().setFromMatrixColumn(world,2);
  const corner=new Vector3(origin[0],origin[1],zOffset+thickness).applyMatrix4(world);
  if(![x,y,normal,corner].every(vector=>[...vector].every(Number.isFinite))
      ||[x,y,normal].some(axis=>Math.abs(axis.length()-1)>axisTolerance)){
    throw layoutError('transform','Для этой группы не поддерживаются детали с изменённым масштабом в модели.');
  }
  x.normalize();y.normalize();normal.normalize();
  if(!sameDirection(x.clone().cross(y),normal)){
    throw layoutError('transform','Для этой группы не поддерживаются зеркальные или перекошенные детали.');
  }
  return {partKey:cuttingPartKey(part),x,y,normal,corner,width,height,grain:cuttingGrain(part)};
}

function layoutBasis(reference,frontDirection){
  const {normal}=reference;
  if(frontDirection!==undefined&&frontDirection!==null){
    const fromFront=frontDirection.isVector3?frontDirection.clone():
      Array.isArray(frontDirection)&&frontDirection.length===3?new Vector3(...frontDirection):null;
    if(!fromFront||![...fromFront].every(Number.isFinite)||fromFront.lengthSq()<axisTolerance**2
        ||Math.abs(fromFront.normalize().dot(normal))<.1){
      throw layoutError('view','Поверните модель так, чтобы видеть пласти выбранных деталей.');
    }
    if(fromFront.dot(normal)<0){
      throw layoutError('back','Этот вид показывает пласть B. Для раскроя с сохранением рисунка выберите детали со стороны пласти A.');
    }
  }

  // Use the panel axes closest to the viewer's upright model axis, without
  // skewing dimensions when a complete cabinet turns away from world X/Z.
  const modelUp=Math.abs(normal.y)<1-axisTolerance?new Vector3(0,1,0):new Vector3(0,0,-Math.sign(normal.y));
  const horizontalAlignment=modelUp.dot(reference.x),verticalAlignment=modelUp.dot(reference.y);
  const useX=Math.abs(horizontalAlignment)>Math.abs(verticalAlignment)+axisTolerance;
  const up=(useX?reference.x:reference.y).clone();
  if((useX?horizontalAlignment:verticalAlignment)<0)up.negate();
  const right=up.clone().cross(normal).normalize();
  const left=right.clone().negate(),down=up.clone().negate();
  const rotations=[[0,right,up],[90,up,left],[180,left,down],[270,down,right]];
  return {right,up,normal,rotations};
}

function projectPanel(panel,reference,{right,up,normal,rotations}){
  const delta=panel.corner.clone().sub(reference.corner);
  if(!sameDirection(panel.normal,normal)||Math.abs(delta.dot(normal))>faceTolerance){
    throw layoutError('plane','Пласти выбранных деталей должны лежать в одной плоскости и смотреть в одну сторону.');
  }
  const orientation=rotations.find(([,x,y])=>sameDirection(panel.x,x)&&sameDirection(panel.y,y));
  if(!orientation){
    throw layoutError('rotation','Выровняйте выбранные детали по общим осям. Поддерживаются прямые углы без зеркального отражения.');
  }
  if(panel.grain.known&&!panel.grain.axis){
    throw layoutError('grain','Непрерывный рисунок нельзя сохранить при наклонном направлении текстуры детали.');
  }
  const [rotation]=orientation,quarterTurn=rotation===90||rotation===270;
  const width=quarterTurn?panel.height:panel.width,height=quarterTurn?panel.width:panel.height;
  const [nativeCornerX,nativeCornerY]=rotateCuttingPoint([0,0],panel.width,panel.height,rotation);
  const x=delta.dot(right)-nativeCornerX,y=-delta.dot(up)+nativeCornerY-height;
  return {partKey:panel.partKey,x,y,rotation,width,height,
    grainAxis:quarterTurn?crossGrainAxis(panel.grain.axis):panel.grain.axis};
}

function checkOverlap(cells){
  const leftToRight=[...cells].sort((a,b)=>a.x-b.x);
  leftToRight.forEach((a,index)=>{
    for(let bIndex=index+1;bIndex<leftToRight.length;bIndex++){
      const b=leftToRight[bIndex];
      if(a.x+a.width-b.x<=overlapTolerance)break;
      const overlapX=Math.min(a.x+a.width,b.x+b.width)-b.x;
      const overlapY=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);
      if(overlapX>overlapTolerance&&overlapY>overlapTolerance){
        throw layoutError('overlap','Габариты выбранных фасадов перекрываются. Укажите детали, которые на виде спереди не перекрывают друг друга.');
      }
    }
  });
}

/**
 * The cutting map uses Side A in native drawing coordinates and a top-left
 * stock datum. Preserve the visible model offsets here. The cutter computes
 * blank sizes and saw clearance separately.
 */
export function deriveCuttingGrainLayout(parts,{frontDirection}={}){
  if(!Array.isArray(parts)||parts.length<2){
    throw layoutError('count','Для непрерывного рисунка выберите не менее двух деталей.');
  }
  const panels=parts.map(panelFace).sort((a,b)=>a.partKey.localeCompare(b.partKey));
  if(new Set(panels.map(panel=>panel.partKey)).size!==panels.length){
    throw layoutError('duplicate','В одной группе каждая деталь должна быть выбрана один раз.');
  }

  const reference=panels[0],basis=layoutBasis(reference,frontDirection);
  const placements=panels.map(panel=>projectPanel(panel,reference,basis));
  checkOverlap(placements);
  const axes=new Set(placements.map(cell=>cell.grainAxis).filter(Boolean));
  if(axes.size>1){
    throw layoutError('grain','Направления текстуры выбранных деталей в модели различаются. Выберите детали с общим направлением рисунка.');
  }
  const minX=Math.min(...placements.map(cell=>cell.x)),minY=Math.min(...placements.map(cell=>cell.y));
  const cells=placements.map(({partKey,x,y,rotation})=>({
    partKey,x:roundMillimetres(x-minX),y:roundMillimetres(y-minY),rotation,
  })).sort((a,b)=>a.y-b.y||a.x-b.x||a.partKey.localeCompare(b.partKey));
  return {layout:'grid',axis:axes.values().next().value??'x',cells};
}
