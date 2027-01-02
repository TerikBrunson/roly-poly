// Sums the arcade games rely on, kept apart so they can be tested.
import { seeded, shuffle } from './kit.js';
/* One More Lobster: a curve that starts kind and ends cruel */
// Each level costs more than the one before: twice as much every 7 levels, and from level 40 on every 6. About three weeks (504 hours) of running time to 99.
// Some jobs are quicker by nature, so past level 40 their levels cost more, bit by bit, to keep every skill about as far.
const STEEP = 42, QUICK = { wood: .95, fish: 1.35, mine: 1.17, farm: 1.17, steal: 1.12, fight: 1.5, cook: 1.72, smith: 1.66, brew: 1.06, pray: 1 };
const curve = (steep, quick = 1) => { const l = [0, 0]; for (let i = 1, s = 0; i < 100; i++) { s += Math.floor((i + 300 * 2 ** (i / 7 + (steep ? Math.max(0, i - 40) / STEEP : 0))) * (1 + (quick - 1) * Math.min(1, Math.max(0, (i - 40) / 25)))); l.push(Math.floor(s / 4)); } return l; };
const OLD = curve(false), PLAIN = curve(true), STEPS = Object.fromEntries(Object.entries(QUICK).map(([k, q]) => [k, curve(true, q)])), stepsOf = k => STEPS[k] || PLAIN;
/** The xp it takes to reach a level, and the level some xp is worth, in one skill. */
export const xpFor = (l, k) => stepsOf(k)[l];
export const levelOf = (xp, k) => { const l = stepsOf(k); let a = 1, b = 99; while (a < b) { const m = (a + b + 1) >> 1; if (l[m] <= xp) a = m; else b = m - 1; } return a; };
/** Xp from a save made before the climb got steeper: the same level, and the same way along to the next one. */
export const steeper = (xp, k) => { const S = stepsOf(k); if (!(xp > 0)) return 0; let l = 1; while (l < 99 && OLD[l + 1] <= xp) l++; return l > 98 ? S[99] + xp - OLD[99] : S[l] + Math.floor((xp - OLD[l]) / (OLD[l + 1] - OLD[l]) * (S[l + 1] - S[l])); };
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
export const turn = cells => { const h = Math.max(...cells.map(c => c[1])); return cells.map(([a, b]) => [h - b, a]); };
/** Cells of the box each placed piece covers, or null when it sticks out or overlaps. */
export function fits(w, h, placed, cells, x, y) { const full = new Set(placed.flatMap(p => p.cells.map(([a, b]) => (b + p.y) * w + a + p.x))); return cells.every(([a, b]) => a + x >= 0 && b + y >= 0 && a + x < w && b + y < h && !full.has((b + y) * w + a + x)); }
/* Garage Sale Gold */
export function haggle(ask, floor, offer, patience, random = Math.random) { if (offer >= ask) return { deal: ask }; if (offer >= floor && random() < .55 + .45 * (offer - floor) / Math.max(1, ask - floor)) return { deal: offer }; return patience <= 1 ? { gone: true } : { counter: Math.max(floor, Math.round((ask + Math.max(offer, floor)) / 2)) }; }
const touch = (a, b) => a.some(([x, y]) => b.some(([c, d]) => Math.abs(x - c) + Math.abs(y - d) === 1));
export const spots = p => p.cells.map(([a, b]) => [a + p.x, b + p.y]);
export const smashed = placed => placed.some(a => a.kind === 'glass' && placed.some(b => b.kind === 'heavy' && touch(spots(a), spots(b))));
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
