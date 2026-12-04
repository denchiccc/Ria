import {documentLabel} from './document-locale.js';
import {DocumentPages} from './document-pages.js';
import {cuttingEdges,cuttingPartKey,cuttingPartNumber,cuttingPlanMetrics} from './document-cutting-data.js';
import {cuttingEdgeModeLabel} from './cutting-size-label.js';
import {cuttingMapEdges,cuttingMapGrooveDash,cuttingMapGrooves,cuttingMapGrooveStrokes,cuttingMapOutlines,cuttingSawCenter} from './document-cutting-map-marks.js';
import {clearCuttingEdgeLabels,cuttingEdgeMarks} from './document-cutting-marks.js';
import {documentEdgeInventory} from './document-edge-inventory.js';
import {componentName} from './model-components.js';
import {productionPanelKey} from './part-identity.js';
import {appendNativeNotePages} from './document-native-notes.js';
import {cuttingGrainLabels} from './document-supplement-pages.js';
import {cuttingOriginOnRight,cuttingTopX} from './document-cutting-orientation.js';
import {mm} from './drawing-svg.js';
import {getLanguage} from './site-locale.js';
import {cncFaceSuffix,cncMachiningCaption,cncMachiningMark} from './cnc-machining-marks.js';

const template='sketchcut-reference';
const black='#000000',white='#ffffff',gray='#d3d3d3',light='#ececec',muted='#808080';
const portrait={width:595,height:842},landscape={width:842,height:595};
const palette=['#ffb859','#deffbf','#ffeb82','#ccffcc','#b8f7f2','#ccf2f5','#e5ff94','#e0ff9c',
  '#c9f7f5','#d6f7f5','#edff94','#f0ff91','#e3ff87','#d6ffb0','#ebffb2','#ebff99',
  '#ffeb4f','#deffc9','#ffde4f','#ffebc4','#e0ff8a','#ffe07d','#e0ffb5','#dbffab',
  '#ffdbad','#ffc7a6','#ccf5f7','#baf5f5','#ffe894','#cffff2','#ffb2bf','#e3ffd4',
  '#edffe3','#f0ffde','#dbffb2','#ffb885','#ffeb4f','#ffd1ba','#ffc78c','#ebffa3','#ebffdb','#ffe054','#b5f5f2','#b2f7f5'];
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const number=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3,useGrouping:false});
const measure=value=>number.format(Number.isFinite(value)?value:0);
const area=rect=>rect.cncArea??rect.width*rect.height;
const squareMetres=value=>measure(value/1e6)+documentLabel(' м.кв.');
const metres=value=>measure(value/1000)+documentLabel(' м.');
const natural=(a,b)=>a.localeCompare(b,'ru',{numeric:true});
const format=stock=>mm(stock.length)+' X '+mm(stock.width);
const pickStock=(group,sheet)=>sheet.stock??group.sheet;
const position=part=>cuttingPartNumber(part)||'—';
const displayDate=value=>clean(value).replace(/^(\d{4})-(\d{2})-(\d{2})$/u,'$3.$2.$1');
const widths=[260,264,398,646,572,827,729,219,295,295,551,572,259,322,263,367,572,572,572,572,572,572,572,572,572,572,263,263,572,572,572,432,896,632,646,630,726,556,516,727,737,279,269,612,522,899,753,778,602,778,617,548,551,729,596,923,578,559,572,327,367,327,572,438,277,556,612,479,612,562,336,543,613,252,252,525,252,926,613,602,612,612,409,477,356,613,500,775,523,501,469,375,549,375,572,632,612,646,520,684,556,841,583,760,760,610,703,899,737,778,728,602,630,551,618,797,578,737,693,1032,1037,686,848,634,630,1048,632,556,595,574,431,575,562,735,483,636,636,517,572,733,633,602,620,612,479,471,501,715,523,626,607,890,897,687,768,590,494,829,554,556,562,572,428,1019,500,1000,263];
// Advance widths for ASCII, Cyrillic and the printed technical symbols, in
// thousandths of an em from the same Open Sans face embedded in the PDF.
function textWidth(value,size){
  return [...String(value)].reduce((sum,c)=>{
    const cp=c.codePointAt(0);
    const idx=cp>=32&&cp<=126?cp-32:cp>=1040&&cp<=1103?95+cp-1040:[1025,1105,215,176,8470,8211,8212,183].indexOf(cp)+159;
    return sum+(idx===158?650:widths[idx]??650)*size/1000;
  },0);
}
function wrap(value,width,size){
  const result=[];
  for(const paragraph of String(value??'').split('\n')){
    let line='';
    for(const word of paragraph.trim().split(/\s+/u)){
      if(line&&textWidth(line+' '+word,size)>width){result.push(line);line='';}
      if(line)line+=' ';
      for(const c of word){
        if(line&&textWidth(line+c,size)>width){result.push(line.trimEnd());line='';}
        line+=c;
      }
    }
    result.push(line);
  }
  return result;
}
function write(book,value,x,y,{size=10,align='left',angle=0,color=black,maxWidth=Infinity,annotationKind,...metadata}={}){
  const width=textWidth(value,size);
  if(width>maxWidth)size*=maxWidth/width;
  const length=textWidth(value,size),offset=align==='center'?length/2:align==='right'?length:0;
  const rad=angle*Math.PI/180,baseX=x-offset*Math.cos(rad),baseY=y+offset*Math.sin(rad);
  book.text(value,baseX,baseY,size,false,color,{angle});
  Object.assign(book.current.items.at(-1),{font:'cutting',...metadata,...(annotationKind?{annotationKind}:{})});
  return {x:baseX,y:baseY,length,angle,size};
}
function rect(book,x,y,w,h,fill=white,stroke=black){
  book.rect(x,y,w,h,fill,stroke);
}
function border(book,x,y,w,h,width=1){
  book.current.items.push({kind:'path',points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],closed:true,fill:'none',color:black,width});
}
function path(book,points,{dash=[],width=.7,closed=false,fill='none',color=black,...metadata}={}){
  if(points.length>=2)book.current.items.push({kind:'path',points,closed,fill,color,width,dash,...metadata});
}
function edgeKey(edge){
  const {name,code}=componentName(edge.material);
  return JSON.stringify([clean(name).toLocaleLowerCase('ru'),clean(code),edge.thickness??null]);
}
const styleFor=index=>index===0?[]:index===1?[7,5]:index===2?[4,3]:[8,3,2,3+(index-3)*.8];
function strokeEdge(book,points,index,options={}){
  path(book,points,{width:options.width??(index===0?1:.72),dash:styleFor(index),annotationKind:'cutting-edge-mark',edgeType:index+1,...options});
}
function edgeTypes(placements){
  const types=new Map();
  for(const placement of placements){
    for(const edge of edgesOf(placement)){
      const key=edgeKey(edge);
      if(!types.has(key))types.set(key,{material:edge.material,thickness:edge.thickness});
    }
  }
  const sorted=[...types.entries()].sort(([,a],[,b])=>(b.thickness??0)-(a.thickness??0)||natural(a.material,b.material));
  return {types:sorted.map(([,item])=>item),edgeIndexes:new Map(sorted.map(([key],i)=>[key,i]))};
}
function edgesOf(placement){return placement.edges??cuttingEdges(placement.part,placement.rotation).edges;}
function modelPlacements(group){
  const placed=group.sheets.flatMap(sheet=>sheet.placements),omitted=(group.unplaced??[]).map(row=>row.manualPlacement).filter(Boolean);
  return [...placed,...omitted];
}
function partRows(placements){
  const grouped=new Map(),grainLabels=cuttingGrainLabels(placements);
  for(const placement of placements){
    const {part,rotation}=placement;
    const glue=placement.sizeAdjustment?.glueAllowance;
    const grainLabel=grainLabels.get(placement);
    const key=JSON.stringify([position(part),productionPanelKey(part)||cuttingPartKey(part),placement.width,placement.height,rotation,placement.grainGroup?.id,grainLabel,glue]);
    const row=grouped.get(key);
    if(row)row.quantity++;
    else grouped.set(key,{placement,quantity:1,position:position(part),
      name:[clean(part.name),grainLabel,glue>0?documentLabel('На склейку: +')+mm(glue)+documentLabel(' мм на сторону'):''].filter(Boolean).join(' · '),
      edges:edgesOf(placement),numbers:[part.number]});
  }
  return [...grouped.values()].sort((a,b)=>natural(a.position,b.position)||a.placement.width-b.placement.width||a.placement.height-b.placement.height||natural(a.name,b.name));
}
function normalizedRow(row){
  const {placement,edges}=row;
  const edge=side=>[...new Set(edges.filter(item=>item.side===side).map(item=>mm(item.thickness)+documentLabel('мм')+(item.partial?'*':'')))].join('/');
  return [row.position+(row.name?' ('+row.name+')':''),mm(placement.width),mm(placement.height),
    edge('bottom'),edge('top'),edge('left'),edge('right'),String(row.quantity)+(placement.rotation?' ('+placement.rotation+'°)':'')];
}
function newPage(book,group,title,kind,sheet=null){
  const map=kind==='map';
  const page={title,section:'production-cutting',...(map?landscape:portrait),items:[],productionCuttingTemplate:template,
    productionCuttingMaterial:group.material,productionCuttingRows:[],productionCuttingKind:kind,
    ...(map?{pdfRotation:90,cuttingOrigin:sheet.origin??'top-right',productionCuttingContinuation:false,productionCuttingSheet:sheet}:{})};
  book.pages.push(page);book.current=page;return page;
}
function header(book,group,stamp,{map=false}={}){
  const right=book.current.width-(map?32:23),dateX=map?393:300,readyX=map?592:410,thicknessX=map?592:380;
  write(book,documentLabel('МЕБЕЛЬ VIEW'),right-10,24,{size:11,align:'right',annotationKind:'cutting-brand'});
  const order=[clean(stamp.order),clean(stamp.client)].filter(Boolean).join(' · ');
  write(book,documentLabel('Заказ:   ')+order,35+(map?7:0),43,{maxWidth:dateX-55,annotationKind:'cutting-header'});
  const date=displayDate(stamp.dateText||stamp.date)||new Date().toLocaleDateString('ru-RU');
  write(book,documentLabel('Дата:   ')+date,dateX,43,{maxWidth:readyX-dateX-10,annotationKind:'cutting-header'});
  write(book,documentLabel('Дата готовности:   ')+displayDate(stamp.readyDate),readyX,43,{maxWidth:right-readyX-3,annotationKind:'cutting-header'});
  book.line(32,46,right,46,black,.65);
  const material=documentLabel('Материал:   ')+clean(group.material),lines=wrap(material,thicknessX-50,10);
  const baseline=57,extra=(lines.length-1)*12;
  for(const [i,line] of lines.entries())write(book,line,35+(map?7:0),baseline+i*12,{annotationKind:'cutting-header'});
  if(Number.isFinite(group.thickness))write(book,documentLabel('Толщина:   ')+mm(group.thickness)+documentLabel(' мм'),thicknessX,baseline,{maxWidth:right-thicknessX-3,annotationKind:'cutting-header'});
  book.line(32,60+extra,right,60+extra,black,1);
  return {x:32,y:16,w:right-32,h:44+extra,bottom:60+extra};
}

