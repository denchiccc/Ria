import { panelArea } from './panel-area.js';
import { isDrillingType } from './fastener-types.js';
import {readNativeNotes} from './model-notes.js';
// Read-only parser for the BZ85 tree encoding observed in supplied BAZIS files.
// Unknown encodings fail closed; source bytes are never modified.
export const MAX_FILE = 64 * 1024 * 1024;
export const MAX_UNPACKED = 128 * 1024 * 1024;
// A project can contain over a million fields of saved diagnostics/history.
// Validate these too, while keeping a separate bound on the retained model.
export const MAX_TREE_NODES = 2_000_000;
export const MAX_RETAINED_TREE_NODES = 500_000;
const utf8 = new TextDecoder('utf-8');
const utf16 = new TextDecoder('utf-16le');
const rotationFields = ['Rx', 'Ry', 'Rz', 'Rw'];

export class UnsupportedB3DError extends Error {}
export class IncompleteB3DError extends Error {}

export class ProtectedB3DError extends Error {
  constructor() {
    super('Модель БАЗИС защищена. Для просмотра на сайте попросите автора сохранить копию B3D без защиты.');
  }
}

class Reader {
  constructor(bytes, offset = 0) {
    this.bytes = bytes;
    this.dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.p = offset;
  }
  need(n) { if (n < 0 || this.p + n > this.bytes.length) throw new IncompleteB3DError('Файл обрезан или повреждён.'); }
  u8() { this.need(1); return this.dv.getUint8(this.p++); }
  u32() { this.need(4); const n = this.dv.getUint32(this.p, true); this.p += 4; return n; }
  i32() { this.need(4); const n = this.dv.getInt32(this.p, true); this.p += 4; return n; }
  f64(unsetNaN = false) {
    this.need(8);
    const value = this.dv.getFloat64(this.p, true);
    this.p += 8;
    if (Number.isFinite(value)) return value;
    if (unsetNaN && Number.isNaN(value)) return null;
    throw new Error('Некорректная координата в файле.');
  }
  f32() { this.need(4); const n = this.dv.getFloat32(this.p, true); this.p += 4; if (!Number.isFinite(n)) throw new Error('Некорректная вершина в файле.'); return n; }
  take(n) { this.need(n); const b = this.bytes.subarray(this.p, this.p + n); this.p += n; return b; }
}

