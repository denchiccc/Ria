import {documentLabel} from './document-locale.js';
import {mm} from './drawing-svg.js';
import {partTextBox} from './part-annotations.js';
import {reservedDimensionGeometry,separateDimensionWitnesses} from './document-dimension-layout.js';

const mountingInk='#151515';
const mountingWitness='#424242';
const mountingStroke=.8;
const witnessStroke=.6;

// Carcass holes are in the module's drawing frame. Cups have already been
// projected from their own door's world coordinates by projectHingeCups.
export function projectMountingLevels(entries,hinges,project){
  const levels=hinges.map(({cup,center,edgePoint})=>({
    kind:'hinge-height',center,base:edgePoint,edge:cup.edge,value:cup.value,
    fastener:cup.fastenerKey,part:cup.partNumber,datum:[cup.center?.y,cup.edgePoint?.y],
  }));
  for(const entry of entries){
    const {kind,b:center}=entry,width=kind==='partition-width',axis=width?'x':'y';
    if(kind==='face-joint'){
      if(center)levels.push({kind,center:project(center)});
      continue;
    }
    const low=width?entry.leftBase:entry.bottomBase,high=width?entry.rightBase:entry.topBase;
    if(!center||!low||!high)continue;
    const fromLow=center[axis]-low[axis],fromHigh=high[axis]-center[axis];
    if(!Number.isFinite(fromLow+fromHigh)||Math.min(fromLow,fromHigh)<0)continue;
    const nearHigh=fromHigh<fromLow;
    const edge=width?(nearHigh?'right':'left'):(nearHigh?'top':'bottom');
    const base=nearHigh?high:low;
    levels.push({kind,center:project(center),base:project(base),datum:[center[axis],base[axis]],
      mountLabel:entry.mountLabel,mountPosition:entry.mountPosition,edge,value:Math.min(fromLow,fromHigh)});
  }
  return levels;
}

