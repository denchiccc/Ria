import {isProfilePart} from './document-panel-kinds.js';
import {isGolaPart,isProductionPanel} from './document-production-kinds.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
// A board with machining for a fitting is still a manufactured board. Native
// hardware categories are checked first, so a wooden purchased handle remains
// hardware when BAZIS identifies it explicitly.
const board=/(?:^|[^\p{L}])(?:л?дсп|л?мдф|хдф|двп|лдф)(?:[^\p{L}]|$)|фанер|массив|древес|деревян|стекл|зеркал|камень|кварц|акрил|\b(?:plywood|wood|glass|mirror|stone)\b/iu;
const metal=/алюмин|металл|сталь|стальн|оцинк|\b(?:alumin(?:i)?um|metal|steel)\b/iu;
const fitting=/^(?:(?:комплект|система|мебельн[\p{L}]*|дверн[\p{L}]*)\s+)*(?:навес[\p{L}]*|подвес[\p{L}]*|завес[\p{L}]*|звес[\p{L}]*|направляющ[\p{L}]*|петл[\p{L}]*|ручк[\p{L}]*|ножк[\p{L}]*|подпятник[\p{L}]*|полкодержател[\p{L}]*|доводчик[\p{L}]*|толкател[\p{L}]*|газлифт[\p{L}]*|подъ?[её]мник[\p{L}]*|метабокс[\p{L}]*|тандембокс[\p{L}]*|сушилк[\p{L}]*|посудосуш[\p{L}]*|hinge|handle|knob|drawer\s+(?:runner|slide)|tandembox)(?=$|[^\p{L}])/iu;
const rail=/(?:^|[^\p{L}])(?:планк[\p{L}]*|рейк[\p{L}]*|шина|шины|rail)(?=$|[^\p{L}])/iu;
const fittingContext=/навес|подвес|завес|звес|направляющ|монтажн|ответн|\b(?:hanging|mounting|suspension)\b/iu;
const explicitRail=/^(?:(?:монтажн|ответн|креп[её]жн)[\p{L}]*\s+(?:планк|рейк|шин)|(?:планк|рейк|шин)[\p{L}]*\s+(?:монтажн|ответн|креп[её]жн)|(?:hanging|mounting|suspension)\s+rail)/iu;

/** A physical fitting stored as a panel/profile is a purchase, not a workshop
 * panel. This never mutates or drops the record: callers move it to hardware
 * inventory and keep its source node for rendering and instance quantities. */
export function isPurchasedDocumentPart(part){
  if(!part)return false;
  // Source PRO100 names do not establish a bought component or a fitting role.
  for(let node=part.node;node;node=node.parent)if(node.userData?.sourceFormat==='pro100')return false;
  const data=part.node?.userData||{};
  if(data.category==='hardware'||[3001,4001].includes(data.type))return true;
  // These linear profiles already have a dedicated cut-length schedule.
  if(isGolaPart(part))return false;
  const name=clean(part.name||part.node?.name),material=clean(part.material||part.drawing?.material||data.drawing?.material);
  if(board.test(material))return false;
  if(fitting.test(name)||fitting.test(material))return true;
  if(explicitRail.test(name)||explicitRail.test(material))return true;
  const text=`${name} ${material}`;
  if(rail.test(text)&&metal.test(text))return true;
  if(isProfilePart({...part,material})&&rail.test(text)&&fittingContext.test(text))return true;
  // A profile for LEDs is an identifiable bought component. Generic profile
  // names are insufficient: they also describe aluminium facade frames.
  return isProfilePart({...part,material})&&/(?:\bled\b|светодиод|(?:св\.?|сд)\s*лент)/iu.test(text);
}

/** Assembly sheets are for manufactured modules. Inventory-only groups stay
 * in the report/BOM but must not receive a cabinet number or exploded views.
 * Confirmed frame records preserve frames even when all pieces are profiles. */
export function isDocumentAssemblyModule(module,{frameFacades=[]}={}){
  const parts=module?.parts||[];
  if(!parts.length)return false;
  const nodes=new Set(parts.map(part=>part.node).filter(Boolean));
  if(Array.from(frameFacades).some(frame=>{
    if(frame.parts?.some(part=>parts.includes(part)||nodes.has(part.node)))return true;
    // Standalone overall views have PanelVisibility's confirmed source nodes,
    // before document records exist. Accept those same boundaries as well.
    const source=frame.node||frame;
    for(const part of parts)for(let node=part.node;node;node=node.parent)if(node===source)return true;
    return false;
  }))return true;
  return parts.some(part=>{
    if(isPurchasedDocumentPart(part))return false;
    // A wooden moulding can also use BAZIS's extrusion storage type. Storage
    // alone must not turn a manufactured wooden rail into a bought metal one.
    if(board.test(clean(part.material||part.drawing?.material||part.node?.userData?.drawing?.material)))return true;
    if(isGolaPart(part))return false;
    if(isProductionPanel(part))return true;
    // Keep unfamiliar manufactured geometry rather than silently dropping it.
    return !isProfilePart(part)&&!['hardware','object'].includes(part.node?.userData?.category);
  });
}
