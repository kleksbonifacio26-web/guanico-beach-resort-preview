/* Scroll-synchronized native GLB turtle guide. */
(() => {
  'use strict';
  const guide = document.querySelector('.turtle-guide');
  const body = guide.querySelector('.turtle-guide__body');
  const canvas = guide.querySelector('canvas');
  let renderer;
  try { renderer = globalThis.GuanicoTurtleRenderer.create(canvas); }
  catch (error) { guide.dataset.renderer = 'unavailable'; console.warn(error.message); return; }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = n => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };
  const reflection=document.querySelector('.gbr-turtle-reflection');
  const reflectionCanvas=reflection.querySelector('canvas');
  const mirror=reflectionCanvas.getContext('2d');
  const path=GBRTurtleRoute.path;
  let frame = 0, last = 0, time = 0, yaw = 0, pitch = 0, heading = 0;
  let pointer = null, previousProgress = 0, dragging = false, direction = 1, nose=0, bank=0, lastTangent=0;
  let lastWidth = 0, lastHeight = 0, size = 0;

  function resetRotation() { yaw = 0; pitch = 0; }
  function draw(now) {
    frame = 0;
    if (document.hidden) return;
    const dt = Math.min(.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
    if (!motion.matches) time += dt * (.68 + Math.min(1.2, Math.abs(previousProgress - (GBRTimeline.state.progress)) * 240));
    // Read the approved environment's actual eased timeline, without changing its code.
    const easedProgress=GBRTimeline.state.progress;
    const progress=easedProgress;
    const delta = progress - previousProgress;
    if (Math.abs(delta) > .00001) direction = delta > 0 ? 1 : -1;
    if (progress < .0005 && previousProgress >= .0005) resetRotation();
    previousProgress = progress;
    const undock=smooth(progress/.05), mobile=innerWidth<760;
    const heroSize=Math.min(mobile?300:480,innerWidth*.74,innerHeight*.72);
    size=mix(heroSize,mobile?214:340,smooth(progress/.16));
    // Retain the approved compact Dining size and fit the final dock to the actual card bounds.
    const diningBlend=smooth((progress-.595)/.035)*(1-smooth((progress-.74)/.025));
    const compactDining=innerWidth<760||innerHeight<=550;
    size=mix(size,Math.min(size,compactDining?Math.min(innerWidth*.29,innerHeight*.23,150):Math.min(innerWidth*.205,innerHeight*.34,300)),diningBlend);
    const dock=smooth((progress-.96)/.04);
    // Home starts at 57%, so maintain separation from the approved text on narrow screens.
    if(mobile&&progress<.08){const copy=document.querySelector('.gbr-home-copy');const top=copy?copy.getBoundingClientRect().top:innerHeight;const available=Math.max(55,(top-innerHeight*.57-12)*Math.SQRT2);size=Math.min(size,mix(available,size,smooth(progress/.08)));}
    if(dock>0){
      const card=document.querySelector('main > .zone:last-child .gbr-inner-shell'),nav=document.querySelector('.gbr-nav');
      const cardRect=card?.getBoundingClientRect(),navRect=nav?.getBoundingClientRect();
      const topClear=innerHeight*.62-(navRect?.bottom||0)-12;
      const landscape=innerHeight<=550&&innerWidth>=650;
      const bottomClear=landscape?innerWidth*.5-(cardRect?.width||0)-32:innerHeight*.38-(cardRect?.height||0)-36;
      const fit=Math.max(24,Math.min(size,Math.max(0,topClear)*Math.SQRT2,Math.max(0,bottomClear)*Math.SQRT2,(innerWidth-32)/Math.SQRT2));
      size=mix(size,fit,dock);
    }
    const route=path(progress,innerWidth,innerHeight,size,GBRTimeline.state.max/innerHeight);
    const damp=motion.matches?1:1-Math.exp(-dt*7);
    guide.style.width=guide.style.height=`${size}px`;
    guide.style.transform=`translate3d(${route.x-size/2}px, ${route.y-size/2}px, 0)`;
    guide.style.visibility=route.hidden?'hidden':'visible';
    guide.dataset.edge=route.x-size/2<0||route.x+size/2>innerWidth?'crossing':'inside';
    guide.dataset.passage=String(route.pass);guide.dataset.diningSync=String(!route.hidden&&progress>=.60&&progress<=.74);guide.dataset.routeState=route.hidden?'hidden-crossing':'swimming';
    // Native flipper animation remains active; orientation follows the route, never an axial roll.
    const travelAngle=Math.atan2(route.dy*direction,route.dx*direction)*180/Math.PI+90;
    const settle=1-dock;
    const targetHeading=travelAngle;
    const angleDelta=((targetHeading-heading+180)%360+360)%360-180;
    const turn=((travelAngle-lastTangent+180)%360+360)%360-180;lastTangent=travelAngle;
    heading+=angleDelta*(motion.matches||route.hidden?1:damp);
    if(progress<.0005||progress>=.99999)heading=0;
    const noseTarget=motion.matches?0:direction===1?-.32*undock*settle:.32*undock*settle;
    nose+=(noseTarget-nose)*damp;
    bank+=(clamp(turn*.15,-6,6)*undock*settle-bank)*damp;
    if(progress<.0005||progress>=.99999){nose=0;bank=0;}
    body.style.transform=`perspective(1100px) rotateY(${bank}deg) rotateZ(${heading}deg)`;
    const spineRoll=0; // Manual yaw/pitch via drag only. No automatic 360-degree spins.
    const reflectionAlpha=smooth((progress-.015)/.018)*(1-smooth((progress-.085)/.035));
    if(!route.hidden){renderer.draw(motion.matches?0:time,yaw,clamp(1.0+pitch*Math.PI/180,-1.45,1.50),spineRoll,nose);
      if(reflectionAlpha>.001&&!motion.matches&&direction>0){
        if(reflectionCanvas.width!==canvas.width||reflectionCanvas.height!==canvas.height){reflectionCanvas.width=canvas.width;reflectionCanvas.height=canvas.height;}
        mirror.clearRect(0,0,reflectionCanvas.width,reflectionCanvas.height);mirror.drawImage(canvas,0,0);
        reflection.style.width=reflection.style.height=`${size}px`;
        reflection.style.transform=`translate3d(${route.x-size/2}px, ${route.y+size*.15}px, 0) scaleY(-.58) rotateZ(${-heading}deg)`;
        reflection.style.opacity=String(reflectionAlpha*.36);
      }else reflection.style.opacity='0';
    }else reflection.style.opacity='0';
    guide.dataset.spineRoll='0';guide.dataset.direction=direction>0?'dive':'surface';guide.dataset.nosePitch=nose.toFixed(5);guide.dataset.bank=bank.toFixed(5);
    guide.dataset.progress=progress.toFixed(6);guide.dataset.zone=String(Math.min(7,Math.floor(progress*6+.0001)+1));
    guide.dataset.yaw=String(yaw);guide.dataset.pitch=String(pitch);guide.dataset.motion=motion.matches?'reduced':'full';
    if (!motion.matches || progress !== Number(guide.dataset.settledProgress) || lastWidth !== innerWidth || lastHeight !== innerHeight) {
      guide.dataset.settledProgress = String(progress);
      lastWidth = innerWidth; lastHeight = innerHeight;
      frame = GBRTimeline.request(draw);
    }
  }
  function queue() { if (!frame && !document.hidden) frame = GBRTimeline.request(draw); }
  guide.addEventListener('pointerdown', event => {
    if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch, type: event.pointerType };
    dragging = true; guide.setPointerCapture(event.pointerId); queue();
  });
  guide.addEventListener('pointermove', event => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    // Horizontal touch rotates; vertical touch remains native page scrolling.
    yaw = pointer.yaw + dx * (pointer.type === 'touch' ? 1.8 : 1.2);
    pitch = pointer.type === 'touch' ? pointer.pitch : clamp(pointer.pitch - dy * .6, -140, 28);
    queue();
  });
  function release(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (guide.hasPointerCapture(event.pointerId)) guide.releasePointerCapture(event.pointerId);
    pointer = null; dragging = false; queue();
  }
  guide.addEventListener('pointerup', release);
  guide.addEventListener('pointercancel', release);
  guide.addEventListener('lostpointercapture', release);
  guide.addEventListener('dblclick', () => { resetRotation(); queue(); });
  guide.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'Escape', 'Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') yaw -= 15;
    else if (event.key === 'ArrowRight') yaw += 15;
    else if (event.key === 'ArrowUp') pitch = clamp(pitch + 10, -140, 28);
    else if (event.key === 'ArrowDown') pitch = clamp(pitch - 10, -140, 28);
    else resetRotation();
    queue();
  });
  document.addEventListener('gbr:timeline',queue);addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  motion.addEventListener('change', () => { last = 0; queue(); });
  document.addEventListener('visibilitychange', () => {
    GBRTimeline.cancel(frame); frame = 0; last = 0;
    if (!document.hidden) queue();
  });
  guide.addEventListener('rendererchange', () => { guide.dataset.renderer = canvas.dataset.renderer; queue(); });
  guide.dataset.renderer = canvas.dataset.renderer;
  queue();
})();
