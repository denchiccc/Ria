import {sample} from './contours.js';
import {cuttingGrain, cuttingPartNumber, cuttingPartSettings, documentBlankSize} from './document-cutting-data.js';
import {contourBandOffsets} from './document-edge-allowance.js';
import {curvedBlankAdjustment} from './document-curved-blank.js';
import {filterCncMachining,steppedBlankBoundary} from './cnc-dxf-geometry.js';
import {holeFastenerType} from './drawing-fastener-dimensions.js';

const close = (a,b) => Math.abs(a-b) < 0.0001;
const xy = point => Array.isArray(point) && point.length >= 2 && point.slice(0,2).every(Number.isFinite);
const same = (a,b) => close(a[0],b[0]) && close(a[1],b[1]);
const localize = (en,ru,english) => en ? english : ru;
const area = ring => Math.abs(ring.reduce((sum,a,i) => {
  const b = ring[(i+1)%ring.length];
  return sum+a[0]*b[1]-a[1]*b[0];
},0))/2;
function contains(points,p) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i], b=points[j];
    if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}

function curvedEdge(a,b,c,direction,sweep) {
  if (!xy(c)) throw Error('arc');
  const segment={type:'arc',a,b,c,direction:Number(sweep===undefined ? direction : sweep>0)};
  if (sweep===undefined) {
    sweep=Math.atan2(b[1]-c[1],b[0]-c[0])-Math.atan2(a[1]-c[1],a[0]-c[0]);
    if (direction===1 && sweep<=0) sweep+=2*Math.PI;
    if (direction===0 && sweep>=0) sweep-=2*Math.PI;
  }
  return {a,b,bulge:Math.tan(sweep/4),points:sample(segment)};
}

function makeLoops(contour) {
  const loops=[], edges=[];
  for (const [index,e] of contour.entries()) {
    if(e.type==='circle') {
      if(!xy(e.c)||!(e.radius>0))throw Error('circle');
      const points=sample(e).slice(0,-1);
      const profile=[[1,0],[0,1],[-1,0],[0,-1]].map(([x,y])=>[e.c[0]+x*e.radius,e.c[1]+y*e.radius,Math.tan(Math.PI/8)]);
      loops.push({points,profile,indices:[index]});
      continue;
    }
    if(!xy(e.a)||!xy(e.b)||same(e.a,e.b))throw Error('edge');
    if(e.type==='line')edges.push({a:e.a,b:e.b,points:[e.a,e.b],bulge:0,index});
    else if(e.type==='arc'&&(Number.isFinite(e.sweep)||[0,1].includes(e.direction)))edges.push({...curvedEdge(e.a,e.b,e.c,e.direction,e.sweep),index});
    else throw Error('edge');
  }
  while(edges.length) {
    const first=edges.pop(), points=first.points.slice(0,-1), profile=[[...first.a,first.bulge]],indices=[first.index];
    let end=first.b;
    while(!same(first.a,end)){
      const index=edges.findIndex(e=>same(e.a,end)||same(e.b,end));
      if(index<0)throw Error('open contour');
      const [e]=edges.splice(index,1),forward=same(e.a,end);
      const ordered=forward?e.points:e.points.slice().reverse();
      profile.push([...ordered[0],forward?e.bulge:-e.bulge]);
      for(let i=0;i<ordered.length-1;i++)points.push(ordered[i]);
      indices.push(e.index);end=ordered.at(-1);
    }
    if(points.length<3)throw Error('empty contour');
    loops.push({points,profile,indices});
  }
  return loops.sort((a,b)=>area(b.points)-area(a.points));
}