const grooveNames={get left(){return documentLabel('слева');},get right(){return documentLabel('справа');},get bottom(){return documentLabel('снизу');},get top(){return documentLabel('сверху');},get A(){return documentLabel('пласть A');},get B(){return documentLabel('пласть B');},get through(){return documentLabel('сквозной');},get internal(){return documentLabel('внутренний');}};
const grooveKey=path=>{
  const offset=path.edgeOffsets[0];
  return JSON.stringify([path.width,path.depth,path.widthKind,offset?.distance,path.side,offset?.side]);
};
function grooving(placements){
  const profiles=new Map();
  let count=0,length=0;
  for(const placement of placements){
    const paths=cuttingMapGrooves(placement),seen=new Set();
    for(const p of paths){
      if(seen.has(p.sourceOperationIndex))continue;
      seen.add(p.sourceOperationIndex);
      const offset=p.edgeOffsets[0],key=grooveKey(p);
      if(!profiles.has(key))profiles.set(key,{id:profiles.size+1,width:p.width,depth:p.depth,widthKind:p.widthKind,offset:offset?.distance,side:p.side,edge:grooveNames[offset?.side],count:0});
      profiles.get(key).count++;count++;
      if(p.length>0)length+=p.length;
      else if(p.sourceStraightSaw&&p.closed&&p.points.length===4)length+=Math.max(...p.points.map((point,i)=>Math.hypot(point[0]-p.points[(i+1)%4][0],point[1]-p.points[(i+1)%4][1])));
    }
  }
  return {profiles:[...profiles.values()],count,length};
}
function summaryMetrics(group,grooves){
  const sheets=group.sheets,stocks=sheets.map(sheet=>sheet.sourceStock??pickStock(group,sheet));
  const formats=[...new Set(stocks.map(format))].join(' / '),areas=[...new Set(stocks.map(s=>s.length*s.width))];
  const useCount=stocks.filter(stock=>stock.kind==='remnant').length,wholeCount=sheets.length-useCount;
  const stockArea=stocks.reduce((sum,stock)=>sum+stock.length*stock.width,0);
  const useArea=stocks.filter(stock=>stock.kind==='remnant').reduce((sum,stock)=>sum+stock.length*stock.width,0);
  const blanks=sheets.flatMap(sheet=>sheet.placements),partArea=blanks.reduce((sum,blank)=>sum+area(blank),0);
  const remnantArea=sheets.flatMap(sheet=>sheet.leftovers).filter(rect=>!rect.scrap).reduce((sum,rect)=>sum+area(rect),0);
  const operations=cuttingPlanMetrics(sheets);
  const left=[[documentLabel('Размер листа:'),formats],[documentLabel('Количество листов:'),wholeCount],[documentLabel('Площадь листа:'),areas.map(squareMetres).join(' / ')],
    [documentLabel('Площадь листов:'),squareMetres(stockArea-useArea)],[documentLabel('Кол-во используемых остатков:'),useCount],
    [documentLabel('Площадь используемых остатков:'),squareMetres(useArea)],[documentLabel('Длина резов:'),metres(operations.cutLength)]];
  const right=[[documentLabel('Количество деталей:'),blanks.length],[documentLabel('Площадь деталей:'),squareMetres(partArea)],[documentLabel('Площадь новых остатков:'),squareMetres(remnantArea)],
    [documentLabel('Площадь отходов:'),squareMetres(Math.max(0,stockArea-partArea-remnantArea))],[documentLabel('Длина пазов:'),metres(grooves.length)+' ['+grooves.count+']']];
  return {left,right};
}
function metricCell(book,label,value,x,y,labelWidth,valueWidth){
  rect(book,x,y,labelWidth,16,gray);rect(book,x+labelWidth,y,valueWidth,16,white);
  if(label)write(book,label,x+4,y+12,{size:9,maxWidth:labelWidth-8});
  if(value!==undefined)write(book,String(value),x+labelWidth+valueWidth-4,y+12,{size:9,align:'right',maxWidth:valueWidth-8});
}
function sectionTitle(book,value,x,y,w){
  rect(book,x,y,w,16,gray);write(book,value,x+w/2-2,y+12,{size:12,align:'center'});
}
function summaryPages(book,report,group,stamp,types,grooves,{cutting={}}={}){
  const metrics=summaryMetrics(group,grooves);
  const edges=documentEdgeInventory({parts:group.parts},{quantity:group.quantity??1});
  let page=newPage(book,group,documentLabel('Результаты · ')+group.material,'summary');
  const startPage=(kind,title)=>{page=newPage(book,group,title+' · '+group.material,kind);page.productionCuttingHeaderBounds=header(book,group,stamp);return page.productionCuttingHeaderBounds.bottom+20;};
  page.productionCuttingHeaderBounds=header(book,group,stamp);
  let y=page.productionCuttingHeaderBounds.bottom+20;
  sectionTitle(book,documentLabel('Результаты'),32,y,540);y+=16;
  for(let i=0;i<7;i++){
    metricCell(book,...(metrics.left[i]||['',undefined]),32,y,170,100);
    metricCell(book,...(metrics.right[i]||['',undefined]),302,y,170,100);
    y+=16;
  }
  const detailsTop=y+16;
  if(cutting.printEdgeMarks!==false){
    sectionTitle(book,documentLabel('Кромки'),32,detailsTop,260);
    for(const [index,type] of types.slice(0,4).entries()){
      const y=detailsTop+16+index*16;
      rect(book,32,y,200,16,white);rect(book,232,y,60,16,white);
      const label=[documentLabel('Тип ')+(index+1),mm(type.thickness),type.material].join('  ');
      write(book,label,35,y+12,{size:10,maxWidth:194});
      strokeEdge(book,[[242,y+8],[282,y+8]],index,{width:index===0?2:1.2});
    }
  }
  const project=clean(stamp.product||report.title);
  const info=[stamp.information,project].filter(Boolean).join('\n');
  const infoTop=detailsTop+16,infoLines=wrap(info,258,9).filter(Boolean);
  const boxHeight=149;
  sectionTitle(book,documentLabel('Информация:'),300,detailsTop,272);rect(book,300,infoTop,272,boxHeight,white);
  infoLines.slice(0,10).forEach((line,i)=>write(book,line,305,infoTop+13+i*13,{size:9}));
  const adjustments=modelPlacements(group).map(placement=>placement.sizeAdjustment).filter(Boolean);
  let optionsBottom=infoTop+boxHeight;
  if(adjustments.length){
    const modes=new Set(adjustments.map(adjustment=>[cuttingEdgeModeLabel(adjustment),
      adjustment.glueAllowance?documentLabel('Склейка +')+mm(adjustment.glueAllowance)+documentLabel(' мм на сторону'):''].filter(Boolean).join(' · ')));
    const description=modes.size>1?documentLabel('Поправки различаются по деталям.'):modes.values().next().value;
    const optionsY=optionsBottom+12;
    sectionTitle(book,documentLabel('Размеры заготовок'),300,optionsY,272);
    const lines=wrap(description,262,9);
    if(modes.size>1){
      const placed=group.sheets.flatMap(sheet=>sheet.placements).filter(p=>p.sizeAdjustment);
      if(placed.length){
        const deducted=placed.filter(p=>p.sizeAdjustment.subtractEdges).length;
        lines.push(...wrap(documentLabel('Заготовок на картах с вычетом кромки — ')+deducted+documentLabel(', без вычета — ')+(placed.length-deducted)+'.',262,9));
      }
    }
    lines.forEach((line,index)=>write(book,line,305,optionsY+29+index*12,{size:9,annotationKind:'cutting-size-settings'}));
    optionsBottom=optionsY+20+lines.length*12;
  }
  let grooveY=detailsTop+Math.max(96,(Math.min(types.length,4)+2)*16);
  const groups=cutting.printGrooves===false?[]:grooves.profiles;
  if(groups.length===1&&groups[0].widthKind==='width'){
    const {offset,depth,width}=groups[0];
    sectionTitle(book,documentLabel('Пазы'),32,grooveY,260);
    rect(book,222,grooveY+16,70,48,white);
    for(const [i,[title,value]] of [[documentLabel('Отступ'),offset],[documentLabel('Глубина'),depth],[documentLabel('Ширина'),width]].entries()){
      const y=grooveY+16+i*16;
      rect(book,32,y,150,16,gray);rect(book,182,y,40,16,white);
      write(book,title,35,y+12);write(book,mm(value),202,y+12,{align:'center'});
    }
    for(const delta of [0,2])path(book,[[232,grooveY+40+delta],[282,grooveY+40+delta]],{width:.48,dash:cuttingMapGrooveDash});
  }else if(groups.length){
    sectionTitle(book,documentLabel('Пазы'),32,grooveY,260);grooveY+=16;
    for(const groove of groups.slice(0,8)){
      const label=['П'+groove.id,groove.widthKind==='width'?documentLabel('ширина ')+mm(groove.width):documentLabel('габарит ')+mm(groove.width),documentLabel('глубина ')+mm(groove.depth),
        Number.isFinite(groove.offset)?documentLabel('отступ ')+mm(groove.offset):'',groove.edge,grooveNames[groove.side]].filter(Boolean).join(' · ');
      rect(book,32,grooveY,260,16,white);write(book,label,36,grooveY+12,{size:9,maxWidth:235});
      write(book,String(groove.count),286,grooveY+12,{size:9,align:'right'});
      grooveY+=16;
    }
  }
  if(edges.rows.length){
    const columns=[362,82,96],headerCells=[documentLabel('Кромка'),documentLabel('Участков'),documentLabel('Чистая, м')];
    const cells=(values,at,fill)=>{
      let x=32;
      for(const [index,value] of values.entries()){
        const width=columns[index];
        rect(book,x,at,width,16,fill);
        write(book,String(value),x+4,at+12,{size:9,maxWidth:width-8});
        x+=width;
      }
    };
    const edgeHeader=at=>{
      sectionTitle(book,documentLabel('Кромка на партию'),32,at,540);
      cells(headerCells,at+16,gray);
      return at+32;
    };
    let at=Math.max(grooveY+(groups.length===1&&groups[0].widthKind==='width'?64:0),optionsBottom)+20;
    if(at>726)at=startPage('summary-detail',documentLabel('Результаты · продолжение'));
    at=edgeHeader(at);
    for(const row of edges.rows){
      if(at>774)at=edgeHeader(startPage('summary-detail',documentLabel('Результаты · продолжение')));
      const bandDimensions=[row.width,row.thickness].filter(Number.isFinite).map(mm).join(' × ');
      const band=row.material+(bandDimensions?' · '+bandDimensions+documentLabel(' мм'):'');
      cells([band,row.segments,measure(row.cleanMetres)],at,white);
      at+=16;
    }
    for(const line of edges.warnings.flatMap(warning=>wrap(warning,532,9))){
      if(at>774)at=startPage('summary-detail',documentLabel('Результаты · продолжение'));
      write(book,line,36,at+12,{size:9});
      at+=12;
    }
  }
  if(types.length>4||groups.length>8||infoLines.length>10){
    let at=startPage('summary-detail',documentLabel('Результаты · продолжение'));
    const add=(title,lines)=>{
      if(!lines.length)return;
      for(const [index,line] of lines.entries()){
        if(at>774)at=startPage('summary-detail',documentLabel('Результаты · продолжение'));
        if(!index||at===page.productionCuttingHeaderBounds.bottom+20){sectionTitle(book,title,32,at,540);at+=16;}
        rect(book,32,at,540,16,white);write(book,line,36,at+12,{size:9,maxWidth:530});at+=16;
      }
      at+=12;
    };
    add(documentLabel('Кромки'),types.slice(4).map((type,i)=>[documentLabel('Тип ')+(i+5),mm(type.thickness)+documentLabel(' мм'),type.material].join(' · ')));
    add(documentLabel('Пазы'),groups.slice(8).map(g=>['П'+g.id,documentLabel('ширина ')+mm(g.width),documentLabel('глубина ')+mm(g.depth),documentLabel('отступ ')+mm(g.offset),g.edge,grooveNames[g.side],String(g.count)+documentLabel(' шт.')].filter(Boolean).join(' · ')));
    add(documentLabel('Информация'),infoLines.slice(10));
  }
}

