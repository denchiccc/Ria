import {documentLabel,documentMessage} from './document-locale.js';
import {withRequestTimeout} from './request-abort.js';
import {documentArchive,documentFileName,documentPDFFileName} from './document-archive.js';
import {documentProductionOrderData,productionOrderQuantity} from './document-production-order-data.js';
import {generateProductionDocuments} from './document-production-pages.js';
import {DocumentPages} from './document-pages.js';
import {registerMaterialSections,registerCategoryLabel} from './document-register-groups.js';
import {registerMaterialLines} from './document-register-sheet-stock.js';
import {createCuttingPlan} from './document-cutting-data.js';
import {escapeText as esc,mm} from './drawing-svg.js';
import {dimensionEditScope} from './document-assembly-snap.js';

const sections={
  procurement:{get title(){return documentLabel('Ведомости');},get folder(){return documentLabel('01_Ведомости');}},
  parts:{get title(){return documentLabel('Чертежи деталей');},get folder(){return documentLabel('03_Чертежи');}},
  steps:{get title(){return documentLabel('Пошаговая сборка');},get folder(){return documentLabel('04_Пошаговая сборка');}},
  'assembly-classic':{get title(){return documentLabel('Сборочные чертежи');},get folder(){return documentLabel('06_Сборочные чертежи');}},
  assembly:{get title(){return documentLabel('Общий чертёж');},get folder(){return documentLabel('05_Общий чертёж');}},
};
const clean=value=>String(value??'').trim();
const qty=value=>value===''?NaN:Number(String(value).replace(',','.'));
const pageSize=16;
const tabs={get materials(){return documentLabel('Материалы и фурнитура');},get parts(){return documentLabel('Детали');},get facades(){return documentLabel('Фасады');}};
const fields={
  materials:[['code','Артикул'],['name','Наименование'],['unit','Ед.'],['quantity','На изделие',true],['orderQuantity','К заказу',true],['note','Примечание']],
  parts:[['positionText','Поз.'],['name','Деталь'],['quantity','Количество',true],['notes','Примечание']],
  facades:[['position','Поз.'],['name','Фасад'],['quantity','Количество',true],['milling','Фрезеровка / примечание']],
};

function rows(data,tab){
  const keyed=new Map(),result=[];
  const add=(row,identity,group,display)=>{
    const serial=keyed.get(identity)??0;
    keyed.set(identity,serial+1);
    result.push({key:JSON.stringify([identity,serial]),row,group,display});
  };
  if(tab==='materials')for(const row of data.materials)add(row,JSON.stringify([row.category,row.name,row.code,row.unit,row.variant]),row.category);
  if(tab==='parts')for(const group of data.partMaterials)for(const row of group.rows)add(row,JSON.stringify([group.material,group.thickness,row.numbers,row.partKeys]),group.material,
    [row.blankLength,row.blankWidth,row.thickness].filter(Number.isFinite).map(mm).join(' × '));
  if(tab==='facades')for(const row of data.facades)add(row,JSON.stringify([row.position,row.material,row.length,row.width,row.name]),row.material,
    [row.length,row.width,row.thickness].filter(Number.isFinite).map(mm).join(' × '));
  return result;
}

