import {documentArchive,documentFileName} from './document-archive.js';
import {DEFAULT_WALL_THICKNESS,roomSurfaces,roomSurveyIssues} from './room-survey-geometry.js';

const colors = {
  wall: [0.86,0.84,0.79], floor: [0.68,0.60,0.49], ceiling: [0.91,0.91,0.88],
  'wall-edge': [0.74,0.72,0.67], feature: [0.37,0.55,0.70], obstacle: [0.64,0.55,0.42]
};
const EPSILON = 1e-5;
const difference = (a,b) => a.map((value,index)=>value-b[index]);
const dot = (a,b) => a.reduce((sum,value,index)=>sum+value*b[index],0);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = vector => vector.map(value=>value/Math.hypot(...vector));
const bazisPoint = ([x,y,z]) => [x,z,-y];
const edgeKey = (a,b) => a<b ? a+':'+b : b+':'+a;
const edgePairs = ([a,b,c]) => [[a,b],[b,c],[c,a]];

function compiledRoom(survey) {
  if(survey?.data?.schemaVersion!==1)throw Error('Версия замера не поддерживается.');
  const issues=roomSurveyIssues(survey.data);
  if(issues.length)throw Error(issues[0]);
  const surfaces=roomSurfaces(survey.data);
  if(!surfaces.length)throw Error('В замере нет геометрии для экспорта.');
  for(const surface of surfaces){
    if(!surface.points.every(point=>point.length===3&&point.every(Number.isFinite))
      ||!surface.triangles.every(triangle=>triangle.length===3
        &&triangle.every(index=>Number.isInteger(index)&&index>=0&&index<surface.points.length))){
      throw Error('Не удалось построить геометрию замера.');
    }
  }
  return surfaces;
}

function planeGroups(points,triangles,direction) {
  const groups=[];
  for(const triangle of triangles){
    const [a,b,c]=triangle.map(index=>points[index]);
    const x=difference(b,a), normal=cross(x,difference(c,a));
    if(Math.hypot(...normal)<EPSILON)continue;
    const n=unit(normal);
    let plane=groups.find(group=>dot(group.normal,n)>1-EPSILON&&[a,b,c].every(point=>Math.abs(dot(difference(point,group.origin),group.normal))<EPSILON));
    if(!plane){
      const outside=n.map(value=>value*direction),along=unit(x);
      plane={origin:a,normal:n,outside,along,up:cross(outside,along),triangles:[]};
      groups.push(plane);
    }
    plane.triangles.push(triangle);
  }
  return groups;
}

// Edges shared by two triangles are internal. Follow boundary loops within
// connected coplanar pieces so holes remain open and tilted faces stay exact.
function connectedTriangles(triangles) {
  const byEdge=new Map(), next=triangles.map(()=>[]);
  triangles.forEach((triangle,index)=>{
    for(const [a,b] of edgePairs(triangle)){
      const key=edgeKey(a,b),previous=byEdge.get(key);
      if(previous!==undefined){next[index].push(previous);next[previous].push(index);}
      else byEdge.set(key,index);
    }
  });
  const seen=new Set(), components=[];
  for(let start=0;start<triangles.length;start++){
    if(seen.has(start))continue;
    const queue=[start], component=[];
    seen.add(start);
    for(let cursor=0;cursor<queue.length;cursor++){
      const index=queue[cursor];
      component.push(triangles[index]);
      for(const neighbor of next[index])if(!seen.has(neighbor)){seen.add(neighbor);queue.push(neighbor);}
    }
    components.push(component);
  }
  return components;
}

function boundaryLoops(triangles) {
  const boundary=new Map();
  for(const triangle of triangles)for(const [a,b] of edgePairs(triangle)){
    const key=edgeKey(a,b);
    if(boundary.has(key))boundary.delete(key);
    else boundary.set(key,[a,b]);
  }
  const next=new Map(),ends=new Set();
  for(const [a,b] of boundary.values()){
    if(next.has(a)||ends.has(b))return null;
    next.set(a,b);ends.add(b);
  }
  const loops=[];
  while(next.size){
    const start=next.keys().next().value,loop=[];
    let index=start;
    do{
      if(!next.has(index))return null;
      loop.push(index);
      const end=next.get(index);
      next.delete(index);index=end;
    }while(index!==start);
    if(loop.length<3)return null;
    loops.push(loop);
  }
  return loops.length?loops:null;
}

const signedArea = points => points.reduce((sum,point,index)=>{
  const next=points[(index+1)%points.length];
  return sum+point[0]*next[1]-point[1]*next[0];
},0)/2;

