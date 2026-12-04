// Exclude findings, never geometry: hidden materials still support fittings and
// close rear openings. A collision involving an excluded panel is hidden whole.
export function filterAnalysisMaterials(issues,excluded){
  return issues.filter(issue=>!(issue.materialKeys||[]).some(key=>excluded.has(key)));
}
export function loadMaterialExclusions(storage,key){
  try{const values=JSON.parse(storage.getItem(key)||'[]');return new Set(Array.isArray(values)?values.filter(v=>typeof v==='string').slice(0,2000):[]);}catch{return new Set();}
}
