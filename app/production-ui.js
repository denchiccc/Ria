const date=value=>new Date(value).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
export function installProduction({api,changed}){
  const dialog=document.createElement('dialog');dialog.className='app-dialog production-dialog';dialog.setAttribute('aria-labelledby','production-heading');
  dialog.innerHTML=`<form id="production-form">
    <h2 id="production-heading">Этап производства</h2><p id="production-model-name"></p>
    <p class="production-help">Пользователи с доступом к модели и посетители по ссылке увидят текущий этап и фото. Можно обновлять по мере изготовления.</p>
    <fieldset id="production-fields" disabled>
      <label class="form-field" for="production-stage">Текущий этап<input id="production-stage" maxlength="120" placeholder="Например, на ЧПУ" required></label>
      <label class="form-field" for="production-note">Комментарий <span>необязательно</span><textarea id="production-note" rows="3" maxlength="2000" placeholder="Что уже сделано и что дальше"></textarea></label>
      <div class="form-field"><label for="production-photo">Фото производства <span>необязательно</span></label><input id="production-photo" type="file" accept="image/jpeg,image/png,image/webp"><span class="production-help">JPG, PNG или WEBP до 8 МБ.</span></div>
      <div id="production-preview" hidden><img id="production-preview-image" alt="Фото текущего этапа производства"><button id="production-remove-image" type="button" class="button secondary">Убрать фото</button></div>
      <label class="production-visible"><input id="production-visible" type="checkbox" checked> Показывать получателям модели</label>
    </fieldset>
    <p id="production-error" class="form-error" role="alert" hidden></p><p id="production-progress" role="status"></p>
    <div class="dialog-actions"><button id="production-cancel" type="button" class="button secondary">Отмена</button><button id="production-save" type="submit" class="button primary" disabled>Сохранить этап</button></div>
  </form>`;
  document.body.append(dialog);
  const $=id=>dialog.querySelector('#production-'+id),block=document.createElement('section');block.className='production-status';block.setAttribute('aria-label','Текущий этап производства');block.hidden=true;
  let model=null,version=0,imageChange,previewUrl='',busy=false,generation=0,lastKey='';
  const error=message=>{$('error').textContent=message;$('error').hidden=!message;};
  function preview(url){previewUrl=url;$('preview').hidden=!url;if(url)$('preview-image').src=url;else $('preview-image').removeAttribute('src');}
  function close(){generation++;dialog.close();model=null;imageChange=undefined;preview('');$('photo').value='';busy=false;}
  function controls(disabled){$('fields').disabled=disabled;$('save').disabled=disabled;$('cancel').disabled=busy;}
  $('cancel').onclick=()=>{if(!busy)close();};
  dialog.addEventListener('cancel',event=>{event.preventDefault();if(!busy)close();});
  $('visible').onchange=()=>{$('stage').required=$('visible').checked;};
  $('remove-image').onclick=()=>{imageChange=null;preview('');$('photo').value='';};
  $('photo').onchange=async()=>{
    const file=$('photo').files[0];if(!file)return;error('');
    if(file.size>8*1024**2||!['image/jpeg','image/png','image/webp'].includes(file.type)){error('Выберите фото JPG, PNG или WEBP до 8 МБ.');$('photo').value='';return;}
    const current=generation;busy=true;controls(true);$('progress').textContent='Подготавливаем фото…';
    try{
      const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Не удалось прочитать фото.'));reader.readAsDataURL(file);});
      if(current!==generation)return;imageChange=url.slice(url.indexOf(',')+1);preview(url);
    }catch(e){if(current===generation)error(e.message);}
    finally{if(current===generation){busy=false;controls(false);$('progress').textContent='';}}
  };
  $('form').onsubmit=async event=>{
    event.preventDefault();if(busy||!model)return;const current=generation,id=model.id;
    busy=true;controls(true);error('');$('progress').textContent='Сохраняем этап…';
    try{
      const result=await api(`/api/models/${id}/production`,{method:'PUT',data:{stage:$('stage').value,note:$('note').value,visible:$('visible').checked,expectedVersion:version,...(imageChange!==undefined?{image:imageChange}:{})}});
      if(current!==generation)return;close();changed(id,result.production);
    }catch(e){if(current===generation)error(e.message==='Failed to fetch'?'Нет связи с сервером. Изменения не сохранены, попробуйте ещё раз.':e.message);}
    finally{if(current===generation){busy=false;controls(false);$('progress').textContent='';}}
  };
  async function open(next){
    if(!next.canManage)return;
    close();model=next;const current=++generation;version=0;error('');$('form').reset();preview('');$('stage').required=true;
    $('model-name').textContent=next.title;$('progress').textContent='Загружаем текущий этап…';controls(true);dialog.showModal();
    try{
      const {production}=await api(`/api/models/${next.id}/production`);if(current!==generation)return;
      version=production?.version||0;$('stage').value=production?.stage||'';$('note').value=production?.note||'';$('visible').checked=production?.visible??true;$('stage').required=$('visible').checked;
      if(production?.hasImage)preview(`/api/models/${next.id}/production/image?v=${version}`);
      controls(false);$('stage').focus();$('progress').textContent='';
    }catch(e){if(current===generation){error(e.message);$('progress').textContent='';}}
  }
  function show(next,base){
    const p=next?.production,key=JSON.stringify([next?.id,p,base,next?.canManage]);if(key===lastKey)return;lastKey=key;
    block.replaceChildren();block.hidden=!p?.stage;document.querySelector('.sidebar').prepend(block);
    if(!p?.stage)return;
    const details=document.createElement('details'),summary=document.createElement('summary'),heading=document.createElement('span'),label=document.createElement('span'),title=document.createElement('strong'),updated=document.createElement('small');
    label.className='production-label';label.textContent=p.visible?'Этап производства':'Этап скрыт у получателей';title.textContent=p.stage;updated.textContent='Обновлено '+date(p.updatedAt);heading.append(label,title,updated);
    summary.append(heading);details.append(summary);
    const content=document.createElement('div');content.className='production-content';
    if(p.note){const note=document.createElement('p');note.textContent=p.note;content.append(note);}
    if(p.hasImage){
      const url=base+'/production/image?v='+p.version,thumb=document.createElement('img'),photo=document.createElement('img');
      thumb.src=url;thumb.alt='Фото производства';thumb.className='production-thumb';summary.append(thumb);
      photo.src=url;photo.alt='Фото текущего этапа: '+p.stage;photo.width=p.width;photo.height=p.height;photo.loading='lazy';content.append(photo);
    }
    const hint=document.createElement('span');hint.className='production-expand';hint.textContent='Подробнее';summary.append(hint);
    if(!p.note&&!p.hasImage){const note=document.createElement('p');note.textContent='Текущий этап указан владельцем проекта.';content.append(note);}
    details.append(content);block.append(details);
    if(next.canManage){const edit=document.createElement('button');edit.type='button';edit.className='text-button';edit.textContent='Изменить этап';edit.onclick=()=>open(next);block.append(edit);}
  }
  function card(next){
    const p=next.production;if(!next.canManage&&!p?.stage)return null;
    const row=document.createElement(next.canManage?'button':'div');row.className='card-production';
    const label=document.createElement('span'),value=document.createElement('strong');label.textContent='Этап производства';value.textContent=p?.stage?(p.visible?'':'Скрыт · ')+p.stage:'Указать этап';row.append(label,value);
    if(next.canManage){row.type='button';row.setAttribute('aria-label',`Этап производства: ${next.title}`);row.onclick=()=>open(next);}
    return row;
  }
  return {open,show,card,clear(){close();block.hidden=true;block.replaceChildren();lastKey='';}};
}
