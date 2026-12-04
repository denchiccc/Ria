import {TextureRestoreCore as core} from './texture-match-core.js';
import {matchTextures} from './texture-match.js';
import {canAutoTexture} from './material-defaults.js';
import {LIMITS} from './limits.js';
const digests=new WeakMap();
// Equal names and sizes alone cannot prove two images are identical. Read only
// plausible duplicate candidates locally; other folder files stay untouched.
export async function prepareTextureFiles(materials,files,{onProgress=()=>{}}={}) {
  const descriptors=files.map(f=>({name:f.name,path:f.webkitRelativePath||f.name,size:f.size}));
  const eligible=new Set(matchTextures(materials.filter(canAutoTexture),descriptors,{candidateLimit:10000}).flatMap(m=>m.candidates.filter(c=>!c.warnings.length&&(c.rank>=2||c.score>=.75)).map(c=>c.index)));
  const groups=new Map();
  descriptors.forEach((f,index)=>{if(f.size>LIMITS.textureBytes)return;const d=core.describe(f.name,f.path,''),key=d.raw+'|'+d.brands.slice().sort().join(',')+'|'+f.size;const group=groups.get(key)||[];group.push(index);groups.set(key,group);});
  const queue=[...groups.values()].filter(g=>g.length>1&&g.some(i=>eligible.has(i))).flat();
  let next=0,done=0;onProgress(0,queue.length);
  async function run(){while(next<queue.length){const i=queue[next++],file=files[i];
    try{let digest=digests.get(file);if(!digest){digest=file.arrayBuffer().then(bytes=>crypto.subtle.digest('SHA-256',bytes)).then(hash=>Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join(''));digests.set(file,digest);}descriptors[i].sha256=await digest;}
    catch{digests.delete(file);/* Unreadable duplicates remain a manual choice. */}
    onProgress(++done,queue.length);
  }}
  await Promise.all([run(),run()]);return descriptors;
}
