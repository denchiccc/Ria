import {sample} from './contours.js';
import {clipPolygonByPlane} from './clip-polygon.js';
import {rotateCuttingPoint} from './document-cutting-orientation.js';

const EPS=.04;
const validPoint=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<EPS;
const clean=points=>{
  if(!Array.isArray(points)||!points.every(validPoint))return [];
  const out=points.map(p=>p.slice(0,2)).filter((p,i,all)=>!i||!near(p,all[i-1]));
  if(out.length>1&&near(out[0],out.at(-1)))out.pop();
  return out.length>=3?out:[];
};
function contains(p,polygon){let inside=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
}return inside;}
function contourLoops(contour){
  const pending=[];
  for(const element of contour||[]){try{const points=element.points?.length?element.points:sample(element);if(points.length>=2&&points.every(validPoint))pending.push(points.map(p=>p.slice(0,2)));}catch{/* Unsupported source segments cannot be replaced with an invented chord. */}}
  const loops=[];
  while(pending.length){let path=pending.shift().slice();
    while(!near(path[0],path.at(-1))){
      const end=path.at(-1),index=pending.findIndex(p=>near(end,p[0])||near(end,p.at(-1)));
      if(index<0)break;
      let next=pending.splice(index,1)[0];if(!near(end,next[0]))next=next.slice().reverse();path.push(...next.slice(1));
    }
    if(near(path[0],path.at(-1))){path=clean(path);if(path.length)loops.push(path);}
  }
  return loops;
}
function clip(points,planes,z){
  for(const plane of planes){
    if(![plane.x,plane.y,plane.z,plane.d].every(Number.isFinite))continue;
    points=clipPolygonByPlane(points,([x,y])=>plane.x*x+plane.y*y+plane.z*z+plane.d);
  }
  return clean(points);
}
function clipToRectangle(points,width,height){
  if(points.every(([x,y])=>x>=0&&x<=width&&y>=0&&y<=height))return points;
  return clip(points,[{x:1,y:0,z:0,d:0},{x:-1,y:0,z:0,d:width},
    {x:0,y:1,z:0,d:0},{x:0,y:-1,z:0,d:height}],0);
}
function pathKey(points){
  // Same loop may be stored in both contour and operation metadata. Its start
  // vertex and winding do not change the physical opening.
  const values=points.map(p=>p.map(n=>Math.round(n*1000)).join(','));
  const first=values.reduce((a,b)=>a<b?a:b);
  let best='';for(const sequence of [values,values.slice().reverse()])for(let at=0;at<sequence.length;at++){
    if(sequence[at]!==first)continue;
    const key=sequence.slice(at).concat(sequence.slice(0,at)).join(';');if(!best||key<best)best=key;
  }return best;
}
function localPaths(placement){
  const drawing=placement.part?.drawing;if(!drawing||drawing.error||drawing.bent)return [];
  const [width,height,thickness]=drawing.dimensions||placement.part.dimensions||[];
  if(![width,height,thickness].every(n=>Number.isFinite(n)&&n>0))return [];
  const provided=(drawing.loops||[]).map(clean).filter(p=>p.length),loops=provided.length?provided:contourLoops(drawing.contour);
  const source=provided.length?'loops':'contour',paths=[],seen=new Set(),planes=[...(drawing.clipPlanes||[]),
    {x:1,y:0,z:0,d:0},{x:-1,y:0,z:0,d:width},{x:0,y:1,z:0,d:0},{x:0,y:-1,z:0,d:height}];
  const add=(points,kind,source)=>{
    points=clip(clean(points),planes,thickness);if(points.length<3)return;
    const key=pathKey(points);if(seen.has(key))return;seen.add(key);
    paths.push({points,closed:true,kind,source});
  };
  for(const loop of loops){const depth=loops.filter(other=>other!==loop&&contains(loop[0],other)).length;add(loop,depth%2?'through-cutout':'outline',source);}
  // Loops already contain contour holes and edge notches. In particular, do
  // not close an edge-cutout's bbox: that would draw a false extra cut line.
  if(!loops.length)for(const cutout of drawing.cutouts||[]){
    if(cutout.through===true&&cutout.sourceKind!=='edge-contour')add(cutout.points,'through-cutout','cutout');
  }
  for(const groove of drawing.grooves||[]){
    if(!groove.sides?.includes('A')||!groove.sides?.includes('B')||!Array.isArray(groove.z)||groove.z[0]>.025||groove.z[1]<thickness-.025||groove.uncertain?.length)continue;
    // Both faces plus full thickness are required. A shallow pocket or a
    // complicated profile's maximum envelope is not a through opening.
    add(groove.points,'through-cutout','groove');
  }
  for(const hole of drawing.holes||[]){
    if(!hole.through||!['A','B'].includes(hole.side)||!['A','B'].includes(hole.exitSide)||hole.side===hole.exitSide||!validPoint(hole.entry)||!Number.isFinite(hole.diameter)||!(hole.diameter>0)||!Array.isArray(hole.direction)||hole.direction.length!==3||!hole.direction.every(Number.isFinite)||Math.abs(hole.direction[2])<.99999||hole.uncertain?.length)continue;
    const radius=hole.diameter/2,[cx,cy]=hole.entry;
    // A bore through an edge needs its real intersection, not a full circle
    // protruding from the allotted blank. Such geometry stays in part drawings.
    if(cx-radius<-.001||cy-radius<-.001||cx+radius>width+.001||cy+radius>height+.001)continue;
    add(Array.from({length:48},(_,i)=>{const angle=i*Math.PI/24;return [cx+Math.cos(angle)*radius,cy+Math.sin(angle)*radius];}),'through-cutout','hole');
  }
  return placedPaths(paths,placement,height);
}

