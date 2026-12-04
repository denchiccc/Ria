import {partTextBox} from './part-annotations.js';

// Page-space collision geometry shared by automatic dimension placement.
// Labels are obstacles before paint order is considered; white rectangles
// must never be used to conceal an intersecting dimension or extension line.
const EPS=1e-6;
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<EPS;
export const dimensionLabelWidth=(text,size)=>[...String(text)].reduce((w,c)=>w+(/[.,]/.test(c)?.3:.62)*size,0);
export const expandDimensionRect=(r,p)=>({left:r.left-p,right:r.right+p,top:r.top-p,bottom:r.bottom+p});
export const dimensionRectsOverlap=(a,b)=>a.left<b.right-EPS&&a.right>b.left+EPS&&a.top<b.bottom-EPS&&a.bottom>b.top+EPS;

export function dimensionSegmentHitsRect(segment,rect){
  const [a,b]=[segment.a,segment.b],dx=b[0]-a[0],dy=b[1]-a[1];let lo=0,hi=1;
  for(const [p,q] of [[-dx,a[0]-rect.left],[dx,rect.right-a[0]],[-dy,a[1]-rect.top],[dy,rect.bottom-a[1]]]){
    if(Math.abs(p)<EPS){if(q<-EPS)return false;continue;}
    const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
    if(lo>hi+EPS)return false;
  }
  return true;
}

function intersection(a,b){
  const r=sub(a.b,a.a),s=sub(b.b,b.a),q=sub(b.a,a.a),den=cross(r,s);
  if(Math.abs(den)>EPS){
    const t=cross(q,s)/den,u=cross(q,r)/den;
    return t>=-EPS&&t<=1+EPS&&u>=-EPS&&u<=1+EPS?{point:[a.a[0]+t*r[0],a.a[1]+t*r[1]]}:null;
  }
  if(Math.abs(cross(q,r))>EPS)return null;
  const length=r[0]*r[0]+r[1]*r[1];if(length<EPS)return near(a.a,b.a)?{point:a.a}:null;
  const t0=(q[0]*r[0]+q[1]*r[1])/length,t1=t0+(s[0]*r[0]+s[1]*r[1])/length;
  const lo=Math.max(0,Math.min(t0,t1)),hi=Math.min(1,Math.max(t0,t1));
  if(lo>hi+EPS)return null;
  return hi-lo<EPS?{point:[a.a[0]+lo*r[0],a.a[1]+lo*r[1]]}:{overlap:true};
}
const endpoint=(p,s)=>near(p,s.a)||near(p,s.b);
const junction=(p,s)=>s.role==='tick'?near(p,s.center):s.role==='dimension'&&endpoint(p,s);
export function dimensionSegmentsConflict(a,b){
  const hit=intersection(a,b);if(!hit)return false;
  if(hit.overlap){
    // Collinear extension lines describe the same projected boundary. Sharing
    // that boundary is conventional; overlapping dimension spans are not.
    if(a.role==='extension'&&b.role==='extension')return false;
    if(a.role==='tick'&&b.role==='tick'&&near(a.center,b.center))return false;
    return true;
  }
  const p=hit.point;
  if(endpoint(p,a)&&endpoint(p,b))return false;
  if(a.role==='extension'&&junction(p,b)||b.role==='extension'&&junction(p,a))return false;
  if(junction(p,a)&&junction(p,b))return false;
  return true;
}

