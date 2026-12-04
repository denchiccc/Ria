import {cuttingPartKey,cuttingPartNumber} from './document-cutting-data.js';

// A scoped document has new Three.js nodes. Resolve the physical panels in
// the full model before labelling a view: BAZIS can repeat both object IDs
// and position strings, and an unnumbered panel uses its full-project label.
export function applyClassicPanelPositions(report,module,model){
  const source=report.locatorSource;
  const originalNodes=new Map(),originalInstances=new Map();
  for(const part of source?.report?.parts??[]){
    originalNodes.set(part.node,part);
    if(part.node?.userData.analysisKey==null)continue;
    const key=cuttingPartKey(part);
    originalInstances.set(key,originalInstances.has(key)?null:part);
  }
  const labels=new Map(),aliases=new Map();
  for(const part of module.parts){
    const original=originalNodes.get(source?.sceneNodes?.get(part.node))??
      (part.node?.userData.analysisKey!=null?originalInstances.get(cuttingPartKey(part)):null);
    const position=cuttingPartNumber(original??part);
    if(!position)continue;
    if(part.node)labels.set(part.node.id,position);
    aliases.set(part.inventoryKey??part.number,[position]);
  }
  for(const marker of model.markers){
    if(labels.has(marker.partNodeId))marker.label=labels.get(marker.partNodeId);
  }
  return aliases;
}
