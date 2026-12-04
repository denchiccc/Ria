import {mm} from './drawing-svg.js';
import {dimensionLabelWidth,reservedDimensionGeometry,dimensionPlacementCollision,separateDimensionWitnesses} from './document-dimension-layout.js';

// The orthographic cameras use model axes. These are dimensions of the saved
// assembled envelopes, never blank sizes, machining offsets or inferred gaps.
const AXES={
  front:['x','y'],back:['x','y'],right:['z','y'],left:['z','y'],
  top:['x','z'],bottom:['x','z']
};
const finiteBox=box=>box&&['x','y','z'].every(axis=>Number.isFinite(box.min?.[axis])&&Number.isFinite(box.max?.[axis])&&box.max[axis]>=box.min[axis]);
const labelWidth=dimensionLabelWidth;

// Dimension cabinet/assembly blocks with real panels. BAZIS also wraps profile
// handles in type-1005 blocks; profile-only groups are not cabinet dimensions.
// Keep the decision structural: panel blocks such as plinths and lighting stay
// eligible regardless of their name or size, and the source report is intact.
export function selectDocumentDimensionModules(report){
  return (report.modules||[]).filter(module=>module.node!==report.root&&module.node?.userData?.type===1005&&finiteBox(module.bounds)&&module.parts?.some(part=>part.node?.userData?.type===4002));
}

function moduleReference(numbers){
  const values=[...new Set(numbers.map(String))].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})),ranges=[];
  for(const value of values){
    const number=/^М(\d+)$/.exec(value),last=ranges.at(-1);
    if(number&&last?.end===Number(number[1])-1){last.end=Number(number[1]);last.last=value;}
    else ranges.push({first:value,last:value,start:number?Number(number[1]):null,end:number?Number(number[1]):null});
  }
  return ranges.map(r=>r.first===r.last?r.first:`${r.first}–${r.last}`).join(', ');
}

function projectedBox(box,project){
  const points=[];
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
    const p=box.min.clone().set(x,y,z),xy=project(p);
    if(!xy||!xy.every(Number.isFinite))return null;
    points.push(xy);
  }
  return {left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0])),top:Math.min(...points.map(p=>p[1])),bottom:Math.max(...points.map(p=>p[1]))};
}

function labelCenters(d,width,side,pending,rotateVerticalLabels=false){
  const middle=(d.start+d.end)/2;
  if(!d.horizontal&&!rotateVerticalLabels)return [middle];
  // A label may slide along its own dimension line. Prefer an interval clear
  // of later witness lines, so overlapping projections do not trap a larger
  // block merely because the first label was centered on its boundary.
  const radius=width/2+2.5,min=Math.min(d.start,d.end),max=Math.max(d.start,d.end);
  let free=[[min+radius,max-radius]];
  if(free[0][1]<free[0][0])return [middle];
  const points=pending.filter(p=>p.horizontal===d.horizontal&&p.preferredSide===side).flatMap(p=>[p.start,p.end]);
  for(const p of points)free=free.flatMap(([a,b])=>p+radius<=a||p-radius>=b?[[a,b]]:[[a,Math.min(b,p-radius)],[Math.max(a,p+radius),b]].filter(([x,y])=>y>=x));
  const centers=free.map(([a,b])=>Math.max(a,Math.min(b,middle))).sort((a,b)=>Math.abs(a-middle)-Math.abs(b-middle));
  return [...new Set([...centers,middle])];
}

