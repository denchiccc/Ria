import * as THREE from '/vendor/three.module.js';

export function visibleInHierarchy(object) {
  for (let node = object; node; node = node.parent) if (!node.visible) return false;
  return true;
}

// Match complete words: e.g. a cabinet called "с фасадами" is not a facade.
const facadeName = /(?:^|[^\p{L}])(?:фасад(?:а|ы|ов)?|дверь|двери|дверца|дверцы|дверка|дверки|facades?|doors?)(?=$|[^\p{L}])/iu;
const backName = /(?:^|[^\p{L}])(?:задник(?:и|а|ов)?|зад|зс|л?хдф|л?двп|hdf|hardboard|(?:back|rear)[\s_-]+panels?)(?=$|[^\p{L}])/iu;
const rearWord = /(?:^|[^\p{L}])задн(?:яя|ие|ей|юю|их)(?=$|[^\p{L}])/iu;
const wallWord = /(?:^|[^\p{L}])стен(?:ка|ки|ку|ке|ок)(?=$|[^\p{L}])/iu;
const accessoryName = /(?:^|[^\p{L}])(?:планка|царга|цоколь|ручка|петля|крепеж|крепёж)(?=$|[^\p{L}])/iu;
const frameWord = /(?:^|[^\p{L}])(?:рамк[\p{L}]*|рамочн[\p{L}]*|frames?|framed)(?=$|[^\p{L}])/iu;
const frameContext = /(?:^|[^\p{L}])(?:ал|алюм|алюмини[\p{L}]*|al|alu|aluminium|aluminum|профил[\p{L}]*|profiles?)(?=$|[^\p{L}])/iu;
const frameAccessory = /(?:^|[^\p{L}])(?:петл[\p{L}]*|ручк[\p{L}]*|угол[\p{L}]*|соединител[\p{L}]*|уплотнител[\p{L}]*|креп[её]ж[\p{L}]*|габаритн[\p{L}]*)(?=$|[^\p{L}])/iu;
const cabinetName = /(?:^|[^\p{L}])(?:шкаф[\p{L}]*|корпус[\p{L}]*|тумб[\p{L}]*|пенал[\p{L}]*|модул[\p{L}]*|кухн[\p{L}]*|cabinets?|kitchen)(?=$|[^\p{L}])/iu;
const frameName = name => frameWord.test(name) && (frameContext.test(name)||facadeName.test(name)) && !frameAccessory.test(name) && !cabinetName.test(name);
const facadeAssemblyName = /^(?:\d+[\s._-]*)?(?:(?:алюминиев[а-яё]*|aluminium|aluminum)[\s_-]+)?(?:фасад(?:а|ы|ов)?|дверь|двери|дверца|дверцы|дверка|дверки|facades?|doors?)(?=$|[^\p{L}])/iu;

