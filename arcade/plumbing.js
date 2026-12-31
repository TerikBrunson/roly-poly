// Royal Flush's sums: where he goes, what he picks up, and what the plunger fixes. Sides are bits: up 1, right 2, down 4, left 8.
import { seeded, shuffle } from './kit.js';
import { spin } from './rules.js';
export const SIDE = { 1: [0, -1, 4], 2: [1, 0, 8], 4: [0, 1, 1], 8: [-1, 0, 2] };
export const TREATS = { corn: { name: 'Corn', pts: 10 }, paper: { name: 'Loo roll', pts: 15 }, fish: { name: 'Goldfish', pts: 25 }, duck: { name: 'Rubber duck', pts: 40 }, ring: { name: 'Lost ring', pts: 80 }, double: { name: 'Double' }, turbo: { name: 'Turbo' }, rat: { name: 'Rat' } };
export const KIT = { plunger: { name: 'Plunger', cost: 60, how: 'Fixes the next wrong pipe' }, wrench: { name: 'Power wrench', cost: 140, how: 'Fixes the next four at once' }, sauce: { name: 'Hot sauce', cost: 120, how: 'Next ride: twice as fast, double points' }, magnet: { name: 'Magnet', cost: 110, how: 'Next ride: grabs things one pipe away' }, ducks: { name: 'Bag of ducks', cost: 90, how: 'Four rubber ducks land in the pipes' }, extra: { name: 'One more flush', cost: 160, how: 'An extra ride in this bathroom' } };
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
const pair = m => m === 5 || m === 10, tee = m => [7, 14, 13, 11].includes(m), kind = m => m === 15 ? 15 : tee(m) ? 7 : pair(m) ? 5 : 3, faces = m => m === 15 ? [15] : [0, 1, 2, 3].map(n => spin(m, n)).filter((v, i, l) => l.indexOf(v) === i);
/** Looks for one way home that these pieces allow if they are turned right. `r` makes it a different one each time. */
function wander(p, grid, r) {
  const seen = new Set(), path = []; let budget = 500; const wide = r() * 1.6;
  const go = (a, b, enter) => {
    if (--budget < 0 || a < 0 || b < 0 || a >= p.w || b >= p.h) return false; const i = b * p.w + a; if (seen.has(i)) return false; const k = kind(grid[i]), str = SIDE[enter][2], outs = [1, 2, 4, 8].filter(s => s !== enter && (k === 7 || (k === 3 ? s !== str : s === str))); seen.add(i);
    if (b === p.h - 1 && a === p.to && outs.includes(4)) { path.push({ a, b, enter, out: 4, i }); return true; }
    for (const out of outs.map(o => [o, r() * (1 + wide) + (o === 4 ? -.5 : o === 1 ? .35 : 0) + (o === 2 && a < p.to || o === 8 && a > p.to ? -.25 : 0)]).sort((x, y) => x[1] - y[1]).map(q => q[0])) { path.push({ a, b, enter, out, i }); const [x, y, back] = SIDE[out]; if (go(a + x, b + y, back)) return true; path.pop(); }
    seen.delete(i); return false;
  }; return go(p.from, 0, 1) ? path : null;
}
/** Turns the pieces so that he really takes this way. Null when a junction keeps tempting him elsewhere. */
function line(p, grid, path, r) { for (let go = 0; go < 14; go++) { const g = go ? grid.map(m => spin(m, r() * 4 | 0)) : [...grid]; for (const q of path) { const f = faces(grid[q.i]).filter(m => m & q.enter && m & q.out); g[q.i] = f[r() * f.length | 0]; } const t = trace(p, g); if (t.ok && t.path.length === path.length && t.path.every((q, k) => q.i === path[k].i)) return g; } return null; }
/** Up to `want` different ways home, each one checked by really riding it. */
export function routes(p, grid, want = 2, r = Math.random, tries = want * 16) { const out = [], had = []; for (let k = 0; k < tries && out.length < want; k++) { const path = wander(p, grid, r); if (!path) continue; const on = new Set(path.map(q => q.i)); if (had.some(h => [...on].filter(i => !h.has(i)).length < 2)) continue; const g = line(p, grid, path, r); if (g) { had.push(on); out.push({ path, grid: g }); } } return out; }
const PIECES = [3, 3, 3, 5, 5, 7, 7, 7, 15], anyPipe = r => spin(PIECES[r() * PIECES.length | 0], r() * 4 | 0), sweet = r => { const k = r(); return k < .42 ? 'corn' : k < .68 ? 'paper' : k < .86 ? 'fish' : k < .97 ? 'duck' : 'ring'; };
/** Cuts `n` ways through whatever is there, changing pieces where it must. */
function carve(p, grid, n, r) { const need = new Map(), blank = grid.map(() => 7); for (let k = 0, go = 0; k < n && go < 200; go++) { const path = wander(p, blank, r); if (!path) continue; k++; for (const q of path) need.set(q.i, new Set([...(need.get(q.i) || []), kind(q.enter | q.out)])); } const g = [...grid]; for (const [i, l] of need) g[i] = spin(l.size > 1 ? 7 : [...l][0], r() * 4 | 0); return g; }
export const ways = level => Math.min(4, 2 + (level / 3 | 0)), size = level => [Math.min(8, 4 + (level - 1 >> 1)), Math.min(9, 5 + (level - 1 >> 1))], LAST = 10, flushes = level => level < 3 ? 2 : 3;
/** Makes sure there are enough ways home and that it is not finished already. Remembers one of them in `p.way` and `p.solved`. */
function settle(p, make, r) { for (let go = 0; ; go++) { let g = make(); if (go > 24) g = carve(p, g, p.ways + 1, r); if (trace(p, g).ok) continue; const l = routes(p, g, p.ways, r); if (l.length < p.ways) continue; p.grid = g; p.way = l[0].path; p.solved = l[0].grid; p.alts = l; return p; } }
/** A new bathroom. Bigger every other time, always with several ways through. */
export function plumb(level, seed) {
  const r = seeded(seed + 5), [w, h] = size(level), p = { w, h, level, ways: ways(level), from: r() * w | 0, to: r() * w | 0, treats: {} }; settle(p, () => Array.from({ length: w * h }, () => anyPipe(r)), r);
  const cells = shuffle([...p.grid.keys()].filter(i => i !== p.from), r); for (let k = 0; k < w * h * .24; k++) p.treats[cells.pop()] = sweet(r); p.treats[cells.pop()] = 'double'; if (level > 1) p.treats[cells.pop()] = 'turbo'; for (let k = 0; k < Math.min(4, level / 3 | 0); k++) p.treats[cells.pop()] = 'rat'; return p;
}
/** After a ride: the pipes he used fall out, everything above drops down, and new pipes come in at the top. Gives how far each square fell. */
export function cascade(p, grid, used, r = Math.random) {
  const treats = {}, fell = grid.map(() => 0), kept = grid.map(() => null); for (let a = 0; a < p.w; a++) { let b = p.h - 1; for (let y = p.h - 1; y >= 0; y--) { const i = y * p.w + a; if (used.has(i)) continue; const j = b-- * p.w + a; kept[j] = grid[i]; fell[j] = (j - i) / p.w; if (p.treats[i]) treats[j] = p.treats[i]; } const n = b + 1; for (; b >= 0; b--) { const j = b * p.w + a; fell[j] = n; if (j !== p.from && r() < .36) treats[j] = r() < .07 ? 'double' : r() < .06 ? 'turbo' : p.level > 2 && r() < .08 ? 'rat' : sweet(r); } }
  delete treats[p.from]; p.treats = treats; settle(p, () => kept.map(m => m ?? anyPipe(r)), r); return fell;
}
/** What one ride earns. The same treat twice in a row is worth double, three times triple. `ride` is the list of squares passed. */
export function haul(p, ride, { sauce = 0, magnet = 0 } = {}) {
  let pts = 0, times = sauce ? 2 : 1, turbo = 0, best = 0; const got = [], taken = new Set(), take = i => { const k = p.treats[i]; if (!k || taken.has(i)) return; taken.add(i); if (k === 'double') times *= 2; else if (k === 'turbo') turbo = 5; else if (k === 'rat') { const lost = got.pop(); if (lost) pts -= lost.pts; } else { let row = 1; while (got.at(-row)?.k === k) row++; const v = TREATS[k].pts * times * row; best = Math.max(best, row); pts += v; got.push({ k, pts: v, row }); } };
  for (const i of ride) { take(i); if (magnet) { const a = i % p.w; for (const n of [a ? i - 1 : -1, a < p.w - 1 ? i + 1 : -1, i - p.w, i + p.w]) if (p.treats[n] !== 'rat') take(n); } pts += (turbo > 0 ? 10 : 2) * times; if (turbo) turbo--; } return { pts, got: got.map(g => g.k), times, turbo, taken, last: got.at(-1), row: best };
}
/** Repairs the next `n` pipes that would send him wrong, by fitting the right piece. Before the flush it follows the known way; during a ride, the shortest way home from where he is. */
export function fix(p, grid, n, at = null, done = new Set()) {
  let way = p.way; if (at) { const key = q => q.b * p.w + q.a, from = new Map([[key(at), null]]), line = [at]; let end = null; for (const q of line) { if (q.b === p.h - 1 && q.a === p.to) { end = q; break; } for (const s of [4, 2, 8, 1]) { const [x, y, back] = SIDE[s], c = { a: q.a + x, b: q.b + y, enter: back }; if (c.a < 0 || c.b < 0 || c.a >= p.w || c.b >= p.h || done.has(key(c)) || from.has(key(c))) continue; from.set(key(c), { ...q, out: s }); line.push(c); } } if (!end) return []; way = [{ ...end, i: key(end), out: 4 }]; for (let q = from.get(key(end)); q; q = from.get(key(q))) way.unshift({ ...q, i: key(q) }); }
  const out = []; for (let more = true, go = 0; more && out.length < n && go < 40; go++) { more = false; const seen = new Set(done); for (const q of way) { const r = next(p, grid, q, seen); const right = q.out === r.out || r.end === 'home' && q.out === 4; if (!right || r.end === 'leak') { grid[q.i] = way.filter(o => o.i === q.i).length > 1 ? 15 : q.enter | q.out; if (!out.includes(q.i)) out.push(q.i); more = true; if (out.length >= n) break; } seen.add(q.i); } } return out; // A later repair can tempt him at an earlier fork, so it looks again.
}
