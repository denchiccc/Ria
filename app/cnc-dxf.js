import {placedLoop,placedPoint,validateTransform,validatedPath,checkSheetPaths,centerlinesFromPaths,filterCncMachining,cncTurnSheet} from './cnc-dxf-geometry.js';
import {routeCncCuts} from './cnc-route.js';
import {cncMachiningMark} from './cnc-machining-marks.js';
import {cncPartTooling} from './cnc-part-tooling.js';

const positive = n => Number.isFinite(n) && n > 0;
const scalar = n => Number(n.toFixed(9));
const codeSize = n => String(scalar(n)).replace('.', '_');
// Standard DXF colour indices keep the machining layers legible on a white CAM sheet.
const faceColor = side => side === 'B' ? 214 : 94;
const fail = reason => { throw new Error(reason); };

function analyze(sheet,options) {
  const {toolDiameter,clearance=0}=options;
  if (!positive(toolDiameter) || !Number.isFinite(clearance) || clearance<0)
    fail('Укажите положительный диаметр фрезы и допустимый зазор.');
  if (!positive(sheet.width) || !positive(sheet.height) || !positive(sheet.thickness) || !sheet.placements?.length)
    fail('Проверьте размеры листа и размещение деталей.');
  const paths=[],profiles=[],tooling=[],groups=new Map();
  for (const placement of sheet.placements) {
    validateTransform(placement.transform);
    const loop=placedLoop(placement.part.profile??placement.part.outline,placement.transform);
    const partTool=cncPartTooling(placement.part,options),path=validatedPath(loop);
    profiles.push(loop);
    paths.push(path);
    tooling.push(partTool);
    if(!groups.has(partTool.diameter))groups.set(partTool.diameter,[]);
    groups.get(partTool.diameter).push(path);
  }
  checkSheetPaths(paths,sheet.width,sheet.height,tooling);
  const toolpaths=Array.from(groups,([diameter,group])=>({
    layer:diameter===toolDiameter?'CENTERLINE':'TOOL_'+codeSize(diameter)+'_CENTER',
    diameter,
    centerlines:centerlinesFromPaths(group,diameter,paths)
  }));
  return {profiles,toolpaths};
}

// All coordinates are already compensated for an on-line toolpath in CAM.
export function cncSheetToolpaths(sheet,options={}) {
  return analyze(sheet,options).toolpaths;
}

export function cncSheetCenterlines(sheet,options={}) {
  return cncSheetToolpaths(sheet,options).find(group=>group.layer==='CENTERLINE')?.centerlines??[];
}

