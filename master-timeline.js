/* Material 12: one frame scheduler, one eased scroll source; no global RAF patch. */
(()=>{'use strict';
 const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 let pending=new Map(),batch=null,nextId=1,raf=0,last=0,initialized=false;
 let raw=0,progress=0,max=0,velocity=0,direction=1,number=0,dt=0;
 const state={raw:0,progress:0,max:0,velocity:0,direction:1,zone:1,zoneProgress:0,frame:0,deltaTime:0,reduced:false};
 function measure(){max=Math.max(0,root.scrollHeight-innerHeight);raw=max?clamp(scrollY/max):0;}
 function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);}
 function request(cb){const id=nextId++;pending.set(id,cb);wake();return id;}
 function cancel(id){pending.delete(id);if(batch)batch.delete(id);}
 function tick(now){raf=0;if(document.hidden)return;measure();dt=Math.min(.05,Math.max(.001,(now-(last||now-16))/1000));last=now;
  const old=progress,still=reduce.matches;progress=!initialized||still?raw:progress+(raw-progress)*(1-Math.exp(-dt*7));initialized=true;
  if(Math.abs(raw-progress)<.00001)progress=raw;
  velocity=(progress-old)/dt;if(Math.abs(velocity)>.00001)direction=velocity>0?1:-1;
  const pos=progress*6;Object.assign(state,{raw,progress,max,velocity,direction,zone:Math.min(7,Math.floor(pos+1e-8)+1),zoneProgress:pos>=6?1:pos-Math.floor(pos),frame:++number,deltaTime:dt,reduced:still});
  root.style.setProperty('--progress',String(progress));root.dataset.masterTimeline='ready';root.dataset.timelineZone=String(state.zone);
  // Wake scroll-dependent consumers until the shared easing reaches its exact endpoint.
  if(progress!==old||number===1)document.dispatchEvent(new Event('gbr:timeline'));
  batch=pending;pending=new Map();for(const [id,cb] of batch){batch.delete(id);try{cb(now)}catch(error){console.error('Guánico animation callback failed',error);}}batch=null;
  if(pending.size||Math.abs(raw-progress)>.00001)wake();
 }
 // Actual visibility uses the physical viewport; decorative local motion uses the eased scroll coordinate.
 function local(rect){const offset=(state.raw-state.progress)*state.max;return {top:rect.top+offset,bottom:rect.bottom+offset,height:rect.height};}
 function change(){measure();wake();}
 addEventListener('scroll',change,{passive:true});addEventListener('resize',change,{passive:true});reduce.addEventListener('change',change);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0;}else{last=0;change();}});
 globalThis.GBRTimeline=Object.freeze({request,cancel,local,get state(){return {...state};}});change();
})();
