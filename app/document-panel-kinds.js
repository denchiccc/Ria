const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const board=/(?:^|[^\p{L}])(?:л?дсп|л?мдф|хдф|двп|лдф)(?:[^\p{L}]|$)|фанер|\bplywood\b/iu;
const metal=/алюмин|металлич|стальн|(?:^|\s)ал(?:\.|\s)|\balumin(?:i)?um\b|\bmetal\b|\bsteel\b/iu;
const profile=/^(?:профил(?:ь|я|и|ю|е)(?=\s|\d|[-_.:/]|$)|ал(?:\.|юмин[^ ]*)?\s+рамк|рамк[^ ]*\s+(?:алюмин|металл)|(?:aluminium|aluminum|metal)\s+(?:frame|profile)|(?:extruded\s+)?profile\b)/iu;
const useOnly=/(?:паз|вырез|отверст|фрезеров|посадоч|короб|тумб|шкаф|боков|дно|полк|опор|подложк|перемыч|ребро)/iu;
function directKind(value){
  const text=clean(value);
  if(/^(?:пристен(?:ок|к|н)|стенов(?:ая|ой)\s+панел|кухонн[^ ]*\s+фартук|фартук(?:и|ов)?(?:\s|$)|backsplash\b|splashback\b)/iu.test(text))return 'backsplash';
  if(/^(?:столеш(?:ниц|к)|countertop\b|worktop\b)/iu.test(text))return 'countertop';
  return null;
}

/** Purchased/extruded profiles can also be saved as panel type 4002. A slot
 * for a profile in an ordinary board is not a profile itself. */
export function isProfilePart(part){
  for(let node=part?.node;node;node=node.parent)if(node.userData?.sourceFormat==='pro100')return false;
  const type=part?.node?.userData?.type;if(type===2004)return true;
  const name=clean(part?.name||part?.node?.name),material=clean(part?.material||part?.drawing?.material);
  if(profile.test(material))return true;
  if(!board.test(material)&&profile.test(name)&&!/(?:^|\s)(?:под|для)\s+(?:профил|светодиод)/iu.test(name))return true;
  return !board.test(material)&&metal.test(material)&&/рамк|профил|\bframe\b|\bprofile\b/iu.test(material);
}

/** Purpose is read from the named panel/material or an explicit surface
 * assembly. Broad cabinet names and machining descriptions are not evidence. */
export function specialPanelKind(part){
  if(!part||isProfilePart(part))return null;
  const name=clean(part.name||part.node?.name),material=clean(part.material||part.drawing?.material);
  const own=directKind(name);if(own)return own;
  const fromMaterial=directKind(material);if(fromMaterial&&!useOnly.test(name))return fromMaterial;
  if(useOnly.test(name))return null;
  for(let node=part.node?.parent;node;node=node.parent){
    if(node.userData?.type!==1005)continue;
    const kind=directKind(node.name);if(kind)return kind;
    // A named cabinet is a structural boundary, not a hint about its surfaces.
    if(/короб|шкаф|тумб|пенал/iu.test(clean(node.name)))break;
  }
  return null;
}
