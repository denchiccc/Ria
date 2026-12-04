import {escapeText,mm} from './drawing-svg.js';
import {cuttingPartNumber} from './document-cutting-data.js';
import {cncLoopSegments} from './cnc-dxf-geometry.js';
import {cncFaceSuffix} from './cnc-machining-marks.js';

export function cncBlankBounds(placement){
  let left=Infinity,bottom=Infinity,right=-Infinity,top=-Infinity;
  for(const [x,y] of placement.outline){
    left=Math.min(left,x);bottom=Math.min(bottom,y);right=Math.max(right,x);top=Math.max(top,y);
  }
  return {left,bottom,right,top,width:right-left,height:top-bottom};
}

// Match the screen reading order. The CNC sheet has its origin at the bottom.
export function cncCuttingLabelPlan(sheets,sourceFor,quantity){
  return {machine:'cnc',quantity,groups:sheets.map(sheet=>{
    const placements=sheet.placements.map(p=>{
      const {part,copyNumber}=sourceFor(p),bounds=cncBlankBounds(p);
      return {part,copyNumber,rotation:p.rotation,topFace:p.topFace,backOperations:p.backOperations,...bounds};
    }).sort((a,b)=>Math.round(b.top*100)-Math.round(a.top*100)||a.left-b.left);
    return {material:sheet.material,thickness:sheet.thickness,sheets:[{number:sheet.number,placements,leftovers:[]}]};
  })};
}

export function cncOutlinePoints(profile){
  const points=[];
  for(const seg of cncLoopSegments(profile)){
    points.push(seg.start);
    if(seg.kind!=='arc')continue;
    const start=Math.atan2(seg.start[1]-seg.center[1],seg.start[0]-seg.center[0]);
    const steps=Math.ceil(Math.abs(seg.sweep)/(Math.PI/32));
    for(let i=1;i<steps;i++){
      const a=start+seg.sweep*i/steps;
      points.push([seg.center[0]+seg.radius*Math.cos(a),seg.center[1]+seg.radius*Math.sin(a)]);
    }
  }
  return points;
}

// Fit both lines inside the actual blank, including L-shapes and openings.
// At each candidate centre the nearest contour, measured in text-box units,
// limits the font without assuming the bounding-box centre contains material.
function labelPosition(p,bounds,charWidth,maxFont){
  const {left,bottom,width,height}=bounds;
  const fit=(w,h)=>Math.min(w/charWidth,h/2.55,maxFont);
  if(p.outline.length===4&&!p.cutouts.length&&p.outline.every(([x,y])=>
    (x===left||x===bounds.right)&&(y===bottom||y===bounds.top))){
    const horizontal=fit(width,height),vertical=fit(height,width);
    const rotate=vertical>horizontal*1.15;
    return {x:left+width/2,y:bottom+height/2,vertical:rotate,font:rotate?vertical:horizontal};
  }
  const loops=[p.outline,...p.cutouts.map(cncOutlinePoints)];
  let best;
  for(const f of [.5,.25,.75,.125,.875,.375,.625,.0625,.9375]){
    const y=bottom+height*f,cross=[];
    for(const loop of loops)for(let i=0,j=loop.length-1;i<loop.length;j=i++){
      const a=loop[j],b=loop[i];
      if((a[1]>y)!==(b[1]>y))cross.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
    }
    cross.sort((a,b)=>a-b);
    const spans=[];
    for(let i=1;i<cross.length;i+=2)spans.push({x:(cross[i-1]+cross[i])/2,width:cross[i]-cross[i-1]});
    // Perforated panels may have hundreds of openings on a single line.
    // Probe only the widest material intervals; keep rendering linear in the
    // contour size apart from sorting the crossings.
    spans.sort((a,b)=>b.width-a.width);
    for(const {x} of spans.slice(0,4)){
      for(const vertical of [false,true]){
        const sx=vertical?2.55:charWidth,sy=vertical?charWidth:2.55;
        let radius=maxFont/Math.SQRT2;
        for(const loop of loops)for(let k=0,j=loop.length-1;k<loop.length;j=k++){
          const ax=(loop[j][0]-x)/sx,ay=(loop[j][1]-y)/sy;
          const dx=(loop[k][0]-loop[j][0])/sx,dy=(loop[k][1]-loop[j][1])/sy;
          const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
          radius=Math.min(radius,Math.hypot(ax+t*dx,ay+t*dy));
        }
        const font=radius*Math.SQRT2,score=font*(vertical?.92:1);
        if(!best||score>best.score)best={x,y,vertical,font,score};
      }
    }
    if(best?.score===maxFont)break;
  }
  return best;
}

export function cncMapLabelData(p,part,sheet,bounds){
  const number=(cuttingPartNumber(part)||part.name)+cncFaceSuffix(p.topFace,p.backOperations);
  const size=mm(bounds.width)+' × '+mm(bounds.height);
  const charWidth=Math.max(String(number).length*.81,size.length*.6)+.9;
  const label=labelPosition(p,bounds,charWidth,Math.max(sheet.width,sheet.height)*.021);
  return label&&{...label,number,size};
}

export function cncMapPartLabel(p,part,sheet,bounds){
  const label=cncMapLabelData(p,part,sheet,bounds);
  if(!label)return '';
  const {x,y,vertical,font,number,size}=label;
  return '<g class="cnc-part-label" transform="translate('+x+' '+y+') scale(1 -1)'+(vertical?' rotate(-90)':'')+'" font-size="'+font+'" pointer-events="none" text-anchor="middle">'+
    '<text y="-.12em" font-weight="700">'+escapeText(number)+'</text><text y="1.05em" font-size="78%">'+escapeText(size)+'</text></g>';
}
