import {abortReason,createRequestAbort} from './request-abort.js';

export async function fetchOriginalModel(base,model,signal,onProgress,{idleMs=30000}={}){
  const request=createRequestAbort(signal);
  let timer;
  const resetIdle=()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>request.abort(),idleMs);
  };
  resetIdle();
  try{
    const response=await fetch(base+'/file',{
      cache:'no-store',signal:request.signal,headers:{'X-Model-Revision':String(model.revision)},
    });
    if(!response.ok){
      await response.body?.cancel();
      return {status:response.status};
    }
    const bytes=await readModelResponse(response,{totalBytes:model.bytes,onProgress:event=>{
      resetIdle();
      onProgress?.(event);
    }});
    return {status:response.status,bytes};
  }catch(error){
    if(signal?.aborted)throw abortReason(signal);
    if(request.signal.aborted)throw Error('Передача модели прервалась. Проверьте соединение и откройте модель ещё раз.');
    throw error;
  }finally{
    clearTimeout(timer);
    request.dispose();
  }
}

// Fetch exposes decompressed chunks. Content-Length may describe Brotli bytes,
// so prepared scenes use the decoded length in their binary header instead.
export async function readModelResponse(response,{onProgress=()=>{},totalBytes=0,scene=false,maxBytes=64*1024**2}={}){
  let total=totalBytes||(!response.headers.get('content-encoding')?Number(response.headers.get('content-length')):0),loaded=0,out=null;
  const chunks=[],prefix=new Uint8Array(16);let prefixLength=0;
  const validTotal=n=>Number.isSafeInteger(n)&&n>0&&n<=maxBytes;
  if(!validTotal(total))total=0;
  if(scene)total=0;
  onProgress({loaded:0,total});
  const reader=response.body?.getReader();
  if(!reader){const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length>maxBytes)throw Error('Модель превышает допустимый размер.');onProgress({loaded:bytes.length,total:bytes.length,done:true});return bytes.buffer;}
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      if(loaded+value.length>maxBytes)throw Error('Модель превышает допустимый размер.');
      if(scene&&prefixLength<16){
        const count=Math.min(16-prefixLength,value.length);prefix.set(value.subarray(0,count),prefixLength);prefixLength+=count;
        if(prefixLength===16&&new TextDecoder().decode(prefix.subarray(0,8))==='MVSCENE1'){
          total=new DataView(prefix.buffer).getUint32(12,true);if(!validTotal(total))throw Error('Некорректный размер подготовленной модели.');
        }
      }
      if(total&&!out){out=new Uint8Array(total);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length;}chunks.length=0;}
      if(out){if(loaded+value.length>out.length)throw Error('Размер модели не совпадает с заявленным.');out.set(value,loaded);}else chunks.push(value);
      loaded+=value.length;onProgress({loaded,total});
    }
    if(total&&loaded!==total)throw Error('Модель загружена не полностью. Попробуйте ещё раз.');
    if(!out){out=new Uint8Array(loaded);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length;}}
    onProgress({loaded,total:loaded,done:true});return out.buffer;
  }catch(error){await reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}
}
