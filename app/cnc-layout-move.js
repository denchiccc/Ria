import {anchorCandidates} from './cutting-anchor-candidates.js';
import {analyticPathsTooClose,offsetPath,pathBounds,placedLoop,placedPoint,translatePath,validatedPath} from './cnc-dxf-geometry.js';
import {cncAllowedRotations} from './cnc-nesting.js';
import {cncPartTooling} from './cnc-part-tooling.js';

const EPS=1e-7;
const rotations=[[1,0,0,1],[0,1,-1,0],[-1,0,0,-1],[0,-1,1,0]];
const tolerance=part=>part.profile?.some(p=>p[2])?0:(part.curveTolerance??0);
const near=(a,b)=>Math.abs(a-b)<=EPS;
function shapeOf(part,transform){
  const loop=part.profile??part.outline;
  const path=validatedPath(transform?placedLoop(loop,transform):loop);
  const rectangle=path.length===4&&path.every(e=>e.kind==='line'&&(near(e.start[0],e.end[0])||near(e.start[1],e.end[1])));
  const {toolDiameter,partGap}=part;
  return {path,box:pathBounds(path),tol:tolerance(part),rectangle,toolDiameter,partGap};
}

// validatedPath winds counter-clockwise, so the exterior normal of a straight
// edge points right. The tool center lies one radius outside the finished edge.
function straightEdges(shape){
  const edges=[new Map(),new Map()];
  for(const e of shape.path){
    if(e.kind!=='line')continue;
    const dx=e.end[0]-e.start[0],dy=e.end[1]-e.start[1];
    const axis=near(dx,0)?0:near(dy,0)?1:-1;
    if(axis<0)continue;
    const sign=axis===0?Math.sign(dy):-Math.sign(dx);
    const at=e.start[axis];
    edges[axis].set(sign+'/'+at,{sign,at});
  }
  return edges.map(axis=>[...axis.values()]);
}

