import {documentLabel,documentMessage} from './document-locale.js';
import {cuttingEdgeModeLabel} from './cutting-size-label.js';
import {wrapDocumentText} from './document-pages.js';
import {createCuttingPlan,cuttingPartNumber,cuttingSheetGrainLabel} from './document-cutting-data.js';
import {collectFrameFacadeDrawings,drawFrameFacade} from './document-frame-facades.js';
import {cuttingContourPaths,cuttingGroovePaths,drawCuttingGrooves,CUTTING_GROOVE_KEY,drawCuttingGrooveKey} from './document-cutting-contours.js';
import {cuttingGrooveCallouts,cuttingGrooveLabelObstacles,drawCuttingGrooveCallouts} from './document-cutting-groove-labels.js';
import {appendCuttingGrooveNotes} from './document-cutting-groove-notes.js';
import {cuttingEdgeMarks} from './document-cutting-marks.js';
import {mm} from './drawing-svg.js';
import {appendSpecialPanelPages,collectSpecialPanels} from './document-special-panels.js';
import {cuttingCutSides,cuttingOriginOnRight,cuttingTopX} from './document-cutting-orientation.js';

const ink='#222222',gray='#666666';
const area=p=>p.content||{x:28,y:78,width:(p.width||842)-56,bottom:(p.height||595)-64};
function flowParagraph(book,text,y,{size=7,newPage}={}){
  let a=area(book.current),cursor=y;
  for(const line of wrapDocumentText(text,a.width,size)){
    if(cursor+size*.25>a.bottom){newPage();a=area(book.current);cursor=a.y+8;}
    if(cursor+size*.25>a.bottom)throw Error(documentLabel('Недостаточно места на листе. Сократите текст штампа.'));
    book.text(line,a.x,cursor,size,false,gray);cursor+=size*1.4;
  }
  return cursor+3;
}

// Compact tables can start below a drawing. A long row is split explicitly,
// never clipped, and the column header repeats on continuation sheets.
export function supplementTable(book,headers,widths,rows,{y,newPage,compact=false,fontSize}={}){
  let a,columns,headerLines,headerHeight,cursor=y;
  const customFont=Number.isFinite(fontSize)&&fontSize>=7&&fontSize<=14;
  const font=customFont?fontSize:compact?5.8:7,leading=customFont?font*1.35:compact?7.2:8.5,rowPadding=customFont?7:compact?3:5,minRow=customFont?font+12:compact?12:14,baseline=customFont?font+3:compact?7.5:9;
  const setup=()=>{a=area(book.current);const sum=widths.reduce((n,v)=>n+v,0);columns=widths.map(v=>v/sum*a.width);headerLines=headers.map((h,i)=>wrapDocumentText(h,columns[i]-6,font));headerHeight=Math.max(compact?18:22,...headerLines.map(lines=>lines.length*leading+(compact?5:7)));};
  const header=()=>{
    if(cursor+headerHeight+minRow>a.bottom)throw Error(documentLabel('Недостаточно места для заголовка таблицы. Сократите текст штампа.'));
    let x=a.x;book.rect(x,cursor,a.width,headerHeight,'#f0f2ef',gray);headerLines.forEach((lines,i)=>{book.line(x,cursor,x,cursor+headerHeight,gray);lines.forEach((t,j)=>book.text(t,x+3,cursor+baseline+j*leading,font,true));x+=columns[i];});cursor+=headerHeight;
  };
  const next=()=>{newPage();setup();cursor=area(book.current).y+8;header();};
  setup();if(cursor+headerHeight+minRow>a.bottom)next();else header();
  for(const [rowIndex,row] of rows.entries()){
    const cells=headers.map((_,i)=>wrapDocumentText(row[i]??'',columns[i]-6,font));let offset=0,left=Math.max(...cells.map(c=>c.length));
    while(left){
      if(cursor+minRow>a.bottom)next();
      let room=Math.floor((a.bottom-cursor-rowPadding)/leading);
      // Keep at least the start of the first record next to its drawing.
      if(rowIndex>0&&!offset&&left>room&&left*leading+rowPadding<a.bottom-a.y-headerHeight-8){next();room=Math.floor((a.bottom-cursor-rowPadding)/leading);}
      if(room<1)throw Error(documentLabel('Недостаточно места на листе. Сократите текст штампа.'));
      const take=Math.min(room,left),height=Math.max(minRow,take*leading+rowPadding);let x=a.x;
      book.rect(x,cursor,a.width,height,'#fff',gray);
      cells.forEach((cell,i)=>{book.line(x,cursor,x,cursor+height,gray,.35);cell.slice(offset,offset+take).forEach((t,j)=>book.text(t,x+3,cursor+baseline+j*leading,font));x+=columns[i];});
      cursor+=height;offset+=take;left-=take;
    }
  }
  return cursor;
}

