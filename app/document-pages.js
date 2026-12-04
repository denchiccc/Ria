import {documentLabel,documentMessage} from './document-locale.js';
import {escapeText,mm} from './drawing-svg.js';
import {normalizeDocumentLineStyle} from './document-line-style.js';
import {dimensionGroupId} from './document-assembly-dimension-edits.js';

export const PAGE_WIDTH=842,PAGE_HEIGHT=595;
const green='#294b3e',gray='#626e68',border='#aebbb3';
const num=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:3});
export function wrapDocumentText(value,width,size=9){
  // Conservative Arial-compatible widths, shared by preview and PDF. Long source
  // names wrap into more rows instead of silently disappearing from the sheet.
  const measure=s=>[...s].reduce((w,c)=>w+(/[ilI.,:;!|1]/.test(c)?.28:/[MWШЩЮЖФ]/.test(c)?.88:/\s/.test(c)?.3:/[A-ZА-ЯЁ]/.test(c)?.67:.57)*size,0);
  const out=[];for(const para of String(value??'').split('\n')){let line='';for(const word of para.split(/\s+/)){if(line&&measure(line+' '+word)>width){out.push(line);line='';}for(const ch of word){if(measure(line+ch)>width){out.push(line);line='';}line+=ch;}line+=' ';}out.push(line.trimEnd());}return out;
}
export class DocumentPages{
  constructor(report,{drawingStyle}={}){this.report=report;this.pages=[];this.drawingStyle=normalizeDocumentLineStyle(drawingStyle);}
  page(title,section='drawings',{width=PAGE_WIDTH,height=PAGE_HEIGHT,moduleNumber=''}={}){const p={title,section,...(width!==PAGE_WIDTH||height!==PAGE_HEIGHT?{width,height}:{}),moduleNumber,items:[]};this.pages.push(p);this.current=p;this.text(documentLabel('МЕБЕЛЬ VIEW'),28,27,9,true,green);const lines=wrapDocumentText(title,width-56,15);lines.slice(0,2).forEach((t,i)=>this.text(t,28,46+i*17,15,true,green));return p;}
  // Positive angles turn the baseline counterclockwise around x/y, as in PDF.
  text(text,x,y,size=9,bold=false,color='#202824',options={}){const item={kind:'text',text:String(text??''),x,y,size,bold,color};if(Number.isFinite(options?.angle)&&options.angle!==0)item.angle=options.angle;this.current.items.push(item);}
  line(x1,y1,x2,y2,color=border,width=.6,dash=false){this.current.items.push({kind:'line',x1,y1,x2,y2,color,width,dash});}
  rect(x,y,w,h,fill='#fff',stroke=border){this.current.items.push({kind:'rect',x,y,w,h,fill,stroke});}
  paragraph(text,x,y,w,size=9,color=gray){const lines=wrapDocumentText(text,w,size);lines.forEach((line,i)=>this.text(line,x,y+i*size*1.4,size,false,color));return y+lines.length*size*1.4;}
  image(render,x,y,w,h){this.current.items.push({kind:'image',image:render.image,x,y,w,h,...(render.detail?{previewDetail:render.detail}:{})});}
  view(render,{x=28,y=77,w=786,h=435,label='',markers=[],dimensions=true,exploded=false,markerFont=4}={}){
    const ratio=Math.min(w/render.width,h/render.height),iw=render.width*ratio,ih=render.height*ratio,ix=x+(w-iw)/2,iy=y+(h-ih)/2;
    this.image(render,ix,iy,iw,ih);if(label)this.text(label,x+5,y+10,9,true);
    const project=point=>{const [a,b]=render.project(point);return [ix+a*ratio,iy+b*ratio];};
    if(dimensions&&!render.view.startsWith('iso')){
      const box=render.box,p1=box.min.clone(),p2=box.max.clone(),a=project(p1),b=project(p2),left=Math.min(a[0],b[0]),right=Math.max(a[0],b[0]),top=Math.min(a[1],b[1]),bottom=Math.max(a[1],b[1]);
      const horizontal=['right','left'].includes(render.view)?box.max.z-box.min.z:box.max.x-box.min.x,vertical=['top','bottom'].includes(render.view)?box.max.z-box.min.z:box.max.y-box.min.y;
      this.line(left,bottom,left,bottom+14);this.line(right,bottom,right,bottom+14);this.line(left,bottom+11,right,bottom+11,gray);this.line(left-2,bottom+13,left+2,bottom+9,gray);this.line(right-2,bottom+13,right+2,bottom+9,gray);this.text(mm(horizontal),(left+right)/2-12,bottom+23,8);
      this.line(right,top,right+14,top);this.line(right,bottom,right+14,bottom);this.line(right+11,top,right+11,bottom,gray);this.line(right+9,top+2,right+13,top-2,gray);this.line(right+9,bottom+2,right+13,bottom-2,gray);this.text(mm(vertical),right+16,(top+bottom)/2,8);
    }
    const pts=markers.map(m=>({label:m.label,xy:m.xy?[ix+m.xy[0]*ratio,iy+m.xy[1]*ratio]:project(m.point),originalXY:m.originalXY?[ix+m.originalXY[0]*ratio,iy+m.originalXY[1]*ratio]:null}));
    for(const side of [0,1]){
      const list=pts.filter(p=>(p.xy[0]<x+w/2?0:1)===side).sort((a,b)=>a.xy[1]-b.xy[1]);
      const available=Math.max(0,h-32)/Math.max(list.length,1);
      const font=Math.min(markerFont,Math.max(4,available*.8));
      const step=Math.min(Math.max(10,font*1.25),available);let last=y+16;
      list.forEach((p,i)=>{const ty=Math.max(last,Math.min(p.xy[1],y+h-10-(list.length-1-i)*step));last=ty+step;const labelWidth=String(p.label).length*font*.67,tx=side?x+w-labelWidth-4:x+4;
        if(exploded&&p.originalXY)this.line(...p.originalXY,...p.xy,'#aeb8b2',.5,true);
        this.line(...p.xy,side?tx-3:tx+labelWidth+3,ty-font*.375,gray,.35);this.rect(tx-1,ty-font-0.5,labelWidth+2,font+2,'#fff','#fff');this.text(p.label,tx,ty,font,true,green);});
    }
  }
  table(title,headers,widths,rows,{section='specification',subtitle=''}={}){
    let y=0,groupHeading='';
    const begin=continued=>{this.page(title+(continued?documentLabel(' · продолжение'):''),section);y=76;if(subtitle)y=this.paragraph(subtitle,28,y,786,9)+12;header();};
    const header=()=>{this.rect(28,y,786,27,'#eaf0eb');let x=28;headers.forEach((h,i)=>{this.text(h,x+7,y+17,8,true);this.line(x,y,x,y+27);x+=widths[i];});y+=27;};
    const heading=text=>{const lines=wrapDocumentText(text,770,10),height=lines.length*14+14;this.rect(28,y,786,height,'#f0f3ef');lines.forEach((t,i)=>this.text(t,36,y+17+i*14,10,true));y+=height;};
    begin(false);
    for(const row of rows){
      if(row.heading){groupHeading=row.heading;const height=wrapDocumentText(row.heading,770,10).length*14+14;if(y+height+30>526)begin(true);heading(row.heading);continue;}
      const cells=row.map((v,i)=>wrapDocumentText(v,widths[i]-14,9)),height=Math.max(25,...cells.map(v=>v.length*12+12));
      if(y+height>526){begin(true);if(groupHeading)heading(groupHeading+documentLabel(' · продолжение'));}
      this.rect(28,y,786,height);let x=28;
      cells.forEach((lines,i)=>{this.line(x,y,x,y+height);lines.forEach((t,k)=>this.text(t,x+7,y+16+k*12,9));x+=widths[i];});y+=height;
    }
  }
  hardware(rows,title=documentLabel('Спецификация фурнитуры'),subtitle=documentLabel('Общее количество по модели. Составные изделия учтены целиком.')){
    this.table(title,[documentLabel('Поз.'),documentLabel('Наименование'),documentLabel('Артикул'),documentLabel('Кол.'),documentLabel('Ед.')],[47,435,184,65,55],rows.length?rows.map(r=>[r.number,r.name,r.code,num(r.quantity),r.unit]):[['—',documentLabel('Фурнитура не найдена'),'','','']],{section:'hardware',subtitle});
  }
  parts(module){
    const groups=new Map();for(const p of module.parts){if(!groups.has(p.material))groups.set(p.material,[]);groups.get(p.material).push(p);}
    const rows=[];for(const [material,parts] of groups){rows.push({heading:documentLabel('Материал: ')+material});for(const p of parts){const edge=p.drawing?.butts?.length?documentMessage`${p.drawing.butts.length} участк. с кромкой`:p.drawing&&!p.drawing.error?documentLabel('Без кромки'):p.node.userData.type===4002?documentLabel('Нет данных'):documentLabel('Профиль');rows.push([p.number,p.name,p.dimensions.map(mm).join(' × '),'1',edge]);}}
    if(rows.length)this.table(documentMessage`${module.number} · Ведомость деталей`,[documentLabel('Поз.'),documentLabel('Наименование'),documentLabel('Размер, мм'),documentLabel('Кол.'),documentLabel('Кромка')],[50,349,170,47,170],rows,{section:'parts',subtitle:module.name+documentLabel('\nРазмеры из модели: длина × ширина × толщина. Это готовые детали, не заготовки для раскроя.')});
    if(module.hardwareRows.length)this.hardware(module.hardwareRows,documentMessage`${module.number} · Фурнитура модуля`,module.name+documentLabel('\nКоличество только для этого модуля. Позиции Ф… соответствуют общему списку.'));
  }
  finish(){
    const date=new Date().toLocaleDateString('ru-RU');
    this.pages.forEach((p,i)=>{this.current=p;const w=p.width||PAGE_WIDTH,h=p.height||PAGE_HEIGHT;this.rect(22,18,w-44,h-35,'none',border);this.line(22,h-50,w-22,h-50);this.text(documentLabel('МЕБЕЛЬ VIEW · ')+date,30,h-35,8,true,green);this.text(documentMessage`Лист ${i+1} / ${this.pages.length}`,w-109,h-35,8,true);this.text(this.report.title.slice(0,Math.floor((w-60)/5)),30,h-22,8);});return this.pages;
  }
}