function adjustedOutline(loop, adjustment, part, settings, bandOffsets) {
  if(adjustment.blankBoundary && !adjustment.glueAllowance)return adjustedBoundary(adjustment.blankBoundary);
  const [w,h]=part.drawing.dimensions;
  const alongDatum=(a,b)=>[0,w].some(x=>close(a[0],x)&&close(b[0],x))||[0,h].some(y=>close(a[1],y)&&close(b[1],y));
  const offsets=loop.indices.map((index,i)=>{
    const datum=alongDatum(loop.profile[i],loop.profile[(i+1)%loop.profile.length]);
    return (bandOffsets.get(index)??0)+(datum?(adjustment.glueAllowance??0):0);
  });
  if(offsets.every(v=>v===0))return loop;
  let boundary;
  if(loop.profile.some(p=>p[2]) && !adjustment.glueAllowance)
    boundary=curvedBlankAdjustment(part,w,h,{...settings,includeBoundary:true})?.blankBoundary;
  boundary??=steppedBlankBoundary(loop.profile,offsets).map((edge,i)=>({...edge,index:loop.indices[i]}));
  const result=adjustedBoundary(boundary);
  const low=[Infinity,Infinity],high=[-Infinity,-Infinity];
  for(const p of result.points)for(let i=0;i<2;i++){low[i]=Math.min(low[i],p[i]);high[i]=Math.max(high[i],p[i]);}
  if(!close(high[0]-low[0],adjustment.width)||!close(high[1]-low[1],adjustment.height))throw Error('blank size mismatch');
  return result;
}

function adjustedBoundary(boundary){
  const loop=makeLoops(boundary)[0];
  return {...loop,sourceEdges:new Map(boundary.map(edge=>[edge.index,edge]))};
}

function pocketProfile(groove,points,origin) {
  if(groove.sourceKind!=='pocket')return points;
  if(groove.circle && xy(groove.circle.center) && Number.isFinite(groove.circle.radius) && groove.circle.radius>0) {
    return makeLoops([{type:'circle',c:groove.circle.center,radius:groove.circle.radius}])[0].profile;
  }
  if(!groove.section?.some(e=>e.type==='arc'||e.type==='circle'))return points;
  const local=p=>p && [p[0]-origin[0],p[1]-origin[1]];
  const curves=groove.section.map(e=>({...e,a:local(e.a),b:local(e.b),c:local(e.c)}));
  for(const loop of makeLoops(curves)){
    const n=loop.points.length;
    if(n!==points.length)continue;
    const start=points.findIndex(p=>same(p,loop.points[0]));
    if(start>=0 && [1,-1].some(direction=>loop.points.every((p,i)=>same(p,points[(start+direction*i+n)%n]))))
      return loop.profile;
  }
  throw Error('Unverified pocket contour.');
}

