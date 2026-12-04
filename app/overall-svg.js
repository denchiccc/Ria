import {OVERALL_VIEWS,projectOverallBox} from './overall-data.js';
import {escapeText,mm} from './drawing-svg.js';

export const OVERALL_STYLE=`.overall-svg{stroke:none;fill:none;font-family:Arial,sans-serif;color:#293f34;background:white}.overall-svg text{font-size:13px;fill:#293f34;paint-order:stroke;stroke:white;stroke-width:3px;stroke-linejoin:round}.overall-svg path,.overall-svg line,.overall-svg rect,.overall-svg text{vector-effect:non-scaling-stroke}.overall-svg .ov-title{font-size:20px;font-weight:600}.overall-svg .ov-note{font-size:12px;fill:#53665a}.overall-svg .ov-dim{fill:none;stroke:#52665b;stroke-width:.7;stroke-linecap:round}.overall-svg .ov-extension{stroke:#abb5af;stroke-width:.6;stroke-dasharray:3 3;fill:none}.overall-svg .ov-module{fill:none;stroke:#bf821e;stroke-width:.8;stroke-dasharray:5 4}.overall-svg .ov-marker{fill:#315c49;font-size:12px;font-weight:600}.overall-svg .ov-table-line{stroke:#dce2db;stroke-width:.6}`;

function groupDimensions(items,axis){
  const result=[];
  for(const item of items){
    const a=axis==='h'?item.box.left:item.box.bottom,b=axis==='h'?item.box.right:item.box.top;
    let group=result.find(g=>Math.abs(g.a-a)<.05&&Math.abs(g.b-b)<.05);
    if(!group){group={a,b,numbers:[],boxes:[]};result.push(group);}
    group.numbers.push(item.number);group.boxes.push(item.box);
  }
  return result;
}
function lanes(dimensions,toScreen){
  const occupied=[];
  for(const dim of dimensions){
    const start=Math.min(toScreen(dim.a),toScreen(dim.b)),end=Math.max(toScreen(dim.a),toScreen(dim.b));
    const label=mm(dim.b-dim.a);
    // Repeated spans share one dimension. Keep the module reference readable
    // without repeating a long list for adjacent modules (М1–М12).
    const ranges=[];
    for(const number of dim.numbers){
      const last=ranges.at(-1);
      if(last&&last[1]+1===number)last[1]=number;else ranges.push([number,number]);
    }
    dim.reference=ranges.map(([a,b])=>a===b?`М${a}`:`М${a}–М${b}`).join(', ');
    const middle=(start+end)/2,half=Math.max((end-start)/2,label.length*3.6,dim.reference.length*3.6)+10;
    let lane=0;while(occupied[lane]?.some(([a,b])=>middle+half>a&&middle-half<b))lane++;
    (occupied[lane]??=[]).push([middle-half,middle+half]);dim.lane=lane;dim.label=label;
  }
  return occupied.length;
}

