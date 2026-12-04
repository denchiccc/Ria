import {cncAllowedRotations,nestCncParts} from './cnc-nesting.js';
import {cncSheetToolpaths,writeCncSheetDxf} from './cnc-dxf.js';
import {placedLoop,placedPoint} from './cnc-dxf-geometry.js';
import {documentArchive,documentFileName} from './document-archive.js';
import {moveCncPlacement} from './cnc-layout-move.js?v=20261204-cnc-part-tooling';
import {prepareCncTopFace} from './cnc-top-face.js';

let plan,options,issues,language,previews;

function withTooling(part,{toolDiameter,partGap}){
  const next={...part};
  if(toolDiameter===undefined)delete next.toolDiameter;
  else next.toolDiameter=toolDiameter;
  if(partGap===undefined)delete next.partGap;
  else next.partGap=partGap;
  return next;
}
// Include the automatic placements so a change of nesting algorithm cannot
// replay an edit against a different starting position.
async function layoutSignature(parts,sheets,topFaces,settings,{legacy=false}={}){
  const positions=sheets.map(s=>s.placements.map(p=>[p.part.id,p.x,p.y,p.rotation]));
  // Bands are print annotations. Existing applied layouts hash the machining
  // geometry and must stay valid when the source only gains print metadata.
  const machining=parts.map(({bands,toolDiameter,partGap,...part})=>{
    if(legacy)delete part.grainAxis;
    return withTooling({...part,holes:part.holes?.map(({fastenerType,...h})=>h)},{toolDiameter,partGap});
  });
  const placementState=[settings,machining,positions];
  if(topFaces.some(part=>part.topFace==='B'))placementState.push(topFaces.map(part=>part.topFace));
  const bytes=new TextEncoder().encode(JSON.stringify(placementState));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function replayEdits(base,edits){
  let next=base;
  for(const edit of edits){
    const part=edit.unplacedId===undefined
      ?next.sheets.find(s=>s.number===edit.sheetNumber)?.placements[edit.placementIndex]?.part
      :next.unplaced.find(row=>row.manualPlacement?.part.id===edit.unplacedId)?.part;
    if(!part||part.id!==edit.id)throw Error('Saved part mismatch');
    next=moveCncPlacement(next,options,{...edit,nearest:false,snapDistance:0}).plan;
  }
  return next;
}
function previewPlacement({part,transform,outline,x,y,rotation},sheet){
  const placeLoop=loop=>placedLoop(loop,transform);
  return withTooling({
    id:part.id,label:part.label,x,y,rotation,rotations:cncAllowedRotations(part,sheet),grainAxis:part.grainAxis,curveTolerance:part.curveTolerance??0,outline,profile:placeLoop(part.profile??part.outline),
    cutouts:(part.cutouts??[]).map(placeLoop),
    topFace:part.topFace,backOperations:part.backOperations,
    holes:(part.holes??[]).map(({center,diameter,depth,side,fastenerType})=>({center:placedPoint(center,transform),diameter,depth,side,fastenerType})),
    grooves:(part.grooves??[]).map(({points,depth,side})=>({points:placeLoop(points),depth,side})),
    bands:(part.bands??[]).map(band=>({...band,points:band.points.map(p=>placedPoint(p,transform))}))
  },part);
}
function previewSheet(sheet,includeToolpaths=true){
  const toolpaths=includeToolpaths&&sheet.placements.length?cncSheetToolpaths(sheet,options):[];
  return {number:sheet.number,material:sheet.material,thickness:sheet.thickness,width:sheet.width,height:sheet.height,
    grainAxis:sheet.grainAxis,stock:sheet.stock,margins:sheet.margins,
    placements:sheet.placements.map(p=>previewPlacement(p,sheet)),
    centerlines:toolpaths.find(group=>group.layer==='CENTERLINE')?.centerlines??[],
    alternateToolpaths:toolpaths.filter(group=>group.layer!=='CENTERLINE')};
}
function unplacedSummary(includeDetachedIssues=false){
  const detached=[],omissions=issues.slice();
  for(const {part,reason,manualPlacement} of plan.unplaced){
    if(manualPlacement)detached.push(withTooling({id:part.id,label:part.label,material:part.material,thickness:part.thickness,
      rotation:manualPlacement.rotation,rotations:part.rotations,grainAxis:part.grainAxis},part));
    if(!manualPlacement||includeDetachedIssues){
      omissions.push({label:part.label,reason:reason??(language==='en'?'Rotated part waiting for placement':'Повёрнутая деталь ожидает размещения')});
    }
  }
  return {detached,issues:omissions};
}

function movePlacement(request){
  const moved=moveCncPlacement(plan,options,request);
  const previous=new Map(plan.sheets.map((sheet,i)=>[sheet,previews[i]]));
  const next=moved.plan.sheets.map(sheet=>previous.get(sheet)??previewSheet(sheet));
  const p=moved.detached?.manualPlacement??moved.changedTarget.placements[moved.selected.placementIndex];
  const {sheetNumber,placementIndex,unplacedId,tooling}=request;
  const edit={id:p.part.id,sheetNumber,placementIndex,unplacedId,targetSheetNumber:moved.selected.sheetNumber,
    x:p.x??request.x,y:p.y??request.y,rotation:p.rotation,...(moved.detached?{detach:true}:{}),...(tooling?{tooling}:{})};
  plan=moved.plan;previews=next;
  return {sheets:previews,...unplacedSummary(),selected:moved.selected,edit,detachedPart:!!moved.detached};
}
function configureTooling({id,toolDiameter,partGap}){
  const sheet=plan.sheets.find(s=>s.placements.some(p=>p.part.id===id));
  if(!sheet)throw Error(language==='en'?'Select a placed part.':'Выберите размещённую деталь.');
  const placementIndex=sheet.placements.findIndex(p=>p.part.id===id),{x,y}=sheet.placements[placementIndex];
  const tooling={toolDiameter,partGap};
  return movePlacement({sheetNumber:sheet.number,placementIndex,x,y,nearest:true,tooling});
}

self.onmessage=async ({data})=>{
  try {
    if(data.type==='calculate'){
      options=data.options;issues=data.issues;language=data.language;
      const bySource=new Map();
      const topFaces=data.parts.map(part=>{
        const key=part.profile??part.outline;
        if(!bySource.has(key))bySource.set(key,prepareCncTopFace(part));
        return withTooling({...bySource.get(key),id:part.id},part);
      });
      plan=nestCncParts(topFaces,options);
      let signature=await layoutSignature(data.parts,plan.sheets,topFaces,options);
      let restored=false;
      if(Array.isArray(data.saved?.edits)){
        if(data.saved.signature===signature){
          try{plan=replayEdits(plan,data.saved.edits);restored=true;}catch{/* Keep the automatic layout if any edit no longer fits. */}
        }else if(data.saved.origin!=='top-left'&&(options.stocks??[]).every(s=>s.allowNewSheets!==false&&!s.stock?.length)){
          const {origin,stocks,...common}=options;
          const legacy=stocks?{stocks:stocks.map(({material,thickness,sheetWidth,sheetHeight})=>({material,thickness,sheetWidth,sheetHeight})),...common}:common;
          const base=nestCncParts(topFaces,legacy);
          const hash=await layoutSignature(data.parts,base.sheets,topFaces,legacy,{legacy:true});
          if(data.saved.signature===hash){
            const configured=options;
            try{options=legacy;plan=replayEdits(base,data.saved.edits);signature=hash;restored=true;}
            catch{options=configured;}
          }
        }
      }
      previews=plan.sheets.map(sheet=>{
        try{return previewSheet(sheet);}
        catch(error){return {...previewSheet(sheet,false),error:error.message};}
      });
      self.postMessage({type:'ready',sheets:previews,...unplacedSummary(),signature,restored,origin:options.origin??'bottom-left'});
    }
    if(data.type==='configureTooling')self.postMessage({type:'configuredTooling',...configureTooling(data)});
    if(data.type==='move')self.postMessage({type:'moved',...movePlacement(data.edit)});
    if(data.type==='download'){
      const files=plan.sheets.filter(sheet=>sheet.placements.length).map(sheet=>({
        name:String(sheet.number).padStart(3,'0')+' - '+documentFileName(sheet.material).slice(0,100)+' - '+sheet.thickness+'mm.dxf',
        blob:new Blob([writeCncSheetDxf(sheet,{...options,orientation:data.orientation})],{type:'application/dxf'})
      }));
      const {issues}=unplacedSummary(true);
      const back=new Map();
      for(const sheet of plan.sheets)for(const {part} of sheet.placements)if(part.backOperations){
        const key=JSON.stringify([sheet.number,part.label,part.topFace,part.backOperations]),row=back.get(key);
        if(row)row.count++;else back.set(key,{sheet:sheet.number,part,count:1});
      }
      for(const {sheet,part,count} of back.values()){
        const face=part.topFace==='B'?'A':'B';
        issues.push({label:part.label+(count>1?' ×'+count:''),reason:language==='en'
          ?'Sheet '+sheet+' · face '+face+' · backside operations in the part drawing: '+part.backOperations
          :'Лист '+sheet+' · пласть '+face+' · обработки на обороте по чертежу детали: '+part.backOperations});
      }
      if(issues.length)files.push({name:language==='en'?'Omissions.txt':'Пропуски.txt',blob:new Blob(['\uFEFF',...issues.map(i=>i.label+' — '+i.reason+'\r\n')])});
      if(data.pdf)files.push(data.pdf);
      self.postMessage({type:'download',blob:await documentArchive(files)});
    }
  }catch(error){
    if(data.type==='configureTooling')self.postMessage({type:'toolingRejected',id:data.id,message:error.message});
    else self.postMessage({type:data.type==='move'?'moveRejected':'error',message:error.message});
  }
};