function tableDimension(book,value,x,y,{size,maxWidth,types,edgeIndexes,...metadata}){
  const item=write(book,value,x,y,{size,align:'center',maxWidth,annotationKind:'cutting-table-cell',...metadata});
  const left=item.x,right=item.x+item.length,top=item.y-item.size*.74,bottom=item.y;
  for(const edge of types){
    const type=edgeIndexes.get(edgeKey(edge));
    if(type===undefined)continue;
    const points={
      top:[[left,top-1.6],[right,top-1.6]],bottom:[[left,bottom+1.6],[right,bottom+1.6]],
      left:[[left-1.6,top],[left-1.6,bottom]],right:[[right+1.6,top],[right+1.6,bottom]],
    };
    strokeEdge(book,points[edge.side],type,{
      width:item.size>11&&type===0?1.05:.65,partNumber:metadata.partNumber,dimensionSide:metadata.dimensionSide,edgeSide:edge.side,
    });
  }
}
function sideEdges(row,sides){
  return sides.flatMap(side=>row.edges.filter(edge=>edge.side===side&&!edge.partial).slice(0,1));
}
function piecesOnPage(rows,start,y,nameWidth){
  let height=18,end=start;
  while(end<rows.length){
    const rowHeight=Math.max(25,wrap(rows[end].name,nameWidth,10).length*12+9);
    if(y+height+rowHeight>790&&end>start)break;
    height+=rowHeight;end++;
  }
  return end;
}
function mapPosition(row){
  const machining=row.placement.cncMachining;
  return row.position+cncFaceSuffix(machining?.topFace,machining?.backOperations);
}
function grooveTag(book,cx,baseline,size,count){
  for(let i=0;i<Math.min(count,2);i++){
    const x=cx+i*size*.3,h=size*.42;
    path(book,[[x,baseline-h],[x,baseline],[x+size*.18,baseline],[x+size*.18,baseline-h]],{width:.5,annotationKind:'cutting-groove-tag'});
  }
}
function drawRows(book,rows,x,y,columns,{map=false,edgeIndexes,cutting={},rowStart=0}={}){
  const width=columns.reduce((sum,value)=>sum+value,0),headerHeight=map?16:18,headSize=map?7.6:11;
  const headers=map?['#',documentLabel('Длина'),documentLabel('Ширина'),documentLabel('Кол-во'),documentLabel('ДО')]:['#',documentLabel('Длина'),documentLabel('Ширина'),documentLabel('Кол-во'),documentLabel('Поворот'),documentLabel('Наименование'),documentLabel('ДО')];
  const starts=[x];for(const column of columns)starts.push(starts.at(-1)+column);
  const center=index=>(starts[index]+starts[index+1])/2;
  for(const [i,header] of headers.entries()){
    rect(book,starts[i],y,columns[i],headerHeight,gray);
    write(book,header,center(i),y+(map?10:13),{size:headSize,align:'center',maxWidth:columns[i]-4});
  }
  const top=y;
  y+=headerHeight;
  for(const [index,row] of rows.entries()){
    const p=row.placement,mainSize=map?9:14,name=map?[]:wrap(row.name,columns[5]-8,10);
    const rowHeight=map?16:Math.max(25,name.length*12+9);
    const bodyFill=map?white:(rowStart+index)%2?light:white;
    for(const [i,column] of columns.entries())rect(book,starts[i],y,column,rowHeight,i===0&&!map?gray:bodyFill);
    const baseline=y+(map?10:14),ref={partNumber:position(p.part),sourceNumbers:row.numbers};
    write(book,mapPosition(row),center(0),baseline+(map?0:3),{size:mainSize,align:'center',maxWidth:columns[0]-6,annotationKind:'cutting-table-cell',column:0,...ref});
    const grooves=cutting.printGrooves===false||map?[]:cuttingMapGrooves(p);
    if(grooves.length){
      const grooveCounts={x:0,y:0};
      for(const groove of new Map(grooves.map(groove=>[groove.sourceOperationIndex,groove])).values()){
        const horizontal=groove.sourceSawAxis!=='vertical';
        if(horizontal===(p.rotation%180===0))grooveCounts.x++;else grooveCounts.y++;
      }
      if(grooveCounts.x)grooveTag(book,starts[1]+5,baseline,mainSize,grooveCounts.x);
      if(grooveCounts.y)grooveTag(book,starts[2]+5,baseline,mainSize,grooveCounts.y);
    }
    const dimensions=[[p.width,['top','bottom']],[p.height,['left','right']]];
    for(const [i,[value,sides]] of dimensions.entries()){
      tableDimension(book,mm(value),center(i+1),baseline,{size:mainSize,maxWidth:columns[i+1]-(grooves.length?22:6),edgeIndexes,
        types:cutting.printEdgeMarks===false?[]:sideEdges(row,sides),column:i+1,dimensionSide:i?'vertical':'horizontal',...ref});
    }
    write(book,String(row.quantity),center(3),baseline,{size:mainSize,align:'center',maxWidth:columns[3]-6,annotationKind:'cutting-table-cell',column:3,...ref});
    if(!map){
      if(p.rotation)write(book,p.rotation+'°',center(4),baseline,{size:mainSize,align:'center'});
      name.forEach((line,i)=>write(book,line,starts[5]+4,y+13+i*12,{size:10}));
      const mark=15;rect(book,center(6)-mark/2,y+(rowHeight-mark)/2,mark,mark,'none',black);
    }
    y+=rowHeight;
  }
  return {x,y:top,w:width,h:y-top,columns};
}
function hatch(book,rect){
  if(!(rect.w>0&&rect.h>0))return;
  for(let start=-rect.h;start<rect.w;start+=20){
    const x=rect.x+Math.max(0,start),y=rect.y+rect.h-Math.max(0,-start);
    const len=Math.min(rect.x+rect.w-x,y-rect.y);
    if(len>0)book.line(x,y,x+len,y-len,muted,.45);
  }
}
function blankFill(row,cutting,index){
  if(cutting.printMode==='outline')return white;
  const label=position(row.part),parsed=/^\d+$/u.test(label)?Number(label)-1:index;
  const color=palette[((parsed%palette.length)+palette.length)%palette.length];
  if(cutting.printMode!=='mono')return color;
  const rgb=[1,3,5].map(start=>parseInt(color.slice(start,start+2),16));
  return '#'+Math.round(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]).toString(16).repeat(3);
}
function grooveMark(book,geometry,partNumber){
  path(book,geometry.points,{closed:geometry.closed,dash:cuttingMapGrooveDash,width:.48,
    annotationKind:'cutting-groove',partNumber,grooveId:geometry.id,grooveSide:geometry.side,grooveWidth:geometry.width,
    grooveDepth:geometry.depth,grooveThrough:geometry.through,grooveMachiningKind:geometry.machiningKind,
    grooveSourceKind:geometry.sourceKind,sourceOperationIndex:geometry.sourceOperationIndex});
}
function mapDimensionSize(box,value,otherLength){
  return Math.min(14,(box-4)/Math.max(1,textWidth(value,1)),(otherLength-2)*.56);
}
function markBounds(points){
  const xs=points.map(point=>point[0]),ys=points.map(point=>point[1]);
  return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
}
const intersects=(a,b,pad=0)=>a.left<b.right+pad&&a.right>b.left-pad&&a.top<b.bottom+pad&&a.bottom>b.top-pad;
// A label may interrupt a long band, but must leave a visible mark even on the short end of a rail.
const hidesBand=(box,band)=>band.left>=box.left-2&&band.right<=box.right+2&&band.top>=box.top-2&&band.bottom<=box.bottom+2;
function segmentBounds({points,closed}){
  const segments=points.slice(1).map((point,i)=>markBounds([points[i],point]));
  if(closed)segments.push(markBounds([points.at(-1),points[0]]));
  return segments;
}
function dimensionPosition(r,value,size,angle,occupied,edgeBounds,bandBounds){
  const vertical=angle===90,space=vertical?r.w:r.h,textArea=vertical?r.h:r.w;
  for(let font=size;font>=5.5;font-=1){
    const labelWidth=textWidth(value,font),base=font*.82+1,depth=2;
    let fallback;
    for(const shift of [0,2,4,7,11,16,22]){
      const across=base+shift;
      if(across+depth>space-1)continue;
      for(const fraction of [.5,.33,.67,.2,.8]){
        const along=textArea*fraction;
        if(along-labelWidth/2<2||along+labelWidth/2>textArea-2)continue;
        const x=r.x+(vertical?across:along),y=r.y+(vertical?along:across);
        const box=vertical?{left:x-font*.82,right:x+depth,top:y-labelWidth/2,bottom:y+labelWidth/2}
          :{left:x-labelWidth/2,right:x+labelWidth/2,top:y-font*.82,bottom:y+depth};
        if(occupied.some(other=>intersects(box,other,1.2)))continue;
        const candidate={x,y,size:font,box};
        if(!edgeBounds.some(other=>intersects(box,other,2)))return candidate;
        if(!bandBounds.some(band=>hidesBand(box,band)))fallback??=candidate;
      }
    }
    // Keep this font size on a crowded blank. The band mark can break around the label.
    if(fallback)return fallback;
  }
  return null;
}