function solidPatch(surface) {
  const middle=surface.points.length/2;
  if(!Number.isInteger(middle)||middle<3)return null;
  const base=surface.points.slice(0,middle).map(bazisPoint),origin=base[0];
  const vector=difference(bazisPoint(surface.points[middle]),origin),thickness=Math.hypot(...vector);
  if(thickness<EPSILON)return null;
  const normal=unit(vector),along=unit(difference(base[1],origin)),up=cross(normal,along);
  if(Math.abs(dot(along,normal))>EPSILON||!base.every((point,index)=>{
    const offset=difference(bazisPoint(surface.points[middle+index]),point);
    return Math.hypot(...difference(offset,vector))<EPSILON&&Math.abs(dot(difference(point,origin),normal))<EPSILON;
  }))return null;
  const loop=base.map(point=>{
    const offset=difference(point,origin);
    return [dot(offset,along),dot(offset,up)];
  });
  if(Math.abs(signedArea(loop))<EPSILON)return null;
  if(signedArea(loop)<0)loop.reverse();
  return {position:origin,normal,up,loops:[loop],thickness};
}

function nativePatches(surface,direction) {
  if(surface.kind==='obstacle'||surface.kind==='feature'){
    const solid=solidPatch(surface);
    if(solid)return [solid];
  }
  const points=[], indices=new Map();
  const remap=surface.points.map(point=>{
    const key=point.join(',');
    if(!indices.has(key)){indices.set(key,points.length);points.push(bazisPoint(point));}
    return indices.get(key);
  });
  const patches=[];
  for(const plane of planeGroups(points,surface.triangles.map(triangle=>triangle.map(index=>remap[index])),direction)){
    const project=indices=>indices.map(index=>{
      const vector=difference(points[index],plane.origin);
      return [dot(vector,plane.along),dot(vector,plane.up)];
    });
    const add=loops=>{
      const sorted=loops.map(project).sort((a,b)=>Math.abs(signedArea(b))-Math.abs(signedArea(a)));
      const oriented=sorted.map((loop,index)=>(signedArea(loop)>0)===(index===0)?loop:loop.slice().reverse());
      patches.push({position:plane.origin,normal:plane.outside,up:plane.up,loops:oriented,thickness:surface.nativeThickness??1});
    };
    for(const component of connectedTriangles(plane.triangles)){
      const loops=boundaryLoops(component);
      if(loops)add(loops);
      else for(const triangle of component)add([triangle]);
    }
  }
  return patches;
}

const scriptJSON = value => JSON.stringify(value).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');

