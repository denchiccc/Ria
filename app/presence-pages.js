import {ANALYTICS_PAGES} from './analytics-policy.js';

// Only coarse sections cross the network, never a model ID, share token or URL.
export const PRESENCE_PAGES=Object.freeze({
  home:'Главная',library:'Библиотека',model:'Просмотр модели',shared:'Модель по ссылке',
  embed:'Встроенная модель',estimates:'КП и сметы',admin:'Админка',
  login:'Вход',register:'Регистрация',approval:'Ожидает одобрения',guide:'Инструкция',article:'Статья',demo:'Демо'
});
export function presencePage({pathname,hash=''},doc){
  if(pathname==='/app.html'){
    if(doc?.getElementById('auth-page')?.hidden===false)return hash==='#register'||hash==='#verify-email'?'register':'login';
    if(doc?.getElementById('approval-page')?.hidden===false)return 'approval';
    const route=hash.slice(1).split('/')[0];
    const routes={share:'shared',model:'model',admin:'admin',login:'login',register:'register','verify-email':'register'};
    return Object.hasOwn(routes,route)?routes[route]:'library';
  }
  if(pathname==='/embed.html')return 'embed';
  if(pathname==='/estimates.html')return 'estimates';
  if(pathname==='/'||pathname==='/index.html')return 'home';
  if(pathname==='/guide.html')return 'guide';
  if(pathname==='/demo.html')return 'demo';
  return ANALYTICS_PAGES.includes(pathname)?'article':null;
}
