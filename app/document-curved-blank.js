const EPS=1e-4,TURN=Math.PI*2;
const positive=n=>Number.isFinite(n)&&n>0;
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const angle=p=>Math.atan2(p[1],p[0]);
const mod=n=>(n%TURN+TURN)%TURN;
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const times=(p,n)=>[p[0]*n,p[1]*n];
function sweep(a,b,c,direction){const start=Math.atan2(a[1]-c[1],a[0]-c[0]),end=Math.atan2(b[1]-c[1],b[0]-c[0]);return direction?mod(end-start):-mod(start-end);}
function tangent(edge,end=false){
  if(edge.type==='line')return [edge.b[0]-edge.a[0],edge.b[1]-edge.a[1]];
  const p=end?edge.b:edge.a,sign=Math.sign(edge.sweep);return [-(p[1]-edge.c[1])*sign,(p[0]-edge.c[0])*sign];
}
function convex(edges,sign){
  let turning=0;
  for(let i=0;i<edges.length;i++){
    const edge=edges[i],next=edges[(i+1)%edges.length];
    if(dist(edge.a,edge.b)<=EPS||dist(edge.b,next.a)>EPS)return false;
    if(edge.type==='arc'){
      if(sign*edge.sweep<=1e-10||Math.abs(edge.sweep)>Math.PI+1e-8)return false;
      turning+=Math.abs(edge.sweep);
    }
    let turn=mod(sign*(angle(tangent(next))-angle(tangent(edge,true))));
    if(TURN-turn<1e-8)turn=0;
    if(turn>Math.PI+1e-8)return false;
    turning+=turn;
  }
  // One closed regular boundary, local convex turns and total turn 2pi prove
  // convexity; reversed arcs, inward notches and repeated loops are rejected.
  return Math.abs(turning-TURN)<1e-7;
}
function extrema(edge){
  const result=[edge.a,edge.b];if(edge.type!=='arc')return result;
  const start=Math.atan2(edge.a[1]-edge.c[1],edge.a[0]-edge.c[0]),sign=Math.sign(edge.sweep);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;if(mod(sign*(a-start))<=Math.abs(edge.sweep)+1e-9)result.push([edge.c[0]+Math.cos(a)*edge.radius,edge.c[1]+Math.sin(a)*edge.radius]);}
  return result;
}
const bounds=edges=>{const points=edges.flatMap(extrema);return {min:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],max:[Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]};};
// Equal offsets preserve a smooth line/arc join: its point moves along their
// common normal. Prove tangency on the original endpoints, before subtracting
// nearly equal squared radii can split the double root into two fictitious ones.
function offsetTangentJoin(previous,next){
  if(previous.type===next.type||previous.delta!==next.delta)return null;
  const line=previous.type==='line'?previous:next,arc=previous.type==='arc'?previous:next;
  const join=next.a;
  if(previous.b[0]!==join[0]||previous.b[1]!==join[1])return null;
  const radial=[join[0]-arc.c[0],join[1]-arc.c[1]];
  if(line.normal[0]*radial[1]!==line.normal[1]*radial[0])return null;
  const shiftedJoin=plus(join,times(line.normal,line.delta));
  const roundoff=8*Number.EPSILON*Math.max(arc.radius,...shiftedJoin.map(Math.abs),...arc.c.map(Math.abs));
  return Math.abs(dist(shiftedJoin,arc.c)-arc.radius)<=roundoff?shiftedJoin:null;
}
function intersections(a,b,join){
  if(a.type==='line'&&b.type==='line'){
    const det=a.normal[0]*b.normal[1]-a.normal[1]*b.normal[0];
    if(Math.abs(det)<1e-10){if(dot(a.normal,b.normal)<1-1e-10||Math.abs(a.at-b.at)>EPS)return [];return [plus(join,times(a.normal,a.at-dot(a.normal,join)))];}
    return [[(a.at*b.normal[1]-a.normal[1]*b.at)/det,(a.normal[0]*b.at-a.at*b.normal[0])/det]];
  }
  if(a.type==='arc'&&b.type==='line')return intersections(b,a,join);
  if(a.type==='line'){
    const h=a.at-dot(a.normal,b.c),square=b.radius*b.radius-h*h;if(square< -1e-8)return [];
    const foot=plus(b.c,times(a.normal,h)),t=[-a.normal[1],a.normal[0]],n=Math.sqrt(Math.max(0,square));return n<1e-8?[foot]:[plus(foot,times(t,n)),plus(foot,times(t,-n))];
  }
  const d=dist(a.c,b.c);
  if(d<EPS){if(Math.abs(a.radius-b.radius)>EPS)return [];const v=[join[0]-a.c[0],join[1]-a.c[1]],length=Math.hypot(...v);return length>EPS?[plus(a.c,times(v,a.radius/length))]:[];}
  if(d>a.radius+b.radius+EPS||d<Math.abs(a.radius-b.radius)-EPS)return [];
  const x=(a.radius*a.radius-b.radius*b.radius+d*d)/(2*d),h2=a.radius*a.radius-x*x;if(h2< -1e-8)return [];
  const u=[(b.c[0]-a.c[0])/d,(b.c[1]-a.c[1])/d],foot=plus(a.c,times(u,x)),v=[-u[1],u[0]],h=Math.sqrt(Math.max(0,h2));return h<1e-8?[foot]:[plus(foot,times(v,h)),plus(foot,times(v,-h))];
}

