import {documentLabel} from './document-locale.js';
import * as THREE from '/vendor/three.module.js';
import {productionTextWidth} from './document-production-pages.js';
import {ASSEMBLY_VIEWS} from './assembly-views.js';
import {mm} from './drawing-svg.js';

const INK='#000000',FONT=7.08,PITCH=11.4,MIN_FONT=4.32;
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const total=values=>values.reduce((sum,value)=>sum+value,0);
const number=value=>Number.isFinite(value)?mm(value):'';
const unique=values=>[...new Set(values.filter(Boolean))];

function wrap(value,width,font=FONT){
  const result=[];
  for(const paragraph of String(value??'').split('\n')){
    let line='';
    for(const word of paragraph.split(/\s+/u).filter(Boolean)){
      const next=line?line+' '+word:word;
      if(productionTextWidth(next,font)<=width){line=next;continue;}
      if(line){result.push(line);line='';}
      for(const letter of word){if(line&&productionTextWidth(line+letter,font)>width){result.push(line);line='';}line+=letter;}
    }
    result.push(line);
  }
  return result;
}

export function schedule(title,kind,columns,rows,maxRowLines){
  const padding=4.8;
  const widths=columns.map((column,index)=>Math.min(column.max??Infinity,Math.max(column.min??0,productionTextWidth(column.label,FONT)+padding,...rows.map(row=>productionTextWidth(row.cells[index],FONT)+padding))));
  for(let index=0;index<columns.length;index++)if(columns[index].group&&(index===0||columns[index-1].group!==columns[index].group)){
    let end=index+1;while(columns[end]?.group===columns[index].group)end++;
    const deficit=Math.max(0,productionTextWidth(columns[index].group,FONT)+padding-total(widths.slice(index,end)));
    for(let at=index;at<end;at++)widths[at]+=deficit/(end-index);
  }
  const headerRows=columns.some(column=>column.group)?2:1;
  rows=rows.flatMap(row=>{
    const lines=row.cells.map((value,index)=>wrap(value,widths[index]-padding));
    const count=Math.max(...lines.map(lines=>lines.length)),chunks=[];
    for(let offset=0;offset<count;offset+=maxRowLines){const chunk=lines.map((values,index)=>offset&&index===0&&values.length<=offset?values:values.slice(offset,offset+maxRowLines));chunks.push({...row,offset,lines:chunk,height:Math.max(PITCH,...chunk.map(lines=>lines.length*PITCH))});}
    return chunks;
  });
  return {title,kind,columns:columns.map((column,index)=>({...column,width:widths[index]})),rows,width:total(widths),headerRows,headerHeight:headerRows*PITCH,height:headerRows*PITCH+total(rows.map(row=>row.height)),titleHeight:20,gap:14};
}

/** Local schedules are taken from the shared production dataset. The aliases
 * describe all identical modules; quantities deliberately remain for ONE block.
 * Native X/Y ready sizes are retained, including a 95 x 2748 plinth. */
