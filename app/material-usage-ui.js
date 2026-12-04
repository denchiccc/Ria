import {getLanguage} from './site-locale.js';
import {documentUnit} from './document-locale.js';
import {documentFileName} from './document-archive.js';

const currencies=['RUB','BYN','KZT','UZS','KGS','EUR','USD'];
const words=(ru,en)=>getLanguage()==='en'?en:ru;
const numberFormat=digits=>new Intl.NumberFormat(getLanguage()==='en'?'en-GB':'ru-RU',{maximumFractionDigits:digits});
let current=null;

function element(tag,text,className){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(className)node.className=className;
  return node;
}
function button(text,action,primary=false){
  const node=element('button',text,primary?'button primary':'button secondary');
  node.type='button';
  node.onclick=action;
  return node;
}
function priceAmount(quantity,price){return Math.round((quantity*price+Number.EPSILON)*100)/100;}
function readPrices(key){
  try{
    const entry=JSON.parse(localStorage.getItem(key));
    return entry&&typeof entry==='object'&&!Array.isArray(entry)?entry:{};
  }catch{return {};}
}
function loadStyles(){
  if(!document.querySelector('link[data-material-usage-css]')){
    const link=element('link');
    link.rel='stylesheet';
    link.href=new URL('./material-usage.css',import.meta.url).href;
    link.dataset.materialUsageCss='';
    document.head.append(link);
  }
}

function usageGroups(usage,formats){
  const number=numberFormat(3),area=numberFormat(2),mm=words('мм','mm');
  const rows=[];
  for(const sheet of usage.sheets){
    const facts=[words('Деталей','Parts')+' '+number.format(sheet.partCount),area.format(sheet.areaM2)+' '+words('м²','m²')];
    if(sheet.thickness>0)facts.unshift(number.format(sheet.thickness)+' '+mm);
    if(sheet.status==='partial')facts.push(words('Размещено','Placed')+' '+sheet.placedCount+' / '+sheet.partCount);
    if(sheet.status==='excluded')facts.push(words('Материал выключен в раскрое','Material disabled in the cutting plan'));
    if(sheet.status==='missing'){
      facts.push(sheet.allowNewSheets!==false&&!(sheet.length>0&&sheet.width>0)
        ?words('Для расчёта укажите формат листа','Set the sheet size to calculate the quantity')
        :words('Проверьте параметры в раскрое','Check the cutting plan settings'));
    }
    for(const [index,stock] of (sheet.stocks.length?sheet.stocks:[null]).entries()){
      const details=index===0?[...facts]:[];
      let unit=words('лист.','sheets');
      if(stock){
        details.unshift(number.format(stock.length)+' × '+number.format(stock.width)+' '+mm);
        if(stock.kind==='warehouse')details.push(words('Лист со склада','Sheet from inventory'));
        if(stock.kind==='remnant'){
          unit=words('шт.','pcs');
          details.push(words('Остаток со склада','Offcut from inventory'));
        }
      }
      rows.push({key:'sheet:'+ (stock?.key??sheet.key),name:sheet.name,detail:details.join(' · '),quantity:stock?.quantity??null,unit,
        priceable:sheet.status==='complete'&&stock?.kind==='purchase',
        formatKey:index===0&&sheet.allowNewSheets!==false&&(Object.hasOwn(formats,sheet.key)||['missing','partial'].includes(sheet.status))?sheet.key:null,
        format:sheet});
    }
  }
  const groups=[{name:words('Листовые материалы','Sheet materials'),rows}];
  if(usage.edges.length){
    const rows=usage.edges.map(edge=>{
      const details=[edge.code];
      if(edge.width>0&&edge.thickness>0)details.push(number.format(edge.width)+' × '+number.format(edge.thickness)+' '+mm);
      if(edge.cleanMetres!==edge.quantity||edge.partial)details.push(words('По деталям','Net length')+' '+number.format(edge.cleanMetres)+' '+words('м','m'));
      if(edge.partial)details.push(words('Часть участков не измерена','Some lengths could not be measured'));
      else if(edge.approximate)details.push(words('Приблизительный метраж','Approximate length'));
      return {key:'edge:'+edge.key,name:edge.name,detail:details.filter(Boolean).join(' · '),quantity:edge.partial&&!edge.quantity?null:edge.quantity,
        unit:documentUnit(edge.unit),priceable:!edge.partial};
    });
    groups.push({name:words('Кромка','Edge banding'),rows});
  }
  if(usage.hardware.length){
    const rows=usage.hardware.map(item=>({key:'hardware:'+item.key,name:item.name,detail:item.code,quantity:item.quantity,unit:documentUnit(item.unit),priceable:true}));
    groups.push({name:words('Фурнитура и крепёж','Hardware and fasteners'),rows});
  }
  return groups.filter(group=>group.rows.length);
}

export function closeMaterialUsage(){current?.close();}

