import {withRequestTimeout} from './request-abort.js';
import {createCuttingWorkspace} from './document-cutting-workspace.js';
import {createCuttingStockUI} from './document-cutting-stock-ui.js';
import {editCuttingPlan} from './document-cutting-editor.js';
import {cuttingPartKey} from './document-cutting-data.js';
import {prepareProductionCuttingPlan} from './document-production-cutting-files.js';
import {prepareCuttingOutput} from './document-cutting-output.js';
import {cuttingOmissions} from './document-supplement-pages.js';

const manualScheduleVersion=2;
const stockUrl='/api/cutting-stock';
const snapshot=value=>JSON.parse(JSON.stringify(value));
const nonLayoutFields=['paper','printMode','summary','operators','csv','dxf','dxfOrigin','labels','labelFormat','printPartsList','printMapParts','printMaterialSummary','printEdgeMarks','printGrooves','edgeOverhang','facadeSelection'];
const normalizedGroups=groups=>Array.isArray(groups)?groups.filter(group=>Array.isArray(group)&&group.length>1)
  .map(group=>group.filter(member=>typeof member?.materialKey==='string'&&Number.isSafeInteger(member.sourceIndex)&&Number.isSafeInteger(member.copyNumber))
    .map(({materialKey,sourceIndex,copyNumber})=>({materialKey,sourceIndex,copyNumber}))).filter(group=>group.length>1):[];
const settingKey=(settings,module)=>{
  const {cutting}=settings;
  return JSON.stringify([module,settings.stamp.quantity,
    Object.fromEntries(Object.entries(cutting).filter(([key,value])=>!nonLayoutFields.includes(key)
      &&(key!=='edgeSettingsMode'||value==='model')&&(key!=='workshopExtraSheets'||cutting.optimization==='workshop')))]);
};

export function matchingCuttingPlan(session,settings,module){
  return session?.plan&&!session.invalid&&settings&&session.key===settingKey(settings,module)?session.plan:null;
}

async function request(path,{method='GET',body}={}){
  return withRequestTimeout(null,15000,async signal=>{
    const response=await fetch(path,{method,cache:'no-store',signal,
      headers:{'X-Requested-With':'BazisView',...(body===undefined?{}:{'Content-Type':'application/json'})},
      body:body===undefined?undefined:JSON.stringify(body)});
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result)throw Error(result?.error||'Не удалось связаться со складом и вариантами раскроя.');
    return result;
  });
}

export class CuttingSession{
  constructor(documents){
    this.documents=documents;
    this.variants=[];
    this.workspace=createCuttingWorkspace(documents.$('cutting-workspace'),{
      onEdit:edit=>this.edit(edit),
      onAddSheet:(materialKey,sourceSheetNumber)=>this.edit({kind:'add-sheet',materialKey,sourceSheetNumber}),
      onSheetEdit:edit=>this.edit(edit),
      onUndo:()=>this.undo(),
      onReset:()=>this.undo(true),
      onSettings:()=>{documents.setCutTab('settings');documents.dialog.scrollTop=0;documents.$('cut-tab-settings').focus();},
      onPartSettings:part=>documents.openCuttingPartSettings(part),
      onBuild:()=>documents.build({showWorkspace:true}),
      onStock:()=>this.openStock(),
      onExport:()=>this.download(),
      onRecalculate:settings=>this.recalculate(settings),
      onSave:name=>this.save(name),
      onLoad:id=>this.load(id),
      onRemoveVariant:id=>this.remove(id),
      onReserve:id=>this.changeStatus(id,'reserve'),
      onRelease:id=>this.changeStatus(id,'release'),
      onApply:id=>this.changeStatus(id,'apply'),
      onGroupsChange:groups=>this.setGroups(groups),
    });
    this.stock=createCuttingStockUI(documents.$('cutting-stock-panel'),{
      request,onSelect:items=>this.selectStock(items),
      onClose:()=>this.stockTrigger?.isConnected&&this.stockTrigger.focus(),
    });
  }