// Draw into the same page coordinate system as the raster view: the caller can
// pass its fitted image projection. Returning the extents lets page layouts
// reserve sufficient space instead of clipping crowded dimension labels.
export function buildDocumentDimensions(render,{
  project=render.project,modules=[],overall=true,chains=false,
  offset=12,laneStep=14,minLabelGap=3,fontSize=8,maxLanes=8,
  color='#344039',extensionColor='#8d9992',axes:requestedAxes=['horizontal','vertical'],reservedItems=[],obstacleBoxes=[],rotateVerticalLabels=false
}={}){
  const diagnostics={requested:0,placed:0,unplaced:[],exteriorOrigins:[],bySide:{top:0,bottom:0,left:0,right:0}};
  const empty=()=>({items:[],spans:[],bounds:null,lanes:{horizontal:0,vertical:0},overflow:false,diagnostics});
  const axes=AXES[render.view];
  if(!axes||!finiteBox(render.box)||typeof project!=='function')return empty();
  const box=render.box,screen=projectedBox(box,project);if(!screen)return empty();
  const items=[],spans=[],lanes={horizontal:0,vertical:0},candidates=[];
  const bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
  const include=(x,y)=>{bounds.left=Math.min(bounds.left,x);bounds.top=Math.min(bounds.top,y);bounds.right=Math.max(bounds.right,x);bounds.bottom=Math.max(bounds.bottom,y);};
  const sourceModules=chains?modules.filter(m=>finiteBox(m.bounds)).map(m=>({...m,screen:projectedBox(m.bounds,project)})).filter(m=>m.screen):[];
  // Loose panels, profiles and other visible pieces may occupy otherwise empty
  // space between blocks. They obstruct dimensions without becoming candidates.
  const extraObstacles=obstacleBoxes.filter(finiteBox).map(b=>projectedBox(b,project)).filter(Boolean);
  const occupied={...reservedDimensionGeometry(reservedItems),obstacles:[...(sourceModules.length?sourceModules.map(m=>m.screen):[screen]),...extraObstacles]};
  const automaticLabels=[];
  const limit=Number.isFinite(maxLanes)?Math.max(0,Math.min(32,Math.floor(maxLanes))):8;
  fontSize=Number.isFinite(fontSize)&&fontSize>0?fontSize:8;
  offset=Number.isFinite(offset)?Math.max(6,offset):12;
  laneStep=Number.isFinite(laneStep)?Math.max(6,laneStep):14;
  minLabelGap=Number.isFinite(minLabelGap)?Math.max(0,minLabelGap):3;
  const preferred=(s,horizontal)=>horizontal?(s.top+s.bottom<screen.top+screen.bottom-.001?'top':'bottom'):(s.left+s.right<screen.left+screen.right-.001?'left':'right');
  for(const [axisIndex,axis] of axes.entries()){
    const horizontal=axisIndex===0,axisName=horizontal?'horizontal':'vertical',component=horizontal?0:1;
    if(!requestedAxes.includes(axisName))continue;
    const min=box.min[axis],max=box.max[axis];if(max-min<.005)continue;
    // Project world coordinates, including camera direction and page fitting.
    // Do not derive a physical dimension from pixel distances.
    const coordinate=value=>{const p=box.min.clone();p[axis]=value;return project(p)[component];};
    const start=coordinate(min),end=coordinate(max);if(!Number.isFinite(start+end)||Math.abs(end-start)<.001)continue;
    const axisCandidates=[];
    // The legacy option name remains compatible with callers, but these are
    // whole module spans now. Intersecting cabinet boundaries must not create
    // arbitrary 0.08 / 17 / 27 mm intervals or dimensions of inter-module gaps.
    if(chains)for(const module of sourceModules){
      const a=module.bounds.min[axis],b=module.bounds.max[axis];
      if(b-a<.005||a<min-.0001||b>max+.0001)continue;
      const side=preferred(module.screen,horizontal);
      // Identical widths of upper and lower cabinets need separate dimensions
      // on their own sides. Never merge a top-row annotation into a bottom row.
      // Equal numeric intervals are not enough to share a witness line. Two
      // cabinets on opposite sides of an aisle must stay attached to their
      // own silhouettes, even when they happen to have the same depth.
      let span=axisCandidates.find(d=>d.preferredSide===side&&Math.abs(d.a-a)<.0001&&Math.abs(d.b-b)<.0001&&d.screens.some(s=>Math.max(s[horizontal?'top':'left'],module.screen[horizontal?'top':'left'])<=Math.min(s[horizontal?'bottom':'right'],module.screen[horizontal?'bottom':'right'])+1.5));
      if(!span){span={a,b,moduleNumbers:[],boxes:[],screens:[],kind:'module',preferredSide:side};axisCandidates.push(span);}
      if(module.number!=null&&!span.moduleNumbers.includes(module.number))span.moduleNumbers.push(module.number);
      span.screens.push(module.screen);
      span.boxes.push([...module.bounds.min.toArray(),...module.bounds.max.toArray()].map(v=>v.toFixed(3)).join('/'));
    }
    for(const d of axisCandidates){const reference=moduleReference(d.moduleNumbers);d.label=`${reference?reference+' · ':''}${mm(d.b-d.a)}`;}
    axisCandidates.sort((a,b)=>Math.min(coordinate(a.a),coordinate(a.b))-Math.min(coordinate(b.a),coordinate(b.b))||a.b-a.a-(b.b-b.a));
    if(overall)axisCandidates.push({a:min,b:max,moduleNumbers:[],screens:[screen],kind:'overall',preferredSide:horizontal?'bottom':'right',label:mm(max-min)});
    candidates.push(...axisCandidates.map(d=>({...d,axis:axisName,horizontal,start:coordinate(d.a),end:coordinate(d.b)})));
  }
  diagnostics.requested=candidates.length;
  const opposite={top:'bottom',bottom:'top',left:'right',right:'left'};
  // Place short, nested spans before their enclosing spans: otherwise a long
  // plinth/lighting dimension traps the cabinet witness lines behind it. Keep
  // both axes stable, and return spans in their original geometric order.
  const ordered=candidates.map((d,index)=>({...d,index})).sort((a,b)=>(a.kind==='overall')-(b.kind==='overall')||Number(b.horizontal)-Number(a.horizontal)||Math.round((a.b-a.a)*1e4)-Math.round((b.b-b.a)*1e4)||a.index-b.index);
  for(const [orderedIndex,d] of ordered.entries()){
    const {horizontal,start:a,end:b}=d,width=labelWidth(d.label,fontSize),padding=.8;
    const rotated=!horizontal&&rotateVerticalLabels;
    const step=Math.max(laneStep,horizontal?fontSize*1.25+8:rotated?fontSize*1.25+12:width+minLabelGap+10);
    let chosen=null;const collisions={geometry:0,labels:0,lines:0,attachment:0};
    for(const side of [d.preferredSide,opposite[d.preferredSide]]){
      const sign=side==='top'||side==='left'?-1:1;
      const centers=labelCenters(d,width,side,ordered.slice(orderedIndex+1),rotateVerticalLabels);
      const extreme=sign<0?Math.min:Math.max,anchorOrigin=extreme(...d.screens.map(s=>s[side]));
      // A plinth or an overlapping panel can obscure the block's actual edge.
      // Follow only its connected projected silhouette; never skip an empty
      // aisle to an unrelated island. Small assembly gaps count as connected,
      // limited both to 20 model mm and 1.5 printed points at the current scale.
      // Original anchors and measured endpoints remain those of the block.
      const covering=occupied.obstacles.filter(s=>horizontal?s.left<=Math.max(a,b)+.001&&s.right>=Math.min(a,b)-.001:s.top<=Math.max(a,b)+.001&&s.bottom>=Math.min(a,b)-.001);
      const normalAxis=axes[horizontal?1:0],normalSize=box.max[normalAxis]-box.min[normalAxis];
      const normalScale=normalSize>0?(horizontal?screen.bottom-screen.top:screen.right-screen.left)/normalSize:0;
      const joinGap=Math.min(1.5,normalScale*20);
      let exterior=anchorOrigin;
      for(let pass=0;pass<covering.length;pass++){
        const previous=exterior;
        for(const s of covering)if(sign*(s[side]-exterior)>.001&&sign*(s[opposite[side]]-exterior)<=joinGap+.001)exterior=s[side];
        if(Math.abs(exterior-previous)<.001)break;
      }
      // A distant exterior edge is unrelated to the measured block. Keep the
      // local witness origin and try the opposite side before moving away.
      // A short covered edge (plinth/fascia) may still use its visible outline.
      const attachmentLimit=Math.max(54,offset+laneStep*3);
      const origins=Math.abs(exterior-anchorOrigin)>.001&&Math.abs(exterior-anchorOrigin)<=Math.max(18,offset*1.5)?[anchorOrigin,exterior]:[anchorOrigin];
      for(const origin of origins){
       for(let lane=0;lane<limit;lane++){
        const at=origin+sign*(offset+lane*step);
        const attachmentDistance=Math.abs(at-anchorOrigin);
        if(d.kind==='module'&&attachmentDistance>attachmentLimit+.001){collisions.attachment++;continue;}
        const from=horizontal?[a,at]:[at,a],to=horizontal?[b,at]:[at,b];
        for(const center of centers){
        const x=horizontal?center-width/2:rotated?sign<0?at-5-fontSize*.25:at+5+fontSize:sign<0?at-5-width:at+5;
        const y=horizontal?sign<0?at-5-fontSize*.25:at+5+fontSize:rotated?center+width/2:center+fontSize*.375;
        const labelBounds=rotated?{left:x-fontSize-padding,top:y-width-padding,right:x+fontSize*.25+padding,bottom:y+padding}:{left:x-padding,top:y-fontSize-padding,right:x+width+padding,bottom:y+fontSize*.25+padding};
        const segments=separateDimensionWitnesses([
          {a:horizontal?[a,origin+sign*2]:[origin+sign*2,a],b:horizontal?[a,at+sign*3]:[at+sign*3,a],role:'extension',width:.4},
          {a:horizontal?[b,origin+sign*2]:[origin+sign*2,b],b:horizontal?[b,at+sign*3]:[at+sign*3,b],role:'extension',width:.4},
          {a:from,b:to,role:'dimension',width:.55},
          ...[from,to].map(p=>({a:[p[0]-2,p[1]+2],b:[p[0]+2,p[1]-2],center:p,role:'tick',width:.55}))
        ],occupied.segments,1.6,automaticLabels);
        const anchors=horizontal?[[a,anchorOrigin],[b,anchorOrigin]]:[[anchorOrigin,a],[anchorOrigin,b]];
        const sidePenalty=side===d.preferredSide?0:d.kind==='overall'?1000:18;
        const score=attachmentDistance+sidePenalty+Math.abs(origin-anchorOrigin)*.15+Math.abs(center-(a+b)/2)*.05;
        const candidate={from,to,x,y,labelBounds,segments,side,lane,anchors,extensionOrigin:origin,exteriorOrigin:Math.abs(origin-anchorOrigin)>.001,attachmentDistance,score};
        const collision=dimensionPlacementCollision(candidate,occupied,minLabelGap);
        if(collision){collisions[collision]++;continue;}
        if(!chosen||score<chosen.score-.001)chosen=candidate;
        }
       }
      }
    }
    if(!chosen){
      diagnostics.unplaced.push({axis:d.axis,kind:d.kind,value:d.b-d.a,moduleNumbers:d.moduleNumbers,preferredSide:d.preferredSide,reason:'no-clear-placement',collisions});
      continue;
    }
    occupied.labels.push(chosen.labelBounds);automaticLabels.push(chosen.labelBounds);occupied.segments.push(...chosen.segments);
    const {from,to,labelBounds,segments,side,lane,anchors,extensionOrigin,exteriorOrigin}=chosen;
    if(exteriorOrigin)diagnostics.exteriorOrigins.push({axis:d.axis,kind:d.kind,moduleNumbers:d.moduleNumbers,side,anchors,extensionOrigin});
    diagnostics.bySide[side]=Math.max(diagnostics.bySide[side],lane+1);
    if(d.kind==='module')lanes[d.axis]=Math.max(lanes[d.axis],lane+1);
    const dimensionKey=JSON.stringify(['auto',d.kind,d.axis,d.a.toFixed(3),d.b.toFixed(3),d.boxes?.sort()]);
    for(const s of segments){
      items.push({kind:'line',x1:s.a[0],y1:s.a[1],x2:s.b[0],y2:s.b[1],color:s.role==='extension'?extensionColor:color,width:s.width,dash:false,role:s.role,dimensionKey});
      include(s.a[0]-s.width/2,s.a[1]-s.width/2);include(s.a[0]+s.width/2,s.a[1]+s.width/2);
      include(s.b[0]-s.width/2,s.b[1]-s.width/2);include(s.b[0]+s.width/2,s.b[1]+s.width/2);
    }
    items.push({kind:'text',text:d.label,x:chosen.x,y:chosen.y,size:fontSize,bold:false,color,dimensionKey,...(rotated?{angle:90}:{})});
    include(labelBounds.left,labelBounds.top);include(labelBounds.right,labelBounds.bottom);
    spans.push({axis:d.axis,kind:d.kind,value:d.b-d.a,from,to,moduleNumbers:d.moduleNumbers,lane,side,labelBounds,segments,anchors,extensionOrigin,exteriorOrigin,attachmentDistance:chosen.attachmentDistance,index:d.index});
  }
  spans.sort((a,b)=>a.index-b.index);spans.forEach(s=>delete s.index);
  diagnostics.placed=spans.length;
  return {items,spans,bounds:items.length?bounds:null,lanes,overflow:diagnostics.unplaced.length>0,diagnostics};
}
