// Physical key codes keep shortcuts stable in Russian and English layouts.
export const DESKTOP_SHORTCUT_MEDIA = '(min-width: 901px) and (hover: hover) and (pointer: fine)';
export const SHORTCUT_ACTIONS = [
  ['xray','Рентген','KeyX','Просмотр'],
  ['highlight','Подсветить крепёж','KeyL','Просмотр'],
  ['textures','Текстуры','KeyT','Просмотр'],
  ['edges','Контуры деталей','KeyC','Просмотр'],
  ['grid','Сетка основания','KeyG','Просмотр'],
  ['dimensions','Размеры из БАЗИС','Shift+KeyD','Просмотр'],
  ['clearSelection','Снять выделение детали','Space','Просмотр'],
  ['ruler','Линейка: включить / завершить','KeyM','Измерения'],
  ['rulerElements','Расстояние между элементами','Shift+KeyM','Измерения'],
  ['rulerFloor','Расстояние до нуля проекта','Shift+KeyG','Измерения'],
  ['rulerClear','Очистить измерение','Shift+KeyC','Измерения'],
  ['area','Площадь панелей','Shift+KeyA','Измерения'],
  ['hideSelected','Выбрать детали или группы / скрыть выбранные','KeyH','Скрыть'],
  ['facades','Скрыть фасады','KeyD','Скрыть'],
  ['backs','Скрыть задние стенки','KeyB','Скрыть'],
  ['restore','Показать скрытые детали и группы','Shift+KeyH','Скрыть'],
  ['rooms','Окружение помещения','KeyW','Вид'],
  ['objects','3D-объекты','KeyO','Вид'],
  ['hardware','Крепёж и фурнитура','KeyK','Вид'],
  ['helpers','Вспомогательные объекты','Shift+KeyO','Вид'],
  ['animate','Открыть / закрыть анимацию','KeyA','Движение'],
  ['pause','Пауза анимации','Shift+KeyP','Движение'],
  ['explode','Разнести / собрать детали','KeyE','Движение'],
  ['fit','Вписать модель','KeyF','Камера'],
  ['iso','Перспектива','Digit1','Камера'],
  ['front','Вид спереди','Digit2','Камера'],
  ['side','Вид слева','Digit3','Камера'],
  ['top','Вид сверху','Digit4','Камера'],
  ['isometric','Изометрия','Digit5','Камера'],
  ['zoomIn','Приблизить','Equals','Камера'],
  ['zoomOut','Отдалить','Minus','Камера'],
  ['fullscreen','Полный экран','Shift+KeyF','Камера'],
].map(([id,label,binding,group])=>({id,label,binding,group}));

const validBinding = value => typeof value==='string' && /^(Shift\+)?(Key[A-Z]|Digit[0-9])$|^(Equals|Minus|Space)$/.test(value);
export function defaultShortcuts() {
  return {enabled:true,showHints:true,bindings:Object.fromEntries(SHORTCUT_ACTIONS.map(a=>[a.id,a.binding]))};
}
export function readShortcuts(raw) {
  const result=defaultShortcuts();
  try {
    const saved=JSON.parse(raw);
    if(saved?.version!==1 || !saved.bindings || typeof saved.bindings!=='object')return result;
    result.enabled=saved.enabled!==false;
    result.showHints=saved.showHints!==false;
    // Reserve explicit user choices before filling in newly added defaults.
    const used=new Set();
    for(const action of SHORTCUT_ACTIONS){
      const value=saved.bindings[action.id];
      if(value===null || validBinding(value) && !used.has(value)){
        result.bindings[action.id]=value;if(value)used.add(value);
      }else result.bindings[action.id]=undefined;
    }
    for(const action of SHORTCUT_ACTIONS)if(result.bindings[action.id]===undefined){
      result.bindings[action.id]=used.has(action.binding)?null:action.binding;
      if(result.bindings[action.id])used.add(action.binding);
    }
  } catch { /* A blocked or old browser preference must never break the viewer. */ }
  return result;
}
export function bindingFromEvent(event) {
  if(event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.keyCode===229)return null;
  let code=event.code;
  if(code==='NumpadAdd')code='Equals';
  if(code==='NumpadSubtract')code='Minus';
  if(code==='Equals'||code==='Minus')return code;
  const value=(event.shiftKey?'Shift+':'')+code;
  return validBinding(value)?value:null;
}
const russian='ФИСВУАПРШОЛДЬТЩЗЙКЫЕГМЦЧНЯ';
export function bindingLabel(binding) {
  if(!binding)return 'Не задано';
  if(binding==='Space')return 'Пробел';
  const shift=binding.startsWith('Shift+'),code=binding.replace('Shift+','');
  const key=code.startsWith('Key')?`${code.slice(3)} / ${russian[code.charCodeAt(3)-65]}`:code.startsWith('Digit')?code.slice(5):code==='Equals'?'+':'−';
  return (shift?'Shift + ':'')+key;
}
export function shortcutConflict(bindings,id,binding) {
  return binding && SHORTCUT_ACTIONS.find(a=>a.id!==id && bindings[a.id]===binding);
}
export function isTypingTarget(target) {
  if(!target)return false;
  if(target.isContentEditable)return true;
  return Boolean(target.closest?.('textarea, select, input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), [contenteditable]:not([contenteditable=false]), [role=textbox], [role=combobox], [role=slider], [role=spinbutton]'));
}
export function canUseShortcuts(event,{desktop,ready,enabled,dialogOpen,editing=false}) {
  return desktop && ready && enabled && !dialogOpen && !editing && !event.defaultPrevented && !event.repeat && !event.isComposing && event.keyCode!==229 && !isTypingTarget(event.target);
}
