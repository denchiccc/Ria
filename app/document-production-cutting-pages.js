import {documentLabel} from './document-locale.js';
import {DocumentPages} from './document-pages.js';
import {cuttingEdges,cuttingPartNumber,cuttingPlanMetrics,cuttingSheetGrainLabel} from './document-cutting-data.js';
import {cuttingEdgeMarks} from './document-cutting-marks.js';
import {cuttingGroovePaths,drawCuttingGrooves,cuttingMachiningKind,CUTTING_GROOVE_KEY,drawCuttingGrooveKey} from './document-cutting-contours.js';
import {productionPanelKey} from './part-identity.js';
import {productionPositions} from './document-production-order-data.js';
import {cuttingGrainLabels} from './document-supplement-pages.js';
import {mm} from './drawing-svg.js';
import {appendNativeNotePages} from './document-native-notes.js';
import {cuttingGrooveCallouts,cuttingGrooveLabelObstacles,drawCuttingGrooveCallouts} from './document-cutting-groove-labels.js';
import {appendCuttingGrooveNotes} from './document-cutting-groove-notes.js';
import {cuttingOriginOnRight,cuttingTopX} from './document-cutting-orientation.js';

const PAPER_A4={width:841.92,height:595.32},PAPER_A3={width:1190.55,height:841.89};
const MARGIN=12,GUTTER=12,FONT=9.240375,ROW=15.72,DETAIL_FONT=8;
const PARTIAL_NOTE='* Кромка на части стороны. Участок отмечен чёрной линией внутри детали.';
const BLACK='#000000',RED='#ff0000',BLUE='#0000ff',THIN=.24,HEAVY=.84;
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
// Liberation Sans widths (the existing PDF font), so centring and wrapping use
// physical text widths without loading a second font asset while laying out.
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя';
const advances=[.667,.667,.7222,.7222,.667,.6108,.7778,.7222,.2778,.5,.667,.5562,.833,.7222,.7778,.667,.7778,.7222,.667,.6108,.7222,.667,.9438,.667,.667,.6108,.5562,.5562,.5,.5562,.5562,.2778,.5562,.5562,.2222,.2222,.5,.2222,.833,.5562,.5562,.5562,.5562,.333,.5,.2778,.5562,.5,.7222,.5,.5,.5,.667,.6563,.667,.5415,.6772,.667,.6675,.9233,.604,.7188,.7188,.5825,.6563,.833,.7222,.7778,.7188,.667,.7222,.6108,.6353,.7603,.667,.7397,.6665,.9165,.9375,.7915,.8853,.6563,.7188,1.0103,.7222,.5562,.5728,.5313,.3647,.5835,.5562,.5562,.6689,.4585,.5586,.5586,.4375,.5835,.6875,.5522,.5562,.5415,.5562,.5,.458,.5,.8228,.5,.5728,.521,.8022,.8228,.625,.7188,.521,.5103,.75,.5415];
const widths=Object.fromEntries([...letters].map((letter,i)=>[letter,advances[i]]));
Object.assign(widths,{' ': .2778,'№':1.0728,',':.2778,'.':.2778,'-':.333,'—':1,'–':.5562,'(': .333,')':.333,'=':.584,'/':.2778,'×':.584,'°':.3999,':':.2778,'%':.8892});
const textWidth=(value,size=FONT)=>[...String(value)].reduce((sum,c)=>sum+(widths[c]??(/\d/u.test(c)?.5562:.65))*size,0);
function wrap(value,width,size=FONT){
  const lines=[];let line='';
  for(const word of clean(value).split(' ')){
    if(line&&textWidth(line+word,size)>width){lines.push(line);line='';}
    for(const c of word){if(line&&textWidth(line+c,size)>width){lines.push(line);line='';}line+=c;}
    line+=' ';
  }
  if(line.trim()||!lines.length)lines.push(line.trim());return lines.map(line=>line.trimEnd());
}
function text(book,value,x,y,{size=FONT,align='left',angle=0,kind,bold=false,color=BLACK,...metadata}={}){
  const length=textWidth(value,size),shift=align==='center'?length/2:align==='right'?length:0;
  const radians=angle*Math.PI/180;
  book.text(value,x-shift*Math.cos(radians),y+shift*Math.sin(radians),size,bold,color,{angle});
  Object.assign(book.current.items.at(-1),metadata,kind?{annotationKind:kind}:{});
}
function border(book,x,y,w,h,color=BLACK,width=THIN){
  book.line(x,y,x+w,y,color,width);book.line(x+w,y,x+w,y+h,color,width);
  book.line(x+w,y+h,x,y+h,color,width);book.line(x,y+h,x,y,color,width);
}
function rowsFor(sheet){
  const grouped=new Map(),grainLabels=cuttingGrainLabels(sheet.placements);
  for(const [index,placement]of sheet.placements.entries()){
    const identity=productionPanelKey(placement.part),key=JSON.stringify([identity||index,placement.width,placement.height,placement.rotation,placement.grainGroup?.id,placement.grainGroup?.index]);
    if(!grouped.has(key))grouped.set(key,{placement,numbers:[],names:[],modules:new Set(),quantity:0});
    const row=grouped.get(key);row.numbers.push(cuttingPartNumber(placement.part));row.names.push(clean(placement.part.name));row.quantity++;
    const moduleNumber=clean(placement.part.module?.number||placement.part.moduleNumber);
    if(moduleNumber)row.modules.add(moduleNumber);
  }
  return [...grouped.values()].map(row=>{
    const p=row.placement,bands=p.edges??cuttingEdges(p.part,p.rotation).edges;
    const edge=side=>[...new Set(bands.filter(band=>band.side===side).map(b=>{
      const source=p.part.drawing?.butts?.[Number(b.label?.slice(2))-1],width=source?.width;
      return (Number.isFinite(b.thickness)?mm(b.thickness)+(Number.isFinite(width)&&width>0?documentLabel('х')+mm(width):documentLabel('мм')):'Кр')+(b.partial?'*':'');
    }))].join('/');
    const names=[...new Set(row.names.filter(Boolean))].join(' / '),position=productionPositions(row.numbers);
    // Length/width follow the horizontal/vertical sides in THIS placement, just
    // as on the reference map. Rotation never sorts them or mirrors band sides.
    const grainGroup=grainLabels.get(p);
    row.cells=[position+(names?' ('+names+')':'')+(grainGroup?' · '+grainGroup:''),mm(p.width),mm(p.height),edge('bottom'),edge('top'),edge('left'),edge('right'),String(row.quantity)+(p.rotation?' ('+p.rotation+'°)':'')];
    row.grooves=[...new Set((p.part.drawing?.grooves||[]).map(groove=>clean(groove.name)||(cuttingMachiningKind(groove,p.part.drawing.dimensions?.[2])==='cutout'?documentLabel('Вырез'):documentLabel('Паз'))+(Number.isFinite(groove.width)&&Number.isFinite(groove.depth)?' '+mm(groove.width)+'×'+mm(groove.depth)+documentLabel(' мм'):'')))].join('; ');
    row.requiresContour=p.rectangularEnvelope===true;
    return row;
  });
}
function tableLayout(rows,width){
  const columns=[width-120,39,45,36],headers=[documentLabel('Поз. / деталь'),documentLabel('Длина'),documentLabel('Ширина'),documentLabel('Кол-во')];
  const measured=rows.map(row=>{
    const lines=wrap(row.cells[0],columns[0]-7.2);
    const edges=row.cells.slice(3,7).map((edge,i)=>edge?['L1','L2','W1','W2'][i]+' '+edge:'').filter(Boolean).join(' · ');
    const details=[row.modules.size?documentLabel('Мод. ')+[...row.modules].join(', '):'',edges?documentLabel('Кромка ')+edges:'',
      row.grooves,row.requiresContour?documentLabel('Фигурный контур · по чертежу детали'):''].filter(Boolean).flatMap(value=>wrap(value,width-7.2,DETAIL_FONT));
    return {...row,lines,details,height:Math.max(ROW,lines.length*11.5+details.length*10+4.22)};
  });
  const partial=rows.some(row=>row.cells.slice(3,7).some(cell=>cell.includes('*')));
  return {columns,headers,rows:measured,width,partialLines:partial?wrap(documentLabel(PARTIAL_NOTE),width-6,DETAIL_FONT):[]};
}

