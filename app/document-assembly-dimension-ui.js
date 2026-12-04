import {documentLabel} from './document-locale.js';
import {documentPageSVG} from './document-pages.js';
import {ASSEMBLY_VIEWS} from './assembly-views.js';
import {registerPartDimensionEdits} from './document-part-dimension-edits.js';
import {applyAssemblyDimensionEdits,assemblyPageToView,assemblyViewToPage,dimensionEditScope,dimensionGroupId,manualAssemblyDimension,manualDimensionGroupId,pointInAssemblyRect,snapAssemblyPoint} from './document-assembly-dimension-edits.js';

const svgNS='http://www.w3.org/2000/svg';
const empty=()=>({added:[],hidden:[]});

export class AssemblyDimensionEditor{
  constructor(get,{isBusy,onChange,onDraw}){
    this.get=get;this.sheet=get('sheet');this.isBusy=isBusy;this.onChange=onChange;this.onDraw=onDraw;
    this.original=new WeakMap();this.sessions=new Map();this.localSessions=new WeakMap();
    this.selected=new Set();
    get('edit-dimensions').onclick=()=>{
      if(isBusy())return;
      this.active=!this.active;this.cancel();this.draw();
    };
    get('dimension-add').onclick=()=>{
      if(isBusy())return;
      this.adding={axis:get('dimension-axis').value};this.selected.clear();this.draw();
    };
    get('dimension-cancel').onclick=()=>{this.cancel();this.draw();};
    get('dimension-pick').onchange=event=>this.choose(event.target.value,event.target.checked);
    get('dimension-clear').onclick=()=>{this.selected.clear();this.updateSelection();};
    get('dimension-hide').onclick=()=>this.hide();
    get('dimension-restore').onclick=()=>{if(!isBusy()){this.edits(true).hidden=[];this.commit();}};
    get('dimension-axis').onchange=event=>{if(this.adding)this.adding.axis=event.target.value;};
    get('dimension-snap').onchange=()=>{if(this.adding){this.feedback='';this.status();this.refreshCursor();}};
    this.sheet.addEventListener('click',event=>this.click(event));
    this.sheet.addEventListener('pointermove',event=>{if(this.adding)this.move(event);});
    this.sheet.addEventListener('pointerleave',()=>this.sheet.querySelector('.assembly-dimension-cursor')?.remove());
  }

  prepare(files,key){
    const storage=typeof key==='string';
    this.key=storage?key:null;
    const sessions=storage?this.sessions:this.localSessions;
    if(!key||!sessions.has(key)){
      let saved=Object.create(null);
      try{
        const stored=storage?JSON.parse(localStorage.getItem(key)):null;
        if(stored&&typeof stored==='object'&&!Array.isArray(stored))saved=stored;
      }catch{}
      if(key)sessions.set(key,saved);
      this.currentSession=saved;
    }else{
      this.currentSession=sessions.get(key);
    }
    for(const {id,pages} of files)for(const page of pages){
      registerPartDimensionEdits(page,id);
      if(!dimensionEditScope(page))continue;
      if(!this.original.has(page))this.original.set(page,page.items);
      page.items=applyAssemblyDimensionEdits(page,this.original.get(page),this.readPageEdits(page));
    }
  }

  readPageEdits(page){
    const data=this.currentSession?.[dimensionEditScope(page)];
    return Array.isArray(data?.added)&&Array.isArray(data?.hidden)?data:empty();
  }

  edits(write=false){
    const value=this.readPageEdits(this.page);
    if(write)this.currentSession[dimensionEditScope(this.page)]=value;
    return value;
  }

  setPage(page){
    this.page=page;this.active=false;this.cancel();this.selected.clear();this.get('dimension-list').open=false;this.draw();
  }

  cancel(){this.adding=null;this.feedback='';}

