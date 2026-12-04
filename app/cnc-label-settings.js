import {partLabelFormats,DEFAULT_CUTTING_LABEL_FORMAT,CUTTING_LABEL_LIMITS} from './part-label-format.js';

const storageKey='mebelview.cnc.label-format.v1';
const sizeGroup=content=>content==='qr'?'qr':'full';
const inRange=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max;

export function mountCncLabelSettings(panel,{say,canPrintQr,printer={},onSave}){
  let stored={};
  if(!onSave)try{stored=JSON.parse(localStorage.getItem(storageKey))||{};}catch{}
  const {full,qr}=partLabelFormats;
  const [,maxWidth]=CUTTING_LABEL_LIMITS.width,[,maxHeight]=CUTTING_LABEL_LIMITS.height;
  const [minGap,maxGap]=CUTTING_LABEL_LIMITS.gap;
  const fullWidth=inRange(printer.width,full.minWidth,maxWidth)?printer.width:full.width;
  const fullHeight=inRange(printer.height,full.minHeight,maxHeight)?printer.height:full.height;
  const sizes={};
  for(const [key,format] of Object.entries(partLabelFormats)){
    const previous=stored.sizes?.[key];
    sizes[key]={
      width:inRange(previous?.width,format.minWidth,maxWidth)?previous.width:(key==='qr'?qr.width:fullWidth),
      height:inRange(previous?.height,format.minHeight,maxHeight)?previous.height:(key==='qr'?qr.height:fullHeight)
    };
  }
  panel.innerHTML='<summary>'+say('Настройки бирок','Label settings')+'</summary><div class="cnc-label-fields">'+
    '<label>'+say('Вид наклейки','Label type')+'<select data-cnc="label-content">'+
    '<option value="info-qr">'+say('Схема детали и QR-код','Part diagram and QR code')+'</option>'+
    '<option value="info">'+say('Схема детали без QR-кода','Part diagram without QR code')+'</option>'+
    '<option value="qr">'+say('Только QR-код','QR code only')+'</option></select></label>'+
    '<label>'+say('Ширина, мм','Width, mm')+'<input type="number" data-cnc="label-width" step="any" inputmode="decimal" required></label>'+
    '<label>'+say('Высота, мм','Height, mm')+'<input type="number" data-cnc="label-height" step="any" inputmode="decimal" required></label>'+
    '<label>'+say('Рулон','Label stock')+'<select data-cnc="label-media"><option value="gapped">'+say('Этикетки с зазором','Die-cut labels')+'</option><option value="continuous">'+say('Сплошная лента','Continuous roll')+'</option></select></label>'+
    '<label>'+say('Зазор между бирками, мм','Gap between labels, mm')+'<input type="number" data-cnc="label-gap" step="any" inputmode="decimal" required></label></div>'+
    '<small class="cnc-field-hint" data-label-content-hint></small><small class="cnc-field-hint" data-label-media-hint></small>';
  const control=name=>panel.querySelector('[data-cnc="label-'+name+'"]');
  const content=control('content'),media=control('media'),gap=control('gap'),width=control('width'),height=control('height');
  const preferred=['info','info-qr','qr'].includes(stored.content)?stored.content:(printer.content??'info-qr');
  content.value=canPrintQr?preferred:'info';
  for(const option of content.options)option.disabled=!canPrintQr&&option.value!=='info';
  content.disabled=!canPrintQr;
  media.value=(stored.media??printer.media)==='continuous'?'continuous':'gapped';
  gap.min=minGap;gap.max=maxGap;
  gap.value=inRange(stored.gap,minGap,maxGap)?stored.gap:inRange(printer.gap,minGap,maxGap)?printer.gap:DEFAULT_CUTTING_LABEL_FORMAT.gap;
  width.max=maxWidth;height.max=maxHeight;
  function loadSize(){
    const key=sizeGroup(content.value),format=partLabelFormats[key];
    width.min=format.minWidth;height.min=format.minHeight;
    width.value=sizes[key].width;height.value=sizes[key].height;
  }
  function hints(){
    const hint=panel.querySelector('[data-label-content-hint]');
    const diagram=say('На схеме показаны контур, кромки и присадка детали.','The diagram shows the part outline, edge banding and drilling.');
    const scan=say('Сканируйте QR-код в открытой модели, чтобы найти деталь.','Scan the QR code in the open model to locate the part.');
    hint.textContent=content.value==='qr'?scan:content.value==='info-qr'?diagram+' '+scan:diagram;
    if(!canPrintQr)hint.textContent+=' '+say('Для этой модели QR-код недоступен.','QR codes are unavailable for this model.');
    panel.querySelector('[data-label-media-hint]').textContent=media.value==='continuous'
      ?say('После каждой бирки добавляется заданный зазор.','The specified gap is added after each label.')
      :say('Для готовых этикеток укажите тот же зазор в драйвере принтера.','Set the same gap in the printer driver for die-cut labels.');
  }
  loadSize();hints();
  function save(){
    if(![width,height,gap].every(input=>input.validity.valid))return;
    sizes[sizeGroup(content.value)]={width:width.valueAsNumber,height:height.valueAsNumber};
    if(onSave){
      onSave({content:content.value,width:width.valueAsNumber,height:height.valueAsNumber,media:media.value,gap:gap.valueAsNumber});
    }else try{localStorage.setItem(storageKey,JSON.stringify({content:canPrintQr?content.value:preferred,sizes,media:media.value,gap:gap.valueAsNumber}));}catch{}
  }
  content.onchange=()=>{loadSize();hints();save();};
  media.onchange=()=>{hints();save();};
  for(const input of [width,height,gap])input.oninput=save;
  return ()=>{
    const invalid=[width,height,gap].find(input=>!input.validity.valid);
    if(invalid){panel.open=true;invalid.focus();invalid.reportValidity();return null;}
    return {content:content.value,width:width.valueAsNumber,height:height.valueAsNumber,media:media.value,gap:gap.valueAsNumber};
  };
}
