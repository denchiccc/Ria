import * as THREE from '/vendor/three.module.js';
import {originalWorldMatrix} from './explosion.js';
import {dimensionPoints,dimensionLabel} from './model-dimensions.js';
import {ASSEMBLY_VIEWS} from './assembly-views.js';
import {dimensionRectsOverlap,dimensionSegmentHitsRect,expandDimensionRect} from './document-dimension-layout.js';

const finitePoint=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const finiteBox=b=>b&&finitePoint(b.min)&&finitePoint(b.max)&&['x','y','z'].every(axis=>b.min[axis]<=b.max[axis]);
const labelWidth=(text,size)=>[...text].reduce((width,c)=>width+(/[.,]/.test(c)?.3:.62)*size,0);
const axes=['x','y','z'];
const contains=(box,p,tolerance=1)=>finiteBox(box)&&finitePoint(p)&&axes.every(axis=>p[axis]>=box.min[axis]-tolerance&&p[axis]<=box.max[axis]+tolerance);
const dimensionNormal=d=>{if(!finitePoint(d.normal))return null;const normal=new THREE.Vector3(d.normal.x,d.normal.y,d.normal.z);return normal.lengthSq()>1e-12?normal.normalize():null;};
function matchesView(d,view){
  const preset=ASSEMBLY_VIEWS.find(v=>v.id===view),normal=dimensionNormal(d);
  return !!preset&&!view.startsWith('iso')&&!!normal&&Math.abs(normal.dot(new THREE.Vector3(...preset.direction).normalize()))>=1-1e-6;
}
// Orthogonal projection onto the dimension's own plane. A point is inside the
// projected box iff its infinite line parallel to the normal meets that box.
// Unlike dropping one world axis, this also works for a rotated cabinet plane.
function containsInPlane(box,p,normal,tolerance=1){
  if(!finiteBox(box)||!finitePoint(p)||!normal)return false;
  let near=-Infinity,far=Infinity;
  for(const axis of axes){
    const low=box.min[axis]-tolerance,high=box.max[axis]+tolerance,v=normal[axis];
    if(Math.abs(v)<1e-10){if(p[axis]<low||p[axis]>high)return false;continue;}
    const a=(low-p[axis])/v,b=(high-p[axis])/v;near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
    if(near>far)return false;
  }
  return true;
}
function structuralOwner(d,modules){
  // Stop at the nearest actual document module, not an arbitrary named group.
  // The fallback container for loose parts uses the root and proves no owner.
  for(let n=d.node;n;n=n.parent){const owner=modules.find(m=>m.node===n&&n!==d.root);if(owner)return owner;}
  return null;
}

// Authored BZ85 linear dimensions (Type 9000) already survive parser, worker
// and prepared-scene serialization as modelDimension. Use their saved object
// plane and numeric Value, not a re-measured bounding box or current animation.
export function collectSourceDimensions(root,{rooms=new Set()}={}){
  const result=[];
  function visit(node){
    if(rooms.has(node))return;
    const d=node.userData?.modelDimension;
    if(d&&[d.size,d.length,d.value,d.textOffset].every(Number.isFinite)&&d.size>0){
      const matrix=originalWorldMatrix(node),points=dimensionPoints(d).map(p=>p.applyMatrix4(matrix));
      const normal=new THREE.Vector3(0,0,1).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(matrix));
      if(points.every(finitePoint)&&finitePoint(normal)&&normal.lengthSq()>.999){
        result.push({node,root,id:node.userData.objectId,name:node.name,value:d.value,size:d.size,length:d.length,textOffset:d.textOffset,points,normal,source:'bazis'});
      }
    }
    // Runtime visibility belongs to the interactive viewer, not the saved
    // document. Source-level hidden flags are not inferred when absent in B3D.
    node.children.forEach(visit);
  }
  if(root)visit(root);return result;
}