const cncPrintColor=(type,mode)=>mode==='mono'||mode==='outline'?black:cncMachiningMark(type).color;

function cncOperationPaths(machining,r,scale,cutting){
  if(!machining)return [];
  const project=([x,y])=>[r.x+x*scale,r.y+r.h-y*scale];
  const holes=machining.holes.map(({center,diameter,fastenerType})=>{
    const points=Array.from({length:20},(_,i)=>{
      const angle=i*Math.PI/10;
      return project([center[0]+diameter/2*Math.cos(angle),center[1]+diameter/2*Math.sin(angle)]);
    });
    return {points,closed:true,color:cncPrintColor(fastenerType,cutting.printMode)};
  });
  if(cutting.printGrooves===false)return holes;
  return [...holes,...machining.grooves.map(loop=>({points:loop.map(project),closed:true,color:cncPrintColor('groove',cutting.printMode)}))];
}

function drawBlank(book,placement,r,types,cutting,index,scale,drawBorders){
  const partNumber=position(placement.part),machining=placement.cncMachining;
  const label='#'+partNumber+'.'+cncFaceSuffix(machining?.topFace,machining?.backOperations),edges=edgesOf(placement);
  const coordinates={x:r.x,y:r.y,scale};
  const grooves=machining||cutting.printGrooves===false?[]:cuttingMapGrooves(placement,coordinates);
  const grooveStrokes=cuttingMapGrooveStrokes(grooves,{x:r.x,y:r.y,width:r.w,height:r.h});
  const outlines=cuttingMapOutlines(placement,coordinates);
  const cncPaths=cncOperationPaths(machining,r,scale,cutting);
  const occupied=[...grooveStrokes,...outlines,...cncPaths].flatMap(segmentBounds);
  const indexMap=types.edgeIndexes,hasEdges=cutting.printEdgeMarks!==false;
  const mapEdges=hasEdges?cuttingMapEdges({...placement,edges}):[];
  if(placement.cncOutline){
    const {outline,cutouts,label:tag}=placement.cncOutline;
    const project=([x,y])=>[r.x+x*scale,r.y+r.h-y*scale];
    const contours=[outline,...cutouts].map(points=>({points:points.map(project),closed:true,kind:'outline'}));
    for(const [i,contour] of contours.entries())path(book,contour.points,{closed:true,width:.62,fill:i?gray:blankFill(placement,cutting,index)});
    for(const operation of cncPaths)path(book,operation.points,{...operation,width:1,annotationKind:'cnc-machining'});
    const marks=cuttingEdgeMarks({...placement,edges:mapEdges},{...coordinates,contours,grooves:[]});
    const labelBounds=[];
    if(tag){
      const [x,y]=project([tag.x,tag.y]),size=tag.font*scale,angle=tag.vertical?90:0;
      const render=(value,offset,font,annotationKind)=>{
        const [tx,ty]=tag.vertical?[x+offset,y]:[x,y+offset],half=textWidth(value,font)/2;
        const box=tag.vertical?{left:tx-font*.82,right:tx+1,top:ty-half,bottom:ty+half}:
          {left:tx-half,right:tx+half,top:ty-font*.82,bottom:ty+1};
        if(occupied.some(other=>intersects(box,other,1)))return;
        write(book,value,tx,ty,{size:font,align:'center',angle,partNumber,annotationKind});
        labelBounds.push(box);
      };
      if(size>=4)render(label,-size*.12,size,'cutting-part-position');
      if(size>=7)render(tag.size,size*1.05,size*.78);
    }
    for(const mark of clearCuttingEdgeLabels(marks,labelBounds)){
      const type=indexMap.get(edgeKey(mark.edge));
      if(type!==undefined)strokeEdge(book,mark.points,type,{partNumber,width:.85,edgeSide:mark.edge.side});
    }
    return;
  }
  const contours=placement.cncRectangle?[{kind:'outline',closed:true,points:[[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]]}]:undefined;
  const edgeMarks=mapEdges.length?cuttingEdgeMarks({...placement,edges:mapEdges},{...coordinates,grooves:grooveStrokes,contours}):[];
  const edgeBounds=edgeMarks.flatMap(segmentBounds);
  const bandBounds=edgeMarks.map(mark=>markBounds(mark.points));
  const labelBounds=[];
  rect(book,r.x,r.y,r.w,r.h,blankFill(placement,cutting,index),'none');
  for(const outline of outlines)path(book,outline.points,{closed:outline.closed,width:.62,color:muted,annotationKind:'cutting-actual-contour',partNumber});
  for(const operation of cncPaths)path(book,operation.points,{...operation,width:1,annotationKind:'cnc-machining'});
  for(const groove of grooveStrokes)grooveMark(book,groove,partNumber);
  if(grooves.length)(book.current.productionCuttingGrooveMarks??=[]).push({partNumber,paths:grooves});
  if(drawBorders)border(book,r.x,r.y,r.w,r.h,.6);
  const ws=mm(placement.width),hs=mm(placement.height),wSize=mapDimensionSize(r.w,ws,r.h),hSize=mapDimensionSize(r.h,hs,r.w);
  const tagSize=Math.min(10,(r.w-4)/Math.max(textWidth(label,1),1),(r.h-2)*.65);
  const vertical=tagSize<6&&r.w>=9&&r.h>=textWidth(label,7)+4;
  for(const [value,size,angle,dimensionValue,dimensionSide] of [
    [ws,wSize,0,placement.width,'horizontal'],
    [hs,vertical&&r.w<17?0:hSize,90,placement.height,'vertical']
  ]){
    const label=dimensionPosition(r,value,size,angle,[...occupied,...labelBounds],edgeBounds,bandBounds);
    if(!label)continue;
    write(book,value,label.x,label.y,{size:label.size,align:'center',angle,annotationKind:'cutting-side-dimension',dimension:dimensionValue,partNumber,dimensionSide});
    labelBounds.push(label.box);
  }
  const tagX=r.x+r.w-3,tagY=r.y+r.h-3;
  const drawTag=(size,angle,x,y,avoidEdges)=>{
    const length=textWidth(label,size),height=size*.82;
    const box=angle===90?{left:x-height,right:x+2,top:y-length,bottom:y}
      :{left:x-length,right:x,top:y-height,bottom:y+2};
    if(box.left<r.x+1||box.right>r.x+r.w-1||box.top<r.y+1||box.bottom>r.y+r.h-1
      ||[...occupied,...labelBounds].some(other=>intersects(box,other,1.2))
      ||(avoidEdges?edgeBounds.some(other=>intersects(box,other,2)):bandBounds.some(band=>hidesBand(box,band))))return false;
    write(book,label,x,y,{align:angle===90?'left':'right',size,angle,partNumber,annotationKind:'cutting-part-position'});
    labelBounds.push(box);
    return true;
  };
  const tryTag=avoidEdges=>{
    for(const size of [tagSize,Math.min(8,tagSize),Math.min(6,tagSize)]){
      if(size<5.5)continue;
      const length=textWidth(label,size),low=r.y+size+2,mid=r.y+r.h/2+size/3;
      for(const y of [tagY,low,mid,tagY-11]){
        for(const x of [tagX,r.x+length+3,r.x+(r.w+length)/2])if(drawTag(size,0,x,y,avoidEdges))return true;
      }
    }
    for(const size of [7,5.5])for(const x of [tagX,r.x+size+2,r.x+r.w/2]){
      if(drawTag(size,90,x,tagY,avoidEdges))return true;
    }
  };
  if(!tryTag(true)&&edgeMarks.length)tryTag(false);
  if(edgeMarks.length){
    const marks=clearCuttingEdgeLabels(edgeMarks,labelBounds);
    for(const mark of marks){
      const type=indexMap.get(edgeKey(mark.edge));
      if(type!==undefined)strokeEdge(book,mark.points,type,{partNumber,width:.85,edgeSide:mark.edge.side});
    }
    if(marks.length)(book.current.productionCuttingEdgeMarks??=[]).push({partNumber,marks});
  }
}

