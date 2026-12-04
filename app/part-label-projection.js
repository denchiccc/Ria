import {bandsInView} from './drawing-bands.js';
import {faceLoops,holeInView,groovePoints,clipOperations} from './drawing-data.js';
import {grooveProjection,holeProjection} from './drawing-xray.js';
import {contourShapes,sample} from './contours.js';

const ink='#000000';
const solid={color:ink,width:.45};
const hidden={color:ink,width:.35,dash:[1.1,.8]};
const edge={color:ink,width:.5};
const edgeOffset=2.6,edgePadding=3.6;
const finitePoint=(point,length=2)=>Array.isArray(point)&&point.length>=length&&point.slice(0,length).every(Number.isFinite);
const usableSize=dimensions=>Array.isArray(dimensions)&&dimensions.length===3&&dimensions.every(value=>Number.isFinite(value)&&value>0);
const array=value=>Array.isArray(value)?value:[];

function containsMaterial([x,y],loops){
  let inside=false;
  for(const loop of loops)for(let index=0;index<loop.length;index++){
    const [ax,ay]=loop[index],[bx,by]=loop[(index+1)%loop.length];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

function edgeBars(points,loops){
  const segments=[];
  for(let index=1;index<points.length;index++){
    const a=points[index-1],b=points[index],dx=b[0]-a[0],dy=b[1]-a[1];
    const length=Math.hypot(dx,dy);
    if(length<1e-6)continue;
    const normal=[-dy/length,dx/length],middle=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    let outside;
    // Sample on both sides of the physical contour, including the walls of
    // cutouts. Use paper units so near probes survive label-scale drawings.
    for(const probe of [.025,.1,.35]){
      const positive=containsMaterial([middle[0]+normal[0]*probe,middle[1]+normal[1]*probe],loops);
      const negative=containsMaterial([middle[0]-normal[0]*probe,middle[1]-normal[1]*probe],loops);
      if(positive!==negative){outside=positive?normal.map(value=>-value):normal;break;}
    }
    if(!outside){segments.push(null);continue;}
    segments.push({a,b,normal:outside});
  }
  const close=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6;
  const offset=(point,normal)=>[point[0]+normal[0]*edgeOffset,point[1]+normal[1]*edgeOffset];
  const join=(point,a,b)=>{
    const [nx,ny]=[a[0]+b[0],a[1]+b[1]];
    const denominator=1+a[0]*b[0]+a[1]*b[1];
    return denominator>.55?offset(point,[nx/denominator,ny/denominator]):null;
  };
  const bars=[];
  let current,previous;
  for(const segment of segments){
    const corner=segment&&previous&&close(previous.b,segment.a)?join(segment.a,previous.normal,segment.normal):null;
    if(corner){current[current.length-1]=corner;current.push(offset(segment.b,segment.normal));}
    else if(segment){current=[offset(segment.a,segment.normal),offset(segment.b,segment.normal)];bars.push(current);}
    previous=segment;
  }
  if(bars.length===1&&segments.length>1&&segments[0]&&segments.at(-1)&&close(segments[0].a,segments.at(-1).b)){
    const corner=join(segments[0].a,segments[0].normal,segments.at(-1).normal);
    if(corner){bars[0][0]=corner;bars[0][bars[0].length-1]=corner;}
  }
  return bars;
}

export function appendPartLabelProjection(items,drawing,box,{side='A',showHidden=true}={}){
  if(!usableSize(drawing?.dimensions)||drawing.error)return false;
  const [width,height]=drawing.dimensions;
  const source={...drawing,loops:array(drawing.loops).filter(loop=>Array.isArray(loop)&&loop.length>2&&loop.every(point=>finitePoint(point))),
    clipPlanes:array(drawing.clipPlanes),contour:array(drawing.contour),butts:array(drawing.butts)};
  // Compact source records can retain exact segments and band assignments
  // without their sampled points. Render those same segments in part axes.
  if(!source.loops.length&&source.contour.length){
    try{
      source.loops=contourShapes(source.contour).flatMap(shape=>[shape,...shape.holes].map(path=>path.getPoints().map(p=>[p.x,p.y])));
    }catch{return false;}
  }
  if(source.butts.some(b=>source.contour[b.element]&&!source.contour[b.element].points?.length)){
    source.contour=source.contour.map(segment=>{
      if(segment.points?.length)return segment;
      try{return {...segment,points:sample(segment)};}catch{return segment;}
    });
  }
  const contour=faceLoops(source,side),bands=bandsInView(source,side);
  if(!contour.length)return false;
  if(bands.length)box={x:box.x+edgePadding,y:box.y+edgePadding,width:box.width-2*edgePadding,height:box.height-2*edgePadding};
  if(box.width<1||box.height<1)return false;
  const straightScale=Math.min(box.width/width,box.height/height);
  const rotatedScale=Math.min(box.width/height,box.height/width);
  const rotated=rotatedScale>straightScale;
  const scale=rotated?rotatedScale:straightScale;
  const plotWidth=rotated?height:width,plotHeight=rotated?width:height;
  const x=box.x+(box.width-plotWidth*scale)/2;
  const y=box.y+(box.height+plotHeight*scale)/2;
  const paper=([px,py])=>rotated?[x+py*scale,y-(width-px)*scale]:[x+px*scale,y-py*scale];
  const path=(points,style,closed=false)=>{
    if(points.length>1&&points.every(point=>finitePoint(point)))items.push({kind:'path',points:points.map(paper),closed,...style});
  };
  for(const loop of contour)path(loop,solid,true);
  for(const clip of clipOperations(source,side))path(clip.points,hidden);
  for(const groove of array(drawing.grooves)){
    if(!Array.isArray(groove.points)||!groove.points.length||!groove.points.every(point=>finitePoint(point)))continue;
    const visible=groovePoints({...groove,sides:array(groove.sides)},side,source.dimensions).length;
    if(visible||showHidden)path(grooveProjection(groove,side,source.dimensions),visible?solid:hidden,true);
  }
  for(const hole of array(drawing.holes)){
    if(!finitePoint(hole.entry,3)||!finitePoint(hole.direction,3)||!Number.isFinite(hole.diameter)||hole.diameter<=0||!Number.isFinite(hole.depth)||hole.depth<=0)continue;
    const visible=holeInView(hole,side);
    if(!visible&&!showHidden)continue;
    const projection=holeProjection(hole,side,source.dimensions),style=visible?solid:hidden;
    if(!projection.circle){path(projection.outline,style,true);continue;}
    const [cx,cy]=projection.point,radius=Math.max(hole.diameter/2,.55/scale);
    const points=Array.from({length:20},(_,index)=>{
      const angle=index*Math.PI/10;
      return [cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)];
    });
    path(points,style,true);
  }
  const paperContour=contour.map(loop=>loop.map(paper));
  for(const band of bands)for(const points of band.paths){
    for(const bar of edgeBars(points.map(paper),paperContour))items.push({kind:'path',points:bar,closed:false,...edge});
  }
  return true;
}