// Per-view state. Geometry and shared material instances remain untouched.
export class PanelVisibility {
  constructor(root, meshes, { includeProfiles = false } = {}) {
    this.root = root;
    this.selected = new Map();
    this.hidden = new Set();
    this.meshPanels = new Map();
    this.panelMeshes = new Map();
    this.blockMeshes = new Map();
    this.meshBlocks = new Map();
    this.meshes = meshes;
    this.highlightMaterial = new THREE.MeshBasicMaterial({ name:'PanelSelection', color:0xf4a340, transparent:true, opacity:.48, depthWrite:false, side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4 });
    for (const mesh of meshes) {
      if (!['panel','edge'].includes(mesh.userData.category)) continue;
      let panel = mesh.parent;
      while (panel && panel !== root && !(panel.userData.category === 'part' && (includeProfiles || panel.userData.type === 4002))) panel = panel.parent;
      if (!panel || panel === root) continue;
      this.meshPanels.set(mesh,panel);
      if (!this.panelMeshes.has(panel)) this.panelMeshes.set(panel,[]);
      if (mesh.userData.category === 'panel') this.panelMeshes.get(panel).push(mesh);
    }
    // Source containers only; never offer generated geometry groups or the
    // internal construction of an imported object / compound fitting.
    const blocks = [];
    root.traverse(node => {
      if (node === root || !node.isGroup || ![1002,1005].includes(node.userData.type)) return;
      for (let p=node;p&&p!==root;p=p.parent) {
        if (p.userData.type===4001 || ['hardware','object','helper'].includes(p.userData.category)) return;
      }
      blocks.push(node); this.blockMeshes.set(node,[]);
    });
    for (const mesh of meshes) {
      if (!['panel','edge','hardware','object'].includes(mesh.userData.category)) continue;
      for (let p=mesh.parent;p&&p!==root;p=p.parent) if (this.blockMeshes.has(p)) {
        this.blockMeshes.get(p).push(mesh);
        if (!this.meshBlocks.has(mesh)) this.meshBlocks.set(mesh,p);
      }
    }
    this.blocks = blocks.filter(node => {
      if (this.blockMeshes.get(node).length) return true;
      this.blockMeshes.delete(node); return false;
    }).map(node => {
      const names=[];
      for(let p=node;p&&p!==root;p=p.parent) if(this.blockMeshes.has(p)) names.unshift(p.name||'Без названия');
      return {node,path:names.join(' / ')};
    });
    // Frame facades are source assemblies, not just panels named "Фасад".
    // Preserve that boundary so glass, infill, joints and outlines hide together.
    this.frameParts = new Set([...this.panelMeshes].filter(([part,items]) => frameName(part.name||'') || items.some(mesh =>
      (Array.isArray(mesh.material)?mesh.material:[mesh.material]).some(m=>frameName(m?.userData.bazisMaterial||''))
    )).map(([part])=>part));
    this.frameFacades = new Set(this.blocks.filter(({node}) => {
      const items=this.blockMeshes.get(node);
      if(frameName(node.name||''))return items.some(mesh=>this.meshPanels.has(mesh));
      // A generic facade block may own separately named profiles and filling.
      // Never promote a frame to its surrounding cabinet or animated drawer.
      return facadeAssemblyName.test((node.name||'').trim()) && !cabinetName.test(node.name) && !frameAccessory.test(node.name)
        && items.some(mesh=>this.frameParts.has(this.meshPanels.get(mesh))&&this.meshBlocks.get(mesh)===node);
    }).map(({node})=>node));
  }
  pick(raycaster, {blocks = false} = {}) {
    this.root.updateWorldMatrix(true,true);
    // In block mode even loose geometry occludes blocks behind it.
    const candidates = (blocks ? this.meshes : [...this.meshPanels.keys()]).filter(visibleInHierarchy);
    const hit = raycaster.intersectObjects(candidates,false)[0];
    return hit ? (blocks ? this.meshBlocks : this.meshPanels).get(hit.object) || null : null;
  }
  toggle(panel) {
    const meshes = this.blockMeshes.get(panel) || this.panelMeshes.get(panel);
    if (!meshes || !visibleInHierarchy(panel) || !meshes.some(visibleInHierarchy)) return false;
    if (this.selected.has(panel)) {
      this.selected.get(panel).forEach(o => o.removeFromParent()); this.selected.delete(panel);
    } else {
      // Parent and child cannot both count as separate selected items.
      const contains=(parent,child)=>{for(let p=child;p;p=p.parent)if(p===parent)return true;return false;};
      for(const [node,overlays] of this.selected) if(contains(panel,node)||contains(node,panel)) {
        overlays.forEach(o=>o.removeFromParent());this.selected.delete(node);
      }
      const overlays = meshes.filter(visibleInHierarchy).map(mesh => {
        const overlay = new THREE.Mesh(mesh.geometry,this.highlightMaterial);
        overlay.userData.category = 'selection-highlight'; overlay.renderOrder = 5;
        overlay.raycast = () => {}; mesh.add(overlay); return overlay;
      });
      this.selected.set(panel,overlays);
    }
    return true;
  }
  clearSelection() {
    for (const overlays of this.selected.values()) overlays.forEach(o => o.removeFromParent());
    this.selected.clear();
  }
  namedPanels(kind, {maxThickness = 5, excluded = new Set()} = {}) {
    if (!['facades','backs'].includes(kind)) return [];
    if (kind === 'backs' && (!Number.isFinite(maxThickness) || maxThickness <= 0)) return [];
    const allowed = panel => {
      for (let node = panel; node && node !== this.root; node = node.parent) {
        if (excluded.has(node) || node.userData.type===4001 || ['object','hardware','helper'].includes(node.userData.category)) return false;
      }
      return true;
    };
    const frames=kind==='facades'?new Set([...this.frameFacades].filter(allowed)):new Set();
    const insideFrame=panel=>{for(let node=panel.parent;node&&node!==this.root;node=node.parent)if(frames.has(node))return true;return false;};
    const panels=[...this.panelMeshes.keys()].filter(panel => {
      if(!allowed(panel)||insideFrame(panel))return false;
      if(kind==='facades'&&this.frameParts.has(panel))return true;
      if (panel.userData.type !== 4002) return false;
      const name = panel.name || '';
      if (accessoryName.test(name)) return false;
      if (kind === 'facades') return facadeName.test(name);
      // Source thickness is in the panel's own coordinates, regardless of pose.
      // Missing dimensions must not turn an unknown panel into a thin back.
      const thickness = (panel.userData.drawing ?? panel.userData.partSummary)?.dimensions?.[2];
      return Number.isFinite(thickness) && thickness > 0 && thickness <= maxThickness + 1e-6
        && (backName.test(name) || (rearWord.test(name) && wallWord.test(name)));
    });
    return [...panels,...[...frames].filter(node=>!insideFrame(node))];
  }
  hidePanels(panels) {
    return this.hideObjects([...panels].filter(panel=>this.panelMeshes.has(panel)||this.blockMeshes.has(panel)));
  }
  hideObjects(objects) {
    let count = 0;
    for (const node of objects) {
      if (!visibleInHierarchy(node)) continue;
      node.visible = false; this.hidden.add(node); count++;
    }
    this.clearSelection();
    return count;
  }
  hideSelected() {
    return this.hidePanels(this.selected.keys());
  }
  showHidden() {
    this.clearSelection();
    for (const panel of this.hidden) panel.visible = true;
    this.hidden.clear();
  }
  dispose() {
    this.clearSelection(); this.highlightMaterial.dispose(); this.meshPanels.clear(); this.panelMeshes.clear(); this.blockMeshes.clear(); this.meshBlocks.clear(); this.frameParts.clear(); this.frameFacades.clear(); this.blocks=[]; this.meshes=[]; this.hidden.clear();
  }
}
