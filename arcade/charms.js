// One More Lobster: enchanting. A weapon or a piece of armour can hold two powers, each at level 1 to 3. They are written behind the id: g5s*e1f2.
const ROMAN = ['', ' I', ' II', ' III'];
/* letter: name, for what, how strong at each level (a share, or hit points for Mercy), and what it does. */
export const CHARMS = {
  e: { name: 'embers', on: 'weapon', v: [.06, .1, .16], how: v => `Burns for ${v}% more damage`, col: '#ff8a3a' }, l: { name: 'leeches', on: 'weapon', v: [.04, .07, .11], how: v => `Heals you for ${v}% of the damage`, col: '#ff5a7a' }, f: { name: 'frost', on: 'weapon', v: [.08, .13, .2], how: v => `${v}% chance that the monster misses its turn`, col: '#8fe8ff' },
  g: { name: 'greed', on: 'weapon', v: [.1, .2, .35], how: v => `${v}% more gold from monsters, and a small chance of a second drop`, col: '#ffd23f' }, h: { name: 'haste', on: 'weapon', v: [.05, .09, .14], how: v => `${v}% chance to hit a second time`, col: '#c8ff7a' },
  w: { name: 'warding', on: 'armour', v: [.02, .035, .05], how: v => `Every blow hurts ${v}% less`, col: '#8fb0ff' }, t: { name: 'thorns', on: 'armour', v: [.06, .1, .16], how: v => `Gives back ${v}% of every blow`, col: '#7fe05a' }, m: { name: 'mercy', on: 'armour', v: [1, 2, 3], how: v => `Food heals ${v} more`, col: '#ffb0d8' }, k: { name: 'wisdom', on: 'armour', v: [.01, .02, .03], how: v => `${v}% more Fighting xp`, col: '#d8a0ff' },
};
const SLOTS = { weapon: 'weapon', head: 'armour', body: 'armour', legs: 'armour', shield: 'armour', feet: 'armour' };
export const base = id => String(id).split('*')[0], sort = q => SLOTS[q?.slot] || null;
/** The powers written in an id: [letter, level] pairs, or null when that is not how they are written. */
export function read(id, q) { const t = String(id).split('*')[1] || ''; if (!/^([a-z][123]){1,2}$/.test(t)) return null; const l = t.match(/../g).map(c => [c[0], +c[1]]); return l.every(([c]) => CHARMS[c]?.on === sort(q)) && (l.length < 2 || l[0][0] < l[1][0]) ? l : null; }
export const write = (id, l) => l.length ? `${base(id)}*${[...l].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([c, n]) => c + n).join('')}` : base(id);
export const value = (c, n) => CHARMS[c].v[n - 1], tell = ([c, n]) => { const v = value(c, n); return CHARMS[c].how(v < 1 ? +(v * 100).toFixed(1) : v); }, title = ([c, n]) => CHARMS[c].name + ROMAN[n];
/** Turns the plain list of things into one that also knows every enchanted version, made when somebody asks. They do not show up when listing it. */
export function withCharms(items) {
  const made = new Map(), look = id => { if (typeof id !== 'string') return undefined; if (Object.hasOwn(items, id)) return items[id]; if (!id.includes('*')) return undefined; if (made.has(id)) return made.get(id); const q = Object.hasOwn(items, base(id)) ? items[base(id)] : null, l = q && read(id, q), r = l ? { ...q, name: `${q.name} of ${l.map(title).join(' and ')}`, plain: q.name, charms: l, gold: q.gold + l.reduce((a, [, n]) => a + [0, 300, 1500, 6000][n], 0) } : undefined; if (made.size < 4000) made.set(id, r); return r; };
  return new Proxy(items, { get: (t, id) => look(id), has: (t, id) => !!look(id) });
}
/** What one more power does to a thing: a new one goes in when there is room, the same one grows, and otherwise the weakest makes way. */
export function add(id, q, c, n) { const l = (q.charms || []).map(x => [...x]), same = l.find(x => x[0] === c); if (same) same[1] = Math.min(3, n > same[1] ? n : same[1] + 1); else { if (l.length > 1) l.splice(l[0][1] <= l[1][1] ? 0 : 1, 1); l.push([c, n]); } return write(id, l); }
/** All the powers somebody wears, added up. */
export function powers(gear, items) { const p = {}; for (const id of Object.values(gear)) for (const [c, n] of items[id]?.charms || []) p[c] = (p[c] || 0) + value(c, n); return p; }
/* The table. Three offers for each thing, and they stay the same until you take one or shuffle them. */
export const PRICE = [{ needs: { js: 1, nn: 10 }, gold: 500, at: 0 }, { needs: { jr: 1, nn: 25, nl: 10 }, gold: 6000, at: 150 }, { needs: { jd: 1, nn: 60, nl: 40 }, gold: 50000, at: 350 }], SHUFFLE = { nn: 5 };
const mix = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0; h = Math.imul(h ^ h >>> 13, 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
export function offers(id, q, turn) { const on = sort(q); if (!on) return []; const r = mix(`${turn}:${id}`), l = Object.keys(CHARMS).filter(c => CHARMS[c].on === on && !(q.charms || []).some(x => x[0] === c && x[1] > 2)); return PRICE.map((p, i) => { const c = l.splice(Math.floor(r() * l.length), 1)[0]; return { c, n: i + 1, ...p, gives: add(id, q, c, i + 1) }; }); }
/** A random power on something a boss left behind, now and then two. `own` is the one it likes best. */
export function bless(id, q, own, random = Math.random) { const on = sort(q); if (!on) return id; const l = Object.keys(CHARMS).filter(c => CHARMS[c].on === on), lvl = () => { const k = random(); return k < .6 ? 1 : k < .9 ? 2 : 3; }, c = CHARMS[own]?.on === on && random() < .6 ? own : l[Math.floor(random() * l.length)], one = [[c, lvl()]]; if (random() < .2) { const rest = l.filter(x => x !== c); one.push([rest[Math.floor(random() * rest.length)], lvl()]); } return write(id, one); }
