import {documentLabel,documentMessage,documentUnit} from './document-locale.js';
import {DocumentPages} from './document-pages.js';
import {mm} from './drawing-svg.js';
import {documentProductionOrderData} from './document-production-order-data.js';
import {drawProductionPortraitStamp,appendProductionStampDetails} from './document-production-drawing-pages.js';

const WIDTH=595.32,HEIGHT=841.92,MARGIN=22.8,TABLE_WIDTH=549.72,INK='#000000',THIN=.24,HEAVY=.84;
const BASE_FONT=6.0002325,MIN_FONT=5.6402175,BODY_HEIGHT=760,BODY_CENTER=394.8;
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя';
const advances=[.667,.667,.7222,.7222,.667,.6108,.7778,.7222,.2778,.5,.667,.5562,.833,.7222,.7778,.667,.7778,.7222,.667,.6108,.7222,.667,.9438,.667,.667,.6108,.5562,.5562,.5,.5562,.5562,.2778,.5562,.5562,.2222,.2222,.5,.2222,.833,.5562,.5562,.5562,.5562,.333,.5,.2778,.5562,.5,.7222,.5,.5,.5,.667,.6563,.667,.5415,.6772,.667,.6675,.9233,.604,.7188,.7188,.5825,.6563,.833,.7222,.7778,.7188,.667,.7222,.6108,.6353,.7603,.667,.7397,.6665,.9165,.9375,.7915,.8853,.6563,.7188,1.0103,.7222,.5562,.5728,.5313,.3647,.5835,.5562,.5562,.6689,.4585,.5586,.5586,.4375,.5835,.6875,.5522,.5562,.5415,.5562,.5,.458,.5,.8228,.5,.5728,.521,.8022,.8228,.625,.7188,.521,.5103,.75,.5415];
const widths=Object.fromEntries([...letters].map((letter,i)=>[letter,advances[i]]));
Object.assign(widths,{' ': .2778,'№':1.0728,',':.2778,'.':.2778,'-':.333,'(': .333,')':.333,'=':.584,'/':.2778,'×':.584,'°':.3999,':':.2778,'%':.8892});
const textWidth=(value,size=BASE_FONT)=>[...String(value)].reduce((sum,c)=>sum+(widths[c]??(/\d/u.test(c)?.5562:.65))*size,0);

export const productionTextWidth=textWidth;
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const present=value=>clean(value)||'—';
const number=value=>Number.isFinite(value)?mm(value):'—';
const count=value=>Number(value??0).toLocaleString('ru-RU',{maximumFractionDigits:6});
const quantityText=row=>count(row.quantity)+(row.unit&&!/^(?:шт\.?|штук[аи]?)$/iu.test(clean(row.unit))?' '+documentUnit(clean(row.unit)):'');
function positions(row){
  if(clean(row.positionText))return clean(row.positionText);
  const values=[...new Set((row.numbers?.length?row.numbers:[row.number]).map(clean).filter(Boolean))],result=[];
  for(let i=0;i<values.length;i++){
    const first=/^(.*?)(\d+)$/u.exec(values[i]);let end=i;
    if(first)for(let j=i+1;j<values.length;j++){const next=/^(.*?)(\d+)$/u.exec(values[j]);if(!next||next[1]!==first[1]||Number(next[2])!==Number(first[2])+j-i)break;end=j;}
    if(end-i>=2){result.push(values[i]+'-'+values[end]);i=end;}else result.push(values[i]);
  }
  return result.join(', ');
}
function wrapText(value,width,size){
  const lines=[];
  for(const paragraph of String(value??'').split('\n')){
    let line='';
    for(const word of paragraph.split(/\s+/).filter(Boolean)){
      const candidate=line?line+' '+word:word;
      if(textWidth(candidate,size)<=width+.01){line=candidate;continue;}
      if(line){lines.push(line);line='';}
      for(const character of word){if(line&&textWidth(line+character,size)>width+.01){lines.push(line);line='';}line+=character;}
    }
    lines.push(line);
  }
  return lines;
}