export function writeCncSheetDxf(sheet,options={}) {
  const {profiles,toolpaths}=analyze(sheet,options);
  const {width,height,thickness}=sheet;
  const turnSheet=cncTurnSheet(sheet,options.orientation);
  const dxfWidth=turnSheet?height:width, dxfHeight=turnSheet?width:height;
  const names=new Map([['0',7]]), entities=[], tables=[], blocks=[];
  const add=(out,...pairs)=>out.push(...pairs);
  // DXF uses Cartesian Y up. Move the oriented stock's upper-left corner
  // to (0,0) so the sheet extends toward negative Y without mirroring arcs.
  const vertex=(x,y)=>add(entities,10,scalar(turnSheet?height-y:x),20,scalar((turnSheet?x:y)-dxfHeight));
  let handle=0x30;
  const id=()=> (handle++).toString(16).toUpperCase();
  const entity=(type,layer,color,subclass,operation)=>{
    names.set(layer,color);
    add(entities,0,type,5,id(),330,'1F',100,'AcDbEntity',8,layer);
    if(operation){
      const {color:rgb,aci}=cncMachiningMark(operation);
      add(entities,62,aci,420,Number.parseInt(rgb.slice(1),16));
    }
    add(entities,100,subclass);
  };
  const polyline=(layer,color,loop,closed=true,operation)=>{
    entity('LWPOLYLINE',layer,color,'AcDbPolyline',operation);
    add(entities,90,loop.length,70,closed?1:0);
    for (const [x,y,bulge] of loop) {
      vertex(x,y);
      if(bulge)add(entities,42,scalar(bulge));
    }
  };
  const layerThickness=codeSize(thickness);
  const stock=[[0,height],[0,0],[width,0],[width,height]];
  if(turnSheet)stock.unshift(stock.pop());
  polyline('S_'+layerThickness,8,stock);
  for (const [i,{part,transform}] of sheet.placements.entries()) {
    const {warnings}=filterCncMachining(part);
    if(warnings.length)fail(warnings[0]);
    polyline('FK_'+layerThickness,7,profiles[i]);
    for(const cutout of part.cutouts??[]){
      const loop=placedLoop(cutout,transform);
      validatedPath(loop);
      polyline('IK_'+layerThickness,34,loop);
    }
    for(const h of part.holes??[]) {
      if(!Array.isArray(h.center)||h.center.length!==2||!h.center.every(Number.isFinite)||!positive(h.diameter)||!positive(h.depth)||!['A','B'].includes(h.side))
        fail('Отверстие без подтверждённой пласти, глубины, центра или диаметра.');
      const [x,y]=placedPoint(h.center,transform);
      const layer=(h.side==='B'?'B_Z_':'Z_')+codeSize(h.diameter)+'_'+scalar(h.depth);
      entity('CIRCLE',layer,faceColor(h.side),'AcDbCircle',part.topFace?(h.fastenerType??'hole'):undefined);
      vertex(x,y);
      add(entities,30,0,40,scalar(h.diameter/2));
    }
    for (const g of part.grooves??[]) {
      if (!['A','B'].includes(g.side)||!positive(g.depth))fail('Паз без подтверждённой пласти или глубины.');
      const loop=placedLoop(g.points,transform);
      validatedPath(loop);
      polyline((g.side==='B'?'B_G_':'G_')+scalar(g.depth),faceColor(g.side),loop,true,part.topFace?'groove':undefined);
    }
  }
  for(const {layer,centerlines} of toolpaths){
    for(const route of routeCncCuts(centerlines,stock[0])){
      const points=route.map(e=>[...e.start,e.kind==='arc'?Math.tan(e.sweep/4):0]);
      const end=route.at(-1).end,start=points[0];
      const closed=Math.hypot(end[0]-start[0],end[1]-start[1])<=1e-6;
      if(!closed)points.push(end);
      polyline(layer,layer==='CENTERLINE'?1:6,points,closed);
    }
  }

  // Fixed handles below 0x30 are reserved for symbol tables and model/paper spaces.
  const table=(name,h,count)=>add(tables,0,'TABLE',2,name,5,h,330,'0',100,'AcDbSymbolTable',70,count);
  table('LTYPE','5',3);
  for(const name of ['BYBLOCK','BYLAYER','CONTINUOUS']){
    add(tables,0,'LTYPE',5,id(),330,'5',100,'AcDbSymbolTableRecord',100,'AcDbLinetypeTableRecord',
      2,name,70,0,3,name==='CONTINUOUS'?'Solid line':'',72,65,73,0,40,0);
  }
  add(tables,0,'ENDTAB');
  table('LAYER','2',names.size);
  for(const [name,color] of names)add(tables,0,'LAYER',5,id(),330,'2',100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',
    2,name,70,0,62,color,6,'CONTINUOUS');
  add(tables,0,'ENDTAB');
  table('BLOCK_RECORD','1',2);
  for(const [h,name] of [['1F','*Model_Space'],['1B','*Paper_Space']]){
    add(tables,0,'BLOCK_RECORD',5,h,330,'1',100,'AcDbSymbolTableRecord',100,'AcDbBlockTableRecord',2,name);
    add(blocks,0,'BLOCK',5,id(),330,h,100,'AcDbEntity',8,'0',100,'AcDbBlockBegin',2,name,70,0,10,0,20,0,30,0,3,name,1,'',
      0,'ENDBLK',5,id(),330,h,100,'AcDbEntity',8,'0',100,'AcDbBlockEnd');
  }
  add(tables,0,'ENDTAB');
  const header=[9,'$ACADVER',1,'AC1015',9,'$HANDSEED',5,id(),9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,
    9,'$INSBASE',10,0,20,0,30,0,9,'$LIMMIN',10,0,20,-dxfHeight,9,'$LIMMAX',10,dxfWidth,20,0];
  const section=(name,content)=>'0\r\nSECTION\r\n2\r\n'+name+'\r\n'+content.join('\r\n')+'\r\n0\r\nENDSEC\r\n';
  return section('HEADER',header)+section('TABLES',tables)+section('BLOCKS',blocks)+section('ENTITIES',entities)+'0\r\nEOF\r\n';
}