  get context(){return this.documents.context;}
  get canSave(){
    const {model,base}=this.context||{};
    return !!model?.canManage&&Number.isSafeInteger(model.revision)&&base==='/api/models/'+model.id;
  }
  get url(){return this.context.base+'/cutting-variants';}
  get locked(){return !!this.active&&this.active.status!=='draft';}

  open(){
    this.render();
    if(this.canSave)void this.refresh().catch(error=>{if(this.documents.dialog.open)this.workspace.showError(error.message);});
  }

  close(){
    this.stock.close();
    this.workspace.reset();
  }

  snapshot(){
    return {plan:this.plan,base:this.base,settings:this.settings,module:this.module,edits:this.edits,history:this.history,
      groups:this.groups,key:this.key,invalid:this.invalid,active:this.active,saved:this.saved,savedMap:this.savedMap};
  }

  clear(){
    this.close();
    this.plan=null;this.base=null;this.edits=[];this.history=[];this.groups=[];this.key=null;this.settings=null;this.module=null;
    this.active=null;this.variants=[];this.saved=null;this.savedMap=null;this.pending=null;this.invalid=false;
  }

  render(){
    const docs=this.documents,requested=docs.dialog.open&&docs.cuttingRequested();
    const plan=requested&&!this.invalid?this.plan:null;
    docs.$('cutting-setup-actions').hidden=!requested||!this.canSave;
    docs.$('cutting-stock-open').disabled=!!docs.busy;
    this.workspace.render({plan,groups:this.groups??[],variants:requested?this.variants:[],canSave:requested&&this.canSave,
      canStock:requested&&this.canSave,activeVariantId:this.active?.id??null,
      busy:!!docs.busy,canEdit:!!plan&&!this.locked,canExport:!!plan,canBuild:docs.pack()==='cutting',
      exportLabel:docs.pack()==='cutting'?'Скачать раскрой':'Скачать комплект',
      direction:this.settings?.cutting.direction,stripOrder:this.settings?.cutting.stripOrder,partOrder:this.settings?.cutting.partOrder,
      optimization:this.settings?.cutting.optimization,workshopExtraSheets:this.settings?.cutting.workshopExtraSheets??0,
      hasManualLayout:!!(this.edits?.length||this.groups?.length),
      hasUnsavedEdits:!!plan&&this.active?.status==='draft'&&this.saved!==this.variantFingerprint(),
      canAddSheet:key=>plan?.groups.some(group=>group.key===key&&group.stock.some(stock=>
        !Number.isSafeInteger(stock.quantity)||group.sheets.filter(sheet=>sheet.stock.id===stock.id).length<stock.quantity)),
      canUndo:!!this.history?.length,canReset:!!this.edits?.length});
  }

  invalidate(){
    this.invalid=true;
    this.render();
  }

  planForSettings(settings,module){
    return matchingCuttingPlan(this,settings,module);
  }

  updateFacadeSelection(selection){
    if(this.settings) this.settings.cutting.facadeSelection={...selection};
    this.render();
  }

  prepare(report,options,settings){
    const key=settingKey(settings,options.module);
    const loading=this.pending,compatible=key===this.key;
    const reuse=compatible&&!this.recalculating;
    const edits=loading?.data.edits??(reuse?this.edits:[])??[];
    // Earlier variants stored coordinates from the right edge without an origin.
    const origin=loading?(loading.data.origin==='top-left'?'top-left':'top-right')
      :this.recalculationLayout?.origin??(reuse?this.base?.origin:undefined);
    const layoutVersion=loading?(loading.data.layoutVersion??1)
      :this.recalculationLayout?.layoutVersion??(reuse?this.base?.layoutVersion:undefined);
    const base=prepareProductionCuttingPlan(report,{...options,cutting:{...options.cutting,origin,layoutVersion}});
    if(!base){this.invalid=true;return null;}
    const history=[];
    let plan=base;
    for(const edit of edits){
      history.push(plan);
      // Reproduce the previous cut tree and its leftover ids for saved maps.
      plan=editCuttingPlan(plan,edit,{legacyStripSchedule:edit.cutScheduleVersion!==manualScheduleVersion});
    }
    this.plan=prepareCuttingOutput(plan,options.cutting);
    this.base=base;this.settings=snapshot(settings);this.module=options.module;
    this.edits=[...edits];this.history=history;this.key=key;this.invalid=false;
    this.groups=normalizedGroups(loading?loading.data.groups:reuse?this.groups:[]);
    if(loading||this.recalculating)this.documents?.packageSession?.invalidate('procurement');
    if(loading){
      this.active=loading;
      this.saved=this.variantFingerprint();
      this.savedMap=this.mapFingerprint();
    }else if(!reuse){this.active=null;this.saved=null;this.savedMap=null;}
    return this.plan;
  }

