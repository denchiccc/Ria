import {forgetSketchArchive} from './sketch-archive-cache.js';

export function installSketchLibrary({element, request, api, icon, account, active, toast}) {
  const language=document.documentElement.lang==='en'?'en':'ru';
  const t=(ru,en)=>language==='en'?en:ru;
  const dates=new Intl.DateTimeFormat(language,{dateStyle:'medium'});
  let projects=null, quota=null, state='idle', loading=null;

  function node(tag,className,text) {
    const el=document.createElement(tag);
    el.className=className;
    if(text!=null)el.textContent=text;
    return el;
  }
  function card(item) {
    const article=node('article','library-model');
    const href='/sketch/index.html#open/'+encodeURIComponent(item.id);
    const open=node('a','card-open');open.href=href;
    open.setAttribute('aria-label',t('Открыть ','Open ')+item.name);
    const image=node('span','card-picture');
    image.dataset.format=item.sourceFormat==='BAZIS'?t('БАЗИС','BAZIS'):item.sourceFormat||t('Эскиз','Sketch');
    if(item.preview||item.hasModel){
      const img=document.createElement('img');
      img.loading='lazy';img.decoding='async';img.alt='';
      img.onerror=()=>image.replaceChildren(icon('cube'));
      img.src=item.preview?'data:image/jpeg;base64,'+item.preview:'/api/sketch-projects/'+encodeURIComponent(item.id)+'/preview';
      image.append(img);
    }else image.append(icon('cube'));
    const details=node('span','card-details');
    details.append(node('small','card-format',t('Эскиз','Sketch')),node('strong','',item.name));
    open.append(image,details);
    const bottom=node('div','card-bottom'),actions=node('div','card-actions'),row=node('div','card-primary-actions');
    const view=node('a','button card-view',t('Открыть','Open'));view.href=href;
    const more=node('details','card-more'),toggle=document.createElement('summary');
    toggle.title=t('Ещё','More');toggle.setAttribute('aria-label',toggle.title+' · '+item.name);toggle.append(icon('more'));
    const menu=node('div','card-more-panel'),remove=node('button','card-menu-action card-menu-danger');
    remove.type='button';remove.append(icon('trash'),t('Удалить эскиз','Delete sketch'));
    remove.onclick=async()=>{
      more.open=false;toggle.focus();
      if(!confirm(t('Удалить эскиз из аккаунта? ','Delete this sketch from your account? ')+item.name))return;
      remove.disabled=true;
      const owner=account()?.id;
      try {
        await api('/api/sketch-projects/'+encodeURIComponent(item.id),{method:'DELETE',headers:{'If-Match':'"'+item.revision+'"'}});
        void forgetSketchArchive(owner,item.id);
        if(owner!==account()?.id)return;
        projects=projects?.filter(s=>s.id!==item.id)??null;
        render();await reload();
      }catch(e){
        if(owner!==account()?.id)return;
        toast(e.message);
        if(e.status===409)await reload();
      }finally{remove.disabled=false;}
    };
    menu.append(remove);more.append(toggle,menu);row.append(view,more);actions.append(row);
    bottom.append(node('span','',dates.format(item.updatedAt)+t(' · Ред. ',' · Rev. ')+item.revision),actions);
    article.append(open,bottom);return article;
  }
  function render() {
    const count=element('library-sketch-count');
    count.hidden=projects===null;count.textContent=projects?.length??'';
    if(!active())return;
    const heading=element('library-count');
    heading.hidden=count.hidden;heading.textContent=count.textContent;
    const pending=state==='pending';
    element('sketch-grid').setAttribute('aria-busy',String(pending));
    element('sketch-loading').hidden=!pending;
    element('sketch-refresh').disabled=pending;
    element('sketch-list-error').hidden=state!=='error';
    const search=element('sketch-search').value.trim().toLocaleLowerCase(language);
    const hits=(projects??[]).filter(p=>p.name.toLocaleLowerCase(language).includes(search));
    element('sketch-empty').hidden=state!=='ready'||projects.length>0;
    element('sketch-no-results').hidden=state!=='ready'||!projects.length||hits.length>0;
    const balance=element('header-sketch-quota');
    balance.hidden=!quota;
    balance.textContent=!quota?'':quota.mode==='free'
      ?t('Доступно новых эскизов: ','New sketches available: ')+quota.remaining+' / '+quota.max
      :t('Новые эскизы без ограничений','Unlimited new sketches');
    element('library-tab-status').textContent=state==='ready'?t('Эскизов: ','Sketches: ')+hits.length+' / '+projects.length:'';
    element('sketch-grid').replaceChildren(...hits.map(card));
  }
  function cancel() { loading?.abort();loading=null;if(state==='pending')state=projects?'ready':'idle'; }
  function reset() {
    cancel();projects=null;quota=null;state='idle';
    element('sketch-search').value='';element('sketch-grid').replaceChildren();
    element('sketch-draft').hidden=true;element('library-sketch-count').hidden=true;
    element('header-sketch-quota').hidden=true;
  }
  async function reload({silent=false}={}) {
    const owner=account()?.id;
    if(!owner||!active()||(loading&&silent))return;
    cancel();
    const task=new AbortController();
    loading=task;
    if(!silent||!projects){state='pending';render();}
    if(!silent)import('./sketch/draft.js').then(m=>m.hasDraft(owner)).then(exists=>{
      if(!task.signal.aborted&&owner===account()?.id)element('sketch-draft').hidden=!exists;
    }).catch(()=>{});
    try {
      const next=await request('/api/sketch-projects',30000,task.signal);
      if(task.signal.aborted||owner!==account()?.id)return;
      const changed=state!=='ready'||projects?.length!==next.projects.length
        ||next.projects.some((item,i)=>projects[i].id!==item.id||projects[i].revision!==item.revision||projects[i].sourceFormat!==item.sourceFormat)
        ||JSON.stringify(quota)!==JSON.stringify(next.quota);
      projects=next.projects;quota=next.quota;state='ready';
      if(changed)render();
    }catch {
      if(!task.signal.aborted&&owner===account()?.id&&(!silent||!projects)){state='error';render();}
    }finally{if(loading===task)loading=null;}
  }
  element('sketch-search').oninput=render;
  element('sketch-refresh').onclick=element('sketch-retry').onclick=()=>reload();
  return {reload,render,reset,cancel};
}
