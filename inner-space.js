/* Material 07: placeholder-only cards; previous scene and guide remain unchanged. */
(()=>{'use strict';
const zones=[...document.querySelectorAll('main > .zone')];if(zones.length!==7||document.querySelector('.gbr-inner-shell'))return;
const labels=['About','Villas','Surf & Activities','Dining','Turtle Sanctuary','Book Now'];
const kinds=['Resort story','Accommodation showcase','Experience showcase','Dining showcase','Sanctuary story','Reservation interface'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');const coarse=matchMedia('(pointer: coarse)');const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const records=[];let x=0,y=0,frame=0,last=0,visible=true;
for(let i=1;i<7;i++){
 if(i===1 && zones[i].querySelector(".gbr-about-layout"))continue;
 const zone=zones[i];zone.style.position='relative';
 const shell=document.createElement('div');shell.className='gbr-inner-shell';shell.dataset.side=i%2?'left':'right';shell.dataset.depth='.65';
 const num=String(i+1).padStart(2,'0');
 shell.innerHTML=`<div class="gbr-inner-depth"><article class="gbr-inner-card" tabindex="0" aria-labelledby="gbr-inner-title-${num}"><div class="gbr-inner-back" aria-hidden="true"></div><div class="gbr-inner-glass" aria-hidden="true"></div><div class="gbr-inner-glare" aria-hidden="true"></div><div class="gbr-inner-content"><div class="gbr-inner-meta"><span>Depth zone ${num} / 07</span><span>Inner space</span></div><h2 class="gbr-inner-title" id="gbr-inner-title-${num}">${labels[i-1]}</h2><div class="gbr-inner-slot" aria-label="Reserved media or content area"><svg viewBox="0 0 360 140" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 122 Q75 10 165 82 T380 24 M-20 137 Q75 25 165 97 T380 39 M-20 152 Q75 40 165 112 T380 54" stroke="#17A8C6" stroke-opacity=".42" fill="none"/><ellipse cx="255" cy="44" rx="42" ry="30" fill="none" stroke="#b7e9ef" stroke-opacity=".28"/><ellipse cx="255" cy="44" rx="31" ry="21" fill="none" stroke="#b7e9ef" stroke-opacity=".16"/></svg><span class="gbr-inner-slot-label">${kinds[i-1]}</span></div><p class="gbr-inner-note">Content reserved for the next approved build stage.</p><div class="gbr-inner-footer"><span>Layout preview</span><span class="gbr-inner-dots" aria-hidden="true">${Array.from({length:7},(_,j)=>`<i ${j===i?'data-active':''}></i>`).join('')}</span></div></div></article></div>`;
 zone.append(shell);const depth=shell.querySelector('.gbr-inner-depth'),card=shell.querySelector('.gbr-inner-card');
 const r={zone,shell,depth,card,rx:0,ry:0,tx:0,ty:0,g:0,tg:0,gx:50,gy:20,fx:50,fy:20,angle:125,targetAngle:125,pointer:null,dx:0,dy:0};records.push(r);
 function localMove(e){if(reduce.matches||e.pointerType==='touch'&&r.pointer!==e.pointerId)return;const b=depth.getBoundingClientRect(),u=clamp((e.clientX-b.left)/Math.max(1,b.width),0,1),v=clamp((e.clientY-b.top)/Math.max(1,b.height),0,1),strength=e.pointerType==='touch'?.5:1;r.tx=(.5-v)*10*strength;r.ty=(u-.5)*12*strength;r.gx=u*100;r.gy=v*100;r.targetAngle=125+(u-.5)*100-(v-.5)*48;r.tg=1;queue()}
 function resetLocal(){r.pointer=null;r.tx=r.ty=r.tg=0;r.targetAngle=125;queue()}
 card.addEventListener('pointerdown',e=>{if(e.isPrimary===false)return;r.pointer=e.pointerId;localMove(e)},{passive:true});card.addEventListener('pointermove',localMove,{passive:true});for(const name of ['pointerleave','pointercancel','pointerup','lostpointercapture','blur'])card.addEventListener(name,resetLocal,{passive:true});
}
function tick(now){frame=0;if(!visible)return;const dt=Math.min(.05,Math.max(.001,(now-(last||now-16))/1000));last=now;const still=reduce.matches,k=still?1:1-Math.exp(-dt*8);let keep=false;
 for(const r of records){const b=r.zone.getBoundingClientRect();if(b.bottom<0||b.top>innerHeight){r.pointer=null;r.tx=r.ty=r.tg=r.rx=r.ry=r.g=0;r.card.style.setProperty('--glare-opacity','0');continue;}const eased=GBRTimeline.local(b),local=clamp((eased.top+eased.height*.5-innerHeight*.5)/innerHeight,-1,1);const mx=still||coarse.matches?0:x*10,my=still?0:(coarse.matches?0:y*7)+local*14;
 r.dx+=(mx-r.dx)*k;r.dy+=(my-r.dy)*k;r.rx+=((still?0:r.tx)-r.rx)*k;r.ry+=((still?0:r.ty)-r.ry)*k;r.g+=((still?0:r.tg)-r.g)*k;r.fx+=(r.gx-r.fx)*k;r.fy+=(r.gy-r.fy)*k;r.angle+=(r.targetAngle-r.angle)*k;
 r.depth.style.transform=`translate3d(${r.dx.toFixed(3)}px,${r.dy.toFixed(3)}px,0)`;r.card.style.transform=`rotateX(${r.rx.toFixed(3)}deg) rotateY(${r.ry.toFixed(3)}deg)`;r.card.style.setProperty('--glare-x',`${r.fx.toFixed(2)}%`);r.card.style.setProperty('--glare-y',`${r.fy.toFixed(2)}%`);r.card.style.setProperty('--glare-opacity',r.g.toFixed(3));r.card.style.setProperty('--foil-angle',r.angle.toFixed(2)+'deg');
 if(Math.abs(mx-r.dx)+Math.abs(my-r.dy)+Math.abs(r.tx-r.rx)+Math.abs(r.ty-r.ry)+Math.abs(r.tg-r.g)+Math.abs(r.targetAngle-r.angle)*.02+Math.abs(r.gx-r.fx)*.02+Math.abs(r.gy-r.fy)*.02>.01&&!still)keep=true;
 }
 if(keep)queue();}
function queue(){if(!frame&&visible)frame=GBRTimeline.request(tick)}
addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){x=clamp(e.clientX/innerWidth*2-1,-1,1);y=clamp(e.clientY/innerHeight*2-1,-1,1);queue()}},{passive:true});addEventListener('pointerout',e=>{if(!e.relatedTarget){x=y=0;queue()}},{passive:true});document.addEventListener('gbr:timeline',queue);addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});reduce.addEventListener('change',queue);coarse.addEventListener('change',queue);document.addEventListener('visibilitychange',()=>{visible=!document.hidden;if(!visible){GBRTimeline.cancel(frame);frame=0}else{last=0;queue()}});queue();
})();
