// Intersect a 2D polygon with one half-plane. Nonnegative distance is material.
export function clipPolygonByPlane(points,distance){
  const result=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],fa=distance(a),fb=distance(b);
    if(fa>=-1e-6)result.push(a);
    if((fa>=0)!==(fb>=0)){
      const t=fa/(fa-fb);
      result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
  }
  return result;
}
