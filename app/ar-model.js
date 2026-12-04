import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix,assemblyBlocks} from './assembly-data.js';
import {arAnimationSnapshot,buildARAnimation} from './ar-animation.js';
import {isMirrorMaterial,mirrorFinish} from './surface-materials.js';

export const AR_LIMITS={triangles:1200000,bytes:40*1024**2,textureSide:2048};
function ancestor(node,predicate){for(let n=node;n;n=n.parent)if(predicate(n))return true;return false;}
function excluded(node,rooms,fittings){
  return ancestor(node,n=>rooms.has(n)||['helper','dimension','selection-highlight'].includes(n.userData.category)||
    n.isGroup&&n.userData.category==='object'&&!ancestor(n,p=>fittings.has(p)));
}
export function arChoices(root,{rooms=new Set(),fittings=new Map()}={}){
  return assemblyBlocks(root).filter(b=>!excluded(b.node,rooms,fittings)&&b.components.some(n=>n.userData.category==='part'));
}
function copyMaterial(source,textures){
  const mirror=isMirrorMaterial(source),finish=mirror?mirrorFinish(source.userData?.bazisMaterial||source.name):null;
  const color=source.userData?.bazisColor;
  const map=color?null:source._bazisMap||source.map||null;
  const material=new THREE.MeshStandardMaterial({
    color:color||(!map&&source._baseColor!==undefined?source._baseColor:source.color||0xffffff),
    roughness:source.roughness??.65,metalness:source.metalness??0,
    transparent:source.transparent,opacity:source.opacity,alphaTest:source.alphaTest,
    side:source.side,
  });
  // Furniture surfaces are dielectric; readable names can identify the finish.
  const name=source.userData?.bazisMaterial||source.name||'';
  if(mirror){Object.assign(material,{metalness:1,roughness:finish.roughness,transparent:false,opacity:1,depthWrite:true});material.userData={mirror:true,bazisMaterial:source.userData?.bazisMaterial||source.name};}
  else if(!source.userData?.hardware&&(source.metalness??0)<.2){
    material.metalness=0;
    material.roughness=/глян|gloss|полирован/i.test(name)?.26:/матов|матт|matt/i.test(name)?.72:.52;
  }
  if(map){
    const texture=map.clone();texture.offset.set(0,0);texture.repeat.set(1,1);texture.rotation=0;texture.center.set(0,0);texture.matrixAutoUpdate=true;texture.updateMatrix();texture.needsUpdate=true;
    textures.add(texture);material.map=texture;material.color.set(0xffffff);
  }
  // This copy is also rendered in the CP preview. BAZIS names can contain CR
  // and article codes; keep them out of Three's SHADER_NAME preprocessor line.
  material.name=`ARMaterial_${source.id}`;
  material.userData={...material.userData,bazisMaterial:name,hardware:!!source.userData?.hardware};
  return material;
}

