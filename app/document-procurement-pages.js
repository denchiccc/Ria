import {documentLabel,documentMessage,documentUnit} from './document-locale.js';
import {TechnicalDocumentPages,portraitSpecificationOptions} from './document-technical-pages.js';
import {documentEdgeInventory,roundEdgePurchaseMetres} from './document-edge-inventory.js';
import {partTextWidth} from './part-annotations.js';
import {buildDocumentHardwareInventory} from './document-hardware-inventory.js';
import {buildProductionHardwareInventory} from './document-production-inventory.js';

const count=value=>Number(value??0).toLocaleString('ru-RU',{maximumFractionDigits:6});
const metres=value=>Number(value??0).toLocaleString('ru-RU',{minimumFractionDigits:3,maximumFractionDigits:3});
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
function wrapHardwareText(value,width,size){
  const result=[];
  for(const paragraph of String(value??'').split('\n')){
    let line='';
    for(const word of paragraph.split(/\s+/)){
      if(line&&partTextWidth(line+' '+word,size)>width){result.push(line.trimEnd());line='';}
      for(const character of word){if(line&&partTextWidth(line+character,size)>width){result.push(line.trimEnd());line='';}line+=character;}
      line+=' ';
    }
    result.push(line.trimEnd());
  }
  return result;
}

function hardwarePurpose(row){
  const per=count(row.quantityPerAssembly??1),parts=[];
  if(row.generalFastener)parts.push(documentLabel('Общий крепёж'),row.sourceNumber?documentMessage`Позиции ${row.sourceNumber}`:'');
  else if(row.container)parts.push(row.parentNumber?documentMessage`Группа внутри ${row.parentNumber}`:documentLabel('Группа из модели'), documentLabel('Не отдельная покупка'));
  else if(row.parentNumber)parts.push(row.childrenIncluded?documentMessage`В составе ${row.parentNumber}`:documentMessage`В группе ${row.parentNumber}`,documentMessage`${per} на ${row.parentContainer?documentLabel('группу'):documentLabel('комплект')}`);
  else parts.push(row.assembly?documentLabel('Комплект; состав ниже'):documentLabel('Отдельная позиция'));
  return parts.filter(Boolean).join('; ');
}

