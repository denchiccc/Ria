import * as THREE from '/vendor/three.module.js';

// All panels share two draw calls (filled faces and outlines), including on
// mobile. No scene tree, pickable production parts or material library needed.
export function makePanelPreview({boxes}={}){
  if(!Array.isArray(boxes)||!boxes.length||boxes.length>2048)return null;
  if(!boxes.every(box=>Array.isArray(box)&&box.length===10&&box.every(Number.isFinite)&&
    box.slice(7).every(n=>n>0&&n<=100000)))return null;
  const box=new THREE.BoxGeometry(1,1,1),edges=new THREE.EdgesGeometry(box);
  const positions=[],indices=[],lines=[];
  const point=new THREE.Vector3(),matrix=new THREE.Matrix4(),center=new THREE.Vector3(),rotation=new THREE.Quaternion(),size=new THREE.Vector3();
  const append=(source,destination)=>{
    for(let i=0;i<source.count;i++){
      point.fromBufferAttribute(source,i).applyMatrix4(matrix);
      destination.push(point.x,point.y,point.z);
    }
  };
  for(const panel of boxes){
    matrix.compose(center.fromArray(panel),rotation.fromArray(panel,3).normalize(),size.fromArray(panel,7));
    const first=positions.length/3;
    append(box.attributes.position,positions);
    for(const index of box.index.array)indices.push(first+index);
    append(edges.attributes.position,lines);
  }
  box.dispose();edges.dispose();
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();
  const bounds=geometry.boundingBox;
  if(![...bounds.min,...bounds.max].every(Number.isFinite)||Math.max(...bounds.getSize(size))>100000){geometry.dispose();return null;}
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0xe2dfd7,roughness:.95,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
  const outlines=new THREE.BufferGeometry();
  outlines.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  mesh.add(new THREE.LineSegments(outlines,new THREE.LineBasicMaterial({color:0x586257})));
  return {root:mesh,bounds,size:size.clone()};
}