export function productionAssemblySchedules(data,{parts=[],aliases=new Map(),aliasNames=new Map(),landscape=false}={}){
  const maxRowLines=landscape?32:45;
  const byKey=new Map(parts.map(part=>[part.inventoryKey??part.number,part]));
  const rowKeys=row=>row.kind==='frame'?[]:row.partKeys||row.numbers||[row.number];
  const position=row=>{
    const labels=rowKeys(row).flatMap((key,index)=>aliases.get(key)||[byKey.get(key)?.displayNumber??row.numbers?.[index]??row.number]);
    return unique(labels.length?labels:row.numbers||[row.number]).join(', ');
  };
  const names=row=>unique(rowKeys(row).flatMap(key=>aliasNames.get(key)||[])).join(' / ')||row.name;
  const panels=[],profiles=[];
  for(const material of data.partMaterials||[])for(const row of material.rows||[]){
    if(row.kind==='profile'){profiles.push({...row,cells:[position(row),names(row),String(row.baseQuantity??row.quantity),number(row.finishedLength)]});continue;}
    const part=byKey.get(rowKeys(row)[0]),dimensions=part?.drawing?.dimensions||part?.dimensions;
    const native=dimensions?.slice(0,3).every(Number.isFinite)?dimensions:null;
    panels.push({...row,material:material.material,nativeDimensions:native?.slice(),cells:[position(row),names(row),number(native?.[2]??row.thickness),number(native?.[0]??row.finishedLength),number(native?.[1]??row.finishedWidth),String(row.baseQuantity??row.quantity),material.material,row.grooves||'',row.notes||'']});
  }
  panels.sort((a,b)=>String(a.number).localeCompare(String(b.number),'ru',{numeric:true}));
  profiles.sort((a,b)=>String(a.number).localeCompare(String(b.number),'ru',{numeric:true}));
  const result=[];
  if(panels.length){
    const columns=[{key:'number',label:documentLabel('Поз.'),min:19.68,max:75},{key:'name',label:documentLabel('Наименование'),min:55,max:135},{key:'thickness',label:documentLabel('Тол.'),min:20.88},{key:'length',label:documentLabel('Длина'),group:documentLabel('Готовая деталь'),min:29.16},{key:'width',label:documentLabel('Ширина'),group:documentLabel('Готовая деталь'),min:33.12},{key:'quantity',label:documentLabel('Кол-во'),min:28.8},{key:'material',label:documentLabel('Материал'),max:240}];
    const grooves=panels.some(row=>row.cells[7]),notes=panels.some(row=>row.cells[8]);
    if(grooves)columns.push({key:'grooves',label:documentLabel('Паз'),max:95});
    if(notes)columns.push({key:'notes',label:documentLabel('Примечание'),max:110});
    result.push(schedule(documentLabel('Спецификация на панели'),'production-module-parts',columns,panels.map(row=>({...row,cells:[...row.cells.slice(0,7),...(grooves?[row.cells[7]]:[]),...(notes?[row.cells[8]]:[])]})),maxRowLines));
  }
  if(profiles.length)result.push(schedule(documentLabel('Спецификация на профили'),'production-module-profiles',[{key:'number',label:documentLabel('Поз.'),min:19.68,max:75},{key:'name',label:documentLabel('Наименование'),max:345},{key:'quantity',label:documentLabel('Кол-во'),min:28.8},{key:'length',label:documentLabel('Длина'),min:33.12}],profiles,maxRowLines));
  const hardware=(data.hardware||[]).map((row,index)=>({...row,cells:[String(index+1),row.name,String(row.baseQuantity??row.quantity)+(row.unit&&!/^шт\.?$/iu.test(row.unit)?' '+row.unit:''),row.code||'']}));
  if(hardware.length)result.push(schedule(documentLabel('Спецификация на фурнитуру и покупные изделия'),'production-module-hardware',[{key:'number',label:'№',min:14.4},{key:'name',label:documentLabel('Наименование'),max:365},{key:'quantity',label:documentLabel('Кол-во'),min:28.8},{key:'code',label:documentLabel('Артикул'),max:140}],hardware,maxRowLines));
  return result;
}

export function assemblyProjectedBounds(render,box=render.box){
  const points=[];
  if(!box||box.isEmpty?.())return {left:0,top:0,right:render.width,bottom:render.height};
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])points.push(render.project(new THREE.Vector3(x,y,z)));
  return {left:Math.min(...points.map(point=>point[0])),right:Math.max(...points.map(point=>point[0])),top:Math.min(...points.map(point=>point[1])),bottom:Math.max(...points.map(point=>point[1]))};
}

function projectedMillimetres(box,view){
  const preset=ASSEMBLY_VIEWS.find(item=>item.id===view),direction=new THREE.Vector3(...preset.direction).normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(...(preset.up||[0,1,0])),direction).normalize(),up=new THREE.Vector3().crossVectors(direction,right),points=[];
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const point=new THREE.Vector3(x,y,z);points.push([point.dot(right),point.dot(up)]);}
  return {width:Math.max(...points.map(point=>point[0]))-Math.min(...points.map(point=>point[0])),height:Math.max(...points.map(point=>point[1]))-Math.min(...points.map(point=>point[1]))};
}