// Procurement has a real tree layout: indentation belongs to the name cell's
// measured area, so wrapping cannot trim it away or cover an adjacent article.
function hardwareTable(book,inventory,quantity,subtitle,{title=documentLabel('Фурнитура, крепёж и покупные изделия'),section='procurement-hardware',append=false,y=0,compact=false,moduleNumber='',showSourceNumber=false}={}){
  const headers=[documentLabel('Поз.'),documentLabel('Полное наименование'),documentLabel('Артикул'),compact?documentLabel('На 1 блок'):documentLabel('Кол. всего'),documentLabel('Ед.'),documentLabel('Состав / назначение')],weights=[55,315,145,65,38,170],font=compact?5.6:7,leading=compact?7.2:9.1,padding=compact?3:5,rowPadding=compact?3:7,minRow=compact?12:19,baseline=compact?7.4:10;
  const rows=inventory.length?inventory:[{number:'—',name:documentLabel('В выбранном составе комплектующие не найдены'),code:'—',quantity:null,unit:'—'}];
  const source=book.current,metadata=compact?'moduleHardwareRows':'procurementHardwareRows',pageOptions=compact?portraitSpecificationOptions({width:source?.width??595,height:source?.height??842,moduleNumber,quantity:source?.quantity}):{},byNumber=new Map(rows.map(row=>[row.number,row])),pieces=[],bodies=new Map();let activeRow=null,activeOffset=0;
  const maximumDepth=Math.max(0,...rows.map(row=>Number.isSafeInteger(row.depth)?row.depth:0));let cursor,widths,step,headerHeight,headerCells;
  function setup(page){
    page[metadata]??=[];if(compact)page.moduleHardwareQuantity=1;
    widths=weights.map(value=>value/weights.reduce((sum,n)=>sum+n,0)*page.content.width);
    step=Math.min(compact?9:13,(widths[1]-(compact?60:120))/Math.max(1,maximumDepth));
    headerCells=headers.map((text,index)=>wrapHardwareText(text,widths[index]-padding*2,font));headerHeight=Math.max(compact?14:22,...headerCells.map(cell=>cell.length*leading+(compact?4:8)));
  }
  function header(){
    const page=book.current,cells=headerCells,height=headerHeight;
    let x=page.content.x;book.rect(x,cursor,page.content.width,height,'#edf1ed','#9aa79e');
    cells.forEach((cell,index)=>{book.line(x,cursor,x,cursor+height,'#b9c4bc',.4);cell.forEach((text,line)=>book.text(text,x+padding,cursor+(compact?8.4:11)+line*leading,font,true,'#222222'));x+=widths[index];});cursor+=height;bodies.set(page,{top:cursor,base:page.content.x+widths[0]+padding,step});
  }
  function begin(continued=false){
    const page=book.page(title+(continued?documentLabel(' · продолжение'):''),section,pageOptions);setup(page);cursor=page.content.y+8;
    if(subtitle&&!continued){cursor=book.paragraph(subtitle,page.content.x,cursor,page.content.width,compact?6.2:8,'#555555')+5;}
    if(continued&&activeRow){
      const path=[],seen=new Set();let current=activeOffset?activeRow:byNumber.get(activeRow.parentNumber);
      while(current&&!seen.has(current.number)){seen.add(current.number);path.unshift(current.number);current=byNumber.get(current.parentNumber);}
      if(path.length){cursor=book.paragraph(documentLabel('Продолжение ветки: ')+path.join(' → '),page.content.x,cursor,page.content.width,font,'#555555')+5;page.inventoryTreeContinuation=path;}
    }
    header();
  }
  if(append&&source){
    setup(source);cursor=Math.max(y,source.content.y);
    const subtitleLines=subtitle?wrapHardwareText(subtitle,source.content.width,6.2):[],headingHeight=14+(subtitleLines.length?subtitleLines.length*8.68+5:0);
    if(cursor+headingHeight+headerHeight+minRow>source.content.bottom)begin();
    else{book.text(title,source.content.x,cursor+8,7,true,'#222222');cursor+=14;if(subtitle)cursor=book.paragraph(subtitle,source.content.x,cursor,source.content.width,6.2,'#555555')+5;header();}
  }else begin();
  const measureRows=()=>rows.map(row=>{
    const depth=Number.isSafeInteger(row.depth)&&row.depth>0?row.depth:0,indent=depth*step,strong=Boolean(row.assembly||row.container);
    const values=[(row.number||'—')+(showSourceNumber&&row.sourceNumber?'\n'+row.sourceNumber:''),clean(row.name)||documentLabel('Без названия'),clean(row.code)||'—',row.quantity==null?'—':count((row.quantity??1)*quantity),documentUnit(row.unit)||documentLabel('шт.'),hardwarePurpose(row)];
    const cells=values.map((text,index)=>wrapHardwareText(text,widths[index]-padding*2-(index===1?indent:0),font));
    return {depth,indent,strong,cells,height:Math.max(minRow,Math.max(...cells.map(cell=>cell.length))*leading+rowPadding)};
  });
  let layouts=measureRows(),measuredWidth=book.current.width;
  for(const [rowIndex,row]of rows.entries()){
    activeRow=row;activeOffset=0;
    const {depth,strong}=layouts[rowIndex];
    if(strong&&layouts[rowIndex+1]?.depth>depth){
      let groupHeight=layouts[rowIndex].height;
      for(let next=rowIndex+1;next<layouts.length&&layouts[next].depth>depth;next++)groupHeight+=layouts[next].height;
      const freshCapacity=book.current.content.height-headerHeight-8;
      if(groupHeight<=freshCapacity&&groupHeight>book.current.content.bottom-cursor)begin(true);
    }
    if(book.current.width>pageOptions.width&&Math.max(layouts[rowIndex].height,strong?minRow*2:minRow)>book.current.content.bottom-cursor)begin(true);
    if(book.current.width!==measuredWidth){layouts=measureRows();measuredWidth=book.current.width;}
    const {indent,cells}=layouts[rowIndex];
    let offset=0,remaining=Math.max(...cells.map(cell=>cell.length));
    while(remaining){
      activeOffset=offset;
      let available=Math.floor((book.current.content.bottom-cursor-rowPadding)/leading);
      const wholeHeight=remaining*leading+rowPadding,minimum=strong?minRow*2:minRow;
      if(available<1||book.current.content.bottom-cursor<minimum||offset===0&&wholeHeight>book.current.content.bottom-cursor&&wholeHeight<book.current.content.height-65){begin(true);available=Math.floor((book.current.content.bottom-cursor-rowPadding)/leading);}
      if(available<1)throw Error(documentLabel('Недостаточно места для ведомости комплектующих. Сократите поля штампа.'));
      const take=Math.min(remaining,available),height=Math.max(minRow,take*leading+rowPadding),page=book.current,nameX=page.content.x+widths[0]+padding+indent;
      book.rect(page.content.x,cursor,page.content.width,height,row.container?'#eaf0eb':strong?'#f4f6f3':'#ffffff','#bdc7bf');
      let x=page.content.x;
      cells.forEach((cell,index)=>{
        book.line(x,cursor,x,cursor+height,'#bdc7bf',.4);
        const visible=index===0&&offset>=cell.length?cell.slice(0,1):cell.slice(offset,offset+take);
        visible.forEach((text,line)=>{book.text(text,x+padding+(index===1?indent:0),cursor+baseline+line*leading,font,strong&&(index===0||index===1),'#222222');Object.assign(page.items.at(-1),{inventoryNumber:row.number,inventoryDepth:depth,inventoryColumn:index});});x+=widths[index];
      });
      page[metadata].push({number:row.number,name:row.name,code:row.code||'',quantity:row.quantity==null?null:(row.quantity??1)*quantity,sourceNumber:row.sourceNumber||'',depth,parentNumber:row.parentNumber??null,container:Boolean(row.container),orderable:row.orderable!==false,nameX,nameWidth:widths[1]-padding*2-indent,y:cursor,height,anchorY:cursor+baseline-font*.3,continued:offset>0});
      const nameLines=Math.max(0,Math.min(take,cells[1].length-offset));
      pieces.push({row,page,index:rowIndex,nameX,top:cursor,bottom:cursor+height,anchor:cursor+baseline-font*.3,nameBottom:nameLines?cursor+baseline+(nameLines-1)*leading+font*.3:null,depth});
      cursor+=height;offset+=take;remaining-=take;if(remaining){activeOffset=offset;begin(true);}
    }
  }
  // One uninterrupted stem spans a parent's children and their wrapped rows.
  // Each new page resumes below its header; only the last child ends the stem.
  const lastPage=book.current,parts=new Map(),children=new Map();
  for(const piece of pieces){if(!parts.has(piece.row.number))parts.set(piece.row.number,[]);parts.get(piece.row.number).push(piece);}
  for(const row of rows)if(row.parentNumber&&byNumber.has(row.parentNumber)&&row.depth>0){const id=JSON.stringify([row.parentNumber,row.depth]);if(!children.has(id))children.set(id,[]);children.get(id).push(row);}
  const line=(page,a,b,parent,kind,child=null)=>{if(Math.hypot(a[0]-b[0],a[1]-b[1])<.01)return;book.current=page;book.line(...a,...b,'#82988a',.55);Object.assign(page.items.at(-1),{inventoryTree:true,inventoryParent:parent,inventoryChild:child,inventoryBranchKind:kind});};
  for(const group of children.values()){
    const parent=group[0].parentNumber,parentParts=parts.get(parent),lastParts=parts.get(group.at(-1).number);if(!parentParts?.length||!lastParts?.length)continue;
    const start=parentParts.filter(part=>part.nameBottom!=null).at(-1)||parentParts.at(-1),end=lastParts.at(-1),startIndex=book.pages.indexOf(start.page),endIndex=book.pages.indexOf(end.page),depth=group[0].depth;
    for(let index=startIndex;index<=endIndex;index++){
      const page=book.pages[index],body=bodies.get(page);if(!body)continue;const x=body.base+(depth-.5)*body.step,top=page===start.page?(start.nameBottom??start.bottom):body.top,bottom=page===end.page?end.anchor:page.content.bottom-1;
      if(bottom>=top)line(page,[x,top],[x,bottom],parent,'stem');
    }
    for(const child of group)for(const piece of parts.get(child.number)||[]){const body=bodies.get(piece.page),x=body.base+(depth-.5)*body.step;line(piece.page,[x,piece.anchor],[piece.nameX-Math.min(2,body.step/4),piece.anchor],parent,'arm',child.number);}
  }
  book.current=lastPage;
  return cursor;
}

