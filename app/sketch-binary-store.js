// Some WebKit builds accept an IndexedDB File/Blob request, then fail while
// committing its backing file. Use bounded ArrayBuffers, supported by the same
// engines; keep the binary and its manifest in the same database.
const chunkSize=4*1024*1024,stagingLifetime=24*60*60*1000;
const range=(owner,id)=>IDBKeyRange.bound([owner,id,-1],[owner,id,Number.MAX_SAFE_INTEGER]);
export function installChunks(db){
  const chunks=db.createObjectStore('chunks',{keyPath:['owner','id','index']});
  chunks.createIndex('staging','expires');
}
export function storageBlocked(){
  return Object.assign(Error('Для обновления хранилища закройте старые вкладки эскизов и повторите загрузку.'),{code:'SKETCH_STORAGE_BLOCKED'});
}
export function sketchDatabase(name,installRecords){
  const slots={};
  return function open(writable=false){
    // An old tab can keep schema v1 open indefinitely. Reading its existing
    // records requires no upgrade. Only chunked writes need the v2 schema.
    if(!writable&&slots.write?.ready)return slots.write.promise;
    const key=writable?'write':'read';
    if(slots[key])return slots[key].promise;
    const request=writable?indexedDB.open(name,2):indexedDB.open(name);
    let finish,fail;
    const slot={promise:new Promise((resolve,reject)=>{finish=resolve;fail=reject;})};
    slots[key]=slot;
    // Only the first queued upgrade gets onblocked. A later open in another
    // document can sit behind it without any event. Don't strand its caller.
    const timer=setTimeout(()=>fail(storageBlocked()),3000);
    const forget=()=>{if(slots[key]===slot)delete slots[key];};
    request.onupgradeneeded=({oldVersion})=>{
      if(oldVersion===0)installRecords(request.result);
      if((oldVersion===0||request.result.version>=2)&&!request.result.objectStoreNames.contains('chunks'))installChunks(request.result);
    };
    request.onerror=()=>{clearTimeout(timer);forget();fail(request.error);};
    request.onblocked=()=>{clearTimeout(timer);fail(storageBlocked());};
    request.onsuccess=()=>{
      clearTimeout(timer);
      const db=request.result;
      db.onversionchange=()=>{db.close();forget();};
      db.onclose=forget;
      // A previously blocked request may finish after the user closes an old
      // tab. Reuse that connection on retry without queueing another upgrade.
      slot.ready=true;slot.promise=Promise.resolve(db);finish(db);
    };
    return slot.promise;
  };
}
export function removeBinary(tx,owner,ref){
  if(ref)tx.objectStore('chunks').delete(range(owner,ref.id));
}
export function commitBinary(tx,owner,ref){
  tx.objectStore('chunks').delete([owner,ref.id,-1]);
}
export function expireBinary(tx,owner,ref){
  tx.objectStore('chunks').put({owner,id:ref.id,index:-1,expires:Date.now()+stagingLifetime});
}
export function readBinary(tx,owner,ref,callback){
  const parts=[],request=tx.objectStore('chunks').openCursor(IDBKeyRange.bound([owner,ref.id,0],[owner,ref.id,Number.MAX_SAFE_INTEGER]));
  let received=0;
  request.onsuccess=()=>{
    const cursor=request.result;
    if(cursor){
      const chunk=cursor.value;
      if(chunk.index!==parts.length||!(chunk.bytes instanceof ArrayBuffer)){tx.abort();return;}
      parts.push(chunk.bytes);received+=chunk.bytes.byteLength;cursor.continue();
    }else if(received!==ref.size)tx.abort();
    else callback(new Blob(parts,{type:ref.type}));
  };
}
function write(db,update){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('chunks','readwrite');
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('IndexedDB'));
    tx.onerror=e=>reject(e.target.error||tx.error||Error('IndexedDB'));
    try{update(tx,tx.objectStore('chunks'));}
    catch(e){tx.abort();reject(e);}
  });
}
export async function stageBinary(db,owner,blob){
  const ref={id:crypto.randomUUID(),type:blob.type,size:blob.size};
  await write(db,(tx,store)=>{
    const expired=store.index('staging').openCursor(IDBKeyRange.upperBound(Date.now()));
    expired.onsuccess=()=>{
      const cursor=expired.result;if(!cursor)return;
      removeBinary(tx,cursor.value.owner,cursor.value);cursor.continue();
    };
    expireBinary(tx,owner,ref);
  });
  try{
    for(let start=0,index=0;start<blob.size;start+=chunkSize,index++){
      const bytes=await blob.slice(start,start+chunkSize).arrayBuffer();
      await write(db,(tx,store)=>store.add({owner,id:ref.id,index,bytes}));
    }
    return ref;
  }catch(e){
    // Report quota/I/O failures even if the engine leaves the failing
    // transaction wedged. The staging marker also expires after a crash.
    void write(db,tx=>removeBinary(tx,owner,ref)).catch(()=>{});throw e;
  }
}
