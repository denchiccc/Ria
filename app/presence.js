import {presencePage} from './presence-pages.js';

// Ephemeral tab IDs; no browser storage or visit history. The server retains
// only the latest activity time for a signed-in account.
export function startPresence(win,doc){
  if(!win.crypto?.getRandomValues||!presencePage(win.location,doc))return ()=>{};
  const id=Array.from(win.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  let sequence=0,lastSent=0,lastPage=null,pending=false,stopped=false,leaving=false;
  async function send(visible=doc.visibilityState==='visible',force=false){
    const page=presencePage(win.location,doc);
    if(stopped||!page||(!force&&(leaving||pending||!visible||Date.now()-lastSent<3000&&page===lastPage)))return;
    lastSent=Date.now();lastPage=page;
    const controller=new AbortController();
    const timeout=win.setTimeout(()=>controller.abort(),10000);
    if(!force)pending=true;
    try{
      await win.fetch('/api/presence',{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:force,
        headers:{'Content-Type':'application/json','X-Requested-With':'BazisView'},
        body:JSON.stringify({id,sequence:++sequence,page,visible}),signal:controller.signal});
    }catch{/* Presence must never interrupt opening or using a model. */}
    finally{win.clearTimeout(timeout);if(!force)pending=false;}
  }
  const visibility=()=>{leaving=false;void send(doc.visibilityState==='visible',true);};
  const hide=()=>{leaving=true;void send(false,true);};
  const show=()=>{leaving=false;void send(doc.visibilityState==='visible',true);};
  const changed=()=>void send();
  doc.addEventListener('visibilitychange',visibility);
  win.addEventListener('pagehide',hide);win.addEventListener('pageshow',show);
  win.addEventListener('hashchange',changed);win.addEventListener('focus',changed);
  win.addEventListener('mebelview:page',changed);
  const timer=win.setInterval(changed,30000);changed();
  return ()=>{
    void send(false,true);stopped=true;win.clearInterval(timer);
    doc.removeEventListener('visibilitychange',visibility);
    win.removeEventListener('pagehide',hide);win.removeEventListener('pageshow',show);
    win.removeEventListener('hashchange',changed);win.removeEventListener('focus',changed);
    win.removeEventListener('mebelview:page',changed);
  };
}
if(typeof window!=='undefined'&&typeof document!=='undefined')startPresence(window,document);
