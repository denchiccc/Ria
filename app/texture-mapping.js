export const textureMapping = value => value==='stretch'?'stretch':'repeat';
export const canStretchTexture = material => !material.userData.hardware&&!material.userData.normalizedUV;

// Generate a second UV channel only when a material actually uses stretching.
// Keep the original millimetre UVs intact for repeat mode, drawings and export.
export function prepareStretchUV(geometry){
 if(geometry.attributes.uv1)return;
 const uv=geometry.attributes.uv;if(!uv?.count)return;
 let bounds=geometry.userData.textureBounds;
 if(!bounds){
  bounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(let i=0;i<uv.count;i++){bounds[0]=Math.min(bounds[0],uv.getX(i));bounds[1]=Math.min(bounds[1],uv.getY(i));bounds[2]=Math.max(bounds[2],uv.getX(i));bounds[3]=Math.max(bounds[3],uv.getY(i));}
 }
 const [x,y,maxX,maxY]=bounds,w=maxX-x||1,h=maxY-y||1,normalized=uv.clone();
 for(let i=0;i<uv.count;i++)normalized.setXY(i,(uv.getX(i)-x)/w,(uv.getY(i)-y)/h);
 geometry.setAttribute('uv1',normalized);
}
