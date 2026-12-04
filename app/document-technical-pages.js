import {documentLabel,documentMessage,documentUnit} from './document-locale.js';
import {DocumentPages, PAGE_WIDTH, PAGE_HEIGHT, wrapDocumentText} from './document-pages.js';
import {mm} from './drawing-svg.js';
import {productionDrawingPage,finishProductionDrawingPages,productionDrawingColor} from './document-production-drawing-pages.js';

const ink='#222222', muted='#555555', margin=18, inset=28;
const value=v=>String(v??'').trim()||'—';
const partLabel=part=>part.displayNumber||part.number;
const count=n=>Number(n??1).toLocaleString('ru-RU',{maximumFractionDigits:3});
const textHeight=(lines,size)=>lines.length*size*1.3;

export function portraitSpecificationOptions(options){
  const width=options.width??PAGE_WIDTH,height=options.height??PAGE_HEIGHT;
  return {...options,width:Math.min(width,height),height:Math.max(width,height),assemblySpecificationSheet:true};
}

export const ASSEMBLY_VIEW_LABELS=Object.freeze({
  get front(){return documentLabel('Спереди');},get back(){return documentLabel('Сзади');},get left(){return documentLabel('Слева');},get right(){return documentLabel('Справа');},get top(){return documentLabel('Сверху');},get bottom(){return documentLabel('Снизу');},
});

export function normalizeAssemblyViews(views){
  const selected=Array.isArray(views)?Object.keys(ASSEMBLY_VIEW_LABELS).filter(view=>views.includes(view)):[];
  return selected.length?selected:['front'];
}

export const ASSEMBLY_SPECIFICATION_SECTIONS=Object.freeze({
  'production-module-parts':'Панели',
  'production-module-profiles':'Профили',
  'production-module-hardware':'Фурнитура и покупные изделия',
  'production-mounting-bores':'Монтажные отверстия',
  'production-face-joints':'Присадка в пласти',
});

export function normalizeAssemblySpecificationSections(sections){
  const keys=Object.keys(ASSEMBLY_SPECIFICATION_SECTIONS);
  return Array.isArray(sections)?keys.filter(kind=>sections.includes(kind)):keys;
}

export function assemblyDocumentSettings(options={}){
  const pageSize=options?.orientation==='portrait'?{width:PAGE_HEIGHT,height:PAGE_WIDTH}:
    options?.orientation==='landscape'?{width:PAGE_WIDTH,height:PAGE_HEIGHT}:undefined;
  const fontSize=Number(options?.fontSize),separateSpecifications=new Set(Array.isArray(options?.separateSpecifications)?options.separateSpecifications:[]);
  return {pageSize,fontSize:fontSize>=7&&fontSize<=16?fontSize:undefined,separateSpecifications,views:normalizeAssemblyViews(options?.views),
    classicAxonometricOnly:options?.classicAxonometricOnly===true,
    classicSeparateSpecifications:options?.classicSeparateSpecifications===true,
    classicSpecificationSections:new Set(normalizeAssemblySpecificationSections(options?.classicSpecificationSections))};
}

