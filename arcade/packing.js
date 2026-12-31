// Ship It's sums: which real things there are, what squares each one fills, and how to fill a box with them exactly.
import { seeded } from './kit.js';
import { turn } from './rules.js';
// Squares are [across, down] with the thing standing the way it is drawn in art/things.js.
const S = { one: [[0, 0]], tall2: [[0, 0], [0, 1]], wide2: [[0, 0], [1, 0]], tall3: [[0, 0], [0, 1], [0, 2]], wide3: [[0, 0], [1, 0], [2, 0]], tall4: [[0, 0], [0, 1], [0, 2], [0, 3]], wide4: [[0, 0], [1, 0], [2, 0], [3, 0]], block: [[0, 0], [1, 0], [0, 1], [1, 1]], hat: [[1, 0], [0, 1], [1, 1], [2, 1]], tee: [[0, 0], [1, 0], [2, 0], [1, 1]], boot: [[0, 0], [0, 1], [0, 2], [1, 2]], chair: [[0, 0], [0, 1], [1, 1], [0, 2], [1, 2]] };
export const THINGS = [
  ['mug', 'Cursed mug', S.one], ['duck', 'Rubber duck', S.one], ['clock', 'Alarm clock', S.one], ['snow', 'Snow globe', S.one, 'glass'], ['kettle', 'Kettlebell', S.one, 'heavy'],
  ['gnome', 'Garden gnome', S.tall2], ['vase', 'Glass vase', S.tall2, 'glass'], ['pin', 'Bowling pin', S.tall2], ['pad', 'Game controller', [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]]], ['toaster', 'Toaster', S.wide2],
  ['uke', 'Ukulele', S.tall3], ['roller', 'Rolling pin', S.tall3], ['skate', 'Skateboard', S.wide3], ['bell', 'Dumbbell', S.wide3, 'heavy'], ['dog', 'Sausage dog plush', [[2, 0], [0, 1], [1, 1], [2, 1]]],
  ['bat', 'Baseball bat', S.tall4], ['croc', 'Rubber crocodile', [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1]]], ['boomerang', 'Boomerang', [[0, 0], [1, 0], [0, 1]]], ['quad', 'Roller skate', [[0, 0], [0, 1], [1, 1]]],
  ['tv', 'Old TV', S.block], ['bear', 'Teddy bear', S.block], ['globe', 'Globe', S.block], ['teapot', 'Teapot', S.hat], ['sombrero', 'Sombrero', S.hat], ['anvil', 'Anvil', S.tee, 'heavy'], ['plane', 'Toy plane', S.tee],
  ['cowboy', 'Cowboy boot', S.boot], ['snake', 'Rubber snake', [[1, 0], [2, 0], [1, 1], [0, 2], [1, 2]]], ['phones', 'Headphones', [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]]], ['sax', 'Saxophone', [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [1, 3], [2, 3]]], ['chair', 'Tiny chair', S.chair], ['pan', 'Frying pan', [[0, 0], [1, 0], [0, 1], [1, 1], [1, 2]]],
  ['umbrella', 'Umbrella', [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]]], ['cane', 'Giant candy cane', [[0, 0], [1, 0], [1, 1], [1, 2]]], ['moon', 'Moon lamp', [[0, 0], [1, 0], [0, 1], [0, 2], [1, 2]], 'glass'], ['ring', 'Life ring', [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]]], ['cactus', 'Cactus', [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]],
].map(([id, name, cells, kind]) => ({ id, name, cells, kind }));
export const mirror = cells => { const w = Math.max(...cells.map(c => c[0])); return cells.map(([a, b]) => [w - a, b]); };
/** Every way to lay a thing down: which way round, and mirrored or not. */
const WAYS = THINGS.map(t => { const seen = new Set(), out = []; for (const flip of [0, 1]) for (let rot = 0, c = flip ? mirror(t.cells) : t.cells; rot < 4; rot++, c = turn(c)) { const l = [...c].sort((p, q) => p[1] - q[1] || p[0] - q[0]), id = l.join(';'); if (!seen.has(id)) { seen.add(id); out.push({ flip, rot, cells: c, first: l[0] }); } } return out; });
const near = (a, b) => a.some(([x, y]) => b.some(([c, d]) => Math.abs(x - c) + Math.abs(y - d) === 1));
/** Fills a w by h box exactly with different things. Glass and heavy things are only used when `rules` is on, one of each at most, and never side by side. */
export function pack(w, h, seed, rules = true) {
  for (let s = seed; ; s += 7919) {
    const r = seeded(s), own = Array(w * h).fill(-1), used = new Set(), out = []; let tries = 0, ones = w * h > 20 ? 2 : 1;
    const go = () => {
      const c = own.indexOf(-1); if (c < 0) { const g = out.find(p => p.kind === 'glass'), k = out.find(p => p.kind === 'heavy'), on = p => p.cells.map(([a, b]) => [a + p.home[0], b + p.home[1]]); return !(g && k && near(on(g), on(k))); }
      if (++tries > 4000) return false; const x = c % w, y = c / w | 0;
      const list = THINGS.map((t, i) => ({ t, i, k: r() * 3 + t.cells.length * .55 })).filter(({ t, i }) => !used.has(i) && (rules || !t.kind) && !(t.kind && out.some(p => p.kind === t.kind)) && (t.cells.length > 1 || ones > 0)).sort((a, b) => b.k - a.k);
      for (const { t, i } of list) { const ways = WAYS[i], k0 = r() * ways.length | 0; for (let k = 0; k < ways.length; k++) { const q = ways[(k + k0) % ways.length], ox = x - q.first[0], oy = y - q.first[1], at = q.cells.map(([a, b]) => [a + ox, b + oy]); if (!at.every(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && own[b * w + a] < 0)) continue; at.forEach(([a, b]) => own[b * w + a] = i); used.add(i); if (t.cells.length === 1) ones--; out.push({ thing: i, id: t.id, name: t.name, kind: t.kind, flip: q.flip, rot: q.rot, cells: q.cells, home: [ox, oy] }); if (go()) return true; out.pop(); used.delete(i); if (t.cells.length === 1) ones++; at.forEach(([a, b]) => own[b * w + a] = -1); if (tries > 4000) return false; } }
      return false;
    };
    if (go()) return out.map(p => { let c = p.cells, rot = p.rot; for (let k = r() * 4 | 0; k--;) { c = turn(c); rot = (rot + 1) % 4; } return { ...p, solved: p.cells, srot: p.rot, cells: c, rot }; });
  }
}
