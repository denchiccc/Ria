import {readModelResponse} from './download-progress.js';

const MAX_BYTES=64*1024**2;
const downloadError=(message,status)=>Object.assign(new Error(message),{status});
const revisionMessage='Модель обновлена. Обновите библиотеку и скачайте новую редакцию.';

export function modelFileFormat(filename){
  if(typeof filename!=='string')return null;
  return /\.b3d$/i.test(filename)?'b3d':/\.(?:~?sto)$/i.test(filename)?'pro100':null;
}
export function modelSourceFormat(model){
  return ['b3d','pro100'].includes(model?.sourceFormat)?model.sourceFormat:modelFileFormat(model?.filename)||'b3d';
}
export function modelFormatLabel(model){return modelSourceFormat(model)==='pro100'?'STO':'B3D';}

export function modelDownloadFilename(disposition,fallback='model.b3d',sourceFormat=modelFileFormat(fallback)||'b3d'){
  const extended=/(?:^|;)\s*filename\*\s*=\s*(?:"([^"]*)"|([^;]*))/i.exec(disposition||'');
  let name;
  if(extended){
    const encoded=/^UTF-8'[^']*'(.*)$/i.exec((extended[1]??extended[2]).trim());
    if(encoded)try{name=decodeURIComponent(encoded[1]);}catch{/* Fall back to the ordinary or model filename. */}
  }
  if(!name){const plain=/(?:^|;)\s*filename\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^;]*))/i.exec(disposition||'');if(plain)name=plain[1]?.replace(/\\(.)/g,'$1')??plain[2]?.trim();}
  if(modelFileFormat(name)&&modelFileFormat(name)!==sourceFormat)name=fallback;
  name=String(name||fallback||'model').replace(/[<>:"/\\|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'_').trim().replace(/[. ]+$/g,'');
  const extension=sourceFormat==='pro100'?(/\.(~?sto)$/i.exec(name)?.[0]||'.sto'):'.b3d';
  let stem=name.replace(/\.(?:b3d|~?sto)$/i,'').replace(/^\.+/,'').replace(/[. ]+$/g,'')||'model';
  if(/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(stem))stem='_'+stem;
  return stem.slice(0,180).replace(/[\uD800-\uDBFF]$/,'')+extension;
}

/** Fetch the selected original revision, then hand it to the browser to save. */
export async function downloadModelFile(model,{signal,publicToken,onProgress=()=>{}}={}){
  signal?.throwIfAborted();
  if(model?.isOwn!==true&&model?.canDownload!==true)throw downloadError('Владелец не разрешил скачивание исходного файла по ссылке.',403);
  if(publicToken!==undefined&&!/^[a-f0-9]{64}$/.test(publicToken||''))throw downloadError('Публичная ссылка недействительна.',403);
  if(!/^[a-f0-9-]{36}$/i.test(model.id||'')||!Number.isSafeInteger(model.revision)||model.revision<1||!Number.isSafeInteger(model.bytes)||model.bytes<1||model.bytes>MAX_BYTES)throw downloadError('Обновите библиотеку и повторите скачивание.');
  let response;
  try{response=await fetch((publicToken?`/api/public/${publicToken}`:`/api/models/${model.id}`)+'/download',{credentials:'same-origin',cache:'no-store',redirect:'error',signal,headers:{'X-Model-Revision':String(model.revision)}});}
  catch(error){signal?.throwIfAborted();if(error.name==='AbortError')throw error;throw downloadError('Не удалось получить исходный файл. Проверьте интернет и повторите скачивание.');}
  signal?.throwIfAborted();
  if(!response.ok){
    const error=await response.json().catch(()=>null);signal?.throwIfAborted();
    const message=response.status===409?revisionMessage:typeof error?.error==='string'&&error.error.trim()?error.error.trim().slice(0,300):response.status===401?'Войдите в аккаунт и повторите скачивание.':'Не удалось скачать исходный файл. Возможно, модель удалена или доступ закрыт.';
    throw downloadError(message,response.status);
  }
  let bytes;
  try{
    if(response.headers.get('Content-Type')?.split(';',1)[0].trim().toLowerCase()!=='application/octet-stream')throw downloadError('Сервер вернул не исходный файл модели. Повторите скачивание.');
    const revision=response.headers.get('X-Model-Revision');
    if(!/^\d+$/.test(revision||'')||Number(revision)!==model.revision)throw downloadError(revisionMessage,409);
    const length=response.headers.get('Content-Length'),declared=Number(length),encoded=response.headers.get('Content-Encoding');
    if(!/^\d+$/.test(length||'')||!Number.isSafeInteger(declared)||declared<1||declared>MAX_BYTES||(!encoded&&declared!==model.bytes))throw downloadError('Размер исходного файла не совпал. Обновите библиотеку и повторите скачивание.');
    bytes=await readModelResponse(response,{totalBytes:model.bytes,maxBytes:MAX_BYTES,onProgress:progress=>{signal?.throwIfAborted();onProgress(progress);}});
    signal?.throwIfAborted();
    if(bytes.byteLength!==model.bytes)throw downloadError('Файл получен не полностью. Повторите скачивание.');
  }catch(error){await response.body?.cancel().catch(()=>{});throw error;}
  const filename=modelDownloadFilename(response.headers.get('Content-Disposition'),model.filename,modelSourceFormat(model)),blob=new Blob([bytes],{type:'application/octet-stream'});
  const url=URL.createObjectURL(blob);let link,started=false;
  try{
    signal?.throwIfAborted();link=document.createElement('a');link.href=url;link.download=filename;link.hidden=true;
    document.body.append(link);link.click();started=true;
    return {filename,revision:model.revision};
  }finally{
    link?.remove();
    // Keep the URL alive long enough for browsers to start reading the download.
    if(started)setTimeout(()=>URL.revokeObjectURL(url),60000);else URL.revokeObjectURL(url);
  }
}
