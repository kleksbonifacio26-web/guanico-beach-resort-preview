/* Material 15: native sticky containment and reversible scroll-driven card layering. */
(()=>{'use strict';
const zone=document.querySelectorAll('main > .zone')[1],shell=zone?.querySelector('.gbr-inner-shell'),slot=shell?.querySelector('.gbr-inner-slot');if(!slot||!globalThis.GBRTimeline||zone.querySelector('.gbr-about-stack-track'))return;
const track=document.createElement('div');track.className='gbr-about-stack-track';zone.insertBefore(track,shell);track.append(shell);
slot.classList.add('gbr-about-stack');slot.setAttribute('aria-label','Resort photo stack');slot.replaceChildren();
const deck=document.createElement('div');deck.className='gbr-about-stack__deck';const data=[['arrival-poster.webp','Arrival at Guánico'],['resort-poster.webp','Resort grounds'],['coast-poster.webp','Pacific coastline']];
for(const [file,label] of data){const fig=document.createElement('figure');fig.className='gbr-about-stack__photo';const img=document.createElement('img');img.src=globalThis.GBR_CAROUSEL_INLINE?.[file]||'./assets/carousel/'+file;img.alt=label;img.decoding='async';const cap=document.createElement('figcaption');cap.textContent=label;fig.append(img,cap);deck.append(fig);}
const count=document.createElement('span');count.className='gbr-about-stack__count';count.setAttribute('aria-hidden','true');count.textContent='01 / 03';slot.append(deck,count);
const photos=[...deck.children],reduced=matchMedia('(prefers-reduced-motion: reduce)');const clamp=(x)=>Math.max(0,Math.min(1,x));const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};let frame=0;
function layout(){const H=innerHeight,h=shell.offsetHeight;const short=H<=550,mobile=innerWidth<=760;const pin=Math.max(0,short||mobile?H-h-(short?12:24):(H-h)/2);track.style.setProperty('--about-pin',pin.toFixed(2)+'px');queue();}
function draw(){frame=0;const b=GBRTimeline.local(zone.getBoundingClientRect()),p=clamp((innerHeight*.8-b.top)/(innerHeight*1.4));const still=reduced.matches;
 const steps=[1,smooth((p-.12)/.37),smooth((p-.53)/.36)];
 photos.forEach((el,i)=>{const enter=steps[i],next=i<2?steps[i+1]:0;el.style.setProperty('--stack-y',((1-enter)*108-next*6).toFixed(3)+'%');el.style.setProperty('--stack-scale',(1-next*.04).toFixed(4));el.style.setProperty('--stack-alpha',i===0?'1':Math.min(1,enter*5).toFixed(4));});
 const current=steps[2]>.5?2:steps[1]>.5?1:0;count.textContent=String(current+1).padStart(2,'0')+' / 03';slot.dataset.stackProgress=p.toFixed(6);slot.dataset.stackIndex=String(current);slot.dataset.reduced=String(still);
}
function queue(){if(!frame&&!document.hidden)frame=GBRTimeline.request(draw)}
addEventListener('resize',layout,{passive:true});document.addEventListener('gbr:timeline',queue);reduced.addEventListener('change',layout);if('ResizeObserver' in window)new ResizeObserver(layout).observe(shell);layout();
})();
