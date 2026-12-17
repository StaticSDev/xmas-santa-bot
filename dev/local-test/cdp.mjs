const base='http://127.0.0.1:9333';
const action=process.argv[2];
const list=await (await fetch(base+'/json/list')).json();
const page=list.find(p=>p.type==='page');
const ws=new WebSocket(page.webSocketDebuggerUrl);
let id=0; const pending=new Map();
ws.onmessage=ev=>{const m=JSON.parse(ev.data); if(m.id&&pending.has(m.id)){pending.get(m.id)(m); pending.delete(m.id);}};
await new Promise(r=>ws.onopen=r);
const send=(method,params={})=>new Promise(res=>{const i=++id; pending.set(i,res); ws.send(JSON.stringify({id:i,method,params}));});
const evaluate=async(expression)=>{const e=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}); if(e.result&&e.result.exceptionDetails) return {exception:e.result.exceptionDetails}; return e.result?.result?.value ?? e;};
if(action==='nav'){
  await send('Page.enable');
  await send('Page.navigate',{url:process.argv[3]});
  await new Promise(r=>setTimeout(r,+(process.argv[4]||500)));
  const v=await evaluate(process.argv[5]||'document.title');
  console.log(typeof v==='string'?v:JSON.stringify(v,null,2));
} else {
  const v=await evaluate(process.argv[3]);
  console.log(typeof v==='string'?v:JSON.stringify(v,null,2));
}
ws.close(); process.exit(0);
