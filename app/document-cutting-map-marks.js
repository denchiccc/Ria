import {cuttingContourPaths,cuttingGroovePaths} from './document-cutting-contours.js';

export const cuttingMapGrooveDash=[7,5];
const epsilon=1e-6;
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const ordered=(a,b)=>Math.abs(a[0]-b[0])>=Math.abs(a[1]-b[1])?a[0]<=b[0]:a[1]<=b[1];
const boundary=(a,b,box)=>[0,1].some(axis=>box[axis].some(edge=>Math.abs(a[axis]-edge)<epsilon&&Math.abs(b[axis]-edge)<epsilon));

export const isCuttingMapGroove=path=>path.machiningKind!=='cutout'&&!path.through&&path.sourceKind!=='pocket';
export function cuttingMapGrooves(placement,options){
  return cuttingGroovePaths(placement,options).filter(isCuttingMapGroove);
}

export function cuttingMapEdges(placement){
  const cutouts=placement.part?.drawing?.cutouts??[];
  const excluded=new Set(cutouts.flatMap(cutout=>(cutout.segments??[]).map(segment=>segment.contourId).filter(Boolean)));
  return (placement.edges??[]).filter(edge=>!excluded.has(edge.contourId));
}

export function cuttingMapOutlines(placement,options){
  if(!placement.rectangularEnvelope||placement.part?.drawing?.cutouts?.some(cutout=>cutout.sourceKind==='edge-contour'))return [];
  const {x=0,y=0,scale=1}=options;
  const box=[[x,x+placement.width*scale],[y,y+placement.height*scale]];
  return cuttingContourPaths(placement,options).filter(path=>path.kind==='outline').flatMap(path=>visibleOutline(path,box));
}

function visibleOutline(path,box){
  const {points,closed}=path,segments=points.slice(1).map((b,i)=>[points[i],b]);
  if(closed)segments.push([points.at(-1),points[0]]);
  if(segments.every(([a,b])=>!boundary(a,b,box)))return [path];
  const runs=[];
  let run=null;
  for(const [a,b] of segments){
    if(boundary(a,b,box)){run=null;continue;}
    if(run)run.push(b);
    else{run=[a,b];runs.push(run);}
  }
  return runs.map(points=>({...path,points,closed:false}));
}

function straightTracks(path,box,separation){
  if(!path.sourceStraightSaw)return null;
  const footprint=path.closed?path.points:path.fillPoints;
  if(footprint?.length!==4)return null;
  const edges=footprint.map((a,i)=>[a,footprint[(i+1)%4]]);
  const lengths=edges.map(([a,b])=>distance(a,b)),longest=Math.max(...lengths),i=lengths.indexOf(longest);
  const [a,b]=edges[i],opposite=edges[(i+2)%4];
  if(longest<epsilon||Math.abs(lengths[(i+2)%4]-longest)>epsilon)return null;
  const [c,d]=distance(a,opposite[0])<distance(a,opposite[1])?opposite:opposite.toReversed();
  const [start,end]=[midpoint(a,c),midpoint(b,d)];
  const horizontal=Math.abs(start[1]-end[1])<epsilon,vertical=Math.abs(start[0]-end[0])<epsilon;
  if(!horizontal&&!vertical)return null;
  const axis=horizontal?1:0,along=1-axis,center=start[axis];
  const gap=Math.max(Math.abs(a[axis]-c[axis]),separation);
  const [min,max]=box[axis];
  const inset=Math.min(separation*.22,(max-min)*.12);
  const usable=max-min-inset*2;
  const width=Math.min(gap,usable);
  const lower=Math.max(min+inset,Math.min(center-width/2,max-inset-width));
  const positions=usable<separation*.8?[center]:[lower,lower+width];
  return positions.map(at=>{
    const from=horizontal?[Math.min(start[along],end[along]),at]:[at,Math.min(start[along],end[along])];
    const to=horizontal?[Math.max(start[along],end[along]),at]:[at,Math.max(start[along],end[along])];
    return {...path,points:[from,to],closed:false,fillPoints:undefined};
  });
}

/** Parallel print marks follow the source run with one shared phase. The
 * printed spacing is a symbol; measured offsets stay on the raw footprint. */
export function cuttingMapGrooveStrokes(paths,{x=0,y=0,width,height,separation=2}){
  const box=[[x,x+width],[y,y+height]],seen=new Set(),out=[],straight=new Map();
  for(const path of paths){
    const tracks=straightTracks(path,box,separation)??visibleOutline(path,box);
    for(const track of tracks){
      const points=!track.closed&&!ordered(track.points[0],track.points.at(-1))?track.points.toReversed():track.points;
      const key=JSON.stringify(points.map(point=>point.map(value=>Math.round(value*1000))));
      if(seen.has(key))continue;
      seen.add(key);
      const horizontal=points.length===2&&Math.abs(points[0][1]-points[1][1])<epsilon;
      const vertical=points.length===2&&Math.abs(points[0][0]-points[1][0])<epsilon;
      if(!horizontal&&!vertical){out.push({...track,points});continue;}
      const axis=horizontal?0:1,coordinate=points[0][1-axis],lineKey=axis+':'+Math.round(coordinate*1000);
      if(!straight.has(lineKey))straight.set(lineKey,{axis,coordinate,intervals:[]});
      straight.get(lineKey).intervals.push({from:points[0][axis],to:points[1][axis],track});
    }
  }
  for(const {axis,coordinate,intervals} of straight.values()){
    const runs=[];
    for(const interval of intervals.sort((a,b)=>a.from-b.from)){
      const previous=runs.at(-1);
      if(previous&&interval.from<=previous.to+epsilon)previous.to=Math.max(previous.to,interval.to);
      else runs.push(interval);
    }
    for(const {from,to,track} of runs){
      const points=axis===0?[[from,coordinate],[to,coordinate]]:[[coordinate,from],[coordinate,to]];
      out.push({...track,points});
    }
  }
  return out;
}

export function cuttingSawCenter(cut){
  // At a stock edge part of the blade can run in air. Its centre stays half
  // the nominal kerf away from the edge of the piece that must be retained.
  if(Number.isFinite(cut.at)&&Number.isFinite(cut.kerf)&&(cut.keep==='before'||cut.keep==='after')){
    return cut.at+(cut.keep==='before'?cut.kerf:-cut.kerf)/2;
  }
  return Number.isFinite(cut.kerfStart)&&Number.isFinite(cut.kerfEnd)?(cut.kerfStart+cut.kerfEnd)/2:cut.at;
}
