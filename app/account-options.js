import { priceKopecks, formatPrice } from './model-price.js';
const $ = id => document.getElementById(id);
export function installAccountOptions({api, getModel, busy, priceChanged}) {
  const priceDialog=document.createElement('dialog');priceDialog.id='price-dialog';priceDialog.className='app-dialog';priceDialog.setAttribute('aria-labelledby','price-title');
  priceDialog.innerHTML=`<h2 id="price-title">Стоимость изделия</h2><p id="price-model-name"></p><form id="price-form"><label class="price-check"><input id="price-enabled" type="checkbox"> Указать стоимость</label><div id="price-field" class="form-field"><label for="price-amount">Стоимость, ₽</label><input id="price-amount" inputmode="decimal" maxlength="12" placeholder="Например, 150000"></div><p class="control-hint">Стоимость видят пользователи, которым вы открыли доступ к модели, и посетители по публичной ссылке.</p><p id="price-error" class="form-error" role="alert" hidden></p><div class="dialog-actions"><button id="price-cancel" class="button secondary" type="button">Отмена</button><button id="price-save" class="button primary" type="submit">Сохранить стоимость</button></div></form>`;
  document.body.append(priceDialog);
  let priceModelId=null;
  const priceToggle=()=>{$('price-field').hidden=!$('price-enabled').checked;$('price-amount').disabled=!$('price-enabled').checked;$('price-amount').required=$('price-enabled').checked;};
  $('edit-model-price').onclick=()=>{
    const model=getModel();if(!model?.canManage||busy())return;priceModelId=model.id;
    $('price-model-name').textContent=model.title;$('price-enabled').checked=model.priceKopecks!=null;
    $('price-amount').value=model.priceKopecks!=null?String(model.priceKopecks/100):'';$('price-error').hidden=true;priceToggle();priceDialog.showModal();
  };
  $('price-enabled').onchange=priceToggle;$('price-cancel').onclick=()=>priceDialog.close();
  $('price-form').onsubmit=async event=>{
    event.preventDefault();const id=priceModelId;if(!id||busy())return;
    $('price-error').hidden=true;
    try {
      const value=$('price-enabled').checked?$('price-amount').value.trim():null;priceKopecks(value);
      $('price-save').disabled=true;$('price-save').textContent='Сохраняем…';
      const result=await api(`/api/models/${id}/price`,{method:'PATCH',data:{priceRoubles:value}});
      priceDialog.close();priceChanged(result.model);
    }catch(e){$('price-error').textContent=e.message;$('price-error').hidden=false;}
    finally{$('price-save').disabled=false;$('price-save').textContent='Сохранить стоимость';}
  };
  const uploadToggle=()=>{$('new-model-price-field').hidden=!$('new-model-price-enabled').checked;$('new-model-price').disabled=!$('new-model-price-enabled').checked;};
  $('new-model-price-enabled').onchange=uploadToggle;
  return {
    resetUpload(){ $('new-model-price-enabled').checked=false;$('new-model-price').value='';$('new-model-error').hidden=true;uploadToggle(); },
    uploadPrice(){const value=$('new-model-price-enabled').checked?$('new-model-price').value.trim():null;priceKopecks(value);return value;},
    clear(){priceDialog.close();priceModelId=null;$('viewer-price').hidden=true;$('viewer-price').textContent='';$('edit-model-price').hidden=true;},
    showPrice(model){
      const value=model?.priceKopecks,show=value!=null;
      $('viewer-price').hidden=!show;$('viewer-price').textContent=show?`Стоимость изделия: ${formatPrice(value)}`:'';
      $('edit-model-price').hidden=!model?.canManage;$('edit-model-price').textContent=show?`Стоимость: ${formatPrice(value)}`:'Указать стоимость';
    }
  };
}