function registerData(data,edits){
  const changed=(entry,tab)=>{
    const override=edits.get(tab+entry.key)??{},row={...entry.row,...override};
    if(row.excluded)return null;
    if(tab==='materials'&&!override.purchaseEdited&&(Object.hasOwn(override,'quantity')||Object.hasOwn(override,'unit'))){
      row.orderQuantity=productionOrderQuantity(row.quantity*data.productQuantity,row.unit);
    }
    for(const [field,label,number] of fields[tab]){
      if(number&&(!Number.isFinite(row[field])||row[field]<0||row[field]>1e9))throw Error(documentLabel('Проверьте «')+label+documentLabel('» в строке «')+row.name+'».');
    }
    if(!clean(row.name))throw Error(documentLabel('Укажите наименование в каждой включённой строке ведомости.'));
    return row;
  };
  const materials=rows(data,'materials').map(entry=>changed(entry,'materials')).filter(Boolean);
  const parts=rows(data,'parts'),partsByRow=new Map(parts.map(entry=>[entry.row,changed(entry,'parts')]));
  const partMaterials=data.partMaterials.map(group=>({...group,rows:group.rows.map(row=>partsByRow.get(row)).filter(Boolean)}));
  const facades=rows(data,'facades').map(entry=>changed(entry,'facades')).filter(Boolean);
  const originalMaterialRows=rows(data,'materials');
  const hardware=data.hardware.flatMap(row=>{
    const base=originalMaterialRows.find(entry=>entry.row.number===row.number&&entry.row.name===row.name&&entry.row.code===row.code&&entry.row.unit===row.unit);
    if(!base)return [row];
    const adjusted=changed(base,'materials');
    return adjusted?[{...row,name:adjusted.name,code:adjusted.code,unit:adjusted.unit,quantity:adjusted.quantity*data.productQuantity}]:[];
  });
  return {...data,materials,partMaterials,facades,hardware};
}

function materialsPages(report,data){
  const book=new DocumentPages(report);
  const subtitle=[data.title,data.order?documentLabel('Заказ ')+data.order:'',data.productQuantity+documentLabel(' изд.')].filter(Boolean).join(' · ');
  for(const {title,groups} of registerMaterialSections(data.materials)){
    const list=[];
    for(const [category,items] of groups){
      list.push({heading:registerCategoryLabel(category)});
      for(const item of items)for(const [code,name,unit,net,ordered,note] of registerMaterialLines(item)){
        list.push([code,name,unit,net===''?'':mm(net),ordered===''?'':mm(ordered),note]);
      }
    }
    book.table(title,[documentLabel('Артикул'),documentLabel('Наименование'),documentLabel('Ед.'),documentLabel('На изделие'),documentLabel('К заказу'),documentLabel('Примечание')],
      [90,286,45,77,72,216],list,{section:'register-materials',subtitle});
  }
  return book.pages;
}

function facadesPages(report,data){
  if(!data.facades.length)return [];
  const book=new DocumentPages(report);
  book.table(documentLabel('Ведомость фасадов'),[documentLabel('Поз.'),documentLabel('Наименование'),documentLabel('Материал'),documentLabel('Д × Ш, мм'),documentLabel('Кол-во'),documentLabel('Фрезеровка / примечание')],
    [65,155,206,102,52,206],data.facades.map(row=>[row.position,row.name,row.material,mm(row.length)+' × '+mm(row.width),mm(row.quantity),row.milling]),
    {section:'register-facades',subtitle:[data.title,data.order?documentLabel('Заказ ')+data.order:''].filter(Boolean).join(' · ')});
  return book.pages;
}

export class DocumentPackageSession{
  constructor(documents){
    this.docs=documents;
    this.controls=documents.$('package-controls');
    this.editor=documents.$('register-editor');
    this.entries=new Map();
    this.scopes=new Map();
    this.pack=null;
    this.editorTab='materials';
    this.editorPage=0;
    this.query='';
    if(this.controls)this.controls.addEventListener('click',event=>{
      if(event.target.closest('[data-package-download]'))void this.download();
    });
    if(this.controls)this.controls.addEventListener('change',event=>{
      const entry=this.entries.get(event.target.dataset.packageInclude);
      if(!entry)return;
      entry.included=event.target.checked;
      this.controls.querySelector('[data-package-download]').disabled=this.docs.busy||!this.readyEntries().length;
    });
    if(this.editor){
      this.editor.addEventListener('click',event=>this.editorClick(event));
      this.editor.addEventListener('change',event=>this.editorChange(event));
      this.editor.addEventListener('input',event=>{
        if(event.target.matches('[data-register-search]')){
          this.query=event.target.value;
          this.editorPage=0;
          this.renderEditorRows();
        }
      });
    }
  }