const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const exactArea=edges=>edges.reduce((sum,e)=>sum+cross(e.a,e.b)+(e.type==='arc'?e.radius*e.radius*(e.sweep-Math.sin(e.sweep)):0),0)/2;
function onPrimitive(p,e,strict=false){
  if(e.type==='line'){
    const v=minus(e.b,e.a),u=minus(p,e.a),length=Math.hypot(...v),along=dot(v,u)/length;
    return Math.abs(cross(v,u))/length<=EPS&&along>=(strict?EPS:-EPS)&&along<=length+(strict?-EPS:EPS);
  }
  if(Math.abs(dist(p,e.c)-e.radius)>EPS)return false;
  if(dist(p,e.a)<=EPS||dist(p,e.b)<=EPS)return !strict;
  const travel=mod(Math.sign(e.sweep)*(angle(minus(p,e.c))-angle(minus(e.a,e.c))));
  return travel<Math.abs(e.sweep)+(strict?-EPS/e.radius:EPS/e.radius);
}
function supports(edges,sign){return edges.map(e=>{
  if(e.type==='arc')return e;
  const v=minus(e.b,e.a),length=Math.hypot(...v),normal=[sign*v[1]/length,-sign*v[0]/length];return {...e,normal,at:dot(normal,e.a)};
});}
function overlaps(a,b){
  if(a.type==='line'&&b.type==='line'){
    const u=minus(a.b,a.a),length=Math.hypot(...u);if(Math.abs(cross(u,minus(b.b,b.a)))/length>EPS||Math.abs(cross(u,minus(b.a,a.a)))/length>EPS)return false;
    const t=b=>dot(u,minus(b,a.a))/length,lo=Math.max(0,Math.min(t(b.a),t(b.b))),hi=Math.min(length,Math.max(t(b.a),t(b.b)));return hi-lo>EPS;
  }
  if(a.type!=='arc'||b.type!=='arc'||dist(a.c,b.c)>EPS||Math.abs(a.radius-b.radius)>EPS)return false;
  const middle=e=>plus(e.c,[Math.cos(angle(minus(e.a,e.c))+e.sweep/2)*e.radius,Math.sin(angle(minus(e.a,e.c))+e.sweep/2)*e.radius]);
  return [a.a,a.b,middle(a)].some(p=>onPrimitive(p,b,true))||[b.a,b.b,middle(b)].some(p=>onPrimitive(p,a,true));
}
function pointPrimitiveDistance(p,e){
  let best=Math.min(dist(p,e.a),dist(p,e.b));
  if(e.type==='line'){
    const v=minus(e.b,e.a),length2=dot(v,v),t=Math.max(0,Math.min(1,dot(minus(p,e.a),v)/length2));return Math.min(best,dist(p,plus(e.a,times(v,t))));
  }
  const v=minus(p,e.c),length=Math.hypot(...v);if(length>EPS){const q=plus(e.c,times(v,e.radius/length));if(onPrimitive(q,e))best=Math.min(best,Math.abs(length-e.radius));}return best;
}
function primitiveDistance(a,b){
  if(overlaps(a,b))return 0;
  const contacts=intersections(a,b,a.b).filter(p=>onPrimitive(p,a)&&onPrimitive(p,b));if(contacts.length)return 0;
  let best=Math.min(pointPrimitiveDistance(a.a,b),pointPrimitiveDistance(a.b,b),pointPrimitiveDistance(b.a,a),pointPrimitiveDistance(b.b,a));
  if(a.type==='arc'&&b.type==='line')return primitiveDistance(b,a);
  if(a.type==='line'&&b.type==='arc'){
    for(const sign of [-1,1]){const p=plus(b.c,times(a.normal,sign*b.radius)),q=plus(p,times(a.normal,a.at-dot(a.normal,p)));if(onPrimitive(p,b)&&onPrimitive(q,a))best=Math.min(best,dist(p,q));}
  }else if(a.type==='arc'&&b.type==='arc'){
    const v=minus(b.c,a.c),length=Math.hypot(...v);if(length>EPS)for(const sa of [-1,1])for(const sb of [-1,1]){
      const p=plus(a.c,times(v,sa*a.radius/length)),q=plus(b.c,times(v,sb*b.radius/length));if(onPrimitive(p,a)&&onPrimitive(q,b))best=Math.min(best,dist(p,q));
    }
  }
  return best;
}
function simpleRegular(edges,sign){
  let turning=0;
  for(let i=0;i<edges.length;i++){
    const e=edges[i],next=edges[(i+1)%edges.length];if(dist(e.a,e.b)<=EPS||dist(e.b,next.a)>EPS)return false;
    if(e.type==='arc'){if(!(e.radius>EPS)||Math.abs(e.sweep)*e.radius<=EPS||Math.abs(e.sweep)>=TURN-1e-8)return false;turning+=e.sweep;}
    const a=tangent(e,true),b=tangent(next),turn=Math.atan2(cross(a,b),dot(a,b));if(Math.PI-Math.abs(turn)<1e-8)return false;turning+=turn;
  }
  if(Math.abs(turning-sign*TURN)>1e-7||Math.sign(exactArea(edges))!==sign)return false;
  for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){
    const a=edges[i],b=edges[j],adjacent=j===i+1||i===0&&j===edges.length-1;if(overlaps(a,b))return false;
    if(!adjacent){if(primitiveDistance(a,b)<=EPS)return false;continue;}
    const join=j===i+1?a.b:b.b;
    if(intersections(a,b,join).filter(p=>onPrimitive(p,a)&&onPrimitive(p,b)).some(p=>dist(p,join)>EPS))return false;
  }
  return true;
}
function quadraticRange(c0,c1,c2){
  const values=[c0,c0+c1+c2];if(Math.abs(c2)>1e-14){const t=-c1/(2*c2);if(t>0&&t<1)values.push(c0+c1*t+c2*t*t);}return [Math.min(...values),Math.max(...values)];
}
function rootMovement(h0,hr,q0,qr){
  if(qr[0]<-1e-8)return null;
  // A changing discriminant cannot pass a tangency/branch merger. A support
  // pair that remains identically tangent is a regular smooth join instead.
  if(qr[0]<=1e-10&&qr[1]>1e-8)return null;
  const radial=Math.max(Math.abs(hr[0]-h0),Math.abs(hr[1]-h0)),root=Math.sqrt(Math.max(0,q0));
  return Math.hypot(radial,Math.max(Math.abs(Math.sqrt(Math.max(0,qr[0]))-root),Math.abs(Math.sqrt(Math.max(0,qr[1]))-root)));
}
function joinMovement(a,b,nextA,nextB,join,target){
  if(a.type==='line'&&b.type==='line'){
    const base=intersections(a,b,join)[0];return base?Math.max(dist(join,base),dist(join,target)):null;
  }
  if(a.type==='arc'&&b.type==='line')return joinMovement(b,a,nextB,nextA,join,target);
  if(a.type==='line'){
    const h0=a.at-dot(a.normal,b.c),dh=nextA.at-a.at,r=b.radius,dr=nextB.radius-r,q0=r*r-h0*h0;
    const qr=quadraticRange(q0,2*(r*dr-h0*dh),dr*dr-dh*dh),movement=rootMovement(h0,[Math.min(h0,h0+dh),Math.max(h0,h0+dh)],q0,qr);
    if(movement===null)return null;
    const side=p=>dot([-a.normal[1],a.normal[0]],minus(p,b.c));if(q0>1e-8&&side(join)*side(target)<=0)return null;
    const base=plus(b.c,plus(times(a.normal,h0),times([-a.normal[1],a.normal[0]],Math.sign(side(join))*Math.sqrt(Math.max(0,q0)))));
    return movement+dist(join,base);
  }
  const d=dist(a.c,b.c),da=nextA.radius-a.radius,db=nextB.radius-b.radius;
  if(d<EPS){
    // Only an actually common circle has the radial continuation proof. Nearly
    // concentric but different supports can move their roots disproportionately.
    const v=minus(join,a.c),length=Math.hypot(...v);return d<1e-10&&Math.abs(a.radius-b.radius)<1e-10&&Math.abs(da-db)<1e-10&&length>EPS?Math.abs(da)+Math.abs(length-a.radius):null;
  }
  const h0=(a.radius*a.radius-b.radius*b.radius+d*d)/(2*d),h1=(a.radius*da-b.radius*db)/d,h2=(da*da-db*db)/(2*d),hr=quadraticRange(h0,h1,h2);
  const ra=[Math.min(a.radius,nextA.radius),Math.max(a.radius,nextA.radius)],maxSquare=Math.max(hr[0]*hr[0],hr[1]*hr[1]),minSquare=hr[0]<=0&&hr[1]>=0?0:Math.min(hr[0]*hr[0],hr[1]*hr[1]);
  const movement=rootMovement(h0,hr,a.radius*a.radius-h0*h0,[ra[0]*ra[0]-maxSquare,ra[1]*ra[1]-minSquare]);
  const u=times(minus(b.c,a.c),1/d),side=p=>cross(u,minus(p,a.c));if(movement===null||side(join)*side(target)<=0)return null;
  const base=plus(a.c,plus(times(u,h0),times([-u[1],u[0]],Math.sign(side(join))*Math.sqrt(Math.max(0,a.radius*a.radius-h0*h0)))));
  return movement+dist(join,base);
}
function topologyClearance(source,shifted,adjusted,joins){
  const moves=source.map((edge,i)=>joinMovement(source[(i+source.length-1)%source.length],edge,shifted[(i+source.length-1)%source.length],shifted[i],edge.a,joins[i]));
  if(moves.some(m=>m===null||!Number.isFinite(m)))return false;
  const envelopes=[];
  for(let i=0;i<source.length;i++){
    const edge=source[i],endMovement=moves[(i+1)%moves.length]+dist(edge.b,source[(i+1)%source.length].a),m=Math.max(moves[i],endMovement);
    if(edge.type==='line'){if(dist(edge.a,edge.b)<=moves[i]+endMovement+EPS)return false;envelopes.push(m);continue;}
    const rmin=Math.min(edge.radius,shifted[i].radius),rmax=Math.max(edge.radius,shifted[i].radius);if(m>=rmin)return false;
    const angular=2*Math.asin(m/(2*rmin));
    if(2*angular>=Math.min(Math.abs(edge.sweep),TURN-Math.abs(edge.sweep))-1e-8||Math.sign(adjusted[i].sweep)!==Math.sign(edge.sweep)||Math.abs(adjusted[i].sweep-edge.sweep)>2*angular+1e-8)return false;
    envelopes.push(Math.abs(shifted[i].radius-edge.radius)+rmax/rmin*m);
  }
  // These sample-free continuous movement envelopes prevent every nonadjacent
  // primitive pair from meeting at any intermediate allowance. Endpoint,
  // perpendicular line/circle and centres-line circle/circle candidates give
  // the true finite-source clearance, never a sampled overestimate.
  for(let i=0;i<source.length;i++)for(let j=i+2;j<source.length;j++)if(!(i===0&&j===source.length-1)&&primitiveDistance(source[i],source[j])<=envelopes[i]+envelopes[j]+EPS)return false;
  return true;
}