/** Production paperwork follows the supplied shop's material tables. Values
 * and order quantities are supplied once by the shared order-data projection,
 * which is also used by the spreadsheet export. This renderer never regroups
 * by approximate dimensions and never multiplies a prepared order a second time. */
class ProductionPages extends DocumentPages{
  constructor(report,data,{stamp={},includeStamp=true,drawingStyle}={}){
    super(report,{drawingStyle});this.data=data;this.stamp=stamp;this.includeStamp=includeStamp;this.area='content';this.cursor=0;
  }
  text(...args){super.text(...args);this.current.items.at(-1).area=this.area;}
  line(...args){super.line(...args);this.current.items.at(-1).area=this.area;}
  rect(...args){super.rect(...args);this.current.items.at(-1).area=this.area;}
  page(title,section,font=BASE_FONT){
    const page={title,section,width:WIDTH,height:HEIGHT,items:[],productionTemplate:'production-bazis-reference',productionQuantity:this.data.productQuantity??this.data.quantity??1,productionRows:[],productionFont:font,content:{x:MARGIN,y:0,width:TABLE_WIDTH,bottom:BODY_HEIGHT,height:BODY_HEIGHT}};
    this.pages.push(page);this.current=page;this.area='content';this.cursor=0;return page;
  }
  finish(){
    const product=present(this.stamp.product||this.data.title||this.report.title),order=present(this.stamp.order||this.data.order),quantity=count(this.data.productQuantity??this.data.quantity??1);
    for(const [index,page]of this.pages.entries()){
      this.current=page;const height=page.productionBodyHeight??BODY_HEIGHT,shift=BODY_CENTER-height/2;
      const cells=new Set();for(const item of page.items){
        if(item.kind==='text')item.y+=shift;
        else if(item.kind==='line'){item.y1+=shift;item.y2+=shift;}
        else if(item.kind==='rect'||item.kind==='image')item.y+=shift;
        if(item.tableCell&&!cells.has(item.tableCell)){cells.add(item.tableCell);item.tableCell.top+=shift;item.tableCell.bottom+=shift;}
      }
      for(const table of page.productionTables||[])table.y+=shift;
      page.content.y=shift;page.content.bottom=shift+height;page.content.height=height;
      this.area='footer';const font=page.productionFont,label=documentMessage`Лист ${index+1} из ${this.pages.length}`;
      this.text(label,MARGIN+TABLE_WIDTH-textWidth(label,font),shift+font*.789,font,false,INK);
      Object.assign(page.items.at(-1),{productionPageNumber:true,productionPageNumberRight:MARGIN+TABLE_WIDTH});
      if(this.includeStamp){this.area='stamp';page.quantity=this.data.productQuantity??this.data.quantity??1;page.productionModuleName=present(this.stamp.model||this.report.modelName||'Model');drawProductionPortraitStamp(this,page);}
    }
    this.area='content';return appendProductionStampDetails(this);
  }
}