  snapshot(){return {entries:this.entries,scopes:this.scopes};}

  reset(saved){
    this.entries=new Map([...(saved?.entries??[])].filter(([pack])=>Object.hasOwn(sections,pack)));
    this.scopes=saved?.scopes??new Map();
    this.pack=null;
    this.register=null;
    this.pendingPreview=null;
    this.editorTab='materials';
    this.editorPage=0;
    this.query='';
    this.render();
  }

  invalidate(pack){
    if(pack)this.entries.delete(pack);
    else this.entries.clear();
    this.render();
  }

  activate(pack){
    this.pack=pack;
    this.render();
    this.restore(pack);
    if(pack==='procurement')this.refreshRegister();
    else if(this.editor)this.editor.hidden=true;
  }

  record(pack,{files,workbookData}){
    if(!sections[pack]||!files?.length)return;
    this.entries.set(pack,{files,workbookData,included:this.entries.get(pack)?.included??true});
    this.render();
  }

  remember(outputs){
    const entry=this.entries.get(this.docs.pack());
    if(entry)entry.outputs=outputs.slice();
  }

  clearDrawingOutputs(){
    for(const entry of this.entries.values())if(entry.files.some(file=>file.pages.some(dimensionEditScope)))delete entry.outputs;
    this.render();
  }

  canExport(entry){
    return !!entry&&(!!entry.workbookData||entry.files.some(file=>file.attachments?.length||
      file.includePDFInArchive!==false&&this.docs.selectedDocumentPages(file).length));
  }

  readyEntries(){
    return [...this.entries].filter(([,entry])=>entry.included&&this.canExport(entry));
  }

  restore(pack){
    const entry=this.entries.get(pack),docs=this.docs;
    if(!entry)return;
    docs.assemblyEditor.prepare(entry.files,docs.assemblyEditKey());
    docs.files=entry.files;
    docs.workbookData=entry.workbookData;
    docs.$('file').innerHTML=entry.files.map((file,index)=>`<option value="${index}">${esc(file.title)} · ${file.pages.length} л.</option>`).join('');
    docs.$('file-field').hidden=entry.files.length<2;
    docs.selectFile(0);
    docs.$('body').hidden=false;
    docs.$('pdf').textContent=entry.files.length>1||entry.workbookData||entry.files.some(file=>file.attachments?.length)?'Скачать раздел':'Скачать PDF';
    docs.$('status').textContent='Раздел готов к скачиванию.';
  }

  render(){
    if(!this.controls)return;
    const docs=this.docs;
    this.controls.hidden=!sections[this.pack];
    if(this.controls.hidden)return;
    const menuOpen=this.controls.querySelector('.documents-package-summary')?.open;
    const selected=this.readyEntries().length;
    this.controls.innerHTML=`<details class="documents-package-summary" ${menuOpen?'open':''}><summary><span>Архив комплекта</span><span>${this.entries.size} из ${Object.keys(sections).length} готово</span></summary>
      <div class="documents-package-checks">${Object.entries(sections).map(([key,section])=>{
        const entry=this.entries.get(key);
        const available=this.canExport(entry);
        return `<label><input type="checkbox" data-package-include="${key}" ${entry?.included&&available?'checked':''} ${!available||docs.busy?'disabled':''}><span>${section.title}</span><small>${available?'Готово':entry?'Листы не выбраны':'Нужно сформировать'}</small></label>`;
      }).join('')}</div></details><button type="button" class="button secondary" data-package-download ${!selected||docs.busy?'disabled':''}>Скачать ZIP комплекта</button>`;
  }

