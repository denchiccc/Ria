const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.025;
const point=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);

function sampledPath(points){
  if(!Array.isArray(points)||!points.every(point))return [];
  return points.filter((p,i)=>!i||!near(p,points[i-1]));
}

function followsBoundary(samples,boundary,closed){
  if(samples.length<2||boundary.length<2||samples.length>boundary.length+(closed?1:0))return false;
  for(let start=0;start<boundary.length;start++){
    if(!near(samples[0],boundary[start]))continue;
    for(const step of [1,-1]){
      const end=start+step*(samples.length-1);
      if(!closed&&(end<0||end>=boundary.length))continue;
      if(samples.every((p,i)=>near(p,boundary[(start+step*i+boundary.length)%boundary.length])))return true;
    }
  }
  return false;
}

// Open notches and internal loops have both a cutout callout and dimensions
// on individual contour elements. Suppress both representations, while the
// renderer still receives the original panel contours and machining geometry.
export function cutoutDimensionMask(drawing){
  const cutouts=drawing.cutouts||[],mask=new Set(cutouts);
  if(!cutouts.length)return mask;
  const contour=drawing.contour||[],byId=new Map(),samples=new Map();
  for(const element of contour){
    if(element.id!=null)byId.set(element.id,element);
    samples.set(element,sampledPath(element.points));
  }
  for(const cutout of cutouts){
    for(const segment of cutout.segments||[])if(byId.has(segment.contourId))mask.add(byId.get(segment.contourId));
    // Existing scenes may contain a partial link list. Match the remaining
    // native samples, including a reversed arc and the seam of a closed loop.
    const closed=cutout.sourceKind!=='edge-contour',boundary=sampledPath(cutout.boundaryPoints||cutout.points);
    if(closed&&boundary.length>1&&near(boundary[0],boundary.at(-1)))boundary.pop();
    for(const [element,path] of samples){
      if(mask.has(element))continue;
      const circle=cutout.circle;
      if(element.type==='circle'&&point(element.c)&&point(circle?.center)&&near(element.c,circle.center)&&Math.abs(element.radius-circle.radius)<.025
        ||followsBoundary(path,boundary,closed))mask.add(element);
    }
  }
  return mask;
}
