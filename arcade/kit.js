// Shared by the ten arcade games: sound, saving, a self-sizing canvas, and small helpers.
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a), int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const shuffle = (a, random = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Repeatable random numbers from a seed. */
export const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const money = n => (n < 0 ? '-$' : '$') + (Math.abs(n) >= 100 || Number.isInteger(n) ? Math.round(Math.abs(n)).toLocaleString('en-US') : Math.abs(n).toFixed(2));
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('arcade:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('arcade:' + k, JSON.stringify(v)); } catch {} } };
export const still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let ac, muted = false; try { muted = localStorage.getItem('muted') === '1'; } catch {}
export const sound = { get off() { return muted; }, flip() { muted = !muted; try { localStorage.setItem('muted', muted ? '1' : '0'); } catch {} } };
const audio = () => { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); return ac; };
export function tone(f, to = f, len = .15, type = 'triangle', vol = .13, wait = 0) {
  if (muted) return; try { const a = audio(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(a.destination); o.start(t); o.stop(t + len); } catch {}
}
/** A puff of noise: tearing, splashing, thuds. */
export function hiss(len = .2, freq = 1800, vol = .2, wait = 0, type = 'bandpass') {
  if (muted) return; try { const a = audio(), n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0), g = a.createGain(), q = a.createBiquadFilter(), t = a.currentTime + wait; for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; q.type = type; q.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(q).connect(g).connect(a.destination); n.start(t); } catch {}
}
export const chord = (notes, gap = .08, type = 'triangle') => notes.forEach((f, i) => tone(f, f, .22, type, .12, i * gap));
export const good = () => chord([523, 659, 784]), great = () => chord([523, 659, 784, 1047, 1319], .09), bad = () => { tone(210, 170, .18, 'square', .06); tone(150, 110, .28, 'square', .06, .15); }, tick = () => tone(900, 700, .04, 'square', .05), coin = () => { tone(990, 990, .06, 'sine', .1); tone(1320, 1320, .16, 'sine', .1, .06); };

/** True while the help is open or the page is out of sight, so no clock runs down. */
export const paused = () => document.hidden || !!document.querySelector('dialog[open]');
/** A canvas that fills its box and calls draw(ctx, w, h, dt, seconds) every frame until stopped. */
export function stage(box, draw, { max = 2, pixel } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'stage'; box.append(c); let on = true, last = performance.now(), W = 0, H = 0, S = 1; const t0 = last;
  const fit = () => { const w = box.clientWidth, h = box.clientHeight, s = pixel ? 1 / pixel : Math.min(max, devicePixelRatio || 1); if (w === W && h === H && s === S) return; W = w; H = h; S = s; c.width = Math.round(w * s); c.height = Math.round(h * s); };
  const frame = now => { if (!on) return; requestAnimationFrame(frame); fit(); if (!W || !H) return; if (paused()) { last = now; return; } const dt = clamp((now - last) / 1000, .001, .05); last = now; x.setTransform(S, 0, 0, S, 0, 0); draw(x, W, H, dt, (now - t0) / 1000); }; requestAnimationFrame(frame);
  return { c, x, get w() { return W; }, get h() { return H; }, at(e) { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, stop() { on = false; c.remove(); } };
}
/** Pointer drag on an element: down(p) and then move(p), up(p). */
export function drag(el, down, move, up) {
  let id = null; const at = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, cx: e.clientX, cy: e.clientY, e }; };
  el.addEventListener('pointerdown', e => { if (id !== null) return; if (down(at(e)) === false) return; id = e.pointerId; try { el.setPointerCapture(id); } catch {} });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) move?.(at(e)); }); const end = e => { if (e.pointerId !== id) return; id = null; up?.(at(e)); }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
export function toast(text, ms = 2200) { const t = document.getElementById('toast'); t.textContent = text; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms); }
/** Little bits flying everywhere, on any canvas. */
export class Bits {
  all = [];
  add(x, y, n, colors, { v = 160, g = 420, r = 4, life = .9, up = 0 } = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.3 + Math.random()); this.all.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g, r: r * (.5 + Math.random()), c: pick(colors), t: life * (.6 + Math.random() * .7), a, w: rnd(-9, 9) }); } if (this.all.length > 420) this.all = this.all.slice(-420); }
  draw(x, dt) { this.all = this.all.filter(b => (b.t -= dt) > 0); for (const b of this.all) { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.globalAlpha = Math.min(1, b.t * 3); x.fillStyle = b.c; x.beginPath(); x.ellipse(0, 0, b.r, b.r * .6, 0, 0, 7); x.fill(); x.restore(); } }
}
export const icon = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const I = { x: icon('<path d="M6 6l12 12M18 6L6 18"/>'), yes: icon('<path d="M4 13l5 5L20 6"/>'), maybe: icon('<path d="M4 12h16"/>'), turn: icon('<path d="M20 12a8 8 0 1 1-3-6.200M20 3v5h-5"/>'), back: icon('<path d="M15 5l-7 7 7 7"/>') };
/** Brings the page up to date without replacing buttons, so a tap that is half done still lands. */
export function morph(a, b) { if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b); if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; } for (const q of [...a.attributes]) if (!b.hasAttribute(q.name)) a.removeAttribute(q.name); for (const q of b.attributes) if (a.getAttribute(q.name) !== q.value) a.setAttribute(q.name, q.value); const p = [...a.childNodes], n = [...b.childNodes]; n.forEach((c, i) => p[i] ? morph(p[i], c) : a.append(c)); p.slice(n.length).forEach(c => c.remove()); }
/** Puts new HTML into an element that way. */
export const put = (el, html) => { const t = document.createElement(el.tagName); t.innerHTML = html; const a = [...el.childNodes], b = [...t.childNodes]; b.forEach((c, i) => a[i] ? morph(a[i], c) : el.append(c)); a.slice(b.length).forEach(c => c.remove()); };