  async download(){
    const docs=this.docs,ready=this.readyEntries();
    if(docs.busy||!ready.length)return;
    const generation=docs.generation,source=docs.source,cancelled=()=>generation!==docs.generation||!docs.dialog.open;
    docs.controls(true);
    docs.$('error').hidden=true;
    this.render();
    try{
      const {documentPDF}=await import('./document-pdf.js');
      const {documentOrderWorkbooks}=await import('./document-order-workbooks.js');
      const {documentCoverFile}=await import('./document-cover.js');
      docs.$('status').textContent=documentLabel('Готовим титульный лист…');
      const cover=await documentCoverFile(docs.optionsReport,docs.coverSettings(),{cancelled});
      if(cancelled()||!cover)return;
      const outputs=[cover];
      for(const [pack,entry] of ready){
        if(!entry.outputs){
          docs.assemblyEditor.prepare(entry.files,docs.assemblyEditKey());
          const files=[];
          for(const file of entry.files){
            if(file.includePDFInArchive===false)continue;
            const pages=docs.selectedDocumentPages(file);
            if(!pages.length)continue;
            docs.$('status').textContent=documentLabel('Готовим ')+file.title.toLocaleLowerCase('ru')+'…';
            const name=file.archivePath?.split('/').at(-1)??documentPDFFileName(source.title,file.title);
            const blob=await documentPDF(pages,source.title+' · '+file.title,{cancelled});
            if(cancelled())return;
            files.push({name,blob,title:file.title,archivePath:file.archivePath});
          }
          files.push(...entry.files.flatMap(file=>file.attachments??[]));
          if(entry.workbookData)files.push(...await documentOrderWorkbooks(entry.workbookData,{cancelled}));
          if(cancelled())return;
          entry.outputs=files;
        }
        outputs.push(...entry.outputs.map(file=>({...file,archivePath:file.archivePath??sections[pack].folder+'/'+file.name})));
      }
      docs.$('status').textContent=documentLabel('Упаковываем комплект…');
      const blob=await documentArchive(outputs,{paths:true,cancelled});
      if(cancelled())return;
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=documentFileName(source.title+documentLabel('-комплект-документов'))+'.zip';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
      docs.$('status').textContent=documentMessage`Скачан комплект · ${ready.length} раздела · ${outputs.length} файлов.`;
    }catch(error){
      if(!cancelled()){docs.$('error').hidden=false;docs.$('error').textContent=error.message;}
    }finally{
      if(!cancelled()){docs.controls(false);this.render();}
    }
  }

  edits(module=this.docs.$('module').value){
    if(!this.scopes.has(module))this.scopes.set(module,{edits:new Map(),extra:[]});
    return this.scopes.get(module);
  }

  baseData(report,options,calculateSheets=false){
    let cuttingPlan=this.docs.cuttingSession?.planForSettings?.(this.docs.settings({persisted:true}),options.module);
    if(!cuttingPlan&&calculateSheets){
      const module=options.module==='all'?null:report.modules?.find(item=>item.number===options.module);
      if(options.module!=='all'&&!module)throw Error('Выберите модуль производственного комплекта.');
      cuttingPlan=createCuttingPlan(report,{...options.cutting,module,quantity:options.stamp.quantity});
    }
    const data=documentProductionOrderData(report,{...options,cuttingPlan});
    return {...data,materials:[...data.materials,...this.edits(options.module).extra]};
  }

  async refreshRegister(){
    const docs=this.docs;
    if(this.pack!=='procurement'||!docs.optionsReport)return;
    const module=docs.$('module').value,context=docs.context;
    const options={...docs.settings(),module};
    const token={};this.pendingPreview=token;
    try{
      this.register=this.baseData(docs.optionsReport,options);
      this.renderEditor();
      if(!context||docs.source?.blockNode)return;
      const result=await withRequestTimeout(null,15000,async signal=>{
        const response=await fetch(context.base+'/components',{cache:'no-store',signal});
        return response.ok?response.json():null;
      });
      if(!result)return;
      const {items}=result;
      if(this.pendingPreview!==token||this.pack!=='procurement'||context!==docs.context||!docs.dialog.open||docs.$('module').value!==module)return;
      const {documentData}=await import('./document-data.js');
      if(this.pendingPreview!==token||this.pack!=='procurement'||context!==docs.context||!docs.dialog.open)return;
      const withManual=documentData(docs.source.root,{...docs.source,manual:items,revision:context.model.revision});
      this.register=this.baseData(withManual,options);
      this.renderEditor();
    }catch(error){
      if(this.pendingPreview===token&&this.pack==='procurement'){
        docs.$('error').hidden=false;
        docs.$('error').textContent=error.message;
      }
    }
  }

