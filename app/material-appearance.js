import {textureMapping,canStretchTexture} from './texture-mapping.js';
// Three's serialized wrapping constants. Keep this shared settings module
// free of the renderer import so opening login/library remains lightweight.
const RepeatWrapping=1000,ClampToEdgeWrapping=1001;
export const validMaterialColor = color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
export const textureRotation = value => [0,90,180,270].includes(value)?value:0;
// Panel UVs already contain the BAZIS direction. Start without an extra turn;
// a saved image may have a deliberate correction that must be preserved.
export const initialTextureRotation = material => material.hasTexture ? textureRotation(material.rotation) : 0;
export function applyTextureTransform(map,material,info) {
  const uvScale=material.userData.normalizedUV?1000:1;
  const stretch=textureMapping(info.mapping)==='stretch'&&canStretchTexture(material);
  map.channel=stretch?1:0;map.center.set(stretch?0.5:0,stretch?0.5:0);map.offset.set(0,0);
  map.wrapS=map.wrapT=stretch?ClampToEdgeWrapping:RepeatWrapping;
  map.repeat.set(stretch||material.userData.hardware?1:uvScale/info.scaleWidth,stretch||material.userData.hardware?1:uvScale/info.scaleHeight);
  // Preserve the original BAZIS UV origin. Repeat wrapping also covers the
  // negative coordinates introduced by a quarter turn; geometry is unchanged.
  map.rotation=textureRotation(info.rotation)*Math.PI/180;
  map.updateMatrix();
}
export function materialNeedsSave(match) {
  const m=match.material,mode=m.mode||'texture';
  if(match.mode==='color')return mode!=='color'||match.color!==m.color;
  return match.mode!==mode||match.selected!==null||!!(m.hasTexture&&(match.scaleDirty||textureRotation(match.rotation)!==textureRotation(m.rotation)||textureMapping(match.mapping)!==textureMapping(m.mapping)));
}
function eachMaterial(root,visit){
  const seen=new Set();root.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(seen.has(m)||!m.userData.bazisMaterial)continue;seen.add(m);visit(m);
    }
  });
}
export function applyMaterialAppearance(root,materials){
  const lookup=new Map(materials.map(m=>[m.name,m]));
  eachMaterial(root,m=>{
    const info=lookup.get(m.userData.bazisMaterial);if(!info)return;
    m._baseColor??=m.color.getHex();
    m.userData.bazisColor=info.mode==='color'&&validMaterialColor(info.color)?info.color:null;
    if(m.userData.bazisColor||!info.hasTexture){m.map=null;m._bazisMap?.dispose();m._bazisMap=null;}
  });
}
export function updateMaterialAppearance(root,texturesVisible=true){
  eachMaterial(root,m=>updateMaterialMap(m,texturesVisible));
}
export function updateMaterialMap(m,texturesVisible=true){
    const color=m.userData.bazisColor, map=!color&&texturesVisible&&m._bazisMap;
    m.map=map||null;
    if(color)m.color.set(color);
    else if(m._baseColor!==undefined)m.color.setHex(map?0xffffff:m._baseColor);
    m.needsUpdate=true;
}
