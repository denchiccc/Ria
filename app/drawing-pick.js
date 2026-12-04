// Enlarged touch targets may overlap. Resolve them by distance to the hole,
// not SVG paint order. Coordinates and radii are in the same SVG viewBox.
export function nearestHoleTarget(holes,x,y,fallback) {
  let selected=fallback,best=Infinity;
  for(const hole of holes){
    const distance=Math.hypot(x-hole.x,y-hole.y);
    if(distance<=hole.radius&&(distance<best-1e-9||Math.abs(distance-best)<=1e-9&&hole.id===fallback)){
      best=distance;selected=hole.id;
    }
  }
  return selected;
}
