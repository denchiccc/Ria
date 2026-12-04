import * as THREE from '/vendor/three.module.js';
import {roomNameKind} from './room-names.js';
import {originalWorldMatrix} from './explosion.js';

const physical=new Set(['panel','edge','object','hardware']);

// Room context uses the same ordinary contours as furniture. Borrow source
// geometry/materials and saved transforms; never generate hatch fills, infer
// sections, or inherit the interactive viewer's visibility/explosion state.
export function appendDrawingRooms(target,rooms){
  const seen=new Set();
  function visit(source){
    if(seen.has(source)||roomNameKind(source.name)==='ceiling')return;
    seen.add(source);
    if(['helper','dimension','selection-highlight'].includes(source.userData.category))return;
    const outline=source.isLine&&source.userData.category==='outline';
    if(outline||source.isMesh&&physical.has(source.userData.category)){
      const copy=outline?new THREE.LineSegments(source.geometry,source.material):new THREE.Mesh(source.geometry,source.material);
      copy.matrix.copy(originalWorldMatrix(source));copy.matrixAutoUpdate=false;
      copy.userData={category:source.userData.category,drawingRoom:true};target.add(copy);
    }
    source.children.forEach(visit);
  }
  for(const room of rooms||[])visit(room);
}
