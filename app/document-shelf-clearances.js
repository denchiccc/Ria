import {mm} from './drawing-svg.js';
import {partTextBox} from './part-annotations.js';
import {dimensionLabelWidth,dimensionRectsOverlap,dimensionSegmentHitsRect,expandDimensionRect,reservedDimensionGeometry,separateDimensionWitnesses} from './document-dimension-layout.js';

// Shelves are measured between facing surfaces, inside each bay. Small
// front views still need the actual height when the text is longer than the
// projected opening. Place it beside the vertical line in that case.
export function buildShelfClearanceDimensions(measurements,project,{fontSize,reservedItems,sourceSpans}){
  const items=[],spans=[],rails=[];
  const bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
  const occupied=reservedDimensionGeometry(reservedItems.filter(i=>i.kind!=='text'||!i.angle));
  for(const item of reservedItems)if(item.kind==='text'&&item.angle)occupied.labels.push(partTextBox(item,.8));
  function include(x,y){
    bounds.left=Math.min(bounds.left,x);bounds.right=Math.max(bounds.right,x);
    bounds.top=Math.min(bounds.top,y);bounds.bottom=Math.max(bounds.bottom,y);
  }
  const openings=measurements.map(m=>({m,a:project(m.points[0]),b:project(m.points[1])}))
    .sort((i,j)=>i.a[0]-j.a[0]||i.b[1]-j.b[1]);
  for(const {m,a,b} of openings){
    const x=(a[0]+b[0])/2,top=Math.min(a[1],b[1]),bottom=Math.max(a[1],b[1]);
    if(!Number.isFinite(x+top+bottom)||bottom===top)continue;
    if(sourceSpans.some(s=>s.kind==='source'&&Math.abs(s.value-m.value)<.005&&
      s.anchors.some((p,i)=>Math.hypot(p[0]-a[0],p[1]-a[1])<.05&&
        Math.hypot(s.anchors[1-i][0]-b[0],s.anchors[1-i][1]-b[1])<.05)))continue;

    const text=mm(m.value),width=dimensionLabelWidth(text,fontSize);
    let placement;
    // Start at the measured bay's centre. Keep adjacent intervals on the
    // same rail when space permits; separate overlapping intervals in depth
    // or short openings whose labels would collide.
    for(let lane=0;!placement;lane++){
      for(const dx of lane?[lane*(width+5),-lane*(width+5)]:[0]){
        const rail=x+dx,line={a:[rail,top],b:[rail,bottom],role:'dimension',width:.4};
        if(rails.some(r=>Math.abs(rail-r.x)<2&&r.top<bottom-.05&&r.bottom>top+.05)||
          occupied.labels.some(r=>dimensionSegmentHitsRect(line,expandDimensionRect(r,.65))))continue;
        for(const fraction of [.5,.33,.67]){
          const cy=top+(bottom-top)*fraction,y=cy+fontSize*.34;
          for(const left of [true,false]){
            const positions=[];
            if(bottom-top>=width+3)positions.push({x:left?rail-2-fontSize*.28:rail+2+fontSize*.93,y:cy+width/2,angle:90});
            positions.push({x:left?rail-width-2:rail+2,y});
            for(const position of positions){
              const rect=partTextBox({...position,text,size:fontSize},.5);
              if(occupied.labels.some(r=>dimensionRectsOverlap(rect,expandDimensionRect(r,.7)))||
                occupied.segments.some(s=>dimensionSegmentHitsRect(s,rect)))continue;
              placement={rail,position,rect,line};break;
            }
            if(placement)break;
          }
          if(placement)break;
        }
        if(placement)break;
      }
    }
    const {rail,position,rect,line}=placement;
    const tag={dimensionSource:'auto',assemblyMeasurement:m.measurementKind,measurementId:m.id,dimensionKey:JSON.stringify(['clearance',m.id])};
    function stroke(start,end,color,width){
      items.push({kind:'line',x1:start[0],y1:start[1],x2:end[0],y2:end[1],color,width,...tag});
      include(...start);include(...end);
    }
    const witnesses=separateDimensionWitnesses([a,b].map(p=>{
      const sign=rail>=p[0]?1:-1;
      return {a:[p[0]-sign,p[1]],b:[rail+sign*1.6,p[1]],role:'extension'};
    }),occupied.segments,1,occupied.labels);
    for(const w of witnesses)stroke(w.a,w.b,'#777777',.32);
    stroke(line.a,line.b,'#242424',.4);
    const arrow=Math.min(2.7,(bottom-top)/3);
    for(const [tip,sign] of [[top,1],[bottom,-1]])for(const wing of [-1,1])
      stroke([rail,tip],[rail+wing*arrow*.34,tip+sign*arrow],'#242424',.38);
    items.push({kind:'text',text,...position,size:fontSize,bold:false,color:'#202020',...tag});
    include(rect.left,rect.top);include(rect.right,rect.bottom);
    rails.push({x:rail,top,bottom});occupied.labels.push(rect);occupied.segments.push(line,...witnesses);
    spans.push({kind:m.measurementKind,sourceId:m.id,value:m.value,anchors:[a,b],from:line.a,to:line.b});
  }
  return {items,spans,bounds:items.length?bounds:null};
}