  draw(){
    const {page,active,get,sheet}=this;
    const available=!!dimensionEditScope(page)&&((page.assemblyEditViews?.length??0)>0||
      this.original.get(page)?.some(item=>item.dimensionKey));
    get('edit-dimensions').hidden=!available;get('edit-dimensions').setAttribute('aria-pressed',String(!!active));
    get('dimension-editor').hidden=!available||!active;
    sheet.classList.toggle('is-dimension-editing',!!active);
    sheet.classList.toggle('is-dimension-adding',!!this.adding);
    sheet.classList.toggle('is-assembly-sheet',!!dimensionEditScope(page));
    if(!page){sheet.replaceChildren();return;}
    sheet.innerHTML=documentPageSVG(page,{editDimensions:available&&active&&!this.adding,interactive:true});
    this.onDraw();
    if(!available||!active)return;
    const pick=get('dimension-pick'),groups=new Map();
    for(const item of page.items){
      const id=dimensionGroupId(item);
      if(item.kind==='text'&&id&&!groups.has(id)){
        const name=item.dimensionLabelContext??page.assemblyEditViews?.find(view=>view.id===item.dimensionView)?.label??ASSEMBLY_VIEWS.find(view=>view.id===item.dimensionView)?.label;
        groups.set(id,[item.text,name&&documentLabel(name)].filter(Boolean).join(' · '));
      }
    }
    pick.replaceChildren(...Array.from(groups,([id,text])=>{
      const label=document.createElement('label'),input=document.createElement('input');
      input.type='checkbox';input.value=id;
      label.append(input,text);
      return label;
    }));
    get('dimension-list').hidden=!groups.size||!!this.adding;
    get('dimension-add').hidden=!page.assemblyEditViews?.length;
    get('dimension-axis-field').hidden=!page.assemblyEditViews?.length;
    get('dimension-snap-field').hidden=!page.assemblyEditViews?.length;
    get('dimension-add').disabled=!!this.adding;
    get('dimension-axis').disabled=!!this.adding?.view?.spatial;
    get('dimension-cancel').hidden=!this.adding;
    pick.disabled=!groups.size||!!this.adding;
    get('dimension-restore').hidden=!this.edits().hidden.length;
    for(const id of this.selected)if(!groups.has(id))this.selected.delete(id);
    this.updateSelection();
    this.status();
    if(this.adding?.a)this.paintCursor();
  }

  status(){
    const current=this.adding;
    this.get('dimension-edit-hint').textContent=this.feedback||(current?.b
      ?documentLabel('Нажмите, чтобы поставить размерную линию.')
      :current?.a?documentLabel('Укажите вторую точку на том же виде.')
      :current?documentLabel('Укажите первую точку на виде модели.')
      :documentLabel('Отметьте размеры на листе или в списке, затем нажмите «Убрать выбранные».'));
  }

  choose(id,included=!this.selected.has(id)){
    if(this.isBusy()||this.adding)return;
    if(included)this.selected.add(id);else this.selected.delete(id);
    this.updateSelection();
  }

  updateSelection(){
    const count=this.selected.size,hide=this.get('dimension-hide');
    hide.disabled=this.get('dimension-clear').disabled=!count||!!this.adding;
    hide.textContent=documentLabel('Убрать выбранные')+(count?' ('+count+')':'');
    for(const input of this.get('dimension-pick').querySelectorAll('input'))input.checked=this.selected.has(input.value);
    for(const item of this.sheet.querySelectorAll('[data-assembly-dimension]'))
      item.toggleAttribute('data-dimension-selected',this.selected.has(item.dataset.assemblyDimension));
  }

  hide(){
    if(this.isBusy()||!this.selected.size)return;
    const edits=this.edits(true),manual=new Set(edits.added.map(manualDimensionGroupId));
    edits.added=edits.added.filter(item=>!this.selected.has(manualDimensionGroupId(item)));
    edits.hidden=[...new Set([...edits.hidden,...[...this.selected].filter(id=>!manual.has(id))])];
    this.selected.clear();this.commit();
  }

  point(event){
    const svg=this.sheet.querySelector('svg'),matrix=svg?.getScreenCTM();
    if(!matrix)return null;
    const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    return {xy:[x,y],tolerance:9/Math.hypot(matrix.a,matrix.b)};
  }

  hit(event){
    const where=this.point(event);
    if(!where)return null;
    const current=this.adding,views=this.page.assemblyEditViews;
    const mode=this.get('dimension-snap').value,needsSnap=!current.b&&mode!=='none';
    const margin=needsSnap?where.tolerance:0;
    const view=current.view??views.find(v=>pointInAssemblyRect(where.xy,v.image))
      ??views.find(v=>pointInAssemblyRect(where.xy,v.image,margin));
    if(!view||!pointInAssemblyRect(where.xy,current.b?view.area:view.image,margin))return null;
    if(!current.b&&view.spatial&&!needsSnap)return {view,requiresSnap:true};
    const snap=needsSnap?snapAssemblyPoint(view,where.xy,where.tolerance,mode):null;
    return {view,point:needsSnap?snap:assemblyPageToView(view,where.xy),snapped:!!snap};
  }

