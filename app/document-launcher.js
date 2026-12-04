import {documentData} from './document-data.js';

// These controls also live in the standalone document renderer. Build and bind
// them once, before ViewerLayout moves them into the desktop or mobile tab.
export function documentEntryControls(doc,open,usage){
  const button=doc.getElementById('documents-open'),usageButton=doc.getElementById('material-usage-open');
  const entries=doc.createElement('div');entries.id='documents-pack-entries';entries.className='documents-pack-entries';entries.hidden=true;
  entries.innerHTML='<button id="documents-steps-open" class="button secondary" disabled>Комплект пошаговой сборки · PDF</button><button id="documents-parts-open" class="button secondary" disabled>Чертежи деталей · PDF</button>';
  button.after?.(entries);
  let cuttingButton=doc.getElementById('documents-cutting-open');
  if(!cuttingButton){
    cuttingButton=doc.createElement('button');
    cuttingButton.id='documents-cutting-open';
    cuttingButton.type='button';
    cuttingButton.className='button primary documents-open';
    button.after?.(cuttingButton);
  }
  cuttingButton.textContent=doc.documentElement?.lang==='en'?'Cutting':'Раскрой';
  cuttingButton.setAttribute('aria-haspopup','dialog');
  button.onclick=()=>open('procurement');
  if(usageButton)usageButton.onclick=usage;
  const buttons=['steps','parts','cutting'].map(pack=>{
    const node=doc.getElementById('documents-'+pack+'-open');node.onclick=()=>open(pack);return node;
  });
  return {entries,setAvailable(available,packs=available){
    button.disabled=!packs;button.hidden=!packs;entries.hidden=!packs;cuttingButton.hidden=!packs;
    for(const node of buttons)node.disabled=!packs;
    if(usageButton)usageButton.hidden=!available;
  }};
}

export class DocumentLauncher{
  constructor(options,{doc=document,load=attempt=>attempt===0?import('./document-ui.js'):import('./document-ui.js?retry='+attempt)}={}){
    this.options=options;this.load=load;this.intent=0;this.attempt=0;
    this.controls=documentEntryControls(doc,pack=>this.use(manager=>manager.open(pack)),()=>this.use(manager=>manager.showMaterialUsage(),false));
    this.status=doc.createElement('div');this.status.className='toast';this.status.id='documents-loading-status';
    this.status.setAttribute('role','status');this.status.textContent='Загружаем инструменты документов…';this.status.hidden=true;
    doc.getElementById('viewport').append(this.status);
  }
  reset(){
    ++this.intent;this.status.hidden=true;this.source=null;this.context=null;this.report=null;
    if(this.manager)this.manager.reset();else this.controls.setAvailable(false);
  }
  setModel(root,rooms,title,getSourceSha256,allowPacks=true){
    ++this.intent;this.status.hidden=true;this.context=null;this.report=null;
    this.source={root,rooms:new Set(rooms),title,getSourceSha256,allowPacks};
    if(this.manager)this.manager.setModel(root,rooms,title,getSourceSha256,null,allowPacks);else this.controls.setAvailable(true,allowPacks);
  }
  setContext(model,base,viewerId,productionQr){
    if(model?.canCreateDrawings===false){this.reset();return;}
    this.context={model,base,viewerId,productionQr};this.manager?.setContext(model,base,viewerId,productionQr);
  }
  modelInventory(){
    if(!this.source)return null;
    if(this.manager)return this.manager.modelInventory();
    return this.report??=documentData(this.source.root,this.source);
  }
  openForBlock(block){return this.use(manager=>manager.openForBlock(block));}
  async use(open,requiresPack=true){
    if(!this.source||(requiresPack&&(this.source.allowPacks===false||this.context?.model.canCreateDocumentPacks===false)))return;
    const intent=++this.intent;
    try{
      if(!this.manager){
        this.status.hidden=false;
        this.pending??=this.load(this.attempt).catch(error=>{
          this.attempt++;this.pending=null;throw error;
        });
        const {ProjectDocuments}=await this.pending;
        if(intent!==this.intent)return;
        this.manager=new ProjectDocuments({...this.options,entryControls:this.controls});
        const {root,rooms,title,getSourceSha256}=this.source;
        this.manager.setModel(root,rooms,title,getSourceSha256,this.report,this.source.allowPacks);this.report=null;
        if(this.context){const {model,base,viewerId,productionQr}=this.context;this.manager.setContext(model,base,viewerId,productionQr);}
      }
      this.status.hidden=true;
      return await open(this.manager);
    }catch(error){
      if(intent===this.intent)this.options.notify(this.manager?error.message:'Не удалось загрузить инструменты документов. Повторите попытку или обновите страницу.');
    }finally{if(intent===this.intent)this.status.hidden=true;}
  }
}
