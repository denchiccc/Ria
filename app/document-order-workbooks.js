import {getLanguage} from './site-locale.js';
import {documentLabel} from './document-locale.js';
import {documentArchive,documentFileName} from './document-archive.js';
import {ORDER_WORKBOOK_TEMPLATES} from './document-order-workbook-template.js';
import {registerMaterialSections,registerCategoryLabel} from './document-register-groups.js';
import {registerMaterialLines} from './document-register-sheet-stock.js';

const MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL_NS='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const MATERIAL_WIDTHS=[31.99,99.99,14.16,14.16,14.16,14.16];
const FACADE_WIDTHS=[19.66,5.16,7.49,49.83,25.83,7.99,9.83,15.82];
const MATERIAL_HEADERS=['Артикул','Наименование','Ед. изм. с модели','Количество в изделии','Количество в заказе','Примечание'];
const FACADE_HEADERS=['Позиция детали','Кол','Толщ.','Наименование материала','Наименование детали','Готовая деталь','','Фрезеровка'];
// The fixed templates retain these original TK-137 styles before the later
// generated styles. Reuse them without rewriting the validated OOXML package.
const MATERIAL_STYLES={title:2,category:2,metadata:1,metadataValue:1,headerFirst:3,header:4,bodyFirst:5,body:6};
const FACADE_STYLES={metadata:1,metadataValue:1,category:2,headerFirst:3,header:4,bodyFirst:6,body:5};
const clean=value=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
const escape=value=>clean(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const column=index=>String.fromCharCode(65+index);
const dimensionMm=value=>Number.isFinite(value)?Math.round(value*100)/100:value;

function cell(address,value,style,{number=false}={}){
  if(number&&value!==null&&value!==undefined&&value!==''){
    if(typeof value!=='number'||!Number.isFinite(value))throw Error(documentLabel('В ведомости найдено некорректное числовое значение.'));
    return `<c r="${address}" s="${style}" t="n"><v>${Object.is(value,-0)?0:value}</v></c>`;
  }
  const text=clean(value);if(text.length>32767)throw Error(documentLabel('Текст позиции слишком длинный для Excel.'));
  return `<c r="${address}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escape(text)}</t></is></c>`;
}
function row(index,cells,height=15){return `<row r="${index}" ht="${Math.min(409,Math.max(13.5,height))}" customHeight="1">${cells.join('')}</row>`;}
function blank(index){return row(index,[],13.5);}
function groupRows(rows,key){const groups=new Map();for(const item of rows){const name=clean(item[key]).trim()||documentLabel('Прочее');if(!groups.has(name))groups.set(name,[]);groups.get(name).push(item);}return groups;}
function sourceDate(value){return value?clean(value):new Intl.DateTimeFormat(getLanguage()==='en'?'en-GB':'ru-RU').format(new Date());}

function worksheet({rows,merges,widths,lastRow,kind}){
  const last=column(widths.length-1),margins=kind==='materials'?'left="0.39375" right="0.39375" top="0.39375" bottom="0.7875"':'left="0" right="0" top="0" bottom="0"';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${lastRow}"/><sheetViews><sheetView showGridLines="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultColWidth="14.16015625" defaultRowHeight="${kind==='materials'?13.5:15}"/><cols>${widths.map((width,index)=>`<col min="${index+1}" max="${index+1}" width="${width}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData>${merges.length?`<mergeCells count="${merges.length}">${merges.map(ref=>`<mergeCell ref="${ref}"/>`).join('')}</mergeCells>`:''}<printOptions horizontalCentered="0" verticalCentered="0"/><pageMargins ${margins} header="0.511811023622047" footer="0.511811023622047"/><pageSetup paperSize="9" scale="100" orientation="landscape" pageOrder="downThenOver" fitToWidth="1" fitToHeight="0" horizontalDpi="300" verticalDpi="300"/></worksheet>`;
}
async function pack(kind,sheets,{cancelled}){
  const parts={...ORDER_WORKBOOK_TEMPLATES[kind].parts};
  const workbook=parts['xl/workbook.xml'],prefix=/<((?:[\w.-]+:)?)workbook\b/.exec(workbook)[1];
  const firstId=/\br:id="([^"]+)"/.exec(workbook)[1],lastColumn=kind==='materials'?'F':'H';
  const sheetTags=[],areas=[];
  for(const [index,sheet] of sheets.entries()){
    const number=index+1,path=`xl/worksheets/sheet${number}.xml`,id=index===0?firstId:'rIdSheet'+number;
    parts[path]=sheet.xml;
    sheetTags.push(`<${prefix}sheet name="${escape(sheet.name)}" sheetId="${number}" r:id="${id}" xmlns:r="${REL_NS}" />`);
    const area=`'${sheet.name.replace(/'/g,"''")}'!$A$1:$${lastColumn}$${sheet.lastRow}`;
    areas.push(`<${prefix}definedName name="_xlnm.Print_Area" localSheetId="${index}">${escape(area)}</${prefix}definedName>`);
    if(index>0){
      const rel=`<Relationship Type="${REL_NS}/worksheet" Target="/${path}" Id="${id}" />`;
      parts['xl/_rels/workbook.xml.rels']=parts['xl/_rels/workbook.xml.rels'].replace('</Relationships>',rel+'</Relationships>');
      const type=`<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml" />`;
      parts['[Content_Types].xml']=parts['[Content_Types].xml'].replace('</Types>',type+'</Types>');
    }
  }
  parts['xl/workbook.xml']=workbook.replace(/<(?:[\w.-]+:)?sheets>[\s\S]*?<\/(?:[\w.-]+:)?sheets>/,
    `<${prefix}sheets>${sheetTags.join('')}</${prefix}sheets><${prefix}definedNames>${areas.join('')}</${prefix}definedNames>`);
  const zip=await documentArchive(Object.entries(parts).map(([name,xml])=>({name,blob:new Blob([xml],{type:'application/xml'})})),{paths:true,cancelled});
  return new Blob([zip],{type:MIME});
}

function materialSheet(data,{title,groups}){
  const styles=MATERIAL_STYLES,rows=[],merges=[];let index=1;
  rows.push(row(index,[cell('A'+index,title+' · '+sourceDate(data.dateText),styles.title)],15));merges.push(`A${index}:F${index}`);index++;
  for(const [groupIndex,[category,items]] of Array.from(groups).entries()){
    rows.push(row(index,[cell('A'+index,documentLabel('Таблица ')+registerCategoryLabel(category),styles.category)],15));merges.push(`A${index}:F${index}`);index++;
    if(groupIndex===0){rows.push(blank(index++));rows.push(row(index,[cell('A'+index,documentLabel('Заказ'),styles.metadata),cell('B'+index,data.order,styles.metadataValue)],14.25));index++;rows.push(row(index,[cell('A'+index,documentLabel('Изделие'),styles.metadata),cell('B'+index,data.title,styles.metadataValue)],14.25));index++;}
    else{rows.push(blank(index++));}
    rows.push(blank(index++));rows.push(row(index,MATERIAL_HEADERS.map((name,col)=>cell(column(col)+index,documentLabel(name),col===0?styles.headerFirst:styles.header)),24.75));index++;
    for(const item of items)for(const values of registerMaterialLines(item)){
      const status=item.sheetStatus&&values[1]===item.sheetStatus;
      const height=status?13.5*Math.ceil(item.sheetStatus.length/70):13.5;
      const cells=values.map((value,col)=>{
        const style=status&&col===1?ORDER_WORKBOOK_TEMPLATES.materials.styles.body:col===0?styles.bodyFirst:styles.body;
        return cell(column(col)+index,value,style,{number:col===3||col===4});
      });
      rows.push(row(index,cells,height));index++;
    }
    if(groupIndex<groups.size-1){rows.push(blank(index++),blank(index++));}
  }
  const lastRow=index-1;
  return {name:title,lastRow,xml:worksheet({rows,merges,widths:MATERIAL_WIDTHS,lastRow,kind:'materials'})};
}
async function facadeWorkbook(data,options){
  const styles=FACADE_STYLES,rows=[],merges=[],groups=groupRows(data.facades,'material');let index=1;
  for(const [groupIndex,[material,items]]of Array.from(groups).entries()){
    if(groupIndex)rows.push(row(index++,[]));
    for(const [label,value]of[[documentLabel('Заказ'),data.order],[documentLabel('Изделие'),data.title],[documentLabel('Артикул изделия'),data.article]]){rows.push(row(index,[cell('A'+index,label,styles.metadata),cell('B'+index,value,styles.metadataValue)]));merges.push(`B${index}:H${index}`);index++;}
    rows.push(row(index,[cell('A'+index,documentLabel('Спецификация на ')+material,styles.category)]));merges.push(`A${index}:H${index}`);index++;
    const header=index;rows.push(row(index,FACADE_HEADERS.map((text,col)=>cell(column(col)+index,documentLabel(text),col===0?styles.headerFirst:styles.header))));index++;
    rows.push(row(index,FACADE_HEADERS.map((_text,col)=>cell(column(col)+index,col===5?documentLabel('Длина'):col===6?documentLabel('Ширина'):'',col===0?styles.headerFirst:[5,6].includes(col)?styles.body:styles.header))));
    for(const col of['A','B','C','D','E','H'])merges.push(`${col}${header}:${col}${index}`);merges.push(`F${header}:G${header}`);index++;
    for(const item of items){
      const values=[item.position,item.quantity,dimensionMm(item.thickness),item.material,item.name,dimensionMm(item.length),dimensionMm(item.width),item.milling];
      rows.push(row(index,values.map((value,col)=>cell(column(col)+index,value,col===0?styles.bodyFirst:styles.body,{number:[1,2,5,6].includes(col)}))));
      index++;
    }
  }
  const lastRow=index-1;
  return pack('facades',[{name:documentLabel('Спецификация фасадов'),lastRow,xml:worksheet({rows,merges,widths:FACADE_WIDTHS,lastRow,kind:'facades'})}],options);
}

/** Printable order sheets following the production examples; no model-tree rows. */
export async function documentOrderWorkbooks(data,{cancelled=()=>false}={}){
  const outputs=[],title=clean(data?.title).trim()||documentLabel('Изделие'),project=documentFileName(title).slice(0,110),options={cancelled};
  if(!data||!Array.isArray(data.materials)||!Array.isArray(data.facades))throw Error(documentLabel('Не удалось подготовить строки ведомостей.'));
  const source={...data,title};
  if(data.materials.length){
    const sheets=registerMaterialSections(data.materials).map(section=>materialSheet(source,section));
    const blob=await pack('materials',sheets,options);
    if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');
    outputs.push({id:'materials-workbook',title:documentLabel('Список материалов и фурнитуры'),name:project+documentLabel(' Список материалов и фурнитуры.xlsx'),blob});
  }
  if(data.facades.length){const blob=await facadeWorkbook(source,options);if(cancelled())throw new DOMException(documentLabel('Отменено'),'AbortError');outputs.push({id:'facades-workbook',title:documentLabel('Спецификация для заказов фасадов'),name:project+documentLabel('_Спецификация для заказов фасадов.xlsx'),blob});}
  return outputs;
}

// The quick order view reuses the materials workbook styles and ZIP package.
// The user can edit a price in Excel and recalculate the same subtotals.
export async function materialUsageWorkbook({title,heading,currency,source,notes,groups,totalLabel,headers}){
  const rows=[],merges=[],subtotals=[];
  const styles=ORDER_WORKBOOK_TEMPLATES.materials.styles;
  const merged=(value,style,height=20)=>{
    const index=rows.length+1;
    rows.push(row(index,[cell('A'+index,value,style)],height));
    merges.push('A'+index+':F'+index);
  };
  const formula=(address,expression,value)=>`<c r="${address}" s="${styles.number}" t="${value==null?'str':'n'}"><f>${escape(expression)}</f><v>${value??''}</v></c>`;
  merged(heading+' · '+currency,styles.title,24);
  merged(title,styles.metadata);
  if(source)merged(source,styles.metadata);
  const headerRow=rows.length+1;
  rows.push(row(headerRow,headers.map((header,i)=>cell(column(i)+headerRow,header,styles.header)),23));
  let totalCents=0,hasPrice=false;
  for(const group of groups){
    merged(group.name,styles.category);
    const start=rows.length+1;
    let subtotalCents=0,priced=false;
    for(const item of group.rows){
      const index=rows.length+1;
      const values=[item.name,item.detail,item.quantity,item.unit,item.price];
      const cells=values.map((value,col)=>cell(column(col)+index,value,styles.body,{number:col===2||col===4}));
      if(item.priceable){
        cells.push(formula('F'+index,`IF(COUNT(C${index},E${index})=2,ROUND(C${index}*E${index},2),"")`,item.amount));
        if(item.amount!=null){subtotalCents+=Math.round(item.amount*100);priced=true;}
      }
      const lines=Math.max(1,Math.ceil(clean(item.name).length/35),Math.ceil(clean(item.detail).length/60));
      rows.push(row(index,cells,Math.max(20,lines*16)));
    }
    const end=rows.length,index=end+1,span='F'+start+':F'+end;
    rows.push(row(index,[cell('A'+index,totalLabel,styles.category),formula('F'+index,`IF(COUNT(${span}),SUM(${span}),"")`,priced?subtotalCents/100:null)],20));
    merges.push('A'+index+':E'+index);
    subtotals.push('F'+index);
    totalCents+=subtotalCents;hasPrice||=priced;
  }
  const index=rows.length+1,refs=subtotals.join(',');
  rows.push(row(index,[cell('A'+index,totalLabel+' · '+currency,styles.title),formula('F'+index,`IF(COUNT(${refs}),SUM(${refs}),"")`,hasPrice?totalCents/100:null)],24));
  merges.push('A'+index+':E'+index);
  for(const note of notes)merged(note,styles.metadata);
  const lastRow=rows.length;
  const sheet={name:heading,lastRow,xml:worksheet({rows,merges,widths:[42,66,14,12,16,18],lastRow,kind:'materials'})};
  return pack('materials',[sheet],{cancelled:()=>false});
}
