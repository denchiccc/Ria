import {getLanguage} from './site-locale.js';
import {englishDocumentLabels} from './document-locale-en.js';

// Only application-authored labels belong here. A model name, an ArtPos, a
// customer's stamp or any other supplied value passes through interpolation.
export function documentLabel(text){
  return documentLabelForLanguage(getLanguage(),text);
}

export function documentLabelForLanguage(language,text){
  if(language!=='en'||typeof text!=='string')return text;
  const key=text.trim(),english=englishDocumentLabels[key];
  return typeof english==='string'?text.replace(key,()=>english):text;
}

const productUnits=new Set(['шт.','шт','м','кв.м','м²','лист','листы','м.п.','компл.','п.м.','пог. м','мм']);
export function documentUnit(unit){return productUnits.has(unit)?documentLabel(unit):unit;}

// The importer supplies these names only for contours extracted from a panel's outline.
const contourCutoutNames=new Set(['Сквозной вырез контура','Угловой вырез контура','Вырез с края контура']);
export function documentCutoutName(cutout){
  return (!cutout.sourceKind||cutout.sourceKind==='edge-contour')&&contourCutoutNames.has(cutout.name)?documentLabel(cutout.name):cutout.name;
}

export function documentMessage(parts,...values){
  let result=documentLabel(parts[0]);
  for(const [index,value] of values.entries())result+=String(value)+documentLabel(parts[index+1]);
  return result;
}
