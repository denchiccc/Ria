// Only immutable archive bodies live here. Ownership, revisions and edits are
// always read from the server before opening a sketch, even on a cache hit.
const cacheName=owner=>'mebelview-sketch-archive-v1-'+owner;
const archiveURL=id=>new URL('/sketch/.archives/'+encodeURIComponent(id),location.origin).href;
const budget=192*1024*1024;
const maxProjects=8;

export async function cachedSketchArchive(owner,id){
  if(!owner)return null;
  let timer;
  try{
    const lookup=caches.match(archiveURL(id),{cacheName:cacheName(owner)});
    const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),600);});
    return await Promise.race([lookup,timeout])||null;
  }catch{return null;}finally{clearTimeout(timer);}
}

export async function rememberSketchArchive(owner,id,key,blob){
  if(!owner||!id||!key||!blob.size||blob.size>budget)return;
  try{
    const cache=await caches.open(cacheName(owner)),url=archiveURL(id);
    await cache.put(url,new Response(blob,{headers:{'X-Sketch-Base':key,'Content-Length':String(blob.size)}}));
    const entries=await cache.keys();
    let count=1,total=blob.size;
    for(const entry of entries.reverse()){
      if(entry.url===url)continue;
      const existing=await cache.match(entry);
      if(!existing)continue;
      const size=Number(existing.headers.get('Content-Length'));
      if(count>=maxProjects||!size||total+size>budget)await cache.delete(entry);
      else{count++;total+=size;}
    }
  }catch{/* Browser storage is optional, including when its quota is full. */}
}

export async function forgetSketchArchive(owner,id){
  if(!owner)return;
  try{
    const name=cacheName(owner);
    if(await caches.has(name))await (await caches.open(name)).delete(archiveURL(id));
  }catch{}
}

export async function clearSketchArchives(owner){
  if(!owner)return;
  try{await caches.delete(cacheName(owner));}catch{}
}