function readTree(reader) {
  const count = reader.u32();
  if (count < 1 || count > 20000) throw new Error('Неподдерживаемая таблица полей B3D.');
  const names = Array.from({ length: count }, () => {
    const n = reader.u32();
    if (n > 1024) throw new Error('Некорректное имя поля B3D.');
    return utf8.decode(reader.take(n));
  });
  let nodes = 0, retained = 0, rootName;
  function node(depth, keep = true, parentName = '', owner = null) {
    if (depth > 100 || ++nodes > MAX_TREE_NODES) throw new Error('Модель слишком сложная для этой версии просмотрщика.');
    const id = reader.u32(), count = reader.u32(), type = reader.u8();
    if ((id !== 0xffffffff && id >= names.length) || count > 100000) throw new Error('Неподдерживаемая структура B3D.');
    const name = names[id] || '';
    if (depth === 0) rootName = name;
    // Neither edit history nor acknowledged diagnostics contribute geometry.
    // Read and validate their complete structure, but do not allocate a tree.
    if (rootName === 'Document' && ((depth === 1 && name === 'Undo') || (parentName === 'Params' && name === 'IgnoredErrors'))) keep = false;
    if (keep && ++retained > MAX_RETAINED_TREE_NODES) throw new Error('Модель слишком сложная для этой версии просмотрщика.');
    const rotationField = owner && parentName === 'Trans' && rotationFields.includes(name);
    if (rotationField) owner.rotationFields++;
    let value = null;
    if (type === 1 || type === 2) value = type === 2;
    else if (type === 3) value = reader.u8();
    else if (type === 4) value = reader.i32();
    else if (type === 5 || type === 9) {
      // BAZIS 2022 stores an unset calculated hinge angle as NaN. The fitting
      // geometry uses its saved transform and library body, never this field.
      const unsetNaN = rootName === 'Document' && parentName === 'Obj' && name === 'RealLAngle' && type === 5 && count === 0;
      const rotationComponent = rotationField && type === 5 && count === 0;
      value = reader.f64(unsetNaN || rotationComponent);
      if (rotationComponent && value === null) (owner.unsetRotation ??= new Set()).add(name);
    }
    else if (type === 6) { const bytes = reader.take(reader.u32() * 2); if (keep) value = utf16.decode(bytes); }
    else if (type === 7) { const bytes = reader.take(reader.u32()); if (keep || (owner && name === 'Contour')) value = bytes; }
    // Tag 8 is an explicit empty value with no payload, unlike a string/blob
    // carrying a length. Observed in optional constructor fields in BAZIS 10.
    // Its children still follow the same tree encoding as every other tag.
    else if (type !== 0 && type !== 8) throw new UnsupportedB3DError(`Неподдерживаемый тип данных B3D: ${type}.`);
    // Text annotations inside fittings can have no orientation at all. Collect
    // the direct fields of the owning Obj so Type can appear after Trans.
    // Discarded undo copies undergo the same checks without retaining a subtree.
    const object = rootName === 'Document' && name === 'Obj' ? { rotationFields: 0, transforms: 0 } : null;
    if (owner && parentName === 'Obj') {
      if (name === 'Type') owner.type = owner.type === undefined ? value : null;
      if (name === 'Trans') owner.transforms++;
      if (name === 'Objs' && count) owner.hasGeometry = true;
      if (name === 'Contour'){
        if (owner.contour !== undefined || !(value instanceof Uint8Array) || count) owner.hasGeometry = true;
        owner.contour = value;
      }
      if (name === 'TriData' || name === 'Trajectory' || name === 'BentContour') owner.hasGeometry = true;
    }
    const childOwner = object || (name === 'Trans' && parentName === 'Obj' ? owner : null);
    const children = keep ? [] : null;
    for (let i = 0; i < count; i++) {
      const entry = node(depth + 1, keep, name, childOwner);
      if (keep && entry) children.push(entry);
    }
    if (object?.unsetRotation) {
      if (object.type !== 8100 || object.hasGeometry || object.transforms !== 1 ||
          object.rotationFields !== 4 || object.unsetRotation.size !== 4) {
        throw new Error('Некорректная координата в файле.');
      }
      const contour = object.contour;
      // A text leaf can store its 2D glyph outlines even without a rotation.
      // Validate those records, but never use them as a solid or a transform.
      if (contour && !(contour.length === 4 && contour.every(byte => byte === 0))) readContour(contour);
    }
    return keep ? { name, value, children } : null;
  }
  return node(0);
}
const child = (n, key) => n?.children.find(x => x.name === key);
const val = (n, key, fallback = null) => child(n, key)?.value ?? fallback;
const xyz = n => ['X', 'Y', 'Z'].map(k => val(n, k, 0));

export function readModelDimension(n) {
  const size=val(n,'Size'),length=val(n,'Length'),value=val(n,'Value',size),textOffset=val(n,'TextOffset',0);
  if(![size,length,value,textOffset].every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<100000)||size<=0)throw new Error('некорректный линейный размер');
  return {size,length,value,textOffset,color:val(n,'Color')};
}