function placedPaths(paths,placement,sourceHeight){
  const adjustment=placement.sizeAdjustment,active=adjustment&&(adjustment.subtractEdges||adjustment.jointing||adjustment.glueAllowance>0);
  const sourceWidth=(placement.part?.drawing?.dimensions||placement.part?.dimensions||[])[0];
  const offsets=active?adjustment.offsets:{left:0,bottom:0},blankHeight=active?adjustment.height:sourceHeight,blankWidth=active?adjustment.width:sourceWidth;
  return paths.map(path=>({...path,points:path.points.map(([x,y])=>{
    x+=offsets.left;y+=offsets.bottom;
    return rotateCuttingPoint([x,y],blankWidth,blankHeight,placement.rotation);
  })}));
}

// Clip painted segments, never close a cut opening with an invented chord.
function clippedSegment(a,b,width,height){
  let lo=0,hi=1;const dx=b[0]-a[0],dy=b[1]-a[1];
  for(const [p,q] of [[-dx,a[0]],[dx,width-a[0]],[-dy,a[1]],[dy,height-a[1]]]){
    if(Math.abs(p)<1e-10){if(q<0)return null;continue;}
    if(p<0)lo=Math.max(lo,q/p);else hi=Math.min(hi,q/p);if(lo>hi)return null;
  }
  return [[a[0]+lo*dx,a[1]+lo*dy],[a[0]+hi*dx,a[1]+hi*dy]];
}
function clippedPaths(path,width,height){
  if(path.points.every(([x,y])=>x>=0&&x<=width&&y>=0&&y<=height))return [path];
  const points=path.closed?[...path.points,path.points[0]]:path.points,result=[];let fragment=[];
  for(let i=1;i<points.length;i++){
    const segment=clippedSegment(points[i-1],points[i],width,height);
    if(!segment||Math.hypot(segment[1][0]-segment[0][0],segment[1][1]-segment[0][1])<1e-8){if(fragment.length>1)result.push(fragment);fragment=[];continue;}
    if(fragment.length&&!near(fragment.at(-1),segment[0])){result.push(fragment);fragment=[];}
    if(!fragment.length)fragment.push(segment[0]);fragment.push(segment[1]);
  }
  if(fragment.length>1)result.push(fragment);
  if(result.length>1&&near(result.at(-1).at(-1),result[0][0]))result[0]=[...result.pop(),...result[0].slice(1)];
  return result.map(points=>({...path,points,closed:false}));
}

