const $=id=>document.getElementById(id);
let model=null,link=null,busy=false,generation=0,createWithoutDrawings=false,createAllowDownload=false;
let adminMode=false,loaded=false;
let createWithoutPacks=false;
let qrUrl='',qrPending=false;
function linkUrl(){return `${adminMode?'/api/admin/models':'/api/models'}/${encodeURIComponent(model.id)}/public-link`;}
async function request(method='GET',input){const r=await fetch(linkUrl(),{method,cache:'no-store',headers:{'X-Requested-With':'BazisView',...(input?{'Content-Type':'application/json'}:{})},...(input?{body:JSON.stringify(input)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||'Не удалось изменить ссылку.');return d;}
const russianShareLetters={
  а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',
  к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',
  х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'
};
function namedShareUrl(rawUrl,title){
  const url=new URL(rawUrl);
  const transliterated=title.normalize('NFC').replace(/[а-яё]/giu,letter=>{
    const latin=russianShareLetters[letter.toLowerCase()];
    return letter===letter.toLowerCase()?latin:latin.charAt(0).toUpperCase()+latin.slice(1);
  });
  const project=transliterated.replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-|-$/g,'') || 'Model';
  url.searchParams.set('project',project);
  return url.href;
}
function renderQrButton(){
  const expanded=!$('public-link-qr-box').hidden;
  const button=$('public-link-qr');
  button.disabled=busy||qrPending;
  button.textContent=qrPending?'Создаём QR-код…':expanded?'Скрыть QR-код':'Показать QR-код';
  button.setAttribute('aria-expanded',String(expanded));
}
function clearQr(){
  qrUrl='';
  qrPending=false;
  $('public-link-qr-box').hidden=true;
  $('public-link-qr-image').removeAttribute('src');
  $('public-link-qr-download').removeAttribute('href');
  renderQrButton();
}
async function shareQrPng(url){
  const {encodeQr}=await import('./vendor/label-qr.js');
  const {modules,size}=await encodeQr(url);
  const margin=4;
  const scale=Math.ceil(768/(size+2*margin));
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=(size+2*margin)*scale;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#000';
  for(let row=0;row<size;row++){
    for(let col=0;col<size;col++){
      if(modules[row*size+col])ctx.fillRect((col+margin)*scale,(row+margin)*scale,scale,scale);
    }
  }
  return canvas.toDataURL('image/png');
}
function render(){
  const readOnly=adminMode&&!!link;
  $('public-link-value').value=link?namedShareUrl(link.url,model.title):'';$('public-link-box').hidden=!link;$('public-link-create').hidden=!!link;
  if(qrUrl&&qrUrl!==$('public-link-value').value)clearQr();
  else renderQrButton();
  const adminHint=$('public-link-admin-hint');
  if(adminHint)adminHint.hidden=!readOnly;
  $('public-link-revoke').hidden=adminMode||!link;$('public-link-saved').textContent=link?`Сохранили в библиотеку: ${link.savedBy}`:'';
  const noDrawings=link?link.noDrawings===true:createWithoutDrawings;
  $('public-link-drawings-option').hidden=false;
  $('public-link-no-drawings').checked=noDrawings;
  $('public-link-no-drawings').disabled=busy||!loaded||readOnly;
  $('public-link-no-packs').checked=noDrawings||(link?link.noCuttingDocuments===true:createWithoutPacks);
  $('public-link-no-packs').disabled=busy||!loaded||readOnly||noDrawings;
  $('public-link-download-option').hidden=false;
  $('public-link-download').checked=!noDrawings&&(link?link.allowDownload===true:createAllowDownload);
  $('public-link-download').disabled=busy||!loaded||readOnly||noDrawings;
  $('public-link-create').disabled=busy||!loaded;
  for(const id of ['public-link-revoke','public-link-copy','public-share-close'])$(id).disabled=busy;
}
export async function openPublicShare(next,{admin=false}={}){
  if(busy||(!admin&&!next.canManage))return;
  const id=++generation;
  model=next;link=null;loaded=false;adminMode=admin;createWithoutDrawings=false;createAllowDownload=false;createWithoutPacks=false;
  $('public-share-title').textContent=next.title;
  const owner=$('public-share-owner');
  if(owner){owner.hidden=!admin||!next.ownerName;owner.textContent=owner.hidden?'':`Владелец: ${next.ownerName}`;}
  $('public-link-error').hidden=true;$('public-revoke-confirm').hidden=true;
  busy=true;render();$('public-share-dialog').showModal();
  try{const result=await request();if(id===generation){link=result.link;loaded=true;}}
  catch(e){if(id===generation){$('public-link-error').textContent=e.message;$('public-link-error').hidden=false;}}
  finally{if(id===generation){busy=false;render();}}
}
async function saveLink(method,settings){
  const id=generation;
  busy=true;
  $('public-link-error').hidden=true;
  render();
  try{const result=await request(method,settings);if(id===generation)link=result.link;}
  catch(e){if(id===generation){$('public-link-error').textContent=e.message;$('public-link-error').hidden=false;}}
  finally{if(id===generation){busy=false;render();}}
}
$('public-link-create').onclick=async()=>{
  if(busy||!loaded||link)return;
  await saveLink('POST',{noDrawings:createWithoutDrawings,allowDownload:!createWithoutDrawings&&createAllowDownload,noCuttingDocuments:createWithoutPacks});
};
$('public-link-no-drawings').onchange=async()=>{
  if(busy||!loaded||(adminMode&&link))return;
  const noDrawings=$('public-link-no-drawings').checked;
  if(!link){createWithoutDrawings=noDrawings;render();return;}
  await saveLink('PATCH',{noDrawings});
};
$('public-link-download').onchange=async()=>{
  if(busy||!loaded||(adminMode&&link)||(link?link.noDrawings:createWithoutDrawings))return;
  const allowDownload=$('public-link-download').checked;
  if(!link){createAllowDownload=allowDownload;return;}
  await saveLink('PATCH',{allowDownload});
};
$('public-link-no-packs').onchange=async()=>{
  if(busy||!loaded||(adminMode&&link)||(link?link.noDrawings:createWithoutDrawings))return;
  const noCuttingDocuments=$('public-link-no-packs').checked;
  if(!link){createWithoutPacks=noCuttingDocuments;return;}
  await saveLink('PATCH',{noCuttingDocuments});
};
function prepareSharedModel(){
  fetch(linkUrl()+'/prepare',{method:'POST',headers:{'X-Requested-With':'BazisView'}}).catch(()=>{});
}
$('public-link-copy').onclick=async()=>{
  if(!link||busy)return;
  prepareSharedModel();
  try{await navigator.clipboard.writeText($('public-link-value').value);$('public-link-saved').textContent='Ссылка скопирована.';}
  catch{$('public-link-value').focus();$('public-link-value').select();$('public-link-saved').textContent='Скопируйте выделенную ссылку.';}
};
$('public-link-qr').onclick=async()=>{
  if(!link||busy||qrPending)return;
  if(qrUrl){clearQr();return;}
  const url=$('public-link-value').value;
  const id=generation;
  qrUrl=url;
  qrPending=true;
  renderQrButton();
  $('public-link-error').hidden=true;
  prepareSharedModel();
  try{
    const png=await shareQrPng(url);
    if(id!==generation||qrUrl!==url)return;
    $('public-link-qr-image').src=png;
    const download=$('public-link-qr-download');
    const filename=model.title.replace(/[^\p{L}\p{M}\p{N} _-]+/gu,' ').trim().slice(0,80);
    download.download=`QR — ${filename||'модель'}.png`;
    download.href=png;
    $('public-link-qr-box').hidden=false;
  }catch{
    if(id!==generation||qrUrl!==url)return;
    clearQr();
    $('public-link-error').textContent='Не удалось создать QR-код. Попробуйте ещё раз или скопируйте ссылку.';
    $('public-link-error').hidden=false;
  }finally{
    if(id===generation&&qrUrl===url){qrPending=false;renderQrButton();}
  }
};
$('public-link-revoke').onclick=()=>{if(link&&!adminMode&&!busy)$('public-revoke-confirm').hidden=false;};
$('public-revoke-cancel').onclick=()=>{$('public-revoke-confirm').hidden=true;};
$('public-revoke-yes').onclick=async()=>{
  if(busy||adminMode||!link)return;
  const id=generation;busy=true;$('public-revoke-yes').disabled=true;render();
  try{await request('DELETE');if(id===generation){link=null;createWithoutDrawings=false;createAllowDownload=false;createWithoutPacks=false;$('public-revoke-confirm').hidden=true;}}
  catch(e){if(id===generation){$('public-link-error').textContent=e.message;$('public-link-error').hidden=false;}}
  finally{if(id===generation){busy=false;$('public-revoke-yes').disabled=false;render();}}
};
$('public-share-close').onclick=()=>{if(!busy)$('public-share-dialog').close();};
$('public-share-dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
$('public-share-dialog').addEventListener('close',()=>{
  if($('public-share-dialog').open)return;
  generation++;
  model=null;link=null;busy=false;loaded=false;adminMode=false;
  $('public-link-value').value='';$('public-revoke-yes').disabled=false;
  clearQr();
});
