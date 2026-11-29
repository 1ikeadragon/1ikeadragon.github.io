import { mountRealHero, mountRealFeatures } from './real-showcase.js?v=43';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- ASCII field: an ASCII painting redrawn as live glyphs ---------- */
const RAMP = ' .\'`^",:;-~=+*<>!?ilrtcvxzjfJ7I1CLUYZOQ0X#%&8B@';
const SCRAMBLE = '01<>/\\|=+*#%&@$?!{}[]pimiPIMI';
const TONES = {
  pink: [[38, 26, 44], [140, 92, 116], [227, 174, 186], [255, 218, 225]],
  cream: [[40, 30, 36], [128, 104, 100], [242, 216, 190], [255, 248, 237]],
};
const HOT = [255, 218, 225];

function mix(stops, t) {
  const scaled = Math.min(.999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(scaled), f = scaled - i, a = stops[i], b = stops[i + 1];
  return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function mountAsciiField(canvas) {
  const image = await loadImage(canvas.dataset.src);
  const tone = TONES[canvas.dataset.tone] ?? TONES.pink;
  const ctx = canvas.getContext('2d');
  const base = document.createElement('canvas');
  const baseCtx = base.getContext('2d');
  let cols = 0, rows = 0, cellW = 0, cellH = 0, dpr = 1, lum = new Float32Array(0);
  let pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, active: false };
  let revealStart = 0, visible = false, frame = 0;

  function layout() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    const fontSize = rect.width < 700 ? 9 : 11;
    cellW = fontSize * .62; cellH = fontSize * 1.18;
    cols = Math.ceil(rect.width / cellW); rows = Math.ceil(rect.height / cellH);
    canvas.width = base.width = Math.round(rect.width * dpr);
    canvas.height = base.height = Math.round(rect.height * dpr);

    // Sample the painting with cover fit, one pixel per glyph cell.
    const sample = document.createElement('canvas');
    sample.width = cols; sample.height = rows;
    const sctx = sample.getContext('2d', { willReadFrequently: true });
    const target = (cols * cellW) / (rows * cellH), source = image.width / image.height;
    let sw = image.width, sh = image.height;
    if (source > target) sw = sh * target; else sh = sw / target;
    sctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, 0, 0, cols, rows);
    const data = sctx.getImageData(0, 0, cols, rows).data;
    lum = new Float32Array(cols * rows);
    let max = 0;
    for (let i = 0; i < lum.length; i++) {
      const v = (data[i * 4] * .3 + data[i * 4 + 1] * .59 + data[i * 4 + 2] * .11) / 255;
      lum[i] = v; if (v > max) max = v;
    }
    for (let i = 0; i < lum.length; i++) lum[i] = Math.pow(lum[i] / (max || 1), 1.25);

    baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    baseCtx.fillStyle = '#100c15';
    baseCtx.fillRect(0, 0, rect.width, rect.height);
    baseCtx.font = `500 ${fontSize}px ui-monospace, "SF Mono", Menlo, monospace`;
    baseCtx.textBaseline = 'top';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const v = lum[y * cols + x];
        if (v < .06) continue;
        baseCtx.fillStyle = mix(tone, v);
        baseCtx.fillText(RAMP[Math.min(RAMP.length - 1, v * RAMP.length | 0)], x * cellW, y * cellH);
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = baseCtx.font;
    ctx.textBaseline = 'top';
    draw(performance.now());
  }

  function glyphAt(x, y, color) {
    ctx.fillStyle = '#100c15';
    ctx.fillRect(x * cellW, y * cellH, cellW + .5, cellH + .5);
    ctx.fillStyle = color;
    ctx.fillText(SCRAMBLE[Math.random() * SCRAMBLE.length | 0], x * cellW, y * cellH);
  }

  function draw(now) {
    const w = canvas.width / dpr, h = canvas.height / dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced) return;

    // Intro: the painting decodes outward from the centre.
    const t = revealStart ? Math.min(1, Math.max(0, (now - revealStart) / 1600)) : 0;
    if (t < 1) {
      const ease = 1 - Math.pow(1 - t, 3);
      const radius = Math.hypot(w, h) * .55 * ease;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(w / 2, h / 2, radius, 0, Math.PI * 2, true);
      ctx.fillStyle = '#100c15';
      ctx.fill('evenodd');
      ctx.restore();
      for (let i = 0; i < 260; i++) {
        const angle = Math.random() * Math.PI * 2, r = radius + (Math.random() - .5) * 40;
        const x = (w / 2 + Math.cos(angle) * r) / cellW | 0, y = (h / 2 + Math.sin(angle) * r) / cellH | 0;
        if (x >= 0 && y >= 0 && x < cols && y < rows) glyphAt(x, y, mix(tone, .7 + Math.random() * .3));
      }
    }

    // Idle shimmer: a few bright cells flick to code and back.
    for (let i = 0; i < 18; i++) {
      const index = Math.random() * lum.length | 0;
      if (lum[index] > .35) glyphAt(index % cols, index / cols | 0, mix(tone, Math.min(1, lum[index] + .25)));
    }

    // Cursor lens: glyphs near the pointer scramble and heat up.
    pointer.sx += (pointer.x - pointer.sx) * .18;
    pointer.sy += (pointer.y - pointer.sy) * .18;
    if (pointer.active) {
      const R = 130;
      const x0 = Math.max(0, (pointer.sx - R) / cellW | 0), x1 = Math.min(cols - 1, (pointer.sx + R) / cellW | 0);
      const y0 = Math.max(0, (pointer.sy - R) / cellH | 0), y1 = Math.min(rows - 1, (pointer.sy + R) / cellH | 0);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x * cellW - pointer.sx, y * cellH - pointer.sy) / R;
          if (d > 1 || Math.random() > (1 - d) * .9) continue;
          const heat = (1 - d) * (.35 + lum[y * cols + x]);
          glyphAt(x, y, `rgba(${HOT[0]},${HOT[1]},${HOT[2]},${Math.min(1, .25 + heat)})`);
        }
      }
    }
  }

  function loop(now) {
    frame = 0;
    if (!visible) return;
    draw(now);
    frame = requestAnimationFrame(loop);
  }
  function start() {
    if (reduced || frame) return;
    frame = requestAnimationFrame(loop);
  }

  layout();
  new ResizeObserver(() => { cancelAnimationFrame(frame); frame = 0; layout(); start(); }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !revealStart) revealStart = performance.now();
    if (visible) start();
  }).observe(canvas);

  const host = canvas.parentElement;
  host.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left; pointer.y = event.clientY - rect.top;
    if (!pointer.active) { pointer.sx = pointer.x; pointer.sy = pointer.y; }
    pointer.active = event.pointerType === 'mouse';
  });
  host.addEventListener('pointerleave', () => { pointer.active = false; });
}

