import {cuttingContourPaths,cuttingGroovePaths} from './document-cutting-contours.js';
import {rotatedCuttingOffset} from './document-cutting-orientation.js';

// A black, inset stroke identifies the band on paper. The specification
// carries the actual band thickness. Narrow strips can limit the stroke width.
const EDGE_STYLE=Object.freeze({color:'#000000',lineWidth:.7});
const EPS=1e-7;
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const length=points=>points.slice(1).reduce((sum,p,i)=>sum+distance(points[i],p),0);
const add=(p,v,f=1)=>[p[0]+v[0]*f,p[1]+v[1]*f];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function usablePoints(points){
  if(!Array.isArray(points)||points.some(p=>!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite)))return [];
  return points.filter((p,i)=>!i||distance(p,points[i-1])>EPS).map(p=>p.slice(0,2));
}
function inside(point,polygons){
  let result=false;
  for(const polygon of polygons)for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i],b=polygon[j];
    if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])result=!result;
  }
  return result;
}
function solidOrBoundary(point,polygons){
  if(inside(point,polygons))return true;
  // Offset endpoints may still touch the adjoining contour until the final
  // longitudinal trim. Treat that exact boundary as valid, never nearby void.
  for(const polygon of polygons)for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[j],b=polygon[i],dx=b[0]-a[0],dy=b[1]-a[1],square=dx*dx+dy*dy;
    const t=square?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/square)):0;
    if(distance(point,[a[0]+dx*t,a[1]+dy*t])<EPS)return true;
  }
  return false;
}

// Trim by accumulated arc length once at each end. Trimming every tessellated
// arc segment would turn a continuous edge mark into a dotted/broken curve.
function shortened(points,start,end){
  const total=length(points),stop=total-end,result=[];
  if(!(stop>start+EPS))return result;
  let travelled=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],size=distance(a,b),next=travelled+size;
    if(size>EPS&&next>start&&travelled<stop){
      const first=lerp(a,b,Math.max(0,(start-travelled)/size)),last=lerp(a,b,Math.min(1,(stop-travelled)/size));
      if(!result.length||distance(result.at(-1),first)>EPS)result.push(first);
      if(distance(result.at(-1),last)>EPS)result.push(last);
    }
    travelled=next;if(travelled>=stop)break;
  }
  return result;
}
function safeOffset(points,normals,amount,polygons){
  const moved=[add(points[0],normals[0],amount)];
  for(let i=1;i<points.length-1;i++){
    const before=normals[i-1],after=normals[i],sum=add(before,after),size=Math.hypot(...sum);
    if(size<EPS)return null;
    const miter=sum.map(n=>n/size),denominator=dot(miter,before);
    // Do not extend a sharp/concave corner into a fictitious long spike.
    if(denominator<.5){moved.push(add(points[i],before,amount),add(points[i],after,amount));}
    else moved.push(add(points[i],miter,amount/denominator));
  }
  moved.push(add(points.at(-1),normals.at(-1),amount));
  if(polygons.length&&moved.some((point,i)=>!solidOrBoundary(point,polygons)||i&&[.25,.5,.75].some(t=>!inside(lerp(moved[i-1],point,t),polygons))))return null;
  return usablePoints(moved);
}
function offset(points,side,inset,polygons,allowReduced=true){
  // Page coordinates have downward Y; these normals always point into a
  // rectangular blank. Curved/internal contours need actual solid membership.
  const straight={left:[1,0],right:[-1,0],top:[0,1],bottom:[0,-1]}[side];
  let normals;
  if(straight)normals=points.slice(1).map(()=>straight);
  else if(polygons.length){
    normals=[];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],size=distance(a,b),normal=[-(b[1]-a[1])/size,(b[0]-a[0])/size],midpoint=lerp(a,b,.5);
      const probe=Math.max(1e-5,Math.min(inset*.2,size*.05));let found=null;
      for(const factor of [1,2,4,.25]){
        const left=inside(add(midpoint,normal,probe*factor),polygons),right=inside(add(midpoint,normal,-probe*factor),polygons);
        if(left!==right){found=normal.map(n=>n*(left?1:-1));break;}
      }
      if(!found)return {points,inset:0,reliable:false};
      normals.push(found);
    }
  }else return {points,inset:0,reliable:false};
  for(const factor of allowReduced?[1,.5,.25,.125]:[1]){
    const candidate=safeOffset(points,normals,inset*factor,polygons);
    if(candidate?.length>=2)return {points:candidate,inset:inset*factor,reliable:true};
  }
  // Keep the actual source curve if an inside offset cannot be proved. A
  // shortened curve is more honest than inventing its inner side.
  return {points,inset:0,reliable:false};
}