export function sourceDimensionsForModule(dimensions,module,{modules}={}){
  if(!module)return dimensions;
  const known=Array.isArray(modules)&&modules.length>0;
  // Keep the two-argument API conservative: without the complete module list
  // an external, depth-offset dimension cannot be checked for ambiguity.
  const candidates=known?[...new Set([...modules,module])]:[module];
  const unique=candidates.filter((m,i)=>!candidates.slice(0,i).some(other=>m===other||m.node&&m.node===other.node));
  return dimensions.filter(d=>{
    if(!Array.isArray(d.points)||d.points.length<2||!d.points.slice(0,2).every(finitePoint))return false;
    const normal=dimensionNormal(d),anchors=d.points.slice(0,2),owner=structuralOwner(d,unique);
    const fits=m=>anchors.every(p=>m.node===d.root||!normal?contains(m.bounds,p):containsInPlane(m.bounds,p,normal));
    // BAZIS may nest the whole kitchen's dimension in a small cabinet. Even
    // explicit ancestry never replaces checking BOTH measured anchor points.
    if(owner)return (owner===module||owner.node&&owner.node===module.node)&&fits(owner);
    if(!known)return anchors.every(p=>contains(module.bounds,p));
    const matches=unique.filter(fits);
    // Do not choose the closest depth: neighbouring cabinets can overlap in
    // this projection, and BZ85 has not supplied an anchor object reference.
    return matches.length===1&&(matches[0]===module||matches[0].node&&matches[0].node===module.node);
  });
}

// Only a complete, axis-aligned measured span replaces an automatic overall
// dimension. A shelf width, a partial chain, or a dimension on another view
// must not suppress the missing width/height/depth of the cabinet.
export function sourceDimensionCoverage(dimensions,bounds,{view,tolerance=1}={}){
  const covered=new Set();if(!finiteBox(bounds))return covered;
  for(const d of dimensions){
    if(view&&!matchesView(d,view)||!Number.isFinite(d.value)||!Array.isArray(d.points)||d.points.length<2||!d.points.slice(0,2).every(finitePoint))continue;
    const [a,b]=d.points,delta=new THREE.Vector3(b.x-a.x,b.y-a.y,b.z-a.z),length=delta.length();if(length<1e-6)continue;
    const axis=axes.find(key=>Math.abs(delta[key])/length>=1-1e-6);
    if(!axis||bounds.max[axis]-bounds.min[axis]<=tolerance)continue;
    const near=(actual,expected)=>Math.abs(actual-expected)<=tolerance;
    if(!(near(a[axis],bounds.min[axis])&&near(b[axis],bounds.max[axis])||near(b[axis],bounds.min[axis])&&near(a[axis],bounds.max[axis])))continue;
    const normal=dimensionNormal(d);
    if(!normal||Math.abs(delta.dot(normal))/length>1e-6||![a,b].every(p=>containsInPlane(bounds,p,normal,tolerance)))continue;
    covered.add(axis);
  }
  return covered;
}

