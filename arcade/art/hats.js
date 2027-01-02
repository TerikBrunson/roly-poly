// What pets wear, and how a shiny one is coloured. Everything stands on 0,0 and looks left, like the pets do.
import { mine, stamp } from './mine.js';
const r = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); };
/* Where things go on each pet: middle and height of the top of the head, the eyes, the mouth, and the neck with its width. */
const ON = {
  wood: [[-3, -12], [[-5], -10], [-5, -7], [-3, -6, 6]], fish: [[-4, -11], [[-6, -3], -10], [-6, -6], [-2, -5, 8]], cook: [[0, -11], [[-2, 1], -5], [0, -2], [0, 0, 8]], fight: [[-3, -9], [[-6], -7], [-7, -4], [-1, -4, 5]], mine: [[0, -10], [[-2, 1], -7], [-1, -4], [0, -2, 10]], smith: [[0, -10], [[-1, 2], -9], [0, -6], [0, -4, 7]],
  farm: [[0, -9], [[-2, 1], -7], [0, -4], [0, -2, 8]], steal: [[-3, -13], [[-4], -12], [-5, -9], [-2, -8, 5]], brew: [[0, -10], [[-2, 1], -6], [0, -3], [0, -1, 9]], pray: [[0, -13], [[-3, 0], -9], [-1, -5], [0, -2, 9]], crab: [[0, -9], [[-2, 2], -9], [0, -5], [0, -2, 8]],
};
const cone = (x, h, w, a, b) => { for (let i = 0; i < h; i++) { const k = Math.max(1, Math.round(w * (1 - i / h))); r(x, -k / 2, -1 - i, k, 1, i % 3 === 1 ? b : a); } };
export const HAT = {
  bow: x => { r(x, -4, -4, 3, 4, '#e8323a'); r(x, 2, -4, 3, 4, '#e8323a'); r(x, -4, -4, 3, 1, '#ff8a86'); r(x, 2, -4, 3, 1, '#ff8a86'); r(x, -1, -3, 3, 2, '#a81a26'); },
  cone: (x, t) => { cone(x, 9, 7, '#4fa8f0', '#ffe25a'); r(x, -1, -11 + (Math.sin(t * 6) > 0 ? 1 : 0), 2, 2, '#ff6aa8'); },
  daisy: x => { r(x, 0, -4, 1, 4, '#4a9a3a'); r(x, -1, -8, 3, 5, '#ffffff'); r(x, -2, -7, 5, 3, '#ffffff'); r(x, 0, -6, 1, 1, '#ffb52e'); },
  wool: x => { r(x, -4, -2, 8, 2, '#f4ead0'); r(x, -3, -5, 6, 3, '#c8402e'); r(x, -3, -4, 6, 1, '#f0785a'); r(x, -2, -6, 4, 1, '#c8402e'); r(x, -1, -8, 2, 2, '#f4ead0'); },
  chef: x => { r(x, -3, -3, 7, 3, '#dfe4ee'); r(x, -4, -7, 9, 4, '#ffffff'); r(x, -3, -8, 3, 1, '#ffffff'); r(x, 1, -8, 3, 1, '#ffffff'); r(x, -1, -6, 1, 3, '#cfd6e4'); r(x, 2, -6, 1, 3, '#cfd6e4'); },
  tri: x => { r(x, -6, -2, 12, 2, '#2a2438'); r(x, -4, -5, 8, 3, '#3a3250'); r(x, -2, -6, 4, 1, '#3a3250'); r(x, -6, -3, 2, 1, '#ffd23f'); r(x, 4, -3, 2, 1, '#ffd23f'); r(x, -4, -2, 8, 1, '#ffd23f'); r(x, -1, -5, 3, 2, '#ffffff'); r(x, -1, -4, 1, 1, '#2a2438'); r(x, 1, -4, 1, 1, '#2a2438'); },
  horn: x => { r(x, -3, -4, 7, 4, '#8f9cb0'); r(x, -2, -5, 5, 1, '#c8d2e0'); r(x, -3, -1, 7, 1, '#c89a3a'); for (const q of [-1, 1]) { const a = q < 0 ? -5 : 4; r(x, a, -4, 2, 2, '#fff0cc'); r(x, a + q, -7, 1, 4, '#fff0cc'); } },
  wiz: (x, t) => { r(x, -6, -1, 12, 1, '#3a4ac0'); cone(x, 10, 7, '#4a5ae0', '#4a5ae0'); r(x, 1, -11, 3, 1, '#4a5ae0'); r(x, -3, -2, 6, 1, '#ffd23f'); r(x, -1, -5, 1, 1, '#ffe98a'); if (Math.sin(t * 5) > 0) r(x, 1, -7, 1, 1, '#ffe98a'); },
  prop: (x, t) => { r(x, -3, -3, 3, 3, '#e8323a'); r(x, 0, -3, 4, 3, '#2f8fe8'); r(x, -2, -4, 5, 1, '#ffd23f'); r(x, -5, -1, 2, 1, '#e8323a'); r(x, 0, -6, 1, 2, '#c8d2e0'); const w = [9, 5, 1, 5][Math.floor(t * 12) % 4]; r(x, -(w >> 1), -7, w, 1, '#8fe05a'); },
  top: x => { r(x, -5, -1, 11, 1, '#15121e'); r(x, -3, -8, 7, 7, '#2a2638'); r(x, -3, -8, 1, 7, '#4a4660'); r(x, -3, -3, 7, 2, '#c8283a'); },
  cake: (x, t) => { r(x, -5, -4, 10, 4, '#e8a86a'); r(x, -5, -5, 10, 2, '#ff9ac8'); r(x, -4, -3, 1, 1, '#ff9ac8'); r(x, 1, -3, 1, 2, '#ff9ac8'); r(x, -5, -1, 10, 1, '#fff6e0'); r(x, 0, -8, 1, 3, '#8fd8ff'); r(x, 0, -10 + (Math.sin(t * 14) > 0 ? 0 : 1), 1, 2, '#ffd23f'); },
  crown: (x, t) => { r(x, -4, -3, 9, 3, '#ffc42e'); for (const q of [-4, 0, 4]) r(x, q, -6, 1, 3, '#ffe25a'); r(x, -2, -4, 1, 1, '#ffe25a'); r(x, 2, -4, 1, 1, '#ffe25a'); r(x, -3, -2, 1, 1, '#e8323a'); r(x, 0, -2, 1, 1, '#4fd0ff'); r(x, 3, -2, 1, 1, '#5ae07a'); r(x, [-4, 0, 4][Math.floor(t * 3) % 3], -7, 1, 1, '#ffffff'); },
  halo: (x, t) => { const b = Math.round(Math.sin(t * 2.5)); r(x, -3, -6 + b, 7, 1, '#fff6b8'); r(x, -5, -5 + b, 2, 1, '#ffe25a'); r(x, 4, -5 + b, 2, 1, '#ffe25a'); r(x, -3, -4 + b, 7, 1, '#ffc42e'); },
  lob: (x, t) => { const c = Math.sin(t * 7) > 0 ? 1 : 0; r(x, -2, -4, 6, 3, '#f05a3a'); r(x, -2, -4, 6, 1, '#ff9a7a'); r(x, 4, -3, 2, 2, '#c8351e'); r(x, -5, -7 - c, 2, 3, '#f05a3a'); r(x, 1, -7 - (1 - c), 2, 3, '#f05a3a'); r(x, -4, -4, 2, 1, '#c8351e'); r(x, -1, -4, 1, 1, '#1b1420'); for (const q of [-1, 1, 3]) r(x, q, -1, 1, 1, '#c8351e'); },
  specs: (x, t, [e, y]) => { for (const q of e) { r(x, q - 1, y - 1, 3, 1, '#e8c04a'); r(x, q - 1, y + 2, 3, 1, '#e8c04a'); r(x, q - 1, y, 1, 2, '#e8c04a'); r(x, q + 1, y, 1, 2, '#e8c04a'); } r(x, e.at(-1) + 2, y, 2, 1, '#e8c04a'); },
  tash: (x, t, e, [a, b]) => { r(x, a - 2, b, 5, 2, '#2a1810'); r(x, a - 4, b - 1, 2, 2, '#2a1810'); r(x, a + 3, b - 1, 2, 2, '#2a1810'); r(x, a, b + 1, 1, 1, '#c98a5a'); r(x, a - 2, b, 2, 1, '#7a4a2e'); r(x, a + 1, b, 2, 1, '#7a4a2e'); },
  shade: (x, t, [e, y]) => { r(x, e[0] - 1, y, e.at(-1) - e[0] + 5, 1, '#15121e'); for (const q of e) { r(x, q - 1, y, 3, 2, '#15121e'); r(x, q - 1, y, 1, 1, '#8fb0ff'); } },
  star: (x, t, [e, y]) => { for (const q of e) { r(x, q, y - 1, 1, 4, '#ff5aa0'); r(x, q - 1, y, 3, 2, '#ff5aa0'); r(x, q, y, 1, 1, '#ffe98a'); } r(x, e.at(-1) + 2, y, 2, 1, '#ff5aa0'); },
  scarf: (x, t, e, m, [a, b, w]) => { const n = a - (w >> 1); for (let i = 0; i < w; i++) r(x, n + i, b - 1, 1, 2, i >> 1 & 1 ? '#fff0d0' : '#2f9a6a'); r(x, n + w - 2, b + 1, 2, 2, '#2f9a6a'); r(x, n + w - 2, b + 2, 2, 1, '#fff0d0'); },
  tie: (x, t, e, m, [a, b]) => { r(x, a - 3, b - 1, 2, 3, '#7a3ad0'); r(x, a + 2, b - 1, 2, 3, '#7a3ad0'); r(x, a - 1, b, 3, 1, '#b48af0'); },
  bell: (x, t, e, m, [a, b, w]) => { r(x, a - (w >> 1), b - 1, w, 1, '#c8283a'); const q = Math.sin(t * 7) > .6 ? 1 : 0; r(x, a - 1 + q, b, 3, 2, '#ffd23f'); r(x, a + q, b + 2, 1, 1, '#8a5a10'); },
  gold: (x, t, e, m, [a, b, w]) => { for (let i = 0; i < w; i++) r(x, a - (w >> 1) + i, b - 1 + (i > 0 && i < w - 1 ? 1 : 0), 1, 1, i & 1 ? '#ffe98a' : '#e0a01e'); r(x, a - 2, b + 1, 4, 3, '#ffc42e'); r(x, a - 1, b, 2, 1, '#ffc42e'); r(x, a - 1, b + 1, 1, 1, '#ffffff'); r(x, a + 1, b + 3, 1, 1, '#b8780e'); },
};
const DUMMY = [[0, 0], [[-2, 1], -4], [0, -3], [0, -2, 8]], draw = (x, id, t, [, e, m, n], top) => { x.save(); if (top) x.translate(top[0], top[1]); mine('hat:' + id) ? stamp(x, 'hat:' + id, t) : HAT[id](x, t, e, m, n); x.restore(); };
/** One thing by itself. */
export const alone = (x, id, t = 1) => draw(x, id, t, DUMMY);
/* A shiny one: every colour moves round the wheel, and greys get a colour of their own. Worked out dot by dot, so it also suits art somebody drew. */
const TURN = { wood: [150, 190], fish: [170, 320], cook: [190, 200], fight: [0, 45], mine: [150, 285], smith: [0, 42], farm: [200, 200], steal: [120, 350], brew: [150, 280], pray: [130, 330], crab: [215, 220] }, known = {};
const shift = (k, c) => known[k + c] ??= (() => {
  const v = [c >> 16 & 255, c >> 8 & 255, c & 255].map(q => q / 255), hi = Math.max(...v), lo = Math.min(...v), l = (hi + lo) / 2, d = hi - lo; if (l < .14 || l > .97) return c;
  let sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : hi === v[0] ? (v[1] - v[2]) / d % 6 : hi === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4; if (sat < .3) { h = TURN[k][1] / 60; sat = .62; } else h += TURN[k][0] / 60;
  h = (h % 6 + 6) % 6; const q = Math.min(.93, l * 1.06 + .03), C = (1 - Math.abs(2 * q - 1)) * Math.min(1, sat + .1), X = C * (1 - Math.abs(h % 2 - 1)), m = q - C / 2; return [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][h | 0].reduce((a, n) => a << 8 | Math.round((n + m) * 255), 0);
})();
let pad = null; const W = 100, H = 90;
function shiny(x, k, paint, t) {
  pad ||= Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true }); pad.clearRect(0, 0, W, H); pad.save(); pad.translate(W / 2, H - 6); paint(pad); pad.restore(); const im = pad.getImageData(0, 0, W, H), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const c = shift(k, d[i] << 16 | d[i + 1] << 8 | d[i + 2]); d[i] = c >> 16; d[i + 1] = c >> 8 & 255; d[i + 2] = c & 255; } pad.putImageData(im, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(pad.canvas, -W / 2, 6 - H);
}
/** A pet with everything it has on. `look` is { shiny, head, face, neck }; `s` is 1 on the up-beat of a step. */
export function dressed(x, k, s, t, look = {}, PET) {
  const own = mine('pet:' + k), paint = y => own ? stamp(y, 'pet:' + k, t) : PET[k](y, s, t); look.shiny ? shiny(x, k, paint, t) : paint(x);
  const up = own ? 0 : k === 'pray' ? Math.round(Math.sin(t * 3) * 1.5 - 2) : -s, a = ON[k], fit = own ? [[0, -own[5]], [a[1][0], Math.round(-own[5] * .7)], [0, Math.round(-own[5] * .5)], [0, Math.round(-own[5] * .35), a[3][2]]] : a;
  const at = own ? [fit[0], [a[1][0], fit[1][1]], fit[2], fit[3]] : fit; x.save(); x.translate(0, up); for (const q of ['neck', 'face']) if (look[q]) draw(x, look[q], t, at); if (look.head) draw(x, look.head, t, at, at[0]); x.restore();
  if (look.shiny) { const n = Math.floor(t * 2.2) % 5, [a1, b1] = [[-8, -11], [6, -13], [8, -4], [-9, -3], [1, -16]][n], big = t * 2.2 % 1 < .5; r(x, a1, b1, 1, 1, '#ffffff'); if (big) { r(x, a1 - 1, b1, 3, 1, '#fff6c8'); r(x, a1, b1 - 1, 1, 3, '#fff6c8'); } }
}