function headerLayout(report,group,stock,stamp,paper,sheet,count,repeat){
  const width=paper.width-MARGIN*2,rightWidth=178,leftWidth=width-rightWidth;
  const material=clean(group.material);
  const article=clean(group.article||group.code);
  const identity=[material,Number.isFinite(group.thickness)?documentLabel('Толщина ')+mm(group.thickness)+documentLabel(' мм'):'',
    article&&article!==material?documentLabel('Арт. ')+article:''].filter(Boolean).join(' · ');
  const trim=stock.trimSides??stock.trim;
  const trimText=trim&&typeof trim==='object'
    ?[trim.top,trim.right,trim.bottom,trim.left].map(value=>mm(value??0)).join(' / ')+documentLabel(' мм (верх / право / низ / лево)')
    :mm(Number.isFinite(trim)?trim:0)+documentLabel(' мм');
  const finite=Number.isSafeInteger(stock.quantity);
  const sourceType=stock.kind==='remnant'?documentLabel('Остаток'):finite?documentLabel('Лист в наличии'):documentLabel('Лист');
  const instance=stock.quantity>1&&sheet.stockInstance?sheet.stockInstance+'/'+stock.quantity:'';
  const source=[sourceType,(stock.kind==='remnant'||finite)?clean(stock.id):'',instance].filter(Boolean).join(' ');
  const stockInfo=[source+' '+mm(stock.length)+' × '+mm(stock.width)+documentLabel(' мм'),
    Number.isFinite(stock.kerf)?documentLabel('Пропил ')+mm(stock.kerf)+documentLabel(' мм'):'',documentLabel('Подрезка ')+trimText,
    cuttingSheetGrainLabel(sheet,stock),
    documentLabel('Отсчёт справа сверху')].filter(Boolean).join(' · ');
  const revision=clean(stamp.revision||report.revision);
  const project=[clean(stamp.product||report.title),revision?documentLabel('Ред. ')+revision:''].filter(Boolean).join(' · ');
  const left=[...wrap(identity,leftWidth-18,12).map(value=>({value,size:12,bold:true})),
    ...wrap(stockInfo,leftWidth-18).map(value=>({value,size:FONT}))];
  const date=clean(stamp.dateText||stamp.date)||new Date().toLocaleDateString('ru-RU');
  const right=[documentLabel('Карта ')+sheet.number+(count?documentLabel(' из ')+count:'')+' · '+repeat+documentLabel(' шт.'),documentLabel('Заказ ')+(clean(stamp.order)||'—'),documentLabel('Дата ')+date,project].filter(Boolean)
    .flatMap(value=>wrap(value,rightWidth-18));
  const height=Math.max(left.reduce((sum,row)=>sum+row.size+3,0),right.length*12)+12;
  return {width,leftWidth,left,right,height};
}
function header(book,layout,y){
  book.rect(MARGIN,y,layout.width,layout.height,'#f8faf8','#35443c');
  book.line(MARGIN+layout.leftWidth,y,MARGIN+layout.leftWidth,y+layout.height,'#aebbb3',.5);
  let baseline=y+4;
  for(const {value,size,bold} of layout.left){
    baseline+=size+3;
    text(book,value,MARGIN+9,baseline,{size,bold,kind:'cutting-header'});
  }
  for(const [index,value] of layout.right.entries()){
    text(book,value,MARGIN+layout.leftWidth+9,y+15+index*12,{bold:index===0,kind:'cutting-header'});
  }
  return {x:MARGIN,y,w:layout.width,h:layout.height};
}
function hatch(book,r,color,cross=false,spacing=14.82){
  if(!(r.w>0&&r.h>0))return;
  for(let distance=-r.h;distance<r.w;distance+=spacing){
    const x1=r.x+Math.max(0,distance),y1=r.y+r.h-Math.max(0,-distance);
    const length=Math.min(r.x+r.w-x1,y1-r.y);
    if(length>0)book.line(x1,y1,x1+length,y1-length,color,THIN);
    if(cross&&length>0)book.line(x1,r.y+r.h-(y1-r.y),x1+length,r.y+r.h-(y1-length-r.y),color,THIN);
  }
}
function rectangle(book,r){book.rect(r.x,r.y,r.w,r.h,'#ffffff','#ffffff');}
function labelRectangle(book,r,{label,width,height,partNumber,grain,verticalLabel}={}){
  // Reserve the bottom/right strips before fitting the position. Independently
  // centred labels used to collide with a side size on small real rectangles.
  const inset=Math.min(3,Math.max(.75,Math.min(r.w,r.h)*.1)),gap=2,band=FONT*1.21+gap,inner={x:r.x+inset,y:r.y+inset,w:r.w-inset*2,h:r.h-inset*2},preferred=verticalLabel??r.h>r.w*1.25;
  const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  const centred=(value,area,size,angle=0)=>{
    const length=textWidth(value,size),vertical=angle===90,cx=area.x+area.w/2,cy=area.y+area.h/2;
    const w=vertical?size*1.21:length,h=vertical?length:size*1.21;
    return {value,size,angle,x:cx+(vertical?size*.325:0),y:cy+(vertical?0:size*.325),bounds:{left:cx-w/2,right:cx+w/2,top:cy-h/2,bottom:cy+h/2}};
  };
  const fits=(entry,area)=>entry.bounds.left>=area.x-.001&&entry.bounds.right<=area.x+area.w+.001&&entry.bounds.top>=area.y-.001&&entry.bounds.bottom<=area.y+area.h+.001;
  const fitLabel=area=>{
    for(const value of partNumber?[label,partNumber]:[label]){
      const choices=[preferred?90:0,preferred?0:90].map(angle=>{
        const vertical=angle===90,size=Math.min(FONT,(vertical?area.h:area.w)/Math.max(textWidth(value,1),1),(vertical?area.w:area.h)/1.21);
        return centred(value,area,size,angle);
      }).filter(entry=>entry.size>=7&&fits(entry,area)).sort((a,b)=>b.size-a.size);
      if(choices.length)return choices[0];
    }
    return null;
  };
  let layout;
  for(const [showWidth,showHeight]of [[true,true],[true,false],[false,true],[false,false]]){
    const area={...inner,w:inner.w-(showHeight?band:0),h:inner.h-(showWidth?band:0)};
    if(area.w<=0||area.h<=0)continue;
    const position=fitLabel(area);if(!position)continue;
    const dimensions=[];
    if(showWidth)dimensions.push({...centred(mm(width),{x:inner.x,y:inner.y+inner.h-FONT*1.21,w:inner.w,h:FONT*1.21},FONT),side:'horizontal',dimension:width});
    if(showHeight)dimensions.push({...centred(mm(height),{x:inner.x+inner.w-FONT*1.21,y:inner.y,w:FONT*1.21,h:inner.h},FONT,90),side:'vertical',dimension:height});
    if(dimensions.some(entry=>!fits(entry,inner)||overlap(entry.bounds,position.bounds))||dimensions.length===2&&overlap(dimensions[0].bounds,dimensions[1].bounds))continue;
    layout={area,position,dimensions};break;
  }
  // A position takes priority over sizes that already have a complete table.
  // A tiny reusable offcut keeps its hatch instead of overlapping neighbours.
  if(!layout)return;
  const emit=(entry,metadata)=>text(book,entry.value,entry.x,entry.y,{size:entry.size,align:'center',angle:entry.angle,partNumber,...metadata});
  emit(layout.position,{kind:partNumber?'cutting-part-position':'cutting-offcut-label'});
  for(const entry of layout.dimensions)emit(entry,{kind:'cutting-side-dimension',dimensionSide:entry.side,dimension:entry.dimension});
  if(grain&&r.w>60&&r.h>55){
    const {area,position,dimensions}=layout,length=18,halfW=grain==='x'?9:1.8,halfH=grain==='x'?1.8:9,cx=area.x+area.w/2;
    const centre=[area.y+area.h/2+16,area.y+halfH,area.y+area.h-halfH].map(y=>({x:cx,y,bounds:{left:cx-halfW,right:cx+halfW,top:y-halfH,bottom:y+halfH}})).find(entry=>fits(entry,area)&&![position,...dimensions].some(label=>overlap(entry.bounds,label.bounds)));
    if(!centre)return;
    const {x,y}=centre;
    const arrowStart=book.current.items.length;
    if(grain==='x'){book.line(x-length/2,y,x+length/2,y,BLACK,THIN);book.line(x+length/2,y,x+length/2-3,y-1.8,BLACK,THIN);book.line(x+length/2,y,x+length/2-3,y+1.8,BLACK,THIN);}
    else{book.line(x,y+length/2,x,y-length/2,BLACK,THIN);book.line(x,y-length/2,x-1.8,y-length/2+3,BLACK,THIN);book.line(x,y-length/2,x+1.8,y-length/2+3,BLACK,THIN);}
    for(const item of book.current.items.slice(arrowStart))item.annotationKind='cutting-grain-arrow';
  }
}
function drawMap(book,stock,sheet,{x,y,w,h,numberCuts=false}){
  const scale=Math.min(w/stock.length,h/stock.width),map={x,y,w:stock.length*scale,h:stock.width*scale};
  const mapX=(value,width=0)=>x+cuttingTopX(sheet.origin,stock.length,value,width)*scale;
  const point=(a,b)=>[mapX(a),y+b*scale];
  const region=r=>({x:mapX(r.x,r.width),y:y+r.y*scale,w:r.width*scale,h:r.height*scale});
  rectangle(book,map);
  // Stock trim stays white, as in the supplied cards. Only a rectangle explicitly
  // classified as scrap gets the red cross-hatch; an unclassified reusable
  // remainder must not be labelled as waste merely because it is narrow.
  for(const leftover of sheet.leftovers||[])hatch(book,region(leftover),leftover.scrap===true?RED:BLUE,leftover.scrap===true,leftover.scrap===true?4.56:14.82);
  const grooveEntries=[];
  for(const [partOccurrence,placement] of sheet.placements.entries()){
    const r=region(placement);rectangle(book,r);
    const grooves=cuttingGroovePaths(placement,{x:r.x,y:r.y,scale});
    const display=drawCuttingGrooves(book,grooves,{partNumber:cuttingPartNumber(placement.part)});
    border(book,r.x,r.y,r.w,r.h,RED,THIN);
    if(display.length)grooveEntries.push({paths:display,rect:r,partNumber:cuttingPartNumber(placement.part),partOccurrence:partOccurrence+1,partName:placement.part.name,blankWidth:placement.width,blankHeight:placement.height,locationText:(r.y<y+map.h/2?documentLabel('Вверху'):documentLabel('Внизу'))+(r.x<x+map.w/2?documentLabel(' слева на карте'):documentLabel(' справа на карте'))});
    if(grooves.length)(book.current.productionCuttingGrooveMarks??=[]).push({partNumber:cuttingPartNumber(placement.part),paths:grooves});
    const edges=Array.isArray(placement.edges)?placement.edges:cuttingEdges(placement.part,placement.rotation).edges;
    const labelStart=book.current.items.length;
    labelRectangle(book,r,{label:'№'+cuttingPartNumber(placement.part),width:placement.width,height:placement.height,partNumber:cuttingPartNumber(placement.part),
      grain:placement.grain?.known?placement.grain.sheetAxis:null});
    const labels=book.current.items.splice(labelStart);
    const labelBounds=grooves.length?cuttingGrooveLabelObstacles(labels.filter(item=>item.kind==='text')):[];
    const marks=cuttingEdgeMarks({...placement,edges},{x:r.x,y:r.y,scale,grooves,labelBounds});
    for(const mark of marks)for(let i=1;i<mark.points.length;i++)book.line(...mark.points[i-1],...mark.points[i],mark.color,mark.lineWidth);
    book.current.items.push(...labels);
    if(marks.length)(book.current.productionCuttingEdgeMarks??=[]).push({partNumber:cuttingPartNumber(placement.part),marks});
  }
  // A cut lies exactly on the retained blank's boundary. Painting it before
  // the white blank and its red outline hid whole horizontal strip cuts,
  // leaving only isolated transverse segments visible on the finished map.
  const first=firstWorkingCut(sheet),sawLines=[];
  for(const cut of sheet.cuts||[]){
    if(![cut.at,cut.from,cut.to].every(Number.isFinite))continue;
    const a=cut.axis==='x'?point(cut.at,cut.from):point(cut.from,cut.at),b=cut.axis==='x'?point(cut.at,cut.to):point(cut.to,cut.at);
    book.line(...a,...b,BLACK,cut===first ? .55 : THIN,true);
    const line=Object.assign(book.current.items.at(-1),{annotationKind:'cutting-saw-line',cutSequence:cut.sequence,cutAxis:cut.axis,firstWorkingCut:cut===first});
    sawLines.push(line);
  }
  for(const leftover of sheet.leftovers||[]){
    const r=region(leftover),id=clean(leftover.stockId||leftover.id);
    if(leftover.scrap!==true&&r.w>7&&r.h>7)labelRectangle(book,r,{
      label:id?documentLabel('Ост. ')+id:documentLabel('Остаток'),width:leftover.width,height:leftover.height,verticalLabel:r.h>r.w});
  }
  border(book,map.x,map.y,map.w,map.h,BLACK,HEAVY);
  if(map.w>2.16&&map.h>2.16)border(book,map.x+1.08,map.y+1.08,map.w-2.16,map.h-2.16,BLACK,THIN);
  // A small origin marker follows the actual planner datum. It is deliberately
  // not a mirrored part coordinate system or a printed robot-style XY table.
  const direction=cuttingOriginOnRight(sheet.origin)?-1:1;
  const ox=mapX(0)+.8*direction,oy=y+.8;
  book.line(ox,oy,ox+23*direction,oy,BLACK,THIN);book.line(ox+23*direction,oy,ox+20*direction,oy+1.1,BLACK,THIN);
  book.line(ox,oy,ox,oy+23,BLACK,THIN);book.line(ox,oy+23,ox+1.1*direction,oy+20,BLACK,THIN);
  text(book,'0',ox+(direction<0?-4:2),oy+5,{size:4.5601725,kind:'cutting-origin'});
  const callouts=cuttingGrooveCallouts(grooveEntries,{obstacles:cuttingGrooveLabelObstacles(book.current.items.filter(item=>item.kind==='text'||item.annotationKind==='cutting-grain-arrow')),fontSize:7.5});
  drawCuttingGrooveCallouts(book,callouts);book.current.cuttingGrooveCallouts=callouts;
  if(numberCuts)drawCutNumbers(book,map,sawLines,grooveEntries);
  book.current.productionCuttingMapBounds={...map,scale};return map;
}
function drawCutNumbers(book,map,sawLines,grooves){
  const size=7,obstacles=book.current.items.filter(item=>item.kind==='text'||['cutting-grain-arrow','cutting-groove-leader'].includes(item.annotationKind));
  const boxes=obstacles.flatMap(item=>item.kind==='text'?cuttingGrooveLabelObstacles([item],{
    padding:2,measureText:(value,size)=>textWidth(value,size)*(item.bold?1.15:1.05)
  }):[]);
  const pathSegments=grooves.flatMap(entry=>entry.paths.flatMap(path=>{
    const points=path.closed?[...path.points,path.points[0]]:path.points;
    return points.slice(1).map((b,i)=>[points[i],b]);
  }));
  const bandSegments=(book.current.productionCuttingEdgeMarks||[]).flatMap(entry=>entry.marks.flatMap(mark=>mark.points.slice(1).map((b,i)=>[mark.points[i],b])));
  const segments=[...obstacles.filter(item=>item.kind==='line').map(item=>[[item.x1,item.y1],[item.x2,item.y2]]),...pathSegments,...bandSegments];
  const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  for(const line of sawLines){
    if(!Number.isSafeInteger(line.cutSequence))continue;
    const horizontal=line.cutAxis==='y',span=horizontal?Math.abs(line.x2-line.x1):Math.abs(line.y2-line.y1);
    const label='Р'+line.cutSequence,w=textWidth(label,size)*1.12;
    if(span<Math.max(18,w+4))continue;
    for(const [fraction,side] of [[.5,1],[.5,-1],[.25,1],[.25,-1],[.75,1],[.75,-1]]){
      const a=line.x1+(line.x2-line.x1)*fraction,b=line.y1+(line.y2-line.y1)*fraction;
      const cx=horizontal?a:a+side*(w/2+3),cy=horizontal?b+side*(size/2+6):b;
      const box={left:cx-w/2-2,right:cx+w/2+2,top:cy-size*.605-2,bottom:cy+size*.605+2};
      if(box.left<map.x||box.right>map.x+map.w||box.top<map.y||box.bottom>map.y+map.h||boxes.some(other=>overlaps(box,other)))continue;
      if(segments.some(([a,b])=>overlaps(box,{left:Math.min(a[0],b[0])-.6,right:Math.max(a[0],b[0])+.6,top:Math.min(a[1],b[1])-.6,bottom:Math.max(a[1],b[1])+.6})))continue;
      text(book,label,cx,cy+size*.325,{size,align:'center',bold:true,kind:'cutting-saw-number',cutSequence:line.cutSequence});
      boxes.push(box);
      break;
    }
  }
}
const firstWorkingCut=sheet=>(sheet.cuts||[]).find(cut=>!cut.stage?.startsWith('trim-'));
function metrics(book,stock,sheet,repeat,x,y,width){
  const calculated=cuttingPlanMetrics([sheet]),first=firstWorkingCut(sheet);
  const area=sheet.placements.reduce((sum,p)=>sum+p.width*p.height,0),utilization=area/(stock.length*stock.width)*100;
  const format=value=>value.toFixed(2).replace('.',',');
  const lines=[
    documentLabel('Деталей ')+sheet.placements.length+documentLabel(' · Площадь заготовок ')+format(area/1e6)+documentLabel(' м² · КИМ ')+utilization.toFixed(1).replace('.',',')+'%',
    documentLabel('Резов ')+calculated.cuts+documentLabel(' · Длина резов ')+format(calculated.cutLength/1000)+documentLabel(' м · Смены направления ')+calculated.directionChanges,
    first?documentLabel('Первый рабочий рез №')+first.sequence+' · '+(first.axis==='y'?documentLabel('вдоль длины'):documentLabel('вдоль ширины'))+' · '+mm(first.at)+documentLabel(' мм от начала отсчёта · жирный пунктир'):''
  ].filter(Boolean).flatMap(value=>wrap(value,width,DETAIL_FONT));
  lines.forEach((value,index)=>text(book,value,x,y+9+index*11,{size:DETAIL_FONT,kind:'cutting-metrics'}));
  book.current.productionCuttingMetrics={...calculated,utilization,repeatQuantity:repeat};
}
function table(book,layout,rows,x,y,{total,continued=false}={}){
  const top=y,xs=[x];
  for(const width of layout.columns)xs.push(xs.at(-1)+width);
  book.rect(x,y,layout.width,ROW,'#f2f5f2','none');
  for(const [i,title] of layout.headers.entries())text(book,title,(xs[i]+xs[i+1])/2,y+11.16,{align:'center',bold:true});
  y+=ROW;
  book.line(x,y,x+layout.width,y,BLACK,HEAVY);
  for(const row of rows){
    row.lines.forEach((line,k)=>text(book,line,x+3.6,y+11.16+k*11.5,{kind:'cutting-table-cell',column:0,sourceNumbers:row.numbers}));
    const quantity=row.cells[7].split(' ')[0];
    for(const [i,value] of [row.cells[1],row.cells[2],quantity].entries()){
      text(book,value,(xs[i+1]+xs[i+2])/2,y+11.16,{align:'center',kind:'cutting-table-cell',column:i+1,sourceNumbers:row.numbers});
    }
    for(const divider of xs.slice(1,-1))book.line(divider,y,divider,y+row.lines.length*11.5+3,BLACK,THIN);
    row.details.forEach((line,k)=>text(book,line,x+3.6,y+row.lines.length*11.5+10+k*10,{size:DETAIL_FONT,kind:'cutting-table-detail',sourceNumbers:row.numbers}));
    y+=row.height;
    book.line(x,y,x+layout.width,y,BLACK,THIN);
  }
  if(total!==undefined){
    text(book,documentLabel('Итого на карте'),x+3.6,y+11.16,{bold:true});
    text(book,total,(xs[3]+xs[4])/2,y+11.16,{align:'center',bold:true});
    y+=ROW;
  }
  border(book,x,top,layout.width,y-top,BLACK,HEAVY);
  if(continued)text(book,documentLabel('Детали карты — на листах продолжения'),x,y+12,{size:DETAIL_FONT});
  layout.partialLines.forEach((line,index)=>text(book,line,x,y+(continued?23:12)+index*11,{size:DETAIL_FONT,kind:'cutting-edge-legend'}));
  book.current.productionCuttingTableBounds={x,y:top,w:layout.width,h:y-top,columns:layout.columns};
  book.current.productionCuttingRows=rows.map(row=>row.grooves?[...row.cells,row.grooves]:row.cells);
}
function newPage(book,group,sheet,paper,continuation=''){
  const title=group.material+documentLabel(' · карта ')+sheet.number+(continuation?' · '+continuation:'');
  const page={title,section:'production-cutting',...paper,items:[],cuttingOrigin:sheet.origin??'top-right',productionCuttingSheet:sheet,productionCuttingMaterial:group.material,
    productionCuttingContinuation:!!continuation,productionCuttingRows:[],productionCuttingTemplate:'production-landscape'};
  book.pages.push(page);book.current=page;return page;
}

