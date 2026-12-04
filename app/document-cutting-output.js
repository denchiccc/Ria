import {documentLabel} from './document-locale.js';
import {DocumentPages} from './document-pages.js';
import {cuttingOmissions} from './document-supplement-pages.js';
import {cuttingEdges,cuttingPartNumber,cuttingPlanMetrics} from './document-cutting-data.js';
import {documentFileName} from './document-archive.js';
import {documentEdgeInventory} from './document-edge-inventory.js';
import {mm} from './drawing-svg.js';
import {cuttingMapGrooves,cuttingSawCenter} from './document-cutting-map-marks.js';
import {cuttingTopX} from './document-cutting-orientation.js';

const format=stock=>[stock.length,stock.width].map(mm).join(' × ');
const area=rect=>rect.width*rect.height;
const metres=value=>value.toLocaleString('ru-RU',{maximumFractionDigits:3});
const squareMetres=value=>metres(value/1e6);
const stockFor=(group,sheet)=>sheet.stock??group.sheet;
const stockType=stock=>stock.kind==='remnant'?documentLabel('Остаток'):Number.isSafeInteger(stock.quantity)?documentLabel('Лист в наличии'):documentLabel('Лист к закупке');
const stockId=(stock,sheet)=>Number.isSafeInteger(stock.quantity)?[stock.id,stock.quantity>1&&sheet.stockInstance?sheet.stockInstance+'/'+stock.quantity:''].filter(Boolean).join(' '):'';
const job=(report,stamp)=>[stamp.order?documentLabel('Заказ ')+stamp.order:'',stamp.product||report.title,report.revision?documentLabel('Редакция ')+report.revision:''].filter(Boolean).join(' · ');

export function prepareCuttingOutput(plan,{minRemnantLength,minRemnantWidth}={}){
  const length=Number(minRemnantLength)||0,width=Number(minRemnantWidth)||0;
  if(length<0||width<0||![length,width].every(Number.isFinite))throw Error(documentLabel('Минимальные размеры остатков должны быть неотрицательными.'));
  if(!length&&!width)return plan;
  return {...plan,groups:plan.groups.map(group=>({...group,sheets:group.sheets.map(sheet=>({...sheet,leftovers:sheet.leftovers.map(rect=>({
    ...rect,scrap:rect.scrap===true||Math.max(rect.width,rect.height)<length||Math.min(rect.width,rect.height)<width
  }))}))}))};
}