function cutPhase(cut){
  return cut.stage.startsWith('trim-')?documentLabel('Обрезка'):cut.stage==='strip'?documentLabel('Отделить полосы'):documentLabel('Раскрой деталей');
}
function cutPhaseText(cuts){
  const groups=[];
  for(const {sequence,stage} of cuts){
    const title=cutPhase({stage}),previous=groups.at(-1);
    if(previous?.title===title)previous.last=sequence;
    else groups.push({title,first:sequence,last:sequence});
  }
  return groups.map(({title,first,last})=>`${title} Р${first}${first!==last?documentLabel('–Р')+last:''}`).join(' · ');
}

// Label strips in the map margins when the numbers fit without overlap.
function printStripNumber(book,cut,map,[a,b],used,rightDatum){
  if(cut.stage!=='strip')return;
  const size=7,text='Р'+cut.sequence,length=textWidth(text,size),horizontal=cut.axis==='y';
  const x=horizontal?Math.min(a[0],b[0])-4:Math.round((a[0]+b[0])/2),y=horizontal?(a[1]+b[1])/2+2:map.y-5;
  if(!horizontal&&(rightDatum?x+length/2>map.x+map.w-14:x-length/2<map.x+14))return;
  const left=horizontal?x-length:x-length/2,right=horizontal?x:x+length/2;
  const box={left,right,top:y-size,bottom:y+1};
  if(left<3||used.some(other=>intersects(box,other,2)))return;
  write(book,text,x,y,{size,align:horizontal?'right':'center',annotationKind:'cutting-saw-number',cutSequence:cut.sequence});
  used.push(box);
}