export function documentPageSVG(page,{editDimensions=false,interactive=false}={}){
  const width=page.width||PAGE_WIDTH,height=page.height||PAGE_HEIGHT;
  const e=escapeText,render=items=>items.map((i,index)=>{
    if(i.kind==='form')return `<g transform="translate(${i.x} ${i.y})">${render(i.form.items)}</g>`;
    const id=editDimensions&&dimensionGroupId(i),pick=id?` data-assembly-dimension="${e(id)}"`:'';
    if(i.kind==='text')return `<text${pick} x="${i.x}" y="${i.y}" fill="${i.color}" stroke="none" font-size="${i.size}" font-weight="${i.bold?700:400}"${Number.isFinite(i.angle)&&i.angle!==0?` transform="rotate(${-i.angle} ${i.x} ${i.y})"`:''}>${e(i.text)}</text>`;
    if(i.kind==='line'){
      const geometry=`x1="${i.x1}" y1="${i.y1}" x2="${i.x2}" y2="${i.y2}"`;
      const hit=id&&i.role!=='extension'?`<line${pick} class="assembly-dimension-hit" ${geometry} stroke="transparent" stroke-width="6"/>`:'';
      return hit+`<line${pick} ${geometry} stroke="${i.color}" stroke-width="${i.width}"${i.dash?' stroke-dasharray="3 3"':''}/>`;
    }
    if(i.kind==='rect')return `<rect x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" fill="${i.fill}" stroke="${i.stroke}" stroke-width=".5"/>`;
    if(i.kind==='path'&&i.points?.length){const d=i.points.map(([x,y],index)=>`${index?'L':'M'}${x} ${y}`).join(' ')+(i.closed?' Z':'');return `<path d="${d}" fill="${i.fill||'none'}"${Number.isFinite(i.fillOpacity)?` fill-opacity="${i.fillOpacity}"`:''} stroke="${i.color}" stroke-width="${i.width}"${i.dash?.length?` stroke-dasharray="${i.dash.join(' ')}"`:''}/>`;}
    if(i.kind==='image'&&i.image.startsWith('data:image/png;base64,'))return `<image${interactive&&i.previewDetail?` data-preview-image="${index}"`:''} x="${i.x}" y="${i.y}" width="${i.w}" height="${i.h}" href="${i.image}"/>`;
    return '';
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${e(page.title)}" font-family="Arial,sans-serif"><rect width="${width}" height="${height}" fill="white"/>${render(page.items)}</svg>`;
}
