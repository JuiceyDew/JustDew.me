/* ————— justdew.me · dark & flake —————
   White NixOS-flake snow over flat dark, plus medium-weight motion:
   staggered reveals, magnetic buttons. The hero stays put on scroll —
   no parallax drift, so nothing ever slides over the marquee.
   No libraries, no glass, no build step. ————— */

const snowCanvas = document.getElementById('snow');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

const DPR_CAP = 1.5;
let ctx = null;
let W = 0;
let H = 0;
let sprite = null;
let flakes = [];

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, m) => Math.max(-m, Math.min(m, v));

/* ————— snow —————
   The sprite is the official NixOS flake SVG (blue on transparent);
   it is recoloured to white at load, so on the dark page it reads as
   pale-white flakes falling behind the content. */

function loadSprite() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const S = 128;
      c.width = S;
      c.height = S;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, S, S);
      /* keep the flake's alpha, force its fill to white */
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, S, S);
      sprite = c;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = 'assets/nix-snowflake.svg';
  });
}

/* Depth = size: near flakes are bigger, fall faster, sit darker. */
function makeFlake(fromTop) {
  const size = rand(6, 22);
  const depth = (size - 6) / 16;
  return {
    x: rand(0, W),
    y: fromTop ? rand(-H * 0.15, -12) : rand(0, H),
    size,
    speed: 14 + depth * 40 + rand(0, 8),
    amp: rand(8, 30),
    freq: rand(0.15, 0.5),
    phase: rand(0, Math.PI * 2),
    rot: rand(0, Math.PI * 2),
    rotSpeed: rand(-0.6, 0.6),
    alpha: 0.25 + depth * 0.55,
    drift: rand(-6, 6),
  };
}

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
  snowCanvas.width = Math.round(W * dpr);
  snowCanvas.height = Math.round(H * dpr);
  ctx = snowCanvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  /* Density scales with viewport area; phones get a lighter fall. */
  const count = clamp(Math.round((W * H) / 16000), 34, 90);
  flakes = Array.from({ length: count }, () => makeFlake(false));
}

function drawFlake(f, t) {
  const sx = f.x + Math.sin(t * f.freq * Math.PI * 2 + f.phase) * f.amp;
  ctx.save();
  ctx.translate(sx, f.y);
  ctx.rotate(f.rot);
  ctx.globalAlpha = f.alpha;
  ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
  ctx.restore();
}

function drawStatic() {
  if (!ctx || !sprite) return;
  ctx.clearRect(0, 0, W, H);
  for (const f of flakes) drawFlake(f, 0);
}

/* ————— animation loop ————— */

let last = 0;
let t = 0;

function step(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  t += dt;

  ctx.clearRect(0, 0, W, H);
  for (const f of flakes) {
    f.y += f.speed * dt;
    f.x += f.drift * dt;
    f.rot += f.rotSpeed * dt;
    if (f.y > H + f.size) Object.assign(f, makeFlake(true));
    if (f.x < -40) f.x += W + 80;
    else if (f.x > W + 40) f.x -= W + 80;
    drawFlake(f, t);
  }
  requestAnimationFrame(step);
}

/* ————— scroll reveals ————— */

function initReveals() {
  if (typeof IntersectionObserver === 'undefined') return;
  const els = document.querySelectorAll('.section, .divider, .footer');
  for (const el of els) el.classList.add('reveal');
  const io = new IntersectionObserver((entries) => {
    let i = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      io.unobserve(el);
      el.style.transitionDelay = `${Math.min(i * 70, 280)}ms`;
      i += 1;
      el.classList.add('in');
      el.addEventListener('transitionend', () => {
        el.style.transitionDelay = '';
      }, { once: true });
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });
  for (const el of els) io.observe(el);

  /* Safety net: if IO stalls, reveal anything already in view. */
  setTimeout(() => {
    for (const el of els) {
      if (el.classList.contains('in')) continue;
      if (el.getBoundingClientRect().top < window.innerHeight - 48) {
        io.unobserve(el);
        el.classList.add('in');
      }
    }
  }, 1600);
}

/* ————— magnetic buttons ————— */

function initMagnetic() {
  for (const btn of document.querySelectorAll('.btn')) {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.16, 6);
      const dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.3, 5);
      btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  }
}

/* ————— boot ————— */

async function boot() {
  resize();
  await loadSprite();

  try {
    await document.fonts.ready;
  } catch { /* fonts optional */ }

  if (!reduceMotion) {
    if (finePointer) initMagnetic();
    initReveals();
  }

  if (reduceMotion || !sprite) {
    drawStatic(); /* one still frame, no loop */
  } else {
    requestAnimationFrame((now) => {
      last = now;
      requestAnimationFrame(step);
    });
  }
}

let resizeTimer = 0;

window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resize();
    if (reduceMotion || !sprite) drawStatic();
  }, 200);
});

boot();
