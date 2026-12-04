// B3D commonly stores only the material name. These are explicitly named-color
// fallbacks, never an assertion that the original library's RGB was embedded.
export function namedMaterialColor(name='') {
  const text=String(name).split(/[\r\n]/)[0].toLowerCase().replace(/ё/g,'е').trim();
  const metal={хром:'#bfc3c6',никель:'#b8b8ae',сталь:'#a9adb0',металл:'#a9adb0',алюминий:'#c5c8ca','металл оцинкованный':'#bbc0c2','нержавеющая сталь':'#b7babc'};
  if(Object.hasOwn(metal,text))return metal[text];
  // "Дуб белый" and "RAL 9010" need their actual library image.
  const simple=text.replace(/^(?:пластмасса|пластик)\s+/,'').replace(/\s+(?:пластмасса|пластик)$/,'');
  const colors={черный:'#242424',черная:'#242424',белый:'#f5f5f5',белая:'#f5f5f5',серый:'#808080',серая:'#808080','темно-серый':'#505050','темно-серая':'#505050','светло-серый':'#bfbfbf','светло-серая':'#bfbfbf',красный:'#c62828',красная:'#c62828',синий:'#2456a6',синяя:'#2456a6',зеленый:'#357544',зеленая:'#357544',желтый:'#e5bf28',желтая:'#e5bf28',бежевый:'#d4c6a6',бежевая:'#d4c6a6'};
  return Object.hasOwn(colors,simple)?colors[simple]:null;
}
export function withMaterialDefaults(material) {
  if(material.hasTexture||material.mode==='color')return material;
  const color=namedMaterialColor(material.name);
  return color?{...material,mode:'color',color,colorSource:'name'}:material;
}
export const canAutoTexture = material => !material.hasTexture && (material.mode!=='color'||material.colorSource==='name');
