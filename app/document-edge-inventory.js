import {originalWorldMatrix} from './explosion.js';
import {componentName} from './model-components.js';

const TAU=Math.PI*2,EPS=1e-8;
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const validPoint=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
const positive=value=>typeof value==='number'&&Number.isFinite(value)&&value>0;
const modulo=value=>(value%TAU+TAU)%TAU;
const identity={xx:1,xy:0,yy:1};

export function normalizeEdgeReservePercent(value=0){
  const percent=typeof value==='string'&&value.trim()!==''?Number(value.replace(',','.')):value;
  if(typeof percent!=='number'||!Number.isFinite(percent)||percent<0||percent>1000)throw Error('Укажите запас кромки от 0 до 1000 %.');
  return percent;
}

export function roundEdgePurchaseMetres(value){
  return Math.ceil((value-1e-12)*1000)/1000;
}

function metric(part){
  // Rotations, reflections, explosion and hidden parts do not change a source
  // contour's length. A genuinely scaled instance must keep its own metric.
  if(!part.node?.isObject3D)return identity;
  const e=originalWorldMatrix(part.node).elements;
  const xx=e[0]**2+e[1]**2+e[2]**2,yy=e[4]**2+e[5]**2+e[6]**2,xy=e[0]*e[4]+e[1]*e[5]+e[2]*e[6];
  if(![xx,yy,xy].every(Number.isFinite)||xx<=0||yy<=0||xx*yy-xy*xy<=0)throw Error('Не прочитан масштаб детали.');
  return {xx,xy,yy};
}
const vectorLength=(x,y,g)=>Math.sqrt(Math.max(0,x*x*g.xx+2*x*y*g.xy+y*y*g.yy));
function integrate(f,a,b,tolerance=1e-7){
  const middle=(a+b)/2,fa=f(a),fm=f(middle),fb=f(b),whole=(b-a)*(fa+4*fm+fb)/6;
  function refine(a,b,fa,fm,fb,value,error,depth){
    const m=(a+b)/2,l=(a+m)/2,r=(m+b)/2,fl=f(l),fr=f(r);
    const left=(m-a)*(fa+4*fl+fm)/6,right=(b-m)*(fm+4*fr+fb)/6,delta=left+right-value;
    if(!depth||Math.abs(delta)<=15*error)return left+right+delta/15;
    return refine(a,m,fa,fl,fm,left,error/2,depth-1)+refine(m,b,fm,fr,fb,right,error/2,depth-1);
  }
  return refine(a,b,fa,fm,fb,whole,tolerance,18);
}
function planesFor(drawing){
  const planes=drawing.clipPlanes??[];
  if(!Array.isArray(planes)||planes.some(p=>![p.x,p.y,p.z,p.d].every(Number.isFinite)||Math.hypot(p.x,p.y,p.z)<EPS))throw Error('Не прочитаны плоскости подрезки.');
  return planes;
}
function lineRange(a,b,z,planes){
  let from=0,to=1;
  for(const p of planes){
    const at=p.x*a[0]+p.y*a[1]+p.z*z+p.d,delta=p.x*(b[0]-a[0])+p.y*(b[1]-a[1]);
    if(Math.abs(delta)<EPS){if(at<-EPS)return [];continue;}
    const crossing=-at/delta;if(delta>0)from=Math.max(from,crossing);else to=Math.min(to,crossing);
    if(to-from<=EPS)return [];
  }
  return [[Math.max(0,from),Math.min(1,to)]];
}
function arcRange(arc,z,planes){
  const stops=[0,arc.span];
  for(const p of planes){
    const A=p.x*arc.radius,B=p.y*arc.radius,D=p.x*arc.c[0]+p.y*arc.c[1]+p.z*z+p.d,R=Math.hypot(A,B);
    if(R<EPS)continue;
    const value=-D/R;if(value<-1||value>1)continue;
    const phase=Math.atan2(B,A),offset=Math.acos(Math.max(-1,Math.min(1,value)));
    for(const angle of [phase-offset,phase+offset]){
      const progress=modulo(arc.sign*(angle-arc.start));
      if(progress>EPS&&progress<arc.span-EPS)stops.push(progress);
    }
  }
  const sorted=[...new Set(stops.map(n=>Math.round(n*1e12)/1e12))].sort((a,b)=>a-b),ranges=[];
  for(let i=1;i<sorted.length;i++){
    const from=sorted[i-1],to=sorted[i],angle=arc.start+arc.sign*(from+to)/2,x=arc.c[0]+Math.cos(angle)*arc.radius,y=arc.c[1]+Math.sin(angle)*arc.radius;
    if(!planes.every(p=>p.x*x+p.y*y+p.z*z+p.d>=-EPS))continue;
    if(ranges.length&&Math.abs(ranges.at(-1)[1]-from)<EPS)ranges.at(-1)[1]=to;else ranges.push([from,to]);
  }
  return ranges;
}
function stableRanges(a,b){
  if(a.length!==b.length||a.some((r,i)=>r.some((n,j)=>Math.abs(n-b[i][j])>EPS)))throw Error('Подрезка меняет длину кромки по толщине детали; нужен замер.');
  return a;
}
function measureSegment(segment,drawing,g){
  if(!segment)throw Error('Назначение кромки не связано с контуром.');
  const planes=planesFor(drawing),thickness=drawing.dimensions?.[2];
  if(planes.length&&!positive(thickness))throw Error('Не прочитана толщина детали с подрезкой.');
  const line=(a,b)=>{
    if(!validPoint(a)||!validPoint(b))throw Error('Не прочитан отрезок кромки.');
    const ranges=stableRanges(lineRange(a,b,0,planes),lineRange(a,b,thickness??0,planes));
    return ranges.reduce((sum,[a,b])=>sum+b-a,0)*vectorLength(b[0]-a[0],b[1]-a[1],g);
  };
  if(segment.type==='line'){
    const points=validPoint(segment.a)&&validPoint(segment.b)?[segment.a,segment.b]:segment.points;
    if(!Array.isArray(points)||points.length<2||!points.every(validPoint))throw Error('Не прочитан отрезок кромки.');
    return {lengthMm:points.slice(1).reduce((sum,p,i)=>sum+line(points[i],p),0),approximate:false};
  }
  if(segment.type==='arc'||segment.type==='circle'){
    if(!validPoint(segment.c)||![0,1].includes(segment.direction??1))throw Error('Не прочитана дуга кромки.');
    const circle=segment.type==='circle',radius=circle?segment.radius:validPoint(segment.a)?Math.hypot(segment.a[0]-segment.c[0],segment.a[1]-segment.c[1]):NaN;
    if(!positive(radius)||!circle&&(!validPoint(segment.b)||Math.abs(radius-Math.hypot(segment.b[0]-segment.c[0],segment.b[1]-segment.c[1]))>.04))throw Error('Не прочитан радиус кромки.');
    const start=circle?0:Math.atan2(segment.a[1]-segment.c[1],segment.a[0]-segment.c[0]),sign=(segment.direction??1)===1?1:-1;
    const span=circle?TAU:modulo(sign*(Math.atan2(segment.b[1]-segment.c[1],segment.b[0]-segment.c[0])-start))||TAU,arc={c:segment.c,radius,start,span,sign};
    const ranges=stableRanges(arcRange(arc,0,planes),arcRange(arc,thickness??0,planes));
    const uniform=Math.abs(g.xx-g.yy)<EPS*Math.max(1,g.xx,g.yy)&&Math.abs(g.xy)<EPS*Math.max(1,g.xx,g.yy);
    const lengthMm=uniform?ranges.reduce((sum,[a,b])=>sum+(b-a)*radius*Math.sqrt(g.xx),0):ranges.reduce((sum,[a,b])=>sum+integrate(s=>{const angle=start+sign*s;return radius*vectorLength(-Math.sin(angle),Math.cos(angle),g);},a,b),0);
    return {lengthMm,approximate:!uniform};
  }
  // Some sources expose already tessellated spline paths. Measure that stored
  // path, mark it approximate and never replace a curve by its endpoint chord.
  const points=segment.points;
  if(!Array.isArray(points)||points.length<2||!points.every(validPoint))throw Error('Не прочитана кривая кромки.');
  return {lengthMm:points.slice(1).reduce((sum,p,i)=>sum+line(points[i],p),0),approximate:true};
}
function materialOf(butt){
  const {name,code}=componentName(butt.material),materialName=name||'Материал кромки не указан',material=[materialName,code].filter(Boolean).join(' '),thickness=positive(butt.thickness)?butt.thickness:null,width=positive(butt.width)?butt.width:null;
  return {key:JSON.stringify([materialName.toLocaleLowerCase('ru'),code,thickness,width]),material,materialName,code,thickness,width};
}

