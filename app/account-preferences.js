import {readShortcuts} from './viewer-shortcuts.js';

const key=id=>'mebelview.viewer-shortcuts.v1.'+(id||'guest');
const pending=new Map();
export const accountShortcutKey=key;
export function readLocalShortcuts(id){try{return localStorage.getItem(key(id));}catch{return null;}}
function cacheShortcuts(id,value){try{localStorage.setItem(key(id),JSON.stringify(value));return true;}catch{return false;}}

export async function saveAccountPreferences(id,data,{initialize=false}={}){
  const response=await fetch('/api/account/preferences',{method:'PATCH',credentials:'same-origin',cache:'no-store',keepalive:true,
    headers:{'Content-Type':'application/json','X-Requested-With':'BazisView','X-Account-Id':id,...(initialize?{'If-None-Match':'*'}:{})},body:JSON.stringify(data)});
  if(!response.ok)throw Object.assign(Error(response.status===409?'Сочетания уже изменены на другом устройстве. Обновите страницу.':'Не удалось сохранить настройки аккаунта.'),{status:response.status});
  return (await response.json()).preferences;
}

// Serialise same-device edits and first-time imports. A second device may
// initialise concurrently: the first stored configuration wins the import.
function persist(user,shortcuts,initialize){
  const id=user.id;
  const write=async()=>{
    const data={shortcuts};
    if(!initialize&&user.preferences)data.previousShortcuts=user.preferences.shortcuts??null;
    const result=await saveAccountPreferences(id,data,{initialize});
    user.preferences??={};user.preferences.shortcuts=result.shortcuts;
    return result;
  };
  const request=pending.has(id)?pending.get(id).then(write,write):write();
  pending.set(id,request);
  return request.finally(()=>{if(pending.get(id)===request)pending.delete(id);});
}
export function loadAccountShortcuts(user,onImported){
  const id=user?.id,remote=user?.preferences?.shortcuts,raw=readLocalShortcuts(id);
  if(remote){cacheShortcuts(id,remote);return readShortcuts(JSON.stringify(remote));}
  const local=readShortcuts(raw);
  if(id&&raw&&user.preferences){
    const original=JSON.stringify(local);
    persist(user,{version:1,...local},true).then(preferences=>{
      if(JSON.stringify(readShortcuts(readLocalShortcuts(id)))!==original)return;
      user.preferences.shortcuts=preferences.shortcuts;cacheShortcuts(id,preferences.shortcuts);
      onImported?.(readShortcuts(JSON.stringify(preferences.shortcuts)));
    }).catch(()=>{}); // Browser-only settings still work if the account is offline.
  }
  return local;
}
export async function saveShortcuts(user,preferences){
  const id=user?.id,value={version:1,...preferences,bindings:{...preferences.bindings}};
  const cached=cacheShortcuts(id,value);
  if(!id){if(!cached)throw Error('Браузер не разрешил сохранить настройки.');return;}
  await persist(user,value,false);
}