// Return the same primitive format and extents as automatic document dimensions.
// A dimension is emitted only face-on: projecting it onto an unrelated view
// would shorten the drawing while leaving its stored number unchanged.
export function buildSourceDocumentDimensions(render,{project=render.project,dimensions=[],fontSize=8,color='#222222',extensionColor='#747474'}={}){
  const empty=()=>({items:[],spans:[],bounds:null,lanes:{horizontal:0,vertical:0},overflow:false});
  const preset=ASSEMBLY_VIEWS.find(v=>v.id===render.view);
  if(!preset||render.view.startsWith('iso')||typeof project!=='function')return empty();
  const items=[],labels=[],spans=[],unplaced=[],removed=new Set(),bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
  const include=(x,y)=>{bounds.left=Math.min(bounds.left,x);bounds.top=Math.min(bounds.top,y);bounds.right=Math.max(bounds.right,x);bounds.bottom=Math.max(bounds.bottom,y);};
  const line=(a,b,stroke=color,width=.55)=>{items.push({kind:'line',x1:a[0],y1:a[1],x2:b[0],y2:b[1],color:stroke,width,dash:false});include(a[0]-width/2,a[1]-width/2);include(a[0]+width/2,a[1]+width/2);include(b[0]-width/2,b[1]-width/2);include(b[0]+width/2,b[1]+width/2);};
  for(const dimension of dimensions){
    if(!matchesView(dimension,render.view)||!Number.isFinite(dimension.value))continue;
    if(dimension.points?.length!==5||!dimension.points.every(finitePoint))continue;
    const points=dimension.points.map(project);
    if(points.some(p=>!Array.isArray(p)||p.length<2||!p.slice(0,2).every(Number.isFinite)))continue;
    const startIndex=items.length,[a,b,c,d,t]=points,dx=d[0]-c[0],dy=d[1]-c[1],length=Math.hypot(dx,dy);
    if(length<1e-6)continue;
    const dimensionKey=JSON.stringify(['source',dimension.node?.userData?.analysisKey??dimension.id??null,dimension.points.slice(0,2).map(({x,y,z})=>[x,y,z].map(v=>v.toFixed(3)))]);
    const u=[dx/length,dy/length],normal=[-u[1],u[0]],extension=[(c[0]-a[0]+d[0]-b[0])/2,(c[1]-a[1]+d[1]-b[1])/2];
    let sign=extension[0]*normal[0]+extension[1]*normal[1]<0?-1:1;
    if(Math.hypot(...extension)<1e-6)sign=normal[1]>0?-1:1;
    const outward=normal.map(n=>n*sign);
    for(const [start,end] of [[a,c],[b,d]]){
      const ex=end[0]-start[0],ey=end[1]-start[1],size=Math.hypot(ex,ey);
      line(start,size>1e-6?[end[0]+ex/size*2,end[1]+ey/size*2]:end,extensionColor,.4);
    }
    line(c,d);const dimensionLine=items.at(-1);
    const arrow=Math.min(4,length/5),wing=arrow*.4;
    for(const [tip,direction] of [[c,1],[d,-1]])for(const side of [-1,1])line(tip,[tip[0]+u[0]*arrow*direction+normal[0]*wing*side,tip[1]+u[1]*arrow*direction+normal[1]*wing*side]);
    const label=dimensionLabel(dimension.value),width=labelWidth(label,fontSize);
    // Keep the source TextOffset along the dimension. Only a small typesetting
    // gap perpendicular to its line keeps a horizontal PDF label readable.
    const gap=Math.abs(outward[0])*width/2+Math.abs(outward[1])*fontSize/2+3;
    const x=t[0]+outward[0]*gap-width/2,y=t[1]+outward[1]*gap+fontSize*.32;
    for(let i=startIndex;i<items.length;i++){
      items[i].dimensionKey=dimensionKey;
      if(dimension.measurementKind)items[i].assemblyMeasurement=dimension.measurementKind;
    }
    const span={kind:dimension.measurementKind??'source',sourceId:dimension.id,value:dimension.value,from:c,to:d,anchors:[a,b],textPoint:t};spans.push(span);
    labels.push({text:label,x,y,width,outward,span,dimensionKey,...(dimension.measurementKind?{dimensionLine,owned:items.slice(startIndex)}:{})});
  }
  // All authored lines are fixed before typesetting. Only a colliding label
  // moves perpendicular to its own line; its authored TextOffset and span are
  // untouched. Do not paint white masks over dimensions to fake separation.
  const asSegment=i=>({a:[i.x1,i.y1],b:[i.x2,i.y2],width:i.width,item:i});
  const occupied=[],segments=items.map(asSegment),texts=[];
  for(const label of labels){
    if(label.dimensionLine){
      // Put the value in its own dimension line. Try other points along
      // that same span when a perpendicular dimension passes its midpoint.
      const {from,to}=label.span,dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy);
      const ux=dx/length,uy=dy/length;
      const half=Math.abs(ux)*(label.width/2+2.2)+Math.abs(uy)*(fontSize*.64+2.2);
      let placed=false;
      for(const fraction of [.5,.31,.69,.2,.8,.4,.6]){
        if(Math.min(fraction,1-fraction)*length<half+4)continue;
        const cx=from[0]+dx*fraction,cy=from[1]+dy*fraction,x=cx-label.width/2,y=cy+fontSize*.32;
        const rect={left:x-.8,right:x+label.width+.8,top:y-fontSize-.8,bottom:y+fontSize*.25+.8};
        if(occupied.some(other=>dimensionRectsOverlap(rect,expandDimensionRect(other,2)))||
          segments.some(s=>s.item!==label.dimensionLine&&!removed.has(s.item)&&dimensionSegmentHitsRect(s,expandDimensionRect(rect,.4+s.width/2))))continue;
        const firstEnd=[cx-ux*half,cy-uy*half],secondStart=[cx+ux*half,cy+uy*half];
        const second={...label.dimensionLine,x1:secondStart[0],y1:secondStart[1]};
        Object.assign(label.dimensionLine,{x2:firstEnd[0],y2:firstEnd[1]});
        segments.find(s=>s.item===label.dimensionLine).b=firstEnd;
        items.push(second);segments.push(asSegment(second));occupied.push(rect);
        texts.push({kind:'text',text:label.text,x,y,size:fontSize,bold:false,color,assemblyMeasurement:label.span.kind,dimensionKey:label.dimensionKey});
        include(rect.left,rect.top);include(rect.right,rect.bottom);placed=true;break;
      }
      if(!placed){
        for(const item of label.owned)removed.add(item);
        unplaced.push({measurementId:label.span.sourceId,value:label.span.value});
      }
      continue;
    }
    const rectAt=shift=>{const x=label.x+label.outward[0]*shift,y=label.y+label.outward[1]*shift;return {left:x-.8,top:y-fontSize-.8,right:x+label.width+.8,bottom:y+fontSize*.25+.8};};
    const collides=rect=>occupied.some(r=>dimensionRectsOverlap(rect,expandDimensionRect(r,3)))||segments.some(s=>dimensionSegmentHitsRect(s,expandDimensionRect(rect,.4+s.width/2)));
    let shift=0,rect=rectAt(shift),step=fontSize*1.25+5;
    for(let attempt=0;attempt<32&&collides(rect);attempt++){shift+=step;rect=rectAt(shift);}
    if(collides(rect)){
      // A dense source may need more than 32 levels. Moving beyond all obstacle
      // projections is finite and guarantees space without hiding a number.
      const dot=p=>p[0]*label.outward[0]+p[1]*label.outward[1],corners=r=>[[r.left,r.top],[r.right,r.top],[r.right,r.bottom],[r.left,r.bottom]];
      const limit=Math.max(...occupied.flatMap(corners).map(dot),...segments.flatMap(s=>[s.a,s.b]).map(dot));
      const min=Math.min(...corners(rect).map(dot));shift+=Math.max(0,limit-min+5);rect=rectAt(shift);
    }
    const x=label.x+label.outward[0]*shift,y=label.y+label.outward[1]*shift;
    if(shift>0){
      const t=label.span.textPoint,o=label.outward;
      let entry=-Infinity;
      for(const [axis,low,high] of [[0,rect.left,rect.right],[1,rect.top,rect.bottom]])if(Math.abs(o[axis])>1e-10)entry=Math.max(entry,Math.min((low-t[axis])/o[axis],(high-t[axis])/o[axis]));
      const end=[t[0]+o[0]*(entry-1.5),t[1]+o[1]*(entry-1.5)];
      let start=[t[0]+o[0]*1.5,t[1]+o[1]*1.5],leader={a:start,b:end,width:.35};
      if(occupied.some(r=>dimensionSegmentHitsRect(leader,expandDimensionRect(r,.8)))){
        // A full leader could run through an earlier level. Retain a short
        // perpendicular indicator at the new label instead of crossing text.
        start=[end[0]-o[0]*4,end[1]-o[1]*4];leader={a:start,b:end,width:.35};
      }
      if(!occupied.some(r=>dimensionSegmentHitsRect(leader,expandDimensionRect(r,.8)))){line(start,end,extensionColor,.35);Object.assign(items.at(-1),{role:'source-label-leader',dimensionKey:label.dimensionKey});segments.push(leader);}
    }
    occupied.push(rect);include(rect.left-.25,rect.top-.25);include(rect.right+.25,rect.bottom+.25);
    label.span.labelShift=shift;label.span.labelBounds=rect;
    texts.push({kind:'text',text:label.text,x,y,size:fontSize,bold:false,color,dimensionKey:label.dimensionKey,...(label.span.kind==='source'?{}:{assemblyMeasurement:label.span.kind})});
  }
  items.push(...texts);
  return {items:items.filter(item=>!removed.has(item)),spans,bounds:items.length?bounds:null,lanes:{horizontal:0,vertical:0},overflow:false,diagnostics:{unplaced}};
}
