/* Material 11 — additive optical camera, no renderer/model or scroll ownership. */
(() => {
  'use strict';
  const stage = document.querySelector('.stage');
  const zones = [...document.querySelectorAll('main > .zone')];
  if (!stage || zones.length !== 7 || stage.dataset.gbrCamera) return;
  if (!CSS.supports('scale', '1') || !CSS.supports('translate', '0px 0px')) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine) and (hover: hover)');
  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  // Seven resting points, connected with C2-continuous, reversible interpolation.
  const shots = [
    [0, 0, 0], [32, .42, -.25], [68, -.46, .3], [108, .5, -.2],
    [153, -.35, .25], [196, .24, -.15], [245, 0, 0]
  ];
  const specs = [
    ['.stage .plane.far', 'far', 2800, .2],
    ['.stage .plane.mid', 'mid', 1750, .5],
    ['.stage .plane.near', 'near', 1100, 1],
    ['.marine-field', 'marine', 2100, 0],
    ['.glass-field', 'glass', 1450, 0]
  ];
  const layers = specs.flatMap(([selector, name, distance, legacyDepth]) => {
    const el = document.querySelector(selector);
    if (!el) return [];
    el.dataset.gbrCameraLayer = name;
    return [{ el, distance, legacyDepth }];
  });
  if (layers.length < 3) return;
  stage.dataset.gbrCamera = 'ready';
  let frame = 0, last = 0, px = 0, py = 0, tx = 0, ty = 0, gx=0, gy=0;
  let width = 1, height = 1, maxScroll = 1, reefZoom=1;
  const reef = stage.querySelector('.reef');
  const ease = n => {const v=clamp(n); return v*v*(3-2*v);};

  function measure() {
    width = Math.max(1, stage.clientWidth);
    height = Math.max(1, stage.clientHeight);
    maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    queue();
  }
  function draw(now) {
    frame = 0;
    if (document.hidden) return;
    const dt = Math.min(.05, Math.max(0, (now - (last || now - 16)) / 1000));
    last = now;
    const still = reduce.matches;
    const damping = still ? 1 : 1 - Math.exp(-dt * 8);
    px += ((still ? 0 : tx) - px) * damping;
    py += ((still ? 0 : ty) - py) * damping;
    // Consume the approved eased timeline, just as the turtle and portals do.
    // Never write --progress or change the seven 100vh section measurements.
    const motionInput=globalThis.GBRMobileMotion?.state||{x:0,y:0};
    const mx=still?0:motionInput.x,my=still?0:motionInput.y;
    gx+=(mx-gx)*damping;gy+=(my-gy)*damping;
    if(Math.abs(mx-gx)<.001)gx=mx;if(Math.abs(my-gy)<.001)gy=my;
    const root=document.documentElement;
    root.style.setProperty('--motion-photo-x',(-gx*3).toFixed(3)+'px');
    root.style.setProperty('--motion-photo-y',(-gy*2).toFixed(3)+'px');
    root.dataset.motionX=gx.toFixed(4);root.dataset.motionY=gy.toFixed(4);
    const p = clamp(GBRTimeline.state.progress);
    const zone = Math.min(5, Math.floor(p * 6));
    const t = clamp(p * 6 - zone);
    const eased = t * t * t * (t * (t * 6 - 15) + 10);
    const shot = shots[zone].map((v, i) => v + (shots[zone + 1][i] - v) * eased);
    const travel = still ? 0 : shot[0];
    const lateral = still ? 0 : shot[1] * Math.min(18, width * .012);
    const vertical = still ? 0 : shot[2] * Math.min(9, height * .012);
    const pointerX = still ? 0 : px * Math.min(9, width * .018);
    const pointerY = still ? 0 : py * Math.min(6, height * .012);

    for (const { el, distance, legacyDepth } of layers) {
      const depth = 1100 / distance;
      const sensorDepth=legacyDepth||depth;
      const x = -(lateral + pointerX) * depth + gx * Math.min(15,width*.025)*sensorDepth;
      const y = -(vertical + pointerY) * depth + gy * Math.min(10,height*.018)*sensorDepth;
      // Perspective projection for separated flat layers: dolly changes apparent size.
      // This is an optical 2.5D camera, not a WebGL camera or a lens/FOV dolly zoom.
      let projection = distance / (distance - travel);
      if(el.classList.contains('near')) projection = 1 + (projection-1)*(1-ease((p-.68)/.18));
      // Existing planes have 15% overscan on each edge. Include worst-case legacy
      // pointer/scroll translation in the cover calculation; never shrink below 1.
      const cover = legacyDepth && !still ? Math.max(1,
        (width + 2 * Math.abs(x) + 4) / Math.max(1, width * 1.3 - 60 * legacyDepth),
        (height + 2 * Math.abs(y) + 4) / Math.max(1, height * 1.3 - 2 * (18 + height * .045) * legacyDepth)
      ) : 1;
      el.style.setProperty('--camera-x', x.toFixed(4) + 'px');
      el.style.setProperty('--camera-y', y.toFixed(4) + 'px');
      el.style.setProperty('--camera-scale', (still ? 1 : Math.max(projection, cover)).toFixed(6));
    }
    const targetReef=still?1:1+.25*ease((p-5/6)/(1/6));
    reefZoom = targetReef;
    if(Math.abs(targetReef-reefZoom)<.00005) reefZoom=targetReef;
    if(reef){reef.style.setProperty('--reef-zoom',reefZoom.toFixed(6));reef.dataset.zoom=reefZoom.toFixed(6);}
    stage.dataset.cameraProgress = p.toFixed(6);
    stage.dataset.cameraTravel = travel.toFixed(4);
    stage.dataset.cameraMotion = still ? 'reduced' : 'full';
    // Run only until the inherited timeline and our pointer have settled.
    const target = GBRTimeline.state.raw;
    if (Math.abs(target - p) > .000001 || Math.abs(tx - px) + Math.abs(ty - py) > .001 || Math.abs(targetReef-reefZoom)>.00005 || Math.abs(mx-gx)+Math.abs(my-gy)>.001) queue();
  }
  function queue() {
    if (!frame && !document.hidden) frame = GBRTimeline.request(draw);
  }
  function resetPointer() { tx = ty = 0; queue(); }
  document.addEventListener('gbr:timeline',queue);document.addEventListener('gbr:mobile-motion',queue);addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', measure, { passive: true });
  addEventListener('pointermove', event => {
    if (reduce.matches || !fine.matches || event.pointerType !== 'mouse') return;
    const viewport = window.visualViewport;
    tx = clamp((event.clientX - (viewport?.offsetLeft || 0)) / (viewport?.width || width) * 2 - 1, -1, 1);
    ty = clamp((event.clientY - (viewport?.offsetTop || 0)) / (viewport?.height || height) * 2 - 1, -1, 1);
    queue();
  }, { passive: true });
  addEventListener('pointerout', event => { if (!event.relatedTarget) resetPointer(); });
  addEventListener('pointercancel', resetPointer, { passive: true });
  addEventListener('blur', resetPointer);
  reduce.addEventListener('change', () => { px = py = 0; resetPointer(); });
  fine.addEventListener('change', resetPointer);
  window.visualViewport?.addEventListener('resize', measure, { passive: true });
  window.visualViewport?.addEventListener('scroll', resetPointer, { passive: true });
  document.addEventListener('visibilitychange', () => {
    GBRTimeline.cancel(frame); frame = 0; last = 0;
    if (!document.hidden) measure();
  });
  measure();
})();
