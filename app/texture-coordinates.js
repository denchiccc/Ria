import {contourBounds} from './panel-area.js';
// BZ85 TexAngle is a final UV angle in radians, not degrees and not an
// additional angle on top of TexDir. A vertical source tile stays along local
// Y for Vertical (2); Horizontal (1) rotates it by pi/2 into local X.
export function sourceTextureAngle(source) {
  return Number.isFinite(source.textureAngle)?source.textureAngle:source.textureDirection===1?Math.PI/2:0;
}
export function uvCoordinates(geometry,source) {
  const p=geometry.attributes.position,normal=geometry.attributes.normal,uv=geometry.attributes.uv;
  const angle=sourceTextureAngle(source),cos=Math.cos(angle),sin=Math.sin(angle);
  // Keep the source face frame before machining. Stretching must use the
  // whole panel, not the remaining triangles or a shared material's size.
  if(source.contour?.length){
    const {min,max}=contourBounds(source.contour),corners=[[min[0],min[1]],[max[0],min[1]],[min[0],max[1]],[max[0],max[1]]].map(([x,y])=>[x*cos-y*sin,x*sin+y*cos]);
    geometry.userData.textureBounds=[Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1])),Math.max(...corners.map(p=>p[0])),Math.max(...corners.map(p=>p[1]))];
  }
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),face=Math.abs(normal.getZ(i))>.5;
    const u=face?x:Math.abs(normal.getX(i))>.5?y:x,v=face?y:z;
    uv.setXY(i,u*cos-v*sin,u*sin+v*cos);
  }
}
