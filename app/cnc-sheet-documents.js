import {cncBlankBounds,cncMapLabelData,cncOutlinePoints} from './cnc-sheet-labels.js';
import {cncTurnSheet} from './cnc-dxf-geometry.js';
import {generateSketchcutDocuments} from './document-sketchcut-pages.js';
import {documentLabel} from './document-locale.js';

function orientPlacement(placement,sheet,turned){
  if(!turned)return placement;
  const point=([x,y,...rest])=>[sheet.height-y,x,...rest];
  return {...placement,rotation:(placement.rotation+90)%360,outline:placement.outline.map(point),
    cutouts:placement.cutouts.map(loop=>loop.map(point)),
    holes:placement.holes.map(hole=>({...hole,center:point(hole.center)})),
    grooves:placement.grooves.map(groove=>({...groove,points:groove.points.map(point)})),
    bands:placement.bands.map(band=>({...band,points:band.points.map(point)}))};
}

function bandSide(points,width,height){
  const sides=[['left',0,0],['right',0,width],['bottom',1,0],['top',1,height]];
  return sides.find(([,axis,at])=>points.every(point=>Math.abs(point[axis]-at)<.025))?.[0]??'contour';
}

const area=points=>Math.abs(points.reduce((sum,[x,y],i)=>{
  const [u,v]=points[(i+1)%points.length];
  return sum+x*v-y*u;
},0))/2;

function toPrintPlacement(placement,part,sheet){
  const bounds=cncBlankBounds(placement),{left,bottom,width,height,top}=bounds;
  const local=([x,y])=>[x-left,y-bottom];
  const outline=placement.outline.map(local),cutouts=placement.cutouts.map(loop=>cncOutlinePoints(loop).map(local));
  const edges=placement.bands.map(band=>{
    const points=band.points.map(local);
    return {...band,material:String(band.material??'').trim()||documentLabel('Кромка'),points,side:bandSide(points,width,height)};
  });
  const rectangle=!cutouts.length&&outline.length===4&&outline.every(([x,y])=>
    (x===0||x===width)&&(y===0||y===height));
  const label=rectangle?null:cncMapLabelData(placement,part,sheet,bounds);
  const cncOutline=rectangle?null:{outline,cutouts,label:label&&{...label,x:label.x-left,y:label.y-bottom}};
  return {part,rotation:placement.rotation,x:left,y:sheet.height-top,width,height,edges,cncOutline,cncRectangle:rectangle,
    cncMachining:{topFace:placement.topFace,backOperations:placement.backOperations,
      holes:placement.holes.map(({center,diameter,fastenerType})=>({center:local(center),diameter,fastenerType})),
      grooves:placement.grooves.map(groove=>cncOutlinePoints(groove.points).map(local))},
    cncArea:area(outline)-cutouts.reduce((sum,loop)=>sum+area(loop),0)};
}

export async function cncSheetDocumentPages(sheets,sourceFor,{title,orientation,toolDiameter,stamp={},cutting={},cancelled=()=>false}){
  const groups=new Map(),references=new Map(),pages=[];
  for(const sheet of sheets){
    if(!sheet.placements.length)continue;
    const turned=cncTurnSheet(sheet,orientation),length=turned?sheet.height:sheet.width,width=turned?sheet.width:sheet.height;
    const stock={kind:'sheet',...sheet.stock,length,width,trim:0,kerf:0};
    const view={width:length,height:width},key=JSON.stringify([sheet.material,sheet.thickness]);
    if(!groups.has(key))groups.set(key,{material:sheet.material,thickness:sheet.thickness,sheets:[]});
    const toolDiameters=[...new Set(sheet.placements.map(p=>p.toolDiameter??toolDiameter))].sort((a,b)=>a-b);
    const placed={number:sheet.number,origin:'top-left',stock,toolDiameter,toolDiameters,repeatQuantity:1,cuts:[],leftovers:[],
      placements:sheet.placements.map(p=>toPrintPlacement(orientPlacement(p,sheet,turned),sourceFor(p).part,view))};
    references.set(placed,String(sheet.number).padStart(3,'0'));
    groups.get(key).sheets.push(placed);
  }
  for(const group of groups.values()){
    const printed=await generateSketchcutDocuments({title},group,{
      stamp,includeNativeNotes:false,sheetReferences:references,cancelled,
      cutting:{...cutting,printMaterialSummary:false}
    });
    pages.push(...printed);
  }
  return pages;
}