const cuttingTextWidth=(text,size)=>[...String(text)].reduce((w,c)=>w+(/[ilI.,:;!|]/.test(c)?.28:/[MWШЩЮЖФ]/.test(c)?.88:/\s/.test(c)?.3:/[A-ZА-ЯЁ]/.test(c)?.67:.57)*size,0);
function grainArrowSegments(x,y,horizontal){
  const dx=horizontal?10:0,dy=horizontal?0:8;
  return [[[x-dx,y+dy],[x+dx,y-dy]],...(horizontal?[[[x+dx,y],[x+dx-3,y-2]],[[x+dx,y],[x+dx-3,y+2]]]:[[[x,y-dy],[x-2,y-dy+3]],[[x,y-dy],[x+2,y-dy+3]]])];
}
function segmentHitsBox([a,b],r){
  let low=0,high=1;const dx=b[0]-a[0],dy=b[1]-a[1];
  for(const [p,q] of [[-dx,a[0]-r.left],[dx,r.right-a[0]],[-dy,a[1]-r.top],[dy,r.bottom-a[1]]]){
    if(Math.abs(p)<1e-8){if(q<0)return false;continue;}
    if(p<0)low=Math.max(low,q/p);else high=Math.min(high,q/p);if(low>high)return false;
  }return true;
}
function insideCuttingPaths(point,paths){
  let inside=false;for(const path of paths)for(let i=0,j=path.points.length-1;i<path.points.length;j=i++){
    const a=path.points[i],b=path.points[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }return inside;
}
function grainArrow(book,placement,bounds,paths,marks,labels){
  if(!placement.grain.known||!['x','y'].includes(placement.grain.sheetAxis))return;
  const {left,top,right,bottom}=bounds,cx=(left+right)/2,cy=(top+bottom)/2,horizontal=placement.grain.sheetAxis==='x';
  const geometry=[...paths.map(path=>path.closed?[...path.points,path.points[0]]:path.points),...marks.map(mark=>mark.points)].flatMap(points=>points.slice(1).map((point,i)=>[points[i],point]));
  // Try separate interior slots, not a fixed point on the top band. A narrow
  // strip or crowded shape keeps its grain direction in the specification.
  const slots=[[cx,cy-22],[cx,cy+22],[left+(right-left)*.75,cy],[left+(right-left)*.25,cy],[cx,top+15],[cx,bottom-15]];
  for(const [x,y] of slots){
    const segments=grainArrowSegments(x,y,horizontal),points=segments.flat(),r={left:Math.min(...points.map(p=>p[0]))-2,top:Math.min(...points.map(p=>p[1]))-2,right:Math.max(...points.map(p=>p[0]))+2,bottom:Math.max(...points.map(p=>p[1]))+2};
    if(r.left<left+7||r.right>right-7||r.top<top+7||r.bottom>bottom-7)continue;
    if(labels.some(label=>r.left<label.right&&r.right>label.left&&r.top<label.bottom&&r.bottom>label.top)||geometry.some(segment=>segmentHitsBox(segment,r)))continue;
    const probes=[[r.left,r.top],[r.right,r.top],[r.right,r.bottom],[r.left,r.bottom],[x,y]];
    if(paths.some(path=>path.kind==='outline')?probes.some(p=>!insideCuttingPaths(p,paths)):probes.some(p=>insideCuttingPaths(p,paths)))continue;
    for(const [a,b] of segments){book.line(...a,...b,'#777777',.55);book.current.items.at(-1).annotationKind='cutting-grain-arrow';}return;
  }
}

function cuttingLabelRoom(blank,marks){
  const {left,top,right,bottom}=blank,room={left:left+.8,top:top+.8,right:right-.8,bottom:bottom-.8};
  for(const mark of marks){
    const xs=mark.points.map(p=>p[0]),ys=mark.points.map(p=>p[1]),gap=mark.lineWidth/2+.25;
    if(mark.edge.side==='left')room.left=Math.max(room.left,Math.max(...xs)+gap);
    if(mark.edge.side==='right')room.right=Math.min(room.right,Math.min(...xs)-gap);
    if(mark.edge.side==='top')room.top=Math.max(room.top,Math.max(...ys)+gap);
    if(mark.edge.side==='bottom')room.bottom=Math.min(room.bottom,Math.min(...ys)-gap);
  }
  return room;
}
const overlapsCuttingLabel=(a,b)=>a.left<b.right+.5&&a.right>b.left-.5&&a.top<b.bottom+.5&&a.bottom>b.top-.5;
function cuttingTextBox(text,size,angle,cx,cy){const extent=cuttingTextWidth(text,size);return angle?{left:cx-size*.55,right:cx+size*.55,top:cy-extent/2,bottom:cy+extent/2}:{left:cx-extent/2,right:cx+extent/2,top:cy-size*.55,bottom:cy+size*.55};}
function drawCuttingText(book,text,size,angle,cx,cy,bold=false){const extent=cuttingTextWidth(text,size);book.text(text,angle?cx+size*.3:cx-extent/2,angle?cy+extent/2:cy+size*.3,size,bold,ink,{angle});}
function compactCuttingLabel(book,placement,blank,marks){
  const room=cuttingLabelRoom(blank,marks),label=String(cuttingPartNumber(placement.part)||placement.part.name||'');
  if(!label)return [];
  const width=room.right-room.left,height=room.bottom-room.top,cx=(room.left+room.right)/2,cy=(room.top+room.bottom)/2;
  // The identifier stays in the centre. Dimensions belong to separate sides,
  // never to a combined width-by-height label that can be read backwards.
  for(const text of [label]){
    const candidates=[0,90].map(angle=>{
      const w=angle?height:width,h=angle?width:height;
      const size=Math.floor(Math.min(7,w/cuttingTextWidth(text,1),h/1.1)*10)/10;
      return {angle,size};
    }).filter(c=>c.size>=2.5).sort((a,b)=>b.size-a.size||a.angle-b.angle);
    for(const {angle,size} of candidates){
      const box=cuttingTextBox(text,size,angle,cx,cy);
      const segments=marks.flatMap(mark=>mark.points.slice(1).map((p,i)=>[mark.points[i],p]));
      if(segments.some(segment=>segmentHitsBox(segment,box)))continue;
      drawCuttingText(book,text,size,angle,cx,cy,true);
      return [box];
    }
  }
  return [];
}

function cuttingSideDimensions(book,placement,blank,marks,labels){
  const room=cuttingLabelRoom(blank,marks),cx=(blank.left+blank.right)/2,cy=(blank.top+blank.bottom)/2;
  const segments=marks.flatMap(mark=>mark.points.slice(1).map((p,i)=>[mark.points[i],p])),missing=[];
  // Placement sizes already include the one nesting rotation and per-detail
  // corrections. Horizontal is always width ON THIS MAP, vertical is height.
  for(const [axis,text] of [['width',mm(placement.width)],['height',mm(placement.height)]]){
    const angle=axis==='height'?90:0;let drawn=false;
    for(const size of [6.5,5.5,4.5]){
      const inset=size*.55+.4;
      const slots=angle?[[room.right-inset,cy],[room.left+inset,cy]]:[[cx,room.bottom-inset],[cx,room.top+inset]];
      for(const [x,y] of slots){
        const box=cuttingTextBox(text,size,angle,x,y);
        if(box.left<room.left||box.right>room.right||box.top<room.top||box.bottom>room.bottom||labels.some(other=>overlapsCuttingLabel(box,other))||segments.some(segment=>segmentHitsBox(segment,box)))continue;
        drawCuttingText(book,text,size,angle,x,y);labels.push(box);drawn=true;break;
      }
      if(drawn)break;
    }
    if(!drawn)missing.push(axis);
  }
  return missing;
}

function smallPartCallouts(book,pending,blanks,frame){
  const occupied=[],unplaced=[];
  for(const record of pending){
    const {part,blank,text:customText,fallbackName}=record,name=String(cuttingPartNumber(part)||part.name||''),texts=[customText||[name],...(customText&&fallbackName?[[name]]:[])].filter(lines=>lines.some(Boolean));
    const size=4.5,leading=5.8,cx=(blank.left+blank.right)/2,cy=(blank.top+blank.bottom)/2;
    const overlaps=(a,b)=>a.left<b.right+1&&a.right>b.left-1&&a.top<b.bottom+1&&a.bottom>b.top-1;
    let chosen;
    for(const lines of texts){
      const width=Math.max(...lines.map(text=>cuttingTextWidth(text,size)))+4,height=lines.length*leading+2;
      for(const distance of [3,8,16,28,44]){
        for(const [dx,dy] of [[0,-1],[1,0],[-1,0],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]){
          const tx=cx+dx*((blank.right-blank.left+width)/2+distance),ty=cy+dy*((blank.bottom-blank.top+height)/2+distance);
          const box={left:tx-width/2,right:tx+width/2,top:ty-height/2,bottom:ty+height/2};
          if(box.left<frame.left||box.right>frame.right||box.top<frame.top||box.bottom>frame.bottom||[...blanks,...occupied].some(other=>overlaps(box,other)))continue;
          const vx=tx-cx,vy=ty-cy,fraction=Math.min(vx?Math.abs((blank.right-blank.left)/2/vx):Infinity,vy?Math.abs((blank.bottom-blank.top)/2/vy):Infinity);
          const segment=[[cx+vx*fraction,cy+vy*fraction],[tx,ty]];
          if(blanks.some(other=>other!==blank&&segmentHitsBox(segment,other))||occupied.some(other=>segmentHitsBox(segment,other)))continue;
          chosen={box,tx,ty,segment,lines,width,height};break;
        }
        if(chosen)break;
      }
      if(chosen)break;
    }
    if(customText&&(!chosen||chosen.lines!==customText))unplaced.push(record);
    if(!chosen)continue;
    book.line(...chosen.segment[0],...chosen.segment[1],'#666666',.25);
    book.rect(chosen.box.left,chosen.box.top,chosen.width,chosen.height,'#ffffff','#ffffff');
    chosen.lines.forEach((text,i)=>book.text(text,chosen.box.left+2,chosen.box.top+size+1+i*leading,size,true,ink));occupied.push(chosen.box);
  }
  return unplaced;
}

export function drawCuttingSheet(book,group,sheet,{x,y,w,h,onUnplacedDimensions=()=>{}}){
  if(!(w>35&&h>24))throw Error(documentLabel('Недостаточно места для карты раскроя. Сократите текст штампа.'));
  const hasGrooves=sheet.placements.some(p=>cuttingGroovePaths(p).length);
  const keyReserve=hasGrooves?CUTTING_GROOVE_KEY.height+8:0;
  if(h-24-keyReserve<=4)throw Error(documentLabel('Недостаточно места для карты с пазами. Сократите текст штампа.'));
  const stock=sheet.stock??group.sheet,scale=Math.min((w-35)/stock.length,(h-24-keyReserve)/stock.width);
  const width=stock.length*scale,height=stock.width*scale,left=x+(w-width-25)/2,top=y+keyReserve+(h-keyReserve-height-18)/2;
  if(hasGrooves)drawCuttingGrooveKey(book,x+w-CUTTING_GROOVE_KEY.width,y);
  const registeredOrigin=sheet.origin==='top-right'||sheet.origin==='top-left';
  // Convert only the allocation rectangle. Part-local contours/holes and
  // band sides are deliberately NOT reflected with the sheet coordinate axes.
  const blankPoint=r=>registeredOrigin?[left+cuttingTopX(sheet.origin,stock.length,r.x,r.width)*scale,top+r.y*scale]:[left+r.x*scale,top+height-(r.y+r.height)*scale];
  const blanks=sheet.placements.map(p=>{const [px,py]=blankPoint(p);return {left:px,top:py,right:px+p.width*scale,bottom:py+p.height*scale};}),pending=[];
  book.rect(left,top,width,height,'#e9e9e9',ink);
  for(const r of sheet.leftovers){const [rx,ry]=blankPoint(r),rw=r.width*scale,rh=r.height*scale;
    book.rect(rx,ry,rw,rh,'#f3f3f3','#bbbbbb');
    for(let d=8;d<rw+rh;d+=12){const start=Math.max(0,d-rh),end=Math.min(rw,d);book.line(rx+start,ry+rh-(d-start),rx+end,ry+rh-(d-end),'#cccccc',.3);}
  }
  const grooveEntries=[];
  for(const [index,p] of sheet.placements.entries()){
    const [px,py]=blankPoint(p),pw=p.width*scale,ph=p.height*scale;
    const paths=cuttingContourPaths(p,{x:px,y:py,scale});
    book.rect(px,py,pw,ph,'#ffffff','#ffffff');
    const grooves=cuttingGroovePaths(p,{x:px,y:py,scale});
    const display=drawCuttingGrooves(book,grooves,{partNumber:cuttingPartNumber(p.part)});
    for(const path of paths){
      if(path.source==='groove')continue;
      // The rectangular allocation is the saw blank. Preserve the real curved
      // outline and openings as light machining references, not extra saw cuts.
      const color=path.kind==='outline'?'#bcbcbc':'#d4d4d4';
      for(let i=1;i<path.points.length;i++)book.line(...path.points[i-1],...path.points[i],color,.3);
      if(path.closed)book.line(...path.points.at(-1),...path.points[0],color,.3);
    }
    if(display.length)grooveEntries.push({paths:display,rect:{x:px,y:py,w:pw,h:ph},partNumber:cuttingPartNumber(p.part),partOccurrence:index+1,partName:p.part.name,blankWidth:p.width,blankHeight:p.height,locationText:(py<top+height/2?documentLabel('Вверху'):documentLabel('Внизу'))+(px<left+width/2?documentLabel(' слева на карте'):documentLabel(' справа на карте'))});
    if(grooves.length)(book.current.cuttingGrooveMarks??=[]).push({partNumber:cuttingPartNumber(p.part),paths:grooves});
    const corners=[[px,py],[px+pw,py],[px+pw,py+ph],[px,py+ph]];
    corners.forEach((a,i)=>book.line(...a,...corners[(i+1)%4],'#333333',.35));
    // Mark only the banded portions, inset and shortened away from corners.
    // Page-space strokes stay distinct from the physical kerf between blanks.
    const marks=cuttingEdgeMarks(p,{x:px,y:py,scale,grooves});
    for(const mark of marks)for(let i=1;i<mark.points.length;i++)book.line(...mark.points[i-1],...mark.points[i],mark.color,mark.lineWidth);
    const labels=compactCuttingLabel(book,p,blanks[index],marks),identified=labels.length>0;
    const dimensionStart=book.current.items.length,missing=cuttingSideDimensions(book,p,blanks[index],marks,labels);
    for(const item of book.current.items.slice(dimensionStart))if(item.kind==='line')item.annotationKind='cutting-side-dimension-line';
    if(missing.length)pending.push({part:p.part,blank:blanks[index],width:p.width,height:p.height,text:cuttingSizeReference(p.part,p.width,p.height).split('\n'),fallbackName:!identified});
    else if(!identified)pending.push({part:p.part,blank:blanks[index]});
    grainArrow(book,p,{left:px,top:py,right:px+pw,bottom:py+ph},cuttingContourPaths(p,{x:px,y:py,scale,clipToBlank:false}),marks,labels);
  }
  onUnplacedDimensions(smallPartCallouts(book,pending,blanks,{left:x+1,top:y+keyReserve+1,right:left+width-1,bottom:top+height-1}));
  const callouts=cuttingGrooveCallouts(grooveEntries,{obstacles:cuttingGrooveLabelObstacles(book.current.items.filter(item=>item.kind==='text'||['cutting-grain-arrow','cutting-side-dimension-line'].includes(item.annotationKind))),fontSize:7.5});drawCuttingGrooveCallouts(book,callouts);book.current.cuttingGrooveCallouts=callouts;
  book.text(documentMessage`${mm(stock.length)} мм`,left+width/2-18,top+height+13,8);
  book.text(mm(stock.width),left+width+5,top+height/2,7);
  appendCuttingGrooveNotes(book,callouts,{x:left,y:top+height+24,w:width,bottom:y+h,title:documentMessage`Обработки · карта ${sheet.number}`});
  if(registeredOrigin){
    const direction=cuttingOriginOnRight(sheet.origin)?-1:1;
    const start=left+cuttingTopX(sheet.origin,stock.length,0)*scale;
    book.text(documentLabel('Начало раскроя'),start+(direction<0?-61:0),top-6,6,true);
    book.line(start+3*direction,top-3,start,top,gray,.35);
    book.line(start,top,start+4*direction,top-1,gray,.35);
  }
  return top+height+20;
}

// A crowded sheet can have no free leader slot. Keep its identified dimension
// references beside THIS map, ahead of the longer specification continuation.
export function cuttingSizeReference(part,width,height){
  const name=cuttingPartNumber(part)||part.name;
  return Math.abs(width-height)<.000001?documentMessage`${name} · Стороны по ${mm(width)} мм`:documentMessage`${name} · Длинная сторона ${mm(Math.max(width,height))} мм\nКороткая сторона ${mm(Math.min(width,height))} мм`;
}
function cuttingDimensionReferences(book,records,{x,y,width,draw=true}){
  if(!records.length)return y;
  const columns=3,columnWidth=width/columns,font=6.2,leading=8;
  if(draw)book.text(documentLabel('Сноски размеров · длинная и короткая стороны детали'),x,y+7,7,true);
  y+=13;
  for(let i=0;i<records.length;i+=columns){
    const row=records.slice(i,i+columns).map(record=>wrapDocumentText(cuttingSizeReference(record.part,record.width,record.height),columnWidth-8,font));
    const height=Math.max(...row.map(lines=>lines.length))*leading+4;
    if(draw){book.rect(x,y,width,height,'#f5f6f3','#d7dfd5');row.forEach((lines,j)=>lines.forEach((text,k)=>book.text(text,x+j*columnWidth+4,y+font+2+k*leading,font)));}
    y+=height;
  }
  return y+4;
}

function edgeCell(placement,side){
  const edges=placement.edgesBySide[side]||[];
  return edges.length?[...new Set(edges.map(e=>(Number.isFinite(e.thickness)?mm(e.thickness)+documentLabel(' мм'):e.material)+(e.partial?documentLabel(' (часть)'):'')))].join('; '):'—';
}
export function cuttingGrainGroupLabel(placement,reverse=false){
  const group=placement.grainGroup;
  if(!group)return '';
  const direction=group.layout==='grid'?documentLabel('раскладка по модели'):group.axis==='x'
    ?(cuttingOriginOnRight(placement.origin)!==reverse?documentLabel('справа налево'):documentLabel('слева направо'))
    :(reverse?documentLabel('снизу вверх'):documentLabel('сверху вниз'));
  return documentMessage`Рисунок «${group.name}» · ${group.index}/${group.count} · ${direction}`;
}

// A manual turn of the whole sheet can reverse the axis on a previously saved strip.
export function cuttingGrainLabels(placements){
  const groups=new Map(),labels=new Map();
  for(const p of placements){
    if(!p.grainGroup)continue;
    const key=JSON.stringify([p.grainGroup.id,p.copyNumber??1]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(p);
  }
  for(const members of groups.values()){
    members.sort((a,b)=>a.grainGroup.index-b.grainGroup.index);
    const first=members[0],axis=first.grainGroup.axis;
    const reverse=members.at(-1)[axis]<first[axis];
    for(const p of members)labels.set(p,cuttingGrainGroupLabel(p,reverse));
  }
  return labels;
}

export function cuttingOmissions(plan){
  return [...(plan?.unplaced||[]),...(plan?.excluded||[]).filter(row=>['invalid-size','unknown-material','edge-adjustment'].includes(row.code))];
}

function cuttingRows(sheet,group){
  const labels=cuttingGrainLabels(sheet.placements),respectGrain=(sheet.stock??group.sheet).respectGrain!==false;
  return sheet.placements.map(p=>cuttingRow(p,respectGrain,labels.get(p)));
}
function cuttingRow(p,defaultRespectGrain,grainLabel){
  const respectGrain=p.respectGrain??defaultRespectGrain;
  const adjusted=p.sizeAdjustment&&Object.values(p.sizeAdjustment.offsets).some(value=>Math.abs(value)>1e-6);
  const modelEdges=p.sizeAdjustment?.edgeSettingsMode==='model';
  const mode=modelEdges&&(adjusted||p.individualSizeSettings)?cuttingEdgeModeLabel(p.sizeAdjustment):
    p.individualSizeSettings?(p.sizeAdjustment.subtractEdges?documentLabel('Кромка: вычет'):documentLabel('Кромка: без вычета'))+(p.sizeAdjustment.jointing?documentMessage`; прифуговка +${mm(p.sizeAdjustment.jointingAllowance)} мм/сторону`:documentLabel('; без прифуговки')):'';
  const direction=!p.grain.known?documentLabel('Направление не задано'):respectGrain?'':p.grain.sheetAxis==='x'?documentLabel('Текстура: по горизонтали'):p.grain.sheetAxis==='y'?documentLabel('Текстура: по вертикали'):documentLabel('Направление текстуры наклонное или не определено');
  const glue=p.sizeAdjustment?.glueAllowance>0?documentMessage`На склейку +${mm(p.sizeAdjustment.glueAllowance)} мм на сторону`:'';
  const notes=[grainLabel,p.rectangularEnvelope?documentLabel('Габарит заготовки'):'',adjusted?documentMessage`Из модели: ${mm(p.originalWidth)} × ${mm(p.originalHeight)}`:'',glue,mode,direction,p.rotation?documentMessage`Поворот ${p.rotation}°`:'',p.edges.some(e=>e.side==='contour')?documentLabel('Кромка на фигурном контуре'):'',...p.warnings.filter(t=>/Не прочитано/.test(t))].filter(Boolean);
  return [cuttingPartNumber(p.part),p.part.name,mm(p.width),mm(p.height),'1',edgeCell(p,'left'),edgeCell(p,'right'),edgeCell(p,'bottom'),edgeCell(p,'top'),notes.join('; ')||'—'];
}

function checkCuttingSettings(plan){
  if(plan.settingErrors.length){
    const grainGroupId=plan.settingErrors.find(error=>error.field==='grainGroups')?.groupId;
    throw Object.assign(Error(documentLabel('Проверьте параметры раскроя: ')+[...new Set(plan.settingErrors.map(error=>error.reason))].join(' ')),{grainGroupId});
  }
  return plan;
}

export function prepareDocumentCuttingPlan(report,options={}){
  return checkCuttingSettings(createCuttingPlan(report,options));
}

export function sharedCuttingPlan(report,module,plan,settings){
  if(!plan)return prepareDocumentCuttingPlan(report,{module,...settings});
  if(!['top-left','top-right'].includes(plan.origin)||!Array.isArray(plan.groups)||!Array.isArray(plan.settingErrors))throw Error(documentLabel('Некорректный подготовленный план раскроя.'));
  if(plan.groups.some(group=>group.sheets.some(sheet=>sheet.origin!==plan.origin)))throw Error(documentLabel('Некорректный подготовленный план раскроя.'));
  checkCuttingSettings(plan);
  const scope=new Set(module?module.parts:report.parts);
  if([...plan.groups.flatMap(group=>group.parts),...plan.unplaced.map(row=>row.part),...plan.excluded.map(row=>row.part)].some(part=>!scope.has(part)))throw Error(documentLabel('Подготовленный план раскроя не соответствует выбранному составу.'));
  return plan;
}

// Paper instructions follow the actual guillotine tree, not global machine
// coordinates. A cut can return to a piece saved several operations earlier.
// Only the final regionId identifies a finished detail; partNumber merely
// identifies the detail which triggered a split and can still name a strip.
export function cuttingOperatorSteps(sheet){
  const cuts=sheet.cuts||[],names=new Map([['sheet',documentLabel('Лист')]]),sources=new Map([['sheet',documentLabel('Лист')]]),uses=new Map(cuts.map(c=>[c.input.id,c.sequence]));
  const parts=new Map(sheet.placements.map(p=>[p.regionId,cuttingPartNumber(p.part)||p.part.name]));
  const leftovers=new Map(sheet.leftovers.map(p=>[p.id,p]));
  const directions=axis=>cuttingCutSides(sheet.origin,axis);
  const codes={справа:'П',слева:'Л',сверху:'В',снизу:'Н'};
  for(const cut of cuts)for(const [i,piece] of [cut.before,cut.after].entries())if(piece){
    const side=directions(cut.axis)[i];
    names.set(piece.id,documentMessage`З${cut.sequence}${codes[side]}`);
    sources.set(piece.id,documentMessage`После реза ${cut.sequence} · ${documentLabel(side)}`);
  }
  const size=p=>documentMessage`${mm(p.width)} × ${mm(p.height)} мм`;
  return cuts.map(cut=>{
    const sides=directions(cut.axis).map(documentLabel),trim=cut.stage.startsWith('trim-'),kept=cut.keep==='before'?cut.before:cut.after;
    const axisSize=p=>cut.axis==='x'?p.width:p.height;
    const start=cut.axis==='x'?cut.input.x:cut.input.y,end=start+axisSize(cut.input);
    const trimSide=cut.keep==='before'?1:0,keptSide=cut.keep==='before'?0:1;
    const removed=trim?(cut.keep==='before'?end-cut.kerfStart:cut.kerfEnd-start):null;
    const results=[cut.before,cut.after].flatMap((piece,index)=>{
      if(!piece)return [];
      const next=uses.get(piece.id),part=parts.get(piece.id),leftover=leftovers.get(piece.id);
      const scrap=leftover?.scrap===true||trim&&index===trimSide,reusable=!!leftover&&!scrap;
      return [{id:piece.id,label:names.get(piece.id),side:sides[index],width:piece.width,height:piece.height,nextCut:next??null,part:part??null,reusable,scrap,
        text:`${sides[index][0].toUpperCase()+sides[index].slice(1)}: ${part?part+' · ':''}${size(piece)}${next?documentMessage` → рез ${next}`:part?documentLabel(' — готовая деталь'):reusable?documentLabel(' — остаток'):scrap?documentLabel(' — обрезок'):''}`}];
    });
    const measure=trim?removed:axisSize(kept);
    const action=trim?documentMessage`Подрезать ${sides[trimSide]}: снять ${mm(removed)} мм вместе с пропилом. Оставить ${size(kept)}.`:
      documentMessage`Отделить ${sides[keptSide]} ${cut.axis==='x'?documentLabel('ширину'):documentLabel('высоту')} ${mm(measure)} мм — чистый размер.`;
    return {sequence:cut.sequence,inputId:cut.input.id,inputLabel:names.get(cut.input.id)||cut.input.id,inputWidth:cut.input.width,inputHeight:cut.input.height,
      axis:cut.axis,trim,measure,action,results,inputText:`${sources.get(cut.input.id)||cut.input.id}\n${size(cut.input)}`};
  });
}
const cuttingCorner=origin=>cuttingOriginOnRight(origin)?documentLabel('правый верхний угол'):documentLabel('левый верхний угол');

// The split packs share one physical nesting result and the same Р… keys.
// A maps pack keeps only drawing references and the actual cut sequence; the
// material/part/edge inventory belongs to the separate specification.
const cuttingQuantityText=plan=>plan.quantity>1?documentLabel('Изделий: ')+plan.quantity+'.':documentLabel('Один экземпляр модели.');
function showCuttingSizeMode(plan){
  return plan.sizeSettings.edgeSettingsMode==='model'||plan.sizeSettings.subtractEdges||plan.sizeSettings.jointing||plan.individuallyConfigured;
}
function cuttingStockFormats(group){
  const formats=new Set(group.sheets.map(sheet=>sheet.stock??group.sheet).map(stock=>[stock.length,stock.width].map(mm).join(' × ')));
  return [...formats].join(' / ')||[group.sheet.length,group.sheet.width].map(mm).join(' × ');
}
export function cuttingSheetReferences(plan){
  const references=new Map();
  for(const group of plan.groups)for(const sheet of group.sheets)references.set(sheet,'Р'+(references.size+1));
  return references;
}
function* splitCuttingSections(book,plan,module,content){
  const moduleNumber=module?.number||'',section=content==='maps'?'cutting-maps':'cutting-specification';
  const page=title=>book.page(title,section,{width:595,height:842,moduleNumber});
  const numbers=cuttingSheetReferences(plan);
  const range=group=>group.sheets.length?numbers.get(group.sheets[0])+(group.sheets.length>1?'–'+numbers.get(group.sheets.at(-1)):''):'—';
  if(content==='specification')yield {progress:documentLabel('Раскрой · перечень материалов'),run(){
    const newPage=()=>page(documentLabel('Спецификация раскроя · материалы'));newPage();let y=area(book.current).y+10;
    y=flowParagraph(book,documentMessage`Листов: ${plan.sheetCount}. Размещено деталей: ${plan.placedCount}. Не размещено: ${plan.unplacedCount}. Вне плитного раскроя: ${plan.excludedCount}.`,y,{size:8,newPage});
    for(const text of [...plan.warnings,plan.sheetCount?cuttingQuantityText(plan)+documentLabel(' Карты Р… находятся в отдельном PDF. Начало раскроя — ')+cuttingCorner(plan.origin)+documentLabel(' карты.'):cuttingQuantityText(plan)+documentLabel(' Карты раскроя не сформированы; причины исключения деталей приведены ниже.')])y=flowParagraph(book,text,y,{newPage});
    if(plan.groups.length)supplementTable(book,[documentLabel('Материал'),documentLabel('Толщ., мм'),documentLabel('Лист, мм'),documentLabel('Карты'),documentLabel('Деталей'),documentLabel('Примечание')],[180,38,75,40,40,142],plan.groups.map(g=>[g.material,mm(g.thickness),cuttingStockFormats(g),range(g),g.parts.length*(plan.quantity??1),g.warnings.join('\n')||'—']),{y:y+5,newPage});
  }};
  for(const group of plan.groups)for(const sheet of group.sheets){
    const id=numbers.get(sheet);
    if(content==='specification'){
      yield {progress:documentMessage`Спецификация раскроя ${id}`,run(){
        const newPage=()=>page(documentMessage`${id} · Спецификация раскроя · продолжение`);
        page(documentMessage`${id} · Спецификация раскроя`);let y=area(book.current).y+8;
        y=flowParagraph(book,documentMessage`${group.material} · ${mm(group.thickness)} мм · лист ${mm((sheet.stock??group.sheet).length)} × ${mm((sheet.stock??group.sheet).width)} мм`,y,{size:8,newPage});
        y=flowParagraph(book,documentMessage`Размеры и стороны кромки — в положении заготовки на карте ${id}: ширина — по горизонтали, высота — по вертикали.`,y,{newPage});
        if(showCuttingSizeMode(plan))y=flowParagraph(book,documentMessage`Размеры заготовок: ${plan.sizeModeLabel}.`,y,{newPage});
        supplementTable(book,[documentLabel('Поз.'),documentLabel('Деталь'),documentLabel('Ширина на карте, мм'),documentLabel('Высота на карте, мм'),documentLabel('Кол.'),documentLabel('Кр. Л'),documentLabel('Кр. П'),documentLabel('Кр. низ'),documentLabel('Кр. верх'),documentLabel('Примечание')],[38,140,43,43,25,38,38,38,38,101],cuttingRows(sheet,group),{y:y+4,newPage,compact:true});
      }};
      continue;
    }
    yield {progress:documentMessage`Карта раскроя ${id}`,run(){
      const title=documentMessage`${id} · Карта раскроя · лист ${sheet.number} из ${group.sheets.length}`,newMeta=()=>page(documentMessage`${id} · Материал и параметры · продолжение`);
      page(title);let a=area(book.current),top=a.y+8;
      top=flowParagraph(book,documentMessage`${group.material} · ${mm(group.thickness)} мм`,top,{size:8,newPage:newMeta});
      top=flowParagraph(book,documentMessage`Лист ${mm((sheet.stock??group.sheet).length)} × ${mm((sheet.stock??group.sheet).width)} мм · пропил ${mm((sheet.stock??group.sheet).kerf)} мм · обрезка ${mm((sheet.stock??group.sheet).trim)} мм. Заполнение: ${(sheet.utilization*100).toFixed(1).replace('.',',')}%.`,top,{newPage:newMeta});
      if(showCuttingSizeMode(plan))top=flowParagraph(book,documentMessage`Размеры заготовок: ${plan.sizeModeLabel}.`,top,{newPage:newMeta});
      top=flowParagraph(book,documentMessage`${cuttingSheetGrainLabel(sheet,sheet.stock??group.sheet)}. Тёмный контур обозначает заготовку. Чёрные линии внутри деталей показывают кромки. Штриховка показывает остатки. Размеры указаны вдоль сторон.`,top,{newPage:newMeta});
      top=flowParagraph(book,documentLabel('Начало — ')+cuttingCorner(sheet.origin)+documentLabel(' карты. Таблицы деталей — в отдельном PDF спецификации раскроя.'),top,{newPage:newMeta});
      a=area(book.current);if(a.bottom-top<220){page(title);a=area(book.current);top=a.y+8;}
      if(a.bottom-top<220)throw Error(documentLabel('Недостаточно места для карты раскроя. Сократите текст штампа.'));
      const mapHeight=Math.min(470,(a.bottom-top)*.76);let pending=[];
      drawCuttingSheet(book,group,sheet,{x:a.x,y:top+2,w:a.width,h:mapHeight,onUnplacedDimensions:records=>{pending=records;}});
      let tableTop=top+mapHeight+6,freshReferencesPage=false;
      while(pending.length){
        let take=0;
        for(let count=Math.min(3,pending.length);count<=pending.length;count=Math.min(count+3,pending.length)){
          if(cuttingDimensionReferences(book,pending.slice(0,count),{x:a.x,y:tableTop,width:a.width,draw:false})>a.bottom-4)break;
          take=count;if(count===pending.length)break;
        }
        if(!take&&freshReferencesPage)throw Error(documentLabel('Недостаточно места для сносок размеров. Сократите текст штампа.'));
        if(take){tableTop=cuttingDimensionReferences(book,pending.slice(0,take),{x:a.x,y:tableTop,width:a.width});pending=pending.slice(take);}
        if(pending.length){
          page(documentMessage`${id} · Карта раскроя · сноски размеров · продолжение`);a=area(book.current);top=a.y+8;
          const repeatedHeight=Math.min(220,(a.bottom-top)*.4);
          drawCuttingSheet(book,group,sheet,{x:a.x,y:top,w:a.width,h:repeatedHeight});tableTop=top+repeatedHeight+6;freshReferencesPage=true;
          if(!take&&a.bottom-tableTop<30)throw Error(documentLabel('Недостаточно места для сносок размеров. Сократите текст штампа.'));
        }
      }
    }};
  }
  const omitted=[...plan.unplaced,...plan.excluded];
  if(content==='specification'&&omitted.length)yield {progress:documentLabel('Раскрой · не включённые детали'),run(){
    const newPage=()=>page(documentLabel('Раскрой · не включённые детали'));newPage();
    supplementTable(book,[documentLabel('Поз.'),documentLabel('Деталь / материал'),documentLabel('Размер, мм'),documentLabel('Причина')],[40,235,95,165],omitted.map(({part,reason})=>[cuttingPartNumber(part),`${part.name}\n${part.material}`,part.dimensions?.map(mm).join(' × ')||'—',reason]),{y:area(book.current).y+8,newPage});
  }};
}

// Sections are shared by the synchronous API and cancellable UI orchestration.
// Each physical sheet has one document-wide key, retained on continuations.
function* cuttingSections(book,plan,module,content='all'){
  if(!['all','maps','specification'].includes(content))throw Error(documentLabel('Неизвестный состав документов раскроя.'));
  if(content==='maps'&&!plan.groups.length)throw Error(documentLabel('Нет включённых материалов для раскроя. Отметьте нужные материалы в настройках.'));
  if(content!=='all'){yield* splitCuttingSections(book,plan,module,content);return;}
  const moduleNumber=module?.number||'',page=(title,section='cutting')=>book.page(title,section,{width:595,height:842,moduleNumber});
  const numbers=new Map();let serial=0;
  for(const group of plan.groups)for(const sheet of group.sheets)numbers.set(sheet,`Р${++serial}`);
  const range=group=>group.sheets.length?numbers.get(group.sheets[0])+(group.sheets.length>1?'–'+numbers.get(group.sheets.at(-1)):''):'—';
  yield {progress:documentLabel('Раскрой · перечень материалов'),run(){
    const newPage=()=>page(documentLabel('Предварительный раскрой · материалы'));newPage();let y=area(book.current).y+10;
    y=flowParagraph(book,documentMessage`Листов: ${plan.sheetCount}. Размещено деталей: ${plan.placedCount}. Не размещено: ${plan.unplacedCount}. Вне плитного раскроя: ${plan.excludedCount}.`,y,{size:8,newPage});
    for(const text of [...plan.warnings,cuttingQuantityText(plan)+documentLabel(' Начало раскроя — ')+cuttingCorner(plan.origin)+documentLabel(' листа. Размеры на карте учитывают поворот; исходные размеры сохраняются в чертежах.')])y=flowParagraph(book,text,y,{newPage});
    supplementTable(book,[documentLabel('Материал'),documentLabel('Толщ., мм'),documentLabel('Лист, мм'),documentLabel('Карты'),documentLabel('Деталей'),documentLabel('Примечание')],[180,38,75,40,40,142],plan.groups.map(g=>[g.material,mm(g.thickness),cuttingStockFormats(g),range(g),g.parts.length*(plan.quantity??1),g.warnings.join('\n')||'—']),{y:y+5,newPage});
  }};
  for(const group of plan.groups){
    for(const sheet of group.sheets){
      const id=numbers.get(sheet),title=documentMessage`${id} · Карта раскроя · лист ${sheet.number} из ${group.sheets.length}`;
      yield {progress:documentMessage`Карта раскроя ${id}`,run(){
        page(title);let a=area(book.current),top=a.y+8;
        const newMeta=()=>page(documentMessage`${id} · Материал и параметры · продолжение`);
        top=flowParagraph(book,documentMessage`${group.material} · ${mm(group.thickness)} мм`,top,{size:8,newPage:newMeta});
        top=flowParagraph(book,documentMessage`Лист ${mm((sheet.stock??group.sheet).length)} × ${mm((sheet.stock??group.sheet).width)} мм · пропил ${mm((sheet.stock??group.sheet).kerf)} мм · обрезка ${mm((sheet.stock??group.sheet).trim)} мм. Заполнение: ${(sheet.utilization*100).toFixed(1).replace('.',',')}%.`,top,{newPage:newMeta});
        if(showCuttingSizeMode(plan))top=flowParagraph(book,documentMessage`Размеры заготовок: ${plan.sizeModeLabel}.`,top,{newPage:newMeta});
        top=flowParagraph(book,documentMessage`${cuttingSheetGrainLabel(sheet,sheet.stock??group.sheet)}. Тёмная граница — заготовка; светлые линии — контуры и вырезы; серые промежутки — пропил и обрезка; штриховка — остаток.`,top,{newPage:newMeta});
        top=flowParagraph(book,documentLabel('Чёрные линии внутри деталей показывают кромки. Ширина указана по горизонтали, высота по вертикали. Для мелких деталей размеры вынесены в сноски по номерам рядом с картой. Стрелка показывает направление текстуры.'),top,{newPage:newMeta});
        top=flowParagraph(book,documentLabel('Начало — ')+cuttingCorner(sheet.origin)+documentLabel(' карты.'),top,{newPage:newMeta});
        a=area(book.current);
        if(a.bottom-top<220){page(title);a=area(book.current);top=a.y+8;}
        if(a.bottom-top<220)throw Error(documentLabel('Недостаточно места для карты раскроя. Сократите текст штампа.'));
        const mapHeight=Math.min(285,(a.bottom-top)*.48);
        let unplacedDimensions=[];
        drawCuttingSheet(book,group,sheet,{x:a.x,y:top+2,w:a.width,h:mapHeight,onUnplacedDimensions:records=>{unplacedDimensions=records;}});
        let tableTop=top+mapHeight+6;
        // A dense map may need a full page of size references. Keep the first
        // specification row beside the original map, then repeat the map with
        // the references, rather than using all its remaining space first.
        let deferredDimensions=[];
        if(cuttingDimensionReferences(book,unplacedDimensions,{x:a.x,y:tableTop,width:a.width,draw:false})>a.bottom-70){deferredDimensions=unplacedDimensions;unplacedDimensions=[];}
        while(unplacedDimensions.length){
          let take=0;
          for(let count=Math.min(3,unplacedDimensions.length);count<=unplacedDimensions.length;count=Math.min(count+3,unplacedDimensions.length)){
            if(cuttingDimensionReferences(book,unplacedDimensions.slice(0,count),{x:a.x,y:tableTop,width:a.width,draw:false})>a.bottom-20)break;
            take=count;if(count===unplacedDimensions.length)break;
          }
          if(take){tableTop=cuttingDimensionReferences(book,unplacedDimensions.slice(0,take),{x:a.x,y:tableTop,width:a.width});unplacedDimensions=unplacedDimensions.slice(take);}
          if(unplacedDimensions.length){
            page(documentMessage`${id} · Карта раскроя · сноски размеров · продолжение`);a=area(book.current);top=a.y+8;
            const repeatedHeight=Math.min(220,(a.bottom-top)*.4);
            drawCuttingSheet(book,group,sheet,{x:a.x,y:top,w:a.width,h:repeatedHeight});tableTop=top+repeatedHeight+6;
          }
        }
        const continuation=()=>page(documentMessage`${id} · Спецификация · продолжение`);
        tableTop=supplementTable(book,[documentLabel('Поз.'),documentLabel('Деталь'),documentLabel('Ширина на карте, мм'),documentLabel('Высота на карте, мм'),documentLabel('Кол.'),documentLabel('Кр. Л'),documentLabel('Кр. П'),documentLabel('Кр. низ'),documentLabel('Кр. верх'),documentLabel('Примечание')],[38,140,43,43,25,38,38,38,38,101],cuttingRows(sheet,group),{y:tableTop,newPage:continuation,compact:true});
        while(deferredDimensions.length){
          page(documentMessage`${id} · Карта раскроя · сноски размеров · продолжение`);a=area(book.current);top=a.y+8;
          const repeatedHeight=Math.min(220,(a.bottom-top)*.4);
          drawCuttingSheet(book,group,sheet,{x:a.x,y:top,w:a.width,h:repeatedHeight});tableTop=top+repeatedHeight+6;
          let take=0;
          for(let count=Math.min(3,deferredDimensions.length);count<=deferredDimensions.length;count=Math.min(count+3,deferredDimensions.length)){
            if(cuttingDimensionReferences(book,deferredDimensions.slice(0,count),{x:a.x,y:tableTop,width:a.width,draw:false})>a.bottom-4)break;
            take=count;if(count===deferredDimensions.length)break;
          }
          if(!take)throw Error(documentLabel('Недостаточно места для сносок размеров. Сократите текст штампа.'));
          tableTop=cuttingDimensionReferences(book,deferredDimensions.slice(0,take),{x:a.x,y:tableTop,width:a.width});deferredDimensions=deferredDimensions.slice(take);
        }
      }};
    }
  }
  const omitted=[...plan.unplaced,...plan.excluded];
  if(omitted.length)yield {progress:documentLabel('Раскрой · не включённые детали'),run(){
    const newPage=()=>page(documentLabel('Раскрой · не включённые детали'));newPage();
    supplementTable(book,[documentLabel('Поз.'),documentLabel('Деталь / материал'),documentLabel('Размер, мм'),documentLabel('Причина')],[40,235,95,165],omitted.map(({part,reason})=>[cuttingPartNumber(part),`${part.name}\n${part.material}`,part.dimensions?.map(mm).join(' × ')||'—',reason]),{y:area(book.current).y+8,newPage});
  }};
}

export function appendCuttingPages(book,report,{module=null,content='all',plan:preparedPlan,...settings}={}){
  const plan=sharedCuttingPlan(report,module,preparedPlan,settings);
  for(const section of cuttingSections(book,plan,module,content))section.run();
  return plan;
}

export async function appendCuttingDocumentPages(book,report,{module=null,content='all',plan:preparedPlan,tick=async()=>{},...settings}={}){
  const plan=sharedCuttingPlan(report,module,preparedPlan,settings);
  for(const section of cuttingSections(book,plan,module,content)){await tick(section.progress);section.run();}
  return plan;
}

function frameRecords(report,module){return report.frameFacades?.filter(r=>module==='all'||r.moduleNumber===module)||collectFrameFacadeDrawings(report,{module});}
function appendFrameRecord(book,record){
  const page=continued=>book.page(documentMessage`${record.number} · Рамочный фасад${continued?documentLabel(' · продолжение'):''}`,'frame-facades',{width:595,height:842,moduleNumber:record.moduleNumber});
  const newPage=()=>page(true);page(false);let a=area(book.current),y=a.y+8;
  y=flowParagraph(book,`${record.moduleNumber} · ${record.moduleName} · ${record.material}`,y,{size:8,newPage});
  y=flowParagraph(book,documentMessage`${record.viewLabel.replace(/[.\s]+$/,'')}. Все размеры в мм. П… — центры присадки петель.`,y,{newPage});
  a=area(book.current);
  if(a.bottom-y<200){newPage();a=area(book.current);y=a.y+8;}
  if(a.bottom-y<200)throw Error(documentLabel('Недостаточно места для чертежа фасада. Сократите текст штампа.'));
  const h=Math.min(335,(a.bottom-y)*.55);
  drawFrameFacade(book,record,{x:a.x,y:y+5,w:a.width,h});y+=h+15;
  for(const warning of record.warnings)y=flowParagraph(book,warning,y,{newPage});
  if(record.hingeCenters?.length)supplementTable(book,[documentLabel('Петля'),documentLabel('Деталь'),documentLabel('Слева'),documentLabel('Справа'),documentLabel('Снизу'),documentLabel('Сверху'),documentLabel('Центр присадки / петля')],[35,42,44,44,44,44,202],record.hingeCenters.map(h=>[
    h.number,h.partNumber,mm(h.left),mm(h.right),mm(h.bottom),mm(h.top),
    [h.source==='mounting-pair'?documentMessage`Центр пары · межосевое ${mm(h.spacing)} мм`:documentMessage`Центр чашки Ø${mm(h.diameter)} мм`,h.name].filter(Boolean).join('\n')
  ]),{y:y+5,newPage});
}

export function appendFrameFacadePages(book,report,{module='all'}={}){
  const records=frameRecords(report,module);for(const record of records)appendFrameRecord(book,record);return records;
}

export async function appendDocumentSupplements(book,report,{module='all',includeFrameFacades=false,includeCuttingPlans=false,cutting={},tick=async()=>{}}={}){
  const selected=module==='all'?null:report.modules.find(m=>m.number===module);
  if(module!=='all'&&!selected)throw Error(documentLabel('Выберите модуль для комплекта.'));
  if(includeFrameFacades){
    await tick(documentLabel('Чертежи рамочных фасадов'));
    for(const record of frameRecords(report,module)){await tick(documentMessage`${record.number} · Рамочный фасад`);appendFrameRecord(book,record);}
  }
  if(collectSpecialPanels(report,{module}).length){
    await tick(documentLabel('Столешницы и пристенки · размеры и вырезы'));
    appendSpecialPanelPages(book,report,{module});
  }
  if(includeCuttingPlans){
    await tick(documentLabel('Карты раскроя и спецификации'));
    await appendCuttingDocumentPages(book,report,{...cutting,module:selected,tick});
  }
}
