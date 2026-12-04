import * as THREE from '/vendor/three.module.js';

// Sharp rims alone leave cylinders as two disconnected circles and smooth
// fittings invisible. Keep adjacent face normals so the GPU can also draw the
// silhouette for the current camera, without rebuilding geometry while orbiting.
export function hardwareContours(geometry, thresholdAngle=30, {silhouettesOnly=false}={}) {
  const positions=geometry.getAttribute('position'),index=geometry.getIndex();
  const edges=new Map(),triangle=new THREE.Triangle(),normal=new THREE.Vector3();
  const vertex=[triangle.a,triangle.b,triangle.c],threshold=Math.cos(THREE.MathUtils.degToRad(thresholdAngle));
  const hash=p=>`${Math.round(p.x*1e4)},${Math.round(p.y*1e4)},${Math.round(p.z*1e4)}`;
  for(let i=0;i<(index?index.count:positions.count);i+=3){
    for(let j=0;j<3;j++)vertex[j].fromBufferAttribute(positions,index?index.getX(i+j):i+j);
    triangle.getNormal(normal);
    if(!Number.isFinite(normal.lengthSq())||normal.lengthSq()<.5)continue;
    const keys=vertex.map(hash);if(new Set(keys).size!==3)continue;
    for(let j=0;j<3;j++){
      const k=(j+1)%3,key=keys[j]<keys[k]?keys[j]+'|'+keys[k]:keys[k]+'|'+keys[j];
      const edge=edges.get(key);
      if(edge){edge.count++;if(edge.count===2)edge.b=normal.clone();}
      else edges.set(key,{p:vertex[j].clone(),q:vertex[k].clone(),a:normal.clone(),b:null,count:1});
    }
  }
  const points=[],normalA=[],normalB=[],always=[];
  for(const edge of edges.values()){
    const dot=edge.b?edge.a.dot(edge.b):1;
    // Suppress triangulation diagonals and welded UV/normal seams on flat faces.
    if(edge.count===2 && dot>1-1e-7)continue;
    const sharp=edge.count!==2||dot<=threshold;
    // Panels already have cleaned feature lines. Supplement only their smooth
    // silhouettes, never duplicate rims or reintroduce open CSG T-junctions.
    if(silhouettesOnly&&sharp)continue;
    points.push(...edge.p,...edge.q);
    for(let i=0;i<2;i++){normalA.push(...edge.a);normalB.push(...(edge.b||edge.a));always.push(Number(sharp));}
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  result.setAttribute('contourNormalA',new THREE.Float32BufferAttribute(normalA,3));
  result.setAttribute('contourNormalB',new THREE.Float32BufferAttribute(normalB,3));
  result.setAttribute('contourAlways',new THREE.Float32BufferAttribute(always,1));
  return result;
}

export function hardwareContourMaterial(parameters) {
  return configureContourMaterial(new THREE.LineBasicMaterial({...parameters,name:'XRayHardwareContours'}));
}

// Shader callbacks are not serialized or cloned by Three.js. Reapply them to
// prepared scenes and detached assembly materials using this persistent flag.
export function configureContourMaterial(material){
  material.userData.contourShader=true;
  material.onBeforeCompile=shader=>{
    shader.vertexShader=`attribute vec3 contourNormalA;
attribute vec3 contourNormalB;
attribute float contourAlways;
varying float vContourVisible;
`+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec3 contourView = isOrthographic ? vec3(0.0,0.0,1.0) : normalize(-mvPosition.xyz);
    float facingA = dot(normalize(normalMatrix * contourNormalA),contourView);
    float facingB = dot(normalize(normalMatrix * contourNormalB),contourView);
    vContourVisible = contourAlways > 0.5 || facingA * facingB <= 0.0 ? 1.0 : 0.0;
`);
    shader.fragmentShader='varying float vContourVisible;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(vContourVisible < 0.5) discard;
`);
  };
  material.customProgramCacheKey=()=> 'bazis_hardware_contours_v1';
  return material;
}