function makeScript(survey,surfaces,hasTextures=false) {
  const objects=surfaces.filter(surface=>!surface.previewOnly).map(surface=>{
    const direction=surface.kind==='ceiling'?1:-1;
    return {name:surface.name,patches:nativePatches(surface,direction)};
  }).filter(object=>object.patches.length);
  if(!objects.length)throw Error('В замере нет поверхностей для экспорта.');
  const data={id:survey.id,name:survey.name,revision:survey.revision??null,objects,hasTextures};
  const script=String.raw`/* МЕБЕЛЬ VIEW · Замер помещения для БАЗИС · формат 1 */
/* Вставка в текущую модель, в миллиметрах. Геометрия замера и визуальный OBJ находятся в архиве. */
(function (data) {
  if (typeof BeginBlock !== "function" || typeof EndBlock !== "function" ||
      typeof AddExtrusion !== "function" || typeof DeleteObject !== "function" || typeof NewVector !== "function" ||
      typeof Action === "undefined" || typeof Action.Commit !== "function") {
    throw new Error("Для вставки замера нужен БАЗИС-Мебельщик с API моделирования.");
  }
  var root, nativeModel, openBlocks = 0;
  var flags = ["UseInCutting", "UseInEstimate", "UseInCNC", "UseInDocs"];
  function exclude(object) {
    for (var i = 0; i < flags.length; i++) {
      if (typeof field(object, flags[i]) === "boolean") object[flags[i]] = false;
    }
  }
  function field(object, key) {
    try { return object == null ? undefined : object[key]; }
    catch (ignored) { return undefined; }
  }
  function excludeImportedTree(object) {
    exclude(object);
    var objects = field(object, "Objects"), count = Number(field(object, "Count")) || 0;
    for (var i = 0; i < count; i++) {
      var child = field(objects, i) || field(object, i);
      if (child) excludeImportedTree(child);
    }
  }
  function begin(name) {
    var block = BeginBlock(name);
    openBlocks++;
    return block;
  }
  function end() { EndBlock(); openBlocks--; }
  function vector(values) { return NewVector(values[0], values[1], values[2]); }
  function addSurface(name, patch) {
    var object = AddExtrusion(name);
    object.Name = name;
    for (var i = 0; i < patch.loops.length; i++) {
      var loop = patch.loops[i];
      for (var j = 0; j < loop.length; j++) {
        var a = loop[j], b = loop[(j+1) % loop.length];
        object.Contour.AddLine(a[0], a[1], b[0], b[1]);
      }
    }
    object.Thickness = patch.thickness;
    object.Orient(vector(patch.normal), vector(patch.up));
    object.Position = vector(patch.position);
    exclude(object);
    object.Build();
  }
  function addTextureReference() {
    if (!data.hasTextures || typeof modelIOOperations === "undefined" ||
        typeof modelIOOperations.ImportModelMeshFormat !== "function" ||
        typeof UI === "undefined" || !UI.dialogs || typeof UI.dialogs.RunOpenFileDialog !== "function") return;
    var file, reference;
    try {
      file = UI.dialogs.RunOpenFileDialog({
        title:"Выберите room.obj, чтобы добавить вид с фотографиями. Для геометрии без фото нажмите «Отмена».",
        extensions:"obj"
      });
    } catch (error) {
      if (typeof alert === "function") alert("Вид с фотографиями не добавлен: " + error.message);
      return;
    }
    if (!file) return;
    reference = begin("Помещение — вид с фотографиями");
    end();
    try {
      var imported = modelIOOperations.ImportModelMeshFormat(file, reference, 1);
      if (!imported) throw new Error("БАЗИС не вернул объект после импорта OBJ.");
      imported.Name = "Помещение — OBJ";
      excludeImportedTree(imported);
      exclude(reference);
      nativeModel.Visible = false;
    } catch (error) {
      DeleteObject(reference);
      if (typeof alert === "function") alert("Геометрия замера готова. Вид с фотографиями не добавлен: " + error.message);
    }
  }
  try {
    root = begin("Помещение — замер");
    if (typeof field(root, "Notes") === "string") {
      root.Notes = "МЕБЕЛЬ VIEW: " + data.name + "\r\nID замера: " + data.id +
        (data.revision === null ? "" : "\r\nРедакция: " + data.revision);
    }
    exclude(root);
    nativeModel = begin("Помещение — геометрия замера");
    exclude(nativeModel);
    for (var i = 0; i < data.objects.length; i++) {
      var surface = data.objects[i], patches = surface.patches;
      if (patches.length > 1) exclude(begin(surface.name));
      for (var j = 0; j < patches.length; j++) {
        addSurface(surface.name + (patches.length > 1 ? " · " + (j+1) : ""), patches[j]);
      }
      if (patches.length > 1) end();
    }
    end();
    addTextureReference();
    end();
    Action.Commit();
  } catch (error) {
    while (openBlocks > 0) { try { end(); } catch (ignored) { break; } }
    if (root) { try { DeleteObject(root); } catch (ignoredDelete) {} }
    throw error;
  }
})(`;
  return '\uFEFF'+script.replace(/\n/g,'\r\n')+scriptJSON(data)+');\r\n';
}

export function makeRoomSurveyScript(survey) {
  return makeScript(survey,compiledRoom(survey));
}

const asset = (name,contents,type) => ({name,blob:new Blob([contents],{type})});
const filenameFor = survey => documentFileName('Замер — '+(survey.name||'Помещение')).replace(/[. ]+$/,'')+'.zip';

function decodeJpeg(dataUrl) {
  const match=/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl||'');
  if(!match)throw Error('Не удалось подготовить фотографию стены.');
  const bytes=Uint8Array.from(atob(match[1]),character=>character.charCodeAt(0));
  if(bytes[0]!==255||bytes[1]!==216)throw Error('Не удалось подготовить фотографию стены.');
  return bytes;
}

function meshFiles(surfaces,texturePaths) {
  const obj=['# MEBEL VIEW room survey, mm, Y up', 'mtllib room.mtl'];
  const mtl=['# MEBEL VIEW room materials'];
  let vertexBase=1,uvBase=1;
  surfaces.forEach((surface,index)=>{
    const name='surface_'+(index+1),color=colors[surface.kind]||colors.feature,texture=texturePaths.get(index);
    obj.push('o '+name,'usemtl '+name,'s off');
    for(const point of surface.points)obj.push('v '+bazisPoint(point).join(' '));
    const mapped=texture&&surface.uvs?.length===surface.points.length;
    if(mapped)for(const [u,v] of surface.uvs)obj.push('vt '+u+' '+v);
    for(const triangle of surface.triangles)obj.push('f '+triangle.map(i=>mapped?(vertexBase+i)+'/'+(uvBase+i):vertexBase+i).join(' '));
    vertexBase+=surface.points.length;
    if(mapped)uvBase+=surface.uvs.length;
    mtl.push('','newmtl '+name,'Ka 0 0 0','Kd '+(mapped?'1 1 1':color.join(' ')),'Ks 0 0 0','illum 1');
    if(mapped)mtl.push('map_Kd '+texture);
  });
  return [asset('room.obj',obj.join('\n')+'\n','text/plain'),asset('room.mtl',mtl.join('\n')+'\n','text/plain')];
}