/** The reference scales the sketch, lettering and its local tables together.
 * Tall cabinets therefore have narrow, centred schedules, while low cabinets
 * use larger lettering. A dense exceptional module flows the schedules instead
 * of reducing type below the smallest measured reference (4.32 pt). */
export function productionAssemblyComposition(model,schedules,area,{countertop=false,service=null,aliasHeight=0,separate=false}={}){
  const projected=projectedMillimetres(model.visualBounds,'iso'),tableWidth=Math.max(0,...schedules.map(table=>table.width));
  const tall=model.visualBounds.max.y-model.visualBounds.min.y>1600,factor=tall?.265:.36;
  const sketch=service?{width:Math.max(tableWidth,440),height:service==='plinth'?575:service==='cornice'?490:280}:{width:Math.max(160,projected.width*factor+95),height:Math.max(175,projected.height*factor+62)};
  const scheduleHeight=total(schedules.map(table=>table.height+table.titleHeight+table.gap));
  const width=Math.max(sketch.width,tableWidth),height=sketch.height+scheduleHeight+aliasHeight+(countertop?185:0);
  const scale=Math.min(area.width/width,area.height/height,1.45),flow=scale*FONT<MIN_FONT;
  if(separate){
    const topHeight=countertop?Math.min(175,area.height*.28):0;
    const top=countertop?{x:area.x,y:area.y,w:area.width,h:topHeight}:null,skip=topHeight+(countertop?12:0);
    return {scale:Math.min(1,area.width/Math.max(tableWidth,1)),flow:true,sketch:{x:area.x,y:area.y+skip,w:area.width,h:area.height-aliasHeight-skip},top,tablesY:area.bottom,tableX:area.x,countertop};
  }
  if(flow)return {scale:Math.min(1,area.width/Math.max(tableWidth,1)),flow:true,sketch:{x:area.x,y:area.y,w:area.width,h:area.height-aliasHeight},tablesY:area.bottom,tableX:area.x,countertop};
  const x=area.x+(area.width-width*scale)/2,y=area.bottom-height*scale;
  return {scale,flow:false,sketch:{x:x+(width-sketch.width)*scale/2,y:y+(countertop?185:0)*scale,w:sketch.width*scale,h:sketch.height*scale},top:countertop?{x,y,w:width*scale,h:170*scale}:null,tablesY:y+((countertop?185:0)+sketch.height+aliasHeight)*scale,tableX:x+(width-tableWidth)*scale/2,countertop};
}

function fit(render,area){
  const ratio=Math.min(area.w/render.width,area.h/render.height),x=area.x+(area.w-render.width*ratio)/2,y=area.y+(area.h-render.height*ratio)/2;
  return {x,y,ratio,w:render.width*ratio,h:render.height*ratio,project:point=>{const xy=render.project(point);return [x+xy[0]*ratio,y+xy[1]*ratio];}};
}

function distribute(list,low,high,coordinate,gap){
  list.sort((a,b)=>a.point[coordinate]-b.point[coordinate]||a.label.localeCompare(b.label,'ru',{numeric:true}));
  if(!list.length)return;
  const step=Math.max(gap,Math.min((high-low)/Math.max(1,list.length-1),gap*1.65));
  const span=step*(list.length-1),start=Math.max(low,Math.min((low+high-span)/2,high-span));
  list.forEach((item,index)=>{item.at=start+step*index;});
}

