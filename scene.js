'use strict';

// Paint a still landscape once. Only the sky, falling rain and reflections change.
(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const still = document.createElement('canvas');
  still.width = canvas.width;
  still.height = canvas.height;
  const art = still.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const w = canvas.width, h = canvas.height, shore = 287;
  const stars = Array.from({length:95}, () => [Math.random()*w,Math.random()*215,Math.random()*2+.55]);
  art.fillStyle = '#101e25';
  art.fillRect(0,0,w,h);
  const sky = art.createRadialGradient(515,212,10,515,212,334);
  sky.addColorStop(0,'#516669');
  sky.addColorStop(.5,'#20383f');
  sky.addColorStop(1,'#101e25');
  art.fillStyle = sky;
  art.fillRect(0,0,w,shore);
  art.fillStyle = '#e1e7cb';
  art.beginPath();
  art.arc(514,138,71,0,Math.PI*2);
  art.fill();
  const ridges = [
    [185,161,204,151,117,152,183,212,225,190,178,196,180],
    [159,194,201,212,183,192,221,247,236,209,220,173,140],
    [215,199,210,234,252,243,264,272,246,251,212,204,211],
    [194,236,247,250,262,275,284,289,274,260,249,232,189]
  ];
  ridges.forEach((points, layer) => {
    art.fillStyle = ['#4b6969','#335558','#213f46','#152e36'][layer];
    art.beginPath();
    art.moveTo(0,shore);
    for (let x = 0; x < w; x++) {
      const p = x * (points.length-1)/w, i = Math.floor(p);
      const y = points[i] + (points[i+1]-points[i])*(p-i) + 2*Math.sin(x/9) + 1.3*Math.sin(.41*x);
      art.lineTo(x,y - Math.random()*(layer+1));
    }
    art.lineTo(w,shore);
    art.fill();
  });
  const water = art.createLinearGradient(0,shore,0,h);
  water.addColorStop(0,'#33555b');
  water.addColorStop(1,'#101e25');
  art.fillStyle = water;
  art.fillRect(0,shore,w,h-shore);
  for (let i=0; i<400; i++) {
    art.fillStyle = 'rgba(11,31,39,.19)';
    art.fillRect(Math.random()*w,shore+Math.random()*100,Math.random()*60,1.6);
  }
  // Rows of firs along the near banks.
  for (let side of [0,1]) {
    art.fillStyle = '#101e25';
    for (let x=0; x<330; x+=4) {
      const base = 315 + (330-x)*.21;
      const size = (1-x/330) * (35+Math.random()*117);
      const x0 = side ? w-x : x;
      art.fillRect(x0-3, base-12,7,h-base+13);
      for (let k=0;k<8;k++) {
        const width = size*(.04+k*.015);
        const y = base-size+k*.105*size;
        art.beginPath();
        art.moveTo(x0,y);
        art.lineTo(x0-width,y+.27*size);
        art.lineTo(x0+width,y+.27*size);
        art.fill();
      }
    }
  }
  let scene = selected()[0], frame, visible = true, last = -100;
  function draw(time) {
    const rain = scene?.group === 'weather';
    const snow = scene?.id === 'snow';
    const glow = scene?.id === 'fire' || scene?.group === 'home';
    ctx.drawImage(still,0,0);
    ctx.fillStyle = glow ? '#f5cda0' : '#dde6c8';
    stars.forEach(([x,y,r], i) => {
      if (y < 120 && Math.hypot(x-514,y-138)>76) {
        ctx.globalAlpha = .45 + .28 * Math.sin(time/2400+i);
        ctx.fillRect(x,y,r,r);
      }
      if (rain || glow) {
        const height = (y*2 + time*(snow ? .021 : glow ? -.032 : .19) + 1e7)%400;
        ctx.globalAlpha = .12 + .1*r;
        ctx.fillRect(x+9*Math.sin(time/1900+i),height,r,snow || glow ? 2*r : 11);
      }
      ctx.globalAlpha = (.45+.26*Math.sin(i+time/1700))*(1-i/110);
      ctx.fillRect(514+(x/w-.5)*(163-i)-16+Math.sin(time/1300+i)*8,shore+4+i,12+r*10,1.5);
    });
    ctx.globalAlpha = 1;
  }
  function animate(now) {
    if (now-last >= 70) { draw(now); last = now; }
    frame = requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    draw(0);
    if (visible && !motion.matches && !document.hidden && playing && $('undim').hidden)
      frame = requestAnimationFrame(animate);
  }
  document.addEventListener('scenechange', event => { scene = event.detail; update(); });
  document.addEventListener('visibilitychange', update);
  motion.addEventListener?.('change', update);
  new MutationObserver(update).observe($('undim'), {attributes:true,attributeFilter:['hidden']});
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
  update();
})();
