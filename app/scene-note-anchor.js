import {Vector3} from '/vendor/three.module.js';
import {surfaceDistance} from './surface-distance.js';

const positiveInteger = value => Number.isSafeInteger(value) && value>0;
const identityKey = ({objectId,objectType}) => positiveInteger(objectId)&&positiveInteger(objectType)
  ? `${objectType}:${objectId}` : null;
const nodeIdentity = ({userData:{objectId,type:objectType}}) => ({objectId,objectType});
const surfaceTolerance = .35; // millimetres; a stored ray hit may differ by floating-point roundoff.

export class SceneNoteAnchors {
  constructor(root,meshes) {
    this.paths = new Map();
    this.identities = new Map();
    this.owners = new Map();
    this.surfaces = new Map();
    root.traverse(node => {
      if (!node.isGroup || typeof node.userData.analysisKey!=='string') return;
      this.paths.set(node.userData.analysisKey,node);
      const key = identityKey(nodeIdentity(node));
      if (key) this.identities.set(key,this.identities.has(key) ? null : node);
    });
    for (const mesh of meshes) {
      let node = mesh.parent;
      while (node && this.paths.get(node.userData.analysisKey)!==node) node=node.parent;
      if (!node) continue;
      this.owners.set(mesh,node);
      const surfaces = this.surfaces.get(node) || [];
      surfaces.push(mesh);
      this.surfaces.set(node,surfaces);
    }
  }

  anchor(node,point) {
    const result = {node:node.userData.analysisKey,point};
    const identity = nodeIdentity(node), key = identityKey(identity);
    return key && this.identities.get(key)===node ? {...result,...identity} : result;
  }

  fromHit(hit) {
    const node = this.owners.get(hit.object);
    return node ? this.anchor(node,node.worldToLocal(hit.point.clone()).toArray()) : null;
  }

  resolve(note,revision) {
    const saved = note.anchor;
    if (!saved) return null;
    const current = note.revision===revision;
    const key = identityKey(saved);
    const atPath = this.paths.get(saved.node);
    const node = current && (!key || atPath && identityKey(nodeIdentity(atPath))===key)
      ? atPath : key ? this.identities.get(key) : atPath;
    if (!node) return null;
    if (!current || node!==atPath) {
      node.updateWorldMatrix(true,true);
      const point = node.localToWorld(new Vector3().fromArray(saved.point));
      if (!this.surfaces.get(node)?.some(mesh=>surfaceDistance(mesh,point,surfaceTolerance)<surfaceTolerance)) return null;
    }
    // Older notes only saved the tree path. A surface match can be shown for
    // review, but the user confirms the point before saving its new identity.
    return {node,anchor:this.anchor(node,saved.point),review:!current&&!key};
  }
}