// A witness may pass behind an already placed dimension, but a printed cross
// obscures which measured edge it belongs to. Leave a tiny visible break in
// the witness only; the measured dimension and its endpoint ticks stay whole.
// This lets neighbouring, partly overlapping block spans stay beside their
// own block instead of being pushed to the far side of the complete kitchen.
export function separateDimensionWitnesses(segments,occupied,gap=1.6,labels=[]){
  return segments.flatMap(segment=>{
    if(segment.role!=='extension')return [segment];
    const delta=sub(segment.b,segment.a),length=Math.hypot(...delta);if(length<EPS)return [segment];
    const cuts=[];
    for(const other of occupied){
      if(other.role==='extension'||other.role==='reserved'||!dimensionSegmentsConflict(segment,other))continue;
      const hit=intersection(segment,other);if(!hit?.point)continue;
      const t=((hit.point[0]-segment.a[0])*delta[0]+(hit.point[1]-segment.a[1])*delta[1])/(length*length);
      cuts.push([Math.max(0,t-gap/length),Math.min(1,t+gap/length)]);
    }
    for(const label of labels){
      const rect=expandDimensionRect(label,gap);
      if(!dimensionSegmentHitsRect(segment,rect))continue;
      // Witnesses are axis aligned. Preserve their direction when converting
      // the label's occupied interval to fractions of the witness segment.
      const component=Math.abs(delta[0])>Math.abs(delta[1])?0:1;
      const a=(rect[component?'top':'left']-segment.a[component])/delta[component];
      const b=(rect[component?'bottom':'right']-segment.a[component])/delta[component];
      cuts.push([Math.max(0,Math.min(a,b)),Math.min(1,Math.max(a,b))]);
    }
    if(!cuts.length)return [segment];
    cuts.sort((a,b)=>a[0]-b[0]);let at=0;const spans=[];
    for(const [start,end] of cuts){if(start>at+EPS)spans.push([at,start]);at=Math.max(at,end);}
    if(at<1-EPS)spans.push([at,1]);
    return spans.map(([a,b])=>({...segment,a:[segment.a[0]+delta[0]*a,segment.a[1]+delta[1]*a],b:[segment.a[0]+delta[0]*b,segment.a[1]+delta[1]*b],witnessBreak:true}));
  });
}

export function reservedDimensionGeometry(items=[]){
  const labels=[],segments=[];
  for(const item of items){
    if(item.kind==='line'&&[item.x1,item.y1,item.x2,item.y2].every(Number.isFinite)){
      segments.push({a:[item.x1,item.y1],b:[item.x2,item.y2],role:'reserved',width:item.width||.55});
    }else if(item.kind==='rect'&&[item.x,item.y,item.w,item.h].every(Number.isFinite)){
      labels.push({left:item.x,top:item.y,right:item.x+item.w,bottom:item.y+item.h});
    }else if(item.kind==='text'&&[item.x,item.y,item.size].every(Number.isFinite)){
      labels.push(item.angle&&item.assemblyMeasurement==='gap'?partTextBox(item,.8):{left:item.x-.8,top:item.y-item.size-.8,right:item.x+dimensionLabelWidth(item.text,item.size)+.8,bottom:item.y+item.size*.25+.8});
    }
  }
  return {labels,segments};
}

export function dimensionPlacementCollision(candidate,{obstacles,labels,segments},gap=3){
  for(const obstacle of obstacles){
    if(dimensionRectsOverlap(candidate.labelBounds,expandDimensionRect(obstacle,.8)))return 'geometry';
    if(candidate.segments.some(s=>dimensionSegmentHitsRect(s,expandDimensionRect(obstacle,.6))))return 'geometry';
  }
  for(const label of labels){
    if(dimensionRectsOverlap(candidate.labelBounds,expandDimensionRect(label,gap)))return 'labels';
    if(candidate.segments.some(s=>dimensionSegmentHitsRect(s,expandDimensionRect(label,.8+s.width/2))))return 'labels';
  }
  for(const segment of segments){
    if(dimensionSegmentHitsRect(segment,expandDimensionRect(candidate.labelBounds,.8+segment.width/2)))return 'labels';
    if(candidate.segments.some(s=>dimensionSegmentsConflict(s,segment)))return 'lines';
  }
  // This is normally guaranteed by the candidate construction, but retaining
  // the check prevents future label shifts from producing self intersections.
  if(candidate.segments.some(s=>dimensionSegmentHitsRect(s,expandDimensionRect(candidate.labelBounds,.4))))return 'labels';
  return null;
}