export function buildMountingOrdinates(levels,ratio,{right,height,maxHeight,fontSize,reservedItems,sourceSpans}){
  const items=[],spans=[],groups=new Map(),widths=new Map(),facePoints=new Map();
  const scale=point=>point.map(n=>n*ratio);
  for(const level of levels){
    const center=scale(level.center);
    if(level.kind==='face-joint'){
      if(center.every(Number.isFinite))facePoints.set(center.map(n=>n.toFixed(3)).join('/'),center);
      continue;
    }
    const base=scale(level.base);
    if(![...center,...base,level.value].every(Number.isFinite))continue;
    const horizontal=level.kind==='partition-width',axis=horizontal?0:1;
    const covered=sourceSpans.some(s=>s.kind==='source'&&Math.abs(s.value-level.value)<.005&&
      s.anchors.some((anchor,i)=>Math.hypot(anchor[0]-center[0],anchor[1]-center[1])<.05&&
        Math.abs(s.anchors[1-i][axis]-base[axis])<.05&&Math.abs(anchor[1-axis]-s.anchors[1-i][1-axis])<.05));
    if(covered)continue;
    // Mirrored sides can share an ordinate. Keep their actual witness points.
    const key=[level.kind,level.mountLabel,level.edge,level.center[axis].toFixed(3),level.base[axis].toFixed(3),level.value.toFixed(3)].join('/');
    const collection=horizontal?widths:groups;
    if(!collection.has(key)){
      const datum=level.datum?.every(Number.isFinite)?level.datum.map(value=>value.toFixed(3)):key;
      const dimensionKey=JSON.stringify(['mount',level.kind,level.mountLabel,level.edge,datum]);
      collection.set(key,{...level,base,positions:new Set(),points:[],y:center[1],dimensionKey});
    }
    const group=collection.get(key);
    if(level.mountPosition)group.positions.add(level.mountPosition);
    if(!group.points.some(p=>Math.abs(p[1-axis]-center[1-axis])<.01))group.points.push(center);
  }
  if(!groups.size&&!widths.size&&!facePoints.size)return {items,spans,bounds:null};
  const bounds={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
  function include(x,y){
    bounds.left=Math.min(bounds.left,x);bounds.right=Math.max(bounds.right,x);
    bounds.top=Math.min(bounds.top,y);bounds.bottom=Math.max(bounds.bottom,y);
  }
  const names={'hinge-height':documentLabel('Петля'),'runner-height':documentLabel('Напр.'),'shelf-height':documentLabel('Полка')};
  const positions=row=>[...row.positions].sort((a,b)=>String(a).localeCompare(String(b),'ru',{numeric:true})).join(', ');
  const labelFor=(row,name)=>[name,positions(row)].filter(Boolean).join(' ')+' · '+mm(row.value);
  for(const [x,y] of facePoints.values()){
    for(const sign of [-1,1])items.push({kind:'line',x1:x-1.3,y1:y-1.3*sign,x2:x+1.3,y2:y+1.3*sign,
      width:mountingStroke,color:mountingInk,role:'face-joint-centre',assemblyMeasurement:'face-joint',dimensionSource:'auto'});
    include(x-1.3,y-1.3);include(x+1.3,y+1.3);
  }
  if(facePoints.size)spans.push({kind:'face-joint',witnesses:[...facePoints.values()]});
  const occupied=reservedDimensionGeometry(reservedItems);
  occupied.labels=reservedItems.filter(i=>i.kind==='text').map(i=>partTextBox(i,1));
  const rows=[...groups.values()].sort((a,b)=>a.y-b.y||a.points[0][0]-b.points[0][0]);
  const step=fontSize*1.55;
  const limit=Math.max(1,Math.floor((maxHeight-4)/step));
  let columnX=right+3;
  for(let start=0;start<rows.length;start+=limit){
    const column=rows.slice(start,start+limit);
    const bottom=Math.max(height,step*column.length);
    let next=step/2;
    for(const row of column){row.labelY=Math.max(row.y,next);next=row.labelY+step;}
    next=bottom-step/2;
    for(let i=column.length-1;i>=0;i--){column[i].labelY=Math.min(column[i].labelY,next);next=column[i].labelY-step;}
    let rightmost=columnX;
    for(const row of column){
      const tag={dimensionKey:row.dimensionKey,dimensionSource:'auto',assemblyMeasurement:row.kind,measurementEdge:row.edge,
        ...(row.fastener?{hingePart:row.part,hingeFastener:row.fastener,hingeEdge:row.edge}:{})};
      function line(a,b,color,width,role){
        items.push({kind:'line',x1:a[0],y1:a[1],x2:b[0],y2:b[1],color,width,role,...tag});include(...a);include(...b);
      }
      row.points.sort((a,b)=>a[0]-b[0]);
      const [first]=row.points,last=row.points.at(-1);
      for(const [x,y] of row.points)line([x,y-1.25],[x,y+1.25],mountingInk,mountingStroke,'mounting-centre');
      const elbowX=Math.max(last[0],columnX-4);
      for(const segment of separateDimensionWitnesses([{a:first,b:[elbowX,row.y],role:'extension'}],occupied.segments,.8,occupied.labels)){
        line(segment.a,segment.b,mountingWitness,witnessStroke,'mounting-witness');
      }
      line([elbowX,row.y],[columnX,row.labelY],mountingInk,mountingStroke,'mounting-leader');
      line([columnX,row.labelY],[columnX+2,row.labelY],mountingInk,mountingStroke,'mounting-leader');
      const origin=row.edge==='bottom'?'↑':'↓';
      const label={kind:'text',text:labelFor(row,row.mountLabel||names[row.kind])+' '+origin,x:columnX+3.5,
        y:row.labelY+fontSize*.32,size:fontSize,color:mountingInk,bold:true,...tag};
      const rect=partTextBox(label,.45);
      items.push(label);include(rect.left,rect.top);include(rect.right,rect.bottom);
      occupied.labels.push(rect);rightmost=Math.max(rightmost,rect.right);
      spans.push({kind:row.kind,value:row.value,edge:row.edge,anchors:[row.base,last],
        witnesses:row.points,from:[elbowX,row.y],to:[columnX,row.labelY]});
    }
    columnX=rightmost+6;
  }
  if(widths.size){
    // Vertical drilling into a deck locates a partition horizontally. Extend
    // the real hole axis down to a dimension from the nearest cabinet side.
    const drawing=reservedDimensionGeometry([...reservedItems,...items]);
    const lowest=Math.max(height,...drawing.labels.map(r=>r.bottom),...drawing.segments.map(s=>Math.max(s.a[1],s.b[1])));
    const lanes=[];
    for(const row of [...widths.values()].sort((a,b)=>a.value-b.value||a.points[0][0]-b.points[0][0])){
      row.points.sort((a,b)=>a[1]-b[1]);
      const centre=row.points.at(-1),x=centre[0],baseX=row.base[0];
      const tag={dimensionKey:row.dimensionKey,dimensionSource:'auto',assemblyMeasurement:row.kind,measurementEdge:row.edge};
      const origin=row.edge==='right'?'←':'→';
      const label={kind:'text',text:labelFor(row,documentLabel('Перегородка'))+' '+origin,size:fontSize,color:mountingInk,bold:true,...tag,x:0,y:0};
      const size=partTextBox(label,.45);
      label.x=(x+baseX-size.right-size.left)/2;
      const left=Math.min(x,baseX,label.x+size.left)-2,right=Math.max(x,baseX,label.x+size.right)+2;
      let lane=lanes.findIndex(used=>used.every(span=>right<span.left||left>span.right));
      if(lane<0)lane=lanes.push([])-1;
      lanes[lane].push({left,right});
      const y=lowest+fontSize+7+lane*(fontSize+8);
      label.y=y-fontSize*.32-2;
      const rect=partTextBox(label,.45);
      function line(a,b,role){
        const witness=role==='mounting-witness';
        items.push({kind:'line',x1:a[0],y1:a[1],x2:b[0],y2:b[1],width:witness?witnessStroke:mountingStroke,
          color:witness?mountingWitness:mountingInk,role,...tag});include(...a);include(...b);
      }
      drawing.labels.push(rect);
      for(const pt of row.points)line([x-1.25,pt[1]],[x+1.25,pt[1]],'mounting-centre');
      for(const [xi,start] of [[x,row.points[0][1]],[baseX,centre[1]]]){
        const witness={a:[xi,start],b:[xi,y+1.5],role:'extension'};
        for(const segment of separateDimensionWitnesses([witness],drawing.segments,.8,drawing.labels))line(segment.a,segment.b,'mounting-witness');
      }
      line([x,y],[baseX,y],'dimension');
      for(const xi of [x,baseX])line([xi-1,y+1],[xi+1,y-1],'tick');
      items.push(label);include(rect.left,rect.top);include(rect.right,rect.bottom);
      drawing.segments.push({a:[x,y],b:[baseX,y],role:'dimension'});
      spans.push({kind:row.kind,value:row.value,edge:row.edge,anchors:[[baseX,centre[1]],centre],
        witnesses:row.points,from:[baseX,y],to:[x,y]});
    }
  }
  return {items,spans,bounds};
}