export function moduleDocumentHardwareInventory(report,module){
  return module.hardwareInventoryRows??(module.node&&Array.isArray(module.hardware)?buildDocumentHardwareInventory({...report,root:module.node,parts:module.parts,hardware:module.hardware,hardwareRows:module.hardwareRows}).hardwareInventoryRows:module.hardwareRows)??[];
}

function flatHardwareTable(book,inventory,quantity,subtitle,{title=documentLabel('Фурнитура, крепёж и покупные изделия'),section='procurement-hardware',append=false,y=0,moduleNumber=''}={}){
  if(!inventory.length)return y;
  const compact=append,source=book.current,metadata=compact?'moduleHardwareRows':'procurementHardwareRows';
  const headers=compact?[documentLabel('Поз.'),documentLabel('Наименование'),documentLabel('Артикул'),documentLabel('На 1 блок')]:[documentLabel('Наименование'),documentLabel('Артикул'),documentLabel('Кол-во')];
  const keys=compact?['sourceNumber','name','code','quantity']:['name','code','quantity'];
  const weights=compact?[45,300,140,54]:[365,136,50],font=compact?7:9,leading=font*1.3,padding=compact?3:4,rowPadding=compact?4:6,minRow=compact?14:18;
  const pageOptions=compact?portraitSpecificationOptions({width:source?.width??595,height:source?.height??842,moduleNumber,quantity:source?.quantity??book.stamp.quantity??1}):{width:595,height:842};
  let cursor=0,widths,headerCells,headerHeight;
  const setup=()=>{const page=book.current;page[metadata]??=[];page.hardwareInventoryMode='flat';if(compact)page.moduleHardwareQuantity=1;widths=weights.map(weight=>weight/weights.reduce((a,b)=>a+b,0)*page.content.width);headerCells=headers.map((text,index)=>wrapHardwareText(text,widths[index]-padding*2,font));headerHeight=Math.max(font+8,...headerCells.map(lines=>lines.length*leading+6));};
  const header=()=>{const page=book.current;book.rect(page.content.x,cursor,page.content.width,headerHeight,'#ffffff','#9aa79e');let x=page.content.x;headerCells.forEach((lines,index)=>{if(index)book.line(x,cursor,x,cursor+headerHeight,'#b9c4bc',.4);for(const [line,text]of lines.entries())book.text(text,x+padding,cursor+font+3+line*leading,font,true,'#222222');x+=widths[index];});cursor+=headerHeight;};
  const begin=continued=>{book.page(title+(continued?documentLabel(' · продолжение'):''),section,pageOptions);setup();cursor=book.current.content.y+8;if(subtitle&&!continued)cursor=book.paragraph(subtitle,book.current.content.x,cursor,book.current.content.width,compact?7:8,'#555555')+5;header();};
  if(compact&&source){
    setup();cursor=Math.max(y,source.content.y);const lines=subtitle?wrapHardwareText(subtitle,source.content.width,7):[],height=20+lines.length*9.8+(lines.length?5:0);
    if(cursor+height+headerHeight+minRow>source.content.bottom)begin(false);
    else{book.text(title,source.content.x,cursor+9,8,true,'#222222');cursor+=20;if(subtitle)cursor=book.paragraph(subtitle,source.content.x,cursor,source.content.width,7,'#555555')+5;header();}
  }else begin(false);
  for(const [rowIndex,row]of inventory.entries()){
    const sourceNumbers=[...new Set((row.sourceNumbers?.length?row.sourceNumbers:row.sourceNumber?[row.sourceNumber]:[]).filter(Boolean))],sourceNumber=sourceNumbers.join(', '),unit=documentUnit(row.unit)||documentLabel('шт.');
    const values={sourceNumber:sourceNumber||'—',name:clean(row.name)||documentLabel('Без названия'),code:clean(row.code),quantity:count(row.quantity*quantity)+(!/^шт\.?$/iu.test(unit)?' '+unit:'')};
    const cellLines=()=>keys.map((key,index)=>wrapHardwareText(values[key],widths[index]-padding*2,font));
    let cells=cellLines();
    if(book.current.width>pageOptions.width&&Math.max(minRow,Math.max(...cells.map(lines=>lines.length))*leading+rowPadding)>book.current.content.bottom-cursor){
      begin(true);cells=cellLines();
    }
    let offset=0,remaining=Math.max(...cells.map(lines=>lines.length));
    while(remaining){
      const available=book.current.content.bottom-cursor,whole=remaining*leading+rowPadding;
      if(available<minRow||available<leading+rowPadding||offset===0&&whole>available&&whole<book.current.content.height-headerHeight-35)begin(true);
      const capacity=Math.floor((book.current.content.bottom-cursor-rowPadding)/leading);if(capacity<1)throw Error(documentLabel('Недостаточно места для ведомости комплектующих. Сократите поля штампа.'));
      const take=Math.min(remaining,capacity),height=Math.max(minRow,take*leading+rowPadding),page=book.current,top=cursor;
      book.rect(page.content.x,top,page.content.width,height,'#ffffff','#bdc7bf');let x=page.content.x;
      cells.forEach((lines,index)=>{
        if(index)book.line(x,top,x,top+height,'#bdc7bf',.4);
        const cell={left:x,right:x+widths[index],top,bottom:top+height},visible=compact&&index===0&&offset>=lines.length?lines.slice(0,1):lines.slice(offset,offset+take);
        visible.forEach((text,line)=>{book.text(text,x+padding,top+font+3+line*leading,font,false,'#222222');Object.assign(page.items.at(-1),{inventoryNumber:row.number??rowIndex+1,inventoryDepth:0,inventoryColumn:index,inventoryColumnKey:keys[index],tableCell:cell});});x+=widths[index];
      });
      page[metadata].push({...row,number:row.number??rowIndex+1,baseQuantity:row.quantity,quantity:row.quantity*quantity,sourceNumber,sourceNumbers,depth:0,parentNumber:null,container:false,orderable:true,nameX:page.content.x+(compact?widths[0]:0)+padding,nameWidth:widths[compact?1:0]-padding*2,y:top,height,continued:offset>0,inventoryMode:'flat'});
      cursor+=height;offset+=take;remaining-=take;if(remaining)begin(true);
    }
  }
  return cursor;
}