function placementResolver(sheet,options,base,others,original){
  const [left,bottom,right,top]=base.box,w=right-left,h=top-bottom;
  const tool=cncPartTooling(base,options),radius=tool.diameter/2,margin=options.margin??10;
  const m=sheet.margins??options.margins??{left:margin,right:margin,bottom:margin,top:margin};
  const min=[Math.max(m.left,tool.edgeGap)+base.tol,Math.max(m.bottom,tool.edgeGap)+base.tol];
  const max=[sheet.width-Math.max(m.right,tool.edgeGap)-w-base.tol,sheet.height-Math.max(m.top,tool.edgeGap)-h-base.tol];
  const neighbors=others.map(other=>{
    const fixedTool=cncPartTooling(other,options);
    const spacing=Math.max(tool.gap,fixedTool.gap)+base.tol+other.tol;
    return {other,spacing,shareCut:!tool.alternateTool&&!fixedTool.alternateTool};
  });
  const clamp=(axis,value)=>Math.max(min[axis],Math.min(max[axis],value));
  function obstruction(px,py){
    if(px<min[0]-EPS||px>max[0]+EPS||py<min[1]-EPS||py>max[1]+EPS)return 'margin';
    let moved;
    for(const {other,spacing} of neighbors){
      const [l,b,r,t]=other.box;
      const dx=Math.max(0,l-(px+w),px-r),dy=Math.max(0,b-(py+h),py-t);
      if(dx*dx+dy*dy>=(spacing-EPS)**2)continue;
      if(base.rectangle&&other.rectangle)return 'collision';
      moved??=translatePath(base.path,px-left,py-bottom);
      if(analyticPathsTooClose(moved,other.path,spacing))return 'collision';
    }
    return '';
  }

  // Prepare once per gesture. Each position is an anchor of the moving part's
  // bounding box; a guide is the original cutter center, in sheet coordinates.
  let targets;
  function prepareTargets(){
    const movingEdges=straightEdges(base);
    const anchors=[new Set(),new Set()],guides=[new Map(),new Map()];
    function add(axis,value,guide){
      if(value<min[axis]-EPS||value>max[axis]+EPS)return;
      const at=clamp(axis,value);
      anchors[axis].add(at);
      if(guide!==undefined)guides[axis].set(at,guide);
    }
    for(const axis of [0,1]){
      add(axis,min[axis]);add(axis,max[axis]);
      if(original)add(axis,axis===0?original.x:original.y);
    }
    for(const {other,spacing,shareCut} of neighbors){
      const edges=straightEdges(other);
      for(const axis of [0,1]){
        // Bounding-box contacts also work for fully curved contours.
        const length=axis===0?w:h;
        add(axis,other.box[axis+2]+spacing);
        add(axis,other.box[axis]-length-spacing);
        for(const fixed of edges[axis])for(const moving of movingEdges[axis]){
          const offset=moving.at-base.box[axis];
          // Matching tool centerlines works on the extension of a cut as well.
          if(shareCut){
            const center=fixed.at+fixed.sign*radius;
            add(axis,center-moving.sign*radius-offset,center);
          }
          // If extra clearance is required the contacting parts have two
          // distinct tool paths. Keep this as a placement candidate only.
          if(fixed.sign!==moving.sign)add(axis,fixed.at+fixed.sign*spacing-offset);
        }
      }
    }
    return {anchors,guides};
  }
  const sorted=(coords,value)=>[...coords].sort((a,b)=>Math.abs(a-value)-Math.abs(b-value)||a-b);
  function resolve(x,y,{nearest=false,snapDistance=0}={}){
    if(!Number.isFinite(x)||!Number.isFinite(y)||max.some((v,axis)=>v<min[axis]-EPS))return null;
    if(!nearest&&!(snapDistance>0))return obstruction(x,y)?null:{x,y,guides:[]};
    targets??=prepareTargets();
    const requested=[x,y],limit=Math.max(0,snapDistance);
    if(limit){
      const nearby=targets.guides.map((guides,axis)=>{
        const values=new Set([requested[axis]]);
        for(const at of guides.keys())if(Math.abs(at-requested[axis])<=limit+EPS)values.add(at);
        for(const at of [min[axis],max[axis]])if(Math.abs(at-requested[axis])<=limit+EPS)values.add(at);
        return sorted(values,requested[axis]);
      });
      let first=null;
      for(const p of anchorCandidates(nearby[0],nearby[1],x,y)){
        if(p.distance>limit**2+EPS)break;
        const coords=[p.x,p.y],guides=[];
        const axes=coords.map((v,axis)=>{
          const line=targets.guides[axis].get(v);
          if(line!==undefined)guides.push({axis:axis===0?'x':'y',value:line});
          return line!==undefined||near(v,min[axis])||near(v,max[axis]);
        });
        if(!axes.some(Boolean)||first&&(!axes.every(Boolean)||coords[first.axis]!==first.coordinate))continue;
        if(obstruction(p.x,p.y))continue;
        const result={x:p.x,y:p.y,guides};
        if(axes.every(Boolean))return result;
        const axis=axes.indexOf(true);
        first={axis,coordinate:coords[axis],result};
      }
      if(first)return first.result;
    }
    if(!nearest)return obstruction(x,y)?null:{x,y,guides:[]};
    const coords=targets.anchors.map((axisTargets,axis)=>sorted(new Set([...axisTargets,clamp(axis,requested[axis])]),requested[axis]));
    let checked=0;
    for(const p of anchorCandidates(coords[0],coords[1],x,y)){
      if(++checked>8192)break; // Same bounded nearest-anchor search as the saw editor.
      if(!obstruction(p.x,p.y)){
        const guides=[];
        if(limit)for(const [axis,v] of [[0,p.x],[1,p.y]]){
          const line=targets.guides[axis].get(v);
          if(line!==undefined)guides.push({axis:axis===0?'x':'y',value:line});
        }
        return {x:p.x,y:p.y,guides};
      }
    }
    return original&&!obstruction(original.x,original.y)?{x:original.x,y:original.y,guides:[]}:null;
  }
  return {resolve,obstruction};
}

