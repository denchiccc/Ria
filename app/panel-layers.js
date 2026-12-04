import * as THREE from '/vendor/three.module.js';

// BZ85 Plastics are physical laminations, including thick glued-on boards.
// Side 0 grows from the core's +Z face, Side 1 from its -Z face. Keep the
// original local frame: moving the core would move drilling and child objects.
export function panelLayers(panel) {
  let low=panel.extrusionOffset||0,high=low+panel.thickness;
  const coatings=[];
  for(const plastic of panel.plastics||[]){
    if(![0,1].includes(plastic.side)||!Number.isFinite(plastic.thickness)||plastic.thickness<0||plastic.thickness>=100000)throw new Error('Некорректная облицовка пласти.');
    const back=plastic.side===1,start=back?low:high;
    if(back)low-=plastic.thickness;else high+=plastic.thickness;
    coatings.push({...plastic,low:back?low:start,high:back?start:high});
  }
  if(high-low>=100000)throw new Error('Некорректная общая толщина панели.');
  return {low,high,thickness:high-low,coatings};
}

// Partition ONLY the machined body's exterior between its physical materials.
// No caps or overlapping overlays: a groove floor at a layer boundary belongs
// to the material on the solid side of that face. Banding takes precedence on
// the exact triangles it covers. Keep the closed body separately for measuring.
export function panelSurfaces(geometry,panel,bandedTriangles=new Set()){
  const low=panel.extrusionOffset||0;
  const layers=[{source:panel,low,high:low+panel.thickness,coating:false},
    ...panelLayers(panel).coatings.map(source=>({source,low:source.low,high:source.high,coating:true}))];
  const attrs=['position','normal','uv'];
  const arrays=layers.map(()=>Object.fromEntries(attrs.map(k=>[k,[]])));
  const sizes=attrs.map(k=>geometry.attributes[k].itemSize),index=geometry.index,p=geometry.attributes.position;
  function clip(poly,z,sign){
    const out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=(a[2]-z)*sign,db=(b[2]-z)*sign;
      const ia=da>=0,ib=db>=0;
      if(ia)out.push(a);
      if(ia!==ib){const t=da/(da-db);out.push(a.map((v,j)=>v+(b[j]-v)*t));}
    }
    return out;
  }
  function append(tri,target){
    for(let j=1;j<tri.length-1;j++){
      const vertices=[tri[0],tri[j],tri[j+1]];
      const a=new THREE.Vector3(...vertices[0]),b=new THREE.Vector3(...vertices[1]),c=new THREE.Vector3(...vertices[2]);
      if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-16)continue;
      for(const v of vertices){let at=0;attrs.forEach((name,k)=>{target[name].push(...v.slice(at,at+sizes[k]));at+=sizes[k];});}
    }
  }
  for(let i=0;i<(index?.count??p.count);i+=3){
    if(bandedTriangles.has(i/3))continue;
    const tri=[0,1,2].map(j=>{
      const k=index?index.getX(i+j):i+j;
      return attrs.flatMap(name=>{const a=geometry.attributes[name];return Array.from({length:a.itemSize},(_,n)=>a.array[k*a.itemSize+n]);});
    });
    const min=Math.min(...tri.map(v=>v[2])),max=Math.max(...tri.map(v=>v[2]));
    if(min===max){
      const z=min,tolerance=Math.max(1e-6,Math.abs(z)*1e-7);
      // CSG preserves face normals, but Float32 positions can reverse the
      // winding of tiny slivers around drilling far from the local origin.
      // Use the preserved direction for a flat face; an inverted sliver must
      // not assign the entire panel's back surface to a nonexistent layer.
      const normal=tri.every(v=>v[5]>.999)?1:tri.every(v=>v[5]<-.999)?-1:
        (tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]);
      if(Math.abs(normal)<1e-8)continue;
      // A zero-thickness finish can replace a face without adding volume.
      // The last finish on that side wins, just as successive laminations do.
      let owner=layers.findLastIndex(l=>l.coating&&l.low===l.high&&Math.abs(z-l.low)<=tolerance&&(l.source.side===0?normal>0:normal<0));
      if(owner<0)owner=layers.findIndex(l=>l.high>l.low&&(normal>0?
        z>l.low+tolerance&&z<=l.high+tolerance:z>=l.low-tolerance&&z<l.high-tolerance));
      if(owner<0)throw new Error('Не удалось определить материал поверхности облицованной панели.');
      append(tri,arrays[owner]);
    }else{
      layers.forEach((layer,k)=>{
        if(layer.high<=layer.low||max<=layer.low||min>=layer.high)return;
        append(clip(clip(tri,layer.low,1),layer.high,-1),arrays[k]);
      });
    }
  }
  return layers.map((layer,k)=>{
    const surface=new THREE.BufferGeometry();
    attrs.forEach((name,i)=>surface.setAttribute(name,new THREE.Float32BufferAttribute(arrays[k][name],sizes[i])));
    return {...layer,geometry:surface};
  });
}
