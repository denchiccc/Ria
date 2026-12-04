import {Matrix4,Vector3} from '/vendor/three.module.js';

// Two opposed drillings at the same joint have the same entry point, even
// when the dowel/connector requires different diameters in the two panels.
const jointTolerance=.08; // mm
const aligned=.9999;

function usablePanel(data){
  const drawing=data.drawing;
  return data.type===4002&&!data.bentPanel&&drawing&&!drawing.error&&
    drawing.origin?.length===2&&drawing.origin.every(Number.isFinite)&&Number.isFinite(drawing.zOffset)&&
    drawing.dimensions?.length===3&&drawing.dimensions.every(n=>Number.isFinite(n)&&n>0);
}

function entryPoint(panel,hole){
  const drawing=panel.node.userData.drawing;
  return new Vector3(...hole.entry)
    .add(new Vector3(...drawing.origin,drawing.zOffset)).applyMatrix4(panel.matrix);
}

function drilledFromSurface(hole){
  return hole.depth>0&&!hole.uncertain?.length&&
    hole.entry?.length===3&&hole.entry.every(Number.isFinite)&&
    hole.direction?.length===3&&hole.direction.every(Number.isFinite);
}

function forwardExtent(panel,axis){
  const drawing=panel.node.userData.drawing;
  const origin=new Vector3(...drawing.origin,drawing.zOffset).applyMatrix4(panel.matrix);
  let extent=origin.dot(axis);
  for(let i=0;i<3;i++){
    const direction=new Vector3().setFromMatrixColumn(panel.matrix,i);
    extent+=Math.max(0,direction.dot(axis)*drawing.dimensions[i]);
  }
  return extent;
}

function hasDrawerAndDrillings(root){
  let slide=false,drillings=false;
  function scan(node){
    const data=node.userData;
    if(data?.animation?.type===2)slide=true;
    if(data?.type===4002&&data.drawing?.holes?.length)drillings=true;
    if(slide&&drillings)return true;
    if(node.type==='Mesh'||node.type==='LineSegments')return false;
    return node.children?.some(scan)??false;
  }
  return scan(root);
}

// Input may be the live Three.js object or its JSON object before drawings
// are stripped from a guest scene. Only the exact owner UUID is persisted.
export function assignDrawerFrontOwners(root){
  if(!hasDrawerAndDrillings(root))return;
  const drawers=[],candidates=[];
  function visit(node,parentMatrix,moving){
    if(node.type==='Mesh'||node.type==='LineSegments')return;
    const data=node.userData||{};
    const matrix=parentMatrix.clone();
    if(node.matrix?.isMatrix4){
      if(node.matrixAutoUpdate)node.updateMatrix();
      matrix.multiply(node.matrix);
    }else if(node.matrix){
      matrix.multiply(new Matrix4().fromArray(node.matrix));
    }
    if(data.animation){
      if(!moving&&data.animation.type===2){
        const axis=new Vector3(...data.animation.end).sub(new Vector3(...data.animation.start)).transformDirection(matrix);
        moving={node,axis,panels:[]};drawers.push(moving);
      }else{
        moving={}; // nested and rotational motions already have a native owner
      }
    }
    if(usablePanel(data)){
      delete data.drawerAnimationOwner; // revalidate any link from an earlier bake
      const panel={node,matrix};
      if(moving?.panels)moving.panels.push(panel);
      else if(!moving&&data.drawing.holes?.length)candidates.push(panel);
    }
    for(const child of node.children||[])visit(child,matrix,moving);
  }
  visit(root,new Matrix4(),null);
  if(!drawers.length||!candidates.length)return;

  const mounts=new Map();
  for(const drawer of drawers){
    let end=-Infinity;
    for(const panel of drawer.panels)end=Math.max(end,forwardExtent(panel,drawer.axis));
    for(const panel of drawer.panels){
      for(const hole of panel.node.userData.drawing.holes||[]){
        if(!drilledFromSurface(hole))continue;
        const dir=new Vector3(...hole.direction).transformDirection(panel.matrix);
        if(dir.dot(drawer.axis)>-aligned)continue;
        const point=entryPoint(panel,hole);
        if(Math.abs(point.dot(drawer.axis)-end)>jointTolerance)continue;
        const key=[point.x,point.y,point.z].map(Math.floor).join(',');
        if(!mounts.has(key))mounts.set(key,[]);
        mounts.get(key).push({drawer,point});
      }
    }
  }
  if(!mounts.size)return;
  const choices=new Map(),frontCount=new Map();
  for(const panel of candidates){
    const matches=new Map();
    const panelNormal=new Vector3(0,0,1).transformDirection(panel.matrix);
    for(const hole of panel.node.userData.drawing.holes){
      if(!['A','B'].includes(hole.side)||!drilledFromSurface(hole))continue;
      const direction=new Vector3(...hole.direction).transformDirection(panel.matrix);
      const point=entryPoint(panel,hole);
      // Inspect every millimetre cell the tolerance sphere can intersect.
      for(let x=Math.floor(point.x-jointTolerance);x<=Math.floor(point.x+jointTolerance);x++)
        for(let y=Math.floor(point.y-jointTolerance);y<=Math.floor(point.y+jointTolerance);y++)
          for(let z=Math.floor(point.z-jointTolerance);z<=Math.floor(point.z+jointTolerance);z++){
            for(const mount of mounts.get([x,y,z].join(','))||[]){
              if(Math.abs(panelNormal.dot(mount.drawer.axis))<aligned||
                 direction.dot(mount.drawer.axis)<aligned||mount.point.distanceTo(point)>jointTolerance)continue;
              const match=matches.get(mount.drawer);
              if(!match)matches.set(mount.drawer,{first:point,second:false});
              else if(match.first.distanceTo(point)>jointTolerance)match.second=true;
            }
          }
    }
    // Multiple matching drawers or fronts cannot be linked independently.
    for(const [drawer,match] of matches){
      if(!match.second)continue; // require two different mounting points
      frontCount.set(drawer,(frontCount.get(drawer)||0)+1);
      if(matches.size===1)choices.set(panel,drawer);
    }
  }
  for(const [front,drawer] of choices){
    if(frontCount.get(drawer)===1)front.node.userData.drawerAnimationOwner=drawer.node.uuid;
  }
}
