(function(){
  let vt = performance.now(); let cbs = []; window.__frames=0; window.__errs=[]; window.__paused=false;
  window.requestAnimationFrame = cb => { cbs.push(cb); return cbs.length; }; window.cancelAnimationFrame=()=>{};
  const mc = new MessageChannel();
  mc.port1.onmessage = () => {
    if(!window.__paused){ for(let i=0;i<60;i++){ if(!cbs.length) break; const arr=cbs; cbs=[]; vt+=33.333; window.__frames++;
      for(const cb of arr){ try{ cb(vt); }catch(e){ window.__errs.push(String(e&&e.stack||e)); } } } }
    mc.port2.postMessage(0);
  };
  mc.port2.postMessage(0);
})();
