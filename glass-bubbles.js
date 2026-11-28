/* Material 03. Native CSS optical approximation; no network, no libraries. */
(()=>{'use strict';
const field=document.querySelector('.glass-field');if(!field)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a),0,1);return x*x*(3-2*x)};
// Composition leaves the middle of the scene clear for the turtle.
const specs=[
// x,y,size (relative to short edge), depth, phase, speed, visibility multiplier
[.09,.23,.091,'near',.4,.39,.78],[.88,.30,.078,'near',1.9,.30,.86],
[.14,.71,.067,'mid',3.5,.45,.85],[.86,.69,.105,'near',4.1,.32,.77],
[.24,.42,.038,'mid',2.2,.52,.72],[.76,.49,.043,'mid',5.5,.44,.74],
[.34,.19,.025,'far',.7,.58,.65],[.68,.24,.029,'far',4.4,.63,.70],
[.05,.48,.023,'far',3.2,.55,.68],[.94,.51,.031,'far',1.4,.61,.70],
[.32,.76,.019,'far',2.8,.66,.64],[.71,.81,.024,'far',4.8,.59,.62],
[.17,.12,.016,'far',1.1,.70,.57],[.82,.13,.017,'far',5.8,.65,.57],
[.10,.90,.048,'mid',2.9,.37,.69],[.92,.87,.052,'mid',4.3,.41,.69]];
const depth={far:.2,mid:.5,near:1};const orbs=specs.map((s,i)=>{const el=document.createElement('div');el.className='glass-orb';el.dataset.depth=s[3];el.dataset.index=i;const lens=document.createElement('div');lens.className='glass-orb__lens';el.append(lens);el.style.setProperty('--rim-angle',`${i*47%360}deg`);field.append(el);return{el,s}});
let W=innerWidth,H=innerHeight,tx=0,ty=0,px=0,py=0,last=0,time=0,frame=0;
function resize(){W=innerWidth;H=innerHeight;const small=W<760;for(let i=0;i<orbs.length;i++){const {el,s}=orbs[i];el.hidden=small&&i>=12;el.style.setProperty('--size',`${clamp(Math.min(W,H)*s[2]*(small?1.22:1),8,108)}px`)}queue()}
function draw(now){frame=0;if(document.hidden)return;const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;const still=reduced.matches;if(!still)time+=dt;const l=still?1:1-Math.exp(-dt*6);px+=( (still?0:tx)-px)*l;py+=((still?0:ty)-py)*l;
const p=clamp(GBRTimeline.state.progress,0,1);const submerged=smooth(.035,.28,p),reef=smooth(.78,1,p);const mobile=W<760;
for(const {el,s} of orbs){if(el.hidden)continue;const [x,y,k,band,phase,speed,alpha]=s,d=depth[band];const size=clamp(Math.min(W,H)*k*(mobile?1.22:1),8,108);const t=still?0:time;const driftX=still?0:Math.sin(t*speed+phase)*(6+10*d),driftY=still?0:Math.cos(t*speed*.83+phase)*(8+12*d);let xx=x*W+driftX+px*24*d,yy=y*H+driftY+py*19*d-p*H*.07*d;const scale=1+p*.12*d+(still?0:.025*Math.sin(t*.45+phase));el.style.transform=`translate3d(${(xx-size/2).toFixed(2)}px,${(yy-size/2).toFixed(2)}px,0) scale(${scale.toFixed(4)})`;el.style.opacity=String(alpha*(.19+.72*submerged)*(1-.32*reef));}
frame=GBRTimeline.request(draw)}
function queue(){if(!frame&&!document.hidden)frame=GBRTimeline.request(draw)}
addEventListener('pointermove',e=>{tx=clamp(e.clientX/W*2-1,-1,1);ty=clamp(e.clientY/H*2-1,-1,1)},{passive:true});addEventListener('pointerout',e=>{if(!e.relatedTarget)tx=ty=0});addEventListener('pointerup',e=>{if(e.pointerType==='touch')tx=ty=0},{passive:true});addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',()=>{GBRTimeline.cancel(frame);frame=0;last=0;queue()});reduced.addEventListener('change',queue);resize();queue();
})();
