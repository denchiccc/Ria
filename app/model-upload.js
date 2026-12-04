export function newUploadId() {
  if(globalThis.crypto.randomUUID)return crypto.randomUUID();
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
// A slow connection is not a stalled connection. Separate transfer progress
// from the bounded server validation stage; never retry a write automatically.
export function uploadModel(url,file,{method='POST',headers={},onProgress=()=>{},onUnauthorized=()=>{},createXHR=()=>new XMLHttpRequest(),setTimer=setTimeout,clearTimer=clearTimeout}={}){
  return new Promise((resolve,reject)=>{
    const xhr=createXHR();let timer,settled=false,lastLoaded=0,processing=false;
    const finish=(error,data)=>{if(settled)return;settled=true;clearTimer(timer);error?reject(error):resolve(data);};
    const watch=(ms,message)=>{clearTimer(timer);timer=setTimer(()=>{finish(Error(message));xhr.abort();},ms);};
    const stalled='Передача файла остановилась на минуту. Проверьте соединение и текущую редакцию в библиотеке перед повторной загрузкой.';
    xhr.open(method,url);xhr.timeout=15*60000;
    for(const [name,value] of Object.entries(headers))xhr.setRequestHeader(name,value);
    xhr.upload.onprogress=e=>{
      if(settled)return;
      if(e.loaded>lastLoaded&&!processing){lastLoaded=e.loaded;watch(60000,stalled);}
      onProgress({loaded:e.loaded,total:e.lengthComputable?e.total:file.size,processing:false});
    };
    xhr.upload.onload=()=>{if(settled)return;processing=true;watch(90000,'Сервер не подтвердил сохранение за 90 секунд. Проверьте текущую редакцию в библиотеке перед повторной загрузкой.');onProgress({loaded:file.size,total:file.size,processing:true});};
    xhr.onload=()=>{
      if(settled)return;
      if(xhr.status===401)onUnauthorized();
      let data;try{data=JSON.parse(xhr.responseText);}catch{finish(Error('Сервер вернул некорректный ответ. Проверьте библиотеку перед повторной загрузкой.'));return;}
      finish(xhr.status>=200&&xhr.status<300?null:Object.assign(Error(data.error||'Не удалось сохранить модель.'),{status:xhr.status,code:data.code,quota:data.quota,confirmationToken:data.confirmationToken}),data);
    };
    xhr.onerror=()=>finish(Error('Связь с сервером прервалась. Проверьте текущую редакцию в библиотеке перед повторной загрузкой.'));
    xhr.ontimeout=()=>finish(Error('Передача файла заняла больше 15 минут. Проверьте соединение и библиотеку перед повторной загрузкой.'));
    xhr.onabort=()=>finish(Error('Загрузка прервана. Проверьте библиотеку перед повторной загрузкой.'));
    watch(60000,stalled);try{xhr.send(file);}catch(error){finish(error);}
  });
}