function rowEnd(layout,from,available){
  const room=available-ROW-12-layout.partialLines.length*11;
  let end=from,used=0;
  while(end<layout.rows.length){
    const row=layout.rows[end],footer=end+1===layout.rows.length?ROW:0;
    if(used+row.height+footer>room)break;
    used+=row.height;end++;
  }
  return end;
}

function grayscale(page){
  const color=value=>{
    if(typeof value!=='string'||!/^#[0-9a-f]{6}$/i.test(value))return value;
    const rgb=[1,3,5].map(start=>parseInt(value.slice(start,start+2),16));
    const grey=Math.round(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722).toString(16).padStart(2,'0');
    return '#'+grey.repeat(3);
  };
  for(const item of page.items)for(const field of ['color','fill','stroke']){
    if(Object.hasOwn(item,field))item[field]=color(item[field]);
  }
}

export async function generateProductionCuttingDocuments(report,group,{stamp={},onProgress=()=>{},cancelled=()=>false,drawingStyle,includeNativeNotes=true,module='all',cutting={},cuttingPlan}={}){
  const paper=cutting.paper==='a3'?PAPER_A3:PAPER_A4;
  const book=new DocumentPages(report,{drawingStyle}),bottom=paper.height-MARGIN;
  const sideWidth=cutting.paper==='a3'?275:221,sideX=paper.width-MARGIN-sideWidth,mapWidth=sideX-MARGIN-GUTTER;
  if(includeNativeNotes)appendNativeNotePages(book,report,{module,width:paper.width,height:paper.height});
  const count=group.sheets.every((sheet,index)=>sheet.number===index+1)?group.sheets.length:0;
  for(const sheet of group.sheets){
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    onProgress(group.material+documentLabel(' · Карта ')+sheet.number+(count?documentLabel(' из ')+count:''));await new Promise(resolve=>setTimeout(resolve,0));
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    const stock=sheet.stock??group.sheet;
    const repeat=sheet.repeatQuantity??(cuttingPlan?.quantity!==undefined?1:Math.max(1,Number.isSafeInteger(Number(stamp.quantity))?Number(stamp.quantity):1));
    const heading=headerLayout(report,group,stock,stamp,paper,sheet,count,repeat);
    const rows=rowsFor(sheet),layout=tableLayout(rows,sideWidth);
    const hasGrooves=sheet.placements.some(placement=>cuttingGroovePaths(placement).length>0);
    const page=newPage(book,group,sheet,paper);
    page.productionCuttingHeaderBounds=header(book,heading,MARGIN);
    const top=MARGIN+heading.height+GUTTER,mapHeight=bottom-top-(hasGrooves?98:38);
    if(mapHeight<50)throw Error(documentLabel('Штамп занимает слишком много места на карте раскроя. Проверьте название материала и заказа.'));
    const map=drawMap(book,stock,sheet,{x:MARGIN,y:top,w:mapWidth,h:mapHeight,numberCuts:cutting.operators===true});
    const continuation=label=>{
      const next=newPage(book,group,sheet,paper,label);
      next.productionCuttingHeaderBounds=header(book,heading,MARGIN);
      return next;
    };
    let sideY=top;
    if(hasGrooves){
      drawCuttingGrooveKey(book,sideX,sideY);
      sideY+=CUTTING_GROOVE_KEY.height+GUTTER;
    }
    if(page.cuttingGrooveCallouts.legend.length){
      const pagesBefore=book.pages.length;
      appendCuttingGrooveNotes(book,page.cuttingGrooveCallouts,{x:MARGIN,y:map.y+map.h+7,w:mapWidth,bottom:bottom-48,newPage:()=>{
        const next=continuation(documentLabel('обработки'));
        return {x:MARGIN,y:top,w:next.width-MARGIN*2,bottom};
      }});
      if(book.pages.length>pagesBefore)text(book,documentLabel('Пазы этой карты — на листах продолжения'),MARGIN,bottom-38,{size:DETAIL_FONT});
    }
    metrics(book,stock,sheet,repeat,MARGIN,page.cuttingGrooveCallouts.legend.length?bottom-33:map.y+map.h+4,mapWidth);
    const first=rowEnd(layout,0,bottom-sideY-16);
    if(first||!rows.length){
      text(book,documentLabel('Детали на листе · заготовки, мм'),sideX,sideY+10,{bold:true});
      table(book,layout,layout.rows.slice(0,first),sideX,sideY+16,{total:first===rows.length?sheet.placements.length:undefined,continued:first<rows.length});
    }else text(book,documentLabel('Детали карты — на листах продолжения'),sideX,sideY+10,{size:DETAIL_FONT});
    if(first<rows.length){
      const fullLayout=tableLayout(rows,paper.width-MARGIN*2);
      let from=first;
      while(from<rows.length){
        continuation(documentLabel('детали, продолжение'));
        text(book,documentLabel('Детали на листе · продолжение'),MARGIN,top+10,{bold:true});
        const end=rowEnd(fullLayout,from,bottom-top-16);
        if(end===from)throw Error(documentLabel('Описание детали не помещается в перечне карты раскроя.'));
        table(book,fullLayout,fullLayout.rows.slice(from,end),MARGIN,top+16,{total:end===rows.length?sheet.placements.length:undefined,continued:end<rows.length});
        from=end;
      }
    }
  }
  if(cutting.printMode==='mono')for(const page of book.pages)grayscale(page);
  return book.pages;
}