// Bake the saved BAZIS transforms, including mirrors, into independent metre
// geometry. Native animation is exported separately from temporary UI poses.
export function createARModel(source,{rooms=new Set(),fittings=new Map(),scope=source,maxTriangles=AR_LIMITS.triangles}={}){
  const root=new THREE.Group(),materials=new Map(),textures=new Set(),bounds=new THREE.Box3();
  const snapshot=arAnimationSnapshot(source),carriers=new Map();
  let triangles=0,meshCount=0;
  const material=m=>{if(!materials.has(m))materials.set(m,copyMaterial(m,textures));return materials.get(m);};
  const dispose=()=>{root.traverse(n=>{n.geometry?.dispose();});root.clear();for(const m of materials.values())m.dispose();materials.clear();for(const t of textures)t.dispose();textures.clear();snapshot.root.clear();snapshot.copies.clear();};
  try{
    scope.traverse(node=>{
      if(!node.isMesh||node.userData.closedPanelReference||!['panel','edge','hardware','object'].includes(node.userData.category)||excluded(node,rooms,fittings))return;
      const position=node.geometry.getAttribute('position');if(!position?.count)return;
      const count=(node.geometry.index?.count||position.count)/3;
      triangles+=count;if(triangles>maxTriangles)throw Error('Изделие слишком сложное для AR. Выберите отдельный блок.');
      let geometry=node.geometry.clone();const matrix=originalWorldMatrix(node);
      // Bake texture orientation/repeat into UVs, avoiding differences between
      // glTF texture-transform extensions and native USDZ texture transforms.
      const sourceMaterials=Array.isArray(node.material)?node.material:[node.material];
      if(geometry.getAttribute('uv')){
        if(sourceMaterials.length>1&&geometry.index){const indexed=geometry;geometry=geometry.toNonIndexed();indexed.dispose();}
        const uv=geometry.getAttribute('uv'),point=new THREE.Vector2();
        const groups=sourceMaterials.length===1?[{start:0,count:uv.count,materialIndex:0}]:geometry.groups;
        for(const group of groups){
          const source=sourceMaterials[group.materialIndex],map=source?.userData?.bazisColor?null:source?._bazisMap||source?.map;
          if(!map)continue;
          const transform=map.matrixAutoUpdate?new THREE.Matrix3().setUvTransform(map.offset.x,map.offset.y,map.repeat.x,map.repeat.y,map.rotation,map.center.x,map.center.y):map.matrix;
          for(let i=group.start;i<Math.min(uv.count,group.start+group.count);i++){point.fromBufferAttribute(uv,i).applyMatrix3(transform);uv.setXY(i,point.x,point.y);}
        }
        uv.needsUpdate=true;
      }
      geometry.applyMatrix4(matrix);geometry.scale(.001,.001,.001);
      if(matrix.determinant()<0){
        if(!geometry.index){const indices=new Uint32Array(geometry.attributes.position.count);for(let i=0;i<indices.length;i++)indices[i]=i;geometry.setIndex(new THREE.BufferAttribute(indices,1));}
        const index=geometry.index;for(let i=0;i<index.count;i+=3){const b=index.getX(i+1);index.setX(i+1,index.getX(i+2));index.setX(i+2,b);}
        index.needsUpdate=true;
      }
      if(!geometry.getAttribute('normal'))geometry.computeVertexNormals();
      const mesh=new THREE.Mesh(geometry,Array.isArray(node.material)?node.material.map(material):material(node.material));
      let owner=snapshot.owner(node);
      if(!owner)for(let p=node;p;p=p.parent){const attached=fittings.get(p);if(attached){owner=snapshot.owner(attached);break;}}
      if(owner){if(!carriers.has(owner)){const carrier=new THREE.Group();carrier.name=`AR_motion_${carriers.size}`;carriers.set(owner,carrier);root.add(carrier);}carriers.get(owner).add(mesh);}
      else root.add(mesh);
      meshCount++;
      geometry.computeBoundingBox();bounds.union(geometry.boundingBox);
    });
    if(!meshCount||bounds.isEmpty())throw Error('В выбранном блоке нет мебели для просмотра в AR.');
    const size=bounds.getSize(new THREE.Vector3());
    if(![...size,...bounds.min,...bounds.max].every(Number.isFinite)||Math.max(...size)>100)throw Error('Не удалось определить размеры изделия для AR.');
    const center=bounds.getCenter(new THREE.Vector3()),offset=new THREE.Vector3(-center.x,-bounds.min.y,-center.z);
    root.traverse(n=>{if(n.isMesh)n.geometry.translate(...offset);});
    bounds.translate(offset);root.updateMatrixWorld(true);
    const motion=buildARAnimation(snapshot,carriers,offset);
    return {root,bounds,size,triangles,meshCount,...motion,texturedMaterials:[...materials.values()].filter(m=>m.map).length,dispose};
  }catch(error){dispose();throw error;}
}
