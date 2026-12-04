// A centreline is cut exactly once. Euler walks give each connected component
// one closed trail or one open trail for every pair of odd-degree vertices.
const EPS=1e-6;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const unit=v=>{const length=Math.hypot(...v);return [v[0]/length,v[1]/length];};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
function reverseEdge(e){
  return {...e,start:e.end,end:e.start,...(e.kind==='arc'?{sweep:-e.sweep}:{})};
}
function tangent(e,p){
  if(e.kind==='line')return unit([e.end[0]-e.start[0],e.end[1]-e.start[1]]);
  const sign=Math.sign(e.sweep);
  return unit([sign*(e.center[1]-p[1]),sign*(p[0]-e.center[0])]);
}

export function routeCncCuts(segments,origin=[0,0]){
  const buckets=new Map(),vertices=[],used=new Set();
  function vertex(point){
    const x=Math.floor(point[0]/EPS),y=Math.floor(point[1]/EPS);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      for(const old of buckets.get((x+dx)+','+(y+dy))??[])
        if(distance(point,old.point)<=EPS)return old;
    }
    const key=x+','+y, node={point,edges:[]};
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(node);vertices.push(node);return node;
  }
  let id=0;
  function connect(from,to,edge){
    for(const [node,next,e] of [[from,to,edge],[to,from,edge&&reverseEdge(edge)]]){
      node.edges.push({id,to:next,edge:e,heading:e&&tangent(e,e.start),arrival:e&&tangent(e,e.end)});
    }
    id++;
  }
  for(const e of segments)connect(vertex(e.start),vertex(e.end),e);

  const visited=new Set(),trails=[];
  for(const first of vertices){
    if(visited.has(first))continue;
    const queue=[first],odd=[];
    visited.add(first);
    for(let i=0;i<queue.length;i++){
      const v=queue[i];
      if(v.edges.length%2)odd.push(v);
      for(const {to} of v.edges)if(!visited.has(to)){visited.add(to);queue.push(to);}
    }
    const hub={edges:[]};
    for(const v of odd)connect(hub,v,null);
    const stack=[{to:odd.length?hub:first}],backwards=[];
    while(stack.length){
      const current=stack.at(-1);let next,score=-Infinity;
      for(const step of current.to.edges){
        if(used.has(step.id))continue;
        // Prefer a through cut when several uncut vectors meet at a T or X.
        const rank=!step.edge?-2:current.arrival?dot(current.arrival,step.heading):0;
        if(rank>score){score=rank;next=step;}
      }
      if(next){used.add(next.id);stack.push(next);}
      else{stack.pop();if(current.id!==undefined)backwards.push(current);}
    }
    let trail=[];
    for(const step of backwards.reverse()){
      if(step.edge)trail.push(step.edge);
      else if(trail.length){trails.push(trail);trail=[];}
    }
    if(trail.length)trails.push(trail);
  }

  // Order disconnected trails by the nearest entry. Closed trails can start
  // at any of their junctions; open trails can also be machined in reverse.
  const ordered=[];let cursor=origin;
  while(trails.length){
    let nearest=Infinity,index=0,start=0,backwards=false;
    function consider(point,i,j,reverse){
      const d=distance(cursor,point);
      if(d<nearest){nearest=d;index=i;start=j;backwards=reverse;}
    }
    for(let i=0;i<trails.length;i++){
      const route=trails[i];
      consider(route[0].start,i,0,false);
      if(distance(route[0].start,route.at(-1).end)<=EPS){
        for(let j=1;j<route.length;j++)consider(route[j].start,i,j,false);
      }else consider(route.at(-1).end,i,0,true);
    }
    let [route]=trails.splice(index,1);
    if(backwards)route=route.reverse().map(reverseEdge);
    else if(start)route=route.slice(start).concat(route.slice(0,start));
    ordered.push(route);cursor=route.at(-1).end;
  }
  return ordered;
}
