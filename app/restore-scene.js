import {ObjectLoader,BufferGeometry,BufferAttribute,Sphere,Vector3} from '/vendor/three.module.js';
import {configureContourMaterial} from './hardware-contours.js';

// The binary transport already owns correctly typed buffers. ObjectLoader's
// regular JSON path would allocate a second copy for every attribute.
export function restoreScene(data){
  const loader=new ObjectLoader(),regular=loader.parseGeometries.bind(loader);let geometries;
  loader.parseGeometries=(list,shapes)=>{
    geometries={};
    for(const json of list||[]){
      const attrs=json.data?.attributes;
      if(json.type!=='BufferGeometry'||!attrs||!Object.values(attrs).every(a=>ArrayBuffer.isView(a.array))){Object.assign(geometries,regular([json],shapes));continue;}
      const g=new BufferGeometry();g.uuid=json.uuid;g.name=json.name||'';g.userData=json.userData||{};
      const attribute=a=>{const b=new BufferAttribute(a.array,a.itemSize||1,a.normalized||false);if(a.name)b.name=a.name;if(a.usage)b.setUsage(a.usage);if(a.gpuType)b.gpuType=a.gpuType;return b;};
      if(json.data.index)g.setIndex(attribute(json.data.index));
      for(const [name,a]of Object.entries(attrs))g.setAttribute(name,attribute(a));
      for(const [name,values]of Object.entries(json.data.morphAttributes||{}))g.morphAttributes[name]=values.map(attribute);
      g.morphTargetsRelative=!!json.data.morphTargetsRelative;
      for(const group of json.data.groups||[])g.addGroup(group.start,group.count,group.materialIndex);
      if(json.data.boundingSphere)g.boundingSphere=new Sphere(new Vector3().fromArray(json.data.boundingSphere.center),json.data.boundingSphere.radius);
      geometries[g.uuid]=g;
    }
    return geometries;
  };
  const root=loader.parse(data.scene);
  const contourMaterials=new Set();
  root.traverse(o=>{if(o.isLine&&o.material.userData.contourShader)contourMaterials.add(o.material);});
  contourMaterials.forEach(configureContourMaterial);
  root.displayLods=new Map(Object.entries(data.displayLods||{}).map(([id,lod])=>[geometries[id],{geometry:geometries[lod.id],error:lod.error}]).filter(([g,lod])=>g&&lod.geometry));
  return root;
}
