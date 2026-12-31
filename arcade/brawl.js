// Doodle Brawl's sums. What you drew is what gets hit: outlines, weapon reach and collisions all come from the pen strokes.
import { fighter } from './rules.js';
/** The outline round a set of points, as a polygon. */
export function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p; const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const h = []; for (const q of l) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())];
}
/** Moves points into the world: turned by `a`, sized by `s`, mirrored when `face` is -1, then put at x, y. */
export const pose = (pts, { x = 0, y = 0, a = 0, s = 1, face = 1 }) => { const c = Math.cos(a), n = Math.sin(a); return pts.map(([p, q, r = 0]) => [x + (p * c - q * n) * s * face, y + (p * n + q * c) * s, r * s]); };
const away = (px, py, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - ax - dx * k, py - ay - dy * k); };
export const inside = (x, y, poly) => { let on = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
/** The first circle [x, y, r] that touches the polygon, or null. */
export function touch(circles, poly) { if (!poly.length) return null; for (const c of circles) { if (inside(c[0], c[1], poly)) return c; for (let i = 0; i < poly.length; i++) if (away(c[0], c[1], poly[i], poly[(i + 1) % poly.length]) <= c[2]) return c; } return null; }
export const GRIP = [.5, .84];
/** Pen strokes as circles measured from `o`, thinned to about `n`. */
export function dots(strokes, o, n = 46) { const all = strokes.flatMap(s => s.pts.map(([x, y]) => [x - o[0], y - o[1], s.w / 2])); const step = Math.max(1, all.length / n), out = []; for (let i = 0; i < all.length; i += step) out.push(all[i | 0]); if (all.length) out.push(all.at(-1)); return out; }
/** Strokes that touch each other make one eye, so each eye can blink by itself. */
export function groups(strokes, gap = .035) {
  const box = s => s.pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [9, 9, -9, -9]), list = strokes.map(s => ({ strokes: [s], b: box(s) })); for (let go = true; go;) { go = false; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const p = list[i].b, q = list[j].b; if (p[0] - gap < q[2] && q[0] - gap < p[2] && p[1] - gap < q[3] && q[1] - gap < p[3]) { list[i] = { strokes: [...list[i].strokes, ...list[j].strokes], b: [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])] }; list.splice(j, 1); go = true; j--; } } } return list;
}
/** How a drawn weapon behaves. Long ones reach, heavy ones hurt and are slow, spiky ones bite. */
export function arms(strokes, type) {
  const f = fighter(strokes); let ink = 0, reach = 0; for (const s of strokes) s.pts.forEach(([x, y], i) => { reach = Math.max(reach, Math.hypot(x - GRIP[0], y - GRIP[1])); if (i) ink += Math.hypot(x - s.pts[i - 1][0], y - s.pts[i - 1][1]) * (s.w > .05 ? 1.6 : 1); });
  const heavy = Math.min(1, ink / 3), thrown = type === 'throw'; return { hit: Math.round(5 + heavy * 13 + Math.min(6, f.hit * .22)) * (thrown ? .8 : 1), wait: (thrown ? .62 : .4) + heavy * .42, reach, heavy, burn: f.burn, heal: f.heal, luck: f.luck, shield: f.shield };
}
const list = v => Array.isArray(v) ? v.filter(s => s && Array.isArray(s.pts) && s.pts.length && s.pts.every(p => Array.isArray(p) && p.length > 1 && p.every(Number.isFinite)) && s.w > 0 && typeof s.c === 'string') : [];
export const BLANK = () => ({ body: [], eyes: [], mouth: [], gun: [], dots: [], type: 'swing', name: '', wins: 0, ink: 5.5 });
/** A saved monster, with anything broken left out. */
export const wake = s => { const b = BLANK(); if (!s || typeof s !== 'object') return b; for (const k of ['body', 'eyes', 'mouth', 'gun']) b[k] = list(s[k]); b.dots = Array.isArray(s.dots) ? s.dots.filter(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) : []; if (s.type === 'throw') b.type = 'throw'; b.name = String(s.name || '').slice(0, 24); b.wins = Math.max(0, s.wins | 0); b.ink = Math.max(5.5, +s.ink || 0); return b; };
