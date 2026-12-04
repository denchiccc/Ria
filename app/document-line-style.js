export const DOCUMENT_LINE_COLORS=Object.freeze([
  {value:'#bcc3bf',label:'Серый'},
  {value:'#86aa91',label:'Бледно-зелёный'},
  {value:'#397d4a',label:'Зелёный'},
  {value:'#b74b43',label:'Красный'},
  {value:'#426fa6',label:'Синий'},
  {value:'#9b7a12',label:'Жёлтый'},
].map(Object.freeze));

export function normalizeDocumentLineStyle(style){
  if(style?.factoryTemplate==='production-bazis')return {hiddenLineColor:'#c0c0c0',factoryTemplate:'production-bazis'};
  const color=typeof style?.hiddenLineColor==='string'?style.hiddenLineColor.trim().toLowerCase():'';
  return {hiddenLineColor:DOCUMENT_LINE_COLORS.find(item=>item.value===color)?.value||DOCUMENT_LINE_COLORS[0].value};
}

// XRayView already separates lines using the depth buffer. Only its hidden
// material passes receive the selected color; source meshes, dimensions,
// helper lines and visible contour materials are never recolored by a scan.
export function applyDocumentLineStyle(lines,style){
  const {hiddenLineColor,factoryTemplate}=normalizeDocumentLineStyle(style);
  lines.hidden.visible=true;lines.hardwareHidden.visible=true;
  lines.hidden.color.set(hiddenLineColor);lines.hardwareHidden.color.set(hiddenLineColor);
  lines.visible.color.set(factoryTemplate?'#000000':'#111111');lines.hardwareVisible.color.set(factoryTemplate?'#000000':'#111111');
}