function pathGeometry(paths){
  const segments=[],polygons=[];
  for(const path of paths){
    const points=usablePoints(path.points);
    if(points.length<2)continue;
    const footprint=path.fillPoints?usablePoints(path.fillPoints):path.closed?points:[];
    if(footprint.length>=3)polygons.push(footprint);
    const line=path.closed?[...points,points[0]]:points;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],size=distance(a,b);
      if(size<=EPS)continue;
      const tangent=[(b[0]-a[0])/size,(b[1]-a[1])/size];
      segments.push({a,b,size,tangent,normal:[-tangent[1],tangent[0]]});
    }
  }
  return {segments,polygons};
}

// Intersect the band segment with a narrow rectangle around the groove
// segment, including its ends. Coordinates stay in print points at any scale.
function blockedInterval(a,b,segment,gap){
  const {a:start,b:end,size,tangent,normal}=segment;
  for(let axis=0;axis<2;axis++){
    if(Math.max(a[axis],b[axis])+gap*1.5<Math.min(start[axis],end[axis]) ||
       Math.min(a[axis],b[axis])-gap*1.5>Math.max(start[axis],end[axis]))return null;
  }
  const origin=[a[0]-start[0],a[1]-start[1]],vector=[b[0]-a[0],b[1]-a[1]];
  let low=0,high=1;
  for(const [axis,min,max] of [[tangent,-gap,size+gap],[normal,-gap,gap]]){
    const position=dot(origin,axis),delta=dot(vector,axis);
    if(Math.abs(delta)<EPS){
      if(position<min||position>max)return null;
    }else{
      const one=(min-position)/delta,two=(max-position)/delta;
      low=Math.max(low,Math.min(one,two));
      high=Math.min(high,Math.max(one,two));
      if(low>=high)return null;
    }
  }
  return [low,high];
}

function clearMark(points,{segments,polygons},gap){
  if(points.length<2)return {fragments:[],changed:false};
  if(!segments.length)return {fragments:[points],changed:false};
  const fragments=[];
  const append=(a,b)=>{
    const run=fragments.at(-1);
    if(run&&distance(run.at(-1),a)<EPS)run.push(b);
    else fragments.push([a,b]);
  };
  let changed=false;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const blocked=segments.map(segment=>blockedInterval(a,b,segment,gap)).filter(Boolean).sort((a,b)=>a[0]-b[0]);
    let from=0;
    const addRun=to=>{
      if(to-from<EPS)return;
      if(polygons.some(polygon=>inside(lerp(a,b,(from+to)/2),[polygon]))){changed=true;return;}
      const start=lerp(a,b,from),end=lerp(a,b,to);
      append(start,end);
    };
    for(const [low,high] of blocked){
      changed=true;
      addRun(low);
      from=Math.max(from,high);
    }
    addRun(1);
  }
  return {fragments,changed};
}

/**
 * placement.width/height and edge.points are local millimetres, lower-left,
 * already rotated by the planner. x/y locate the blank's TOP-left in page pt;
 * scale is pt/mm. Result points and lineWidth are ready for book.line().
 */