function mapLegend(book,{title,rows},x,y,width,start=0,bottom=567){
  if(start>=rows.length||y+30>bottom)return {index:start,y};
  sectionTitle(book,title,x,y,width);
  y+=16;
  let index=start;
  while(index<rows.length&&y+14<=bottom){
    const {label,band,color}=rows[index],sample=band!==undefined||color;
    rect(book,x,y,width,14,white);
    write(book,label,x+5,y+10,{size:8,maxWidth:width-(sample?42:10)});
    const example=[[x+width-36,y+7],[x+width-5,y+7]];
    if(band!==undefined)strokeEdge(book,example,band,{width:1});
    else if(color)path(book,example,{color,width:1.5});
    index++;y+=14;
  }
  return {index,y:y+8};
}

function cncMapLegends(sheet,types,cutting){
  const bands=cutting.printEdgeMarks===false?[]:types.types.map(({material,thickness},band)=>({band,
    label:[material,Number.isFinite(thickness)&&mm(thickness)+documentLabel(' мм')].filter(Boolean).join(' · ')}));
  const en=getLanguage()==='en',say=(ru,value)=>en?value:ru;
  const operations=new Set();
  for(const {cncMachining} of sheet.placements){
    if(!cncMachining)continue;
    for(const {fastenerType} of cncMachining.holes)operations.add(fastenerType??'hole');
    if(cutting.printGrooves!==false&&cncMachining.grooves.length)operations.add('groove');
  }
  const faces=[];
  if(sheet.placements.some(p=>p.cncMachining?.topFace==='B'))faces.push({label:say('B · пласть B сверху','B · face B up')});
  if(sheet.placements.some(p=>p.cncMachining?.backOperations))faces.push({label:say('* · обработки на обороте','* · backside operations')});
  const machining=[...operations].map(type=>({label:cncMachiningCaption(type,say),color:cncPrintColor(type,cutting.printMode)}));
  return [{title:documentLabel('Кромки'),rows:bands},{title:say('Обработка сверху','Top-side machining'),rows:[...machining,...faces]}].filter(item=>item.rows.length);
}