  click(event){
    if(!this.active||this.isBusy())return;
    if(!this.adding){
      const id=event.target.closest('[data-assembly-dimension]')?.dataset.assemblyDimension;
      if(id)this.choose(id);
      return;
    }
    const hit=this.hit(event),current=this.adding;
    if(!hit?.point){
      this.feedback=hit?.requiresSnap?documentLabel('На 3D-виде включите привязку к модели.')
        :hit?documentLabel('Рядом нет точки выбранной привязки.')
        :documentLabel('Выберите точку на нужном виде модели.');
      this.status();return;
    }
    this.feedback='';
    if(!current.a){
      this.adding={...current,view:hit.view,a:hit.point};
      if(hit.view.spatial){
        this.adding.axis='linear';
        this.get('dimension-axis').value='linear';
        this.get('dimension-axis').disabled=true;
      }
      this.status();this.paintCursor();return;
    }
    if(!current.b){
      this.adding.b=hit.point;
      if(!manualAssemblyDimension(current.view,{...current,rail:hit.point}).length){
        delete this.adding.b;this.feedback=documentLabel('Выберите другую вторую точку для этого направления.');
      }
      this.status();this.paintCursor();return;
    }
    const dimension={id:crypto.randomUUID(),view:current.view.id,axis:current.axis,a:current.a,b:current.b,rail:hit.point};
    if(!manualAssemblyDimension(current.view,dimension).length){
      delete current.b;this.feedback=documentLabel('Выберите другую вторую точку для этого направления.');
      this.status();this.paintCursor();return;
    }
    this.edits(true).added.push(dimension);
    this.cancel();this.commit();
  }

  move(event){this.paintCursor(this.hit(event));}
  refreshCursor(){
    if(this.adding)this.paintCursor();
  }

  paintCursor(hit){
    const svg=this.sheet.querySelector('svg');
    if(!svg)return;
    svg.querySelector('.assembly-dimension-cursor')?.remove();
    const {a,b,view,axis}=this.adding,group=document.createElementNS(svgNS,'g');
    group.classList.add('assembly-dimension-cursor');
    const scale=Math.hypot(svg.getScreenCTM()?.a??1,svg.getScreenCTM()?.b??0)||1;
    const circle=(point,reference,snapped)=>{
      const [x,y]=assemblyViewToPage(reference,point),node=document.createElementNS(svgNS,'circle');
      node.setAttribute('cx',x);node.setAttribute('cy',y);node.setAttribute('r',2.8/scale);
      if(snapped)node.classList.add('is-snapped');group.append(node);
      const center=document.createElementNS(svgNS,'circle');
      center.setAttribute('cx',x);center.setAttribute('cy',y);center.setAttribute('r',.8/scale);
      center.classList.add('assembly-snap-center');group.append(center);
    };
    if(a)circle(a,view,true);
    if(b)circle(b,view,true);
    if(hit?.point&&!b)circle(hit.point,hit.view,hit.snapped);
    if(hit?.point&&b){
      for(const item of manualAssemblyDimension(view,{a,b,axis,rail:hit.point})){
        const node=document.createElementNS(svgNS,item.kind);
        for(const key of item.kind==='line'?['x1','y1','x2','y2']:['x','y'])node.setAttribute(key,item[key]);
        if(item.kind==='text'){
          node.setAttribute('font-size',item.size);node.textContent=item.text;
          if(item.angle)node.setAttribute('transform',`rotate(${-item.angle} ${item.x} ${item.y})`);
        }
        group.append(node);
      }
    }
    svg.append(group);
  }

  commit(){
    this.page.items=applyAssemblyDimensionEdits(this.page,this.original.get(this.page)??this.page.items,this.edits());
    try{if(this.key)localStorage.setItem(this.key,JSON.stringify(this.currentSession));}
    catch{this.feedback=documentLabel('Браузер не сохранил правки. Они доступны до закрытия страницы.');}
    this.onChange();this.draw();
  }
}
