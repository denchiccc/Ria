// Both faces use coordinates viewed from native face A. To lay a panel
// face B up, reverse local X for its profile and all associated geometry.
export function prepareCncTopFace(part){
  const holes=part.holes??[],grooves=part.grooves??[];
  const counts={A:0,B:0};
  for(const operation of [...holes,...grooves])if(!operation.through)counts[operation.side]++;
  const topFace=counts.B>counts.A?'B':'A',flipped=topFace==='B';
  const point=([x,y])=>[-x,y];
  const loop=vertices=>vertices.map(([x,y,bulge=0])=>[-x,y,-bulge]);
  const visible=operation=>operation.through||operation.side===topFace;
  const topHoles=holes.filter(visible).map(h=>({...h,center:flipped?point(h.center):h.center,side:'A'}));
  const topGrooves=grooves.filter(visible).map(g=>({...g,points:flipped?loop(g.points):g.points,side:'A'}));
  return {...part,topFace,backOperations:counts[flipped?'A':'B'],holes:topHoles,grooves:topGrooves,
    ...(flipped?{outline:part.outline.map(point),profile:loop(part.profile??part.outline),
      cutouts:(part.cutouts??[]).map(loop),bands:(part.bands??[]).map(band=>({...band,points:band.points.map(point)}))}:{})};
}
