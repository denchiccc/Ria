import {matchLabelNames} from './label-match.js';
import {isLabelQrToken,labelQrSourceTag,parseLabelQrToken} from './label-qr-token.js';
import {partLabelFormats} from './part-label-format.js';
import {parseProductionQr,productionQrMatches} from './production-qr.js';
const $=id=>document.getElementById(id);

let scanner;
export function getLabelScanner(options){
  scanner??=new LabelScanner();
  if(options)Object.assign(scanner,options);
  return scanner;
}

export class LabelScanner {
  constructor(options={}) {
    Object.assign(this,options);
    this.parts=[];this.matches=[];this.generation=0;this.request=0;
    const dialog=document.createElement('dialog');
    dialog.id='label-dialog';dialog.className='app-dialog label-dialog';
    dialog.setAttribute('aria-labelledby','label-title');
    dialog.innerHTML=`<header class="label-heading"><h2 id="label-title">Найти деталь по бирке</h2><button id="label-close" class="button secondary" type="button">Закрыть</button></header>
      <p id="label-model-intro">Отсканируйте QR-код детали МЕБЕЛЬ VIEW или код с позицией или наименованием из БАЗИСа.</p>
      <p id="label-library-intro" hidden>Отсканируйте бирку с номером заказа и позицией или обозначением детали.</p>
      <div id="label-camera" class="label-camera" hidden><video id="label-video" autoplay muted playsinline aria-label="Камера для сканирования бирки"></video><span class="label-frame" aria-hidden="true"></span></div>
      <p id="label-status" class="label-status" role="status" aria-live="polite">Камера включается только для сканирования.</p>
      <div class="label-actions"><button id="label-camera-start" type="button" class="button">Включить камеру</button><label class="button secondary label-photo">Выбрать фото бирки<input id="label-photo" type="file" accept="image/*"></label></div>
      <details class="label-manual"><summary id="label-manual-title">Ввести позицию или наименование вручную</summary><form id="label-form"><label id="label-manual-field" for="label-name">Позиция или наименование как в БАЗИСе</label><div class="label-actions"><input id="label-name" maxlength="512" autocomplete="off" required><button class="button secondary" type="submit">Найти</button></div></form></details>
      <div id="label-projects" class="label-actions" hidden></div>
      <details id="label-pdf" class="label-pdf" hidden>
        <summary>Бирки для всей модели</summary>
        <form id="label-pdf-form">
          <label class="label-pdf-layout">Вид наклейки<select id="label-pdf-layout"><option value="full">Бирка со схемой и QR-кодом</option><option value="qr">Только QR-код</option></select></label>
          <p>По одной наклейке на деталь. Чтобы найти деталь в 3D, сканируйте код в открытой модели.</p>
          <div class="label-pdf-size">
            <label>Ширина, мм<input id="label-pdf-width" type="number" min="40" max="150" step="any" value="70" inputmode="decimal" required></label>
            <label>Высота, мм<input id="label-pdf-height" type="number" min="30" max="150" step="any" value="50" inputmode="decimal" required></label>
          </div>
          <div class="label-actions"><button id="label-pdf-generate" class="button primary" type="submit">Сформировать PDF</button><a id="label-pdf-download" class="button secondary" hidden>Скачать готовый PDF</a></div>
          <p id="label-pdf-status" class="label-pdf-status" role="status" aria-live="polite"></p>
        </form>
      </details>
      <div class="label-help"><p>Если одной позиции соответствуют несколько деталей, сайт подсветит все совпадения. Можно выбрать нужную деталь из списка.</p><a id="label-guide" class="button secondary" href="./guide.html#labels" target="_blank" rel="noopener">Как сделать QR в БАЗИСе<span class="sr-only"> (в новой вкладке)</span><span aria-hidden="true"> ↗</span></a></div>
      <p class="label-privacy">Камера и фото обрабатываются на вашем устройстве. <a id="label-settings-link" href="./account.html#production-qr" hidden>Настроить формат QR</a></p>`;
    document.body.append(dialog);this.dialog=dialog;this.video=$('label-video');this.projectChoices=$('label-projects');
    this.canvas=document.createElement('canvas');this.context=this.canvas.getContext('2d',{willReadFrequently:true});
    const card=document.createElement('section');card.id='label-result';card.className='label-result';card.hidden=true;
    card.setAttribute('aria-label','Деталь с бирки');
    card.innerHTML=`<details id="label-result-details" open><summary><strong id="label-result-name"></strong><span>Действия с деталью</span></summary><p id="label-result-count" role="status"></p><label id="label-choice-label" for="label-choice" hidden>Выбрать совпадение</label><select id="label-choice" hidden></select><div class="label-actions"><button id="label-focus" type="button" class="button secondary">Приблизить</button><button id="label-drawing" type="button" class="button secondary">Чертёж</button><button id="label-again" type="button" class="button secondary">Ещё бирка</button></div></details><button id="label-clear" type="button" class="icon-button" aria-label="Снять подсветку детали">×</button>`;
    $('viewport').append(card);
    $('label-scan-open').onclick=()=>this.open();$('label-again').onclick=()=>this.open();
    $('label-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{this.stop();this.cancelPdf();});
    $('label-camera-start').onclick=()=>this.startCamera();
    $('label-guide').onclick=()=>{this.stop();this.status('Сканирование приостановлено. После чтения инструкции нажмите «Включить камеру», чтобы продолжить.');};
    $('label-photo').onchange=()=>this.readPhoto($('label-photo').files?.[0]);
    $('label-form').onsubmit=event=>{event.preventDefault();this.acceptCodes([$('label-name').value],true);};
    $('label-pdf-form').onsubmit=event=>{event.preventDefault();this.generatePdf();};
    let layout='full';
    const sizes=Object.fromEntries(Object.entries(partLabelFormats).map(([key,format])=>[key,[format.width,format.height]]));
    $('label-pdf-layout').onchange=()=>{
      const width=$('label-pdf-width'),height=$('label-pdf-height');
      sizes[layout]=[width.value,height.value];
      layout=$('label-pdf-layout').value;
      const format=partLabelFormats[layout];
      width.min=format.minWidth;height.min=format.minHeight;
      [width.value,height.value]=sizes[layout];
      this.clearPdfDownload();$('label-pdf-status').textContent='';
    };
    for(const id of ['label-pdf-width','label-pdf-height'])$(id).oninput=()=>{this.clearPdfDownload();$('label-pdf-status').textContent='';};
    $('label-clear').onclick=()=>this.clear();
    $('label-choice').onchange=()=>this.choose();
    $('label-focus').onclick=()=>this.onFocus?.(this.selected());
    $('label-drawing').onclick=()=>{const parts=this.selected();if(parts.length===1)this.onDrawing?.(parts[0]);};
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open){this.stop();this.status('Сканирование приостановлено. Нажмите «Включить камеру», чтобы продолжить.');}});
    window.addEventListener('pagehide',()=>{this.stop();this.cancelPdf();});
    window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();this.stop();});
  }
  setParts(parts,{title='',exportParts,getSourceSha256}={}) {
    this.reset();
    this.parts=parts;
    this.exportParts=exportParts;
    this.getSourceSha256=getSourceSha256;
    this.pdfTitle=String(title??'');
    $('label-pdf').hidden=!exportParts;
    $('label-scan-open').disabled=!parts.length;
  }
  open(library=false) {
    if(!library&&!this.parts.length)return;
    this.libraryMode=library;
    if(!library)this.beforeOpen?.();
    this.stop();
    $('label-model-intro').hidden=library;$('label-library-intro').hidden=!library;
    $('label-settings-link').hidden=!this.signedIn;
    $('label-pdf').hidden=library||!this.exportParts;
    $('label-guide').hidden=library;
    $('label-manual-title').textContent=library?'Ввести текст из QR вручную':'Ввести позицию или наименование вручную';
    $('label-manual-field').textContent=library?'Текст из QR':'Позиция или наименование как в БАЗИСе';
    $('label-name').value='';
    this.status(library&&!this.productionFormat?.enabled?'Сначала настройте формат QR в личном кабинете.':'Камера включается только для сканирования.');
    this.dialog.showModal();
  }
  status(text) {if($('label-status').textContent!==text)$('label-status').textContent=text;}
  stop() {
    ++this.generation;clearTimeout(this.timer);this.timer=null;
    this.lookup?.abort();this.lookup=null;
    if(this.projectChoices){this.projectChoices.replaceChildren();this.projectChoices.hidden=true;}
    this.stream?.getTracks().forEach(track=>track.stop());this.stream=null;
    this.video.pause();this.video.srcObject=null;$('label-camera').hidden=true;
    this.worker?.terminate();this.worker=null;clearTimeout(this.decodeTimer);this.pending?.reject(new Error('cancelled'));this.pending=null;
    $('label-camera-start').disabled=false;$('label-photo').disabled=false;
  }

  async generatePdf() {
    if(!this.exportParts||this.pdfJob||!this.dialog.open)return;
    const layout=$('label-pdf-layout').value;
    const {minWidth,minHeight}=partLabelFormats[layout];
    const widthMm=$('label-pdf-width').valueAsNumber;
    const heightMm=$('label-pdf-height').valueAsNumber;
    if(!Number.isFinite(widthMm)||widthMm<minWidth||widthMm>150||
       !Number.isFinite(heightMm)||heightMm<minHeight||heightMm>150){
      $('label-pdf-status').textContent=`Укажите ширину от ${minWidth} до 150 мм и высоту от ${minHeight} до 150 мм.`;
      return;
    }

    this.stop();
    this.status('Камера приостановлена. Чтобы продолжить сканирование, включите её.');
    this.clearPdfDownload();
    const job=new AbortController();
    this.pdfJob=job;
    this.setPdfBusy(true);
    const status=$('label-pdf-status');
    status.textContent='Готовим список деталей…';

    try {
      const {createPartLabelPdf}=await import('./part-label-pdf.js');
      if(job.signal.aborted)return;
      const parts=await this.exportParts();
      if(job.signal.aborted)return;
      if(!parts.length){
        status.textContent='В этой модели нет деталей для печати.';
        return;
      }
      const sourceSha256=await this.getSourceSha256?.();
      if(job.signal.aborted)return;
      if(!labelQrSourceTag(sourceSha256))throw new Error('Не удалось получить данные открытой модели для бирок.');
      status.textContent=`Формируем PDF для ${parts.length} деталей…`;
      const blob=await createPartLabelPdf(parts,{
        layout,widthMm,heightMm,sourceSha256,signal:job.signal,productionQr:this.printQr,
        onProgress:(done,total)=>{
          if(job.signal.aborted)return;
          status.textContent=typeof done==='string'?done:`Готово ${done} из ${total} бирок…`;
        },
      });
      if(job.signal.aborted)return;
      this.pdfUrl=URL.createObjectURL(blob);
      const link=$('label-pdf-download');
      const title=this.pdfTitle.replace(/[\\/:*?"<>|\u0000-\u001f]/gu,' ').trim().slice(0,100);
      link.href=this.pdfUrl;
      link.download=layout==='qr'?(title?`${title} — QR-наклейки.pdf`:'QR-наклейки.pdf')
        :(title?`${title} — бирки.pdf`:'Бирки деталей.pdf');
      link.hidden=false;
      status.textContent='PDF готов. Печатайте в масштабе 100%.';
      link.click();
    }catch(error){
      if(!job.signal.aborted)status.textContent=error.message||'Не удалось сформировать PDF. Попробуйте ещё раз.';
    }finally{
      if(this.pdfJob===job){
        this.pdfJob=null;
        this.setPdfBusy(false);
      }
    }
  }
  setPdfBusy(busy) {
    $('label-pdf-form').setAttribute('aria-busy',String(busy));
    $('label-pdf-generate').disabled=busy;
    $('label-pdf-layout').disabled=busy;
    $('label-pdf-width').disabled=busy;
    $('label-pdf-height').disabled=busy;
  }
  clearPdfDownload() {
    if(this.pdfUrl){
      const url=this.pdfUrl;
      setTimeout(()=>URL.revokeObjectURL(url),10000);
      this.pdfUrl=null;
    }
    const link=$('label-pdf-download');
    link.hidden=true;
    link.removeAttribute('href');
  }
  cancelPdf() {
    this.pdfJob?.abort();
    this.pdfJob=null;
    this.setPdfBusy(false);
    this.clearPdfDownload();
    $('label-pdf-status').textContent='';
  }
  async startCamera() {
    this.stop();const generation=this.generation;
    if(!isSecureContext||!navigator.mediaDevices?.getUserMedia){this.status('Камера недоступна в этом браузере. Откройте сайт по HTTPS в Safari или Chrome либо выберите фото бирки.');return;}
    $('label-camera-start').disabled=true;this.status('Разрешите доступ к камере…');
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
      if(generation!==this.generation||!this.dialog.open){stream.getTracks().forEach(track=>track.stop());return;}
      this.stream=stream;this.video.srcObject=stream;$('label-camera').hidden=false;await this.video.play();
      if(generation!==this.generation)return;
      this.status('Наведите камеру на код детали. В кадре должен быть виден весь код.');this.tick(generation);
    } catch(error) {
      if(generation!==this.generation)return;
      this.stop();this.status(error.name==='NotAllowedError'?'Доступ к камере не разрешён. Разрешите его в настройках браузера или выберите фото бирки.':error.name==='NotFoundError'?'Камера не найдена. Выберите фото бирки или введите позицию или наименование.':'Не удалось включить камеру. Закройте другие приложения с камерой и повторите попытку либо выберите фото.');
    }
  }
  decode(image) {
    if(!this.worker) {
      this.worker=new Worker(new URL('./vendor/label-worker.js',import.meta.url),{type:'module'});
      this.worker.onmessage=({data})=>{if(this.pending?.id!==data.id)return;clearTimeout(this.decodeTimer);const pending=this.pending;this.pending=null;data.error?pending.reject(new Error(data.error)):pending.resolve(data.texts);};
      this.worker.onerror=()=>{clearTimeout(this.decodeTimer);this.pending?.reject(new Error('Не удалось загрузить сканер. Проверьте соединение или введите позицию или наименование вручную.'));this.pending=null;};
    }
    return new Promise((resolve,reject)=>{const id=++this.request;this.pending={id,resolve,reject};this.decodeTimer=setTimeout(()=>{this.worker?.terminate();this.worker=null;this.pending=null;reject(new Error('Сканер не успел загрузиться. Проверьте соединение или введите позицию или наименование вручную.'));},20000);this.worker.postMessage({id,image},[image.data.buffer]);});
  }
  pixels(source,width,height,max=1280) {
    const ratio=Math.min(1,max/Math.max(width,height));this.canvas.width=Math.max(1,Math.round(width*ratio));this.canvas.height=Math.max(1,Math.round(height*ratio));
    this.context.drawImage(source,0,0,this.canvas.width,this.canvas.height);
    return this.context.getImageData(0,0,this.canvas.width,this.canvas.height);
  }
  async tick(generation) {
    if(generation!==this.generation||!this.dialog.open)return;
    try {
      if(this.video.readyState>=2&&this.video.videoWidth) {
        const texts=await this.decode(this.pixels(this.video,this.video.videoWidth,this.video.videoHeight));
        if(generation!==this.generation)return;
        if(texts.length&&await this.acceptCodes(texts))return;
        if(generation!==this.generation)return;
      }
    } catch(error) {if(generation===this.generation){this.stop();this.status(error.message);}return;}
    this.timer=setTimeout(()=>this.tick(generation),300);
  }
  async readPhoto(file) {
    if(!file)return;this.stop();const generation=this.generation;$('label-photo').value='';
    if(file.size>20*1024*1024){this.status('Выберите фото размером до 20 МБ.');return;}
    $('label-photo').disabled=true;this.status('Читаем QR или штрихкод на фотографии…');
    const url=URL.createObjectURL(file),image=new Image();
    try {
      image.src=url;await image.decode();if(generation!==this.generation)return;
      const texts=await this.decode(this.pixels(image,image.naturalWidth,image.naturalHeight,2400));
      if(generation!==this.generation)return;
      if(!texts.length)this.status('QR или штрихкод не распознан. Сфотографируйте бирку ближе, без бликов, целиком с белыми полями.');
      else await this.acceptCodes(texts,true);
    } catch(error) {if(generation===this.generation)this.status(error.message==='EncodingError'?'Не удалось открыть фото. Выберите изображение JPEG или PNG.':'Не удалось прочитать фото. Попробуйте JPEG или PNG либо введите позицию или наименование.');}
    finally {URL.revokeObjectURL(url);if(generation===this.generation)$('label-photo').disabled=false;}
  }

  async acceptCodes(texts,manual=false) {
    const hasToken=texts.some(isLabelQrToken);
    if(!hasToken){
      const target=texts.map(text=>parseProductionQr(text,this.productionFormat)).find(Boolean);
      if(target){
        if(!this.libraryMode&&this.modelOrder===target.order&&this.showProductionPart(target))return true;
        return this.findProjects(target);
      }
      if(!this.libraryMode)return this.accept(texts,manual);
    }
    if(this.libraryMode){
      this.status(!this.productionFormat?.enabled?'Сначала настройте формат QR в личном кабинете.':hasToken
        ?'Эта бирка МЕБЕЛЬ VIEW ищет деталь в открытой модели.'
        :'Код не подходит под сохранённый формат QR.');
      return false;
    }
    const generation=this.generation;
    const tokens=texts.map(parseLabelQrToken).filter(Boolean);
    if(!tokens.length){
      this.status('QR с бирки повреждён. Попробуйте сфотографировать или отсканировать его ещё раз.');
      return false;
    }

    let sourceTag;
    try {
      sourceTag=labelQrSourceTag(await this.getSourceSha256?.());
    }catch{
      if(generation===this.generation)this.status('Не удалось сверить QR с открытой моделью.');
      return false;
    }
    if(generation!==this.generation||!this.dialog.open)return false;
    if(!sourceTag){
      this.status('Не удалось сверить QR с открытой моделью.');
      return false;
    }

    const keys=new Set(tokens.filter(token=>token.sourceTag===sourceTag).map(token=>token.partKey));
    if(!keys.size){
      this.status('Бирка относится к другой модели или её версии. Откройте модель, для которой напечатана бирка.');
      return false;
    }
    const matches=this.parts.filter(part=>keys.has(part.userData?.analysisKey));
    if(!matches.length){
      this.status('Позиция с бирки не найдена в открытой модели.');
      return false;
    }
    return this.showMatches(matches);
  }

  showProductionPart(target){
    const matches=productionQrMatches(target,this.parts);
    return matches.length?this.showMatches(matches):false;
  }
  async findProjects(target){
    if(!this.lookupProductionOrder)return false;
    this.stop();
    const control=new AbortController();this.lookup=control;
    this.status('Ищем заказ в библиотеке…');
    try{
      const models=await this.lookupProductionOrder(target.order,control.signal);
      if(control.signal.aborted||!this.dialog.open)return false;
      const open=model=>{
        this.status('Открываем модель и ищем деталь…');
        this.openProductionModel(model.id,target);
      };
      if(models.length===1){open(models[0]);return true;}
      if(!models.length){this.status('Заказ с таким номером в библиотеке не найден.');return false;}
      this.status('У заказа несколько моделей. Выберите нужную.');
      const choices=this.projectChoices,select=document.createElement('select'),button=document.createElement('button');
      select.setAttribute('aria-label','Модель заказа');
      for(const [i,model] of models.entries())select.add(new Option([...new Set([model.title,model.filename,model.ownerName].filter(Boolean))].join(' · '),String(i)));
      button.type='button';button.className='button primary';button.textContent='Открыть модель';button.onclick=()=>open(models[Number(select.value)]);
      choices.replaceChildren(select,button);choices.hidden=false;select.focus();
      return true;
    }catch(error){
      if(!control.signal.aborted)this.status(error.message);
      return false;
    }finally{
      if(this.lookup===control)this.lookup=null;
    }
  }
  accept(texts,manual=false) {
    const result=matchLabelNames(texts,this.parts);
    if(result.status==='ignored'){this.status('Нужен QR или штрихкод с позицией или наименованием детали из БАЗИСа.');return false;}
    if(result.status==='not-found'){this.status(`Деталь «${result.names.slice(0,3).join('», «')}» не найдена. Проверьте, что открыта та же версия модели, по которой напечатали бирку.${manual?'':' Продолжаем сканирование.'}`);return false;}
    return this.showMatches(result.matches);
  }
  showMatches(matches) {
    this.matches=matches;this.stop();if(this.dialog.open)this.dialog.close();
    const select=$('label-choice');select.replaceChildren();
    if(this.matches.length>1){const option=new Option(`Все совпадения (${this.matches.length})`,'all');select.add(option);}
    this.matches.forEach((part,index)=>{
      const size=(part.userData?.drawing??part.userData?.partSummary)?.dimensions;const block=part.parent?.name;
      const position=part.userData?.bazisPosition;
      const identity=position?`Поз. ${position}`:`ID ${part.userData?.objectId??index+1}`;
      select.add(new Option(`${identity} · ${part.name}${block?` · ${block}`:''}${Array.isArray(size)?` · ${size.map(Math.round).join(' × ')} мм`:''}`,String(index)));
    });
    select.value=this.matches.length>1?'all':'0';$('label-result-details').open=!matchMedia('(max-width:760px)').matches;this.choose();
    if(matchMedia('(max-width:900px)').matches)$('viewport').scrollIntoView({block:'start',behavior:'instant'});
    return true;
  }
  selected() {const value=$('label-choice').value;return value==='all'?this.matches:this.matches.slice(Number(value),Number(value)+1);}
  choose() {
    const parts=this.selected();this.onSelect?.(parts);
    $('label-result').hidden=!parts.length;
    $('label-result-name').textContent=[...new Set(parts.map(part=>part.userData?.bazisPosition?`Поз. ${part.userData.bazisPosition} · ${part.name}`:part.name))].join(', ')+(parts.length>1?` (${parts.length})`:'');
    $('label-result-count').textContent=this.matches.length>1?`Совпадений: ${this.matches.length}. Подсвечено: ${parts.length}. Выберите нужную деталь из списка.`:'Деталь подсвечена оранжевым и видна сквозь мебель.';
    $('label-choice').hidden=$('label-choice-label').hidden=this.matches.length<2;
    $('label-drawing').disabled=parts.length!==1||!parts[0].userData?.drawing;
  }
  clear() {this.matches=[];$('label-result').hidden=true;this.onClear?.();}
  reset() {
    this.stop();this.cancelPdf();
    if(this.dialog.open)this.dialog.close();
    this.parts=[];this.exportParts=null;this.getSourceSha256=null;this.clear();
    $('label-pdf').hidden=true;
    $('label-scan-open').disabled=true;
  }
}