/** Source-material polygons in placed millimetres, X right and Y up.
 * Useful for deciding which side of an existing contour contains material. */
export function cuttingContourPolygons(placement){return localPaths(placement).map(path=>path.points);}

/** x/y are the top-left of the placed blank on the page; scale is pt per mm.
 * The allocation rectangle is intentionally separate from the actual contour. */
export function cuttingContourPaths(placement,{x=0,y=0,scale=1,clipToBlank=true}={}){
  if(![x,y,scale,placement.height].every(Number.isFinite)||scale<=0)return [];
  const paths=localPaths(placement),adjustment=placement.sizeAdjustment;
  const visible=clipToBlank&&adjustment&&(adjustment.subtractEdges||adjustment.jointing||adjustment.glueAllowance>0)?paths.flatMap(path=>clippedPaths(path,placement.width,placement.height)):paths;
  return visible.map(path=>({...path,points:path.points.map(([u,v])=>[x+u*scale,y+(placement.height-v)*scale])}));
}

/** Milling references are separate from through openings and the allocation
 * rectangle. A blind groove is never promoted to a through-cut polygon. */
export function cuttingMachiningKind(operation,thickness){
  // Profiled hardware holes can share drawing.grooves with actual milling.
  // Only a confirmed opening through both faces is called a cutout; a blind
  // end-entry profile (for example a flat dowel slot) remains a groove.
  const through=operation.through===true||Number.isFinite(thickness)&&thickness>0&&operation.sides?.includes('A')&&operation.sides?.includes('B')&&Array.isArray(operation.z)&&operation.z[0]<=.025&&operation.z[1]>=thickness-.025;
  return operation.sourceKind==='profile-hole'&&through?'cutout':'groove';
}

export function cuttingGroovePaths(placement,{x=0,y=0,scale=1,clipToBlank=true}={}){
  const drawing=placement.part?.drawing,[width,height,thickness]=drawing?.dimensions||placement.part?.dimensions||[];
  if(!drawing||drawing.error||drawing.bent||![width,height,thickness,placement.width,placement.height,scale].every(n=>Number.isFinite(n)&&n>0)||![x,y].every(Number.isFinite))return [];
  const paths=[],seen=new Set(),knownSides=new Set(['A','B','left','right','bottom','top']);
  for(const [sourceOperationIndex,op] of (drawing.grooves||[]).entries()){
    const points=clean(op.points),sides=Array.isArray(op.sides)?op.sides.filter(s=>knownSides.has(s)):[];
    if(points.length<3||!Array.isArray(op.z)||op.z.length!==2||!op.z.every(Number.isFinite)||op.z[1]-op.z[0]<=.00001||op.z[1]<=0||op.z[0]>=thickness||!Number.isFinite(op.depth)||op.depth<=0)continue;
    // Unread coordinates cannot become a plausible-looking rectangular mark.
    if((op.uncertain||[]).some(message=>/не\s*прочитан|неполные\s*данные|не\s*показан|неизвестн/iu.test(String(message))))continue;
    const through=sides.includes('A')&&sides.includes('B')&&op.z[0]<=.025&&op.z[1]>=thickness-.025;
    const side=through?'through':sides.includes('A')?'A':sides.includes('B')?'B':knownSides.has(op.side)?op.side:'internal';
    const key=JSON.stringify([pathKey(points),side,op.z,op.depth]);if(seen.has(key))continue;seen.add(key);
    const rectangular=op.section?.length===4&&op.section.every(s=>s.type==='line'&&validPoint(s.a)&&validPoint(s.b)&&(Math.abs(s.a[0]-s.b[0])<1e-6||Math.abs(s.a[1]-s.b[1])<1e-6));
    const profileBounds=op.sourceKind==='pocket'||op.sourceKind==='profile-hole'&&!rectangular||(op.uncertain||[]).some(message=>/профиль.*фигурн/iu.test(String(message)));
    const path={kind:'groove',source:'groove',sourceKind:op.sourceKind||'path',sourceOperationIndex,id:op.id,label:op.label,name:op.name,side,sides,through,width:Number.isFinite(op.width)&&op.width>0?op.width:null,widthKind:profileBounds?'profile-bounds':'width',length:Number.isFinite(op.length)&&op.length>0?op.length:null,depth:op.depth,z:op.z.slice(),points,closed:true};
    path.machiningKind=cuttingMachiningKind(path,thickness);
    const centreline=straightSawCentreline({...path,pageScale:1});
    path.sourceStraightSaw=!!centreline;
    path.sourceSawAxis=centreline?(Math.abs(centreline[1][1]-centreline[0][1])<1e-6?'horizontal':Math.abs(centreline[1][0]-centreline[0][0])<1e-6?'vertical':null):null;
    paths.push(path);
  }
  const placed=placedPaths(paths.flatMap(path=>clippedPaths(path,width,height)),placement,height);
  const visible=clipToBlank?placed.flatMap(path=>clippedPaths(path,placement.width,placement.height)):placed;
  const references=cuttingGrooveEdgeOffsets(visible,placement);
  const fillSources=paths.filter(path=>path.machiningKind!=='cutout').map(path=>({
    ...path,points:clipToRectangle(path.points,width,height)
  })).filter(path=>path.points.length>=3);
  const fills=new Map(placedPaths(fillSources,placement,height).map(path=>[
    path.sourceOperationIndex,clipToBlank?clipToRectangle(path.points,placement.width,placement.height):path.points
  ]));
  const pagePoint=([u,v])=>[x+u*scale,y+(placement.height-v)*scale];
  return visible.map(path=>{
    // An opening at the blank edge has an area even though its stroke is
    // open. Attach the fill once, independently of the real outline segments.
    const fill=path.closed?null:fills.get(path.sourceOperationIndex);
    fills.delete(path.sourceOperationIndex);
    return {...path,edgeOffsets:references.get(path.sourceOperationIndex)||[],pageScale:scale,points:path.points.map(pagePoint),
      ...(fill?.length>=3?{fillPoints:fill.map(pagePoint)}:{})};
  });
}