const archiveReadme = [
  'МЕБЕЛЬ VIEW — замер помещения',
  '',
  '1. Распакуйте весь архив в отдельную папку.',
  '2. Откройте рабочую модель в БАЗИС-Мебельщике и запустите room-bazis.js через меню скриптов.',
  '3. Скрипт добавит отдельный блок «Помещение — замер». В нём геометрия в миллиметрах, размеры и положение поверхностей взяты из замера.',
  '4. Если БАЗИС предложит добавить вид с фотографиями, выберите room.obj из этой же папки. Храните room.mtl и textures рядом с OBJ. Включите режим «В текстурах».',
  '5. Текстурированный OBJ — отдельный вид. Чтобы править контуры, включите в дереве «Помещение — геометрия замера» и скройте вид с фотографиями.',
  '',
  'Стены строятся с указанной толщиной от измеренной грани. Наклонные и неплоские стены в скрипте собраны из тонких поверхностей; в OBJ их оболочка передана точно. Пол и потолок имеют условную толщину 1 мм.',
  'Выступы и коммуникации строятся по размерам замера. Для каждой стороны стены можно приложить отдельное фото.',
  'Если скрипт не предложил импорт фотографий, используйте ручной импорт OBJ как альтернативный вид, со шкалой 1 мм. Геометрия из скрипта уже доступна в БАЗИС.',
  'manifest.json содержит данные замера и ссылки на подготовленные фотографии. Фото без привязки по углам в текстуры не входят.'
].join('\r\n');

const rectifyPhoto = async (photo,corners) => {
  const {rectifyRoomPhoto}=await import('./room-survey-photo.js');
  return rectifyRoomPhoto(photo,corners);
};

export async function makeRoomSurveyArchive(survey,{rectify=rectifyPhoto}={}) {
  const snapshot=structuredClone(survey);
  const surfaces=compiledRoom(snapshot),textures=[],texturePaths=new Map();
  for(const [index,surface] of surfaces.entries()){
    if(!surface.photo?.image||!surface.photo.corners||!surface.textureCorners||surface.uvs?.length!==surface.points.length)continue;
    const path='textures/wall-'+(index+1)+'.jpg';
    textures.push(asset(path,decodeJpeg(await rectify(surface.photo,surface.textureCorners)),'image/jpeg'));
    texturePaths.set(index,path);
  }
  const manifest={
    format:'mebelview-room-survey',schemaVersion:1,units:'mm',
    coordinates:{plan:'x,y',up:'z',bazis:'x,z,-y'},
    survey:{id:snapshot.id,name:snapshot.name,revision:snapshot.revision??null,data:{
      ...snapshot.data,walls:snapshot.data.walls.map(({photo,photos,...wall})=>({...wall,thickness:wall.thickness??DEFAULT_WALL_THICKNESS}))
    }},
    surfaces:surfaces.map((surface,index)=>({
      key:surface.key,name:surface.name,kind:surface.kind,wallId:surface.wallId,side:surface.side,
      texture:texturePaths.get(index)??null,textureCorners:surface.textureCorners??null
    }))
  };
  const files=[
    asset('room-bazis.js',makeScript(snapshot,surfaces,Boolean(textures.length)),'text/javascript'),
    ...meshFiles(surfaces,texturePaths),...textures,
    asset('manifest.json',JSON.stringify(manifest,null,2)+'\n','application/json'),
    asset('Инструкция.txt','﻿'+archiveReadme,'text/plain')
  ];
  return {blob:await documentArchive(files,{paths:true}),filename:filenameFor(snapshot)};
}

export async function downloadRoomSurvey(survey) {
  const {blob,filename}=await makeRoomSurveyArchive(survey);
  const url=URL.createObjectURL(blob);
  let link,started=false;
  try{
    link=document.createElement('a');link.href=url;link.download=filename;link.hidden=true;
    document.body.append(link);link.click();started=true;
    return filename;
  }finally{
    link?.remove();
    if(started)setTimeout(()=>URL.revokeObjectURL(url),60000);
    else URL.revokeObjectURL(url);
  }
}