function panelGeometry(part,settings,en,resolveFastener) {
  const say=(ru,english)=>localize(en,ru,english);
  const drawing=part.drawing;
  if(!drawing?.contour?.length || drawing.error || drawing.bent || drawing.clipPlanes?.length)
    throw Error(say('Требуется проверка исходного контура или подрезки плоскостью.','Check the source outline or bevel.'));
  const adjusted=documentBlankSize(part,{...settings,includeBoundary:true});
  if(adjusted.error)throw Error(en?'Check edge deductions and machining allowances.':adjusted.error.reason);
  let outer,inner;
  try {
    const loops=makeLoops(drawing.contour);
    if(!loops.length)throw Error('empty');
    [outer,...inner]=loops;
    if(inner.some((loop,i)=>!contains(outer.points,loop.points[0])||inner.some((other,j)=>i!==j&&contains(other.points,loop.points[0]))))throw Error('disjoint');
    const bandOffsets=contourBandOffsets(drawing.butts||[],drawing.contour,settings);
    if(!bandOffsets||inner.some(loop=>loop.indices.some(i=>(bandOffsets.get(i)??0)!==0)))throw Error('invalid edge offset');
    outer=adjustedOutline(outer,adjusted.adjustment,part,settings,bandOffsets);
  } catch {
    throw Error(say('Не подтверждён замкнутый контур заготовки с выбранными припусками.','No verified closed blank outline with these allowances.'));
  }
  const holes=[], grooves=[], warnings=[];
  for (const hole of drawing.holes||[]) {
    if(!['A','B'].includes(hole.side)||!xy(hole.entry)||!hole.direction?.every(Number.isFinite)||!(Math.abs(hole.direction[2])>=.99999)||
       !Number.isFinite(hole.diameter)||hole.diameter<=0||!Number.isFinite(hole.depth)||hole.depth<=0||hole.uncertain?.length) {
      warnings.push([hole.label||hole.id,hole.side,say('сверление требует отдельной установки или проверки','drilling requires a separate setup or review')].filter(Boolean).join(' · '));continue;
    }
    const fastenerType=holeFastenerType(hole)??resolveFastener?.(part.node,hole);
    holes.push({label:hole.label||hole.id,center:hole.entry.slice(0,2),side:hole.side,through:hole.through===true,diameter:hole.diameter,depth:hole.depth,
      ...(fastenerType?{fastenerType}:{})});
  }
  for (const groove of drawing.grooves||[]) {
    const sides=groove.sides||[], points=groove.points?.map(p=>p.slice(0,2)),depth=groove.depth;
    if(!sides.some(s=>s==='A'||s==='B') || groove.uncertain?.length || !Number.isFinite(depth)||depth<=0||
       !points||points.length<3||!points.every(xy)){
      warnings.push([groove.label||groove.id,say('паз требует проверки','groove requires review')].filter(Boolean).join(' · '));continue;
    }
    if(same(points[0],points.at(-1))) points.pop();
    try {
      const profile=pocketProfile(groove,points,drawing.origin);
      grooves.push({label:groove.label||groove.id,points:profile,depth,side:sides.includes('A')?'A':'B',through:sides.includes('A')&&sides.includes('B')&&close(depth,drawing.dimensions[2])});
    }catch{warnings.push([groove.label||groove.id,say('не удалось подтвердить точный контур выборки','check the source pocket contour')].filter(Boolean).join(' · '));}
  }
  const bands=(drawing.butts||[]).map(band=>{
    const segment=outer.sourceEdges?.get(band.element)??drawing.contour[band.element];
    const points=sample(Number.isFinite(segment.sweep)?{...segment,direction:Number(segment.sweep>0)}:segment);
    return {points,material:band.material,thickness:band.thickness};
  });
  const partGeometry={profile:outer.profile,outline:outer.points,cutouts:inner.map(loop=>loop.profile),holes,grooves,
    curveTolerance:outer.profile.some(p=>p[2]) ? 0.05 : 0};
  const checked=filterCncMachining(partGeometry,en?'en':'ru');
  return {...partGeometry,holes:checked.holes,grooves:checked.grooves,warnings:warnings.concat(checked.warnings),bands};
}

// Only plain, local millimetre coordinates cross the worker boundary. The scene
// graph can be cyclic and may contain a separate mesh for every fitting.
export function cncPartsForMaterial(group,cutting,sheet,quantity=1,language='ru',firstIndex=0,includePart=null,resolveFastener=null) {
  const parts=[],issues=[],en=language==='en';
  for(const [i,source] of group.parts.entries()) {
    if(includePart&&!includePart(source))continue;
    const label=[cuttingPartNumber(source),source.name].filter(Boolean).join(' · ');
    try{
      const settings=cuttingPartSettings(source,cutting,cutting.parts,cutting.materials);
      const grain=cuttingGrain(source);
      if(settings.respectGrain&&grain.known&&!grain.axis)throw Error(localize(en,'Наклонная текстура требует проверки.','Review the angled grain direction.'));
      const rotations=!settings.respectGrain?[0,90,180,270]:!grain.known?[0]:grain.axis===(sheet.grainAxis||'x')?[0,180]:[90,270];
      const grainAxis=settings.respectGrain&&grain.known?grain.axis:null;
      const {warnings,...geometry}=panelGeometry(source,settings,en,resolveFastener);
      for(const reason of warnings)issues.push({label,reason,operation:true});
      for(let copy=0;copy<quantity;copy++)parts.push({...geometry,id:JSON.stringify([group.key,firstIndex+i,copy]),material:group.material,thickness:group.thickness,label,rotations,
        ...(grainAxis?{grainAxis}:{})});
    }catch(error){issues.push({label,reason:error.message});}
  }
  return {parts,issues};
}