export function openMaterialUsage({title,modelKey,loadUsage,onCalculate}){
  closeMaterialUsage();
  loadStyles();
  const dialog=element('dialog',null,'material-usage-dialog');
  current=dialog;
  const heading=words('Расход материалов','Material usage');
  dialog.setAttribute('aria-labelledby','material-usage-title');
  const header=element('header',null,'mu-header'),text=element('div');
  const h2=element('h2',heading);
  h2.id='material-usage-title';
  text.append(h2,element('p',title,'mu-project'));
  header.append(text,button(words('Закрыть','Close'),()=>dialog.close()));
  const content=element('div',null,'mu-content');
  dialog.append(header,content);
  document.body.append(dialog);

  const storageKey=modelKey?'mv-material-prices:v1:'+modelKey:null;
  const preferences=storageKey?readPrices(storageKey):{};
  let currency=currencies.includes(preferences.currency)?preferences.currency:'RUB';
  const saved=preferences.prices&&typeof preferences.prices==='object'?preferences.prices:{};
  function prices(){
    if(!saved[currency]||typeof saved[currency]!=='object'||Array.isArray(saved[currency]))saved[currency]=Object.create(null);
    return saved[currency];
  }
  function save(){
    if(storageKey)try{localStorage.setItem(storageKey,JSON.stringify({currency,prices:saved}));}catch{/* Private browsing or exhausted storage. */}
  }
  const formats=Object.create(null);
  let controller=null;
  dialog.addEventListener('close',()=>{
    controller?.abort();
    if(current===dialog)current=null;
    dialog.remove();
  },{once:true});
  dialog.showModal();

  async function load(){
    controller?.abort();
    const attempt=new AbortController();
    controller=attempt;
    content.setAttribute('aria-busy','true');
    const status=element('p',words('Считаем расход материалов…','Calculating material usage…'),'mu-status');
    status.setAttribute('role','status');
    content.replaceChildren(status);
    try{
      // Give the loading state one painted frame before a large cutting calculation.
      await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      if(attempt.signal.aborted||!dialog.open)return;
      const result=await loadUsage(attempt.signal,formats);
      if(!attempt.signal.aborted&&dialog.open)render(result);
    }catch(error){
      if(attempt.signal.aborted||!dialog.open)return;
      status.textContent=error?.message||words('Не удалось рассчитать расход материалов.','Could not calculate material usage.');
      content.append(button(words('Повторить','Retry'),load));
    }finally{
      if(controller===attempt)content.removeAttribute('aria-busy');
    }
  }

  function formatForm(key,sheet){
    const details=element('details',null,'mu-format');
    details.append(element('summary',words('Задать формат листа','Set sheet size')));
    const form=element('form');
    function dimension(keyName,caption){
      const label=element('label',caption),input=element('input');
      input.type='number';input.inputMode='decimal';input.min='0.000001';input.max='100000';input.step='any';input.required=true;
      input.value=formats[key]?.[keyName]??sheet[keyName]??'';
      label.append(input);form.append(label);
      return input;
    }
    const length=dimension('length',words('Длина, мм','Length, mm'));
    const width=dimension('width',words('Ширина, мм','Width, mm'));
    const calculate=element('button',words('Рассчитать','Calculate'),'button secondary');
    calculate.type='submit';form.append(calculate);
    form.onsubmit=event=>{
      event.preventDefault();
      if(!form.reportValidity())return;
      formats[key]={length:length.valueAsNumber,width:width.valueAsNumber};
      void load();
    };
    details.append(form);
    return details;
  }

  function render(usage){
    const groups=usageGroups(usage,formats),number=numberFormat(3),money=numberFormat(2);
    const totalLabel=words('Итого по указанным ценам','Total of priced items');
    const quantityLabel=words('Количество','Quantity'),priceLabel=words('Цена за ед.','Unit price'),sumLabel=words('Сумма','Amount');
    const source=[];
    if(usage.planSource==='current')source.push(words('По открытым картам','From current cutting maps'));
    if(usage.planSource==='calculated'){
      source.push(words('Расчёт раскроя','Calculated cutting plan'));
      const mm=words('мм','mm');
      if(Number.isFinite(usage.kerf))source.push(words('пропил','kerf')+' '+number.format(usage.kerf)+' '+mm);
      if(Number.isFinite(usage.trim))source.push(words('обрезка','trim')+' '+number.format(usage.trim)+' '+mm);
    }
    if(usage.quantity>1)source.push(words('Изделий','Products')+' '+number.format(usage.quantity));
    const notes=[];
    if(usage.excludedCount)notes.push(words('Деталей вне плитного раскроя','Parts outside sheet cutting')+' — '+number.format(usage.excludedCount));
    if(usage.unmeasuredEdgeCount)notes.push(words('Без полного замера кромки','Without complete edging measurements')+' — '+number.format(usage.unmeasuredEdgeCount));
    content.replaceChildren();
    if(source.length)content.append(element('p',source.join(' · '),'mu-source'));
    if(!groups.length){
      content.append(element('p',words('В модели нет материалов для сводки.','No materials found in this model.')));
      if(notes.length)content.append(element('p',notes.join(' · '),'mu-source'));
      return;
    }
    const toolbar=element('div',null,'mu-toolbar'),label=element('label',words('Валюта','Currency')),select=element('select');
    currencies.forEach(value=>select.add(new Option(value,value,false,value===currency)));
    label.append(select);
    select.onchange=()=>{currency=select.value;save();render(usage);};
    const exportStatus=element('span',null,'mu-source');
    exportStatus.setAttribute('role','status');
    const excel=button(words('Скачать Excel','Download Excel'),async()=>{
      excel.disabled=true;
      try{
        const snapshot={title,heading,currency,source:source.join(' · '),notes,totalLabel,
          groups:groups.map(group=>({...group,rows:group.rows.map(row=>({...row}))})),
          headers:[words('Наименование','Item'),words('Подробности','Details'),quantityLabel,words('Ед.','Unit'),priceLabel,sumLabel]};
        const {materialUsageWorkbook}=await import('./document-order-workbooks.js');
        const blob=await materialUsageWorkbook(snapshot);
        if(!dialog.open)return;
        const url=URL.createObjectURL(blob),link=element('a');
        link.href=url;link.download=documentFileName(title+' — '+heading)+'.xlsx';
        document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
      }catch(error){exportStatus.textContent=error.message;}
      finally{excel.disabled=false;}
    });
    const print=button(words('Печать','Print'),()=>window.print());
    toolbar.append(label,excel,print);
    if(onCalculate&&usage.sheets.some(s=>s.status!=='complete')){
      toolbar.append(button(words('Открыть раскрой','Open cutting plan'),()=>{dialog.close();onCalculate();}));
    }
    toolbar.append(exportStatus);
    content.append(toolbar);
    const table=element('table',null,'mu-table');
    table.setAttribute('aria-label',heading);
    const thead=table.createTHead(),head=thead.insertRow();
    for(const name of [words('Наименование','Item'),quantityLabel,priceLabel+', '+currency,sumLabel+', '+currency]){
      const th=element('th',name);th.scope='col';head.append(th);
    }
    const totals=[];
    const footer=table.createTFoot(),footerRow=footer.insertRow();
    const footerLabel=element('th',totalLabel);footerLabel.scope='row';footerLabel.colSpan=3;
    const footerAmount=element('td');
    footerRow.append(footerLabel,footerAmount);
    function updateTotals(){
      let sum=0,any=false;
      for(const [group,target] of totals){
        const priced=group.rows.filter(row=>row.amount!=null);
        const subtotal=priced.reduce((acc,row)=>acc+Math.round(row.amount*100),0);
        target.textContent=priced.length?money.format(subtotal/100)+' '+currency:'—';
        sum+=subtotal;any||=priced.length>0;
      }
      footerAmount.textContent=any?money.format(sum/100)+' '+currency:'—';
    }
    for(const group of groups){
      const body=table.createTBody(),band=body.insertRow();band.className='mu-band';
      const groupHeading=element('th',group.name);
      groupHeading.scope='rowgroup';groupHeading.colSpan=4;band.append(groupHeading);
      for(const row of group.rows){
        const tr=body.insertRow();tr.className='mu-item';
        const name=element('th',null,'mu-name');name.scope='row';
        name.append(element('span',row.name));
        if(row.detail)name.append(element('small',row.detail));
        if(row.formatKey)name.append(formatForm(row.formatKey,row.format));
        const quantity=element('td',row.quantity==null?'—':number.format(row.quantity)+' '+row.unit,'mu-quantity');
        const priceCell=element('td',null,'mu-price'),amount=element('td',null,'mu-amount');
        quantity.dataset.label=quantityLabel;
        priceCell.dataset.label=priceLabel+', '+currency;
        amount.dataset.label=sumLabel+', '+currency;
        row.price=null;row.amount=null;
        if(row.priceable){
          row.price=Object.hasOwn(prices(),row.key)&&Number.isFinite(prices()[row.key])?prices()[row.key]:null;
          const input=element('input'),printValue=element('span',null,'mu-print-value');
          input.type='number';input.min='0';input.step='0.01';input.inputMode='decimal';input.placeholder='—';
          input.setAttribute('aria-label',priceLabel+', '+currency+' · '+row.name);
          input.value=row.price??'';
          const refresh=()=>{
            row.amount=row.price==null?null:priceAmount(row.quantity,row.price);
            printValue.textContent=row.price==null?'—':money.format(row.price);
            amount.textContent=row.amount==null?'—':money.format(row.amount);
          };
          input.oninput=()=>{
            row.price=input.validity.valid&&Number.isFinite(input.valueAsNumber)?input.valueAsNumber:null;
            if(row.price==null)delete prices()[row.key];else prices()[row.key]=row.price;
            refresh();updateTotals();save();
          };
          priceCell.append(input,printValue);refresh();
        }else{priceCell.textContent='—';amount.textContent='—';}
        tr.append(name,quantity,priceCell,amount);
      }
      const sub=body.insertRow();sub.className='mu-subtotal';
      const cell=element('th',words('По указанным ценам','Priced items'));cell.scope='row';cell.colSpan=3;
      const amount=element('td');
      sub.append(cell,amount);totals.push([group,amount]);
    }
    table.append(footer);
    updateTotals();
    content.append(table);
    if(notes.length)content.append(element('p',notes.join(' · '),'mu-source'));
  }
  void load();
  return dialog;
}