  renderEditor(){
    if(!this.editor)return;
    this.editor.hidden=this.pack!=='procurement'||!this.register;
    if(this.editor.hidden)return;
    this.editor.innerHTML=`<header><div><h3>Строки ведомостей</h3><p>Изменения применяются к файлам этого комплекта.</p></div>
      <button type="button" class="button secondary" data-register-action="reset">Восстановить из модели</button></header>
      <div class="documents-register-tabs" aria-label="Таблицы ведомостей">${Object.entries(tabs).map(([key,title])=>`<button type="button" aria-pressed="${key===this.editorTab}" data-register-action="${key}">${title}</button>`).join('')}</div>
      <div class="documents-register-tools"><label class="documents-field">Поиск<input type="search" data-register-search value="${esc(this.query)}" placeholder="Название, материал или позиция"></label>
      ${this.editorTab==='materials'?'<button type="button" class="button secondary" data-register-action="add">Добавить строку</button>':''}</div>
      <div data-register-rows></div>`;
    this.renderEditorRows();
  }

  renderEditorRows(){
    const container=this.editor.querySelector('[data-register-rows]'),tab=this.editorTab;
    if(!container||!this.register)return;
    const {edits}=this.edits(),needle=this.query.trim().toLocaleLowerCase('ru');
    const list=rows(this.register,tab).map(entry=>{
      const override=edits.get(tab+entry.key)??{},values={...entry.row,...override};
      if(tab==='materials'&&!override.purchaseEdited&&(Object.hasOwn(override,'quantity')||Object.hasOwn(override,'unit'))){
        values.orderQuantity=productionOrderQuantity(values.quantity*this.register.productQuantity,values.unit);
      }
      return {...entry,values};
    })
      .filter(entry=>[entry.group,entry.display,...fields[tab].map(([field])=>entry.values[field])].join(' ').toLocaleLowerCase('ru').includes(needle));
    const pages=Math.max(1,Math.ceil(list.length/pageSize));
    this.editorPage=Math.min(this.editorPage,pages-1);
    const visible=list.slice(this.editorPage*pageSize,(this.editorPage+1)*pageSize);
    this.visibleRows=visible;
    container.innerHTML=visible.length?`<div class="documents-register-list">${visible.map((entry,index)=>`
      <fieldset class="documents-register-row" ${entry.values.excluded?'data-excluded':''}><legend>${esc(entry.group)}${entry.display?' · '+esc(entry.display)+' мм':''}</legend>
        <label class="documents-check"><input type="checkbox" data-register-index="${index}" data-register-field="excluded" ${entry.values.excluded?'':'checked'}> Включить</label>
        ${(entry.values.sheetStock||[]).map(stock=>`<p>${esc(stock.name)} · ${stock.quantity} шт.</p>`).join('')}${entry.values.sheetStatus?`<p>${esc(entry.values.sheetStatus)}</p>`:''}
        ${fields[tab].map(([field,label,number])=>`<label class="documents-field" data-column="${field}">${label}<input type="text" ${number?'inputmode="decimal"':'maxlength="500"'} value="${esc(entry.values[field]??'')}" data-register-index="${index}" data-register-field="${field}" ${entry.values.excluded?'disabled':''}></label>`).join('')}
      </fieldset>`).join('')}</div>
      ${pages>1?`<nav class="documents-register-pages" aria-label="Страницы таблицы"><button type="button" class="button secondary" data-register-action="prev" ${this.editorPage===0?'disabled':''}>Назад</button>
        <span>${this.editorPage+1} из ${pages}</span><button type="button" class="button secondary" data-register-action="next" ${this.editorPage===pages-1?'disabled':''}>Далее</button></nav>`:''}`
      :'<p class="documents-option-note">Строки не найдены.</p>';
  }

