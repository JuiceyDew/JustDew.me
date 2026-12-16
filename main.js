/* ————— justdew.me · dark & flake —————
   White NixOS-flake snow over flat dark. The flakes fall, and the field
   also rides the scrollbar: scroll down and they slide up with you, so the
   page reads as travel through falling snow rather than a loop on a loop.
   Plus staggered section reveals, and the sprout in the about panel.
   No libraries, no glass, no build step. ————— */

import { plantFrame } from './plant.js';

const snowCanvas = document.getElementById('snow');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
   pale-white flakes behind the content.

   Two clocks drive a flake. It falls on its own clock (slower far, faster
   near), and it rides the scrollbar: -scrollY × its parallax factor, wrapped
   back into the viewport. Stop scrolling and only the fall remains — the
   field never stops falling, it just stops sliding. Nearer flakes travel
   further on both clocks, so the field separates into planes. Everything
   sits behind the content, so the scroll factor stays under 1 and the page
   always outruns the snow. */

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

/* Depth = size: near flakes are bigger, brighter and travel further. */
function makeFlake() {
  const size = rand(6, 22);
  const depth = (size - 6) / 16;
  return {
    x: rand(0, W),
    y: rand(0, H),
    size,
    /* travel per pixel of scroll — 0.12 far, 0.60 near, always < 1 */
    par: 0.12 + depth * 0.48,
    /* and per second of falling — 14 far, 62 near, the pace this field had */
    fall: 14 + depth * 40 + rand(0, 8),
    /* a slow sway so the fall is not a ruled line, plus a lazy sideways drift */
    sway: rand(6, 14),
    rate: rand(0.4, 1.2),
    phase: rand(0, Math.PI * 2),
    drift: rand(-6, 6),
    wind: rand(-1, 1),
    spin: rand(-1, 1),
    rot: rand(0, Math.PI * 2),
    alpha: 0.22 + depth * 0.5,
  };
}

const wrap = (v, span) => ((v % span) + span) % span;

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
  snowCanvas.width = Math.round(W * dpr);
  snowCanvas.height = Math.round(H * dpr);
  ctx = snowCanvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  /* Density scales with viewport area; phones get a lighter field. */
  const count = clamp(Math.round((W * H) / 16000), 34, 90);
  flakes = Array.from({ length: count }, makeFlake);
}

/* One frame: fall on the clock, ride the scrollbar. */
function render(t) {
  if (!ctx || !sprite) return;
  const sy = window.scrollY || 0;
  ctx.clearRect(0, 0, W, H);
  for (const f of flakes) {
    /* wrapped into [-size, H + size] so the field never thins out */
    const y = wrap(f.y + f.fall * t - sy * f.par, H + f.size * 2) - f.size;
    const x = wrap(f.x + f.drift * t + Math.sin(t * f.rate + f.phase) * f.sway + sy * 0.05 * f.wind,
                   W + f.size * 2) - f.size;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(f.rot + t * 0.08 * f.spin - sy * 0.0006 * f.spin);
    ctx.globalAlpha = f.alpha;
    ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
    ctx.restore();
  }
}

/* ————— one loop, paused when the tab is not looking ————— */

let raf = 0;
let last = 0;
let clock = 0;

function frame(now) {
  /* clamped so a backgrounded tab does not teleport the field on return */
  if (last) clock += Math.min((now - last) / 1000, 0.05);
  last = now;
  render(clock);
  raf = requestAnimationFrame(frame);
}

function play() {
  if (raf || document.hidden) return;
  last = 0;
  raf = requestAnimationFrame(frame);
}

function pause() {
  cancelAnimationFrame(raf);
  raf = 0;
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

/* ————— the plant —————
   Grows once, from soil to bloom, when it comes into view. plant.js is a
   pure function of time, so the frame at any ?t= is reproducible — that
   is the seek harness, and it doubles as the way to check the art. */

const PLANT_SECONDS = 3.4;
const PLANT_FPS = 14; // quantised clock: character art wants to step, not slide

function initPlant() {
  const el = document.querySelector('[data-plant]');
  if (!el) return;

  // ?t=0.5 renders one frame and leaves it alone.
  const seek = new URLSearchParams(location.search).get('t');
  if (seek !== null && Number.isFinite(Number(seek))) {
    el.textContent = plantFrame(Number(seek));
    return;
  }

  const slots = Math.round(PLANT_SECONDS * PLANT_FPS);
  el.textContent = plantFrame(0); // bare soil, waiting

  let elapsed = 0;
  let prev = 0;
  let slot = -1;
  let running = false;

  const step = (now) => {
    if (!prev) prev = now;
    elapsed += Math.min(now - prev, 100); // a hidden tab must not fast-forward
    prev = now;

    const next = Math.min(Math.floor((elapsed / (PLANT_SECONDS * 1000)) * slots), slots);
    if (next !== slot) {
      slot = next;
      el.textContent = plantFrame(slot / slots);
    }
    if (next < slots) requestAnimationFrame(step);
    else running = false;
  };

  /* Grow it once, when it comes into view — not while it is off-screen. */
  const start = () => {
    if (running) return;
    running = true;
    requestAnimationFrame(step);
  };

  if (typeof IntersectionObserver === 'undefined') {
    start();
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        start();
      }
    },
    { threshold: 0.25 }
  );
  io.observe(el);

  /* Safety net: if IO stalls, grow anything already in view. */
  setTimeout(() => {
    if (!running && el.getBoundingClientRect().top < window.innerHeight * 0.75) start();
  }, 1600);
}

/* ————— boot ————— */

async function boot() {
  resize();
  await loadSprite();

  try {
    await document.fonts.ready;
  } catch { /* fonts optional */ }

  if (!reduceMotion) {
    initReveals();
    initPlant();
  }

  /* Reduced motion gets the field, held still: no fall, no scroll slide. */
  if (!reduceMotion && sprite) {
    play();
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  } else {
    render(0);
  }
}

let resizeTimer = 0;

window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resize();
    render(clock);
  }, 200);
});

boot();