/** Analytic parallel boundary for ONE proven line/arc contour. The convex fast
 * path is retained; nonconvex boundaries additionally need a regular SIMPLE
 * boundary and a continuous topology-clearance proof. Circles retain their
 * centres and true signed offset radii; no unchanged box replaces a failure. */
export function curvedBlankAdjustment(part,width,height,settings={}){
  if(!settings||typeof settings!=='object')return null;
  const d=part?.drawing,contour=d?.contour,subtract=settings.subtractEdges===true,jointing=settings.jointing===true;
  if(!positive(width)||!positive(height)||!d||d.error||d.bent||part.node?.userData?.bentPanel||d.clipPlanes?.length||!Array.isArray(d.butts))return null;
  if(jointing&&(!positive(settings.jointingAllowance)||settings.jointingAllowance>100))return null;
  if(!Array.isArray(contour)||contour.length<3||contour.length>512||!contour.every(e=>e&&typeof e==='object')||!contour.some(e=>e.type==='arc'))return null;
  if(d.loops!==undefined&&(!Array.isArray(d.loops)||d.loops.length!==1||!Array.isArray(d.loops[0])||d.loops[0].length<3||!d.loops[0].every(point)))return null;
  const vertices=[],adjacent=[],edges=[];
  const vertex=p=>{const hits=vertices.flatMap((v,i)=>dist(p,v)<=EPS?[i]:[]);if(hits.length>1)return -1;if(hits.length)return hits[0];vertices.push(p);adjacent.push([]);return vertices.length-1;};
  for(const [index,source]of contour.entries()){
    if(!['line','arc'].includes(source.type)||!point(source.a)||!point(source.b)||dist(source.a,source.b)<=EPS)return null;
    if(source.type==='arc'&&(!point(source.c)||![0,1].includes(source.direction)||!positive(dist(source.a,source.c))||Math.abs(dist(source.a,source.c)-dist(source.b,source.c))>EPS))return null;
    if(source.points!==undefined){
      if(!Array.isArray(source.points)||source.points.length<2||!source.points.every(point)||dist(source.points[0],source.a)>EPS||dist(source.points.at(-1),source.b)>EPS)return null;
      if(source.type==='line'&&source.points.length!==2)return null;
      if(source.type==='arc'){
        const radius=dist(source.a,source.c),extent=Math.abs(sweep(source.a,source.b,source.c,source.direction));let previous=0;
        for(const p of source.points){const travel=dist(p,source.a)<EPS?0:Math.abs(sweep(source.a,p,source.c,source.direction));if(Math.abs(dist(p,source.c)-radius)>EPS||travel>extent+1e-8||travel<previous-1e-8)return null;previous=travel;}
      }
    }
    const a=vertex(source.a),b=vertex(source.b);if(a<0||b<0||a===b)return null;
    edges.push({source,index,a,b});adjacent[a].push(index);adjacent[b].push(index);
  }
  if(adjacent.some(v=>v.length!==2))return null;
  const ordered=[],seen=new Set(),first=edges[0].a;let at=first;
  for(let i=0;i<edges.length;i++){
    const index=adjacent[at].find(index=>!seen.has(index));if(index===undefined)return null;
    const edge=edges[index],s=edge.source,forward=at===edge.a,a=forward?s.a:s.b,b=forward?s.b:s.a;
    ordered.push({...s,index,a,b,...(s.type==='arc'?{radius:dist(a,s.c),sweep:sweep(a,b,s.c,forward?s.direction:1-s.direction)}:{})});seen.add(index);at=forward?edge.b:edge.a;
  }
  if(at!==first||seen.size!==edges.length)return null;
  const sign=Math.sign(exactArea(ordered));if(!sign)return null;
  const isConvex=convex(ordered,sign);
  const source=bounds(ordered);if(Math.max(Math.abs(source.min[0]),Math.abs(source.min[1]),Math.abs(source.max[0]-width),Math.abs(source.max[1]-height))>EPS)return null;
  if(d.loops){
    const loop=d.loops[0],onBoundary=(p,edge)=>{
      if(edge.type==='arc')return Math.abs(dist(p,edge.c)-edge.radius)<=EPS&&(dist(p,edge.a)<=EPS||Math.abs(sweep(edge.a,p,edge.c,edge.sweep>0?1:0))<=Math.abs(edge.sweep)+1e-8);
      const v=[edge.b[0]-edge.a[0],edge.b[1]-edge.a[1]],u=[p[0]-edge.a[0],p[1]-edge.a[1]],length=Math.hypot(...v),along=dot(v,u)/length;
      return Math.abs(v[0]*u[1]-v[1]*u[0])/length<=EPS&&along>=-EPS&&along<=length+EPS;
    };
    // Do not trust a stale loop contradicting the analytic contour. Retain all
    // source joins; tessellation vertices must stay on their true primitives.
    if(ordered.some(edge=>!loop.some(p=>dist(p,edge.a)<=EPS))||loop.some(p=>!ordered.some(edge=>onBoundary(p,edge))))return null;
  }
  const original=supports(ordered,sign);
  if(!isConvex&&(ordered.length<4||!simpleRegular(original,sign)))return null;
  const bands=new Map();
  for(const band of d.butts){
    if(!Number.isInteger(band?.element)||band.element<0||band.element>=contour.length||subtract&&!positive(band.thickness))return null;
    if(bands.has(band.element)&&subtract&&Math.abs(bands.get(band.element)-band.thickness)>1e-8)return null;
    bands.set(band.element,band.thickness);
  }
  const shifted=ordered.map(edge=>{
    const delta=bands.has(edge.index)?(jointing?settings.jointingAllowance:0)-(subtract?bands.get(edge.index):0):0;
    if(edge.type==='arc')return {...edge,delta,radius:edge.radius+delta*Math.sign(sign*edge.sweep)};
    const dx=edge.b[0]-edge.a[0],dy=edge.b[1]-edge.a[1],length=Math.hypot(dx,dy),normal=[sign*dy/length,-sign*dx/length];return {...edge,normal,delta,at:dot(normal,edge.a)+delta};
  });
  if(shifted.some(edge=>edge.type==='arc'&&!positive(edge.radius)))return null;
  const joins=shifted.map((edge,i)=>{
    const previous=shifted[(i+shifted.length-1)%shifted.length],tangentJoin=offsetTangentJoin(previous,edge);
    if(tangentJoin)return tangentJoin;
    const options=intersections(previous,edge,ordered[i].a).filter(point).sort((a,b)=>dist(a,ordered[i].a)-dist(b,ordered[i].a));
    if(options.length>1&&Math.abs(dist(options[0],ordered[i].a)-dist(options[1],ordered[i].a))<EPS)return null;
    return options[0]||null;
  });
  if(joins.some(p=>!p))return null;
  const adjusted=shifted.map((edge,i)=>{const a=joins[i],b=joins[(i+1)%joins.length];return {...edge,a,b,...(edge.type==='arc'?{sweep:sweep(a,b,edge.c,edge.sweep>0?1:0)}:{})};});
  for(let i=0;i<adjusted.length;i++)if(adjusted[i].type==='line'&&dot(tangent(adjusted[i]),tangent(ordered[i]))<=0)return null;
  if(isConvex){if(!convex(adjusted,sign))return null;}
  else if(!simpleRegular(adjusted,sign)||!topologyClearance(original,shifted,adjusted,joins))return null;
  const blank=bounds(adjusted),newWidth=blank.max[0]-blank.min[0],newHeight=blank.max[1]-blank.min[1];if(!positive(newWidth)||!positive(newHeight))return null;
  const zero=n=>Math.abs(n)<1e-9?0:n;
  const blankBoundary=isConvex?null:adjusted.map(edge=>({type:edge.type,index:edge.index,a:edge.a.slice(),b:edge.b.slice(),...(edge.type==='arc'?{c:edge.c.slice(),radius:edge.radius,sweep:edge.sweep}:{})}));
  return {...settings,sourceWidth:width,sourceHeight:height,width:newWidth,height:newHeight,offsets:{left:zero(-blank.min[0]),right:zero(blank.max[0]-width),bottom:zero(-blank.min[1]),top:zero(blank.max[1]-height)},method:isConvex?'convex-arc-offset':'simple-arc-offset',blankBounds:blank,...(blankBoundary?{blankBoundary}:{})};
}
