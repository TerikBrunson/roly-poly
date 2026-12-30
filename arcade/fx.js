// Light, texture and motion shared by the ten games. Everything here is drawn by code and cached, so phones only pay once.
import { seeded, rnd, pick, clamp, lerp, still } from './kit.js';
export const TAU = Math.PI * 2;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
/** Mix two hex colours. */
export const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => clamp(Math.round(lerp(v, q[i], k)), 0, 255).toString(16).padStart(2, '0')).join(''); };
export const lite = (c, k) => mix(c, '#ffffff', k), deep = (c, k) => mix(c, '#140a1e', k);
export const alpha = (c, a) => `rgba(${rgb(c).join()},${a})`;
export const ease = { out: k => 1 - (1 - k) ** 3, in: k => k ** 3, back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, both: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2 };
/** A picture that is painted once per size and `key`, then only copied. Call it before moving the canvas about. */
export function plate() {
  let c, was;
  return (x, w, h, key, paint) => { const s = +(x.getTransform().a || 1).toFixed(2), now = `${w | 0},${h | 0},${s},${key}`; if (now !== was) { was = now; c = canvas(w * s, h * s); const y = c.getContext('2d'); y.scale(s, s); paint(y, w, h); } x.drawImage(c, 0, 0, w, h); };
}
const glows = {}, blob = c => glows[c] ||= (() => { const e = canvas(128, 128), x = e.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, alpha(c, 1)); g.addColorStop(.25, alpha(c, .62)); g.addColorStop(.55, alpha(c, .2)); g.addColorStop(1, alpha(c, 0)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return e; })();
/** Real light: it adds to what is under it. */
export function glow(x, a, b, r, c = '#ffffff', k = 1, mode = 'lighter') { const m = x.globalCompositeOperation, o = x.globalAlpha; x.globalCompositeOperation = mode; x.globalAlpha = o * clamp(k, 0, 1); x.drawImage(blob(c), a - r, b - r, r * 2, r * 2); x.globalCompositeOperation = m; x.globalAlpha = o; }
/** A soft shadow on the ground. */
export function shadow(x, a, b, rx, ry, k = .5) { const o = x.globalAlpha; x.globalAlpha = o * k; x.drawImage(blob('#0a0612'), a - rx * 1.35, b - ry * 1.35, rx * 2.7, ry * 2.7); x.globalAlpha = o; }
const tiles = {};
function tile(kind) {
  if (tiles[kind]) return tiles[kind]; const n = 256, c = canvas(n, n), x = c.getContext('2d'), r = seeded(kind.length * 77 + 5);
  if (kind === 'grain') { const d = x.createImageData(n, n); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 46; } x.putImageData(d, 0, 0); }
  if (kind === 'fibre') for (let i = 0; i < 520; i++) { x.strokeStyle = r() > .5 ? `rgba(255,255,255,${r() * .22})` : `rgba(60,30,0,${r() * .2})`; x.lineWidth = .6 + r(); const a = r() * n, b = r() * n, q = r() * 6; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 8 * Math.cos(q), b + 8 * Math.sin(q), a + 15 * Math.cos(q + .5), b + 15 * Math.sin(q + .5)); x.stroke(); }
  if (kind === 'brush') for (let i = 0; i < 700; i++) { x.fillStyle = r() > .5 ? `rgba(255,255,255,${r() * .16})` : `rgba(40,20,0,${r() * .16})`; const a = r() * n, L = 40 + r() * 180, b = r() * n; x.fillRect(a, b, L, 1); x.fillRect(a - n, b, L, 1); }
  return tiles[kind] = c;
}
/** Lays a texture over a box: 'grain', 'fibre' or 'brush' (brushed metal). */
export function texture(x, kind, a, b, w, h, k = 1, mode = 'overlay') { x.save(); x.globalAlpha *= k; x.globalCompositeOperation = mode; x.beginPath(); x.rect(a, b, w, h); x.clip(); const t = tile(kind); for (let i = a; i < a + w; i += 256) for (let j = b; j < b + h; j += 256) x.drawImage(t, i, j); x.restore(); }
/** Planks of wood with grain and knots. `up` runs the boards top to bottom. */
export function wood(x, a, b, w, h, { c = '#b9783f', board = 58, seed = 1, up = false, gap = .5 } = {}) {
  const r = seeded(seed * 991); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); if (up) { x.translate(a, b + h); x.rotate(-Math.PI / 2); [w, h] = [h, w]; } else x.translate(a, b);
  for (let y = 0; y < h; y += board) {
    const base = mix(c, r() > .5 ? '#ffd9a0' : '#3a1c08', r() * .2), g = x.createLinearGradient(0, y, 0, y + board); g.addColorStop(0, lite(base, .14)); g.addColorStop(.12, base); g.addColorStop(1, deep(base, .16)); x.fillStyle = g; x.fillRect(0, y, w, board + 1);
    const knots = Array.from({ length: 1 + r() * w / 420 | 0 }, () => [r() * w, y + board * (.3 + r() * .4), 5 + r() * 6]); x.lineWidth = 1.1;
    for (let i = 0; i < board / 5; i++) { const y0 = y + 3 + i * 5 + r() * 2; x.strokeStyle = alpha(r() > .3 ? deep(base, .5) : lite(base, .4), .1 + r() * .22); x.beginPath(); for (let q = 0; q <= w + 20; q += 20) { let d = Math.sin(q * .011 + y + i * .3) * 2.4; for (const [m, n, s] of knots) { const e = Math.exp(-((q - m) ** 2) / (s * s * 9)); d += (y0 < n ? -1 : 1) * e * s * 1.1; } x.lineTo(q, y0 + d); } x.stroke(); }
    for (const [m, n, s] of knots) { x.fillStyle = alpha(deep(base, .6), .55); x.beginPath(); x.ellipse(m, n, s, s * .55, 0, 0, 7); x.fill(); x.strokeStyle = alpha(deep(base, .7), .5); x.beginPath(); x.ellipse(m, n, s * 1.5, s * .9, 0, 0, 7); x.stroke(); }
    x.fillStyle = `rgba(20,8,0,${gap})`; x.fillRect(0, y + board - 1.6, w, 2.2);
  } x.restore();
}
/** Gives a flat drawing volume: lit from the upper left, darker at the lower right, with a thin bounce of light. */
export function relit(src, { d = 14, light = .5, dark = .5, sheen = .26 } = {}) {
  const w = src.width, h = src.height, out = canvas(w, h), x = out.getContext('2d'), m = canvas(w, h), y = m.getContext('2d'); x.drawImage(src, 0, 0);
  const rim = (dx, dy, col, k, mode, n = 7) => { for (let i = 1; i <= n; i++) { y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.drawImage(src, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'destination-out'; y.drawImage(src, dx * i / n, dy * i / n); x.globalCompositeOperation = mode; x.globalAlpha = k / n * 1.7; x.drawImage(m, 0, 0); } };
  rim(-d * 1.3, -d * 1.6, '#2a1040', dark, 'multiply'); rim(d * .8, d, '#fff6d8', light, 'soft-light'); rim(-d * .22, -d * .22, '#9fd0ff', light * .5, 'screen', 2);
  y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.drawImage(src, 0, 0); y.globalCompositeOperation = 'source-in'; const g = y.createLinearGradient(0, 0, w * .7, h); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(.5, 'rgba(255,250,225,0)'); g.addColorStop(.62, 'rgba(30,10,60,0)'); g.addColorStop(1, 'rgba(30,10,60,.9)'); y.fillStyle = g; y.fillRect(0, 0, w, h); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = sheen * 2.4; x.drawImage(m, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; return out;
}
/** Darkens the corners of a scene. */
export function vignette(x, w, h, k = .5, c = '#0a0612') { const g = x.createRadialGradient(w / 2, h * .45, Math.min(w, h) * .35, w / 2, h * .5, Math.hypot(w, h) * .62); g.addColorStop(0, alpha(c, 0)); g.addColorStop(1, alpha(c, k)); x.fillStyle = g; x.fillRect(0, 0, w, h); }
export const star = (x, a, b, r, q = r * .42, n = 5, turn = -1.571) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const s = turn + i * Math.PI / n, m = i % 2 ? q : r; x.lineTo(a + Math.cos(s) * m, b + Math.sin(s) * m); } x.closePath(); };
/** Particles with some character. Kinds: chip, spark, smoke, star, drop, coin, paper, leaf. */
export class Fx {
  all = []; rings = []; jolt = 0;
  add(x, y, n, colors, { v = 160, g = 420, r = 4, life = .9, up = 0, kind = 'chip', dir = null, fan = .6, drag = 0, floor = null } = {}) { for (let i = 0; i < n; i++) { const a = dir === null ? Math.random() * TAU : dir + rnd(-fan, fan), s = v * (.25 + Math.random()); const life0 = life * (.6 + Math.random() * .7); this.all.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g, r: r * (.5 + Math.random()), c: pick(colors), t: life0, t0: life0, a: Math.random() * TAU, w: rnd(-9, 9), kind, drag, floor }); } if (this.all.length > 520) this.all = this.all.slice(-520); }
  smoke(x, y, n, c = '#ffffff', o = {}) { this.add(x, y, n, [c], { v: 70, g: -40, r: 22, life: .8, kind: 'smoke', drag: 2.5, ...o }); }
  ring(x, y, r = 120, c = '#ffffff', life = .4, w = 14) { this.rings.push({ x, y, r, c, t: life, t0: life, w }); }
  shake(k) { if (!still) this.jolt = Math.min(1.4, Math.max(this.jolt, k)); }
  /** Moves the canvas for a knock. Call inside save and restore. */
  sway(x, dt, t) { this.jolt = Math.max(0, this.jolt - dt * 2.6); const k = this.jolt ** 2; if (k) { x.translate(Math.sin(t * 71) * k * 16, Math.cos(t * 57) * k * 12); x.rotate(Math.sin(t * 43) * k * .012); } }
  draw(x, dt) {
    this.rings = this.rings.filter(q => (q.t -= dt) > 0); for (const q of this.rings) { const k = 1 - q.t / q.t0; x.save(); x.globalAlpha = (1 - k) * .9; x.strokeStyle = q.c; x.lineWidth = q.w * (1 - k) + 1; x.beginPath(); x.arc(q.x, q.y, q.r * ease.out(k), 0, 7); x.stroke(); x.restore(); }
    this.all = this.all.filter(b => (b.t -= dt) > 0);
    for (const b of this.all) {
      b.vy += b.g * dt; if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; } b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; if (b.floor !== null && b.y > b.floor) { b.y = b.floor; b.vy *= -.35; b.vx *= .6; b.w *= .5; } const k = b.t / b.t0, o = Math.min(1, b.t * 4);
      if (b.kind === 'smoke') { x.save(); x.globalAlpha *= .5 * k; x.drawImage(blob(b.c), b.x - b.r * (2.6 - k * 1.6), b.y - b.r * (2.6 - k * 1.6), b.r * 2 * (2.6 - k * 1.6), b.r * 2 * (2.6 - k * 1.6)); x.restore(); continue; }
      if (b.kind === 'spark') { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = o; x.strokeStyle = b.c; x.lineWidth = b.r * k; x.lineCap = 'round'; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x - b.vx * .045, b.y - b.vy * .045); x.stroke(); x.restore(); continue; }
      x.save(); x.translate(b.x, b.y); x.globalAlpha *= o; x.fillStyle = b.c;
      if (b.kind === 'drop') { x.rotate(Math.atan2(b.vy, b.vx)); x.beginPath(); x.moveTo(-b.r * 2.4, 0); x.quadraticCurveTo(0, -b.r, b.r, 0); x.quadraticCurveTo(0, b.r, -b.r * 2.4, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(0, -b.r * .25, b.r * .25, 0, 7); x.fill(); }
      else if (b.kind === 'star') { x.rotate(b.a * .4); star(x, 0, 0, b.r * (.4 + k)); x.fill(); }
      else if (b.kind === 'coin') { x.scale(Math.abs(Math.cos(b.a)) * .9 + .1, 1); x.fillStyle = '#a86400'; x.beginPath(); x.arc(0, 1.5, b.r, 0, 7); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(0, 0, b.r, 0, 7); x.fill(); x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(-b.r * .2, -b.r * .2, b.r * .5, 0, 7); x.fill(); }
      else if (b.kind === 'paper') { x.rotate(b.a * .3); x.scale(1, Math.cos(b.a)); x.fillRect(-b.r, -b.r * .6, b.r * 2, b.r * 1.2); }
      else if (b.kind === 'leaf') { x.rotate(b.a * .5); x.beginPath(); x.moveTo(-b.r * 1.5, 0); x.quadraticCurveTo(0, -b.r, b.r * 1.5, 0); x.quadraticCurveTo(0, b.r, -b.r * 1.5, 0); x.fill(); }
      else { x.rotate(b.a); x.beginPath(); x.moveTo(-b.r, -b.r * .5); x.lineTo(b.r * .6, -b.r * .8); x.lineTo(b.r, b.r * .4); x.lineTo(-b.r * .4, b.r * .7); x.fill(); x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.moveTo(-b.r, -b.r * .5); x.lineTo(b.r * .6, -b.r * .8); x.lineTo(0, 0); x.fill(); }
      x.restore();
    }
  }
}
/** A see-through layer over a page of buttons, for sparks and coins. It only runs while something is moving. */
export function layer() {
  const c = canvas(1, 1), x = c.getContext('2d'), fx = new Fx(); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:12;pointer-events:none'; document.getElementById('play').append(c); let on = false, last = 0;
  const frame = now => { if (!fx.all.length && !fx.rings.length) { on = false; x.clearRect(0, 0, c.width, c.height); return; } requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, .001, .05); last = now; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); const s = c.width / innerWidth; x.setTransform(s, 0, 0, s, 0, 0); fx.draw(x, dt); };
  const go = () => { if (on) return; on = true; last = performance.now(); const s = Math.min(1.5, devicePixelRatio || 1); c.width = innerWidth * s; c.height = innerHeight * s; requestAnimationFrame(frame); }, mid = el => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  return { at(el, n, colors, o) { fx.add(...mid(el), still ? Math.ceil(n / 4) : n, colors, o); go(); }, ring(el, ...o) { fx.ring(...mid(el), ...o); go(); }, add(...o) { fx.add(...o); go(); }, stop() { c.remove(); fx.all = []; fx.rings = []; } };
}
/** Money that counts up instead of jumping. */
export function countUp(el, from, to, show, ms = 700) { if (still) { el.textContent = show(to); return; } const t0 = performance.now(), step = now => { if (!el.isConnected) return; const k = clamp((now - t0) / ms, 0, 1); el.textContent = show(k < 1 ? Math.round(lerp(from, to, ease.out(k))) : to); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
