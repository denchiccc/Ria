import {visibleInHierarchy} from './panel-visibility.js';
import {isDrawingFloor} from './room-names.js';

const bodyCategories = new Set(['panel','edge','object']);
const folder = name => ({name,children:[],node:null,hasGeometry:true});

function isPartSurface(mesh) {
  if(!mesh.isMesh)return false;
  if(bodyCategories.has(mesh.userData.category))return true;
  // BAZIS renders solids of revolution with a hardware mesh even for an authored part.
  const owner=mesh.parent?.userData;
  return mesh.userData.category==='hardware'&&owner?.type===2002&&owner.category==='part';
}

function excludedFromTree(node,fittings) {
  const {category,type,geometryStatus,jointScheme} = node.userData;
  return category==='helper' || category==='dimension' || geometryStatus==='drilling'
    || jointScheme===true || type===3001 || type===4001 || category==='hardware' || fittings.has(node);
}

function organize(records) {
  // Only authored panel paths supply extra section folders.
  const paths = new Map(records.map(record=>[record,record.node.userData.type===4002
    ? record.name.split(/\s+\/\s+/u).map(s=>s.trim()).filter(Boolean) : [record.name]]));
  const plainGroups = new Map();
  for (const record of records) if (paths.get(record).length<=1&&record.node.userData.category==='group') {
    plainGroups.set(record.name,plainGroups.has(record.name)?null:record);
  }
  const result = [];
  for (const record of records) {
    const names = paths.get(record);
    if (names.length>1) {
      let siblings = result;
      for (const [index,name] of names.slice(0,-1).entries()) {
        let branch = siblings.find(item=>!item.node&&item.name===name);
        if (!branch) {
          branch = index===0 ? plainGroups.get(name) : null;
          if (!branch) siblings.push(branch=folder(name));
        }
        siblings=branch.children;
      }
      record.label=names.at(-1);
      siblings.push(record);
    } else result.push(record);
  }
  return result;
}

export function modelTreeEntries(root,fittings=new Map()) {
  function visit(node) {
    if (!node.isGroup || excludedFromTree(node,fittings)) return null;
    const children = node.children.map(visit).filter(Boolean);
    const hasGeometry = children.length>0 || node.children.some(isPartSurface);
    if (!hasGeometry) return null;
    const name = node.name || (node.userData.category==='group' ? 'Группа без названия' : 'Деталь без названия');
    return {node,name,hasGeometry,children:organize(children)};
  }
  return organize(root.children.map(node=>visit(node)).filter(Boolean));
}

export function treeTargets(record) {
  if (record.targets) return record.targets;
  const targets = new Set(record.children.flatMap(treeTargets));
  if (record.node) targets.add(record.node);
  return record.targets = [...targets].filter(node=>{
    for (let parent=node.parent;parent;parent=parent.parent) if (targets.has(parent)) return false;
    return true;
  });
}

function button(className,label,handler) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  element.textContent = label;
  element.onclick = handler;
  return element;
}

export class ModelTree {
  constructor(host,{select,toggle}) {
    this.host = host;
    this.select = select;
    this.toggle = toggle;
    this.rows = new Map();
    this.byNode = new Map();
    this.meshNodes = new Map();
    this.media = matchMedia('(min-width: 768px) and (min-height: 600px), (min-width: 768px) and (hover: hover) and (pointer: fine)');
    this.list = document.createElement('ul');
    this.list.className = 'model-tree-list';
    this.list.id = 'model-tree-list';
    this.heading = button('model-tree-heading','Структура модели',() => {
      this.list.hidden = !this.list.hidden;
      this.heading.setAttribute('aria-expanded',String(!this.list.hidden));
      if (!this.list.hidden) this.revealSelection();
    });
    this.heading.setAttribute('aria-controls',this.list.id);
    this.heading.setAttribute('aria-expanded','true');
    this.host.append(this.heading,this.list);
    this.media.addEventListener('change',() => this.mount());
    this.reset();
  }

  reset() {
    this.visibility = null;
    this.records = [];
    this.selected = null;
    this.byNode.clear();
    this.meshNodes.clear();
    this.mount();
  }