/* ---------- Text reveals ---------- */
function splitWords(node) {
  let index = 0;
  const walk = (parent) => {
    for (const child of [...parent.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(\s+)/);
        const fragment = document.createDocumentFragment();
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { fragment.append(' '); continue; }
          const outer = document.createElement('span'); outer.className = 'w';
          const inner = document.createElement('span'); inner.textContent = part;
          inner.style.setProperty('--i', String(index++));
          outer.append(inner); fragment.append(outer);
        }
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE) walk(child);
    }
  };
  walk(node);
  node.setAttribute('aria-label', node.textContent.replace(/\s+/g, ' ').trim());
}

const revealObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('in');
    revealObserver.unobserve(entry.target);
  }
}, { rootMargin: '0px 0px -12% 0px' });

function reveal(node) {
  if (node.hasAttribute('data-split')) splitWords(node);
  revealObserver.observe(node);
}

let order = 0;
for (const node of document.querySelectorAll('.hero [data-reveal]')) node.style.setProperty('--delay', `${350 + order++ * 120}ms`);
document.querySelector('.hero [data-split]')?.style.setProperty('--base-delay', '150ms');
for (const node of document.querySelectorAll('[data-split], [data-reveal]')) reveal(node);

/* ---------- Scroll-linked motion ---------- */
const topbar = document.querySelector('.topbar');
const tilt = document.querySelector('.overview-tilt');
const rows = [...document.querySelectorAll('.marquee-row')];
for (const row of rows) row.append(row.firstElementChild.cloneNode(true), row.firstElementChild.cloneNode(true));
let lastY = scrollY, velocity = 0, drift = 0;
const marquee = document.querySelector('.marquee');
let marqueeVisible = false;
new IntersectionObserver(([entry]) => { marqueeVisible = entry.isIntersecting; }).observe(marquee);

