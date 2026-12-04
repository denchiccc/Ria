// Mirror takes precedence over glass, e.g. "Стекло зеркальное 4 мм".
export const isMirrorName=name=>/(?:^|[^a-zа-яё])(?:зеркал[а-яё]*|mirror(?:ed)?)(?=$|[^a-zа-яё])/iu.test(name||'');
export function mirrorFinish(name=''){
  return {color:/бронз|bronze/i.test(name)?'#c7b39c':/графит|сер[ыо]|grey|gray|ч[её]рн/i.test(name)?'#919ba2':'#edf2f3',metalness:1,roughness:.025,transparent:false,opacity:1,depthWrite:true};
}
export const isMirrorMaterial=m=>!!m&&!m.userData?.hardware&&(m.userData?.mirror||isMirrorName(m.userData?.bazisMaterial||m.name));
