import {requestJSON,loadTextureImage,textureURL} from './texture-io.js';

// Start while geometry is downloading. Keep speculative decoded images within
// 16 megapixels / eight slots, and never let abandoned routes finish loading.
export function prefetchTextures(resource,{signal,revision,request=requestJSON,loadImage=loadTextureImage}={}){
  const controller=new AbortController(),images=new Map();
  const queue=[];let active=0;
  const cancel=()=>controller.abort();
  if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
  function start(info){
    if(!images.has(info.slot)){
      // Always settle: a failed speculative image must not become an unhandled rejection.
      images.set(info.slot,new Promise(resolve=>queue.push({info,resolve})));
      pump();
    }
    return images.get(info.slot);
  }
  function pump(){
    while(active<3&&queue.length){
      const {info,resolve}=queue.shift();active++;
      Promise.resolve().then(()=>{
        if(controller.signal.aborted)throw new DOMException('Отменено','AbortError');
        return loadImage(textureURL(resource,info),{signal:controller.signal});
      }).then(image=>resolve({image}),error=>resolve({error})).finally(()=>{active--;pump();});
    }
  }
  const catalog=request(resource+'/materials',{signal:controller.signal,headers:revision?{'X-Model-Revision':String(revision)}:{}}).then(({materials})=>{
    let pixels=0;const queue=[];
    for(const info of materials){
      if(!info.hasTexture||info.mode==='color')continue;
      const size=(info.width||2048)*(info.height||2048);
      if(queue.length>=8||pixels+size>16*1024**2)continue;
      queue.push(info);pixels+=size;
    }
    let cursor=0;
    for(let i=0;i<Math.min(3,queue.length);i++)void(async()=>{
      while(cursor<queue.length&&!controller.signal.aborted)await start(queue[cursor++]);
    })();
    return materials;
  });
  catalog.catch(()=>{});
  return {catalog,cancel,async load(info){
    const result=await (images.has(info.slot)?images.get(info.slot):start(info));
    if(controller.signal.aborted)throw new DOMException('Отменено','AbortError');
    if(result.error)throw result.error;return result.image;
  },dispose(){cancel();signal?.removeEventListener('abort',cancel);images.clear();}};
}
