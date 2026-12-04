import {documentLabel,documentMessage} from './document-locale.js';
import {getLanguage} from './site-locale.js';
import { SIDES, projectPoint, viewSize, faceLoops, holeInView, holePoint, groovePoints, clipOperations, pocketEndOutline, pocketSectionTrace } from './drawing-data.js';
import {drawPocketSection} from './document-pocket-section.js';
import {holeProjection,grooveProjection,hiddenOperation} from './drawing-xray.js';
import {bandsInView,bandDescription,bandNote,wrapBandText} from './drawing-bands.js';
import {holeDimensionReferences,layoutAllHoleDimensions} from './drawing-dimensions.js';
import {machiningType,machiningBounds,machiningRadii,remainingThickness,boundaryLengths} from './drawing-machining.js';
const measurementNumbers=Object.fromEntries(['ru','en'].map(language=>[language,new Intl.NumberFormat(language,{maximumFractionDigits:2,useGrouping:false})]));
export const mm = n => Number.isFinite(n) ? measurementNumbers[getLanguage()].format(Math.abs(n)<.005?0:n) : '—';
export const escapeText = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function operationSummary(op) {
  if(op.kind==='clip')return documentMessage`наклон к A: ${mm(op.angle)}°`;
  if(op.kind==='hole')return `Ø${mm(op.diameter)} · ${op.through?documentLabel('сквозное'):documentMessage`гл. ${mm(op.depth)}`}`;
  if(op.kind==='cutout')return documentMessage`Сквозной вырез · ${mm(op.depth)} мм${op.circle?' · Ø'+mm(op.circle.radius*2):machiningRadii(op).map(r=>' · R'+mm(r)).join('')}`;
  if(op.kind==='groove')return documentMessage`${machiningType(op)}${op.circle?' · Ø'+mm(op.circle.radius*2):machiningRadii(op).map(r=>' · R'+mm(r)).join('')} · ${op.sides.length===2?documentLabel('насквозь'):documentMessage`гл. ${mm(op.depth)}`} · шир. ${mm(op.width)}`;
  if(op.type==='line')return documentMessage`длина ${mm(Math.hypot(op.b[0]-op.a[0],op.b[1]-op.a[1]))}`;
  return `${op.type==='circle'?'Ø':'R'}${mm(op.type==='circle'?op.radius*2:Math.hypot(op.a[0]-op.c[0],op.a[1]-op.c[1]))}`;
}
export function operationsInView(d,side,kind='all',{xray=false}={}) {
  const face=side==='A'||side==='B';
  return [...(face?(d.cutouts||[]).filter(c=>operationPoints(c,side,d).length>=3):[]),...d.holes.filter(h=>xray||holeInView(h,side)),...d.grooves.filter(g=>xray||groovePoints(g,side,d.dimensions).length),...clipOperations(d,side),...(face?d.contour:[])].filter(o=>kind==='all'||kind==='machining'&&o.kind!=='contour'||o.kind===kind);
}
export function operationPoints(op,side,d,{xray=false}={}) {
  if(op.kind==='clip')return op.points;
  if(op.kind==='cutout')return faceLoops({...d,loops:[op.points]},side)[0]||[];
  if(op.kind==='hole')return [xray?holeProjection(op,side,d.dimensions).point:holePoint(op,side,d.dimensions)];
  if(op.kind==='groove')return xray?grooveProjection(op,side,d.dimensions):groovePoints(op,side,d.dimensions);
  return op.points.map(p=>projectPoint([p[0],p[1],p[2]||0],side,d.dimensions));
}
export function operationCircle(op,side,d){
  if(!op.circle||!['A','B'].includes(side))return null;
  const {center,radius}=op.circle,z=side==='A'?d.dimensions[2]:0;
  if(d.clipPlanes.some(p=>p.x*center[0]+p.y*center[1]+p.z*z+p.d-radius*Math.hypot(p.x,p.y)<-.025))return null;
  return {center:projectPoint([...center,z],side,d.dimensions),radius};
}
// Zoom enlarges the drawing, not its pen widths. Shared by the page and export.
const BASE_STYLE = `path,line,polyline,circle,rect,text{vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round}
text{font-family:Arial,sans-serif;font-size:14px;fill:#283f35;paint-order:stroke;stroke:#fff;stroke-width:2px}
.title{font-size:21px;font-weight:600}.note{font-size:13px;fill:#566760}
.line,.dim,.extension{stroke:#52665b;stroke-width:.7;fill:none}
.extension{stroke:#a6b1ab;stroke-width:.6;stroke-dasharray:3 3}
.dim{font-size:14px;fill:#52665b}
.outline{fill:#f8faf7;stroke:#293f34;stroke-width:1.1;fill-rule:evenodd}
.hole{fill:white;stroke:#2b6750;stroke-width:1}.groove{fill:#d5e5f0;fill-opacity:.6;stroke:#44758b;stroke-width:1}
.selected{stroke:#b57924;stroke-width:1.5;fill:#fff0d1}.selected-text{fill:#885610;font-weight:600}
.feature{cursor:pointer}.feature:focus{outline:none;stroke:#b57924;stroke-width:1.5}
.cross{stroke:#687f72;stroke-width:.6}.datum{fill:#2b6750;stroke:#fff;stroke-width:.7}
.measure{stroke:#b57924;fill:#885610;stroke-width:.7}
text.dim,text.measure{stroke:#fff;stroke-width:2px}
.feature-label{font-size:12px}.legend{font-size:12px;fill:#66776e}
.edge-band{stroke:#236d62;stroke-width:1;fill:none}.band-label{font-size:12px;font-weight:600;fill:#236d62}.band-detail{font-size:12px;fill:#304c3c}`;
export const SVG_STYLE = BASE_STYLE + ".xray-visible{stroke:#111;fill:none}.xray-hidden{stroke:#888;stroke-dasharray:5 4;fill:none}.xray-hidden-text{fill:#666}.xray-visible.selected,.xray-hidden.selected{stroke:#b57924;stroke-width:1.5;fill:none}.groove{fill-rule:evenodd}.cutout{fill:#f2ecf7;fill-opacity:.5;stroke:#765394;stroke-width:1.2;stroke-dasharray:5 3}.cutout.selected{fill:#fff0d1;stroke:#b57924;stroke-width:2}.machining-hit{fill:transparent;fill-rule:evenodd;stroke:transparent;stroke-width:12}.cutout-hit{fill:transparent;stroke:transparent;stroke-width:10}";
const ALL_HOLE_STYLE='.all-hole-dimension-text{font-size:11px;font-weight:600;fill:#885610}.all-hole-dimension-guide{stroke:#a6b1ab;stroke-width:.55;stroke-dasharray:3 3;opacity:.65}.all-hole-dimension-mark{stroke:#a56720;stroke-width:.65;fill:none}';
export function drawingSVG(d,side,selectedId=null,{standalone=false,xray=false,nearestEdges=false,allHoleDimensions=false,dimensionHoleIds=null,showBands=true,operationLabels=true,isolate=false,compact=false,bandTable=true,filter='all',position=''}={}) {
  const [w,h]=viewSize(side,d.dimensions), face=side==='A'||side==='B';
  const bands=showBands?bandsInView(d,side):[],bandRows=bandTable?bands.flatMap(b=>wrapBandText(bandDescription(b,mm))):[];
  const ops=operationsInView(d,side,filter,{xray});
  const pickingDimensions=dimensionHoleIds!==null;
  const selected=pickingDimensions?null:ops.find(o=>o.id===selectedId);
  const availableHeight=xray?400:430;
  const s=Math.min(560/Math.max(w,.01),availableHeight/Math.max(h,.01)), plotW=w*s,plotH=h*s;
  const left=(900-plotW)/2,top=(xray?135:110)+(availableHeight-plotH)/2,bottom=top+plotH;
  const sx=x=>left+x*s,sy=y=>bottom-y*s,point=p=>`${sx(p[0]).toFixed(3)},${sy(p[1]).toFixed(3)}`;
  // A set selects the group's drilling dimensions; an empty set leaves all holes available to pick.
  const measureHoles=pickingDimensions||allHoleDimensions&&!selected;
  const holes=measureHoles?ops.filter(op=>op.kind==='hole'&&(!pickingDimensions||dimensionHoleIds.has(op.id))):[];
  const holeProjections=new Map(holes.filter(()=>xray).map(op=>[op.id,holeProjection(op,side,d.dimensions)]));
  const allHoleLayout=holes.length?layoutAllHoleDimensions(holes.map(op=>({id:op.id,point:holeProjections.get(op.id)?.point??holePoint(op,side,d.dimensions)})),{width:w,height:h,sx,sy,nearestEdges,format:mm}):null;
  const shiftY=allHoleLayout?Math.max(0,(xray?103:76)-allHoleLayout.min[1]):0;
  const footerShift=allHoleLayout?Math.max(0,allHoleLayout.max[1]-600):0;
  const minX=allHoleLayout?Math.min(0,allHoleLayout.min[0]-16):0;
  const maxX=allHoleLayout?Math.max(900,allHoleLayout.max[0]+16):900;
  const footerY=774+footerShift;
  const section=face&&!xray?d.pocketSection:null;
  const contentHeight=(compact?600+footerShift:footerY+46+bandRows.length*19)+shiftY,sheetHeight=contentHeight+(section?110:0);
  const line=(a,b,cls='line')=>`<line class="${cls}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  const text=(x,y,value,cls='',anchor='middle')=>`<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${escapeText(value)}</text>`;
  const dimension=(a,b,label,cls='dim')=>line(a,b,cls)+line([a[0]-4,a[1]+4],[a[0]+4,a[1]-4],cls)+line([b[0]-4,b[1]+4],[b[0]+4,b[1]-4],cls)+text((a[0]+b[0])/2,(a[1]+b[1])/2-7,label,cls);
  const pathOf=loops=>loops.map(loop=>`M ${loop.map(point).join(' L ')} Z`).join(' ');
  const loops=face?faceLoops(d,side):[[[0,0],[w,0],[w,h],[0,h]]];
  const outline=pathOf(loops);
  let svg=`<svg class="part-drawing${xray?' xray':''}" xmlns="http://www.w3.org/2000/svg" viewBox="${minX} 0 ${maxX-minX} ${sheetHeight}" role="${pickingDimensions&&!standalone?'group':'img'}" aria-label="${escapeText(documentMessage`${d.name}, ${d.bent?documentLabel('развёртка гнутой панели, '):''}${documentLabel(SIDES[side])}, размеры в миллиметрах, обработки и размеры`)}">${standalone?`<style>${SVG_STYLE}${ALL_HOLE_STYLE}</style>`:''}<rect x="${minX}" width="${maxX-minX}" height="${sheetHeight}" fill="white"/><defs><clipPath id="panel-clip"><path d="${outline}" clip-rule="evenodd"/></clipPath><clipPath id="panel-void"><path d="${pathOf([[[0,0],[w,0],[w,h],[0,h]]])} ${outline}" clip-rule="evenodd"/></clipPath></defs>`;
  svg+=text(450,32,`${d.name} · ${documentLabel(SIDES[side])}`,'title')+text(450,58,documentMessage`${d.bent?documentLabel('Развёртка · '):''}${mm(d.dimensions[0])} × ${mm(d.dimensions[1])} × ${mm(d.dimensions[2])} мм · ${position?documentLabel('Поз. ')+position:documentLabel('Позиция не задана')}`,'note');
  if(xray)svg+=text(450,82,documentLabel('Рентген · серые штриховые линии — скрытая обработка'),'note');
  if(allHoleLayout)svg+=`<g transform="translate(0 ${shiftY})">`;
  const endOutline=pocketEndOutline(d,side);
  if(xray||!endOutline.length)svg+=`<path class="${face?'outline':'extension'}${xray&&face?' xray-visible':''}" d="${outline}"/>`;
  if(!xray&&endOutline.length)for(const [a,b] of endOutline)svg+=line([sx(a[0]),sy(a[1])],[sx(b[0]),sy(b[1])]);
  else if(!face)for(let i=0;i<(d.sideOutline?.length||0);i+=2){const a=projectPoint(d.sideOutline[i],side,d.dimensions),b=projectPoint(d.sideOutline[i+1],side,d.dimensions);svg+=line([sx(a[0]),sy(a[1])],[sx(b[0]),sy(b[1])],xray?'line xray-visible':'line');}
  svg+=line([sx(0),sy(h)],[sx(0),top-34],'extension')+line([sx(w),sy(h)],[sx(w),top-34],'extension')+dimension([sx(0),top-26],[sx(w),top-26],mm(w));
  svg+=line([sx(0),sy(0)],[left-32,sy(0)],'extension')+line([sx(0),sy(h)],[left-32,sy(h)],'extension');
  svg+=line([left-26,sy(0)],[left-26,sy(h)],'dim')+line([left-30,sy(0)+4],[left-22,sy(0)-4],'dim')+line([left-30,sy(h)+4],[left-22,sy(h)-4],'dim')+`<text class="dim" transform="translate(${left-35} ${(top+bottom)/2}) rotate(-90)" text-anchor="middle">${mm(h)}</text>`;
  // Non-interactive annotations stay below drilling targets and never steal taps.
  svg+='<g class="drawing-bands" pointer-events="none">';
  for(const band of bands){
    for(const path of band.paths)svg+=`<polyline class="edge-band" points="${path.map(point).join(' ')}"/>`;
    const path=band.paths.reduce((a,b)=>a.length>=b.length?a:b),mid=Math.floor((path.length-1)/2),a=path[mid],b=path[mid+1];
    const p=[(a[0]+b[0])/2,(a[1]+b[1])/2],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
    let nx=dy/length,ny=-dx/length;
    if(nx*(p[0]-w/2)+ny*(p[1]-h/2)<0){nx=-nx;ny=-ny;}
    const x=sx(p[0]),y=sy(p[1]);
    // Leave the vertical overall dimension (35 units from the contour) clear.
    const labelX=band.location==='Слева'?left-62:x+nx*16;
    svg+=line([x,y],[x+nx*7,y-ny*7],'edge-band')+text(labelX,y-ny*16+4,band.label,'band-label',nx>.5?'start':nx<-.5?'end':'middle');
  }
  svg+='</g>';
  const paintOrder=xray?ops.slice().sort((a,b)=>Number(hiddenOperation(b,side,d.dimensions))-Number(hiddenOperation(a,side,d.dimensions))):ops;
  for(const op of paintOrder){
    const active=pickingDimensions?op.kind==='hole'&&dimensionHoleIds.has(op.id):op===selected;
    const cls=active?' selected':'';
    if(isolate&&selected&&!active)continue;
    const hidden=xray&&hiddenOperation(op,side,d.dimensions),mode=xray?(hidden?' xray-hidden':' xray-visible'):'',labelClass=active?'selected-text':hidden?'feature-label xray-hidden-text':'feature-label';
    const pressed=pickingDimensions?` aria-pressed="${active}"`:'';
    const attrib=pickingDimensions&&op.kind!=='hole'?'pointer-events="none"':`data-operation="${op.id}" data-hidden="${hidden}" tabindex="0" role="button"${pressed} aria-label="${escapeText(`${op.label}: ${operationSummary(op)}${hidden?documentLabel(' · скрыто на этом виде'):''}`)}"`;
    if(op.kind==='hole'){
      const projection=xray?holeProjections.get(op.id)??holeProjection(op,side,d.dimensions):null,p=projection?.point||holePoint(op,side,d.dimensions),x=sx(p[0]),y=sy(p[1]),r=op.diameter*s/2;
      const shape=projection&&!projection.circle?`<path class="hole${mode}${cls}" d="${pathOf([projection.outline])}"/><path d="${pathOf([projection.outline])}" fill="transparent" stroke="none"/>`:`<circle class="hole${mode}${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
      svg+=`<g class="feature" ${attrib}>${shape}<circle class="hole-hit" cx="${x}" cy="${y}" r="${Math.max(10,r)}" fill="transparent" stroke="none"/>${line([x-r-4,y],[x+r+4,y],'cross'+mode)}${line([x,y-r-4],[x,y+r+4],'cross'+mode)}${operationLabels||active?text(x+r+5,y-5,op.label,labelClass,'start'):''}</g>`;
    }else if(op.kind==='groove'){
      const points=operationPoints(op,side,d,{xray}),opening=xray?groovePoints(op,side,d.dimensions):[];
      const volume=xray?`<path class="groove xray-hidden${cls}" clip-path="url(#panel-clip)" d="${pathOf([points])}"/>`:'';
      const showOpening=xray?opening.length:!endOutline.length||op.sourceKind!=='pocket'||active;
      const visible=showOpening?`<path class="groove${xray?' xray-visible':''}${cls}" clip-path="url(#panel-clip)" d="${pathOf([xray?opening:points])}"/>`:'';
      svg+=`<g class="feature" ${attrib}>${volume}${visible}<path class="machining-hit" clip-path="url(#panel-clip)" d="${pathOf([points])}"/>${operationLabels||active?text(sx(points[0][0])+9,Math.max(top+16,sy(points[0][1])+16),op.label,labelClass,'start'):''}</g>`;
    }else if(op.kind==='cutout'){
      const points=operationPoints(op,side,d),b=machiningBounds(points);
      svg+=`<g class="feature" ${attrib}><path class="cutout${cls}" clip-path="url(#panel-void)" d="${pathOf([points])}"/><path class="cutout-hit" clip-path="url(#panel-void)" d="${pathOf([points])}"/>${operationLabels||active?text(sx(b.x+b.width/2),sy(b.y+b.height/2),op.label,labelClass):''}</g>`;
    }else if(active||op.kind==='clip'){svg+=`<g class="feature" ${attrib}><polyline class="${active?'measure':'extension'}" fill="none" points="${operationPoints(op,side,d).map(point).join(' ')}"/>${op.kind==='clip'?text(sx(op.points[0][0])+8,sy(op.points[0][1])-8,op.label,'feature-label','start'):''}</g>`;}
  }
  // Dimensions drawn above features must not intercept clicks or taps.
  svg+=`<g class="drawing-annotations" pointer-events="none"><circle class="datum" cx="${sx(0)}" cy="${sy(0)}" r="5"/>`+text(sx(0)-8,sy(0)+19,'0','note','end');
  if(allHoleLayout){
    const annotations=[];
    svg+=pickingDimensions?'<g data-selected-hole-dimensions="true">':'<g data-all-hole-dimensions="true">';
    for(const rail of allHoleLayout.rails){
      svg+=line(...rail.endpoints,'all-hole-dimension-mark');
      svg+=`<circle class="all-hole-dimension-mark" cx="${rail.zero[0]}" cy="${rail.zero[1]}" r="2.6"/>`;
      for(const mark of rail.marks){
        const [x,y]=mark.tick;
        svg+=line(mark.guide,mark.tick,'all-hole-dimension-guide')+line([x-3,y+3],[x+3,y-3],'all-hole-dimension-mark')+line(mark.tick,mark.leader,'all-hole-dimension-mark');
        const ids=mark.holes.map(hole=>hole.id).join(' ');
        annotations.push(`<g data-dimension-axis="${mark.axis}" data-reference-edge="${mark.edge}" data-hole-ids="${escapeText(ids)}">${text(...mark.text,mark.label,'all-hole-dimension-text',mark.anchor)}</g>`);
      }
    }
    svg+=annotations.join('')+'</g>';
    if(!compact)svg+=text(450,632+footerShift,documentLabel('Отступы до центров отверстий. Совпадающие отступы подписаны один раз.'),'note');
  }else if(selected){
    const pts=operationPoints(selected,side,d,{xray}),box=machiningBounds(pts),area=['groove','cutout'].includes(selected.kind),circle=operationCircle(selected,side,d),p=circle?circle.center:area?[box.x,box.y]:selected.kind==='contour'&&selected.c?projectPoint([...selected.c,0],side,d.dimensions):pts[0];
    const posX=sx(p[0]),posY=sy(p[1]);
    const refs=holeDimensionReferences(p,w,h,nearestEdges&&(selected.kind==='hole'||!!circle)),originX=sx(refs.x.origin),originY=sy(refs.y.origin);
    if(circle){
      const r=circle.radius*s;
      svg+='<g data-circle-dimensions="true">'+line([posX-r-5,posY],[posX+r+5,posY],'cross')+line([posX,posY-r-5],[posX,posY+r+5],'cross')+dimension([posX-r,posY-r-22],[posX+r,posY-r-22],`Ø${mm(circle.radius*2)}`,'measure')+line([posX-r,posY],[posX-r,posY-r-28],'extension')+line([posX+r,posY],[posX+r,posY-r-28],'extension')+'</g>';
    }else if(area&&face){
      // Dimension each analytic straight side, never the virtual closure across
      // an open notch. Curves retain their source radius in the inspector.
      for(const segment of boundaryLengths(selected)){
        const a=projectPoint([...segment.a,0],side,d.dimensions),b=projectPoint([...segment.b,0],side,d.dimensions),x1=sx(a[0]),y1=sy(a[1]),x2=sx(b[0]),y2=sy(b[1]);
        const length=Math.hypot(x2-x1,y2-y1);if(length<.01)continue;
        let nx=(y2-y1)/length,ny=-(x2-x1)/length;
        if(nx*((x1+x2)/2-sx(box.x+box.width/2))+ny*((y1+y2)/2-sy(box.y+box.height/2))<0){nx=-nx;ny=-ny;}
        const offset=22,A=[x1+nx*offset,y1+ny*offset],B=[x2+nx*offset,y2+ny*offset];
        let angle=Math.atan2(y2-y1,x2-x1)*180/Math.PI;if(angle>90)angle-=180;if(angle<-90)angle+=180;
        svg+=`<g data-boundary-segment="${segment.label}">`+line([x1,y1],[A[0]+nx*5,A[1]+ny*5],'extension')+line([x2,y2],[B[0]+nx*5,B[1]+ny*5],'extension')+line(A,B,'measure')+line([A[0]-3,A[1]+3],[A[0]+3,A[1]-3],'measure')+line([B[0]-3,B[1]+3],[B[0]+3,B[1]-3],'measure')+`<text class="measure" text-anchor="middle" transform="translate(${(A[0]+B[0])/2+nx*9} ${(A[1]+B[1])/2+ny*9}) rotate(${angle})">${escapeText(mm(segment.length))}</text></g>`;
      }
    }
    if(Math.abs(refs.x.distance)>.005)svg+=`<g data-dimension-axis="x" data-reference-edge="${refs.x.edge}">`+line([posX,posY],[posX,bottom+48],'extension')+line([originX,bottom],[originX,bottom+48],'extension')+dimension([originX,bottom+42],[posX,bottom+42],`X ${mm(refs.x.distance)}`,'measure')+'</g>';
    if(Math.abs(refs.y.distance)>.005)svg+=`<g data-dimension-axis="y" data-reference-edge="${refs.y.edge}">`+line([posX,posY],[left+plotW+42,posY],'extension')+line([left+plotW,originY],[left+plotW+42,originY],'extension')+line([left+plotW+34,originY],[left+plotW+34,posY],'measure')+text(left+plotW+43,(originY+posY)/2,`Y ${mm(refs.y.distance)}`,'selected-text','start')+'</g>';
    if(!compact&&selected.kind==='hole'){
      svg+=text(450,620,documentMessage`${selected.label} · ${operationSummary(selected)} мм`,'selected-text');
      svg+=text(450,646,nearestEdges?documentMessage`${xray?documentLabel('Центр в проекции'):documentLabel('Центр')}: X — ${documentLabel(refs.x.label)} ${mm(refs.x.distance)} мм · Y — ${documentLabel(refs.y.label)} ${mm(refs.y.distance)} мм`:documentMessage`${xray?documentLabel('Центр в проекции'):documentLabel('Центр')}: слева ${mm(p[0])} · справа ${mm(w-p[0])} · снизу ${mm(p[1])} · сверху ${mm(h-p[1])} мм`,'note');
      svg+=text(450,670,selected.uncertain.length?documentLabel('Есть неопределённость — см. примечание к отверстию.'):documentMessage`Вход: ${documentLabel(SIDES[selected.side])||documentLabel('наклонная поверхность')} · ${selected.through?documentLabel('сквозное сверление'):documentMessage`глубина от входной поверхности ${mm(selected.depth)} мм`}`,'note');
    }else if(!compact&&area){
      svg+=text(450,622,`${selected.label} · ${selected.kind==='cutout'?documentLabel(selected.name):selected.name} · ${operationSummary(selected)}`,'selected-text');
      svg+=text(450,648,circle?documentMessage`Круг Ø${mm(circle.radius*2)} мм · R${mm(circle.radius)} мм · X / Y — до центра.`:documentMessage`Габарит на виде ${mm(box.width)} × ${mm(box.height)} мм · X / Y — до нижнего левого угла габарита обработки.`,'note');
      const remaining=remainingThickness(selected,d.dimensions[2]);
      svg+=text(450,674,documentMessage`Толщина детали ${mm(d.dimensions[2])} мм${remaining!==null?documentLabel(' · остаток после этой обработки ')+mm(remaining)+documentLabel(' мм'):''}`,'note');
      if(selected.kind==='groove')svg+=text(450,694,documentLabel('Остаток указан для одной обработки; пересекающиеся выборки могут его уменьшить.'),'legend');
    }else if(!compact){
      const other=pts.at(-1);
      if(other&&(!selected.c)){
        if(Math.abs(other[0]-p[0])>.005&&Math.abs(other[0])>.005)svg+=line([sx(other[0]),sy(other[1])],[sx(other[0]),bottom+71],'extension')+dimension([left,bottom+65],[sx(other[0]),bottom+65],`X₂ ${mm(other[0])}`,'measure');
        if(Math.abs(other[1]-p[1])>.005&&Math.abs(other[1])>.005)svg+=text(left+plotW+43,sy(other[1])+17,`Y₂ ${mm(other[1])}`,'selected-text','start');
      }
      svg+=text(450,628,`${selected.label} · ${operationSummary(selected)}${selected.kind==='clip'?'':documentLabel(' мм')}`,'selected-text');
      svg+=text(450,654,selected.kind==='clip'?documentLabel('Координаты концов линии подрезки в габарите текущего вида.'):documentLabel('Координаты концов отрезка или центра дуги / окружности.'),'note');

    }
  }else if(!compact)svg+=text(450,632,pickingDimensions?documentLabel('Отметьте отверстия для показа размеров.'):documentLabel('Выберите обработку или элемент контура — появятся привязки.'),'note');
  if(!compact){
  svg+=text(450,716+footerShift,nearestEdges?documentLabel('Привязки центров — от ближайших краёв габарита этого вида. Размеры в мм.'):documentLabel('Ноль — нижний левый угол габарита этого вида. Размеры в мм, масштаб условный.'),'legend');
  svg+=text(450,738+footerShift,d.bent?documentLabel('Габариты заготовки до гибки. Присадка по собранной детали не показана.'):documentLabel('Перед сверлением сверьте сторону и размеры с конструктором.'),'legend');
  svg+=text(450,754+footerShift,documentLabel('Синий — фрезеровка · фиолетовый пунктир — сквозной вырез · зелёный — кромка'),'legend');
  if(showBands&&bandTable){
    svg+=text(60,footerY,documentLabel('Кромки'),'band-label','start')+text(60,footerY+20,bandNote(d,side),'band-detail','start');
    bandRows.forEach((row,i)=>{svg+=text(60,footerY+41+i*19,row,'band-detail','start');});
  }
  }
  svg+='</g>'+(allHoleLayout?'</g>':'');
  if(section){
    const marks=pocketSectionTrace(d,side).map(([u,v])=>[sx(u),sy(v)+shiftY]);
    svg+='<g pointer-events="none">'+line(...marks,'extension')+marks.map(([x,y])=>text(x+6,y-6,'А','note','start')).join('')+'</g>';
    const pen={
      line(x1,y1,x2,y2,color,width){svg+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"/>`;},
      text(value,x,y,size,bold){svg+=`<text x="${x}" y="${y}" style="font-size:${size}px;font-weight:${bold?700:400}" text-anchor="start">${escapeText(value)}</text>`;}
    };
    drawPocketSection(pen,section,{x:60,y:contentHeight+2,w:780,h:100},mm);
  }
  svg+='</svg>';
  return svg;
}
