import {textureMapping,canStretchTexture,prepareStretchUV} from './texture-mapping.js';
// Download an image once per material slot, even if many mesh materials use it.
export function textureGroups(root, materials, slots) {
  const lookup=new Map(materials.filter(m=>m.hasTexture && m.mode!=='color' && (!slots||slots.has(m.slot))).map(m=>[m.name,m]));
  const groups=new Map(),seen=new Set();
  root.traverse(object=>{
    if(!object.isMesh||object.userData.closedPanelReference)return;
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      const info=lookup.get(material.userData.bazisMaterial);if(!info)continue;
      if(textureMapping(info.mapping)==='stretch'&&canStretchTexture(material))prepareStretchUV(object.geometry);
      if(seen.has(material))continue;seen.add(material);
      if(!groups.has(info.slot))groups.set(info.slot,{info,targets:[]});
      groups.get(info.slot).targets.push(material);
    }
  });
  return [...groups.values()];
}
export async function loadTextureGroups(groups, {load,apply,signal,onProgress=()=>{},concurrency=3}) {
  let cursor=0,done=0,loaded=0,failed=0;
  onProgress({done,total:groups.length,loaded,failed});
  async function worker(){
    while(cursor<groups.length && !signal?.aborted){
      const group=groups[cursor++];
      try { const image=await load(group.info);if(signal?.aborted)return;apply(group,image);loaded++; }
      catch {if(signal?.aborted)return;failed++;}
      done++;onProgress({done,total:groups.length,loaded,failed});
    }
  }
  await Promise.all(Array.from({length:Math.min(concurrency,groups.length)},worker));
  return {loaded,failed,cancelled:!!signal?.aborted};
}