// A practical workshop sheet, not a claim of compliance with a drawing standard.
// The stamp is measured before the content is laid out, so long source names
// cannot silently disappear or cover the specification.
export class TechnicalDocumentPages extends DocumentPages{
  constructor(report,{stamp={},includeStamp=true,drawingStyle,factoryTemplate}={}){super(report,{drawingStyle});this.stamp={...stamp};this.includeStamp=includeStamp;this.factoryTemplate=factoryTemplate;this.area='content';}
  text(text,x,y,size=9,bold=false,color=ink,options={}){super.text(text,x,y,size,bold,this.factoryTemplate?productionDrawingColor(color,{text:true}):color==='#294b3e'?ink:color,options);this.current.items.at(-1).area=this.area;}
  line(x1,y1,x2,y2,color=ink,width=.5,dash=false){super.line(x1,y1,x2,y2,this.factoryTemplate?productionDrawingColor(color):color,width,dash);this.current.items.at(-1).area=this.area;}
  rect(x,y,w,h,fill='#fff',stroke=ink){super.rect(x,y,w,h,this.factoryTemplate&&fill!=='none'?'#ffffff':fill,this.factoryTemplate?productionDrawingColor(stroke):stroke);this.current.items.at(-1).area=this.area;}
  stampRows(page){
    const width=page.width-margin*2;
    const rows=[
      [{label:documentLabel('Компания'),value:value(this.stamp.company),share:1}],
      [{label:documentLabel('Изделие'),value:value(this.stamp.product||this.report.title),share:1}],
      [
        {label:documentLabel('Заказ'),value:value(this.stamp.order),share:.20},
        {label:documentLabel('Разработчик'),value:value(this.stamp.developer),share:.33},
        {label:documentLabel('Модуль / позиция'),value:value(page.moduleNumber),share:.20},
        {label:documentLabel('Кол-во'),value:count(page.quantity),share:.10},
        {label:documentLabel('Лист / листов'),value:'000 / 000',share:.17,pageNumber:true}
      ]
    ];
    return rows.map(cells=>{
      cells=cells.map(cell=>({...cell,width:width*cell.share,lines:wrapDocumentText(cell.value,width*cell.share-12,9)}));
      return {cells,height:Math.max(29,...cells.map(c=>textHeight(c.lines,9)+17))};
    });
  }
  page(title,section='drawings',{width=PAGE_WIDTH,height=PAGE_HEIGHT,moduleNumber='',quantity=this.stamp.quantity||1,assemblySpecificationSheet=false}={}){
    if(this.factoryTemplate==='production-bazis'){
      const page=productionDrawingPage(this,title,section,{width,height,moduleNumber,quantity});
      if(assemblySpecificationSheet)page.assemblySpecificationSheet=true;
      return page;
    }
    const p={title,section,width,height,moduleNumber,quantity,items:[],...(this.includeStamp?{frameInset:margin}:{})};
    if(assemblySpecificationSheet)p.assemblySpecificationSheet=true;
    p.stampRows=this.includeStamp?this.stampRows(p):[];
    p.stampTop=height-margin-p.stampRows.reduce((n,row)=>n+row.height,0);
    const titleLines=wrapDocumentText(title,width-inset*2,12);
    const top=43+titleLines.length*15;
    p.content={x:inset,y:top,width:width-inset*2,bottom:p.stampTop-10};
    p.content.height=p.content.bottom-p.content.y;
    if(p.content.height<90)throw Error(documentLabel('Текст штампа или заголовка слишком длинный для листа. Сократите поля перед формированием комплекта.'));
    this.pages.push(p);this.current=p;this.area='header';
    this.text(documentLabel('МЕБЕЛЬ VIEW · ТЕХНИЧЕСКИЙ КОМПЛЕКТ'),inset,31,7,false,muted);
    titleLines.forEach((t,i)=>this.text(t,inset,47+i*15,12,true,ink));
    this.area='content';return p;
  }
  table(title,headers,widths,rows,{section='specification',subtitle='',append=false,y=0,width,height,moduleNumber,quantity,compact=false,moduleSpecification=false}={}){
    const tableFont=compact?5.6:7,tableLeading=compact?(this.factoryTemplate?7.56:7.2):9.1,rowPadding=compact?(this.factoryTemplate?1.68:3):7,minRow=compact?(this.factoryTemplate?9.24:12):18;
    const cellPadding=compact?3:5,baseline=compact?7.4:10,headerBaseline=compact?8.4:11,titleHeight=compact?13:19,groupHeight=compact?13:19;
    const source=this.current;
    const geometry={width:width??source?.width??PAGE_WIDTH,height:height??source?.height??PAGE_HEIGHT,moduleNumber:moduleNumber??source?.moduleNumber??'',quantity:quantity??source?.quantity??this.stamp.quantity??1};
    const options=moduleSpecification?portraitSpecificationOptions(geometry):geometry;
    let cursor=0,groupHeading='',columnWidths,headerHeight,headerLines;
    const setup=()=>{
      const total=widths.reduce((n,w)=>n+w,0);
      columnWidths=widths.map(w=>w/total*this.current.content.width);
      headerLines=headers.map((h,i)=>wrapDocumentText(h,columnWidths[i]-cellPadding*2,tableFont));
      headerHeight=Math.max(compact?14:20,...headerLines.map(lines=>lines.length*tableLeading+(compact?4:8)));
    };
    const header=()=>{
      let x=this.current.content.x;this.rect(x,cursor,this.current.content.width,headerHeight,'#f3f3f3');
      headerLines.forEach((lines,i)=>{this.line(x,cursor,x,cursor+headerHeight);lines.forEach((t,j)=>this.text(t,x+cellPadding,cursor+headerBaseline+j*tableLeading,tableFont,true,ink));x+=columnWidths[i];});
      cursor+=headerHeight;
    };
    const begin=continued=>{
      this.page(title+(continued?documentLabel(' · продолжение'):''),section,options);setup();cursor=this.current.content.y+8;
      if(subtitle&&!continued){
        const lines=wrapDocumentText(subtitle,this.current.content.width,8);
        for(const line of lines){
          if(cursor+25>this.current.content.bottom){this.page(title+documentLabel(' · продолжение'),section,options);setup();cursor=this.current.content.y+8;}
          this.text(line,this.current.content.x,cursor,8,false,muted);cursor+=11;
        }
        cursor+=5;
      }
      header();
    };
    if(append&&source){
      setup();cursor=Math.max(y,source.content.y);
      if(cursor+titleHeight+headerHeight+(compact?minRow:24)>source.content.bottom)begin(false);
      else{
        this.text(title,source.content.x,cursor+(compact?8:10),compact?7:9,true,ink);cursor+=titleHeight;header();
      }
    }else begin(false);
    const heading=text=>{
      let lines=wrapDocumentText(text,this.current.content.width-cellPadding*2,compact?6:8);
      if(moduleSpecification&&this.current.width>options.width&&cursor+lines.length*groupHeight+2>this.current.content.bottom){
        begin(true);lines=wrapDocumentText(text,this.current.content.width-cellPadding*2,compact?6:8);
      }
      for(const line of lines){
        if(cursor+groupHeight+2>this.current.content.bottom)begin(true);
        this.rect(this.current.content.x,cursor,this.current.content.width,groupHeight,'#f3f3f3');
        this.text(line,this.current.content.x+cellPadding,cursor+(compact?9:13),compact?6:8,true,ink);cursor+=groupHeight;
      }
    };
    for(const row of rows){
      if(row.heading){groupHeading=row.heading;heading(row.heading);continue;}
      const cellLines=()=>headers.map((_,i)=>wrapDocumentText(row[i]??'',columnWidths[i]-cellPadding*2,tableFont));
      let cells=cellLines();
      // Move the boundary row intact before measuring it against the narrower
      // portrait columns. Subsequent long rows may span multiple portrait sheets.
      if(moduleSpecification&&this.current.width>options.width&&Math.max(minRow,Math.max(...cells.map(lines=>lines.length))*tableLeading+rowPadding)>this.current.content.bottom-cursor){
        begin(true);if(groupHeading)heading(groupHeading+documentLabel(' · продолжение'));cells=cellLines();
      }
      let offset=0,remaining=Math.max(...cells.map(lines=>lines.length));
      while(remaining>0){
        let available=Math.floor((this.current.content.bottom-cursor-rowPadding)/tableLeading);
        if(available<1||this.current.content.bottom-cursor<minRow){begin(true);if(groupHeading)heading(groupHeading+documentLabel(' · продолжение'));available=Math.floor((this.current.content.bottom-cursor-rowPadding)/tableLeading);}
        // Start a normal row on the next page instead of splitting it at a foot.
        const wholeHeight=remaining*tableLeading+rowPadding;
        if(offset===0&&wholeHeight>this.current.content.bottom-cursor&&wholeHeight<this.current.content.height-headerHeight-35){begin(true);if(groupHeading)heading(groupHeading+documentLabel(' · продолжение'));available=Math.floor((this.current.content.bottom-cursor-rowPadding)/tableLeading);}
        if(available<1)throw Error(documentLabel('Недостаточно места для таблицы на листе. Сократите поля штампа.'));
        const take=Math.min(remaining,available),rowHeight=Math.max(minRow,take*tableLeading+rowPadding);
        let x=this.current.content.x;this.rect(x,cursor,this.current.content.width,rowHeight);
        cells.forEach((lines,i)=>{this.line(x,cursor,x,cursor+rowHeight);const visible=compact&&i===0&&offset>=lines.length?lines.slice(0,Math.min(take,lines.length)):lines.slice(offset,offset+take);visible.forEach((t,j)=>this.text(t,x+cellPadding,cursor+baseline+j*tableLeading,tableFont,false,ink));x+=columnWidths[i];});
        cursor+=rowHeight;offset+=take;remaining-=take;
        if(remaining)begin(true);
      }
    }
    return cursor;
  }
  moduleSpecifications(module,{y=430,group=null,includeHardware=true}={}){
    const machining=p=>{
      const d=p.drawing;if(!d||d.error)return documentLabel('Нет данных');
      const labels=[];
      if(d.butts?.length)labels.push(documentMessage`Кромка: ${d.butts.length} участк.`);
      if(d.holes?.length)labels.push(documentMessage`Отв.: ${d.holes.length}`);
      if(d.grooves?.length){const depths=[...new Set(d.grooves.map(g=>g.depth).filter(Number.isFinite))];labels.push(documentMessage`Пазы: ${d.grooves.length}${depths.length?documentLabel(' · гл. ')+depths.map(mm).join('; ')+documentLabel(' мм'):''}`);}
      if(d.cutouts?.length)labels.push(documentMessage`Вырезы: ${d.cutouts.length}`);
      return labels.join('; ')||'—';
    };
    const options={append:true,compact:true,moduleSpecification:true,y,moduleNumber:module.number,quantity:this.current?.quantity??this.stamp.quantity??1,width:this.current?.width??595,height:this.current?.height??842};
    const grouped=(group?.quantity||1)>1;
    let next=y;
    if(grouped){
      next=this.table(documentMessage`Одинаковые модули — ${group.quantity} шт.`,[documentLabel('Поз. модуля'),documentLabel('Наименование')],[65,474],[{heading:documentMessage`Спецификация деталей ниже содержит суммарное количество на все ${group.quantity} модуля в одном изделии; фурнитура указана отдельно на 1 блок. Количество изделий из штампа сюда не входит.`},...group.modules.map(m=>[m.number,m.name])],{...options,y:next,section:'module-instances'});
    }
    const rows=module.parts.map((p,i)=>{
      const instances=grouped?group.partGroups[i].instances:null;
      return [instances?instances.map(x=>partLabel(x.part)).join(', '):partLabel(p),instances?instances.map(x=>`${x.module.number} / ${partLabel(x.part)}: ${x.part.name}`).join('; '):p.name,mm(p.dimensions[2]),p.dimensions.slice(0,2).map(mm).join(' × '),instances?String(instances.length):'1',p.material,machining(p)];
    });
    next=this.table(documentLabel('Спецификация деталей'),[documentLabel('Поз.'),grouped?documentLabel('Наименование / принадлежность'):documentLabel('Наименование'),documentLabel('Толщ., мм'),documentLabel('Д × Ш, мм'),grouped?documentLabel('Всего, шт.'):documentLabel('Кол.'),documentLabel('Материал'),documentLabel('Обработки')],grouped?[60,150,35,70,38,95,91]:[30,102,35,70,24,139,139],rows,{...options,y:next+(grouped?2:0),section:'parts'});
    if(includeHardware)next=this.table(documentLabel('Фурнитура и покупные изделия'),[documentLabel('Поз.'),documentLabel('Наименование'),documentLabel('Артикул'),grouped?documentLabel('Кол. всего'):documentLabel('Кол.')],[30,325,130,54],module.hardwareRows.length?module.hardwareRows.map(r=>[r.number,r.name,r.code||'—',`${count((r.quantity??1)*(grouped?group.quantity:1))} ${documentUnit(r.unit)||documentLabel('шт.')}`]):[['—',documentLabel('Фурнитура не найдена'),'—','—']],{...options,y:next+6,section:'hardware'});
    return next;
  }
  finish(){
    if(this.factoryTemplate==='production-bazis')return finishProductionDrawingPages(this);
    this.pages.forEach((p,index)=>{
      if(!this.includeStamp){
        this.current=p;this.area='footer';this.text(`${index+1} / ${this.pages.length}`,p.width-80,p.height-margin,7,false,muted);return;
      }
      this.current=p;this.area='stamp';this.rect(margin,margin,p.width-margin*2,p.height-margin*2,'none');
      let y=p.stampTop;
      for(const row of p.stampRows){
        let x=margin;
        for(const cell of row.cells){
          this.rect(x,y,cell.width,row.height);
          this.text(cell.label,x+6,y+10,6.5,false,muted);
          const lines=cell.pageNumber?[`${index+1} / ${this.pages.length}`]:cell.lines;
          lines.forEach((line,i)=>this.text(line,x+6,y+22+i*11.7,9,cell.label===documentLabel('Изделие'),ink));x+=cell.width;
        }
        y+=row.height;
      }
    });
    this.area='content';return this.pages;
  }
}
