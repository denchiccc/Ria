// «Пол.» abbreviates «Полка», including numbered names such as «Пол.1».
// Match other furniture terms as whole words.
const furnitureName=/^[\s_]*пол\.|(?:^|[^\p{L}])(?:шкаф(?:а|у|ы|ов|ом|чик(?:а)?)?|тумб(?:а|ы|у|очка)|комод(?:а|ы)?|стеллаж(?:а|и)?|модул(?:ь|я|и|ей)|ящик(?:а|и|ов)?|корпус(?:а|ы|ов)?|гарнитур(?:а|ы)?|полк(?:а|и|у)|фасад(?:а|ы)?|боковин(?:а|ы|у)|cabinet(?:s)?|drawer(?:s)?|shelf|shelves)(?=$|[^\p{L}])/iu;
const roomNames=[
  ['wall',/^(?:(?:(?:наружная|внутренняя|левая|правая|задняя) стена|(?:наружные|внутренние) стены)|стен[аы]|walls?)(?=$|[\s_\-–—№#\d.(\[:])/iu],
  ['floor',/^(?:пол(?:ы)?|покрытие пола|напольное покрытие|floors?)(?=$|[\s_\-–—№#\d.(\[:])/iu],
  ['ceiling',/^(?:потолок|потолки|потолочная плита|(?:натяжной|подвесной) потолок|ceilings?)(?=$|[\s_\-–—№#\d.(\[:])/iu],
  ['room',/^(?:помещени[ея]|интерьер(?:ы)?|окружение|комната|room(?:s)?|interior|environment)(?:\s+(?:кухни|комнаты|квартиры))?(?=$|\s*[\-–—№#\d.(\[:])/iu],
];
export function roomNameKind(name){
  const normalized=String(name??'').trim().replace(/[\s_]+/gu,' ');
  if(furnitureName.test(normalized))return null;
  return roomNames.find(([,pattern])=>pattern.test(normalized))?.[0]??null;
}
function hasFurnitureChildren(node){
  for(const child of node.children||[]){
    if(!child.isGroup)continue;
    if(furnitureName.test(child.name))return true;
    if(!roomNameKind(child.name)&&child.userData?.type===1005&&child.userData.category==='group'){
      let manufactured=false;
      child.traverse(part=>{if(part.userData?.type===4002&&part.userData?.category==='part')manufactured=true;});
      if(manufactured)return true;
    }
    if(hasFurnitureChildren(child))return true;
  }
  return false;
}
export function namedRoomKind(node){
  const kind=roomNameKind(node?.name)??(
    node?.userData?.type===2004&&/^(?:визуализация|visualization)$/iu.test(node.parent?.name?.trim()??'')
      ?roomNameKind(node.userData.drawing?.material):null
  );
  if(!kind)return null;
  for(let parent=node;parent;parent=parent.parent){
    if(parent.userData?.type===4001||parent.userData?.category==='hardware'||(parent===node||parent.parent)&&furnitureName.test(parent.name))return null;
  }
  // Named room and wall folders can contain furniture along that wall.
  // Their separately named wall and floor geometry remains room context.
  if(kind==='room'&&node.userData?.category==='part')return null;
  if((kind==='room'||node.userData?.category==='group')&&hasFurnitureChildren(node))return null;
  return kind;
}
export function isDrawingFloor(node){for(let n=node;n;n=n.parent)if(namedRoomKind(n)==='floor')return true;return false;}
export function drawingRooms(root,rooms=new Set()){
  const excluded=new Set(rooms),candidates=new Set(rooms);
  root.traverse(node=>{
    const kind=namedRoomKind(node);if(node===root||!kind)return;
    excluded.add(node);
    if(kind!=='ceiling')candidates.add(node);
  });
  // Both explicit names and the viewer's detected anonymous room objects are
  // context only. Keep outer boundaries so a wall block containing a floor is
  // cloned once, and never let a named ceiling enable a room by accident.
  const roomObjects=new Set([...candidates].filter(node=>{
    if(node===root||roomNameKind(node.name)==='ceiling')return false;
    for(let p=node.parent;p;p=p.parent)if(candidates.has(p)&&roomNameKind(p.name)!=='ceiling')return false;
    return true;
  }));
  return {excluded,roomObjects};
}
