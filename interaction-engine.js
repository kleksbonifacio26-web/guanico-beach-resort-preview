/* Material 13: one magnet controller, using the approved master scheduler. */
(()=>{'use strict';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(pointer:fine) and (hover:hover)');
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const magnets=[...document.querySelectorAll('.gbr-kinetic-cta,.gbr-nav__book,.gbr-gallery__controls button,.gbr-film__launcher')].map(el=>({el,x:0,y:0,tx:0,ty:0}));
 let frame=0,last=0;
 function queue(){if(!frame&&!document.hidden)frame=GBRTimeline.request(draw)}
 function reset(m){m.tx=m.ty=0;queue()}
 for(const m of magnets){m.el.dataset.magnetic='true';m.el.addEventListener('pointermove',e=>{if(reduce.matches||!fine.matches||e.pointerType==='touch')return;const r=m.el.getBoundingClientRect();const compact=r.width<65;m.tx=clamp((e.clientX-r.left-r.width/2+m.x)*.18,compact?-3:-7,compact?3:7);m.ty=clamp((e.clientY-r.top-r.height/2+m.y)*.18,compact?-3:-5,compact?3:5);queue()},{passive:true});for(const ev of ['pointerleave','pointercancel','blur','pointerdown'])m.el.addEventListener(ev,()=>reset(m),{passive:true})}
 function draw(now){frame=0;const dt=Math.min(.06,Math.max(.001,(now-(last||now-16))/1000));last=now;const off=reduce.matches||!fine.matches,k=off?1:1-Math.exp(-dt*12);let keep=false;for(const m of magnets){const tx=off?0:m.tx,ty=off?0:m.ty;m.x+=(tx-m.x)*k;m.y+=(ty-m.y)*k;if(Math.abs(tx-m.x)<.025)m.x=tx;if(Math.abs(ty-m.y)<.025)m.y=ty;m.el.style.setProperty('--mag-x',m.x.toFixed(2)+'px');m.el.style.setProperty('--mag-y',m.y.toFixed(2)+'px');if(m.x!==tx||m.y!==ty)keep=true}if(keep)queue()}
 for(const q of [reduce,fine])q.addEventListener('change',()=>{for(const m of magnets)reset(m)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){GBRTimeline.cancel(frame);frame=0;last=0;for(const m of magnets){m.x=m.y=m.tx=m.ty=0;m.el.style.setProperty('--mag-x','0px');m.el.style.setProperty('--mag-y','0px')}}else queue()});
 queue();
})();