  edit(edit){
    if(this.locked||this.invalid||!this.plan)throw Error('Сначала откройте редактируемый вариант раскроя.');
    const group=this.plan.groups.find(group=>group.key===edit.materialKey);
    const placements=group?.sheets.find(sheet=>sheet.number===edit.sheetNumber)?.placements??[];
    const withPartKey=member=>{
      const part=placements.find(part=>String(part.regionId)===String(member.regionId))?.part;
      return part?{...member,partKey:cuttingPartKey(part)}:member;
    };
    if(edit.kind==='move-group')edit={...edit,members:edit.members.map(withPartKey)};
    else if(edit.kind==='place-unplaced'||edit.kind==='set-grain'&&edit.sheetNumber===undefined){
      const unplaced=group?.unplaced.find(row=>row.manualPlacement?.sourceIndex===edit.sourceIndex&&(row.copyNumber??1)===(edit.copyNumber??1));
      if(unplaced)edit={...edit,partKey:cuttingPartKey(unplaced.part)};
    }else if(edit.regionId!=null)edit=withPartKey(edit);
    edit={...edit,cutScheduleVersion:manualScheduleVersion};
    const plan=editCuttingPlan(this.plan,edit);
    this.history.push(this.plan);this.edits.push(edit);
    this.applyEdit(plan);
  }

  undo(all=false){
    if(this.locked||!this.history.length)return;
    const plan=all?this.base:this.history.pop();
    if(all){this.history=[];this.edits=[];}else this.edits.pop();
    this.applyEdit(plan);
  }

  applyEdit(plan){
    this.plan=prepareCuttingOutput(plan,this.settings.cutting);
    this.documents.packageSession?.invalidate('procurement');
    this.documents.invalidate({keepCutting:true});
    this.documents.$('status').textContent='Карта обновлена. В выгрузку попадут ручные правки.';
  }

  setGroups(groups){
    if(this.locked||this.invalid||!this.plan)return;
    this.groups=normalizedGroups(groups);
    this.render();
  }

  async download(){
    const docs=this.documents;
    if(!this.plan||this.invalid)return;
    docs.setCutTab('print');
    docs.dialog.scrollTop=0;
    if(!docs.pages.length)await docs.build();
    if(docs.pages.length)await docs.download();
  }

  async recalculate({direction,stripOrder,partOrder=this.settings?.cutting.partOrder??'none',optimization,workshopExtraSheets,preserveLayout=false}){
    const docs=this.documents;
    if(this.locked||this.invalid||!this.plan)throw Error('Сначала откройте редактируемый вариант раскроя.');
    const values={'direction':direction,'strip-order':stripOrder,'part-order':partOrder,'optimization':optimization,'workshop-extra-sheets':workshopExtraSheets};
    const previous=Object.entries(values).map(([id,value])=>{
      const control=docs.$('cutting-'+id),old=control.value;
      control.value=String(value);
      return [control,old];
    });
    const draft=this.snapshot();
    const source=docs.source;
    this.recalculating=true;
    this.recalculationLayout=preserveLayout?{origin:this.plan.origin,layoutVersion:this.plan.layoutVersion}:null;
    docs.updateCuttingDirection();
    try{
      if(!await docs.build({throwOnError:true}))throw Error('Проверьте параметры раскроя.');
    }catch(error){
      if(docs.source===source&&docs.dialog.open){
        Object.assign(this,draft);
        for(const [control,value] of previous)control.value=value;
        docs.updateCuttingDirection();
        docs.saveSettings();
        this.render();
      }
      throw error;
    }finally{this.recalculating=false;this.recalculationLayout=null;}
  }