function mapPage(book,group,sheet,stock,stamp,types,colorOrder,options){
  const {cutting={},cuttingPlan}=options;
  const workshop=(cuttingPlan?.optimization?.priority??cutting.optimization)==='workshop';
  const numberCuts=(workshop||cutting.operators)&&sheet.cuts.length>0;
  const page=newPage(book,group,group.material+documentLabel(' · карта ')+sheet.number,'map',sheet);
  page.productionCuttingHeaderBounds=header(book,group,stamp,{map:true});
  const top=page.productionCuttingHeaderBounds.bottom+17,scale=Math.min(590/stock.length,(514-top)/stock.width);
  const map={x:37,y:top,w:stock.length*scale,h:stock.width*scale,scale};
  const mapX=(x,width=0)=>map.x+cuttingTopX(sheet.origin,stock.length,x,width)*scale;
  const point=(x,y)=>[mapX(x),map.y+y*scale];
  const region=r=>({x:mapX(r.x,r.width),y:map.y+r.y*scale,w:r.width*scale,h:r.height*scale});
  rect(book,map.x,map.y,map.w,map.h,gray,'none');
  for(const offcut of sheet.leftovers){
    const r=region(offcut);rect(book,r.x,r.y,r.w,r.h,white,'none');hatch(book,r);if(stock.kerf>0)border(book,r.x,r.y,r.w,r.h,.45);
    if(offcut.scrap||r.w<14||r.h<9)continue;
    const size=Math.min(9,r.h*.7,r.w*.23);
    if(size<5)continue;
    write(book,mm(offcut.width),r.x+r.w/2,r.y+size+1,{size,align:'center',maxWidth:r.w-4,annotationKind:'cutting-offcut-dimension'});
    if(r.h>=17)write(book,mm(offcut.height),r.x+size+1,r.y+r.h/2,{size,angle:90,align:'center',maxWidth:r.h-4,annotationKind:'cutting-offcut-dimension'});
  }
  for(const [index,placement] of sheet.placements.entries())drawBlank(book,placement,region(placement),types,cutting,colorOrder.get(position(placement.part))??index,scale,stock.kerf>0||Boolean(sheet.toolDiameter));
  border(book,map.x,map.y,map.w,map.h,1.3);
  const rightDatum=cuttingOriginOnRight(sheet.origin),originX=mapX(0);
  const trimSide=stock.trimSides?.[rightDatum?'right':'left']??stock.trim,trimTop=stock.trimSides?.top??stock.trim;
  if(trimSide>0||trimTop>0){
    book.line(originX,map.y-1,originX,map.y-9,black,.65);
    if(trimSide>0)write(book,mm(trimSide),originX+(rightDatum?-2:2),map.y-3,{size:7,align:rightDatum?'right':'left',annotationKind:'cutting-trim-dimension'});
    if(trimTop>0)write(book,mm(trimTop),originX+(rightDatum?4:-4),map.y+11,{size:7,align:rightDatum?'left':'right',annotationKind:'cutting-trim-dimension'});
  }
  const first=sheet.cuts.find(cut=>!cut.stage.startsWith('trim-')),numberBoxes=[];
  for(const cut of sheet.cuts){
    const at=cuttingSawCenter(cut),a=cut.axis==='x'?point(at,cut.from):point(cut.from,at),b=cut.axis==='x'?point(at,cut.to):point(cut.to,at);
    path(book,[a,b],{width:.46,color:'#494d51',annotationKind:'cutting-saw-line',cutSequence:cut.sequence,
      cutAxis:cut.axis,cutStage:cut.stage,firstWorkingCut:cut===first});
    if(numberCuts)printStripNumber(book,cut,map,[a,b],numberBoxes,rightDatum);
  }
  const tableX=647,tableWidth=163;
  const rows=partRows(sheet.placements),tableY=top+5;
  const remainingLegends=[];
  let legendY=tableY;
  if(cutting.printMapParts!==false){
    write(book,documentLabel('Детали'),tableX+tableWidth/2,tableY-5,{size:10,align:'center'});
    const first=Math.min(rows.length,Math.floor((514-tableY-16)/16));
    const positionWidth=Math.min(53,Math.max(27,...rows.map(row=>Math.ceil(textWidth(mapPosition(row),8)+6))));
    const dimensionWidth=(113-positionWidth)/2;
    page.productionCuttingTableBounds=drawRows(book,rows.slice(0,first),tableX,tableY,[positionWidth,dimensionWidth,dimensionWidth,38,12],{map:true,...types,cutting});
    page.productionCuttingRows=rows.slice(0,first).map(normalizedRow);
    if(first<rows.length)write(book,documentLabel('Продолжение на следующем листе'),tableX,tableY+(first+1)*16+9,{size:7.5,maxWidth:tableWidth});
    legendY=tableY+(first+1)*16+(first<rows.length?17:8);
  }
  if(sheet.toolDiameter){
    for(const legend of cncMapLegends(sheet,types,cutting)){
      const drawn=mapLegend(book,legend,tableX,legendY,tableWidth);
      if(drawn.index<legend.rows.length)remainingLegends.push({legend,start:drawn.index});
      legendY=drawn.y;
    }
  }
  const repeat=sheet.repeatQuantity??(cuttingPlan?.quantity!==undefined?1:Math.max(1,Number.isSafeInteger(Number(stamp.quantity))?Number(stamp.quantity):1));
  const maxNumber=Math.max(...group.sheets.map(row=>row.number));
  const totalArea=sheet.placements.reduce((sum,p)=>sum+area(p),0),used=totalArea/(stock.length*stock.width)*100;
  const stockName=stock.kind==='remnant'||Number.isSafeInteger(stock.quantity)?'   |   '+(stock.kind==='remnant'?documentLabel('Остаток '):documentLabel('Лист в наличии '))+clean(stock.id?.split(' [')[0]):'';
  const footer=map.y+map.h+21;
  book.line(map.x+5,footer,map.x+map.w+5,footer,black,.65);
  const reference=options.sheetReferences?.get(sheet);
  write(book,(reference?reference+' · ':'')+format(stock)+'  -  '+sheet.number+'  ('+maxNumber+documentLabel(')   |   Кол-во - ')+repeat+stockName,map.x+26,footer+15,
    {size:12,maxWidth:Math.max(160,tableX-map.x-31),annotationKind:'cutting-header'});
  write(book,documentLabel('Количество деталей ')+sheet.placements.length+documentLabel('   |   Площадь деталей - ')+squareMetres(totalArea)+'   |   '+used.toFixed(3)+' %',map.x+26,footer+30,
    {size:12,maxWidth:Math.max(160,tableX-map.x-31),annotationKind:'cutting-metrics'});
  if(numberCuts){
    write(book,cutPhaseText(sheet.cuts),map.x+26,footer+45,
      {size:8.5,maxWidth:Math.max(160,tableX-map.x-31),annotationKind:'cutting-sequence-summary'});
  }
  if(sheet.toolDiameter){
    const diameters=sheet.toolDiameters??[sheet.toolDiameter];
    const title=diameters.length===1?documentLabel('Фреза'):documentLabel('Фрезы');
    write(book,title+' '+diameters.map(d=>'Ø'+mm(d)).join(' / ')+documentLabel(' мм'),map.x+26,footer+45,
      {size:9,maxWidth:Math.max(160,tableX-map.x-31)});
  }
  page.productionCuttingMapBounds=map;
  page.productionCuttingMetrics={...cuttingPlanMetrics([sheet]),utilization:used,repeatQuantity:repeat};
  return {rows,first:page.productionCuttingRows.length,remainingLegends};
}
function mapContinuation(book,group,sheet,stamp,rows,start,types,cutting,cancelled){
  const columns=[40,70,70,70,50,200,40];
  while(start<rows.length){
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    const page=newPage(book,group,group.material+documentLabel(' · карта ')+sheet.number+documentLabel(' · детали'),'map-detail');
    page.productionCuttingContinuation=true;page.productionCuttingSheet=sheet;
    page.productionCuttingHeaderBounds=header(book,group,stamp);
    const y=page.productionCuttingHeaderBounds.bottom+28;
    write(book,documentLabel('Детали · карта ')+sheet.number,302,y-8,{size:12,align:'center'});
    const end=piecesOnPage(rows,start,y,columns[5]-8);
    page.productionCuttingTableBounds=drawRows(book,rows.slice(start,end),32,y,columns,{...types,cutting,rowStart:start});
    page.productionCuttingRows=rows.slice(start,end).map(normalizedRow);
    start=end;
  }
}
function scalePage(page,factor){
  if(factor===1)return;
  page.width*=factor;page.height*=factor;
  for(const item of page.items){
    for(const prop of ['x','y','x1','y1','x2','y2','w','h','size','width'])if(Number.isFinite(item[prop]))item[prop]*=factor;
    if(item.points)item.points=item.points.map(point=>point.map(n=>n*factor));
    if(Array.isArray(item.dash))item.dash=item.dash.map(n=>n*factor);
  }
  for(const rect of [page.productionCuttingHeaderBounds,page.productionCuttingMapBounds,page.productionCuttingTableBounds]){
    if(!rect)continue;
    for(const prop of ['x','y','w','h','bottom','scale'])if(Number.isFinite(rect[prop]))rect[prop]*=factor;
    if(rect.columns)rect.columns=rect.columns.map(value=>value*factor);
  }
  for(const {paths} of page.productionCuttingGrooveMarks??[])for(const path of paths){
    path.points=path.points.map(point=>point.map(n=>n*factor));
    if(path.fillPoints)path.fillPoints=path.fillPoints.map(point=>point.map(n=>n*factor));
    path.pageScale*=factor;
  }
  for(const {marks} of page.productionCuttingEdgeMarks??[])for(const mark of marks){
    mark.points=mark.points.map(point=>point.map(n=>n*factor));
    mark.lineWidth*=factor;
  }
}

