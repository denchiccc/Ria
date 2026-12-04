// A display shelf can hang from two perpendicular panels, with glass in the
// other two planes. Its actual fitted brackets locate it even without a bay
// between two solid sides.
const tol=.05;
export function addOpenShelfSupports(frames,decks,bores,entries,inContact){
  const located=new Map();
  for(const e of entries){
    if(e.kind!=='shelf-height'||e.parts.length!==2)continue;
    const wall=e.parts[1];
    if(!located.has(wall))located.set(wall,[]);
    located.get(wall).push(e.b);
  }
  for(const wall of frames){
    const {interior,size,bounds}=wall;
    if(!interior)continue;
    const axis=size.x<size.z?'x':'z',other=axis==='x'?'z':'x';
    if(size[axis]>.25*Math.min(size.y,size[other]))continue;
    for(const {kind,hole,center,direction,bodies} of bores(wall)){
      if(kind!=='support'||!bodies.length||!['A','B'].includes(hole.side)||Math.abs(direction[axis])<.999)continue;
      const positive=direction[axis]>0,face=positive?bounds.min[axis]:bounds.max[axis];
      if(Math.abs(center[axis]-face)>tol||located.get(wall.node)?.some(p=>p.distanceTo(center)<tol))continue;
      const shelves=decks.filter(shelf=>{
        const s=shelf.bounds;
        if(s.min.y<=bounds.min.y+tol||s.max.y>=bounds.max.y-tol||
          (positive?s.max[axis]>face+tol:s.min[axis]<face-tol))return false;
        return bodies.some(body=>inContact(body,center,shelf));
      });
      if(shelves.length!==1)continue;
      // Include an applied top/bottom only where its footprint actually
      // meets this supporting panel at the selected drill station.
      let bottom=bounds.min.y,top=bounds.max.y;
      for(const {bounds:b} of decks){
        if(center[other]<b.min[other]-tol||center[other]>b.max[other]+tol||
          Math.min(bounds.max[axis],b.max[axis])-Math.max(bounds.min[axis],b.min[axis])<=tol)continue;
        if(Math.abs(b.max.y-bounds.min.y)<tol)bottom=Math.min(bottom,b.min.y);
        if(Math.abs(b.min.y-bounds.max.y)<tol)top=Math.max(top,b.max.y);
      }
      const bottomBase=center.clone(),topBase=center.clone();bottomBase.y=bottom;topBase.y=top;
      entries.push({kind:'shelf-height',fittingType:'pin',a:bottomBase,b:center,bottomBase,topBase,away:'x',offset:12,
        value:center.y-bottom,parts:[shelves[0].node,wall.node],bore:hole});
    }
  }
}