function onFrame() {
  const y = scrollY;
  velocity += ((y - lastY) - velocity) * .2;
  lastY = y;
  topbar.classList.toggle('is-scrolled', y > 24);
  if (tilt) {
    const rect = tilt.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, 1 - (rect.top - innerHeight * .12) / (innerHeight * .75)));
    tilt.style.setProperty('--p', p.toFixed(3));
  }
  if (marqueeVisible) {
    drift += .6 + Math.abs(velocity) * .35;
    const skew = Math.max(-12, Math.min(12, velocity * .25));
    for (const row of rows) {
      const speed = Number(row.dataset.speed);
      const width = row.firstElementChild.offsetWidth || 1;
      const offset = (drift * Math.abs(speed)) % width;
      const x = speed > 0 ? -offset : offset - width;
      row.style.transform = `translate3d(${x}px,0,0) skewX(${speed > 0 ? -skew : skew}deg)`;
    }
  }
  requestAnimationFrame(onFrame);
}
if (reduced) addEventListener('scroll', () => topbar.classList.toggle('is-scrolled', scrollY > 24), { passive: true });
else requestAnimationFrame(onFrame);

/* ---------- Cursor ring and magnetic buttons ---------- */
if (finePointer && !reduced) {
  const ring = document.querySelector('.cursor');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
  addEventListener('pointermove', (event) => {
    x = event.clientX; y = event.clientY;
    ring.classList.add('is-on');
    ring.classList.toggle('is-hover', !!event.target.closest('a, button, .rs-stage'));
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => ring.classList.remove('is-on'));
  const follow = () => {
    rx += (x - rx) * .2; ry += (y - ry) * .2;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);

  for (const button of document.querySelectorAll('[data-magnetic]')) {
    button.addEventListener('pointermove', (event) => {
      const rect = button.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2), dy = event.clientY - (rect.top + rect.height / 2);
      button.style.translate = `${dx * .25}px ${dy * .35}px`;
    });
    button.addEventListener('pointerleave', () => { button.style.translate = ''; });
  }
}

/* ---------- Pet ---------- */
for (const pet of document.querySelectorAll('.pet')) {
  let timeout;
  pet.addEventListener('click', () => {
    pet.setAttribute('data-petted', '');
    clearTimeout(timeout);
    timeout = setTimeout(() => pet.removeAttribute('data-petted'), 1200);
  });
}

/* ---------- Mount ---------- */
for (const canvas of document.querySelectorAll('.ascii-field')) mountAsciiField(canvas).catch(() => canvas.remove());

await mountRealHero(document.querySelector('#overview-window'));
await mountRealFeatures(document.querySelector('#feature-showcases'));
let section = 0;
for (const node of document.querySelectorAll('.rs-section')) {
  const heading = node.querySelector('.rs-heading');
  if (heading) {
    const kicker = document.createElement('span');
    kicker.className = 'rs-kicker';
    kicker.textContent = `${String(++section).padStart(2, '0')} / ${node.id.replace(/-/g, ' ')}`;
    heading.before(kicker);
    heading.setAttribute('data-split', '');
    reveal(heading);
  }
  revealObserver.observe(node);
}
