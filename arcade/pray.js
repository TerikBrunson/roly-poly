// One More Lobster: prayer. What bones are good for, what he can pray for in a fight, and how long his faith lasts.
import { ITEMS, FOES } from './loot.js';
import { levelOf } from './rules.js';
import { perksAt, boosts } from './grow.js';
/** Prayer xp for burying one. On an altar, while he prays, it is worth three times as much. */
export const BONES = { bn: 5, bb: 15, db: 72, as: 25, lb: 150, cb: 1500 }, ALTAR = 3;
/** How a monster hits. Some know more than one way, and pick one each time they turn up. */
export const HITS = Object.fromEntries(FOES.map(f => [f.id, { guard: ['sword', 'bow'], moss: ['sword', 'magic'], ice: ['sword', 'magic'], lesser: ['sword', 'magic'], dust: ['magic'], mage: ['magic'], blink: ['magic', 'sword'], fire: ['sword', 'magic'], gargoyle: ['sword', 'bow'], demon: ['sword', 'magic'], black: ['sword', 'magic'], steel: ['sword', 'bow'], three: ['sword', 'bow', 'magic'], chef: ['sword', 'bow'], witch: ['magic'], thief: ['sword', 'bow'], monk: ['magic', 'sword'], forge: ['sword', 'magic'] }[f.id] || ['sword']]));
export const WAY = { sword: 'claws and blades', bow: 'arrows', magic: 'magic' }, WARD = .6;
/* One of each kind at a time. Costs are faith per tick (1.8 seconds) while something is standing in front of him. */
export const PRAYERS = [
  ['hide', 'Thick hide', 'skin', 1, .12, 'Gets hit a little less', { def: .08 }], ['grip', 'Firm grip', 'hit', 5, .15, 'Hits a little harder and more often', { att: .06, str: .06 }], ['wind', 'Second wind', 'soul', 12, .15, 'Heals a little, all the time', { regen: 1 }],
  ['oak', 'Oak skin', 'skin', 20, .2, 'Gets hit less', { def: .15 }], ['lion', 'Lion’s heart', 'hit', 28, .3, 'Hits harder and more often', { att: .12, str: .12 }], ['sword', 'Guard: blades', 'guard', 35, .35, 'Claws and blades hurt 40% less', {}], ['bow', 'Guard: arrows', 'guard', 38, .35, 'Arrows hurt 40% less', {}], ['magic', 'Guard: magic', 'guard', 42, .35, 'Magic and fire hurt 40% less', {}],
  ['ghost', 'Kind ghost', 'soul', 48, .1, 'If he dies, six piles stay with him, not three', {}], ['wall', 'Castle wall', 'skin', 55, .35, 'Gets hit a lot less', { def: .25 }], ['arm', 'Giant’s arm', 'hit', 62, .45, 'Hits a lot harder and more often', { att: .18, str: .18 }], ['candle', 'Last candle', 'soul', 72, .2, 'The blow that would kill him uses up all his faith instead', {}], ['king', 'King’s wrath', 'hit', 85, .6, 'Hits like a king', { att: .25, str: .25 }],
].map(([id, name, kind, level, cost, how, does]) => ({ id, name, kind, level, cost, how, does })), prayer = id => PRAYERS.find(p => p.id === id);
const lvl = s => levelOf(s.xp.pray, 'pray');
export const maxFaith = s => 10 + lvl(s);
/** What he is praying for right now. Nothing, while his faith is used up. */
export const active = s => s.spent ? [] : Object.values(s.pious).map(prayer).filter(Boolean);
export const praying = (s, id) => active(s).some(p => p.id === id);
/** Food, potions and prayers, added up. */
export function ups(s, level) { const b = boosts(s.buff, level); for (const p of active(s)) for (const k of ['att', 'str', 'def']) if (p.does[k]) b[k] += Math.max(1, Math.floor(level * p.does[k])); return b; }
/** Starts or stops one. A new one takes the place of another of its kind. */
export function pray(s, id) { const p = prayer(id); if (!p || lvl(s) < p.level) return false; if (s.pious[p.kind] === id) delete s.pious[p.kind]; else s.pious[p.kind] = id; if (s.spent && s.faith >= 1) s.spent = 0; return true; }
/** One tick of faith: it runs out while prayers are working, and comes back by itself. Praying at an altar fills it fast. Once it is gone, they rest until half of it is back. Says whether anything stopped or started. */
export function tickFaith(s, how, E) { const max = maxFaith(s), was = s.spent; if (how === 'fight') s.faith -= active(s).reduce((a, p) => a + p.cost, 0) * (1 - (E.cheap || 0)); s.faith = Math.min(max, s.faith + (how === 'pray' ? 2 : how === 'fight' && !s.spent && active(s).length ? 0 : .2) * (1 + (E.calm || 0))); if (s.faith <= 0) { s.faith = 0; s.spent = 1; } else if (s.spent && s.faith >= max / 2) s.spent = 0; return was !== s.spent; }
/** What burying `n` of them is worth, and the faith it gives back. */
export const grave = (s, id, n = 1) => ({ xp: BONES[id] * n * (1 + (perksAt('pray', lvl(s)).dig || 0)), faith: BONES[id] * n / 4 });
export const offering = (s, has) => s.offer ? ['db', 'as', 'bb', 'bn'].find(has) : null;
export function mendPray(o, s) { const num = v => Number.isFinite(+v) && +v > 0 ? +v : 0; for (const k in s.pious || {}) { const p = prayer(s.pious[k]); if (p?.kind === k && lvl(o) >= p.level) o.pious[k] = p.id; } o.faith = s.faith === undefined ? maxFaith(o) : Math.min(maxFaith(o), num(s.faith)); o.spent = s.spent ? 1 : 0; o.offer = s.offer === 0 ? 0 : 1; if (['sword', 'bow', 'magic'].includes(s.way)) o.way = s.way; if (s.perks?.urn && !s.xp?.pray && s.offer === undefined) for (const k of ['bn', 'bb', 'db', 'as']) o.auto[k] ||= 2; return o; }
export const isBone = id => Object.hasOwn(BONES, id) && !!ITEMS[id];