// Reference actual blank edges from the complete groove footprint. Millimetres
// already include the chosen blank corrections and physical rotation.
function cuttingGrooveEdgeOffsets(paths,placement){
  const groups=new Map(),result=new Map(),eps=1e-6;
  for(const path of paths){if(!groups.has(path.sourceOperationIndex))groups.set(path.sourceOperationIndex,[]);groups.get(path.sourceOperationIndex).push(path);}
  for(const [key,group]of groups){
    const points=group.flatMap(path=>path.points),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const left=Math.min(...xs),right=placement.width-Math.max(...xs),bottom=Math.min(...ys),top=placement.height-Math.max(...ys);
    if([left,right,bottom,top].some(n=>!Number.isFinite(n)||n< -eps))continue;
    const ref=(side,distance)=>({side,distance:Math.max(0,Math.round(distance*1e6)/1e6),reference:'groove-boundary'});
    const choose=(a,b)=>a.distance<=b.distance?a:b;
    const horizontal=[ref('left',left),ref('right',right)],vertical=[ref('bottom',bottom),ref('top',top)];
    let axis=group[0].sourceSawAxis;if(axis&&placement.rotation%180)axis=axis==='horizontal'?'vertical':'horizontal';
    if(axis){
      const across=axis==='horizontal'?vertical:horizontal,along=axis==='horizontal'?horizontal:vertical,offsets=[choose(...across)];
      // An open-ended run needs its transverse setting. A stopped run also
      // identifies its nonzero end reference, rather than an unhelpful zero.
      const ends=along.filter(edge=>edge.distance>eps);if(ends.length)offsets.push(ends.length===1?ends[0]:choose(...ends));
      result.set(key,offsets);
    }else result.set(key,[choose(...horizontal),choose(...vertical)]);
  }
  return result;
}

const grooveGreen='#21864b',grooveFillOpacity=.32;
export const CUTTING_GROOVE_KEY = {width:190,height:45};

