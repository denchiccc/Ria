import {documentLabel} from './document-locale.js';
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();

// Notes are source content, never instructions. Retain each native owner even
// when two owners have equal text; a production note needs its actual address.
export function collectModelNoteRecords(root,{modules=[]}={}){
  if(!root)return [];
  const records=[],moduleFor=node=>{for(let p=node;p&&p!==root;p=p.parent){const found=modules.find(m=>m.node===p);if(found)return found;}return null;};
  const visit=node=>{
    const data=node.userData||{},text=typeof data.notes==='string'?data.notes:'',issue=typeof data.notesIssue==='string'?data.notesIssue:'';
    if(!data.hasNotes&&!text&&!issue)return;
    const module=moduleFor(node),isModel=node===root;
    records.push({key:isModel?'model':data.analysisKey??`object:${data.objectId??records.length}`,isModel,sourceId:isModel?null:data.objectId??null,ownerName:isModel?'Вся модель':clean(node.name)||'Объект модели',position:clean(data.bazisPosition),moduleNumber:module?.number||'',moduleName:clean(module?.name),text,issue});
  };
  if(typeof root.traverse==='function')root.traverse(visit);else{const walk=n=>{visit(n);for(const child of n.children||[])walk(child);};walk(root);}
  return records;
}

export function documentNoteRecords(report,{module='all'}={}){
  const notes=Array.isArray(report?.notes)?report.notes:collectModelNoteRecords(report?.root,{modules:report?.inventoryModules||report?.modules||[]});
  if(!module||module==='all')return notes;
  const selected=typeof module==='object'?module:(report.modules||[]).find(m=>m.number===module);
  if(!selected)return notes.filter(n=>n.isModel);
  const keys=new Set((selected.parts||[]).map(p=>p.node?.userData?.analysisKey).filter(Boolean));
  return notes.filter(n=>n.isModel||n.moduleNumber===selected.number&&n.moduleName===selected.name||!n.moduleNumber&&keys.has(n.key));
}

export function modelNoteOwnerLabel(note){
  return [note.isModel?documentLabel('Вся модель'):note.ownerName,note.position?documentLabel('поз. ')+note.position:'',note.moduleNumber&&note.moduleNumber!=='—'?`${note.moduleNumber} · ${note.moduleName}`:note.moduleName].filter(Boolean).join(' · ');
}
