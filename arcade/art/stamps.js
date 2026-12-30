// The desk, the catalogue and the tools for Perforated.
import { seeded } from '../kit.js';
import { canvas, wood, texture, glow, vignette, relit, lite, deep } from '../fx.js';
const url = (w, h, f, type = 'image/jpeg') => { const c = canvas(w, h); f(c.getContext('2d'), w, h); return `url(${c.toDataURL(type, .85)})`; };
let kept; /** Backgrounds as pictures, painted once. */
export const surfaces = () => kept ||= {
  desk: url(460, 920, (x, w, h) => { wood(x, 0, 0, w, h, { c: '#5d3420', board: 96, seed: 11 }); glow(x, w * .5, h * .24, w * .95, '#ffd592', .62, 'soft-light'); vignette(x, w, h, .62, '#140804'); }),
  mat: url(640, 520, (x, w, h) => { const g = x.createRadialGradient(w / 2, h * .4, 20, w / 2, h / 2, w * .7); g.addColorStop(0, '#2f7352'); g.addColorStop(.6, '#1b4a34'); g.addColorStop(1, '#0c2418'); x.fillStyle = g; x.fillRect(0, 0, w, h); texture(x, 'grain', 0, 0, w, h, .9); x.strokeStyle = 'rgba(190,235,205,.14)'; x.lineWidth = 1; for (let i = 20; i < w; i += 25) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 10; i < h; i += 25) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }),
  lit: url(640, 520, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * .62); g.addColorStop(0, '#fffdf0'); g.addColorStop(.45, '#ffeeb0'); g.addColorStop(1, '#d89a3c'); x.fillStyle = g; x.fillRect(0, 0, w, h); }),
  paper: url(420, 200, (x, w, h) => { x.fillStyle = '#f3e8cc'; x.fillRect(0, 0, w, h); texture(x, 'fibre', 0, 0, w, h, .9); x.strokeStyle = 'rgba(150,110,60,.22)'; for (let i = 28; i < h; i += 24) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } const r = seeded(6); for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(140,85,30,.16)'; x.lineWidth = 5; x.beginPath(); x.arc(w - 40 + r() * 20, 30, 40 + r() * 5, 0, 7); x.stroke(); } }),
};
/** Old paper: fibres, a little foxing, a worn corner. */
export function age(x, w, h, seed) { const r = seeded(seed); x.save(); x.globalCompositeOperation = 'source-atop'; texture(x, 'fibre', 0, 0, w, h, .8, 'source-atop'); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,240,.22)'); g.addColorStop(.5, 'rgba(255,240,200,0)'); g.addColorStop(1, 'rgba(120,70,20,.16)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const a = r() * w, b = r() * h, q = 4 + r() * 16, k = x.createRadialGradient(a, b, 0, a, b, q); k.addColorStop(0, 'rgba(150,95,40,.2)'); k.addColorStop(1, 'rgba(150,95,40,0)'); x.fillStyle = k; x.fillRect(a - q, b - q, q * 2, q * 2); } x.restore(); }
const svg = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
export const ICON = {
  glass: svg('<path d="M30 30l13 13" stroke="#5a3010" stroke-width="8" stroke-linecap="round"/><path d="M30 30l13 13" stroke="#b9713a" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="20" r="14" fill="#d8f2ff" stroke="#8a6020" stroke-width="5"/><circle cx="20" cy="20" r="14" fill="none" stroke="#f0cf7a" stroke-width="2.4"/><path d="M12 17a9 9 0 0 1 8-7" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round"/>'),
  lamp: svg('<path d="M14 26L4 44h28z" fill="#ffe88a" opacity=".75"/><path d="M30 44h14M37 44V30L24 12" stroke="#26343a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 28L20 6l14 8-10 18z" fill="#d5402c" stroke="#5a120a" stroke-width="2"/><path d="M17 20l5-10" stroke="#ff9a86" stroke-width="3" stroke-linecap="round"/>'),
  gauge: svg('<path d="M5 15h38v18H5z" fill="#f4e3b0" stroke="#5a4210" stroke-width="2.500"/><path d="M9 15v8M14 15v5M19 15v8M24 15v5M29 15v8M34 15v5M39 15v8" stroke="#5a4210" stroke-width="2"/><path d="M8 29h32" stroke="#c7362b" stroke-width="2"/>'),
};