export function overallSheet(model,render,id,{module='all',dimensions=true}={}){
  const view=OVERALL_VIEWS[id],originX=44,originY=76;
  const x=value=>originX+render.width/2+(value-render.centerX)*render.scale;
  const y=value=>originY+render.height/2-(value-render.centerY)*render.scale;
  const items=model.modules.filter(m=>module==='all'||String(m.number)===String(module)).map(m=>({number:m.number,box:projectOverallBox(m.bounds,view)}));
  const horizontal=dimensions?groupDimensions(items,'h'):[],vertical=dimensions?groupDimensions(items,'v'):[];
  const hc=lanes(horizontal,x),vc=lanes(vertical,y),baseX=originX+render.width+22,baseY=originY+render.height+22;
  const laneStep=44,width=baseX+vc*laneStep+78,height=baseY+hc*laneStep+88;
  let content=`<rect width="${width}" height="${height}" fill="white"/><text class="ov-title" x="32" y="32">${view.name}</text><text class="ov-note" x="32" y="54">Рентген: чёрные — видимые, серые — скрытые · размеры в мм</text><image x="${originX}" y="${originY}" width="${render.width}" height="${render.height}" href="${render.image}"/>`;
  const extension=(x1,y1,x2,y2)=>`<path class="ov-extension" d="M${x1},${y1} L${x2},${y2}"/>`;
  function hdim(a,b,startA,startB,at,label,reference){
    const l=x(a),r=x(b);
    return `<g class="${reference==='Габарит'?'ov-overall-size':'ov-module-size'}">`+extension(l,startA,l,at+6)+extension(r,startB,r,at+6)+`<path class="ov-dim" d="M${l},${at}H${r} M${l-4},${at+4}l8,-8 M${r-4},${at+4}l8,-8"/><text x="${(l+r)/2}" y="${at-7}" text-anchor="middle">${escapeText(label)}</text><text class="ov-note" x="${(l+r)/2}" y="${at+15}" text-anchor="middle">${escapeText(reference)}</text></g>`;
  }
  function vdim(a,b,startA,startB,at,label,reference){
    const bottom=y(a),top=y(b),middle=(top+bottom)/2;
    return `<g class="${reference==='Габарит'?'ov-overall-size':'ov-module-size'}">`+extension(startA,bottom,at+6,bottom)+extension(startB,top,at+6,top)+`<path class="ov-dim" d="M${at},${top}V${bottom} M${at-4},${top+4}l8,-8 M${at-4},${bottom+4}l8,-8"/><text transform="translate(${at-7} ${middle}) rotate(-90)" text-anchor="middle">${escapeText(label)}</text><text class="ov-note" transform="translate(${at+15} ${middle}) rotate(-90)" text-anchor="middle">${escapeText(reference)}</text></g>`;
  }
  if(dimensions){
    const markers=[];
    for(const item of items){
      const b=item.box,cx=x((b.left+b.right)/2),cy=y((b.top+b.bottom)/2);
      if(module!=='all')content+=`<rect class="ov-module" x="${x(b.left)}" y="${y(b.top)}" width="${b.width*render.scale}" height="${b.height*render.scale}"/>`;
      let marker=markers.find(m=>Math.abs(m.x-cx)<10&&Math.abs(m.y-cy)<12);
      if(!marker){marker={x:cx,y:cy,numbers:[]};markers.push(marker);}marker.numbers.push(item.number);
    }
    for(const marker of markers){
      for(let i=0;i<marker.numbers.length;i+=3)content+=`<text class="ov-marker" x="${marker.x}" y="${marker.y+Math.floor(i/3)*14}" text-anchor="middle">${marker.numbers.slice(i,i+3).map(n=>`М${n}`).join(', ')}</text>`;
    }
  }
  for(const d of horizontal){const start=Math.max(...d.boxes.map(b=>y(b.bottom)));content+=hdim(d.a,d.b,start,start,baseY+d.lane*laneStep,d.label,d.reference);}
  for(const d of vertical){const start=Math.max(...d.boxes.map(b=>x(b.right)));content+=vdim(d.a,d.b,start,start,baseX+d.lane*laneStep,d.label,d.reference);}
  const full=projectOverallBox(model.bounds,id);
  content+=hdim(full.left,full.right,y(full.bottom),y(full.bottom),baseY+hc*laneStep+12,mm(full.width),'Габарит');
  content+=vdim(full.bottom,full.top,x(full.right),x(full.right),baseX+vc*laneStep+12,mm(full.height),'Габарит');
  return {width,height,content,svg:`<svg xmlns="http://www.w3.org/2000/svg" class="overall-svg" role="img" aria-label="Общий чертёж: ${view.name}" viewBox="0 0 ${width} ${height}">${content}</svg>`};
}

export function overallDocument(model,renders,title,options={}){
  const sheets=Object.entries(renders).map(([id,r])=>overallSheet(model,r,id,options));
  const width=Math.max(1000,...sheets.map(s=>s.width)),tableHeight=110+model.modules.length*32;
  const height=110+sheets.reduce((n,s)=>n+s.height+24,0)+tableHeight;
  let content=`<rect width="100%" height="100%" fill="white"/><text class="ov-title" x="32" y="36">${escapeText(title)} · Общий чертёж</text><text class="ov-note" x="32" y="62">Габариты по панелям и профилям, без размеров стен и пола, импортированных 3D-объектов и выступающей фурнитуры.</text><text class="ov-note" x="32" y="84">${model.includeRooms?'Стены и пол показаны обычными контурами как контекст.':'Стены и пол скрыты.'} Размеры в мм.</text>`;
  let top=110;
  for(const sheet of sheets){content+=`<g transform="translate(0 ${top})">${sheet.content}</g>`;top+=sheet.height+24;}
  content+=`<text class="ov-title" x="32" y="${top+24}">Модули изделия</text>`;
  content+=`<text class="ov-note" x="32" y="${top+52}">${model.modules.length?'Обозначение · блок · ширина × высота × глубина, мм':'Блоки модулей не найдены. Показаны общие габариты изделия.'}</text>`;
  model.modules.forEach((m,i)=>{const at=top+82+i*32;content+=`<text x="32" y="${at}">М${m.number} · ${escapeText(m.name.slice(0,65))} · №${escapeText(m.id??'')}</text><text x="${width-32}" y="${at}" text-anchor="end">${[...m.size].map(mm).join(' × ')}</text>`;});
  return `<svg xmlns="http://www.w3.org/2000/svg" class="overall-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${OVERALL_STYLE}</style>${content}</svg>`;
}