export function cuttingSummaryPages(report,plan,stamp={}){
  const rows=[],usedStock=new Map(),totals={sheets:0,inStock:0,remnants:0,input:0,parts:0,reusable:0,scrap:0,kerfAndTrim:0};
  for(const group of plan.groups){
    for(const sheet of group.sheets){
      const stock=sheet.sourceStock??stockFor(group,sheet),input=stock.length*stock.width;
      const partArea=sheet.placements.reduce((sum,rect)=>sum+area(rect),0);
      const usable=sheet.leftovers.filter(rect=>!rect.scrap).reduce((sum,rect)=>sum+area(rect),0);
      const scrap=sheet.leftovers.filter(rect=>rect.scrap).reduce((sum,rect)=>sum+area(rect),0);
      const type=stockType(stock),id=stockId(stock,sheet);
      const key=JSON.stringify([group.key,type,stock.length,stock.width,id]);
      if(!usedStock.has(key))usedStock.set(key,[group.material,mm(group.thickness),type,format(stock),id,0]);
      usedStock.get(key)[5]++;
      totals[stock.kind==='remnant'?'remnants':Number.isSafeInteger(stock.quantity)?'inStock':'sheets']++;
      totals.input+=input;
      totals.parts+=partArea;
      totals.reusable+=usable;
      totals.scrap+=scrap;
      totals.kerfAndTrim+=Math.max(0,input-partArea-usable-scrap);
      for(const remnant of sheet.leftovers.filter(rect=>!rect.scrap)){
        rows.push([group.material,sheet.number,sheet.number+' / '+remnant.id,mm(remnant.width),mm(remnant.height),squareMetres(area(remnant))]);
      }
    }
  }
  const metrics=cuttingPlanMetrics(plan.groups.flatMap(group=>group.sheets));
  const incomplete=cuttingOmissions(plan).reduce((total,row)=>total+(row.quantity??1),0);
  const percent=totals.input?(totals.parts/totals.input*100).toLocaleString('ru-RU',{maximumFractionDigits:2}):'—';
  const subtitle=[
    job(report,stamp),
    documentLabel('Изделий: ')+(plan.quantity??1)+documentLabel(' · заготовок: ')+plan.placedCount+documentLabel(' · листов к закупке: ')+totals.sheets+documentLabel(' · листов в наличии: ')+totals.inStock+documentLabel(' · использовано остатков: ')+totals.remnants,
    incomplete?documentLabel('Комплект неполный · не размещено ')+incomplete+documentLabel(' · см. перечень причин'):documentLabel('Все заготовки задания размещены'),
    documentLabel('Площади, м² · вход ')+squareMetres(totals.input)+documentLabel(' · заготовки ')+squareMetres(totals.parts)+documentLabel(' · полезные остатки ')+squareMetres(totals.reusable)+documentLabel(' · обрезки ')+squareMetres(totals.scrap)+documentLabel(' · пропил и подрезка ')+squareMetres(totals.kerfAndTrim),
    documentLabel('КИМ ')+percent+documentLabel('% · резов ')+metrics.cuts+documentLabel(' · длина резов ')+mm(metrics.cutLength/1000)+documentLabel(' м · смен направления ')+metrics.directionChanges
  ].filter(Boolean).join('\n');
  const book=new DocumentPages(report);
  book.table(documentLabel('Сводка раскроя'),[documentLabel('Материал'),documentLabel('Толщ., мм'),documentLabel('Что взять'),documentLabel('Формат, мм'),documentLabel('Номер остатка'),documentLabel('Кол.')],[285,64,90,115,168,64],[...usedStock.values()],{section:'cutting-summary',subtitle});
  const edges=documentEdgeInventory({parts:plan.groups.flatMap(group=>group.parts)},{quantity:plan.quantity??1});
  if(edges.rows.length)book.table(documentLabel('Кромка на всю партию'),[documentLabel('Кромка'),documentLabel('Артикул'),documentLabel('Участков'),documentLabel('Чистая, м')],
    [382,184,100,120],edges.rows.map(row=>[row.material,row.code,row.segments,metres(row.cleanMetres)]),
    {section:'cutting-summary',subtitle:edges.warnings.join('\n')});
  if(rows.length)book.table(documentLabel('Полезные остатки после раскроя'),[documentLabel('Материал'),documentLabel('Карта'),documentLabel('Остаток'),documentLabel('Размер X, мм'),documentLabel('Размер Y, мм'),documentLabel('Площадь, м²')],[281,63,112,110,110,110],rows,{section:'cutting-summary',subtitle:job(report,stamp)});
  return book.pages;
}

const csvValue=value=>{
  const text=String(value??'');
  const safe=/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text)&&!Number.isFinite(Number(text))?"'"+text:text;
  return '"'+safe.replaceAll('"','""')+'"';
};

function cuttingCsv(plan){
  const rows=[[documentLabel('Материал'),documentLabel('Толщина, мм'),documentLabel('Карта'),documentLabel('Источник листа'),documentLabel('Позиция'),documentLabel('Деталь'),documentLabel('Модуль'),documentLabel('Экземпляр'),documentLabel('Заготовка X, мм'),documentLabel('Заготовка Y, мм'),documentLabel('Готовая X, мм'),documentLabel('Готовая Y, мм'),documentLabel('Поворот, °'),documentLabel('Кромка слева'),documentLabel('Кромка справа'),documentLabel('Кромка сверху'),documentLabel('Кромка снизу'),documentLabel('Пазы')]];
  for(const group of plan.groups){
    for(const sheet of group.sheets){
      const stock=stockFor(group,sheet);
      for(const placement of sheet.placements){
        const {part}=placement;
        const dimensions=part.drawing?.dimensions??part.dimensions??[];
        const rotated=placement.rotation%180!==0;
        const bands=placement.edges??cuttingEdges(part,placement.rotation).edges;
        const edges=side=>bands.filter(edge=>edge.side===side).map(edge=>
          (edge.material||edge.materialName||edge.name||documentLabel('Кромка'))+(edge.partial?documentLabel(' (часть стороны)'):'')).join(' / ');
        rows.push([group.material,group.thickness,sheet.number,[stockType(stock),stockId(stock,sheet),format(stock)].filter(Boolean).join(' · '),cuttingPartNumber(part),part.name,part.module?.number,
          placement.copyNumber??1,mm(placement.width),mm(placement.height),mm(dimensions[rotated?1:0]),mm(dimensions[rotated?0:1]),
          placement.rotation,edges('left'),edges('right'),edges('top'),edges('bottom'),
          [...new Map(cuttingMapGrooves(placement).map(groove=>[groove.sourceOperationIndex,groove.name||groove.label||documentLabel('Паз')])).values()].join(' / ')]);
      }
    }
  }
  return '\uFEFF'+rows.map(row=>row.map(csvValue).join(';')).join('\r\n')+'\r\n';
}