  setModel(visibility,fittings=new Map()) {
    this.reset();
    this.visibility = visibility;
    this.records = modelTreeEntries(visibility.root,fittings);
    const index = (records,parent) => {
      for (const record of records) {
        record.parent=parent;
        if (record.node) this.byNode.set(record.node,record);
        index(record.children,record);
      }
    };
    index(this.records,null);
    for (const mesh of visibility.meshes) {
      if (!isPartSurface(mesh)) continue;
      for (let node=mesh.parent;node && node!==visibility.root;node=node.parent) {
        if (excludedFromTree(node,fittings)) break;
        if (!this.byNode.has(node)) continue;
        if (!isDrawingFloor(node)) this.meshNodes.set(mesh,node);
        break;
      }
    }
    this.mount();
  }

  mount() {
    this.rows.clear();
    this.list.replaceChildren();
    this.host.hidden = !this.media.matches || !this.records.length;
    if (this.host.hidden) return;
    this.append(this.list,this.records);
    this.revealSelection();
  }

  pick(raycaster) {
    if (!this.visibility) return null;
    this.visibility.root.updateWorldMatrix(true,true);
    const candidates = [...this.meshNodes.keys()].filter(visibleInHierarchy);
    const hit = raycaster.intersectObjects(candidates,false)[0];
    return hit ? this.meshNodes.get(hit.object) : null;
  }

  setSelection(node,branch=null) {
    this.selected = branch || this.byNode.get(node) || null;
    this.revealSelection();
  }

  selectionTargets(node,branch) {
    const record = branch || this.byNode.get(node);
    return record ? treeTargets(record) : node ? [node] : [];
  }

  revealSelection() {
    if (this.host.hidden || this.list.hidden) return;
    const parents = [];
    for (let record=this.selected?.parent;record;record=record.parent) parents.unshift(record);
    for (const record of parents) this.expand(record,true);
    this.refresh();
    const row = this.rows.get(this.selected)?.row;
    if (!row) return;
    const visible = this.list.getBoundingClientRect(), bounds = row.getBoundingClientRect();
    if (bounds.top<visible.top) this.list.scrollTop+=bounds.top-visible.top;
    if (bounds.bottom>visible.bottom) this.list.scrollTop+=bounds.bottom-visible.bottom;
  }

  expand(record,open) {
    const {nested,disclosure} = this.rows.get(record);
    if (open&&!nested.childElementCount) this.append(nested,record.children);
    nested.hidden = !open;
    disclosure.textContent = open ? '▾' : '▸';
    disclosure.setAttribute('aria-expanded',String(open));
  }

  append(list,records) {
    for (const record of records) {
      const {name,children} = record;
      const label = record.label || name;
      const li = document.createElement('li');
      const row = document.createElement('div');
      row.className = 'model-tree-row';
      const title = button('model-tree-name',label,() => this.select(record));
      title.title = name;
      const eye = button('model-tree-eye','',() => this.toggle(treeTargets(record)));
      eye.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/><path class="model-tree-eye-slash" d="m3 3 18 18"/></svg>';
      let nested,disclosure;
      if (children.length) {
        nested = document.createElement('ul');
        nested.hidden = true;
        disclosure = button('model-tree-expand','▸',() => {
          this.expand(record,nested.hidden);
          this.refresh();
        });
        disclosure.setAttribute('aria-label','Состав блока «'+label+'»');
        disclosure.setAttribute('aria-expanded','false');
        row.append(disclosure);
      }
      row.append(title,eye);
      li.append(row);
      if (nested) li.append(nested);
      list.append(li);
      this.rows.set(record,{row,title,eye,nested,disclosure,targets:treeTargets(record)});
    }
  }

  refresh() {
    if (this.host.hidden || this.list.hidden) return;
    for (const [record,controls] of this.rows) {
      const visible = controls.targets.some(visibleInHierarchy);
      const restorable = controls.targets.some(node=>this.visibility.hidden.has(node)&&visibleInHierarchy(node.parent));
      const selected = this.selected===record;
      const state = (visible ? 'visible' : restorable ? 'hidden' : 'inherited')+(selected ? ' selected' : '');
      if (controls.row.dataset.state===state) continue;
      controls.row.dataset.state=state;
      controls.title.disabled=!visible || !record.hasGeometry;
      controls.title.setAttribute('aria-pressed',String(selected));
      controls.eye.disabled=!record.hasGeometry || (!visible&&!restorable);
      const action = visible ? 'Скрыть' : 'Показать';
      const label = controls.eye.disabled ? 'Элемент скрыт вместе с группой или окружением' : action+' «'+(record.label||record.name)+'»';
      controls.eye.title=label;
      controls.eye.setAttribute('aria-label',label);
    }
  }
}