export function productionAssemblyLeaders(render,area,{scale=1,aliases=new Map()}={}){
  const fitted=fit(render,{x:area.x+36*scale,y:area.y+24*scale,w:Math.max(1,area.w-72*scale),h:Math.max(1,area.h-52*scale)}),font=14.16*scale;
  const sides={left:[],right:[],top:[],bottom:[]},center=[area.x+area.w/2,area.y+area.h/2];
  for(const marker of render.markers||[]){
    const xy=marker.xy||render.project(marker.point),point=[fitted.x+xy[0]*fitted.ratio,fitted.y+xy[1]*fitted.ratio],label=unique(aliases.get(marker.inventoryKey??marker.label)||[marker.label]).join(', '),entry={label,sourceLabel:marker.label,inventoryKey:marker.inventoryKey,point,font,width:productionTextWidth(label,font)};
    const y=(point[1]-area.y)/area.h;
    const side=y<.18?'top':y>.82?'bottom':point[0]<center[0]?'left':'right';sides[side].push(entry);
  }
  const leaders=[];
  for(const side of ['left','right','top','bottom']){
    const vertical=side==='left'||side==='right',list=sides[side],gap=font*1.35;
    const advance=vertical?gap:Math.max(gap,...list.map(entry=>entry.width+6*scale));
    const low=vertical?area.y+font*2:area.x+font*2.5,high=vertical?area.y+area.h-font*2:area.x+area.w-font*2.5;
    const capacity=Math.max(1,Math.floor((high-low)/Math.max(advance,1))+1),lanes=Math.max(1,Math.ceil(list.length/capacity));
    list.sort((a,b)=>a.point[vertical?1:0]-b.point[vertical?1:0]);
    for(let lane=0;lane<lanes;lane++){
      const entries=list.filter((_,index)=>index%lanes===lane);distribute(entries,low,high,vertical?1:0,advance);
      for(const entry of entries){
        let x,y;
        if(vertical){x=side==='left'?area.x+3*scale+lane*(font*2):area.x+area.w-3*scale-entry.width-lane*(font*2);y=entry.at+font*.25;}
        else{x=entry.at-entry.width/2;y=side==='top'?area.y+font+lane*gap:area.y+area.h-3*scale-lane*gap;}
        const elbow=[side==='left'?x+entry.width+2*scale:side==='right'?x-2*scale:entry.point[0]<center[0]?x+entry.width+2*scale:x-2*scale,y+2*scale];
        leaders.push({...entry,side,lane,x,y,elbow,labelBounds:{left:x,top:y-font*.92,right:x+entry.width,bottom:y+font*.28}});
      }
    }
  }
  return {fitted,leaders,font};
}

export function drawProductionAssemblySketch(book,render,area,options={}){
  // A leader identifies the pictured block's primary position. The schedule
  // retains every alias of the identical blocks; repeating that entire list on
  // each leader can cover both the neighbouring labels and the sketch itself.
  const layout=productionAssemblyLeaders(render,area,{...options,aliases:new Map()}),scale=options.scale??1;
  const previous=layout.fitted,gap=2*scale;
  const left=Math.max(previous.x,...layout.leaders.filter(leader=>leader.side==='left').map(leader=>leader.labelBounds.right+gap));
  const right=Math.min(previous.x+previous.w,...layout.leaders.filter(leader=>leader.side==='right').map(leader=>leader.labelBounds.left-gap));
  const top=Math.max(previous.y,...layout.leaders.filter(leader=>leader.side==='top').map(leader=>leader.labelBounds.bottom+gap));
  const bottom=Math.min(previous.y+previous.h,...layout.leaders.filter(leader=>leader.side==='bottom').map(leader=>leader.labelBounds.top-gap));
  if(right>left&&bottom>top){
    layout.fitted=fit(render,{x:left,y:top,w:right-left,h:bottom-top});
    for(const leader of layout.leaders)leader.point=[layout.fitted.x+(leader.point[0]-previous.x)/previous.ratio*layout.fitted.ratio,layout.fitted.y+(leader.point[1]-previous.y)/previous.ratio*layout.fitted.ratio];
  }
  book.image(render,layout.fitted.x,layout.fitted.y,layout.fitted.w,layout.fitted.h);book.current.items.at(-1).area='content';
  if(options.classicLeaders)arrangeClassicCallouts(layout.leaders,area,scale);
  for(const leader of layout.leaders){
    if(options.classicLeaders){
      const [cx,cy]=leader.point,[ex,ey]=leader.elbow;
      const radius=Math.max(2.5,leader.font*.225),distance=Math.hypot(ex-cx,ey-cy);
      if(distance>radius)book.line(cx+(ex-cx)*radius/distance,cy+(ey-cy)*radius/distance,ex,ey,INK,.55);
      const points=Array.from({length:28},(_,i)=>[cx+radius*Math.cos(i*2*Math.PI/28),cy+radius*Math.sin(i*2*Math.PI/28)]);
      book.current.items.push({kind:'path',points,closed:true,fill:'#ffffff',color:INK,width:.6,area:'content',assemblyPositionRing:leader.sourceLabel});
      book.line(leader.shelf[0],ey,leader.shelf[1],ey,INK,.55);
      book.current.items.at(-1).assemblyPositionLeader=leader.sourceLabel;
      book.text(leader.label,leader.x,leader.y,leader.font,false,INK);
      Object.assign(book.current.items.at(-1),{assemblyPosition:leader.sourceLabel,assemblyAliases:[leader.sourceLabel],assemblyLabelBounds:leader.labelBounds});
      continue;
    }
    const radius=2.65*scale;
    for(let at=0;at<14;at++){const a=at/14*Math.PI*2,b=(at+1)/14*Math.PI*2;book.line(leader.point[0]+Math.cos(a)*radius,leader.point[1]+Math.sin(a)*radius,leader.point[0]+Math.cos(b)*radius,leader.point[1]+Math.sin(b)*radius,INK,.24*scale);}
    book.line(...leader.point,...leader.elbow,INK,.36*scale);book.current.items.at(-1).assemblyPositionLeader=leader.sourceLabel;
    book.line(leader.x-1*scale,leader.y+2*scale,leader.x+leader.width+2*scale,leader.y+2*scale,INK,.36*scale);
    book.text(leader.label,leader.x,leader.y,leader.font,false,INK);Object.assign(book.current.items.at(-1),{assemblyPosition:leader.sourceLabel,assemblyAliases:options.aliases?.get(leader.inventoryKey??leader.sourceLabel)||[leader.sourceLabel],assemblyLabelBounds:leader.labelBounds});
  }
  book.current.assemblyPositions=layout.leaders.map(leader=>leader.sourceLabel);return layout;
}

