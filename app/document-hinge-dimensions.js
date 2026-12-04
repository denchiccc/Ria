import {Vector3} from '/vendor/three.module.js';
import {ASSEMBLY_VIEWS} from './assembly-views.js';
import {mm} from './drawing-svg.js';
import {dimensionLabelWidth,dimensionRectsOverlap,dimensionSegmentHitsRect,expandDimensionRect,reservedDimensionGeometry,separateDimensionWitnesses} from './document-dimension-layout.js';

// Project the actual circle in the facade plane. A turned cabinet may be
// seen in a side elevation of the kitchen and in its own front elevation.
export function projectHingeCups(render,cups){
  if(!cups.length||!['front','back','right','left'].includes(render.view))return [];
  const direction=new Vector3(...ASSEMBLY_VIEWS.find(view=>view.id===render.view).direction);
  const matrix=render.worldToDrawing;
  const point=p=>render.project(matrix?p.clone().applyMatrix4(matrix):p);
  const visible=[];
  for(const cup of cups){
    const normal=cup.normal.clone().normalize();
    if(Math.abs(direction.dot(matrix?normal.clone().transformDirection(matrix):normal))<.2)continue;
    const horizontal=new Vector3().crossVectors(new Vector3(0,1,0),normal).normalize();
    const vertical=new Vector3().crossVectors(normal,horizontal);
    const center=point(cup.center),edgePoint=point(cup.edgePoint);
    const outlines=(cup.mountingPair??[cup]).map(bore=>Array.from({length:20},(_,i)=>{
      const angle=2*Math.PI*i/20;
      return point(bore.center.clone().addScaledVector(horizontal,Math.cos(angle)*bore.diameter/2)
        .addScaledVector(vertical,Math.sin(angle)*bore.diameter/2));
    }));
    visible.push({cup,center,edgePoint,outline:outlines[0],outlines});
  }
  return visible;
}

// A separate dimension rail is needed for nested offsets from the same
// edge. Equal distances on two different doors still refer to two cups.
export function buildHingeDimensions(projected,ratio,{dimensions,fontSize,viewWidth,reservedItems=[],sourceSpans=[]}){
  const items=[],spans=[];
  const bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
  function include(x,y){
    bounds.left=Math.min(x,bounds.left);bounds.right=Math.max(x,bounds.right);
    bounds.top=Math.min(y,bounds.top);bounds.bottom=Math.max(y,bounds.bottom);
  }
  const scaled=([x,y])=>[x*ratio,y*ratio];
  const occupied=reservedDimensionGeometry(reservedItems);
  const rails=[];
  for(const {cup,center,edgePoint,outline,outlines} of projected.slice().sort((a,b)=>a.cup.value-b.cup.value)){
    const [x,y]=scaled(center),[edgeX,edgeY]=scaled(edgePoint);
    const tag={hingePart:cup.partNumber,hingeFastener:cup.fastenerKey};
    for(const path of outlines??[outline]){
      const points=path.map(scaled);
      items.push({kind:'path',points,closed:true,fill:'none',color:'#969696',width:.45,hingeCup:true,...tag});
      for(const [px,py] of points)include(px,py);
    }
    if(!dimensions)continue;
    // A BAZIS size can already show this exact mount. Compare both physical
    // levels and the cup axis, so unrelated equal values stay independent.
    const alreadyDimensioned=sourceSpans.some(span=>span.kind==='source'&&Math.abs(span.value-cup.value)<.005&&
      span.anchors.some((anchor,i)=>Math.hypot(anchor[0]-x,anchor[1]-y)<.05&&
        Math.abs(span.anchors[1-i][1]-edgeY)<.05));
    if(alreadyDimensioned)continue;
    const text=mm(cup.value),width=dimensionLabelWidth(text,fontSize);
    const low=Math.min(y,edgeY),high=Math.max(y,edgeY);
    const preferred=x<viewWidth*ratio/2?1:-1;
    let placement;
    // Moving past existing labels/rails always provides a free column.
    // Witnesses can be broken around crossed labels without moving their anchors.
    for(let lane=0;!placement;lane++){
      for(const side of [preferred,-preferred]){
        const rail=x+side*(7+lane*(width+7));
        if(rails.some(r=>Math.abs(r.x-rail)<4&&r.low<high-.1&&r.high>low+.1))continue;
        const line={a:[rail,low],b:[rail,high]};
        if(occupied.labels.some(rect=>dimensionSegmentHitsRect(line,expandDimensionRect(rect,1))))continue;
        const tx=side>0?rail+3:rail-3-width;
        for(const ty of [y,(y+edgeY)/2,edgeY]){
          const label={left:tx-1,right:tx+width+1,top:ty-fontSize*.6-1,bottom:ty+fontSize*.6+1};
          if(occupied.labels.some(r=>dimensionRectsOverlap(label,expandDimensionRect(r,1)))||
            occupied.segments.some(s=>dimensionSegmentHitsRect(s,label)))continue;
          placement={rail,side,tx,ty,label};break;
        }
        if(placement)break;
      }
    }
    const {rail,side,tx,ty,label}=placement;
    const dimensionKey=JSON.stringify(['hinge',cup.partNumber,cup.fastenerKey,cup.edge,cup.value,cup.center?.toArray().map(v=>v.toFixed(3))]);
    const dimension={a:[rail,edgeY],b:[rail,y],role:'dimension',width:.42};
    const witnesses=separateDimensionWitnesses([
      {a:[edgeX,edgeY],b:[rail+side*1.8,edgeY],role:'extension'},
      {a:[x,y],b:[rail+side*1.8,y],role:'extension'},
    ],occupied.segments,1.2,occupied.labels);
    function line(a,b,color,stroke){
      items.push({kind:'line',x1:a[0],y1:a[1],x2:b[0],y2:b[1],color,width:stroke,...tag,dimensionKey,assemblyMeasurement:'hinge-height'});
      include(...a);include(...b);
    }
    for(const {a,b} of witnesses)line(a,b,'#777777',.32);
    line(dimension.a,dimension.b,'#252525',dimension.width);
    const arrow=Math.min(3.2,(high-low)/3);
    for(const [tip,sign] of [[low,1],[high,-1]])
      for(const wing of [-1,1])line([rail,tip],[rail+wing*arrow*.32,tip+sign*arrow],'#252525',.4);
    items.push({kind:'text',text,x:tx,y:ty+fontSize*.34,size:fontSize,bold:false,color:'#202020',...tag,dimensionKey,assemblyMeasurement:'hinge-height',hingeEdge:cup.edge});
    include(label.left,label.top);include(label.right,label.bottom);
    rails.push({x:rail,low,high});occupied.labels.push(label);occupied.segments.push(dimension,...witnesses);
    spans.push({kind:'hinge-height',partNumber:cup.partNumber,fastenerKey:cup.fastenerKey,value:cup.value,edge:cup.edge,
      anchors:[[edgeX,edgeY],[x,y]],from:dimension.a,to:dimension.b});
  }
  return {items,spans,bounds:items.length?bounds:null};
}
