import {sketchDatabase,stageBinary,commitBinary,readBinary,removeBinary,expireBinary} from './sketch-binary-store.js';
// Keep the source on this device until the separate editor has saved the sketch.
const lifetime = 24 * 60 * 60 * 1000;
const database=sketchDatabase('mebelview-sketch-handoff',db=>{
  const files=db.createObjectStore('files',{keyPath:['owner','key']});
  files.createIndex('expires','expires');
});
async function transaction(mode, run) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(db.objectStoreNames, mode);
    let result;
    try{run(tx.objectStore('files'),tx,value=>{result=value;});}
    catch(e){tx.abort();reject(e);return;}
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || Error('IndexedDB'));
    tx.onerror=e=>reject(e.target.error||tx.error||Error('IndexedDB'));
  });
}
export async function queueSketchFile(owner, file) {
  if (!owner || !file) throw TypeError('Missing owner or project');
  const key = crypto.randomUUID();
  const binary=await stageBinary(await database(true),owner,file);
  await transaction('readwrite', (store,tx) => {
    const expired = store.index('expires').openCursor(IDBKeyRange.upperBound(Date.now()));
    expired.onsuccess = () => {
      const cursor = expired.result;
      if (cursor) { removeBinary(tx,cursor.value.owner,cursor.value.binary);cursor.delete();cursor.continue(); }
    };
    commitBinary(tx,owner,binary);
    store.add({owner, key, binary, name: file.name, expires: Date.now() + lifetime});
  });
  return key;
}
export async function importQueuedFile(owner, key, use) {
  const id = [owner, key];
  const read = async consume => {
    const entry = await transaction(consume ? 'readwrite' : 'readonly', (store,tx,done) => {
      const req = store.get(id);
      req.onsuccess=()=>{
        const row=req.result;
        if(!row||row.expires<Date.now())return;
        if(consume){
          store.delete(id);
          if(row.binary)expireBinary(tx,owner,row.binary);
        }
        if(row.binary)readBinary(tx,owner,row.binary,blob=>done({row,file:new File([blob],row.name,{type:blob.type})}));
        else done({row,file:row.file});
      };
    });
    if (!entry) return false;
    const {row,file}=entry;
    try {
      await use(file,row.name);
    } catch (error) {
      if (consume) await transaction('readwrite', (store,tx) => {store.put(row);if(row.binary)commitBinary(tx,owner,row.binary);});
      throw error;
    }
    await transaction('readwrite', (store,tx) => {store.delete(id);removeBinary(tx,owner,row.binary);});
    return true;
  };
  if (navigator.locks) return navigator.locks.request('sketch-import:' + key,{ifAvailable:true},lock=>{
    if(!lock)throw Error('Этот файл уже открывается в другой вкладке. Вернитесь в неё или закройте её и повторите загрузку.');
    return read(false);
  });
  // Older engines still claim a token atomically between competing tabs.
  return read(true);
}
