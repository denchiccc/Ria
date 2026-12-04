import * as THREE from '/vendor/three.module.js';

const imported=n=>n.userData.category==='object';
function ancestor(node,predicate){for(let n=node;n;n=n.parent)if(predicate(n))return n;return null;}
const fittingName=name=>/^(?:(?:мебельн[а-яё]*|дверн[а-яё]*)\s+)?(?:ручк[а-яё]*|ножк[а-яё]*|петл[а-яё]*|направляющ[а-яё]*|подпятник[а-яё]*|доводчик[а-яё]*|handle|knob|hinge|drawer\s+runner)(?:$|[\s\d_\-.(])/iu.test(name.trim());

// Imported is a storage format, not a furniture/environment distinction.
// An animated panel block or an explicit fitting name supplies that context.
// Never infer that a bed or socket is a fitting just because a project wrapper
// happens to also contain furniture. One imported subtree stays one object.
export function importedFittings(root,{rooms=new Set(),bounds:originalBounds}={}){
  // PRO100 carries geometry and names, without verified fitting ownership or
  // animation roles. A handle-like name must remain an ordinary imported mesh.
  if(ancestor(root,n=>n.userData.sourceFormat==='pro100'))return new Map();
  root.updateMatrixWorld(true);
  const objects=[],panels=[],result=new Map(),boxes=new Map();
  root.traverse(n=>{
    if(!n.isGroup||ancestor(n,x=>rooms.has(x)||x.userData.category==='helper'))return;
    if(imported(n)&&!ancestor(n.parent,imported))objects.push(n);
    if(n.userData.category==='part'&&n.userData.type===4002&&!ancestor(n, x=>imported(x)||x.userData.type===4001||x.userData.category==='hardware'))panels.push(n);
  });
  const bounds=n=>{if(!boxes.has(n))boxes.set(n,originalBounds?originalBounds(n):new THREE.Box3().setFromObject(n));return boxes.get(n);};
  for(const object of objects){
    const motion=ancestor(object.parent,n=>!!n.userData.animation);
    const named=ancestor(object,n=>n!==root&&(fittingName(n.name)||n.userData.type===4001||n.userData.category==='hardware'));
    if(!motion&&!named)continue;
    let candidates=[];
    for(let scope=motion||object.parent;scope&&scope!==root;scope=scope.parent){
      candidates=panels.filter(panel=>!!ancestor(panel,n=>n===scope));
      if(candidates.length)break;
    }
    if(!candidates.length&&!named)continue;
    const point=bounds(object).getCenter(new THREE.Vector3());
    const owner=candidates.reduce((best,p)=>!best||bounds(p).distanceToPoint(point)<bounds(best).distanceToPoint(point)?p:best,null);
    result.set(object,owner);
  }
  return result;
}
