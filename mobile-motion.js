/* Material 14: opt-in device tilt, calibrated in screen coordinates, no network. */
(()=>{'use strict';
 const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)'),touch=matchMedia('(pointer:coarse), (hover:none)');
 const nav=document.querySelector('.gbr-nav__links');if(!nav)return;
 const item=document.createElement('li');item.className='gbr-motion-settings';
 item.innerHTML='<div class="gbr-motion-buttons"><button type="button" class="gbr-motion-toggle" aria-pressed="false">Enable motion tilt</button><button type="button" class="gbr-motion-center" hidden>Recenter</button></div><span class="gbr-motion-status" role="status">Touch parallax is available without motion access.</span>';
 nav.append(item);const toggle=item.querySelector('.gbr-motion-toggle'),center=item.querySelector('.gbr-motion-center'),status=item.querySelector('.gbr-motion-status');
 const clamp=(v,a=-1,b=1)=>Math.max(a,Math.min(b,v));const angle=()=>Number(screen.orientation?.angle??window.orientation??0)||0;const delta=(a,b)=>((a-b+540)%360)-180;
 let enabled=false,waiting=false,baseline=null,lastSample=null,target={x:0,y:0},mode='touch',finger=null,timeout=0,attempt=0;
 function publish(x=0,y=0,source=mode){target={x:clamp(x),y:clamp(y)};root.dataset.motionSource=source;document.dispatchEvent(new Event('gbr:mobile-motion'));}
 function display(message){toggle.disabled=waiting||reduce.matches;toggle.setAttribute('aria-pressed',String(enabled));toggle.textContent=waiting?'Requesting access…':enabled?'Disable motion tilt':'Enable motion tilt';center.hidden=!enabled;status.textContent=message;root.dataset.gyro=waiting?'requesting':enabled?'enabled':'off';}
 function clearSample(){baseline=null;lastSample=null;publish(0,0,mode);}
 function stop(message='Motion tilt off. Touch parallax is available.'){attempt++;clearTimeout(timeout);enabled=waiting=false;removeEventListener('deviceorientation',orientation);mode='touch';finger=null;clearSample();display(message);}
 function orientation(e){if(!enabled||reduce.matches||document.hidden||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  clearTimeout(timeout);const a=angle();lastSample={beta:e.beta,gamma:e.gamma,angle:a};
  if(!baseline||baseline.angle!==a){baseline={...lastSample};display('Motion tilt active. Tilt gently or recenter.');publish(0,0,'gyro');return;}
  const u=delta(e.gamma,baseline.gamma)/22,v=delta(e.beta,baseline.beta)/22,r=a*Math.PI/180;
  publish(u*Math.cos(r)+v*Math.sin(r),v*Math.cos(r)-u*Math.sin(r),'gyro');
 }
 async function enable(){if(waiting||reduce.matches)return;if(enabled){stop();return;}const api=window.DeviceOrientationEvent;if(!api){stop('Motion sensors unavailable. Touch parallax remains active.');return;}
  const token=++attempt;waiting=true;display('Waiting for device motion permission.');
  try{if(typeof api.requestPermission==='function'){const result=await api.requestPermission();if(token!==attempt)return;if(result!=='granted'){stop('Motion permission denied. Touch parallax remains active.');return;}}else if(!window.isSecureContext){stop('Motion sensors require a secure context on this browser. Use touch instead.');return;}
   if(token!==attempt||reduce.matches)return;waiting=false;enabled=true;mode='gyro';clearSample();addEventListener('deviceorientation',orientation,{passive:true});display('Hold the device comfortably to calibrate.');timeout=setTimeout(()=>{if(enabled&&!lastSample)stop('No motion readings received. Touch parallax remains active.');},3000);
  }catch(e){if(token===attempt)stop('Motion access unavailable. Touch parallax remains active.');}
 }
 toggle.addEventListener('click',enable);center.addEventListener('click',()=>{if(!enabled)return;baseline=lastSample?{...lastSample}:null;publish(0,0,'gyro');display('Recentered. Tilt gently to move the layers.');});
 function reorient(){if(enabled){clearSample();display('Hold device to recalibrate for this orientation.');}else{finger=null;publish(0,0,'touch');}}
 screen.orientation?.addEventListener('change',reorient);addEventListener('orientationchange',reorient,{passive:true});
 // Background touch only. Do not steal gestures from cards, turtle, native horizontal gallery, or controls.
 const interactive='button,a,input,select,textarea,dialog,.gbr-gallery,.gbr-inner-card,.gbr-nav,.turtle-guide,.gbr-film';
 addEventListener('pointerdown',e=>{if(enabled||waiting||reduce.matches||e.pointerType!=='touch'||e.isPrimary===false||e.target.closest?.(interactive))return;finger={id:e.pointerId,x:e.clientX,y:e.clientY};},{passive:true});
 addEventListener('pointermove',e=>{if(!finger||e.pointerId!==finger.id||enabled||reduce.matches)return;publish((e.clientX-finger.x)/Math.max(60,innerWidth*.3),(e.clientY-finger.y)/Math.max(60,innerHeight*.3),'touch');},{passive:true});
 const release=e=>{if(finger&&e.pointerId===finger.id){finger=null;publish(0,0,'touch');}};for(const ev of ['pointerup','pointercancel'])addEventListener(ev,release,{passive:true});
 reduce.addEventListener('change',()=>stop(reduce.matches?'Motion disabled by your reduced-motion preference.':'Touch parallax is available without motion access.'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden){finger=null;clearSample();}else if(enabled)display('Hold device to recalibrate.');});
 addEventListener('blur',()=>{finger=null;clearSample();});
 globalThis.GBRMobileMotion=Object.freeze({get state(){return {...target,mode,enabled,waiting};}});
 root.dataset.motionSource='touch';display(reduce.matches?'Motion disabled by your reduced-motion preference.':'Touch parallax is available without motion access.');
})();
