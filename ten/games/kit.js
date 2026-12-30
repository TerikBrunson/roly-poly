import { dist } from '../engine.js';
/** Things lying about town that he picks up by rolling over them. */
export class Items {
  constructor(g, { scale = 1.3, material } = {}) { Object.assign(this, { g, scale, material, all: [] }); }
  add(type, x, z, data = {}, scale = this.scale) { const m = this.g.food(type, scale); if (this.material) { m.material = this.material; m.castShadow = false; } m.position.set(x, 9 * scale, z); this.g.scene.add(m); const it = { type, x, z, m, scale, ...data }; this.all.push(it); return it; }
  drop(it) { it.m.removeFromParent(); it.out = true; this.all = this.all.filter(o => o !== it); }
  /** Calls take(item) for each one he touches. */
  update(take, reach = 9) { const { pos, R, time } = this.g; if ((this.g.flying || 0) < 25) for (const it of [...this.all]) if (dist(it, pos) < R + reach) { this.drop(it); take(it); } for (const it of this.all) { it.m.rotation.y = time * 1.8 + it.x; it.m.position.y = 9 * it.scale + Math.sin(time * 3 + it.z) * 1.5; } }
  nearest(from = this.g.pos) { let b = null, d = 1e9; for (const it of this.all) { const e = dist(it, from); if (e < d) { d = e; b = it; } } return b; }
}
export const TYPES = ['burger', 'pizza', 'taco', 'chicken', 'sandwich', 'coffee', 'bowl', 'icecream', 'donut'];
/** Which toy to show for a dish. */
export const toy = (name, type) => /pizza|slice|pie$|stromboli/i.test(name) ? 'pizza' : /taco|burrito|quesadilla|nacho|crunchwrap/i.test(name) ? 'taco' : /cookie|donut|munchkin|cinnamon|churro|bagel|danish/i.test(name) ? 'donut' : /shake|frosty|blizzard|split|sundae|scoop/i.test(name) ? 'icecream' : /soda|coke|blast|mocha|frap|frozen/i.test(name) ? 'coffee' : /nugget|tender|chicken|wing/i.test(name) ? 'chicken' : /burger|whopper|mac$|pounder|baconator|single|mcdouble/i.test(name) ? 'burger' : type;
/** Steer straight at something, for the test robot. */
export const towards = (g, t) => { const d = dist(t, g.pos) || 1; return { x: (t.x - g.pos.x) / d, z: (t.z - g.pos.z) / d }; };
/** Hides every restaurant but the nearest `n`. */
export function keepNearest(g, n) { g.locked = true; const l = g.byDistance(), keep = l.slice(0, n); for (const s of l.slice(n)) s.gone = true; return keep; }
