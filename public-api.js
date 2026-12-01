/* Anonymous, read-only Apps Script transport. Never use for private/admin data or writes. */
(()=>{'use strict';
 const pending=new Map();
 window.klikReadJSON=function(endpoint,action,params={},options={}){
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint)||!['config','cities','points','pointsSearch','list','challenge'].includes(action))return Promise.reject(Error('invalid'));
  const url=new URL(endpoint);url.searchParams.set('action',action);Object.entries(params).forEach(([k,v])=>{if(v!==null&&v!==undefined)url.searchParams.set(k,String(v));});
  const key=url.href;if(pending.has(key))return pending.get(key);
  const timeout=options.timeoutMs||25000;
  function jsonp(){return new Promise((resolve,reject)=>{
   const bytes=new Uint8Array(options.callbackBytes||16);crypto.getRandomValues(bytes);const callback=(options.callbackPrefix||'klikDirectory_')+[...bytes].map(x=>x.toString(16).padStart(2,'0')).join(''),script=document.createElement('script'),target=new URL(url);
   target.searchParams.set('callback',callback);let done=false;
   const cancel=()=>finish(Error('cancelled'));
   const finish=(error,data)=>{if(done)return;done=true;clearTimeout(timer);options.signal?.removeEventListener('abort',cancel);script.remove();if(error){window[callback]=()=>{};setTimeout(()=>delete window[callback],300000);}else delete window[callback];error?reject(error):resolve(data);};
   const timer=setTimeout(()=>finish(Error('timeout')),timeout);if(options.signal?.aborted){cancel();return;}options.signal?.addEventListener('abort',cancel,{once:true});window[callback]=data=>finish(null,data);script.onerror=()=>finish(Error('network'));script.referrerPolicy='no-referrer';script.src=target.href;document.head.append(script);
  });}
  const task=(async()=>{
   let data;
   try{const controller=new AbortController(),cancel=()=>controller.abort(),timer=setTimeout(cancel,timeout);if(options.signal?.aborted)controller.abort();options.signal?.addEventListener('abort',cancel,{once:true});try{
    // Omit Google account cookies: public data must not depend on a signed-in account.
    const response=await fetch(url.href,{credentials:'omit',mode:'cors',redirect:'follow',cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error('network');data=await response.json();if(!data||typeof data.ok!=='boolean')throw Error('response');
   }finally{clearTimeout(timer);options.signal?.removeEventListener('abort',cancel);}}
   catch(_){if(options.signal?.aborted)throw Error('cancelled');data=await jsonp();}
   if(!data||data.ok!==true){const error=Error(data?.error||'unavailable');error.code=data?.error;throw error;}return data;
  })().finally(()=>pending.delete(key));pending.set(key,task);return task;
 };
})();
