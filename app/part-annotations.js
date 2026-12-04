export const partTextWidth=(text,size)=>[...String(text)].reduce((sum,c)=>sum+(/[MWШЩЖЮ]/.test(c)?.95:/[A-ZА-ЯЁ]/.test(c)?.75:/\s/.test(c)?.35:c==='…'?.95:/\d/.test(c)?.6:.65)*size,0);
export function partTextBox(item,padding=.65){
  const width=partTextWidth(item.text,item.size),angle=-(item.angle||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const corners=[[0,-item.size*.93],[width,-item.size*.93],[width,item.size*.28],[0,item.size*.28]].map(([x,y])=>[item.x+x*c-y*s,item.y+x*s+y*c]);
  return {left:Math.min(...corners.map(p=>p[0]))-padding,right:Math.max(...corners.map(p=>p[0]))+padding,top:Math.min(...corners.map(p=>p[1]))-padding,bottom:Math.max(...corners.map(p=>p[1]))+padding};
}
export const boxesOverlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
export function segmentHitsBox([a,b],box){
  if(Math.max(a[0],b[0])<box.left||Math.min(a[0],b[0])>box.right||Math.max(a[1],b[1])<box.top||Math.min(a[1],b[1])>box.bottom)return false;
  if(a[0]===b[0]||a[1]===b[1])return true;
  let lo=0,hi=1;const dx=b[0]-a[0],dy=b[1]-a[1];
  for(const [p,q] of [[-dx,a[0]-box.left],[dx,box.right-a[0]],[-dy,a[1]-box.top],[dy,box.bottom-a[1]]]){
    if(Math.abs(p)<1e-10){if(q<0)return false;continue;}
    if(p<0)lo=Math.max(lo,q/p);else hi=Math.min(hi,q/p);if(lo>hi)return false;
  }return true;
}
const finite=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
function wrapLabel(text,maxWidth,size){
  const lines=[];let line='';
  for(const word of String(text).split(/\s+/u)){
    if(partTextWidth(word,size)>maxWidth){
      if(line){lines.push(line);line='';}
      for(const char of word){if(line&&partTextWidth(line+char,size)>maxWidth){lines.push(line);line='';}line+=char;}
      continue;
    }
    const next=line?line+' '+word:word;
    if(line&&partTextWidth(next,size)>maxWidth){lines.push(line);line=word;}else line=next;
  }
  if(line)lines.push(line);return lines;
}
export function leaderSegmentsCross([a,b],[c,d],target=null){
  if(Math.max(a[0],b[0])<Math.min(c[0],d[0])-.00001||Math.max(c[0],d[0])<Math.min(a[0],b[0])-.00001||Math.max(a[1],b[1])<Math.min(c[1],d[1])-.00001||Math.max(c[1],d[1])<Math.min(a[1],b[1])-.00001)return false;
  const cross=(u,v)=>u[0]*v[1]-u[1]*v[0],r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=cross(r,s),delta=[c[0]-a[0],c[1]-a[1]];
  if(Math.abs(den)<1e-8){if(Math.abs(cross(delta,r))>.00001)return false;const axis=Math.abs(r[0])>Math.abs(r[1])?0:1,lo=Math.max(Math.min(a[axis],b[axis]),Math.min(c[axis],d[axis])),hi=Math.min(Math.max(a[axis],b[axis]),Math.max(c[axis],d[axis]));return hi-lo>.2;}
  const t=cross(delta,s)/den,u=cross(delta,r)/den;if(t<-.00001||t>1.00001||u<-.00001||u>1.00001)return false;
  const hit=[a[0]+t*r[0],a[1]+t*r[1]];return !target||Math.hypot(hit[0]-target[0],hit[1]-target[1])>.2;
}

/** Display rotation only: source XY and each face's own datum stay untouched. */
export function partProjection(size,cell,{rotate=true,gutter=65,bottomSpace=29,topSpace=20}={}){
  const rotation=rotate&&size[1]>size[0]?90:0,displaySize=rotation?[size[1],size[0]]:size.slice(0,2);
  const scale=Math.min((cell.w-gutter*2-8)/Math.max(displaySize[0],.01),(cell.h-topSpace-bottomSpace)/Math.max(displaySize[1],.01));
  const pw=displaySize[0]*scale,ph=displaySize[1]*scale,left=cell.x+(cell.w-pw)/2,top=cell.y+topSpace+(cell.h-topSpace-bottomSpace-ph)/2,bottom=top+ph,right=left+pw;
  const display=p=>rotation?[p[1],size[0]-p[0]]:p.slice(0,2),project=p=>{const q=display(p);return [left+q[0]*scale,bottom-q[1]*scale];};
  return {rotation,displaySize,sourceSize:size.slice(0,2),scale,left,right,top,bottom,display,project,datum:project([0,0])};
}

const samePoint=(a,b)=>finite(a)&&finite(b)&&Math.hypot(a[0]-b[0],a[1]-b[1])<.00001;
function compactRoute(points){
  const result=[];
  for(const point of points){
    if(samePoint(point,result.at(-1)))continue;
    const a=result.at(-2),b=result.at(-1);
    if(a&&b&&(Math.abs(a[0]-b[0])<1e-8&&Math.abs(b[0]-point[0])<1e-8||Math.abs(a[1]-b[1])<1e-8&&Math.abs(b[1]-point[1])<1e-8)){
      // Do not simplify an out-and-back route across a protected corner.
      if((b[0]-a[0])*(point[0]-b[0])+(b[1]-a[1])*(point[1]-b[1])>=0){result[result.length-1]=point;continue;}
    }
    result.push(point);
  }
  return result;
}
const routeSegments=route=>route.slice(1).map((point,index)=>[route[index],point]);
function* leaderPrefixes(point,endX,projection,rightSide,escapeYs){
  const edge=rightSide?projection.right:projection.left,sign=rightSide?1:-1;
  const offsets=[3,6,10,14].filter(offset=>offset<Math.abs(endX-edge)-.5);
  // All elbows remain in the gutter. They cannot turn into an apparent
  // diagonal bevel along the real contour or a long line to the far rail.
  for(const offset of offsets)yield compactRoute([point,[edge+sign*offset,point[1]]]);
  // A dimension extension can already leave the same point horizontally.
  // A short perpendicular attachment preserves that real target, then exits
  // through the same nearby edge instead of crossing the whole part.
  for(const jog of [3,-3,6,-6])for(const offset of offsets){
    const elbow=edge+sign*offset,y=point[1]+jog;
    yield compactRoute([point,[point[0],y],[elbow,y]]);
  }
  // At a corner two dimension extensions can leave the same feature in
  // perpendicular directions. Step around that junction locally; never
  // follow either extension or jump to the far side of the part.
  for(const dx of [.5,-.5,3,-3])for(const dy of [.5,-.5,3,-3])for(const offset of offsets){
    const elbow=edge+sign*offset,x=point[0]+dx,y=point[1]+dy;
    yield compactRoute([point,[x,point[1]],[x,y],[elbow,y]]);
  }
  // A dimension chain may enclose the whole datum row. Use a free height
  // derived from its actual endpoints and label bounds, not a diagonal.
  for(const y of escapeYs)for(const offset of offsets)yield compactRoute([point,[point[0],y],[edge+sign*offset,y]]);
}
function* leaderRoutes(point,end,routing,prefixes){
  if(routing==='straight'){yield [point,end];return;}
  if(Math.abs(point[1]-end[1])<1e-8||Math.abs(point[0]-end[0])<1e-8)yield compactRoute([point,end]);
  const routes=[compactRoute([point,[point[0],end[1]],end]),...prefixes.map(prefix=>compactRoute([...prefix,[prefix.at(-1)[0],end[1]],end]))];
  const length=route=>route.slice(1).reduce((sum,p,i)=>sum+Math.abs(p[0]-route[i][0])+Math.abs(p[1]-route[i][1]),0)+route.length*2;
  routes.sort((a,b)=>length(a)-length(b));for(const route of routes)yield route;
}

/** Two callout gutters, measured text, orthogonal leaders and explicit
 * overflow. `line` retains the legacy endpoint pair; render `segments` to
 * preserve the actual collision-checked route. No white masks or clipping. */
export function placePartLabels(markers,projection,cell,{items=[],maxWidth=25,size=5.4,railOffset=21,abbreviate=true,wrapLong=false,routing='orthogonal',allowFarSide=false}={}){
  const boxes=items.filter(i=>i.kind==='text').map(i=>partTextBox(i)),segments=items.filter(i=>i.kind==='line').map(i=>[[i.x1,i.y1],[i.x2,i.y2]]),crossingObstacles=items.filter(i=>i.kind==='line'&&i.annotationKind).map(i=>({line:[[i.x1,i.y1],[i.x2,i.y2]],kind:i.annotationKind,target:i.leaderTarget})),groups=new Map();
  for(const marker of markers){if(!finite(marker.point))continue;const k=marker.point.map(n=>Math.round(n*10000)/10000).join(':');let g=groups.get(k);if(!g){g={...marker,numbers:[]};groups.set(k,g);}g.numbers.push(marker.number);}
  const all=[...groups.values()].sort((a,b)=>a.point[1]-b.point[1]||a.point[0]-b.point[0]),placed=[],omitted=[];
  const top=cell.y+22,bottom=cell.y+cell.h-8,center=(projection.left+projection.right)/2;
  for(const marker of all){
    const full=[...new Set(marker.numbers)].join('/');let label=full,lines=[full];
    if(partTextWidth(label,size)>maxWidth){
      if(wrapLong)lines=wrapLabel(label,maxWidth,size);
      else{if(!abbreviate){omitted.push({...marker,full});continue;}label=marker.numbers[0];while(label&&partTextWidth(label+'…',size)>maxWidth)label=label.slice(0,-1);label+='…';lines=[label];}
    }
    // A wide parameter can otherwise sit across an overall dimension that
    // encloses the gutter. Reflow the full words before declaring overflow;
    // type size and the actual feature position never change to make it fit.
    const layouts=[lines];
    if(wrapLong)for(let width=maxWidth*.75;width>=Math.max(20,size*3);width*=.75){const candidate=wrapLabel(full,width,size);if(!layouts.some(old=>old.join('\n')===candidate.join('\n')))layouts.push(candidate);}
    const preferred=marker.preferRight??marker.point[0]>center;let result;
    const escapeYs=[...new Set([...boxes.flatMap(b=>[b.top-1,b.bottom+1]),...crossingObstacles.flatMap(o=>o.line.flatMap(p=>[p[1]-1,p[1]+1]))])].filter(y=>y>=cell.y+14&&y<=cell.y+cell.h-3).sort((a,b)=>Math.abs(a-marker.point[1])-Math.abs(b-marker.point[1]));
    const clearCache=new Map(),clearSegment=line=>{
      const key=line.flat().join(':');if(clearCache.has(key))return clearCache.get(key);
      const clear=!boxes.some(b=>segmentHitsBox(line,b))&&!crossingObstacles.some(obstacle=>leaderSegmentsCross(line,obstacle.line,obstacle.kind==='dimension'||samePoint(obstacle.target,marker.point)?marker.point:null));clearCache.set(key,clear);return clear;
    };
    const distanceLeft=Math.abs(marker.point[0]-projection.left),distanceRight=Math.abs(projection.right-marker.point[0]);
    const sides=allowFarSide||typeof marker.preferRight==='boolean'||Math.abs(distanceLeft-distanceRight)<=Math.max(14,(projection.right-projection.left)*.08)?[preferred,!preferred]:[preferred];
    const prefixCache=new Map(),inCell=p=>finite(p)&&p[0]>=cell.x+.25&&p[0]<=cell.x+cell.w-.25&&p[1]>=cell.y+14&&p[1]<=cell.y+cell.h-3;
    for(const lines of layouts){const width=Math.max(...lines.map(line=>partTextWidth(line,size)));for(const rightSide of sides){
      const x=rightSide?projection.right+railOffset:projection.left-railOffset-width,anchor=size*.34,step=Math.max(8,size*1.45);
      const endX=rightSide?x-2:x+width+2;
      if(!prefixCache.has(rightSide))prefixCache.set(rightSide,[...leaderPrefixes(marker.point,endX,projection,rightSide,escapeYs)].filter(route=>route.every(inCell)&&routeSegments(route).every(clearSegment)));
      const prefixes=prefixCache.get(rightSide);
      const candidates=[marker.point[1]+anchor,cell.y+15+size*.93+.7,cell.y+cell.h-4-size*.28-.7,...[-2,-1,1,2].map(n=>marker.point[1]+anchor+n*step),...Array.from({length:Math.max(1,Math.floor((bottom-top)/step))},(_,i)=>top+size+i*step)].sort((a,b)=>Math.abs(a-anchor-marker.point[1])-Math.abs(b-anchor-marker.point[1]));
      for(const y of candidates){
        const texts=lines.map((text,i)=>({kind:'text',text,x,y:y+i*size*1.4,size,bold:true})),item=texts[0],parts=texts.map(i=>partTextBox(i)),box={left:Math.min(...parts.map(b=>b.left)),right:Math.max(...parts.map(b=>b.right)),top:Math.min(...parts.map(b=>b.top)),bottom:Math.max(...parts.map(b=>b.bottom))};
        if(box.left<cell.x+.5||box.right>cell.x+cell.w-.5||box.top<cell.y+15||box.bottom>cell.y+cell.h-4||boxes.some(b=>boxesOverlap(box,b))||segments.some(s=>segmentHitsBox(s,box)))continue;
        const end=[endX,y-anchor];
        for(const route of leaderRoutes(marker.point,end,routing,prefixes)){
          const path=routeSegments(route);
          if(!path.length||!route.every(inCell))continue;
          if(path.some(line=>!clearSegment(line)))continue;
          if(path.some((line,i)=>path.slice(i+2).some(other=>leaderSegmentsCross(line,other))))continue;
          result={...marker,full,item,items:texts,box,line:[marker.point,end],route,segments:path,rightSide};break;
        }
        if(result)break;
      }
      if(result)break;
    }if(result)break;}
    if(!result){omitted.push({...marker,full});continue;}
    placed.push(result);boxes.push(result.box);segments.push(...result.segments);crossingObstacles.push(...result.segments.map(line=>({line,kind:'leader',target:marker.point})));
  }
  return {placed,omitted};
}

const nearest=(coordinate,size,low,high)=>coordinate>size/2?{edge:high,origin:size,distance:size-coordinate}:{edge:low,origin:0,distance:coordinate};

/** A group is one coordinate on one axis from one physical reference edge.
 * Equal 37 mm offsets from opposite edges are intentionally different groups. */
export function machiningDatumGroups(targets,size){
  const groups=new Map();
  for(const target of targets){if(!finite(target.point))continue;for(const [axis,index,low,high] of [['x',0,'left','right'],['y',1,'bottom','top']]){
    const ref=nearest(target.point[index],size[index],low,high);if(Math.abs(ref.distance)<1e-8)continue;
    // A transformed native point can return 37.00000000000001. This tolerance
    // is only for dimension-row identity; source coordinates stay untouched.
    const key=JSON.stringify([axis,ref.edge,Math.round(target.point[index]*1e6)/1e6]);
    let group=groups.get(key);if(!group){group={key,axis,index,...ref,coordinate:target.point[index],targets:[]};groups.set(key,group);}
    if(!group.targets.some(t=>t.number===target.number&&t.point[0]===target.point[0]&&t.point[1]===target.point[1]))group.targets.push(target);
  }}
  return [...groups.values()].sort((a,b)=>a.axis.localeCompare(b.axis)||a.edge.localeCompare(b.edge)||a.distance-b.distance);
}