// Sort each side in attachment order so adjacent leaders fan out without crossing.
// The first and last shelves extend beyond the attachment range, as on the shop print.
function arrangeClassicCallouts(leaders,area,scale){
  const center=area.x+area.w/2;
  const sorted=[...leaders].sort((a,b)=>a.point[0]-b.point[0]);
  const leftCount=Math.min(Math.ceil(sorted.length*.65),Math.max(Math.floor(sorted.length*.35),sorted.filter(p=>p.point[0]<center).length));
  for(const [isLeft,list] of [[true,sorted.slice(0,leftCount)],[false,sorted.slice(leftCount)]]){
    if(!list.length)continue;
    list.sort((a,b)=>a.point[1]-b.point[1]);
    const font=list[0].font,headroom=font*1.2;
    const top=area.y+headroom,bottom=area.y+area.h-4*scale;
    const first=Math.max(top,list[0].point[1]-headroom*1.8);
    const last=Math.min(bottom,list.at(-1).point[1]+headroom*1.8);
    const span=Math.min(bottom-top,Math.max(last-first,(list.length-1)*font*1.35));
    const start=Math.max(top,Math.min((first+last-span)/2,bottom-span));
    list.forEach((leader,i)=>{
      const shelfWidth=Math.max(leader.width+5*scale,font*1.4);
      const outer=isLeft?area.x+2*scale:area.x+area.w-2*scale;
      const inner=isLeft?outer+shelfWidth:outer-shelfWidth;
      const y=list.length===1?(first+last)/2:start+i*span/(list.length-1);
      leader.shelf=[Math.min(outer,inner),Math.max(outer,inner)];
      leader.elbow=[inner,y];
      leader.x=(outer+inner-leader.width)/2;
      leader.y=y-2.5*scale;
      leader.labelBounds={left:leader.x,top:leader.y-font,right:leader.x+leader.width,bottom:y};
    });
  }
}

