// One More Lobster: the big fights. A different one turns up every day, each with a trick of its own and its own things to drop.
import { ITEMS, NEED } from './loot.js';
import { bless } from './charms.js';
/* arm: what it raises. wait: beats from the warning to the blow. loot: [what, least, most, one in how many]; "@" is the best kind for his level. */
export const BOSSES = [
  { id: 'owl', likes: 'h', name: 'Night Owl', arm: 'wing', hp: 120, hit: [5, 10], wait: 3, trick: 'quick', how: 'It is quick. You get one breath less to change your shield.', loot: [['nc', 30, 60, 1], ['nn', 8, 16, 2], ['nl', 8, 16, 2], ['nd', 15, 40, 3], ['nb', 15, 30, 8], ['*gem', 1, 1, 3]] },
  { id: 'crab', likes: 'g', name: 'Crab King', arm: 'claw', hp: 140, hit: [6, 13], wait: 4, trick: 'plain', how: 'It raises a claw. Hold the shield of the same colour before it comes down.', loot: [['c2', 3, 3, 1], ['r@', 30, 60, 1], ['c@', 15, 30, 2], ['kh', 1, 1, 6], ['*gem', 1, 1, 3]] },
  { id: 'golem', likes: 'w', name: 'Old Cobble', arm: 'fist', hp: 190, hit: [11, 20], wait: 5, trick: 'heavy', how: 'Slow, but it hits like a landslide.', loot: [['o@', 40, 80, 1], ['b@', 10, 24, 2], ['jd', 1, 1, 8], ['jr', 1, 3, 3], ['*gem', 1, 2, 2]] },
  { id: 'toad', likes: 'l', name: 'Toad Queen', arm: 'tongue', hp: 150, hit: [5, 10], wait: 4, trick: 'double', how: 'It strikes twice in a row, and the second one has another colour.', loot: [['he', 30, 60, 1], ['h@', 20, 40, 1], ['p@', 2, 5, 2], ['se', 2, 6, 3], ['*gem', 1, 1, 4]] },
  { id: 'knight', likes: 'e', name: 'Empty Knight', arm: 'sword', hp: 160, hit: [7, 14], wait: 4, trick: 'feint', how: 'It likes to change its mind halfway. Keep watching the sword.', loot: [['g3@', 1, 1, 2], ['g4@', 1, 1, 4], ['g5@', 1, 1, 14], ['a4', 30, 80, 3], ['kg', 1, 1, 10], ['*gem', 1, 1, 3]] },
  { id: 'squid', likes: 'f', name: 'Inkmother', arm: 'tentacle', hp: 150, hit: [7, 13], wait: 4, trick: 'ink', how: 'It shows its colour for a moment, then hides it in ink. Remember it.', loot: [['r@', 50, 90, 1], ['nw', 60, 150, 1], ['q0', 1, 1, 6], ['q1', 1, 1, 18], ['*gem', 1, 2, 3]] },
  { id: 'wyrm', likes: 'e', name: 'Grandfather Wyrm', arm: 'flame', hp: 200, hit: [8, 15], wait: 4, trick: 'burn', how: 'Even a blocked flame singes, unless you carry a fireproof shield.', loot: [['db', 4, 9, 1], ['hg', 2, 6, 2], ['hu', 2, 4, 5], ['hk', 1, 3, 12], ['*gem', 1, 2, 2], ['*rare', 1, 1, 10]] },
];
export const bossBy = id => BOSSES.find(b => b.id === id), OLD = { id: 'old', name: 'Old Lobster', arm: 'claw', hp: 480, hit: [12, 24], wait: 4, trick: 'plain', how: 'Older than the dock, and furious.', loot: [] };
const day = now => Math.floor((now - new Date(now).getTimezoneOffset() * 6e4) / 864e5);
/** Who is there today, by the date on his own phone. */
export const today = (now, ahead = 0) => BOSSES[(day(now) + ahead) % BOSSES.length];
/** They grow with him: about as they are written at level 25, over twice as tough at 99. What they give grows too. */
export const scale = level => .6 + level / 60;
export function rouse(id, level) { const b = id === 'old' ? OLD : bossBy(id), k = id === 'old' ? 1 : scale(level), hp = Math.round(b.hp * k); return { id, name: b.name, arm: b.arm, trick: b.trick, wait: b.wait, hp, max: hp, hit: b.hit.map(v => Math.round(v * k)), n: 0, left: 1, claw: 0, shield: -1, warn: 0, old: id === 'old', again: false }; }
const int = (a, b, random) => a + Math.floor(random() * (b - a + 1));
/** One beat. Returns what happened: 'warn' (a colour goes up, or changes), 'ink' (it is hidden), 'block', 'hit' with `n`, or null. */
export function beat(b, random = Math.random) {
  b.n++; b.left--; if (!b.warn) { if (b.left > 0) return null; const was = b.claw; b.claw = int(0, 2, random); if (b.again && b.claw === was) b.claw = (was + 1) % 3; b.warn = 1; b.left = b.wait - 1; return { what: 'warn' }; }
  if (b.left > 0) { if (b.trick === 'ink' && b.warn === 1 && b.left === b.wait - 2) { b.warn = 2; return { what: 'ink' }; } if (b.trick === 'feint' && b.left === b.wait - 2 && random() < .5) { b.claw = (b.claw + int(1, 2, random)) % 3; return { what: 'warn', feint: true }; } return null; }
  b.warn = 0; const ok = b.shield === b.claw, again = b.trick === 'double' && !b.again; b.again = again; b.left = 1; const n = int(...b.hit, random); return ok ? { what: 'block', n: b.trick === 'burn' ? Math.ceil(n / 4) : 0 } : { what: 'hit', n };
}
const best = (c, level) => { const t = [1, 15, 30, 60, 75, 90].reduce((a, v, i) => level >= v ? i : a, 0); return c + (c === 'p' ? [0, 1, 2, 4, 5, 6][t] : t); };
/** One time in six: a weapon or a piece of armour that suits him, with a power on it. */
export const GEAR = 6;
function armoury(level, random) { const top = NEED.reduce((a, n, i) => level >= n && i < 7 ? i : a, 0), k = random(), m = Math.max(2, k < .1 && level >= 60 ? top + 1 : k < .7 ? top : top - 1), far = [0, 1, 2, 3, 4, 5].filter(i => ITEMS['x' + i].need <= level).at(-1), rod = [0, 1, 2, 3, 4].filter(i => ITEMS['z' + i].need <= level).at(-1), w = random(); return armoury.last = w < .1 ? 'x' + far : w < .2 ? 'z' + rod : `g${m}${(w < .55 ? 'dswat' : 'mhqkcplf')[Math.floor(random() * (w < .55 ? 5 : 8))]}`; }
/** What it leaves behind: [id, how many] pairs, gold among them. `roll` turns a shared table into a thing. */
export function spoils(id, level, roll, random = Math.random) {
  const b = bossBy(id), k = scale(level), got = [['gold', Math.round(int(600, 1800, random) * k * k)]]; for (const [w, lo, hi, odds] of b.loot) { if (random() * odds >= 1) continue; const n = int(lo, hi, random); if (w[0] === '*') { for (let i = 0; i < n; i++) { const q = roll(w.slice(1), random); if (q) got.push(...q); } } else if (/^g\d@$/.test(w)) got.push([w.slice(0, 2) + 'dswatmhqkcpl'[int(0, 11, random)], 1]); else got.push([w.at(-1) === '@' ? best(w[0], level) : w, n]); }
  if (random() * GEAR < 1) got.push([bless(armoury(level, random), ITEMS[armoury.last], b.likes, random), 1]); return got.filter(([i]) => i === 'gold' || ITEMS[i]);
}
/** The same list, for showing. */
export const canDrop = (id, level) => bossBy(id).loot.map(([w, lo, hi, odds]) => ({ id: w[0] === '*' ? w : /^g\d@$/.test(w) ? w.slice(0, 2) + 's' : w.at(-1) === '@' ? best(w[0], level) : w, any: /^g\d@$/.test(w), lo, hi, odds }));