export function cuttingEdgeMarks(placement,{x=0,y=0,scale=1,grooves,labelBounds=[],contours}={}){
  const width=placement?.width*scale,height=placement?.height*scale;
  if(![x,y,width,height,scale].every(Number.isFinite)||width<=0||height<=0||scale<=0)return [];
  const pagePoint=point=>[x+point[0]*scale,y+height-point[1]*scale];
  const paths=contours??cuttingContourPaths(placement,{x,y,scale,clipToBlank:false});
  const adjustment=placement.sizeAdjustment,adjusted=adjustment&&(adjustment.subtractEdges||adjustment.jointing||adjustment.glueAllowance>0);
  const shift=adjusted?rotatedCuttingOffset(adjustment.offsets,placement.rotation):[0,0];
  // Hole-only fallback data does not define a solid. Parity would incorrectly
  // classify the opening itself as material without a proven outer outline.
  const polygons=paths.some(path=>path.kind==='outline')?paths.map(path=>path.points):[];
  const shortSide=Math.min(width,height),commonInset=Math.min(4,shortSide*.2),marks=[];
  const machining=pathGeometry(grooves??cuttingGroovePaths(placement,{x,y,scale}));
  for(const edge of placement.edges||[]){
    const straight=adjusted&&['left','right','bottom','top'].includes(edge.side);
    let local=usablePoints(edge.points);
    if(adjusted)local=local.map(([u,v])=>{
      u=Math.max(0,Math.min(placement.width,u+shift[0]));v=Math.max(0,Math.min(placement.height,v+shift[1]));
      if(straight){if(edge.side==='left')u=0;else if(edge.side==='right')u=placement.width;else if(edge.side==='bottom')v=0;else v=placement.height;}
      return [u,v];
    });
    const source=usablePoints(local).map(pagePoint),sourceLength=length(source);
    if(source.length<2||sourceLength<=EPS)continue;
    const style=EDGE_STYLE,requestedInset=Math.min(commonInset,sourceLength*.16);
    const solid=straight?[[[x,y],[x+width,y],[x+width,y+height],[x,y+height]]]:polygons;
    const original=offset(source,edge.side,requestedInset,solid);
    const lineWidth=Math.min(style.lineWidth,commonInset*.8,sourceLength*.12,...(original.inset>0?[original.inset*.8]:[]));
    if(!(lineWidth>EPS))continue;
    const strokeRadius=lineWidth/2+.13;
    const minimumGap=strokeRadius+Math.min(.65,shortSide*.07);
    const preferredGap=strokeRadius+Math.min(2.6,shortSide*.16);
    const makeCandidate=moved=>{
      const pathLength=length(moved.points);
      const trim=Math.min(pathLength*.4,Math.max(moved.inset,requestedInset)+lineWidth+2);
      const points=shortened(moved.points,trim,trim);
      return {...moved,points,trim,pathLength};
    };
    let chosen=makeCandidate(original),runs=clearMark(chosen.points,machining,minimumGap);
    if(original.reliable&&clearMark(chosen.points,machining,preferredGap).changed){
      // Keep a readable white gap on paper. On a narrow blank where the
      // original stroke conflicts, a smaller inward clearance is acceptable.
      const originalConflicts=runs.changed;
      const step=Math.min(.5,commonInset/4);
      const maxInset=Math.min(requestedInset+8,shortSide*.45,sourceLength*.4);
      let inset=original.inset;
      while(inset<maxInset-EPS){
        inset=Math.min(inset+step,maxInset);
        const moved=offset(source,edge.side,inset,solid,false);
        if(!moved.reliable)continue;
        const candidate=makeCandidate(moved);
        const spaced=clearMark(candidate.points,machining,preferredGap);
        if(!spaced.changed){chosen=candidate;runs=spaced;break;}
        if(!originalConflicts)continue;
        const visible=clearMark(candidate.points,machining,minimumGap);
        if(!visible.changed||!runs.fragments.length&&visible.fragments.length){chosen=candidate;runs=visible;}
      }
    }
    for(const points of runs.fragments)marks.push({edge,points,color:style.color,lineWidth,inset:chosen.inset,trimStart:chosen.trim,trimEnd:chosen.trim,
      insetReliable:chosen.reliable,limited:lineWidth<style.lineWidth-EPS,sourceLength,pathLength:chosen.pathLength});
  }
  return clearCuttingEdgeLabels(marks,labelBounds);
}

export function clearCuttingEdgeLabels(marks,labelBounds){
  if(!marks.length||!labelBounds.length)return marks;
  const labels=pathGeometry(labelBounds.map(({left,top,right,bottom})=>({
    closed:true,points:[[left,top],[right,top],[right,bottom],[left,bottom]]
  })));
  return marks.flatMap(mark=>{
    const {changed,fragments}=clearMark(mark.points,labels,mark.lineWidth/2+1.2);
    return changed?fragments.map(points=>({...mark,points})):[mark];
  });
}
