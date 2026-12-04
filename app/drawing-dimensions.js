// Point and dimensions belong to the displayed view, after mirroring side B
// and projecting edge views. Choose each reference independently.
export function holeDimensionReferences(point,width,height,nearestEdges=false) {
  const right=nearestEdges&&point[0]>width/2,top=nearestEdges&&point[1]>height/2;
  return {
    x:{origin:right?width:0,distance:right?width-point[0]:point[0],edge:right?'right':'left',label:right?'справа':'слева'},
    y:{origin:top?height:0,distance:top?height-point[1]:point[1],edge:top?'top':'bottom',label:top?'сверху':'снизу'},
  };
}

// A common datum rail per side keeps repeated distances on the same tick.
// Only the lettering moves to another lane when the actual ticks are close.
export function layoutAllHoleDimensions(holes,{width,height,sx,sy,nearestEdges=false,format}){
  const sides={
    left:{axis:'x',rail:sy(0)+34,sign:1},
    right:{axis:'x',rail:sy(height)-56,sign:-1},
    bottom:{axis:'y',rail:sx(0)-56,sign:-1},
    top:{axis:'y',rail:sx(width)+50,sign:1},
  };
  const groups=new Map();
  for(const hole of holes){
    if(!hole.point?.every(Number.isFinite))continue;
    const refs=holeDimensionReferences(hole.point,width,height,nearestEdges);
    for(const axis of ['x','y']){
      const {edge,distance}=refs[axis],label=axis.toUpperCase()+' '+format(distance);
      // The drawing prints hundredths of a millimetre. Native transform
      // residue can otherwise produce multiple indistinguishable labels.
      const key=edge+':'+label;
      let group=groups.get(key);
      if(!group){
        group={edge,axis,label,distance,holes:[],ordinate:axis==='x'?sx(hole.point[0]):sy(hole.point[1])};
        groups.set(key,group);
      }
      group.holes.push({id:hole.id,point:[sx(hole.point[0]),sy(hole.point[1])]});
    }
  }
  const rails=[],min=[sx(0),sy(height)],max=[sx(width),sy(0)];
  for(const [edge,{axis,rail,sign}] of Object.entries(sides)){
    const marks=[...groups.values()].filter(group=>group.edge===edge).sort((a,b)=>a.ordinate-b.ordinate);
    if(!marks.length)continue;
    const horizontal=axis==='x',lanes=[],widthOf=text=>[...text].length*7+4;
    const laneWidth=Math.max(...marks.map(mark=>widthOf(mark.label)))+9;
    for(const mark of marks){
      const extent=horizontal?widthOf(mark.label)/2:9;
      const low=mark.ordinate-extent,high=mark.ordinate+extent;
      let lane=lanes.findIndex(end=>end+4<=low);
      if(lane<0)lane=lanes.length;
      lanes[lane]=high;
      const at=mark.ordinate;
      mark.tick=horizontal?[at,rail]:[rail,at];
      mark.anchor=horizontal?'middle':sign<0?'end':'start';
      mark.text=horizontal?[at,rail+(sign<0?-8-lane*19:17+lane*19)]:[rail+sign*(8+lane*laneWidth),at+4];
      mark.leader=horizontal?[at,mark.text[1]+(sign<0?4:-12)]:[mark.text[0]-sign*4,at];
      const coordinate=horizontal?1:0;
      const point=mark.holes.reduce((far,hole)=>Math.abs(hole.point[coordinate]-rail)>Math.abs(far[coordinate]-rail)?hole.point:far,mark.holes[0].point);
      mark.guide=horizontal?[at,point[1]]:[point[0],at];
      const textWidth=widthOf(mark.label),left=mark.text[0]-(mark.anchor==='end'?textWidth:mark.anchor==='middle'?textWidth/2:0);
      mark.box={left,right:left+textWidth,top:mark.text[1]-13,bottom:mark.text[1]+4};
      min[0]=Math.min(min[0],mark.box.left);min[1]=Math.min(min[1],mark.box.top);
      max[0]=Math.max(max[0],mark.box.right);max[1]=Math.max(max[1],mark.box.bottom);
    }
    const endpoints=horizontal?[[sx(0),rail],[sx(width),rail]]:[[rail,sy(0)],[rail,sy(height)]];
    const zero=endpoints[edge==='right'||edge==='top'?1:0];
    rails.push({edge,axis,marks,endpoints,zero});
  }
  return {rails,min,max};
}
