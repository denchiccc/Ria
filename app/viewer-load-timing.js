// Measure through the point where the controls can use the scene. The exact
// geometry is ready before optional high-resolution texture images arrive.
export function viewerLoadTiming(entry, started=performance.now()){
  let firstMs=null, fullMs=null, sent=false, preparing=false, source='pending';
  const elapsed=()=>Math.round(Math.max(0,performance.now()-started));
  function interactive(){
    if(firstMs!==null)return;
    firstMs=elapsed();
    performance.mark('mebelview:first-interactive');
  }
  function finish(){
    if(sent || firstMs===null)return;
    sent=true;
    if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
    const device=matchMedia('(pointer: coarse)').matches?'touch':'desktop';
    void fetch('/api/viewer-performance',{method:'POST',keepalive:true,credentials:'same-origin',
      headers:{'Content-Type':'application/json','X-Requested-With':'BazisView'},
      body:JSON.stringify({entry,device,preparing,source,firstMs,fullMs})}).catch(()=>{});
  }
  return {interactive,finish,building(){preparing=true;},complete(resolvedSource){
    interactive();
    source=resolvedSource;
    fullMs=elapsed();
    performance.mark('mebelview:full-model');
    finish();
  }};
}
