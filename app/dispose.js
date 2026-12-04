export function disposeModel(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  for(const lod of root.displayLods?.values()||[])geometries.add(lod.geometry);
  root.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => materials.add(m)); });
  materials.forEach(m => { if (m.map) textures.add(m.map); if (m._bazisMap) textures.add(m._bazisMap); });
  textures.forEach(t => t.dispose()); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
}
