// Sums the arcade games rely on, kept apart so they can be tested.
import { seeded, shuffle } from './kit.js';
/* Rip & Flip */
export const PARS = [{ k: 'base', name: 'Base', mult: 1 }, { k: 'blue', name: 'Blue', mult: 5, of: 99 }, { k: 'gold', name: 'Gold', mult: 24, of: 10 }, { k: 'black', name: 'Black', mult: 160, of: 1 }];
export const SET = 24, tierOf = id => id < 14 ? 0 : id < 21 ? 1 : 2, worth = (id, par) => [.4, 1.3, 5][tierOf(id)] * PARS[par].mult;
export const PACKS = [{ name: 'Corner shop pack', price: 4, n: 5, luck: 1 }, { name: 'Foil pack', price: 12, n: 5, luck: 4 }, { name: 'Box from the attic', price: 40, n: 8, luck: 11 }];
export function rollCard(luck = 1, random = Math.random) { const r = random(), par = r < .0015 * luck ? 3 : r < .012 * luck ? 2 : r < .1 + .035 * luck ? 1 : 0, t = random(), tier = t < .03 + .012 * luck ? 2 : t < .3 ? 1 : 0, [a, b] = [[0, 14], [14, 21], [21, 24]][tier]; return { id: a + random() * (b - a) | 0, par }; }
/* One More Lobster: a curve that starts kind and ends cruel */
export const xpFor = l => { let s = 0; for (let i = 1; i < l; i++) s += Math.floor(i + 300 * 2 ** (i / 7)); return Math.floor(s / 4); };
export const levelOf = xp => { let l = 1; while (l < 99 && xpFor(l + 1) <= xp) l++; return l; };
/* Royal Flush: a grid of pipes. Each tile is the set of sides it opens to, as bits: up 1, right 2, down 4, left 8. */
export const spin = (m, n = 1) => { for (n = ((n % 4) + 4) % 4; n--;) m = (m << 1 & 15) | (m >> 3); return m; };
const DIR = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
export function pipes(w, h, seed) {
  const r = seeded(seed), from = r() * w | 0, to = r() * w | 0; let route = null;
  // Wander from the toilet to the sewer until the walk is long enough to be interesting.
  for (let go = 0; go < 400; go++) { const seen = new Set([from]), p = [[from, 0]]; while (true) { const [a, b] = p.at(-1); if (b === h - 1 && a === to) break; const next = shuffle(DIR, r).map(([dx, dy]) => [a + dx, b + dy]).filter(([c, d]) => c >= 0 && d >= 0 && c < w && d < h && !seen.has(d * w + c)); if (!next.length) break; const n = next[0]; seen.add(n[1] * w + n[0]); p.push(n); } const [a, b] = p.at(-1); if (a === to && b === h - 1 && (!route || Math.abs(p.length - w * h * .5) < Math.abs(route.length - w * h * .5))) route = p; }
  const g = Array.from({ length: w * h }, () => [5, 3, 3, 5, 7][r() * 5 | 0]), side = (a, b) => DIR.find(([dx, dy]) => a[0] + dx === b[0] && a[1] + dy === b[1])[2];
  route.forEach((p, i) => { let m = (i ? side(p, route[i - 1]) : 1) | (i < route.length - 1 ? side(p, route[i + 1]) : 4); g[p[1] * w + p[0]] = m; });
  const solved = [...g], mixed = g.map(m => spin(m, 1 + (r() * 3 | 0))); return { w, h, from, to, route, solved, grid: mixed };
}
/** Follows the flow from the toilet. Straight on where it can, otherwise the first open side. */
export function flow({ w, h, from, to }, grid) {
  const path = []; let a = from, b = 0, enter = 1; const seen = new Set();
  while (true) {
    if (a < 0 || b < 0 || a >= w || b >= h) return { path, ok: false }; const i = b * w + a, m = grid[i]; if (!(m & enter)) return { path, ok: false }; if (seen.has(i)) return { path, ok: false }; seen.add(i);
    const outs = DIR.filter(d => m & d[2] && d[2] !== enter), good = outs.find(d => d[2] === 4 && b === h - 1 && a === to); if (good) { path.push({ a, b, enter, out: 4 }); return { path, ok: true }; }
    const d = outs.find(d => { const c = a + d[0], e = b + d[1]; return c >= 0 && e >= 0 && c < w && e < h && grid[e * w + c] & d[3] && !seen.has(e * w + c); }) || outs[0]; if (!d) return { path, ok: false };
    path.push({ a, b, enter, out: d[2] }); a += d[0]; b += d[1]; enter = d[3];
  }
}
/* Ship It: cut a full box into pieces, so there is always a perfect way to pack it */
export function parcels(w, h, n, seed) {
  const r = seeded(seed), own = Array(w * h).fill(-1), cells = shuffle([...own.keys()], r).slice(0, n); cells.forEach((c, i) => own[c] = i); const near = c => [c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w < w * h ? c + w : -1].filter(q => q >= 0);
  while (own.includes(-1)) { const size = Array(n).fill(0); own.forEach(o => o >= 0 && size[o]++); const edge = own.flatMap((o, c) => o === -1 ? near(c).filter(q => own[q] >= 0).map(q => ({ c, o: own[q] })) : []); edge.sort((p, q) => size[p.o] - size[q.o] + (r() - .5) * 2.2); own[edge[0].c] = edge[0].o; }
  return Array.from({ length: n }, (_, i) => { const l = own.flatMap((o, c) => o === i ? [[c % w, c / w | 0]] : []), x = Math.min(...l.map(p => p[0])), y = Math.min(...l.map(p => p[1])); return { cells: l.map(([a, b]) => [a - x, b - y]), home: [x, y] }; });
}
export const turn = cells => { const h = Math.max(...cells.map(c => c[1])); return cells.map(([a, b]) => [h - b, a]); };
/** Cells of the box each placed piece covers, or null when it sticks out or overlaps. */
export function fits(w, h, placed, cells, x, y) { const full = new Set(placed.flatMap(p => p.cells.map(([a, b]) => (b + p.y) * w + a + p.x))); return cells.every(([a, b]) => a + x >= 0 && b + y >= 0 && a + x < w && b + y < h && !full.has((b + y) * w + a + x)); }
/* Garage Sale Gold */
export function haggle(ask, floor, offer, patience, random = Math.random) { if (offer >= ask) return { deal: ask }; if (offer >= floor && random() < .55 + .45 * (offer - floor) / Math.max(1, ask - floor)) return { deal: offer }; return patience <= 1 ? { gone: true } : { counter: Math.max(floor, Math.round((ask + Math.max(offer, floor)) / 2)) }; }
/** An order: parcels plus two rules (glass, anvil) that never clash with the perfect packing. */
const touch = (a, b) => a.some(([x, y]) => b.some(([c, d]) => Math.abs(x - c) + Math.abs(y - d) === 1));
export const spots = p => p.cells.map(([a, b]) => [a + p.x, b + p.y]);
export function order(w, h, n, seed, rules = true) {
  const r = seeded(seed + 77), list = parcels(w, h, n, seed), at = i => list[i].cells.map(([a, b]) => [a + list[i].home[0], b + list[i].home[1]]), pairs = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && !touch(at(i), at(j))) pairs.push([i, j]);
  if (rules && pairs.length) { const [a, b] = pairs[r() * pairs.length | 0]; list[a].kind = 'glass'; list[b].kind = 'heavy'; }
  return list.map(p => { let c = p.cells; for (let k = r() * 4 | 0; k--;) c = turn(c); return { ...p, cells: c, solved: p.cells }; });
}
export const smashed = placed => placed.some(a => a.kind === 'glass' && placed.some(b => b.kind === 'heavy' && touch(spots(a), spots(b))));
/* Click: how a pin tumbler lock behaves. Heights and tension run from 0 to 1. */
export class Lock {
  constructor(n, seed, spools = 0) { const r = seeded(seed), order = shuffle([...Array(n).keys()], r), sp = new Set(shuffle([...Array(n).keys()], r).slice(0, spools)); this.pins = order.map((o, i) => ({ order: o, target: .38 + r() * .4, y: 0, set: false, over: false, spool: sp.has(i), false: false })); this.T = 0; }
  get binding() { if (this.T < .12 || this.pins.some(p => p.over)) return null; return this.pins.filter(p => !p.set).sort((a, b) => a.order - b.order)[0] || null; }
  get open() { return this.pins.every(p => p.set); }
  /** Change how hard you turn. Easing off completely drops every pin. */
  turn(T) { this.T = T; if (T >= .12) return ''; const any = this.pins.some(p => p.set || p.over); for (const p of this.pins) { p.set = p.over = p.false = false; } return any ? 'drop' : ''; }
  /** Push pin i up to height y. Says what you would feel. */
  lift(i, y) {
    const p = this.pins[i]; if (this.open) return ''; if (p.set || p.over) { p.y = y; return ''; } if (p !== this.binding) { p.y = y; return 'loose'; }
    if (this.T > .82 && y > p.target * .5) { p.y = p.target * .5; return 'stiff'; }
    if (p.spool && this.T > .42 && y > p.target * .62) { const first = !p.false; p.y = p.target * .62; p.false = true; return first ? 'false' : 'stuck'; }
    if (y > p.target + .2 && y - p.y > .2) { p.y = y; p.over = true; return 'over'; }
    p.y = y; if (y >= p.target) { p.set = true; p.false = false; return this.open ? 'open' : 'click'; } return 'bind';
  }
  release(i) { if (!this.pins[i].over) this.pins[i].y = 0; }
}
/* The Last Light: a cave that always has a way through */
export function cave(w, h, seed) {
  for (let s = seed; ; s += 1009) {
    const r = seeded(s); let g = Array.from({ length: w * h }, (_, i) => { const x = i % w, y = i / w | 0; return x < 1 || y < 1 || x > w - 2 || y > h - 2 || r() < .43 ? 1 : 0; });
    for (let k = 0; k < 4; k++) g = g.map((v, i) => { const x = i % w, y = i / w | 0; if (x < 1 || y < 1 || x > w - 2 || y > h - 2) return 1; let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) n += g[i + a + b * w]; return n > 4 || (n === 4 && v) ? 1 : 0; });
    let big = null; const seen = new Set(); g.forEach((v, i) => { if (v || seen.has(i)) return; const f = reach(g, w, i), l = [...f.keys()]; l.forEach(q => seen.add(q)); if (!big || l.length > big.length) big = l; });
    if (!big || big.length < w * h * .3) continue; const keep = new Set(big); g = g.map((v, i) => v || !keep.has(i) ? 1 : 0); const start = big.sort((a, b) => b - a)[r() * 12 | 0], far = [...reach(g, w, start)].sort((a, b) => b[1] - a[1])[0]; if (far[1] < h * .7) continue;
    return { w, h, g, start, exit: far[0], floor: big, long: far[1] };
  }
}
/** Steps from one tile to every tile you can walk to. */
export function reach(g, w, from) { const d = new Map([[from, 0]]), q = [from]; for (const i of q) for (const n of [i - 1, i + 1, i - w, i + w]) if (!g[n] && n >= 0 && n < g.length && !d.has(n)) { d.set(n, d.get(i) + 1); q.push(n); } return d; }
/* Doodle Brawl: a drawing becomes a fighter. Points run 0 to 1 across the page. */
export function fighter(strokes) {
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0, ink = 0, sharp = 0; const c = {};
  for (const s of strokes) { let len = 0; s.pts.forEach(([x, y], i, a) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (i) len += Math.hypot(x - a[i - 1][0], y - a[i - 1][1]); if (i > 2 && i < a.length - 3) { const u = [x - a[i - 3][0], y - a[i - 3][1]], v = [a[i + 3][0] - x, a[i + 3][1] - y], k = Math.hypot(...u) * Math.hypot(...v); if (k > .0002 && (u[0] * v[0] + u[1] * v[1]) / k < .1) sharp += .34; } }); ink += len * s.w; c[s.c] = (c[s.c] || 0) + len * s.w; }
  const size = strokes.length ? Math.max(0, x1 - x0) * Math.max(0, y1 - y0) : 0, share = k => (c[k] || 0) / (ink || 1), cap = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
  return { hp: cap(45 + size * 110 + ink * 55, 45, 220), hit: cap(6 + sharp * .9 + share('red') * 6, 6, 26), speed: cap(10 - size * 6.5, 3, 10), burn: share('red') > .2, shield: share('blue') > .2, heal: share('green') > .2, luck: share('yellow') > .2 };
}
/* Perforated */
export const FAULTS = ['perf', 'colour', 'value', 'year', 'mark', 'flip'];
export function stampCase(day, count, random = Math.random) { const spec = random() * count | 0, k = random(); if (k < .4) return { spec, truth: 'real', fault: null }; if (k < .58) return { spec, truth: 'print', fault: 'print' }; const f = FAULTS.slice(0, Math.min(6, 2 + day)); return { spec, truth: 'fake', fault: f[random() * f.length | 0] }; }