function rule(book,x,y,w,width=THIN){book.line(x,y,x+w,y,INK,width);}
function measuredTable(columns,rows,font){
  const padding=4.8,groups=(values,size=font)=>{
    for(let i=0;i<columns.length;i++)if(columns[i].group&&(i===0||columns[i-1].group!==columns[i].group)){
      let end=i+1;while(end<columns.length&&columns[end].group===columns[i].group)end++;
      const missing=Math.max(0,textWidth(columns[i].group,size)+padding+.05-values.slice(i,end).reduce((a,b)=>a+b,0));for(let j=i;j<end;j++)values[j]+=missing/(end-i);
    }return values;
  },measure=size=>{
    return groups(columns.map((column,index)=>Math.max(textWidth(column.label,size),...rows.flatMap(row=>String(row.cells[index]??'').split('\n').map(line=>textWidth(line,size))))+padding+.05),size);
  };
  let widths=measure(font),total=widths.reduce((sum,n)=>sum+n,0);
  if(total>TABLE_WIDTH){font=Math.max(font>BASE_FONT?8.52033:MIN_FONT,font*TABLE_WIDTH/total);widths=measure(font);total=widths.reduce((sum,n)=>sum+n,0);}
  const minima=groups(columns.map((column,i)=>Math.min(widths[i],Math.max(textWidth(column.label,font)+padding+.05,['material','name','code','grooves'].includes(column.key)?28:column.key==='number'?17:0))));
  // Very long real names wrap; reference-sized numeric columns and type never
  // shrink without limit to force an arbitrary number of records on one page.
  if(total>TABLE_WIDTH){const reducible=widths.reduce((sum,n,i)=>sum+n-minima[i],0),excess=total-TABLE_WIDTH;for(let i=0;i<widths.length;i++)widths[i]-=excess*(widths[i]-minima[i])/reducible;}
  const pitch=font*1.35+1.68,leading=font*1.35;
  return {columns:columns.map((c,i)=>({...c,width:widths[i]})),font,width:widths.reduce((a,b)=>a+b,0),pitch,leading};
}
function table(book,{title,section,columns,rows,kind,font=BASE_FONT,headerRows=2,group}){
  const layout=measuredTable(columns,rows,font);columns=layout.columns;font=layout.font;
  const {pitch,leading,width}=layout,headerHeight=pitch*headerRows,padding=4.8;
  const content=()=>{book.current.productionBodyHeight=book.cursor;};
  const header=()=>{
    const top=book.cursor,left=MARGIN,xs=[left];for(const column of columns)xs.push(xs.at(-1)+column.width);
    rule(book,left,top,width);rule(book,left,top+headerHeight,width);
    for(let i=0;i<xs.length;i++){
      const merged=i>0&&i<columns.length&&columns[i].group&&columns[i-1].group===columns[i].group;
      book.line(xs[i],top+(merged?pitch:0),xs[i],top+headerHeight,INK,THIN);
    }
    const label=(value,l,r,t,h)=>{const lines=wrapText(value,r-l-padding,font),base=t+(h-(lines.length-1)*leading)/2+font*.385;lines.forEach((line,i)=>{book.text(line,(l+r-textWidth(line,font))/2,base+i*leading,font,false,INK);Object.assign(book.current.items.at(-1),{tableHeader:true,tableCell:{left:l,right:r,top:t,bottom:t+h}});});};
    for(let i=0;i<columns.length;i++){
      const column=columns[i];
      if(headerRows===2&&column.group){
        if(i===0||column.group!==columns[i-1].group){let end=i+1;while(end<columns.length&&columns[end].group===column.group)end++;label(column.group,xs[i],xs[end],top,pitch);rule(book,xs[i],top+pitch,xs[end]-xs[i]);}
        label(column.label,xs[i],xs[i+1],top+pitch,pitch);
      }else label(column.label,xs[i],xs[i+1],top,headerHeight);
    }
    book.current.productionTables??=[];book.current.productionTables.push({kind,group,x:left,y:top,width,columns:columns.map(c=>({key:c.key,width:c.width})),font,headerHeight});
    book.cursor+=headerHeight;content();
  };
  const heading=()=>{
    book.area='header';const size=font+1.44,lines=wrapText(title,width,size);
    if(book.cursor===0)book.cursor=font*.789+font+4.56;
    else book.cursor+=30;
    for(const line of lines){book.text(line,MARGIN+(width-textWidth(line,size))/2,book.cursor,size,false,INK);book.cursor+=size*1.2;}
    book.cursor-=size*1.2;book.cursor+=font+2.76;
    const order=present(book.stamp.order||book.data.order),product=present(book.stamp.product||book.data.title||book.report.title),article=clean(book.data.article||book.report.code||book.report.article);
    for(const [label,value]of [[documentLabel('Заказ'),order],[documentLabel('Изделие'),product],[documentLabel('Артикул изделия'),article]]){
      const entries=wrapText(label+' '+value,width,font);
      for(const line of entries){book.text(line,MARGIN-.36,book.cursor,font,false,INK);rule(book,MARGIN-.36+textWidth(label,font)+1.2,book.cursor+.24,width-textWidth(label,font)-1.2);book.cursor+=font*1.15;}
    }
    book.cursor-=font*1.15;book.cursor+=font+1.08;book.area='content';
  };
  const begin=continued=>{
    book.page(documentLabel('Спецификация для производства')+(continued?documentLabel(' · продолжение'):''),section,font);
    if(continued)book.cursor=font*2.77;else heading();
    if(book.cursor+headerHeight+pitch>BODY_HEIGHT)throw Error(documentLabel('Название изделия или материала слишком длинное для производственной спецификации.'));header();
  };
  const headingHeight=()=>{
    const metadata=[present(book.stamp.order||book.data.order),present(book.stamp.product||book.data.title||book.report.title),clean(book.data.article||book.report.code||book.report.article)];
    const extra=metadata.reduce((n,v)=>n+Math.max(0,wrapText(v,width,font).length-1)*font*1.15,0);
    return 30+wrapText(title,width,font+1.44).length*(font+1.44)*1.2+font*5+extra;
  };
  if(!book.current||book.current.section!==section||book.cursor+headingHeight()+headerHeight+pitch>BODY_HEIGHT)begin(false);else{heading();header();}
  for(const row of rows){
    const cells=columns.map((column,i)=>wrapText(row.cells[i]??'',column.width-padding,font));let offset=0,remaining=Math.max(1,...cells.map(lines=>lines.length));
    while(remaining){
      const available=BODY_HEIGHT-book.cursor,whole=remaining*leading+1.68,capacity=Math.floor((available-1.68)/leading);
      if(capacity<1||available<pitch||!offset&&whole>available&&whole<BODY_HEIGHT-headerHeight-font*2.77){begin(true);continue;}
      const take=Math.min(remaining,capacity),height=take*leading+1.68,top=book.cursor;let x=MARGIN;
      rule(book,MARGIN,top,width);rule(book,MARGIN,top+height,width);
      cells.forEach((lines,index)=>{
        book.line(x,top,x,top+height,INK,THIN);const cell={left:x,right:x+columns[index].width,top,bottom:top+height};
        lines.slice(offset,offset+take).forEach((line,i)=>{
          book.text(line,x+padding/2,top+pitch/2+font*.385+i*leading,font,false,INK);
          Object.assign(book.current.items.at(-1),{tableKind:kind,tableColumn:columns[index].key,tableCell:cell,productionRowKey:row.key});
        });x+=columns[index].width;
      });
      book.line(x,top,x,top+height,INK,THIN);book.current.productionRows.push({kind,key:row.key,group,offset,take,...row.metadata});
      book.cursor+=height;content();offset+=take;remaining-=take;if(remaining)begin(true);
    }
  }
}