export function readAnimation(n) {
  if(!n||val(n,'AnimType',0)===0)return null;
  const type=val(n,'AnimType');
  if(![1,2].includes(type))throw new Error('этот тип анимации пока не поддерживается');
  const point=key=>['x','y','z'].map(k=>val(child(n,key),k));
  const start=point('AxisStart'),end=point('AxisEnd');
  if(![...start,...end].every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e7)||Math.hypot(...end.map((v,i)=>v-start[i]))<1e-6)throw new Error('некорректная ось анимации');
  // BAZIS omits values equal to its defaults: Limit=75, Shift=18, Duration=1.
  // DoorShift is the API property name; its B3D field is named Shift.
  const angle=val(n,'Limit',75),shift=val(n,'Shift',18),duration=val(n,'Duration',1);
  if(type===1&&(!Number.isFinite(angle)||Math.abs(angle)>360))throw new Error('некорректный угол анимации');
  if(!Number.isFinite(duration)||duration<=0||duration>60)throw new Error('некорректная длительность анимации');
  if(type===1&&(!Number.isFinite(shift)||Math.abs(shift)>100000))throw new Error('некорректное смещение анимации');
  return {type,start,end,angle:type===1?angle:0,shift:type===1?shift:0,duration};
}

export function readContour(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new Error('Контур отсутствует.');
  const r = new Reader(bytes), count = r.u32();
  if (!count || count > 20000) throw new Error('Неподдерживаемый размер контура.');
  const elements = [];
  for (let i = 0; i < count; i++) {
    const tag = r.u8();
    if (tag === 16) elements.push({ type: 'line', a: [r.f64(), r.f64()], b: [r.f64(), r.f64()] });
    else if (tag === 17 || tag === 20) elements.push({ type: 'circle', c: [r.f64(), r.f64()], radius: r.f64(), direction: tag === 20 ? 0 : 1 });
    else if (tag === 18) elements.push({ type: 'arc', c: [r.f64(), r.f64()], a: [r.f64(), r.f64()], b: [r.f64(), r.f64()], direction: r.u8() });
    else throw new Error(`Неподдерживаемый элемент контура ${tag}.`);
  }
  // Optional per-element display colors follow the complete contour.
  if (![0, count * 4].includes(bytes.length - r.p)) throw new Error('Неизвестное продолжение контура.');
  return elements;
}

// A hardware drilling record may carry an actual milling profile. Radius is
// then only a library envelope and must never replace that profile by a bore.
export function readHardwareHole(n) {
  const hole={position:xyz(n),direction:['DirX','DirY','DirZ'].map(k=>val(n,k,0)),radius:val(n,'Radius',0),depth:val(n,'Depth',0),mode:val(n,'DrillMode',0)};
  if(child(n,'Contour')){
    try{hole.contour=readContour(val(n,'Contour'));}
    catch(e){hole.contourError=e.message;}
  }
  return hole;
}

export function triangles(bytes) {
  const r = new Reader(bytes), groups = r.u32(), result = [];
  if (!groups || groups > 1000) throw new Error('Неподдерживаемая полигональная модель.');
  for (let g = 0; g < groups; g++) {
    const length = r.u32();
    if (length > 10000) throw new Error('Некорректный материал.');
    const material = utf16.decode(r.take(length * 2));
    const matrix = Array.from({ length: 16 }, () => r.f64());
    const flag = r.u8(), count = r.u32();
    // Both BZ85 variants use the same 112-byte triangle records. Curved
    // fitting parts can use variant 1 alongside variant 0 in one TriData.
    if (![0, 1].includes(flag) || count > 1000000) throw new Error('Неподдерживаемая сетка фурнитуры.');
    r.need(count * 112);
    const positions = new Float32Array(count * 9), normals = new Float32Array(count * 9), uv = new Float32Array(count * 6);
    for (let t = 0; t < count; t++) {
      for (let j = 0; j < 9; j++) positions[t * 9 + j] = r.f32();
      for (let j = 0; j < 9; j++) normals[t * 9 + j] = r.f32();
      r.take(12); // Face normal.
      for (let j = 0; j < 6; j++) uv[t * 6 + j] = r.f32();
      r.take(4); // Per-triangle flags.
    }
    result.push({ material, matrix, positions, normals, uv, flag });
  }
  if (r.p !== bytes.length) throw new Error('Неизвестное продолжение сетки фурнитуры.');
  return result;
}

