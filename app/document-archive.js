const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
const crc32=bytes=>{let crc=0xffffffff;for(const byte of bytes)crc=crcTable[(crc^byte)&255]^(crc>>>8);return (crc^0xffffffff)>>>0;};
export const documentFileName=value=>String(value??'Документ').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').trim().slice(0,180)||'Документ';
export const documentPDFFileName=(project,title)=>documentFileName(project).slice(0,110)+'-'+documentFileName(title).slice(0,60)+'.pdf';
export function documentArchivePath(value){
  const path=String(value??'');
  if(!path||path.length>1024||path.startsWith('/')||path.includes('\\')||path.split('/').some(part=>!part||part==='.'||part==='..'||part.includes(':')))throw Error('Некорректный путь документа в ZIP.');
  return path.split('/').map(documentFileName).join('/');
}

// PDF streams are already compressed. A stored ZIP avoids a second compression
// buffer and keeps each document independently printable after extraction.
export async function documentArchive(files,{cancelled=()=>false,paths=false}={}){
  if(!files.length||files.length>65535)throw Error('Неверное количество документов.');
  const chunks=[],central=[],names=new Set();let offset=0,centralSize=0;
  for(const file of files){
    if(cancelled())throw new DOMException('Отменено','AbortError');
    const filename=paths?documentArchivePath(file.archivePath??file.name):documentFileName(file.name),name=encoder.encode(filename),bytes=new Uint8Array(await file.blob.arrayBuffer());
    if(names.has(filename)||name.length>65535||bytes.length>0xffffffff||offset+bytes.length+name.length+30>0xffffffff)throw Error('Комплект слишком велик для ZIP. Скачайте PDF отдельно.');
    names.add(filename);const crc=crc32(bytes),local=new Uint8Array(30+name.length),lv=new DataView(local.buffer);
    lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(12,33,true);lv.setUint32(14,crc,true);lv.setUint32(18,bytes.length,true);lv.setUint32(22,bytes.length,true);lv.setUint16(26,name.length,true);local.set(name,30);
    const entry=new Uint8Array(46+name.length),cv=new DataView(entry.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);cv.setUint32(16,crc,true);cv.setUint32(20,bytes.length,true);cv.setUint32(24,bytes.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);entry.set(name,46);
    chunks.push(local,bytes);central.push(entry);offset+=local.length+bytes.length;centralSize+=entry.length;
  }
  if(offset+centralSize>0xffffffff)throw Error('Комплект слишком велик для ZIP. Скачайте PDF отдельно.');
  const end=new Uint8Array(22),view=new DataView(end.buffer);view.setUint32(0,0x06054b50,true);view.setUint16(8,files.length,true);view.setUint16(10,files.length,true);view.setUint32(12,centralSize,true);view.setUint32(16,offset,true);
  if(cancelled())throw new DOMException('Отменено','AbortError');
  return new Blob([...chunks,...central,end],{type:'application/zip'});
}
