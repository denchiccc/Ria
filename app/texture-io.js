export async function requestJSON(url, options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const abort=()=>controller.abort();
  if(options.signal?.aborted)abort();else options.signal?.addEventListener('abort',abort,{once:true});
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { cache: 'no-store', ...options, signal: controller.signal });
    let data;
    try { data = await response.json(); } catch (e) { if(controller.signal.aborted) throw e; throw Error(`Сервер вернул некорректный ответ (${response.status}). Повторите позже.`); }
    if (!response.ok) throw Error(data.error || `Ошибка сервера (${response.status}).`);
    return data;
  } catch (e) {
    if(options.signal?.aborted)throw new DOMException('Отменено','AbortError');
    if(controller.signal.aborted) throw Error('Сервер не ответил вовремя. Проверьте соединение и повторите.');
    throw e;
  } finally { clearTimeout(timer);options.signal?.removeEventListener('abort',abort); }
}

export const textureURL=(resource,info,variant='view')=>`${resource}/materials/${info.slot}/texture?variant=${variant}&v=${info.textureVersion||0}`;

export function uploadTexture(url, blob, {headers = {}, onProgress = () => {}, timeoutMs = 120000, createXHR = () => new XMLHttpRequest()} = {}) {
  return new Promise((resolve,reject) => {
    const xhr = createXHR();
    xhr.open('POST',url); xhr.responseType = 'json'; xhr.timeout = timeoutMs;
    for(const [key,value] of Object.entries(headers)) xhr.setRequestHeader(key,value);
    xhr.upload.onprogress = event => onProgress({loaded:event.loaded,total:event.lengthComputable ? event.total : blob.size});
    xhr.onload = () => {
      if(xhr.status>=200 && xhr.status<300 && xhr.response?.ok) resolve(xhr.response);
      else reject(Error(xhr.response?.error || `Сервер не подтвердил сохранение (${xhr.status}). Откройте материалы заново и проверьте результат.`));
    };
    xhr.onerror = () => reject(Error('Соединение прервалось. Сервер не подтвердил сохранение: откройте материалы заново и проверьте результат.'));
    xhr.ontimeout = () => reject(Error('Загрузка заняла больше 2 минут. Сервер не подтвердил сохранение: откройте материалы заново и проверьте результат.'));
    xhr.onabort = () => reject(Error('Загрузка прервана.'));
    xhr.send(blob);
  });
}

export async function withDeadline(promise, timeoutMs, message) {
  let timer;
  try { return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),timeoutMs);})]); }
  finally { clearTimeout(timer); }
}

export function loadTextureImage(url, {signal, timeoutMs=20000, createImage=()=>new Image()} = {}) {
  return new Promise((resolve,reject)=>{
    if(signal?.aborted){reject(Error('Отменено'));return;}
    const image=createImage();let finished=false;
    const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);image.onload=null;image.onerror=null;};
    const fail=message=>{if(finished)return;finished=true;cleanup();image.src='';reject(Error(message));};
    const abort=()=>fail('Отменено');
    const timer=setTimeout(()=>fail('Истекло время загрузки текстуры'),timeoutMs);
    image.onload=()=>{if(finished)return;finished=true;cleanup();resolve(image);};
    image.onerror=()=>fail('Не удалось загрузить изображение');
    signal?.addEventListener('abort',abort,{once:true});image.src=url;
  });
}
