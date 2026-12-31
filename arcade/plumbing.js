// Royal Flush's sums: where he goes, what he picks up, and what the plunger fixes. Sides are bits: up 1, right 2, down 4, left 8.
import { seeded, shuffle } from './kit.js';
import { pipes } from './rules.js';
export const SIDE = { 1: [0, -1, 4], 2: [1, 0, 8], 4: [0, 1, 1], 8: [-1, 0, 2] };
export const TREATS = { corn: { name: 'Corn', pts: 10 }, paper: { name: 'Loo roll', pts: 15 }, fish: { name: 'Goldfish', pts: 25 }, duck: { name: 'Rubber duck', pts: 40 }, ring: { name: 'Lost ring', pts: 80 }, double: { name: 'Double' }, turbo: { name: 'Turbo' }, rat: { name: 'Rat' } };
export const KIT = { plunger: { name: 'Plunger', cost: 60, how: 'Fixes the next wrong pipe' }, wrench: { name: 'Power wrench', cost: 140, how: 'Fixes the next four at once' }, sauce: { name: 'Hot sauce', cost: 90, how: 'Next ride: twice as fast, double points' }, magnet: { name: 'Magnet', cost: 110, how: 'Next ride: grabs things one pipe away' }, clock: { name: 'Hold it in', cost: 50, how: '15 more seconds' }, towel: { name: 'Spare towel', cost: 220, how: 'Saves the bathroom once' } };
/** One pipe further. `at` is the square and the side he comes in by. Says 'leak', 'home', or where he is next. */
export function next(p, grid, at, seen = new Set()) {
  const { a, b, enter } = at; if (a < 0 || b < 0 || a >= p.w || b >= p.h) return { end: 'leak' }; const i = b * p.w + a, m = grid[i]; if (!(m & enter) || seen.has(i) && m !== 15) return { end: 'leak' }; // only a cross can be passed twice
  const straight = SIDE[enter][2], opts = [1, 2, 4, 8].filter(s => m & s && s !== enter); if (b === p.h - 1 && a === p.to && opts.includes(4)) return { end: 'home', out: 4 };
  const joins = s => { const [x, y, back] = SIDE[s], c = a + x, d = b + y, j = d * p.w + c; return c >= 0 && d >= 0 && c < p.w && d < p.h && grid[j] & back && (!seen.has(j) || grid[j] === 15); };
  // A cross only ever goes straight over. Anywhere else: straight on if it can, or whichever way is joined up.
  const out = m === 15 ? straight : opts.includes(straight) && joins(straight) ? straight : opts.find(joins) ?? opts[0]; if (!out) return { end: 'leak' };
  const [x, y, back] = SIDE[out]; return { out, to: { a: a + x, b: b + y, enter: back } };
}
/** The whole ride as the pipes stand now. */
export function trace(p, grid) {
  const path = [], seen = new Set(); let at = { a: p.from, b: 0, enter: 1 };
  for (let k = 0; k < p.w * p.h * 2; k++) { const r = next(p, grid, at, seen); if (r.end === 'leak') return { path, ok: false }; const i = at.b * p.w + at.a; path.push({ ...at, out: r.out, i }); if (r.end === 'home') return { path, ok: true }; seen.add(i); at = r.to; }
  return { path, ok: false };
}
/** A level with forks, treats and, later on, rats. The way through always exists. */
export function plumb(level, seed) {
  const r = seeded(seed + 5), p = pipes(Math.min(6, 4 + (level / 3 | 0)), Math.min(8, 5 + (level / 3 | 0)), seed), on = new Set(p.route.map(([a, b]) => b * p.w + a)), back = [...p.solved];
  for (let i = 0; i < p.solved.length; i++) { const k = r(); if (!on.has(i)) p.solved[i] = k < .34 ? 7 : k < .46 ? 15 : p.solved[i]; else if (k < .3) { const was = p.solved[i], add = [1, 2, 4, 8].filter(s => !(was & s)); p.solved[i] |= add[r() * 2 | 0]; if (!trace(p, p.solved).ok) p.solved[i] = was; } }
  if (!trace(p, p.solved).ok) p.solved = back; const turnBy = m => { let n = 1 + (r() * 3 | 0); while (n--) m = (m << 1 & 15) | (m >> 3); return m; }; p.grid = p.solved.map(turnBy); p.way = trace(p, p.solved).path; const via = new Set(p.way.map(q => q.i));
  const cells = shuffle([...p.solved.keys()].filter(i => i !== p.from), r), way = cells.filter(i => via.has(i)), off = cells.filter(i => !via.has(i)); p.treats = {}; const put = (list, kind) => { const i = list.pop(); if (i !== undefined) p.treats[i] = kind; }, sweet = () => { const k = r(); return k < .42 ? 'corn' : k < .68 ? 'paper' : k < .86 ? 'fish' : k < .97 ? 'duck' : 'ring'; };
  for (let k = 0; k < 2 + level / 3; k++) put(way, sweet()); for (let k = 0; k < 3 + level / 2; k++) put(off, sweet()); put(r() < .5 ? way : off, 'double'); if (level > 1) put(r() < .6 ? way : off, 'turbo'); for (let k = 0; k < Math.min(4, level / 3 | 0); k++) put(off, 'rat'); return p;
}
/** What one ride earns. `ride` is the list of squares passed. */
export function haul(p, ride, { sauce = 0, magnet = 0 } = {}) {
  let pts = 0, times = sauce ? 2 : 1, turbo = 0; const got = [], taken = new Set(), take = i => { const k = p.treats[i]; if (!k || taken.has(i)) return; taken.add(i); if (k === 'double') times *= 2; else if (k === 'turbo') turbo = 5; else if (k === 'rat') { const lost = got.pop(); if (lost) pts -= lost.pts; } else { const v = TREATS[k].pts * times; pts += v; got.push({ k, pts: v }); } };
  for (const i of ride) { take(i); if (magnet) { const a = i % p.w; for (const n of [a ? i - 1 : -1, a < p.w - 1 ? i + 1 : -1, i - p.w, i + p.w]) if (p.treats[n] !== 'rat') take(n); } pts += (turbo > 0 ? 10 : 2) * times; if (turbo) turbo--; } return { pts, got: got.map(g => g.k), times, turbo, taken };
}
/** Repairs the next `n` pipes that would send him wrong, by fitting the right piece. Before the flush it follows the known way; during a ride, the shortest way home from where he is. */
export function fix(p, grid, n, at = null, done = new Set()) {
  let way = p.way; if (at) { const key = q => q.b * p.w + q.a, from = new Map([[key(at), null]]), line = [at]; let end = null; for (const q of line) { if (q.b === p.h - 1 && q.a === p.to) { end = q; break; } for (const s of [4, 2, 8, 1]) { const [x, y, back] = SIDE[s], c = { a: q.a + x, b: q.b + y, enter: back }; if (c.a < 0 || c.b < 0 || c.a >= p.w || c.b >= p.h || done.has(key(c)) || from.has(key(c))) continue; from.set(key(c), { ...q, out: s }); line.push(c); } } if (!end) return []; way = [{ ...end, i: key(end), out: 4 }]; for (let q = from.get(key(end)); q; q = from.get(key(q))) way.unshift({ ...q, i: key(q) }); }
  const out = []; for (let more = true, go = 0; more && out.length < n && go < 40; go++) { more = false; const seen = new Set(done); for (const q of way) { const r = next(p, grid, q, seen); const right = q.out === r.out || r.end === 'home' && q.out === 4; if (!right || r.end === 'leak') { grid[q.i] = way.filter(o => o.i === q.i).length > 1 ? 15 : q.enter | q.out; if (!out.includes(q.i)) out.push(q.i); more = true; if (out.length >= n) break; } seen.add(q.i); } } return out; // A later repair can tempt him at an earlier fork, so it looks again.
}
