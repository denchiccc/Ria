export class AssemblySheetSelection{
  constructor(){
    this.sessions=new Map();
    this.localSessions=new WeakMap();
    this.fileKeys=new WeakMap();
  }

  keys(file){
    if(!file)return null;
    if(!this.fileKeys.has(file)){
      const seen=new Map();
      this.fileKeys.set(file,file.pages.some(page=>page.assemblyEditScope)?file.pages.map(page=>{
        const identity=page.assemblyEditScope??JSON.stringify([page.section,page.moduleNumber,page.title]);
        const occurrence=seen.get(identity)??0;
        seen.set(identity,occurrence+1);
        return JSON.stringify([identity,occurrence]);
      }):null);
    }
    return this.fileKeys.get(file);
  }

  exclusions(scope){
    if(!scope)return new Set();
    const persistent=typeof scope==='string',sessions=persistent?this.sessions:this.localSessions;
    if(!sessions.has(scope)){
      let saved;
      if(persistent)try{saved=JSON.parse(localStorage.getItem(scope));}catch{}
      sessions.set(scope,new Set(Array.isArray(saved)?saved.filter(key=>typeof key==='string'):[]));
    }
    return sessions.get(scope);
  }

  flags(file,scope){
    const keys=this.keys(file);
    if(!keys)return null;
    const excluded=this.exclusions(scope);
    return keys.map(key=>!excluded.has(key));
  }

  pages(file,scope){
    const flags=this.flags(file,scope);
    return flags?file.pages.filter((_,index)=>flags[index]):file.pages;
  }

  setIncluded(file,scope,index,included){
    const keys=this.keys(file);
    if(!keys||index!==null&&!keys[index])return false;
    const excluded=this.exclusions(scope);
    for(const key of index===null?keys:[keys[index]]){
      if(included)excluded.delete(key);
      else excluded.add(key);
    }
    if(typeof scope==='string')try{
      if(excluded.size)localStorage.setItem(scope,JSON.stringify([...excluded]));
      else localStorage.removeItem(scope);
    }catch{}
    return true;
  }
}
