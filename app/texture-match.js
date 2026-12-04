import { TextureRestoreCore as core } from './texture-match-core.js';
export const normalizeMaterial = core.normalize;
const overlap=(a,b)=>a.some(x=>b.includes(x));
export function matchTextures(materials,files,options={}) {
  const library=core.prepare(files.map((f,sourceIndex)=>({...f,path:f.path||f.name,bytes:f.size||f.bytes||1,sourceIndex})));
  return materials.map(material=>{
    const parts=material.name.split(/[\r\n]+/),query={name:parts[0],fullName:material.name,article:parts.slice(1).join(' ')};
    const description=core.describe(query.name,query.fullName,query.article);
    const allowed=library.filter(f=>['brands','finishes','codes'].every(k=>!description[k].length||!f.d[k].length||overlap(description[k],f.d[k])));
    const result=core.match(query,allowed,{fuzzy:options.fuzzy!==false,threshold:options.threshold||75,candidateLimit:options.candidateLimit});
    const candidates=result.candidates.map(c=>({index:c.file.sourceIndex,score:c.score,rank:c.rank,reason:c.kind+(c.rank===1?` · ${Math.round(c.score*100)}%`:'')+(c.reasons.length?' · '+c.reasons.join(', '):''),warnings:c.reasons}));
    const selected=result.status==='ready'?result.selected.file.sourceIndex:null;
    return {material,candidates,selected,status:selected!==null?'matched':candidates.length?'ambiguous':'missing'};
  });
}
