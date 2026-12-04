// Contours are in millimetres. Holes are deliberately solid for nesting.
const EPS = 1e-8;
const cross = ([x,y],[u,v],[a,b]) => (u-x)*(b-y)-(v-y)*(a-x);
const close = (a,b) => Math.abs(a[0]-b[0]) <= EPS && Math.abs(a[1]-b[1]) <= EPS;

function pointDistance2([x,y], [ax,ay], [bx,by]) {
  const dx=bx-ax, dy=by-ay;
  const t=Math.max(0, Math.min(1, ((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  return (x-ax-t*dx)**2 + (y-ay-t*dy)**2;
}

function bounds(points) {
  let left=Infinity, bottom=Infinity, right=-Infinity, top=-Infinity;
  for (const [x,y] of points) {
    left=Math.min(left,x); right=Math.max(right,x);
    bottom=Math.min(bottom,y); top=Math.max(top,y);
  }
  return {left,bottom,right,top};
}

function edgesOf(points) {
  return points.map((a,i) => {
    const b=points[(i+1)%points.length];
    return {a,b,...bounds([a,b]),i};
  }).sort((u,v)=>u.left-v.left);
}

function crosses(e,f) {
  if(e.right < f.left || f.right < e.left || e.top < f.bottom || f.top < e.bottom) return false;
  return Math.sign(cross(e.a,e.b,f.a))*Math.sign(cross(e.a,e.b,f.b)) <= 0
      && Math.sign(cross(f.a,f.b,e.a))*Math.sign(cross(f.a,f.b,e.b)) <= 0;
}

export function validatedOutline(source) {
  if(!Array.isArray(source)) return null;
  const points=[];
  for(const p of source) {
    if(!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
    if(!points.length || !close(p,points.at(-1))) points.push([p[0],p[1]]);
  }
  if(points.length>1 && close(points[0],points.at(-1))) points.pop();
  if(points.length<3) return null;
  let twiceArea=0;
  for(let i=0;i<points.length;i++) {
    const a=points[(i+points.length-1)%points.length], b=points[i], c=points[(i+1)%points.length];
    // An adjacent return along the same edge is also a self-intersection.
    if(cross(a,b,c)===0 && (a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1])>0) return null;
    twiceArea+=cross(points[0],b,c);
  }
  if(!Number.isFinite(twiceArea) || Math.abs(twiceArea)<=EPS) return null;
  const edges=edgesOf(points);
  for(let i=0;i<edges.length;i++) for(let j=i+1;j<edges.length;j++) {
    const e=edges[i], f=edges[j];
    if(f.left>e.right) break;
    const separation=Math.abs(e.i-f.i);
    if(separation!==1 && separation!==edges.length-1 && crosses(e,f)) return null;
  }
  if(twiceArea<0) points.reverse();
  return {points,area:Math.abs(twiceArea)/2};
}

export function applyCncTransform([x,y],[a,b,c,d,e,f]) {
  return [a*x+c*y+e,b*x+d*y+f];
}

// Keep actual corners for candidate generation, reserving a bounded number
// for curves. The collision check below always uses every outline segment.
function supportVertices(points) {
  let indices=points.map((_,i)=>i);
  if(indices.length>14) {
    const chosen=new Set();
    for(let axis=0;axis<2;axis++) for(const sign of [-1,1]) {
      chosen.add(indices.reduce((i,j)=>points[j][axis]*sign>points[i][axis]*sign?j:i));
    }
    for(const i of indices) {
      const prev=points[(i+points.length-1)%points.length], next=points[(i+1)%points.length];
      if(cross(prev,points[i],next)<-EPS) chosen.add(i);
      if(chosen.size>=9) break;
    }
    for(let n=0;n<14 && chosen.size<14;n++) chosen.add(Math.floor(n*points.length/14));
    indices=[...chosen];
  }
  const normal=(a,b)=>{
    const dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy);
    return [dy/length,-dx/length];
  };
  return indices.map(i=>{
    const p=points[i], u=normal(points[(i+points.length-1)%points.length],p);
    const v=normal(p,points[(i+1)%points.length]), sum=1+u[0]*v[0]+u[1]*v[1];
    const offsets=[u,v];
    if(sum>.05) offsets.push([(u[0]+v[0])/sum,(u[1]+v[1])/sum]);
    return {p,offsets};
  });
}

export function orientOutline(shape,rotation) {
  const matrices=[[1,0,0,1],[0,1,-1,0],[-1,0,0,-1],[0,-1,1,0]];
  const matrix=[...matrices[rotation/90],0,0];
  let points=shape.points.map(p=>applyCncTransform(p,matrix));
  const {left,right,bottom,top}=bounds(points), width=right-left, height=top-bottom;
  matrix[4]=-left; matrix[5]=-bottom;
  points=points.map(([x,y])=>[x-left,y-bottom]);
  const rectangle=points.length===4 && points.every(([x,y])=>(x===0 || x===width) && (y===0 || y===height));
  return {rotation,matrix,width,height,points,rectangle,support:supportVertices(points)};
}

export function locatedShape(shape,x,y) {
  const points=shape.points.map(([px,py])=>[px+x,py+y]);
  return {shape,x,y,right:x+shape.width,top:y+shape.height,points,edges:edgesOf(points)};
}

function contains([x,y],points) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,ay]=points[i], [bx,by]=points[j];
    if((ay>y)!==(by>y) && x < (bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
  }
  return inside;
}

export function boxGap2(a,b) {
  return Math.max(0,a.x-b.right,b.x-a.right)**2+Math.max(0,a.y-b.top,b.y-a.top)**2;
}

export function contoursTooClose(a,b,spacing) {
  const threshold=(spacing-Math.min(EPS,spacing*1e-6))**2;
  if(boxGap2(a,b)>=threshold) return false;
  if(a.shape.rectangle && b.shape.rectangle) return true;
  for(const e of a.edges) for(const f of b.edges) {
    if(f.left>e.right+spacing) break;
    if(e.left>f.right+spacing || e.top+spacing<f.bottom || f.top+spacing<e.bottom) continue;
    if(crosses(e,f) || pointDistance2(e.a,f.a,f.b)<threshold || pointDistance2(e.b,f.a,f.b)<threshold
        || pointDistance2(f.a,e.a,e.b)<threshold || pointDistance2(f.b,e.a,e.b)<threshold) return true;
  }
  return contains(a.points[0],b.points) || contains(b.points[0],a.points);
}
