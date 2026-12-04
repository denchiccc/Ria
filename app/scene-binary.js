// Lossless scene transport: a small JSON manifest followed by aligned buffers.
// Vertices never pass through base64 or JSON numbers on the network.
const types={Float32Array,Float64Array,Uint32Array,Int32Array,Uint16Array,Int16Array,Uint8Array,Int8Array,Uint8ClampedArray};
const magic=new TextEncoder().encode('MVSCENE1'),align=n=>Math.ceil(n/8)*8;
const attributes=scene=>(scene.geometries||[]).flatMap(g=>[...Object.values(g.data?.attributes||{}),...(g.data?.index?[g.data.index]:[]),...Object.values(g.data?.morphAttributes||{}).flat()]);
export function packScene(payload){
  const buffers=[],seen=new Map();let length=0;
  for(const a of attributes(payload.data.scene)){
    const Type=types[a.type];if(!Type)throw Error('Unsupported geometry buffer');
    const array=a.array instanceof Type?a.array:new Type(a.array),bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
    // Most buffers are shared by the geometry baker. Equal independent arrays
    // are already deduplicated there; no base64/string copy is needed here.
    let entry=seen.get(a.array);
    if(!entry){entry={offset:length,length:bytes.length};seen.set(a.array,entry);buffers.push({bytes,...entry});length=align(length+bytes.length);}
    a.array=entry;a.encoding='binary';
  }
  const header=new TextEncoder().encode(JSON.stringify(payload)),start=align(16+header.length);
  if(start+length>256*1024**2)throw Error('Scene too large');
  const out=new Uint8Array(start+length);out.set(magic);
  const view=new DataView(out.buffer);view.setUint32(8,header.length,true);view.setUint32(12,out.length,true);out.set(header,16);
  for(const b of buffers)out.set(b.bytes,start+b.offset);
  return out;
}
export function unpackScene(input){
  const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
  if(bytes.length<16||bytes.length>256*1024**2||magic.some((b,i)=>b!==bytes[i]))throw Error('Некорректная подготовленная модель.');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),size=view.getUint32(8,true),start=align(16+size);
  if(view.getUint32(12,true)!==bytes.length||size>32*1024**2||start>bytes.length)throw Error('Обрезанная подготовленная модель.');
  const payload=JSON.parse(new TextDecoder().decode(bytes.subarray(16,16+size)));
  if(!payload.data?.scene?.object)throw Error('Нет геометрии модели.');
  for(const a of attributes(payload.data.scene)){
    const Type=types[a.type],b=a.array;
    if(!Type||a.encoding!=='binary'||!Number.isSafeInteger(b?.offset)||!Number.isSafeInteger(b?.length)||b.offset<0||b.length<0||b.offset%8||b.length%Type.BYTES_PER_ELEMENT||start+b.offset+b.length>bytes.length)throw Error('Некорректный буфер геометрии.');
    // Network ArrayBuffers are aligned. Support sliced Node buffers as well.
    const offset=bytes.byteOffset+start+b.offset;
    a.array=offset%Type.BYTES_PER_ELEMENT?new Type(bytes.slice(start+b.offset,start+b.offset+b.length).buffer):new Type(bytes.buffer,offset,b.length/Type.BYTES_PER_ELEMENT);
    delete a.encoding;
  }
  return payload;
}