/** Exact source-instance edge take-off. Millimetres stay unrounded until a PDF
 * formats them. `quantity` multiplies a product only once, independently of the
 * grouped drawing count. Unreadable assignments remain explicit, never guessed.
 */
function normalizeEdgeOverhang(value=0){
  const overhang=value==null||value===''?0:Number(value);
  if(!Number.isFinite(overhang)||overhang<0||overhang>1000)throw Error('Свес кромки должен быть от 0 до 1 000 мм.');
  return overhang;
}
export function documentEdgeInventory(report,{module=null,reservePercent=0,overhangMm=0,quantity=1}={}){
  reservePercent=normalizeEdgeReservePercent(reservePercent);
  overhangMm=normalizeEdgeOverhang(overhangMm);
  if(!Number.isSafeInteger(quantity)||quantity<1)throw Error('Укажите целое количество изделий от 1.');
  const selected=typeof module==='string'?module==='all'?null:report.modules?.find(m=>m.number===module):module;
  if(typeof module==='string'&&module!=='all'&&!selected)throw Error('Модуль для расчёта кромки не найден.');
  const parts=selected?.parts??report.parts??[],seen=new Set(),groups=new Map(),unknowns=[],unmeasuredParts=[];let duplicateAssignments=0;
  const rowFor=butt=>{const identity=materialOf(butt);if(!groups.has(identity.key))groups.set(identity.key,{...identity,segments:0,perProductLengthMm:0,approximate:false,unmeasuredAssignments:0,parts:[]});return groups.get(identity.key);};
  for(const part of parts){
    const instance=part.node??part;if(seen.has(instance))continue;seen.add(instance);
    const drawing=part.drawing;
    if(!drawing||drawing.error){if(part.node?.userData?.type===4002){unmeasuredParts.push({number:part.number||'',name:clean(part.name),reason:'Не прочитаны данные кромления детали.'});}continue;}
    const assignments=Array.isArray(drawing.butts)?drawing.butts:[],byElement=new Map();
    for(const [index,butt]of assignments.entries()){
      if(!butt||typeof butt!=='object'){unknowns.push({partNumber:part.number||'',partName:clean(part.name),edgeLabel:`Кр${index+1}`,material:'',reason:'Не прочитано назначение кромки.'});continue;}
      const key=Number.isInteger(butt.element)?butt.element:`unknown-${index}`;
      if(!byElement.has(key))byElement.set(key,[]);byElement.get(key).push({butt,index});
    }
    let g;try{g=metric(part);}catch{/* Preserve the per-assignment diagnostic below. */}
    for(const [element,records]of byElement){
      const unique=[...new Map(records.map(record=>[materialOf(record.butt).key,record])).values()];duplicateAssignments+=records.length-unique.length;
      for(const {butt,index}of unique){
        const row=rowFor(butt);let measured;
        try{
          if(unique.length>1)throw Error('На один участок назначены разные кромки; проверьте модель.');
          if(!g)throw Error('Не прочитан масштаб детали.');
          if(drawing.bent||part.node?.userData?.bentPanel)throw Error('Гнутая деталь: проверьте длину кромки по развёртке.');
          if(!Number.isInteger(element)||element<0)throw Error('Назначение кромки не связано с контуром.');
          measured=measureSegment(drawing.contour?.[element],drawing,g);
          if(!Number.isFinite(measured.lengthMm)||measured.lengthMm<0)throw Error('Не прочитана длина кромки.');
        }catch(error){row.unmeasuredAssignments++;unknowns.push({partNumber:part.number||'',partName:clean(part.name),edgeLabel:`Кр${index+1}`,material:row.material,reason:error.message});continue;}
        if(measured.lengthMm<=EPS)continue;
        row.segments++;row.perProductLengthMm+=measured.lengthMm;row.approximate||=measured.approximate;
        let record=row.parts.find(p=>p.instance===instance);
        if(!record){record={instance,number:part.number||'',name:clean(part.name),module:part.module?.number||'',moduleName:clean(part.module?.name),segments:0,lengthMm:0};row.parts.push(record);}
        record.segments++;record.lengthMm+=measured.lengthMm;
      }
    }
  }
  const rows=[...groups.values()].map(row=>{
    const segments=row.segments*quantity,cleanMetres=row.perProductLengthMm*quantity/1000;
    const overhangMetres=segments*overhangMm*2/1000,subtotal=cleanMetres+overhangMetres;
    const reserveMetres=subtotal*reservePercent/100;
    return {...row,segments,perProductSegments:row.segments,parts:row.parts.map(({instance,...part})=>part),cleanMetres,overhangMetres,reserveMetres,purchaseMetres:subtotal+reserveMetres};
  }).sort((a,b)=>a.material.localeCompare(b.material,'ru',{numeric:true})||(a.thickness??-1)-(b.thickness??-1)||(a.width??-1)-(b.width??-1));
  const warnings=[];
  if(unknowns.length)warnings.push(`Не рассчитано участков кромки: ${unknowns.length}. Их длина не включена в закупку; проверьте перечисленные детали.`);
  if(unmeasuredParts.length)warnings.push(`Не прочитаны данные кромления деталей: ${unmeasuredParts.length}. Закупочный метраж может быть неполным.`);
  if(rows.some(row=>row.approximate))warnings.push('Длина отдельных криволинейных участков рассчитана по исходной аппроксимации контура.');
  return {rows,reservePercent,overhangMm,quantity,cleanMetres:rows.reduce((sum,row)=>sum+row.cleanMetres,0),overhangMetres:rows.reduce((sum,row)=>sum+row.overhangMetres,0),reserveMetres:rows.reduce((sum,row)=>sum+row.reserveMetres,0),purchaseMetres:rows.reduce((sum,row)=>sum+row.purchaseMetres,0),unmeasuredAssignments:unknowns.length,unmeasuredParts,unknowns,duplicateAssignments,warnings,complete:!unknowns.length&&!unmeasuredParts.length};
}
