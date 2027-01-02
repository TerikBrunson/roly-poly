// One More Lobster's housekeeping: putting the bag in order, selling things on arrival, and knowing where everything comes from.
import { ITEMS, FOES, TABLES, CHESTS } from './loot.js';
import { TIERS } from './tiers.js';
import { isPotion } from './grow.js';
import { isBone } from './pray.js';
import { base } from './charms.js';
const MADE = { l: 'wood', r: 'fish', c: 'cook', o: 'mine', b: 'smith', h: 'farm', p: 'brew' };
export const KINDS = { gear: 'To wear', food: 'Food', potion: 'Potions', rune: 'Runes and arrows', stuff: 'Materials', gem: 'Gems and treasure', bone: 'Bones and skins' }, ORDER = Object.keys(KINDS);
/** What sort of thing it is. */
export const kindOf = id => { const q = ITEMS[id]; return q.slot ? 'gear' : isPotion(id) ? 'potion' : q.heal ? 'food' : q.ammo || /^n[a-z]$/.test(id) ? 'rune' : q.opens || /^j|^sc$|^df$|^go$/.test(id) ? 'gem' : /^(bn|bb|db|as|lb|cb|hi|hg|hu|hk|fe|mt)$/.test(id) ? 'bone' : 'stuff'; };
/** The ids of one place in the order he likes: by worth, by kind, by name, or just as they lie. */
export function inOrder(s, where) {
  const l = Object.keys(s[where]), by = s.by[where], val = id => ITEMS[id].gold * s[where][id];
  return by === 'worth' ? l.sort((a, b) => val(b) - val(a)) : by === 'kind' ? l.sort((a, b) => ORDER.indexOf(kindOf(a)) - ORDER.indexOf(kindOf(b)) || ITEMS[b].gold - ITEMS[a].gold) : by === 'name' ? l.sort((a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name)) : l;
}
/** Puts one thing in front of another, or at the end. From then on the order is his own. */
export function place(s, where, id, before = null) { if (!s[where][id] || id === before) return false; const l = inOrder(s, where).filter(q => q !== id), at = l.indexOf(before); l.splice(at < 0 ? l.length : at, 0, id); s[where] = Object.fromEntries(l.map(q => [q, s[where][q]])); s.by[where] = 'mine'; return true; }
export const BY = { worth: 'Worth', kind: 'Kind', name: 'Name', mine: 'My own' };
/** More than one of something: "3 steel bars", but never "logss". */
export const plural = (name, n) => n === 1 || /s$|ore$|meat$|armour$|ash$|fish$|shrimp$|trout$|^(copper|iron|cobalt)$/i.test(name) ? name : / a crystal key$/.test(name) ? 'crystal key halves' : /y$/.test(name) && !/[aeiou]y$/.test(name) ? `${name.slice(0, -1)}ies` : `${name}s`;
const share = (table, id, deep = 0) => { const t = TABLES[table]; return t.l.reduce((a, [q, w]) => a + w / t.of * (q === id ? 1 : q[0] === '*' && deep < 4 ? share(q.slice(1), id, deep + 1) : 0), 0); };
/** Every way to get one: who drops it and how often (one in so many), what it is inside of, and the job that makes it. */
export function sources(id) {
  id = base(id); const from = []; for (const f of FOES) { const miss = f.drops.reduce((a, d) => a * (1 - Math.min(1, (d.id === id ? 1 : d.id[0] === '*' ? share(d.id.slice(1), id) : 0) / d.odds)), 1); if (miss < 1 - 1e-7) from.push({ foe: f, odds: 1 / (1 - miss) }); }
  const c = id[0], k = /^[lrcobhp]\d$/.test(id) ? MADE[c] : null; return { foes: from.sort((a, b) => a.odds - b.odds), chests: Object.keys(CHESTS).filter(q => CHESTS[q].sure.some(x => x[0] === id) || CHESTS[q].l.some(x => x[0] === id)), job: k && { k, level: TIERS[k][+id[1]][1], tier: +id[1] } };
}
/** What to do for one goal of the story: the job, and which kind of it. */
export function route(g) { if (g.kind === 'beat') return { job: 'fight', pick: g.what }; if (g.kind === 'level') return { job: g.what }; if (g.kind === 'give') return { job: MADE[g.what[0]], tier: +g.what[1] }; return { boss: g.kind }; }
/** Puts right the part of a save that belongs here. */
export function mendHandy(o, s) { for (const k of ['bag', 'bank']) if (BY[s.by?.[k]]) o.by[k] = s.by[k]; for (const k in s.auto || {}) if (ITEMS[k] && s.auto[k]) o.auto[k] = s.auto[k] === 2 && isBone(k) ? 2 : 1; if (/^n[a-z]$/.test(s.spell)) o.spell = s.spell; return o; }
