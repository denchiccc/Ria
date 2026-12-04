const EPS=.025;

const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<EPS;
const area=points=>points.reduce((sum,a,i)=>{const b=points[(i+1)%points.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2;
const cleanLoop=points=>{const loop=points.filter((p,i)=>!i||!near(p,points[i-1]));if(loop.length>1&&near(loop[0],loop.at(-1)))loop.pop();return loop;};

// A same-edge return is an open notch. Between adjacent bounding edges, only
// an inward turn denotes a corner recess: a convex chamfer/roundover is not a
// notch. The extra corner closes the removed area, never the actual boundary.
export function edgeContourCutouts(points,[width,height]){
  const loop=cleanLoop(points),winding=Math.sign(area(loop));
  const edges=p=>[Math.abs(p[0])<EPS,Math.abs(p[0]-width)<EPS,Math.abs(p[1])<EPS,Math.abs(p[1]-height)<EPS];
  const start=loop.findIndex(p=>edges(p).some(Boolean));
  if(start<0)return [];
  const result=[];let chain=[loop[start]];
  for(let step=1;step<=loop.length;step++){
    const p=loop[(start+step)%loop.length];chain.push(p);
    if(!edges(p).some(Boolean))continue;
    const edge=edges(chain[0]).findIndex((on,i)=>on&&edges(p)[i]);
    if(edge>=0&&chain.length>=3&&Math.abs(area(chain))>EPS)result.push({points:chain,boundaryPoints:chain,edge:['left','right','bottom','top'][edge]});
    if(edge<0&&chain.length>=3){
      const startEdges=edges(chain[0]),endEdges=edges(p);
      const pair=startEdges.flatMap((on,a)=>on?endEdges.flatMap((end,b)=>end&&Math.floor(a/2)!==Math.floor(b/2)?[[a,b]]:[]):[])[0];
      const inward=chain.slice(1,-1).some((b,i)=>{
        const a=chain[i],c=chain[i+2],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]];
        return winding*(u[0]*v[1]-u[1]*v[0])<-1e-6*Math.hypot(...u)*Math.hypot(...v);
      });
      if(pair&&inward){
        const x=pair.find(i=>i<2)===0?0:width,y=pair.find(i=>i>=2)===2?0:height,closed=[...chain,[x,y]];
        if(Math.abs(area(closed))>EPS)result.push({points:closed,boundaryPoints:chain,corner:true,edges:pair.map(i=>['left','right','bottom','top'][i])});
      }
    }
    chain=[p];
  }
  return result;
}

// Bind sampled paths back to their analytic source elements. This preserves
// real straight lengths and radii, including reversed/shuffled BAZIS elements.
// No circle fitting: a polygon or a rounded rectangle must not become a circle.
export function contourFeature(points,elements,{closed=true}={}){
  const loop=closed?cleanLoop(points):points,segments=[];
  for(const e of elements){
    const samples=e.points;
    if(!samples?.length)continue;
    let match=null;
    for(let i=0;i<loop.length&&!match;i++)for(const direction of [1,-1]){
      if(!closed&&(i+(samples.length-1)*direction<0||i+(samples.length-1)*direction>=loop.length))continue;
      if(samples.every((p,j)=>near(p,loop[(i+j*direction+loop.length*2)%loop.length])))match={i,direction};
    }
    if(!match)continue;
    const {type,c,radius}=e,a=match.direction===1?e.a:e.b,b=match.direction===1?e.b:e.a;
    segments.push({type,a,b,c,radius:type==='arc'?Math.hypot(e.a[0]-c[0],e.a[1]-c[1]):radius,contourId:e.id,index:match.direction===1?match.i:match.i-samples.length+1});
  }
  segments.sort((a,b)=>((a.index+loop.length)%loop.length)-((b.index+loop.length)%loop.length));
  segments.forEach(s=>delete s.index);
  let circle;
  if(closed&&segments.length&&segments.every(e=>e.type==='arc'||e.type==='circle')){
    const first=segments[0];
    if(segments.every(e=>near(e.c,first.c)&&Math.abs(e.radius-first.radius)<EPS)&&loop.every(p=>Math.abs(Math.hypot(p[0]-first.c[0],p[1]-first.c[1])-first.radius)<EPS))circle={center:first.c,radius:first.radius};
  }
  return {segments,...(circle?{circle}:{})};
}