function cuttingDxf(group,sheet,origin){
  const stock=stockFor(group,sheet),pairs=[];
  const offsetX=['top-right','bottom-right'].includes(origin)?stock.length:0;
  const offsetY=['top-left','top-right'].includes(origin)?stock.width:0;
  let nextHandle=0x100;
  const handle=()=>((nextHandle++).toString(16).toUpperCase());
  const add=(...entries)=>pairs.push(...entries);
  const coordinate=value=>Number(value.toFixed(6));
  const dxfX=x=>coordinate(cuttingTopX(sheet.origin,stock.length,x)-offsetX);
  const dxfY=y=>coordinate(stock.width-y-offsetY);
  const line=(layer,x1,y1,x2,y2)=>{
    if(x1===x2&&y1===y2)return;
    add(0,'LINE',5,handle(),100,'AcDbEntity',8,layer,100,'AcDbLine',10,dxfX(x1),20,dxfY(y1),30,0,
      11,dxfX(x2),21,dxfY(y2),31,0);
  };
  const rectangle=(layer,x,y,w,h)=>{
    line(layer,x,y,x+w,y);line(layer,x+w,y,x+w,y+h);
    line(layer,x+w,y+h,x,y+h);line(layer,x,y+h,x,y);
  };
  const layers=['STOCK','BLANKS','CUTS','REMNANTS','SCRAP'];
  add(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,0,'ENDSEC',
    0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',5,'10',330,0,100,'AcDbSymbolTable',70,layers.length);
  for(const layer of layers)add(0,'LAYER',5,handle(),330,'10',100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',2,layer,70,0,62,7,6,'CONTINUOUS');
  add(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  rectangle('STOCK',0,0,stock.length,stock.width);
  for(const rect of sheet.placements)rectangle('BLANKS',rect.x,rect.y,rect.width,rect.height);
  for(const rect of sheet.leftovers)rectangle(rect.scrap?'SCRAP':'REMNANTS',rect.x,rect.y,rect.width,rect.height);
  for(const cut of sheet.cuts){
    const center=cuttingSawCenter(cut);
    if(cut.axis==='x')line('CUTS',center,cut.from,center,cut.to);
    else line('CUTS',cut.from,center,cut.to,center);
  }
  add(0,'ENDSEC',0,'EOF');
  return pairs.join('\r\n')+'\r\n';
}

export function cuttingExportAttachments(report,plan,{csv=false,dxf=false,dxfOrigin='bottom-left'}={},stamp={}){
  if(!plan?.sheetCount)return [];
  const result=[];
  if(csv){
    const name=documentLabel('Заготовки раскроя.csv');
    result.push({name,title:documentLabel('Заготовки раскроя'),archivePath:documentLabel('02_Раскрой/')+name,blob:new Blob([cuttingCsv(plan)],{type:'text/csv;charset=utf-8'})});
  }
  if(dxf){
    const base=documentFileName(stamp.order||report.title).slice(0,48);
    let number=0;
    for(const group of plan.groups)for(const sheet of group.sheets){
      const name=base+'-'+(++number)+'-'+documentFileName(group.material).slice(0,65)+documentLabel('-карта-')+sheet.number+'.dxf';
      result.push({name,title:name.slice(0,-4),archivePath:documentLabel('02_Раскрой/DXF/')+name,blob:new Blob([cuttingDxf(group,sheet,dxfOrigin)],{type:'application/dxf'})});
    }
  }
  return result;
}