  editorClick(event){
    const button=event.target.closest('[data-register-action]');
    if(!button||button.disabled||this.docs.busy)return;
    const action=button.dataset.registerAction;
    if(Object.hasOwn(tabs,action)){this.editorTab=action;this.editorPage=0;this.query='';this.renderEditor();return;}
    if(action==='prev'||action==='next'){this.editorPage+=action==='prev'?-1:1;this.renderEditorRows();return;}
    const state=this.edits();
    if(action==='reset'){
      if(!state.edits.size&&!state.extra.length)return;
      if(button.dataset.confirmed!=='true'){button.dataset.confirmed='true';button.textContent='Сбросить правки ведомостей';return;}
      this.register.materials=this.register.materials.filter(row=>!state.extra.includes(row));
      state.edits.clear();state.extra.length=0;
    }else if(action==='add'){
      const row={category:'Дополнительные позиции',name:'Новая позиция',code:'',unit:'шт.',quantity:1,orderQuantity:this.register.productQuantity,
        variant:crypto.randomUUID(),note:''};
      state.extra.unshift(row);
      this.register.materials.unshift(row);
    }else return;
    this.docs.invalidate();
    this.editorPage=0;
    this.query='';
    this.renderEditor();
    if(action==='add')this.editor.querySelector('[data-register-field="name"]')?.focus();
  }

  editorChange(event){
    if(this.docs.busy)return;
    const input=event.target,field=input.dataset.registerField,entry=this.visibleRows?.[Number(input.dataset.registerIndex)],tab=this.editorTab;
    if(!entry||!field)return;
    const {edits}=this.edits(),key=tab+entry.key,value=field==='excluded'?!input.checked
      :fields[tab].find(column=>column[0]===field)?.[2]?qty(input.value):clean(input.value);
    const next={...edits.get(key),[field]:value};
    if(tab==='materials'&&field==='orderQuantity')next.purchaseEdited=true;
    edits.set(key,next);
    this.docs.invalidate();
    if(['excluded','quantity','unit'].includes(field))this.renderEditorRows();
  }

  async generateRegister(report,options){
    options.onProgress?.(documentLabel('Считаем листы по раскрою'));
    await new Promise(resolve=>setTimeout(resolve,0));
    if(options.cancelled?.())throw new DOMException(documentLabel('Отменено'),'AbortError');
    const register=this.baseData(report,options,true);
    const data=registerData(register,this.edits(options.module).edits);
    if(options.cancelled?.())throw new DOMException(documentLabel('Отменено'),'AbortError');
    const files=[];
    const add=(id,title,pages,includePDFInArchive)=>{if(pages.length)files.push({id,title,pages,includePDFInArchive,archivePath:sections.procurement.folder+'/'+title+'.pdf'});};
    add('register-materials',documentLabel('Ведомость материалов и фурнитуры'),materialsPages(report,data),false);
    if(data.partMaterials.some(group=>group.rows.length)||data.hardware.length){
      add('register-production',documentLabel('Спецификация для производства'),generateProductionDocuments(report,{...options,productionData:data}),true);
    }
    add('register-facades',documentLabel('Ведомость фасадов'),facadesPages(report,data),false);
    if(!files.length)throw Error(documentLabel('Включите хотя бы одну строку в ведомости.'));
    this.pendingPreview=null;
    this.register=register;
    this.renderEditor();
    return {files,workbookData:data.materials.length||data.facades.length?data:null};
  }
}