export async function generateSketchcutDocuments(report,group,options={}){
  const {stamp={},drawingStyle,cutting={},module='all',includeNativeNotes=true,cancelled=()=>false,onProgress=()=>{}}=options;
  const book=new DocumentPages(report,{drawingStyle});
  const factor=cutting.paper==='a3'?Math.SQRT2:1;
  if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
  const placements=modelPlacements(group),types=edgeTypes(placements),rows=partRows(placements);
  const placed=group.sheets.flatMap(sheet=>sheet.placements),grooves=grooving(placed);
  const colorOrder=new Map([...new Set(rows.map(row=>row.position))].map((position,index)=>[position,index]));
  if(includeNativeNotes)appendNativeNotePages(book,report,{module,width:portrait.width*factor,height:portrait.height*factor});
  if(cutting.printMaterialSummary!==false)summaryPages(book,report,group,stamp,types.types,grooves,options);
  for(const sheet of group.sheets){
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    onProgress(group.material+documentLabel(' · Карта ')+sheet.number);await new Promise(resolve=>setTimeout(resolve,0));
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    const {rows,first,remainingLegends}=mapPage(book,group,sheet,pickStock(group,sheet),stamp,types,colorOrder,options);
    if(cutting.printMapParts!==false&&first<rows.length)mapContinuation(book,group,sheet,stamp,rows,first,types,cutting,cancelled);
    for(const {legend,start:from} of remainingLegends)for(let start=from;start<legend.rows.length;){
      if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
      newPage(book,group,group.material+documentLabel(' · карта ')+sheet.number+' · '+legend.title,'map-detail');
      const head=header(book,group,stamp);
      const {index}=mapLegend(book,legend,32,head.bottom+20,540,start,780);
      if(index===start)throw Error(documentLabel('Недостаточно места для карты раскроя. Сократите текст штампа.'));
      start=index;
    }
  }
  for(const [i,page] of book.pages.entries()){
    if(page.productionCuttingTemplate!==template)continue;
    book.current=page;
    if(page.pdfRotation)write(book,String(i+1),22,page.height-30,{angle:-90,size:10,annotationKind:'cutting-page-number'});
    else write(book,String(i+1),570,page.height-22,{size:10,align:'right',annotationKind:'cutting-page-number'});
    scalePage(page,factor);
  }
  return book.pages;
}