export function compactAssemblyTable(table){
  const linePitch=9.2;
  const rows=table.rows.map(row=>({...row,height:row.height*linePitch/PITCH}));
  const headerHeight=table.headerRows*linePitch;
  return {...table,rows,linePitch,headerHeight,height:headerHeight+total(rows.map(row=>row.height)),titleHeight:14,gap:6};
}

export function drawProductionAssemblyTable(book,table,{x,y,scale=1,start=0,end=table.rows.length}={}){
  const font=FONT*scale,pitch=(table.linePitch??PITCH)*scale,padding=2.4*scale,width=table.width*scale,titleFont=8.52*scale;
  book.text(table.title,x+(width-productionTextWidth(table.title,titleFont))/2,y+titleFont,titleFont,false,INK);
  y+=table.titleHeight*scale;const top=y,headerHeight=table.headerHeight*scale;
  let left=x;
  for(const [index,column]of table.columns.entries()){
    const w=column.width*scale;
    if(column.group){
      if(index===0||table.columns[index-1].group!==column.group){let groupWidth=0;for(let at=index;table.columns[at]?.group===column.group;at++)groupWidth+=table.columns[at].width*scale;book.text(column.group,left+padding,y+font+1*scale,font,false,INK);book.line(left,y+pitch,left+groupWidth,y+pitch,INK,.24*scale);}
      book.text(column.label,left+padding,y+pitch+font+1*scale,font,false,INK);
    }else book.text(column.label,left+padding,y+(headerHeight+font*.72)/2,font,false,INK);
    if(index)book.line(left,y+(column.group?pitch:0),left,y+headerHeight,INK,.24*scale);left+=w;
  }
  y+=headerHeight;book.line(x,y,x+width,y,INK,.24*scale);
  for(const row of table.rows.slice(start,end)){
    const height=row.height*scale;let left=x;
    for(const [index,column]of table.columns.entries()){
      if(index)book.line(left,y,left,y+height,INK,.24*scale);
      const cell={left,top:y,right:left+column.width*scale,bottom:y+height};
      row.lines[index].forEach((text,line)=>{book.text(text,left+padding,y+font+1*scale+line*pitch,font,false,INK);Object.assign(book.current.items.at(-1),{tableColumn:column.key,tableCell:cell,assemblySchedule:table.kind});});left+=column.width*scale;
    }
    (book.current.productionAssemblyRows??=[]).push({kind:table.kind,...row,offset:row.offset||0});y+=height;book.line(x,y,x+width,y,INK,.24*scale);
  }
  book.line(x,top,x+width,top,INK,.24*scale);book.line(x,top,x,y,INK,.24*scale);book.line(x+width,top,x+width,y,INK,.24*scale);
  (book.current.productionAssemblyTables??=[]).push({kind:table.kind,x,y:top,width,height:y-top,font,rows:end-start});
  return y+table.gap*scale;
}

export function flowProductionAssemblyTables(book,tables,{page=null,y,inlineScale=1,inlineX,openPage}){
  if(!tables.length)return;
  const widestTable=Math.max(1,...tables.map(table=>table.width));
  function nextPage(){
    page=openPage(Boolean(page));
    y=page.content.y+8;
  }
  if(!page)nextPage();
  for(const table of tables){
    let start=0;
    while(start<table.rows.length){
      const scale=page.assemblySpecificationSheet?Math.min(1,page.content.width/widestTable):inlineScale;
      const x=page.assemblySpecificationSheet?page.content.x+(page.content.width-table.width*scale)/2:inlineX;
      const bottom=page.content.bottom-7.08;
      let end=start,height=(table.titleHeight+table.headerHeight+table.gap)*scale;
      while(end<table.rows.length&&y+height+table.rows[end].height*scale<=bottom+.000001){
        height+=table.rows[end].height*scale;end++;
      }
      if(end===start){
        if(page.assemblySpecificationSheet&&y===page.content.y+8)throw Error(documentLabel('Строка спецификации не помещается на листе.'));
        nextPage();continue;
      }
      y=drawProductionAssemblyTable(book,table,{x,y,scale,start,end});
      start=end;
      if(start<table.rows.length)nextPage();
    }
  }
}

export const productionAssemblyMinimumFont=MIN_FONT;