// The supported open containers have one complete zlib stream and an opaque
// trailer of a known length. Header.Version does not encode that length.
const TRAILER_BYTES = [64, 128, 0];

async function unpackDocument(packed, inflate) {
  if (packed.length < 6) throw new IncompleteB3DError('Обрезанный поток модели.');
  if (typeof inflate.readStream === 'function') {
    const { data, consumed } = await inflate.readStream(packed, MAX_UNPACKED);
    if (!Number.isInteger(consumed) || consumed < 6 || !TRAILER_BYTES.includes(packed.length - consumed)) {
      throw new UnsupportedB3DError('Неизвестное продолжение сжатого потока модели B3D.');
    }
    return data;
  }
  // DecompressionStream checks the checksum and rejects trailing input, but
  // doesn't expose a consumed byte count. Only try documented file boundaries.
  for (const trailer of TRAILER_BYTES) {
    if (packed.length - trailer < 6) continue;
    try {
      return await inflate(packed.subarray(0, packed.length - trailer), MAX_UNPACKED);
    } catch (error) {
      if (trailer === 0 || error?.message?.includes('128 МБ') || error?.code === 'ERR_BUFFER_TOO_LARGE') throw error;
    }
  }
}

export async function parseB3D(input, inflate) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length > MAX_FILE) throw new Error('Выберите B3D размером до 64 МБ.');
  if (utf8.decode(bytes.subarray(0, 4)) !== 'BZ85') throw new Error('Это не модель БАЗИС в поддерживаемом формате BZ85. Выберите файл .b3d.');
  if (bytes.length < 30) throw new IncompleteB3DError('Файл обрезан или повреждён.');
  if (bytes[4] !== 1 || bytes[5] !== 0 || bytes[6] !== 0 || bytes[7] !== 255) throw new UnsupportedB3DError('Эта версия контейнера B3D пока не поддерживается.');
  const headerReader = new Reader(bytes, 9);
  const header = readTree(headerReader);
  if (header.name !== 'Header') throw new Error('Не найден заголовок модели БАЗИС.');
  const marker = headerReader.take(5);
  const knownPrefix = [1, 0, 0, 255].every((value, i) => marker[i] === value);
  if (knownPrefix && marker[4] === 3 && (val(child(child(header, 'Protection'), 'Encrypt'), 'FilePassword') || val(child(header, 'Encrypt'), 'Password'))) {
    throw new ProtectedB3DError();
  }
  if (!knownPrefix || marker[4] !== 1) throw new UnsupportedB3DError('Эта упаковка модели B3D пока не поддерживается.');
  const unpacked = await unpackDocument(bytes.subarray(headerReader.p), inflate);
  if (unpacked.length > MAX_UNPACKED) throw new Error('Распакованная модель превышает 128 МБ.');
  const modelReader = new Reader(unpacked), doc = readTree(modelReader);
  if (doc.name !== 'Document' || modelReader.p !== unpacked.length) throw new Error('Структура модели отличается от поддерживаемой версии B3D.');
  const model = child(doc, 'Model');
  if (!model) throw new Error('В файле нет дерева 3D-модели.');
  const stats = { objects: 0, panels: 0, profiles: 0, revolutions: 0, hardware: 0, importedObjects: 0, importedGroups: 0, parametricHardware: 0, drillingObjects: 0, holes: 0, omittedHardware: 0, helpers: 0, dimensions: 0, unsupported: 0, machining: 0, edges: 0 };
  const issues = [], library = {}, meshLibrary = {}, materialNames = new Set();
  for (const n of child(doc, 'FurnList')?.children || []) {
    const holes = (child(n, 'Holes')?.children || []).map(readHardwareHole);
    for(const hole of holes)if(hole.contourError){stats.unsupported++;issues.push(`Контур обработки «${val(n,'Name','')}»: ${hole.contourError}`);}
    library[val(n, 'FastID')] = {
      name: val(n, 'Name', ''), paramType: val(n, 'ParamType', 0), holes,
      min: ['MinX', 'MinY', 'MinZ'].map(k => val(n, k, 0)), max: ['MaxX', 'MaxY', 'MaxZ'].map(k => val(n, k, 0)),
      offset: val(n, 'ParamOffset', 0), hingeOffset: val(child(n, 'ParData'), 'HingeOffset', 0),
    };
    const data = val(n, 'TriData');
    const definition = library[val(n, 'FastID')];
    // Some older libraries store a pure drilling operation with no ParamType.
    // Do not infer this for named physical fittings or for unreadable TriData.
    definition.drillingOnly = isDrillingType(definition.paramType) || (
      definition.paramType === 0 && !data && holes.length > 0 &&
      (/^(?:[dдø⌀]\s*)?\d+(?:[.,]\d+)?\s*[xх×*]\s*\d+(?:[.,]\d+)?$/i.test(definition.name.trim()) || /^(?:отверсти|сверлени|присадк|зенковк)/i.test(definition.name.trim()))
    );
    if (data instanceof Uint8Array) {
      try { meshLibrary[val(n, 'FastID')] = triangles(data); }
      catch (e) { issues.push(`Фурнитура «${val(n, 'Name', '')}»: ${e.message}`); }
    }
  }
  function convert(n) {
    const type = val(n, 'Type'), name = val(n, 'Name', 'Объект'), t = child(n, 'Trans');
    const out = { id: val(n, 'ID'), name, type, position: xyz(t), rotation: rotationFields.map((k, i) => val(t, k, i === 3 ? 1 : 0)), color: val(n, 'Color'), children: [] };
    const joint = type===1005 ? child(n,'JointData') : null;
    if (joint?.value?.length || joint?.children.length) out.jointScheme=true;
    Object.assign(out,readNativeNotes(child(child(n,'Params'),'ObjectNotes')));
    if(out.notesIssue)issues.push(`Заметка «${name}»: ${out.notesIssue}`);
    // BAZIS stores the position (ArtPos) and designation (Des) separately.
    const bazisPosition = val(n, 'ArtPos');
    if (typeof bazisPosition === 'string' && bazisPosition.trim()) out.bazisPosition = bazisPosition.trim();
    const bazisDesignation = val(n, 'Des');
    if (typeof bazisDesignation === 'string' && bazisDesignation.trim()) out.bazisDesignation = bazisDesignation.trim();
    // Native "Дополнительные материалы" are instance quantities, including
    // consumables that have no 3D body. Read only the live object's own table;
    // parent and child assignments remain distinct until document aggregation.
    const additional = child(child(child(n, 'Params'), 'MaterialAttendance'), 'List')?.children || [];
    for (const row of additional) {
      const materialName = val(row, 'Name', ''), quantity = val(row, 'Count');
      if (typeof materialName !== 'string' || !materialName.trim() || typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity < 0) {
        issues.push(`Дополнительный материал у «${name}»: не прочитано название или неотрицательное количество.`);
        continue;
      }
      (out.additionalMaterials ||= []).push({ name: materialName, quantity, unit: String(val(row, 'Measure', '')), article: String(val(row, 'Art', '')) });
    }
    try {const animation=readAnimation(child(n,'Anim'));if(animation)out.animation=animation;}
    catch(e){issues.push(`Анимация «${name}»: ${e.message}.`);}
    stats.objects++;
    if(type===9000){
      try {if(stats.dimensions>=1000)throw new Error('превышен предел 1000 размеров');out.modelDimension=readModelDimension(n);stats.dimensions++;}
      catch(e){stats.unsupported++;issues.push(`Размер №${out.id}: ${e.message}.`);}
      return out;
    }
    if ([1001, 8001, 6000].includes(type)) {
      stats.helpers++; out.helper = true;
      if (type === 1001) out.dimensions = ['Width', 'Height', 'Depth'].map(k => val(n, k, 0));
      if (type === 8001) out.segment = ['Pos1', 'Pos2'].map(k => ['x', 'y', 'z'].map(a => val(child(n, k), a, 0)));
      return out;
    }
    for (const c of child(n, 'Objs')?.children || []) {
      if (c.name === 'Obj') {
        const result = convert(c);
        if (result) out.children.push(result);
        else if (type === 1004) out.readIssue = 'Не удалось прочитать операнд вычитания.';
      }
    }
    if ([4002, 2004, 999].includes(type)) {
      try {
        out.contour = readContour(val(n, 'Contour'));
        // Contour remains the cutting blank. BentContour is its assembled
        // section in local X/Z, not another closed outline to extrude.
        if (type === 4002 && val(n, 'Bent', false)) {
          out.bent = { contour: [], direction: val(n, 'BentDirection', 0), interlayerThickness: val(n, 'InterlayerThickness', 0) };
          out.bent.contour = readContour(val(n, 'BentContour'));
        }
        out.thickness = val(n, 'Thick', val(n, 'Thickness'));
        if (type === 2004 && out.thickness < 0) {
          out.extrusionOffset = out.thickness;
          out.thickness = -out.thickness;
        }
        if (!(out.thickness > 0 && out.thickness < 100000)) throw new Error('Неизвестная толщина детали.');
        out.material = val(n, 'Mat', '');
        materialNames.add(out.material);
        out.textureDirection = val(n, 'TexDir', 0); out.textureAngle = val(n, 'TexAngle', out.textureDirection === 1 ? Math.PI / 2 : 0);
        const plastics=child(n,'Plastics')?.children||[];
        if(plastics.length)out.plastics=plastics.map(p=>({material:val(p,'Mat',''),thickness:val(p,'Thick',0),side:val(p,'Side',0),textureDirection:val(p,'TexDir',0),textureAngle:val(p,'TexAngle',val(p,'TexDir',0)===1?Math.PI/2:0)}));
        for(const plastic of out.plastics||[])materialNames.add(plastic.material);
        out.butts = (child(n, 'Butts')?.children || []).map(b => {
          const width=val(b,'Width'),clip=val(b,'Clip'),allowance=val(b,'Allowance');
          return {material:val(b,'Mat',''),element:val(b,'Elem',-1),thickness:val(b,'Thick',0),
            ...([false,true,0,1].includes(clip)?{clip:Boolean(clip)}:{}),
            ...(Number.isFinite(allowance)?{allowance}:{}),...(Number.isFinite(width)&&width>0?{width}:{})};
        });
        out.butts.forEach(b => materialNames.add(b.material)); stats.edges += out.butts.length;
        // Cut section Y is an absolute panel-local Z (e.g. 8..16 for a face-A
        // groove in a 16 mm panel), not a depth to reflect using Front.
        out.cuts = [];
        for (const c of child(n, 'Cuts')?.children || []) {
          try {
            const kind=val(c,'Type',0);
            if(![0,1,2].includes(kind))throw new Error('Неизвестный тип обработки '+kind+'.');
            const cut={name:val(c,'Name','Паз'),contour:readContour(val(c,'Contour')),front:val(c,'Front',false)};
            if(kind===2){
              cut.kind='pocket';cut.depth=val(c,'Thickness',0);
              if(!Number.isFinite(cut.depth)||!cut.depth||Math.abs(cut.depth)>100000)throw new Error('Неизвестная глубина выемки.');
              cut.trajectory=[];
            }else cut.trajectory=readContour(val(c,'Trajectory'));
            out.cuts.push(cut);
          }catch(e){out.readIssue=e.message;stats.unsupported++;issues.push(name+' — '+val(c,'Name','Паз')+': '+e.message);}
        }
        out.clipPlanes = (child(n, 'ClipPlanes')?.children || []).map(p => Object.fromEntries(p.children.map(v => [v.name, v.value])));
        if (type === 4002) stats.panels++; else stats.profiles++;
        if (child(n, 'Cuts') || child(n, 'ClipPlanes')?.children.length) stats.machining++;
      } catch (e) { out.readIssue=e.message; stats.unsupported++; issues.push(`${name}: ${e.message}`); return type === 4002 || out.children.length ? out : null; }
    } else if (type === 2001) {
      try {
        out.sweep = { section: readContour(val(n, 'Contour')), trajectory: readContour(val(n, 'Trajectory')) };
        out.material = val(n, 'Mat', '');
        out.textureDirection = val(n, 'TexDir', 0); out.textureAngle = val(n, 'TexAngle', out.textureDirection === 1 ? Math.PI / 2 : 0);
        materialNames.add(out.material); stats.profiles++;
      } catch (e) { out.readIssue=e.message; stats.unsupported++; issues.push(`${name}: ${e.message}`); }
    } else if (type === 2002) {
      try {
        out.revolution = readContour(val(n, 'Contour'));
        out.material = val(n, 'Mat', '');
        materialNames.add(out.material); stats.revolutions++;
      } catch (e) { out.readIssue=e.message; stats.unsupported++; issues.push(`${name}: ${e.message}`); }
    } else if (type === 10000) {
      try {
        const data=val(n,'TriData');
        if(!(data instanceof Uint8Array))throw new Error('В объекте нет полигональной сетки.');
        const parts=triangles(data);
        if(!parts.some(p=>p.positions.length))throw new Error('Полигональная сетка пуста.');
        out.meshRef=`imported:${stats.importedObjects++}`;out.imported=true;
        meshLibrary[out.meshRef]=parts;
      }catch(e){stats.unsupported++;issues.push(`3D-объект «${name}»: ${e.message}`);}
    } else if (type === 10001) {
      stats.importedGroups++;
      if(name==='Объект'||!name)out.name='3D-объект';
    } else if (type === 3001) {
      const id = val(n, 'FastID');
      out.hardwareRef = id;
      stats.holes += library[id]?.holes.length || 0;
      if (meshLibrary[id]) { out.meshRef = id; stats.hardware++; }
      else if (library[id]?.drillingOnly) stats.drillingObjects++;
      else if ([1, 2, 3, 4, 8, 9, 12].includes(library[id]?.paramType)) stats.parametricHardware++;
      else { stats.omittedHardware++; issues.push(`«${name}»: в файле нет полигональной сетки или поддерживаемой параметрической формы.`); }
    } else if (type === 1004) {
      out.booleanOperation = 'subtract';
    } else if (![1002, 1005, 4001, 4004, 7004].includes(type)) {
      stats.unsupported++;
      issues.push(`«${name}»: тип ${type} пока не отображается.`);
    }
    return out;
  }
  const objects = model.children.filter(n => n.name === 'Obj').map(convert).filter(Boolean);
  if (!stats.panels && !stats.profiles && !stats.revolutions && !stats.hardware && !stats.importedObjects) throw new Error('В этом файле пока не удалось прочитать геометрию для просмотра.');
  Object.assign(stats, panelArea(objects));
  const usedMeshes = new Set();
  function collect(n) { if (n.meshRef !== undefined) usedMeshes.add(String(n.meshRef)); n.children.forEach(collect); }
  objects.forEach(collect);
  for (const id of Object.keys(meshLibrary)) if (!usedMeshes.has(id)) delete meshLibrary[id];
  for (const parts of Object.values(meshLibrary)) for (const part of parts) materialNames.add(part.material);
  const notes=readNativeNotes(child(child(child(doc,'ModelParams'),'Params'),'ObjectNotes'));
  if(notes.notesIssue)issues.push(`Заметка модели: ${notes.notesIssue}`);
  return { objects, meshLibrary, hardwareLibrary: library, materialNames: [...materialNames], stats, issues, title: val(child(header, 'Article'), 'Name', 'Модель БАЗИС'), version: val(doc, 'AppVersion', ''), thumbnail: val(header, 'Thumbnail'), bytes: bytes.length,...notes };
}
