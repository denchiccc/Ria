// Infer only a single plausible stock format explicitly present in the material
// name. Dimensions of profiles and edging are too narrow to qualify as sheets.
export function inferSheetFormat(name,thickness){
  const formats=new Map();
  const groups=String(name??'').matchAll(/(?:^|[^\d.,])(\d+(?:[.,]\d+)?(?:\s*(?:мм|mm)?\s*[xх×*]\s*\d+(?:[.,]\d+)?)+)/giu);
  for(const match of groups){
    const dimensions=match[1].match(/\d+(?:[.,]\d+)?/g).map(value=>Number(value.replace(',','.')));
    if(dimensions.length===3){
      const thin=dimensions.findIndex(value=>value>0&&value<=100&&(!Number.isFinite(thickness)||Math.abs(value-thickness)<.05));
      if(thin<0)continue;
      dimensions.splice(thin,1);
    }
    if(dimensions.length!==2||dimensions.some(value=>value<300||value>10000))continue;
    const length=Math.max(...dimensions),width=Math.min(...dimensions);
    formats.set(`${length}:${width}`,{length,width});
  }
  return formats.size===1?[...formats.values()][0]:null;
}

export function materialSheetSettings(material,settings){
  const saved={included:true,respectGrain:true,length:null,width:null,grainAxis:'x',...settings};
  const inferred=inferSheetFormat(material.material,material.thickness);
  for(const field of ['length','width']){
    if(!Number.isFinite(saved[field])&&saved[field+'Manual']!==true&&inferred)saved[field]=inferred[field];
  }
  return saved;
}
