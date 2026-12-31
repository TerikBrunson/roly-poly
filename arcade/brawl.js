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
export const BLANK = () => ({ body: [], eyes: [], mouth: [], gun: [], dots: [], type: 'swing', name: '', wins: 0, ink: 5.5, perks: [] });
/** A saved monster, with anything broken left out. */
export const wake = s => { const b = BLANK(); if (!s || typeof s !== 'object') return b; for (const k of ['body', 'eyes', 'mouth', 'gun']) b[k] = list(s[k]); b.dots = Array.isArray(s.dots) ? s.dots.filter(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) : []; if (s.type === 'throw') b.type = 'throw'; b.name = String(s.name || '').slice(0, 24); b.wins = Math.max(0, s.wins | 0); b.ink = Math.max(5.5, +s.ink || 0); b.perks = Array.isArray(s.perks) ? s.perks.filter(p => PERKS[p]) : []; return b; };
/** What a win can earn. A monster keeps them until it loses. */
export const PERKS = {
  tough: { name: 'Thick outline', how: '30 more health', max: 5 }, quick: { name: 'Extra legs', how: 'Runs faster', max: 3 }, strong: { name: 'Sharp crayons', how: 'Hits a fifth harder', max: 5 },
  spring: { name: 'Springs', how: 'Jump again in the air', max: 1 }, loud: { name: 'Megaphone', how: 'Scream fills up twice as fast', max: 2 }, spikes: { name: 'Spikes', how: 'Anything that hits you gets hurt too', max: 2 }, boots: { name: 'Big boots', how: 'Landing on heads hurts twice as much', max: 2 },
};
/** Three different things to choose from, never one that is already full. `r` gives numbers from 0 to 1. */
export function offer(have, r = Math.random) { const l = Object.keys(PERKS).filter(k => have.filter(q => q === k).length < PERKS[k].max), out = []; while (out.length < 3 && l.length) out.push(l.splice(Math.floor(r() * l.length), 1)[0]); return out; }
export const boost = have => { const n = k => have.filter(q => q === k).length; return { hp: n('tough') * 30, speed: n('quick') * 2.5, hit: 1 + n('strong') * .2, jumps: 1 + n('spring'), loud: 1 + n('loud'), spikes: n('spikes') * 8, stomp: 1 + n('boots') }; };
export const MOVES = ['charge', 'spit', 'jump', 'dig', 'rain'];
/** Who comes next. New opponents know one trick, later ones three, and every fifth one is a champion. */
export function rival(wins, seed) {
  const champ = wins % 5 === 4, n = Math.min(3, 1 + (wins > 1) + (wins > 4) + (champ ? 1 : 0)), pool = wins < 1 ? ['charge'] : wins < 3 ? MOVES.slice(0, 3) : MOVES, moves = []; for (let i = 0; moves.length < Math.min(n, pool.length); i++) { const m = pool[(seed + i) % pool.length]; if (!moves.includes(m)) moves.push(m); }
  return { champ, moves, hp: Math.round((58 + wins * 24) * (champ ? 1.35 : 1)), hit: 8 + wins * 1.8, size: champ ? 1.3 : 1 };
}
/** The wall of old monsters: best first, one entry for each drawing, twelve at most. */
export function hang(wall, m, always = false) { if (!m.body.length || m.wins < 1 && !always) return wall; const same = q => JSON.stringify(q.body[0]) === JSON.stringify(m.body[0]), old = wall.find(same), keep = old && old.wins > m.wins ? { ...m, wins: old.wins } : m; const rest = wall.filter(q => !same(q)).sort((a, b) => b.wins - a.wins).slice(0, always ? 11 : 12); return [...rest, structuredClone(keep)].sort((a, b) => b.wins - a.wins).slice(0, 12); }
/* A drawing in a link. Strokes are thinned, and every point becomes four characters. */
const PENS = ['black', 'red', 'blue', 'green', 'yellow', 'pink'], A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', two = v => { const n = Math.round(Math.max(0, Math.min(1, v)) * 4095); return A64[n >> 6] + A64[n & 63]; }, one = s => (A64.indexOf(s[0]) * 64 + A64.indexOf(s[1])) / 4095;
const thin = pts => { const n = Math.min(pts.length, Math.max(2, Math.min(24, Math.ceil(pts.length / 2)))); return n < 2 ? pts : Array.from({ length: n }, (_, i) => pts[Math.round(i * (pts.length - 1) / (n - 1))]); };
export function post(m) { const pack = l => l.slice(0, 60).map(s => `${Math.max(0, PENS.indexOf(s.c))}${two(s.w)}${thin(s.pts).map(([x, y]) => two(x) + two(y)).join('')}`).join('.'); return [encodeURIComponent(m.name).replace(/[.~!*'()]/g, c => '%' + c.charCodeAt(0).toString(16)), m.type === 'throw' ? 't' : 's', Math.min(99, m.wins), pack(m.body), pack(m.eyes), pack(m.mouth), pack(m.gun), m.dots.slice(0, 6).map(([x, y]) => two(x) + two(y)).join('')].join('~'); }
/** The monster in a link, or null if somebody has been at it. */
export function unpost(text) {
  try { const p = String(text).split('~'); if (p.length !== 8 || text.length > 30000) return null; const pts = t => { if (!/^([\w-]{4})+$/.test(t)) throw 0; return t.match(/.{4}/g).slice(0, 60).map(q => [one(q), one(q.slice(2))]); }, open = t => t ? t.split('.').slice(0, 60).map(s => ({ c: PENS[+s[0]] || 'black', w: Math.max(.01, Math.min(.12, one(s.slice(1, 3)))), pts: pts(s.slice(3)), n: 0 })) : [];
    const m = wake({ name: decodeURIComponent(p[0]), type: p[1] === 't' ? 'throw' : 'swing', wins: Math.min(99, +p[2] | 0), body: open(p[3]), eyes: open(p[4]), mouth: open(p[5]), gun: open(p[6]), dots: p[7] ? pts(p[7]) : [] }); return m.body.length ? m : null; } catch { return null; }
}