const partColumns=[
  {key:'number',get label(){return documentLabel('Поз.');},width:30},
  {key:'blankLength',get label(){return documentLabel('Длина[L]');},get group(){return documentLabel('Заготовка');},width:36},{key:'blankWidth',get label(){return documentLabel('Ширина[W]');},get group(){return documentLabel('Заготовка');},width:36},
  {key:'quantity',get label(){return documentLabel('Кол-во');},width:35},{key:'thickness',get label(){return documentLabel('Толщ.');},width:30},{key:'material',get label(){return documentLabel('Материал');},width:118},
  ...['Д1','Д2','Ш1','Ш2'].map((label,i)=>({key:['D1','D2','W1','W2'][i],get label(){return documentLabel(label);},width:20})),
  {key:'name',get label(){return documentLabel('Наименование');},width:70},{key:'grooves',get label(){return documentLabel('Паз');},width:44},
  {key:'finishedLength',get label(){return documentLabel('Длина');},get group(){return documentLabel('Готовая деталь');},width:36},{key:'finishedWidth',get label(){return documentLabel('Ширина');},get group(){return documentLabel('Готовая деталь');},width:36},
];
function columnsFor(group){
  const profiles=group.kind==='profile'||group.rows.every(row=>row.kind==='profile'),edges=group.rows.some(row=>Object.values(row.edges??{}).some(clean)),grooves=group.rows.some(row=>clean(row.grooves)),thickness=group.rows.some(row=>Number.isFinite(row.thickness??group.thickness));
  const columns=partColumns.filter(column=>!(profiles&&['blankWidth','finishedWidth'].includes(column.key))&&!(!thickness&&column.key==='thickness')&&!(!edges&&['D1','D2','W1','W2'].includes(column.key))&&!(!grooves&&column.key==='grooves')).map(column=>({...column,...(column.key==='name'&&group.rows.some(row=>clean(row.notes))?{label:documentLabel('Наименование / примечание')}:{})}));
  const total=columns.reduce((sum,column)=>sum+column.width,0);
  return columns.map(column=>({...column,width:column.width/total*(WIDTH-MARGIN*2)}));
}