  variantData(){const blockKey=this.documents?.source?.blockKey;return {schemaVersion:1,...(blockKey?{blockKey}:{}),origin:this.plan?.origin,layoutVersion:this.plan?.layoutVersion,module:this.module,settings:this.settings,edits:this.edits,groups:this.groups};}
  variantFingerprint(){return JSON.stringify(this.variantData());}
  mapFingerprint(){return JSON.stringify([this.plan?.origin,this.plan?.layoutVersion,this.key,this.edits,this.settings?.stamp.order]);}

  updateVariant(variant){
    this.variantChange=(this.variantChange??0)+1;
    this.variants=[variant,...this.variants.filter(row=>row.id!==variant.id)];
    if(this.active?.id===variant.id)this.active=variant;
    this.render();
  }

  async refresh(){
    const context=this.context,change=this.variantChange;
    const {variants}=await request(this.url);
    if(context!==this.context||change!==this.variantChange||!this.documents.dialog.open)return;
    const blockKey=this.documents.source?.blockKey;
    this.variants=variants.filter(variant=>variant.blockKey===blockKey);
    this.render();
  }

  async save(name){
    if(!this.canSave||!this.plan||this.invalid)throw Error('Сначала рассчитайте раскрой.');
    const context=this.context,active=this.active?.status==='draft'&&this.active.name===name?this.active:null;
    const {variant}=await request(active?this.url+'/'+active.id:this.url,{
      method:active?'PUT':'POST',body:{name,modelRevision:context.model.revision,data:this.variantData(),...(active?{version:active.version}:{})},
    });
    if(context!==this.context||!this.documents.dialog.open)return;
    this.active=variant;
    this.saved=this.variantFingerprint();
    this.savedMap=this.mapFingerprint();
    this.updateVariant(variant);
  }

  async load(id){
    const context=this.context,docs=this.documents;
    const {variant}=await request(this.url+'/'+id);
    if(context!==this.context||!docs.dialog.open)return;
    if(variant.data?.blockKey!==docs.source?.blockKey)throw Error('Вариант раскроя относится к другому комплекту.');
    if(variant.stale)throw Error('Вариант сохранён для предыдущей версии модели. Рассчитайте новую карту.');
    const {settings,module,edits}=variant.data||{};
    if(!settings?.cutting||!Array.isArray(edits)||!Array.from(docs.$('module').options).some(option=>option.value===module)){
      throw Error('Состав сохранённого варианта не найден в модели.');
    }
    const previous=docs.settings({persisted:true}),previousModule=docs.$('module').value;
    this.pending=variant;
    try{
      docs.$('module').value=module;
      docs.restoreSettings({...settings,pack:docs.pack()});
      if(!await docs.build({throwOnError:true})||this.active?.id!==id)throw Error('Не удалось восстановить сохранённую карту.');
    }catch(error){
      if(context===this.context&&docs.dialog.open){
        docs.$('module').value=previousModule;
        docs.restoreSettings(previous);
        docs.saveSettings();
        docs.invalidate();
      }
      throw error;
    }finally{if(this.pending===variant)this.pending=null;}
  }

  async remove(id){
    const context=this.context,variant=this.variants.find(row=>row.id===id);
    if(!variant)return;
    await request(this.url+'/'+id+'?version='+variant.version,{method:'DELETE'});
    if(context!==this.context||!this.documents.dialog.open)return;
    this.variantChange=(this.variantChange??0)+1;
    this.variants=this.variants.filter(row=>row.id!==id);
    if(this.active?.id===id){this.active=null;this.saved=null;this.savedMap=null;}
    this.render();
  }

  openStock(){
    if(!this.canSave)return;
    this.stockTrigger=document.activeElement;
    const docs=this.documents,rows=docs.cutMaterials.flatMap(material=>docs.sheetSettings.get(material.key)?.stock??[]);
    docs.setCutTab('materials');
    void this.stock.open(docs.cutMaterials,rows.map(row=>row.warehouseId).filter(Boolean));
    docs.$('cutting-stock-panel').scrollIntoView({block:'start'});
  }

