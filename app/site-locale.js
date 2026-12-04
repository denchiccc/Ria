// The same preference selects the HTML, JavaScript controls and exported documents.
const cookieName='mv_language';
let selectedLanguage;
export function getLanguage(){
  if(selectedLanguage)return selectedLanguage;
  if(typeof document==='undefined')return 'ru';
  return selectedLanguage=document.documentElement?.lang==='en'||/(?:^|;\s*)mv_language=en(?:;|$)/.test(document.cookie||'')?'en':'ru';
}
export function setLanguage(language){
  if(language!=='en'&&language!=='ru')throw new RangeError('Unsupported language');
  selectedLanguage=language;
  if(typeof document!=='undefined'){
    document.cookie=cookieName+'='+language+'; Path=/; Max-Age=31536000; SameSite=Lax'+(globalThis.location?.protocol==='https:'?'; Secure':'');
    document.documentElement.lang=language;
  }
}
const common={
  'Печать листа':'Print sheet','Печать':'Print','Скачать PDF':'Download PDF','Рассчитать раскрой':'Calculate cutting plan',
  'Личный кабинет':'My account','Тариф и оплата':'Plan and billing','Сохранить':'Save','Закрыть':'Close','Отмена':'Cancel',
  'Загрузка…':'Loading…','Назад':'Back','Далее':'Next','Язык':'Language','Горячие клавиши':'Keyboard shortcuts'
};
export function translate(text,language=getLanguage()){
  return language==='en'&&Object.hasOwn(common,text)?common[text]:text;
}