export function drawCuttingGrooveKey(book, x, y) {
  const {width,height}=CUTTING_GROOVE_KEY;
  book.rect(x,y,width,height,'#ffffff','#a7afa9');
  book.text('П — паз · В — сквозной вырез',x+7,y+10,8,true);
  for(const [index,{label,dash}] of [
    {label:'Сплошная — пласть A и прочие',dash:false},
    {label:'Пунктир — обратная пласть B',dash:true}
  ].entries()){
    const baseline=y+21+index*10;
    const points=[[x+7,baseline-5],[x+29,baseline-5],[x+29,baseline],[x+7,baseline]];
    book.current.items.push({kind:'path',points,closed:true,fill:grooveGreen,fillOpacity:grooveFillOpacity,color:'none',width:0});
    book.current.items.push({kind:'path',points,closed:true,fill:'none',color:grooveGreen,width:.6,dash:dash?[3,3]:[],annotationKind:'cutting-groove-key-swatch'});
    book.text(label,x+35,baseline,8,false);
    book.current.items.at(-1).annotationKind='cutting-groove-legend';
  }
  book.text('Отступ — до ближайшей границы обработки',x+7,y+41,7,false);
  book.current.cuttingGrooveKeyBounds={x,y,w:width,h:height};
}

function straightSawCentreline(path,maxWidth=Infinity){
  if(path.sourceKind!=='path'||path.widthKind!=='width'||!path.closed||path.points.length!==4||!['A','B','through'].includes(path.side)||!(path.width>0&&path.pageScale>0))return null;
  const p=path.points,edges=p.map((a,i)=>[p[(i+1)%4][0]-a[0],p[(i+1)%4][1]-a[1]]),lengths=edges.map(e=>Math.hypot(...e)),short=Math.min(...lengths),long=Math.max(...lengths),eps=1e-5;
  if(short>maxWidth||long<short*5||Math.abs(short-path.width*path.pageScale)>eps||Math.abs(lengths[0]-lengths[2])>eps||Math.abs(lengths[1]-lengths[3])>eps||edges.some((e,i)=>Math.abs(e[0]*edges[(i+1)%4][0]+e[1]*edges[(i+1)%4][1])>eps))return null;
  const i=lengths.indexOf(short),middle=j=>[(p[j%4][0]+p[(j+1)%4][0])/2,(p[j%4][1]+p[(j+1)%4][1])/2];
  return [middle(i),middle(i+2)];
}

export function cuttingGrooveDisplayPaths(paths){
  // A groove keeps its actual two boundaries even when printed very narrow.
  // Clipped open fragments retain their source endpoints and never gain caps.
  return paths;
}

/** Fill each footprint before drawing its real edges. A clipped footprint has
 * no painted cap where the source path crosses the edge of the blank. */
export function drawCuttingGrooves(book,paths,{partNumber}={}){
  const display=cuttingGrooveDisplayPaths(paths),area=book.area||'content';
  for(const path of display){
    if(path.machiningKind==='cutout')continue;
    const points=path.closed?path.points:path.fillPoints;
    if(!points||points.length<3)continue;
    book.current.items.push({kind:'path',points,closed:true,fill:grooveGreen,fillOpacity:grooveFillOpacity,color:'none',width:0,area,
      annotationKind:'cutting-groove-fill',partNumber,grooveId:path.id,grooveSide:path.side,sourceOperationIndex:path.sourceOperationIndex});
  }
  for(const path of display){
    const dashed=path.side==='B',width=.26,color=grooveGreen;
    book.current.items.push({kind:'path',points:path.points,closed:path.closed,fill:'none',color,width,dash:dashed?[3,3]:[],area,annotationKind:'cutting-groove',partNumber,grooveId:path.id,grooveSide:path.side,grooveWidth:path.width,grooveDepth:path.depth,grooveThrough:path.through,grooveSourceKind:path.sourceKind,grooveMachiningKind:path.machiningKind,sourceOperationIndex:path.sourceOperationIndex,grooveRepresentation:path.representation||'footprint'});
  }
  return display;
}
