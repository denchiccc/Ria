import * as THREE from '/vendor/three.module.js';
import {hardwareContourMaterial} from './hardware-contours.js';
import {visibleInHierarchy} from './panel-visibility.js';

// A separate scene keeps selection out of exports, bounds, picking and x-ray.
export class LabelHighlight {
  constructor({categories=['panel'],showHidden=false}={}) {
    this.scene = new THREE.Scene(); this.entries = [];
    this.categories = new Set(categories);
    this.showHidden = showHidden;
    this.fill = new THREE.MeshBasicMaterial({color:0xf5a623, transparent:true, opacity:.42, depthTest:false, depthWrite:false, side:THREE.DoubleSide});
    const style={color:0x8e4d00,depthTest:false,depthWrite:false};
    this.line=new THREE.LineBasicMaterial(style);
    this.contour=hardwareContourMaterial(style);
  }
  select(parts) {
    this.clear();
    for (const part of parts) part.traverse(source=>{
      if (!source.isMesh || !this.categories.has(source.userData.category)) return;
      const mesh = new THREE.Mesh(source.geometry, this.fill);
      // Use the same cleaned contours as the viewer. Deriving edges again
      // from the triangulated panel exposes seams left by cuts and holes.
      const outlines=source.children.filter(line=>line.isLineSegments&&line.userData.category==='outline');
      const edges=outlines.map(outline=>{
        const material=outline.geometry.getAttribute('contourAlways')?this.contour:this.line;
        const edge=new THREE.LineSegments(outline.geometry,material);
        edge.matrixAutoUpdate=false;edge.renderOrder=2;
        return {outline,edge};
      });
      mesh.matrixAutoUpdate=false;mesh.renderOrder=1;
      this.scene.add(mesh,...edges.map(({edge})=>edge));
      this.entries.push({source,mesh,edges});
    });
  }
  render(renderer, camera) {
    if (!this.entries.length) return;
    for (const {source,mesh,edges} of this.entries) {
      mesh.visible=this.showHidden||visibleInHierarchy(source);
      for (const {edge} of edges) edge.visible=mesh.visible;
      if (!mesh.visible) continue;
      source.updateWorldMatrix(true,false);
      mesh.matrix.copy(source.matrixWorld);mesh.matrixWorldNeedsUpdate=true;
      for(const {outline,edge} of edges){
        outline.updateWorldMatrix(false,false);
        edge.matrix.copy(outline.matrixWorld);edge.matrixWorldNeedsUpdate=true;
      }
    }
    const autoClear = renderer.autoClear;
    try { renderer.autoClear=false; renderer.render(this.scene,camera); }
    finally { renderer.autoClear=autoClear; }
  }
  clear() { this.entries=[]; this.scene.clear(); }
  dispose() { this.clear(); this.fill.dispose(); this.line.dispose(); this.contour.dispose(); }
}