export function appendModuleHardwareInventory(book,report,module,{y=0,group=null,hierarchy=false}={}){
  const same=(group?.quantity||1)>1?documentMessage` Одинаковый состав для каждого блока: ${group.modules.map(item=>item.number).join(', ')}.`:'';
  if(!hierarchy){
    const scope=(report.modules||[]).some(item=>item.number===module.number)?report:{...report,modules:[module]};
    return flatHardwareTable(book,buildProductionHardwareInventory(scope,{module:module.number}).rows,1,documentMessage`${module.number} · ${module.name}. На один блок.${same}`,{title:documentLabel('Фурнитура и крепёж на 1 блок'),section:'module-hardware',append:true,y,moduleNumber:module.number});
  }
  return hardwareTable(book,moduleDocumentHardwareInventory(report,module),1,documentMessage`${module.number} · ${module.name}. Количества только на один блок; количество изделий в штампе не применяется.${same} Ф… — позиции на видах. Строки «В составе» раскрывают комплект, повторно не закупаются.`,{title:documentLabel('Фурнитура и крепёж на 1 блок'),section:'module-hardware',append:true,y,compact:true,moduleNumber:module.number,showSourceNumber:true});
}

export function generateProcurementDocuments(report,{module='all',stamp={},includeStamp=true,drawingStyle,edgeReservePercent=0,cutting={},hierarchy=false}={}){
  const selected=module==='all'?null:report.modules.find(m=>m.number===module);
  if(module!=='all'&&!selected)throw Error(documentLabel('Выберите модуль для ведомости комплектующих.'));
  const quantity=Number.isSafeInteger(stamp.quantity)&&stamp.quantity>0?stamp.quantity:1;
  const book=new TechnicalDocumentPages(report,{stamp,includeStamp,drawingStyle});
  if(hierarchy){
    const inventory=(selected?moduleDocumentHardwareInventory(report,selected):report.hardwareInventoryRows??report.hardwareRows)??[];
    hardwareTable(book,inventory,quantity,documentMessage`${selected?selected.number+' · '+selected.name:documentLabel('Вся модель')}. Количество изделий: ${quantity}. Группы из модели не являются отдельными покупками. Строки «В составе» раскрывают комплект и повторно не прибавляются к его количеству. Вложенность и наименования сохранены по исходной модели; технические объекты без товарного имени не образуют отдельные позиции закупки.`);
  }else flatHardwareTable(book,buildProductionHardwareInventory(report,{module}).rows,quantity,documentMessage`${selected?selected.number+' · '+selected.name:documentLabel('Вся модель')}. Количество изделий: ${quantity}.`);
  const edges=documentEdgeInventory(report,{module:selected,quantity,reservePercent:edgeReservePercent,overhangMm:cutting.edgeOverhang});
  const needsReview=Boolean(edges.unknowns?.length||edges.unmeasuredParts?.length);
  const edgeRows=edges.rows.map(row=>[
    (row.material||documentLabel('Название не указано'))+(row.approximate?documentLabel(' (по сохранённым точкам)'):''),row.thickness==null?'—':count(row.thickness),row.width==null?'—':count(row.width),
    count(row.segments),metres(row.cleanMetres),metres(row.overhangMetres),count(edges.reservePercent)+'%',metres(row.reserveMetres),
    metres(roundEdgePurchaseMetres(row.purchaseMetres))+(row.unmeasuredAssignments?documentLabel(' + уточнить'):''),
  ]);
  book.table(documentLabel('Кромка · расход и закупка'),[documentLabel('Материал кромки'),documentLabel('Толщ., мм'),documentLabel('Шир., мм'),documentLabel('Участков'),documentLabel('Чисто, м'),documentLabel('Свес, м'),documentLabel('Запас, %'),documentLabel('Запас, м'),documentLabel('К закупке, м')],[245,54,54,55,76,73,64,73,100],edgeRows.length?edgeRows:[[needsReview?documentLabel('Нет подтверждённых данных о кромке'):documentLabel('Кромка в модели не назначена'),'—','—',needsReview?'—':'0',needsReview?documentLabel('Уточнить'):'0,000',needsReview?'—':'0,000',count(edges.reservePercent)+'%',needsReview?'—':'0,000',needsReview?documentLabel('Уточнить'):'0,000']],{
    section:'procurement-edges',width:842,height:595,subtitle:documentMessage`Подтверждённая длина назначенных участков для ${quantity} изделий. Чистый метраж рассчитан по контуру. Свес ${count(edges.overhangMm)} мм добавляется с обоих концов каждого участка, затем к сумме прибавляется запас ${count(edges.reservePercent)}%. Закупочный метраж округлён вверх до 0,001 м.${needsReview?documentLabel(' Непрочитанные участки указаны ниже и не входят в сумму.'):''}`,
  });
  if(edges.unknowns?.length||edges.unmeasuredParts?.length){
    const missing=[...(edges.unknowns??[]).map(row=>[row.partNumber,row.partName,row.edgeLabel||'—',row.material||'—',row.reason]),...(edges.unmeasuredParts??[]).map(row=>[row.number,row.name,'—','—',row.reason])];
    book.table(documentLabel('Кромка · участки для уточнения'),[documentLabel('Поз.'),documentLabel('Деталь'),documentLabel('Участок'),documentLabel('Материал'),documentLabel('Причина')],[45,170,65,180,260],missing,{section:'procurement-edge-review',subtitle:documentLabel('Эти назначения не подменены габаритным периметром. Их длина не входит в подтверждённый метраж; уточните перед закупкой.')});
  }
  const pages=book.finish();
  for(const page of pages)page.procurementQuantity=quantity;
  return pages;
}