/** The production projection already contains exact grouped manufacturing rows
 * and order-scaled totals; share it with XLSX instead of rebuilding counts here. */
export function generateProductionDocuments(report,{productionData,module='all',stamp={},includeStamp=true,drawingStyle,edgeReservePercent=0,cuttingPlan=null,cutting={}}={}){
  const data=productionData??(Array.isArray(report?.partMaterials)?report:documentProductionOrderData(report,{module,stamp,edgeReservePercent,cuttingPlan,cutting}));
  if(!data)throw Error(documentLabel('Не прочитаны данные производственной спецификации. Сформируйте комплект заново.'));
  const book=new ProductionPages(report,data,{stamp,includeStamp,drawingStyle});
  for(const [groupIndex,group] of (data.partMaterials??[]).entries()){
    if(!group.rows?.length)continue;
    const columns=columnsFor(group);
    const rows=group.rows.map((row,index)=>{
      const position=positions(row),edges=row.edges??{},values={number:position,blankLength:number(row.blankLength),blankWidth:number(row.blankWidth),quantity:count(row.quantity),thickness:number(row.thickness??group.thickness),material:present(row.material||group.material),...Object.fromEntries(['D1','D2','W1','W2'].map(key=>[key,clean(edges[key])])),name:[present(row.name),clean(row.notes)].filter(Boolean).join('\n'),grooves:clean(row.grooves),finishedLength:number(row.finishedLength),finishedWidth:number(row.finishedWidth)};
      return {key:`material-${groupIndex}-row-${index}`,cells:columns.map(column=>values[column.key]),metadata:{numbers:row.numbers??[position],name:row.name,quantity:row.quantity,baseQuantity:row.baseQuantity,blankLength:row.blankLength,blankWidth:row.blankWidth,finishedLength:row.finishedLength,finishedWidth:row.finishedWidth,material:row.material||group.material,thickness:row.thickness??group.thickness,edges,grooves:row.grooves,notes:row.notes}};
    });
    table(book,{title:documentLabel('Спецификация на ')+present(group.material),section:'production-materials',columns,rows,kind:'production-parts',group:group.material});
  }
  const hardware=(data.hardware??[]).filter(row=>Number.isFinite(row.quantity)&&row.quantity>0);
  if(hardware.length)table(book,{title:documentLabel('Спецификация на фурнитуру, покупные изделия'),section:'production-hardware',columns:[{key:'name',label:documentLabel('Наименование'),width:365},{key:'code',label:documentLabel('Артикул'),width:136},{key:'quantity',label:documentLabel('Кол-во'),width:50}],font:9.600375,headerRows:1,rows:hardware.map((row,index)=>({key:`hardware-${index}`,cells:[present(row.name),clean(row.code),quantityText(row)],metadata:{name:row.name,code:row.code,unit:row.unit,quantity:row.quantity,baseQuantity:row.baseQuantity}})),kind:'production-hardware'});
  if(!book.pages.length){book.page(documentLabel('Спецификация для производства'),'production-empty');book.text(documentLabel('В выбранном составе нет производственных деталей и комплектующих.'),MARGIN,book.cursor+10,9,false,INK);}
  return book.finish();
}