const previewShapes=new WeakMap();
// Worker previews contain profiles transformed into sheet space already.
// Cache their immutable geometry across drags on the same displayed sheet.
export function createCncDragResolver(sheet,placementIndex,options){
  const shapes=sheet.placements.map(p=>{
    if(!previewShapes.has(p))previewShapes.set(p,shapeOf(p));
    return previewShapes.get(p);
  });
  return placementResolver(sheet,options,shapes[placementIndex],shapes.filter((_,i)=>i!==placementIndex),sheet.placements[placementIndex]).resolve;
}


// X and Y locate the lower-left corner of the exact rotated bounding box.
// Work on a new plan. Even a rejected cutter path cannot alter the current ZIP.
export function moveCncPlacement(plan,options,edit){
  const source=plan.sheets.find(s=>s.number===edit.sheetNumber);
  const target=plan.sheets.find(s=>s.number===(edit.targetSheetNumber??edit.sheetNumber));
  const pending=edit.unplacedId===undefined?null:plan.unplaced.find(row=>row.manualPlacement?.part.id===edit.unplacedId);
  const original=pending?.manualPlacement??(edit.unplacedId===undefined&&Number.isInteger(edit.placementIndex)
    ?source?.placements[edit.placementIndex]:null);
  if(!target||!original)throw Error('Выберите деталь и лист заново.');
  let {part}=original;
  const configuring=edit.tooling!==undefined,rotation=edit.rotation??original.rotation;
  if(configuring){
    part={...part};
    for(const key of ['toolDiameter','partGap']){
      if(edit.tooling?.[key]==null)delete part[key];
      else part[key]=edit.tooling[key];
    }
  }
  if(part.material!==target.material||part.thickness!==target.thickness)throw Error('Материал и толщина листов должны совпадать.');
  if(![0,90,180,270].includes(rotation)||!cncAllowedRotations(part,target).includes(rotation))throw Error('Поворот запрещён направлением текстуры.');
  if(pending&&rotation!==original.rotation)throw Error('Сначала разместите повёрнутую деталь.');
  const {x,y}=edit;
  if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Укажите координаты детали в миллиметрах.');
  const linear=rotations[rotation/90],base=shapeOf(part,[...linear,0,0]);
  if(configuring)offsetPath(base.path,cncPartTooling(part,options).diameter/2);
  const [left,bottom]=base.box;
  const others=target.placements.filter(p=>p!==original).map(p=>shapeOf(p.part,p.transform));
  const unchanged=source===target&&rotation===original.rotation?original:null;
  const resolver=placementResolver(target,options,base,others,unchanged);
  const allowed=edit.detach===true?null:resolver.resolve(x,y,edit);
  if(!allowed){
    if(!configuring&&source&&rotation!==original.rotation&&(edit.detachIfBlocked||edit.detach===true)){
      const row={part,manualPlacement:{part,rotation}};
      const sheets=plan.sheets.map(sheet=>sheet===source
        ?{...sheet,placements:sheet.placements.filter(p=>p!==original)}:sheet);
      return {plan:{...plan,sheets,unplaced:[...plan.unplaced,row]},selected:{sheetNumber:source.number},detached:row};
    }
    if(resolver.obstruction(x,y)==='margin')throw Error('Деталь выходит за рабочие поля листа.');
    throw Error('Здесь деталь пересекает соседнюю или не остаётся места для фрезы.');
  }
  const {x:px,y:py}=allowed,transform=[...linear,px-left,py-bottom];
  const placed={...original,part,x:px,y:py,rotation,transform,outline:part.outline.map(p=>placedPoint(p,transform))};
  const placements=source===target?target.placements.map(p=>p===original?placed:p):[...target.placements,placed];
  const changedTarget={...target,placements};
  const sheets=plan.sheets.map(s=>s===target?changedTarget:s===source?{...s,placements:s.placements.filter(p=>p!==original)}:s)
    .filter(s=>s.number!==source?.number||s.placements.length||s.stock?.quantity!==undefined);
  const selected={sheetNumber:changedTarget.number,placementIndex:placements.indexOf(placed)};
  const unplaced=pending?plan.unplaced.filter(row=>row!==pending):plan.unplaced;
  return {plan:{...plan,sheets,unplaced},selected,changedTarget};
}
