import {documentLabel,documentMessage} from './document-locale.js';
import {projectPoint,viewSize} from './drawing-data.js';

const EPS=.025;
const same=(points,axis,value)=>points.every(p=>Math.abs(p[axis]-value)<EPS);

// Elem is the original contour index, including arcs and inner cutouts.
// Keep that link, rather than guessing four edges from the panel's dimensions.
export function drawingBands(d){
  return (d.butts||[]).flatMap((butt,i)=>{
    const contour=Number.isInteger(butt.element)?d.contour[butt.element]:null;
    if(!contour?.points?.length||contour.points.some(p=>!p.every(Number.isFinite)))return [];
    return [{label:`Кр${i+1}`,contourId:contour.id,material:butt.material||documentLabel('Материал не указан'),thickness:butt.thickness,points:contour.points}];
  });
}

function clippedPaths(points,planes){
  const paths=[];
  for(let i=1;i<points.length;i++){
    let a=points[i-1].slice(),b=points[i].slice(),kept=true;
    for(const plane of planes||[]){
      const value=p=>plane.x*p[0]+plane.y*p[1]+plane.z*p[2]+plane.d;
      const fa=value(a),fb=value(b);
      if(fa<-1e-6&&fb<-1e-6){kept=false;break;}
      if((fa<0)!==(fb<0)){
        const t=fa/(fa-fb),p=a.map((v,j)=>v+t*(b[j]-v));
        if(fa<0)a=p;else b=p;
      }
    }
    if(!kept||Math.hypot(...a.map((v,j)=>v-b[j]))<1e-6)continue;
    const previous=paths.at(-1);
    if(previous&&Math.hypot(...a.map((v,j)=>v-previous.at(-1)[j]))<1e-6)previous.push(b);
    else paths.push([a,b]);
  }
  return paths;
}

export function bandsInView(d,side){
  const face=side==='A'||side==='B',[w,h,t]=d.dimensions,[vw,vh]=viewSize(side,d.dimensions);
  return drawingBands(d).flatMap(band=>{
    let points;
    if(face)points=band.points.map(p=>[...p,side==='A'?t:0]);
    else{
      const axis=side==='left'||side==='right'?0:1;
      const boundary=side==='right'?w:side==='top'?h:0;
      if(!same(band.points,axis,boundary))return [];
      // A standard end view shows only banding on that actual end, never
      // another edge projected on top of it through the panel.
      const a=band.points[0],b=band.points.at(-1);
      points=[[...a,0],[...b,0],[...b,t],[...a,t],[...a,0]];
    }
    const paths=clippedPaths(points,d.clipPlanes).map(path=>path.map(p=>projectPoint(p,side,d.dimensions)));
    if(!paths.length)return [];
    const projected=paths.flat();
    const location=!face?'Этот торец':same(projected,0,0)?'Слева':same(projected,0,vw)?'Справа':same(projected,1,0)?'Снизу':same(projected,1,vh)?'Сверху':'Участок контура';
    return [{...band,paths,location}];
  });
}

export function bandDescription(band,format){
  return `${band.label} · ${documentLabel(band.location)} · ${band.material.replace(/[\r\n]+/g,' · ')} · ${band.thickness>0?format(band.thickness)+documentLabel(' мм'):documentLabel('толщина не указана')}`;
}

export function bandNote(d,side){
  const all=drawingBands(d),unread=(d.butts?.length||0)-all.length;
  if(unread)return documentMessage`Не удалось привязать к контуру назначений кромки: ${unread}.`;
  if(!all.length)return documentLabel('Кромка не назначена в модели.');
  if(!bandsInView(d,side).length)return side==='A'||side==='B'?documentLabel('На этом виде нет закромлённых участков.'):documentLabel('На этом торце кромка не назначена.');
  return documentLabel('Кр — закромлённый участок. Стороны указаны для текущего вида.');
}

// Wrap before escaping, so long material names also fit in the downloaded SVG.
export function wrapBandText(value,max=100){
  const lines=[];let line='';
  for(const word of value.split(/\s+/)){
    if(line&&line.length+word.length+1>max){lines.push(line);line='';}
    let rest=word;
    while(rest.length>max){if(line){lines.push(line);line='';}lines.push(rest.slice(0,max));rest=rest.slice(max);}
    line+=(line?' ':'')+rest;
  }
  if(line)lines.push(line);
  return lines;
}