  selectStock(items){
    const docs=this.documents;
    for(const material of docs.cutMaterials){
      const current=docs.sheetSettings.get(material.key);
      if(!current)continue;
      const stock=(current.stock??[]).filter(row=>!row.warehouseId);
      for(const item of items.filter(row=>row.materialKey===material.key&&row.available>0)){
        stock.push({id:item.name.slice(0,48)+' ['+item.id.slice(0,13)+']',warehouseId:item.id,
          kind:item.kind,length:item.length,width:item.width,quantity:item.available,grainAxis:item.grainAxis,trim:item.trim});
      }
      docs.sheetSettings.set(material.key,{...current,stock});
    }
    docs.renderCuttingMaterials();
    docs.saveSettings();
    docs.invalidateCuttingSettings();
    docs.$('status').textContent='Запас из склада подключён. Пересчитайте карту.';
    const build=docs.cutMode==='cnc'?docs.$('cnc-workspace').querySelector('[data-cnc="calculate"]'):docs.$('build');
    build?.scrollIntoView({block:'nearest'});
  }

  usedSheets(){return this.plan.groups.flatMap(group=>group.sheets.filter(sheet=>sheet.placements.length).map(sheet=>({group,sheet})));}

  async reserveInput(){
    const uses=new Map();
    for(const {group,sheet} of this.usedSheets()){
      const row=this.settings.cutting.materials[group.key]?.stock?.find(item=>item.id===sheet.stock.id);
      if(!row?.warehouseId)continue;
      const use=uses.get(row.warehouseId)??{row,materialKey:group.key,quantity:0};
      use.quantity++;
      uses.set(row.warehouseId,use);
    }
    if(!uses.size)return [];
    const {items}=await request(stockUrl);
    return [...uses].map(([id,{row,materialKey,quantity}])=>{
      const item=items.find(candidate=>candidate.id===id);
      if(!item||item.materialKey!==materialKey||item.available<quantity||
        ['kind','length','width','grainAxis','trim'].some(field=>row[field]!==item[field])){
        throw Error('Подключённый запас изменился. Откройте склад, обновите выбор и пересчитайте вариант.');
      }
      return {id,quantity,version:item.version};
    });
  }

  leftovers(){
    const rows=new Map(),order=this.settings.stamp.order;
    for(const {group,sheet} of this.usedSheets()){
      for(const rect of sheet.leftovers.filter(item=>!item.scrap)){
        const entry={name:order?'Заказ '+order+' · карта '+sheet.number+' · '+rect.id:'Карта '+sheet.number+' · '+rect.id,
          materialKey:group.key,material:group.material,length:rect.width,width:rect.height,
          grainAxis:sheet.stock.grainAxis,trim:false,kind:'remnant',quantity:1};
        const key=JSON.stringify([entry.materialKey,entry.length,entry.width,entry.grainAxis]);
        if(rows.has(key))rows.get(key).quantity++;
        else rows.set(key,entry);
      }
    }
    return [...rows.values()];
  }

  async changeStatus(id,action){
    const variant=this.active,context=this.context;
    if(!variant||variant.id!==id)return;
    if(action!=='release'){
      if(!this.plan||this.invalid||variant.stale)throw Error('Откройте актуальную карту раскроя.');
      if(this.savedMap!==this.mapFingerprint())throw Error('Сохраните текущую карту перед проведением по складу.');
      if(!this.plan.placedCount||cuttingOmissions(this.plan).length)throw Error('Разместите все заготовки задания перед проведением по складу.');
    }
    const body={version:variant.version};
    if(action==='reserve')body.items=await this.reserveInput();
    if(action==='apply')body.leftovers=this.leftovers();
    if(context!==this.context||!this.documents.dialog.open)return;
    const result=await request(this.url+'/'+id+'/'+action,{method:'POST',body});
    if(context!==this.context||!this.documents.dialog.open)return;
    this.updateVariant(result.variant);
  }
}
