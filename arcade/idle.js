// One More Lobster's sums. The same function runs the game while you watch, while the tab is hidden, and for the hours you were away.
import { clamp, seeded } from './kit.js';
import { xpFor, levelOf } from './rules.js';
import { TIERS } from './tiers.js';
import { ITEMS, FOES, foe as foeBy, worn, sums, danger, guess, spill, CHESTS, METAL } from './loot.js';
import * as T from './town.js';
import { perksAt, standing, hpAt, boosts, POWER, MIX, isPotion } from './grow.js';
export { TIERS };
export const TICK = 1800, AWAY = 12 * 3600 * 1000;
export const SKILLS = { wood: 'Woodcutting', fish: 'Fishing', cook: 'Cooking', fight: 'Fighting', mine: 'Mining', smith: 'Smithing', farm: 'Farming', steal: 'Thieving', brew: 'Brewing' };
export const VERB = { wood: 'Chop', fish: 'Fish', cook: 'Cook', fight: 'Fight', mine: 'Mine', smith: 'Smith', farm: 'Farm', steal: 'Steal', brew: 'Brew' };
// What lands in the bag: l logs, r raw fish, c cooked, o ore, b bars, h crops, p potions
const PUT = { wood: 'l', fish: 'r', cook: 'c', mine: 'o', smith: 'b', farm: 'h', brew: 'p' };
export const good = id => ({ heal: 0, ...ITEMS[id] });
export const GEAR = METAL;
/** What the next set of tools takes: bars of one kind, and gold. */
export const forge = n => n >= 7 ? null : { bar: 'b' + [0, 1, 1, 2, 3, 4, 5][n], n: [10, 20, 60, 90, 120, 160, 220][n], gold: [100, 500, 2500, 12000, 60000, 300000, 1500000][n] };
// id, name, where from, one in how many, picture, colour. Rarer ones help more.
export const RARES = [
  ['w1', 'Squirrel savings', 'wood', 400, 'nut', '#b9783f'], ['w2', 'Humming acorn', 'wood', 2000, 'nut', '#6fcf5a'], ['w3', 'Golden twig', 'wood', 9000, 'twig', '#ffd23f'], ['w4', 'The First Axe', 'wood', 40000, 'axe', '#8fe0ff'],
  ['f1', 'Somebody’s boot', 'fish', 400, 'boot', '#8a5a32'], ['f2', 'Bottle with a map', 'fish', 2000, 'bottle', '#7fd0a8'], ['f3', 'Pearl lobster', 'fish', 9000, 'lobster', '#f0e6ff'], ['f4', 'Moon hook', 'fish', 40000, 'hook', '#ffe98a'],
  ['c1', 'Grandma’s spoon', 'cook', 400, 'spoon', '#c98a4a'], ['c2', 'Smoking hat', 'cook', 2000, 'hat', '#ffffff'], ['c3', 'Secret sauce', 'cook', 9000, 'bottle', '#ff5a3a'], ['c4', 'Pan that sings', 'cook', 40000, 'pan', '#ffd23f'],
  ['x1', 'Rat crown', 'fight', 60, 'crown', '#c9a24a'], ['x2', 'Goblin love letter', 'fight', 300, 'scroll', '#ffb0c8'], ['x3', 'Giant’s tooth', 'fight', 1300, 'tooth', '#fff6d8'], ['x4', 'Ember blade', 'fight', 6000, 'sword', '#ff7a2a'],
  ['m1', 'Odd fossil', 'mine', 400, 'shell', '#c8b89a'], ['m2', 'Geode', 'mine', 2000, 'gem', '#b48af0'], ['m3', 'Heart of the hill', 'mine', 9000, 'gem', '#ff4a5a'], ['m4', 'Fallen star', 'mine', 40000, 'star', '#fff3a0'],
  ['s1', 'Bent nail', 'smith', 400, 'nail', '#a8b0bc'], ['s2', 'Ring of soot', 'smith', 2000, 'ring', '#5a5a6a'], ['s3', 'Dwarf’s hammer', 'smith', 9000, 'hammer', '#d99a3a'], ['s4', 'Unbreakable spoon', 'smith', 40000, 'spoon', '#9ff0ff'],
  ['h1', 'Turnip with a face', 'farm', 400, 'turnip', '#e8a0d0'], ['h2', 'Four-leaf leek', 'farm', 2000, 'leaf', '#7fe05a'], ['h3', 'Glass pumpkin', 'farm', 9000, 'turnip', '#ffa23a'], ['h4', 'Seed of everything', 'farm', 40000, 'nut', '#ffffff'],
  ['t1', 'Someone’s keys', 'steal', 400, 'key', '#c9c0a8'], ['t2', 'Loaded dice', 'steal', 2000, 'dice', '#ffffff'], ['t3', 'The Duke’s wig', 'steal', 9000, 'wig', '#f4ecd8'], ['t4', 'Key to nowhere', 'steal', 40000, 'key', '#ffd23f'],
  ['k1', 'Crab King’s claw', 'crab', 5, 'claw', '#f0683a'], ['k2', 'Crab King’s crown', 'crab', 25, 'crown', '#ffd23f'],
  ['p1', 'Cork that whistles', 'brew', 400, 'nut', '#d8b07a'], ['p2', 'Bottled fog', 'brew', 2000, 'bottle', '#cfe0f0'], ['p3', 'Love potion, expired', 'brew', 9000, 'bottle', '#ff7ab8'], ['p4', 'Drop of yesterday', 'brew', 40000, 'gem', '#7affd8'], // trade codes count along this list, so new ones go at the end
].map(([id, name, from, odds, pic, col], i) => ({ id, name, from, odds, pic, col, i, rank: from === 'crab' ? (odds > 9 ? 3 : 2) : (from === 'fight' ? odds * 6.6 : odds) < 1000 ? 0 : odds < 5000 ? 1 : odds < 20000 ? 2 : 3 }));
export const RANK = ['Uncommon', 'Rare', 'Epic', 'Legendary'], rare = id => RARES.find(r => r.id === id);
export const PETS = { wood: ['Twiglet', 'squirrel'], fish: ['Splosh', 'otter'], cook: ['Cinder', 'little flame'], fight: ['Nibbles', 'cave rat'], mine: ['Pebble', 'rock'], smith: ['Clink', 'live anvil'], farm: ['Root', 'walking turnip'], steal: ['Pockets', 'magpie'], brew: ['Fizz', 'potion blob'], crab: ['Snips', 'crablet'] }, PET_ODDS = 26000;
export const CRAB = 45 * 6e4, SPACE = 28, PILES = 12, POOLS = ['bag', 'bank', 'ground'];
export const fresh = now => ({ v: 3, xp: Object.fromEntries(Object.keys(SKILLS).map(k => [k, 0])), bag: {}, bank: {}, ground: {}, grave: null, gear: { weapon: 'g0d' }, gold: 0, axe: 0, job: null, fetch: null, tier: {}, pick: null, kills: {}, met: {}, deaths: 0, hp: 10, foe: 0, rest: 0, fuel: 0, found: {}, ever: {}, pets: {}, pet: null, crabs: 0, last: now, used: [], done: [], marks: 0, streak: 0, bounties: 0, bounty: null, perks: {}, map: null, maps: 0, huge: 0, big: 0, energy: 100, deeds: {}, wrapped: null, crabAt: 0, buff: {}, chew: 0, slow: 0, sip: 0, helper: null, capes: {}, stock: {} });
/** Old swords and armour were a number. This is the same thing as real pieces. */
const dress = (sword, armour) => ({ weapon: `g${sword}${sword ? 's' : 'd'}`, ...(armour ? { head: `g${armour}h`, body: `g${armour}p`, legs: `g${armour}l` } : {}) });
/** Makes a sound save out of whatever was stored, including one from either earlier version of the game. Nothing earned is lost. */
export function wake(s, now, old = null) {
  const o = fresh(now), num = v => Number.isFinite(+v) && +v > 0 ? +v : 0, tier = v => clamp(num(v) | 0, 0, 5), pile = (from, to) => { for (const k in from || {}) if (Object.hasOwn(ITEMS, k) && Math.floor(num(from[k]))) to[k] = Math.floor(num(from[k])); };
  if (!s && old) { for (const k in old.xp || {}) if (k in o.xp) o.xp[k] = num(old.xp[k]); o.gold = num(old.gold); o.axe = tier(old.axe); o.gear = dress(tier(old.sword), tier(old.armour)); o.crabs = num(old.crabs); for (const b of old.bag || []) if (/^[lrc][0-3]$/.test(b)) o.bank[b] = (o.bank[b] || 0) + 1; if (old.pet) { o.pets.crab = 1; o.pet = 'crab'; } o.job = old.job in SKILLS ? old.job : null; o.hp = maxHp(o); return o; }
  if (!s || typeof s !== 'object') return o; for (const k in o.xp) o.xp[k] = num(s.xp?.[k]); for (const k of ['gold', 'crabs', 'foe', 'rest', 'fuel', 'deaths']) o[k] = num(s[k]); o.axe = clamp(num(s.axe) | 0, 0, 7); for (const k of POOLS) pile(s[k], o[k]);
  if (s.gear && typeof s.gear === 'object') { o.gear = {}; for (const k in s.gear) if (ITEMS[s.gear[k]]?.slot === k) o.gear[k] = s.gear[k]; } else o.gear = dress(tier(s.sword), tier(s.armour));
  if (s.grave?.items) { const items = {}; pile(s.grave.items, items); if (Object.keys(items).length) o.grave = { items, foe: String(s.grave.foe) }; } o.pick = foeBy(s.pick) ? s.pick : null; for (const f of FOES) if (num(s.kills?.[f.id])) o.kills[f.id] = Math.floor(num(s.kills[f.id])); for (const k in s.met || {}) if (Object.hasOwn(ITEMS, k)) o.met[k] = 1;
  for (const r of RARES) { if (num(s.found?.[r.id])) o.found[r.id] = Math.floor(num(s.found[r.id])); if (s.ever?.[r.id] || o.found[r.id]) o.ever[r.id] = 1; } for (const k in PETS) if (s.pets?.[k]) o.pets[k] = 1;
  o.pet = o.pets[s.pet] ? s.pet : null; o.job = s.job in SKILLS ? s.job : null; o.foeAt = s.foeAt; for (const k in TIERS) if (s.tier?.[k] >= 0 && s.tier[k] < TIERS[k].length) o.tier[k] = s.tier[k] | 0; o.hp = clamp(num(s.hp) || 1, 1, maxHp(o) + 15); for (const k in s.buff || {}) if (POWER[k]?.ticks && num(s.buff[k])) o.buff[k] = Math.min(400, Math.floor(num(s.buff[k]))); o.sip = s.sip ? 1 : 0; o.helper = HANDS.includes(s.helper) ? s.helper : null; for (const k in SKILLS) if (s.capes?.[k]) o.capes[k] = 1; for (const k of HANDS) if (STOCK.includes(s.stock?.[k])) o.stock[k] = s.stock[k]; const g = s.fetch; if (g && HANDS.includes(g.k) && num(g.n) && num(g.n) <= 500) o.fetch = { k: g.k, n: num(g.n), ...(g.k === 'farm' && MIX.some(m => m[1] === g.t) && num(g.herbs) ? { t: g.t, herbs: num(g.herbs) } : {}) }; o.last = Math.min(now, num(s.last) || now); o.used = Array.isArray(s.used) ? s.used.map(String).slice(-400) : []; o.done = Array.isArray(s.done) ? s.done.map(String).slice(-40) : []; if (typeof s.wrapped?.text === 'string') o.wrapped = { text: s.wrapped.text.slice(0, 40), name: String(s.wrapped.name).slice(0, 60) }; o.crabAt = Math.min(now + CRAB, num(s.crabAt)); return T.mend(o, s);
}
export const lv = (s, k) => levelOf(s.xp[k]), total = s => Object.keys(SKILLS).reduce((a, k) => a + lv(s, k), 0), maxHp = s => hpAt(lv(s, 'fight')), HANDS = ['wood', 'fish', 'mine', 'farm'], perks = (s, k) => perksAt(k, lv(s, k)), rank = s => standing(total(s)), away = s => AWAY + rank(s).hours * 36e5;
export const progress = (s, k) => { const l = lv(s, k), a = xpFor(l), b = xpFor(l + 1); return l > 98 ? 1 : (s.xp[k] - a) / (b - a); };
/** Extra xp, as a share: every different rare from that skill helps, and so does the pet that follows you. */
export const bonus = (s, k) => RARES.reduce((a, r) => a + (r.from === k && s.ever[r.id] ? [.02, .04, .08, .15][r.rank] : 0), 0) + (s.pet === k ? .1 : 0) + T.deedBonus(s) + rank(s).xp;
export const luck = s => 1 + Object.keys(s.pets).length * .04 + (s.pet === 'crab' ? .1 : 0) + rank(s).luck;
export const best = (s, k) => { const l = lv(s, k), t = TIERS[k].reduce((a, q, i) => l >= q[1] ? i : a, 0); return Math.min(t, s.tier[k] ?? 9); };
/** Who he fights: the one you picked, however silly, or else the toughest one he can handle comfortably. */
export function autoFoe(s) { const w = worn(s.gear), l = lv(s, 'fight'); return FOES.reduce((a, f) => !danger(l, w, f) && guess(l, w, f).ticks < 90 ? f : a, FOES[0]); }
export const foeFor = s => foeBy(s.pick) || autoFoe(s);
export const risk = (s, f) => danger(lv(s, 'fight'), worn(s.gear), f, boosts(s.buff, lv(s, 'fight')));
/* Two places for things: the bag he carries (28 spaces, but any amount of one thing takes one space) and the bank. */
export const have = (s, id) => (s.bag[id] || 0) + (s.bank[id] || 0), space = s => SPACE + (T.has(s, 'sack') ? 4 : 0) + rank(s).bag, room = s => space(s) - Object.keys(s.bag).length;
const cut = (pool, id, n) => { if (!(id in pool)) return; pool[id] -= n; if (pool[id] <= 0) delete pool[id]; }, put = (pool, id, n) => { pool[id] = (pool[id] || 0) + n; };
export function keep(s, id, n = 1) { put(s.bag[id] || room(s) > 0 ? s.bag : s.bank, id, n); }
/** Uses some up: from the bag first, then the bank. */
export function take(s, id, n = 1) { const a = Math.min(n, s.bag[id] || 0); if (a) cut(s.bag, id, a); if (n > a) cut(s.bank, id, n - a); }
const worth = (id, n) => good(id).gold * n + (good(id).slot ? 1 : 0);
/** Into the bag, or onto the ground when there is no space left. Only the best dozen piles stay on the ground. */
export function stow(s, id, n = 1) { if (s.bag[id] || room(s) > 0) { put(s.bag, id, n); return true; } put(s.ground, id, n); const l = Object.keys(s.ground); if (l.length > PILES) delete s.ground[l.reduce((a, k) => worth(k, s.ground[k]) < worth(a, s.ground[a]) ? k : a)]; return false; }
/** Moves some or all of a pile between bag, bank and ground. Says no when the bag is full. */
export function move(s, id, from, to, n = Infinity) { n = Math.min(n, s[from][id] || 0); if (!n || to === 'bag' && !s.bag[id] && room(s) < 1) return 0; cut(s[from], id, n); put(s[to], id, n); return n; }
export function bankAll(s, keepFood = false) { let n = 0; for (const id of Object.keys(s.bag)) if (!(keepFood && good(id).heal)) { move(s, id, 'bag', 'bank'); n++; } return n; }
/** Puts something on. What he had there goes where the new thing came from. */
export function wear(s, id) { const q = ITEMS[id], from = s.bag[id] ? 'bag' : s.bank[id] ? 'bank' : null; if (!q?.slot || !from || lv(s, 'fight') < q.need) return false; cut(s[from], id, 1); const off = [s.gear[q.slot]]; if (q.two) { off.push(s.gear.shield); delete s.gear.shield; } if (q.slot === 'shield' && ITEMS[s.gear.weapon]?.two) { off.push(s.gear.weapon); delete s.gear.weapon; } s.gear[q.slot] = id; for (const k of off) if (k) put(from === 'bag' && (s.bag[k] || room(s) > 0) ? s.bag : s.bank, k, 1); return true; }
export function strip(s, slot) { const id = s.gear[slot]; if (!id) return false; delete s.gear[slot]; put(s.bag[id] || room(s) > 0 ? s.bag : s.bank, id, 1); return true; }
export function fetchGrave(s) { if (!s.grave) return 0; let n = 0; for (const [id, k] of Object.entries(s.grave.items)) { put(s.bag[id] || room(s) > 0 ? s.bag : s.bank, id, k); n++; } s.grave = null; return n; }
/** He dies: he wakes at home with what he wears, his gold and his three best piles. The rest waits in a grave, until he dies again. */
function die(s) { const l = Object.keys(s.bag).sort((a, b) => worth(b, s.bag[b]) - worth(a, s.bag[a])).slice(3); if (l.length) { const items = {}; for (const id of l) { items[id] = s.bag[id]; delete s.bag[id]; } s.grave = { items, foe: s.foeAt }; } s.deaths++; s.pick = null; s.big = 0; s.foe = 0; s.rest = 12; s.hp = 1; s.buff = {}; s.slow = 0; }
const best4 = (s, c, pools, top = 5) => { for (let i = top; i >= 0; i--) if (pools.some(p => s[p][c + i])) return c + i; return null; }, ALL = ['bag', 'bank'], count = (s, c) => [0, 1, 2, 3, 4, 5].reduce((a, i) => a + have(s, c + i), 0);
const raw = (s, t) => best4(s, 'r', ALL, t) || (have(s, 'mt') ? 'mt' : null), meal = (s, pools) => best4(s, 'c', pools) || best4(s, 'h', pools) || ['cm', 'be'].find(k => pools.some(p => s[p][k])) || null;
/** Eats the best thing he has. Says what it was, or null. */
export function eatOne(s) { const id = meal(s, ALL); if (!id) return null; take(s, id); s.hp = Math.min(maxHp(s), s.hp + heals(s, id)); return id; }
export const heals = (s, id) => good(id).heal ? good(id).heal + (perks(s, 'cook').tasty || 0) : 0;
/** Eats or drinks one thing by hand: no swing lost, and food does its extra trick. Food needs a moment to go down; potions do not. Returns what it healed, or null. */
export function eat(s, id) { const p = POWER[id], drink = isPotion(id), h = heals(s, id); if (!h && !drink || !have(s, id) || !drink && s.chew > 0) return null; const max = maxHp(s) + (p?.over || 0), was = s.hp; take(s, id); if (!drink) s.chew = 2; s.hp = Math.max(s.hp, Math.min(max, s.hp + h)); if (p?.ticks) sup(s, id); return { healed: Math.round(s.hp - was), how: p?.how }; }
const sup = (s, id) => { s.buff[id] = POWER[id].ticks * (isPotion(id) && perks(s, 'brew').long ? 2 : 1); };
/** What he would drink on his own, if he has it and it is not working yet. */
function thirsty(s, f, shield) { const on = Object.keys(s.buff), got = l => l.find(k => have(s, k)); if (!on.some(k => ['p6', 'p5', 'p1', 'p0'].includes(k))) { const k = got(['p6', 'p5', 'p1', 'p0']); if (k) return k; } if (f.fire && !shield && !boosts(s.buff, 1).fire && have(s, 'p3')) return 'p3'; return s.hp < maxHp(s) * .6 && !s.buff.p4 && have(s, 'p4') ? 'p4' : null; }
/** The best potion up to `t` that he has the makings of, or -1. And the best one he could grow the crop for. */
const mixable = (s, t) => { for (let i = t; i >= 0; i--) if (have(s, 'he') >= MIX[i][0] && have(s, 'h' + MIX[i][1])) return i; return -1; }, growable = (s, t) => { while (t > 0 && lv(s, 'farm') < TIERS.farm[MIX[t][1]][1]) t--; return t; };
export const food = s => count(s, 'c') + count(s, 'h') + have(s, 'cm') + have(s, 'be');
/* How much he brings back when a job runs out of something. You can choose, per thing. */
export const STOCK = [20, 50, 100, 250, 500], stockOf = (s, k) => s.stock[k] || { wood: 20, farm: 20 }[k] || 50;
export function restock(s, k, n) { if (!STOCK.includes(n) || !HANDS.includes(k)) return false; s.stock[k] = n; const f = s.fetch; if (f?.k === k) { if (f.herbs) f.herbs = f.herbs / f.n * n; f.n = n; } return true; }
/** The trip he is on for another job: what for, how much he has and how much he wants. Null when he is not on one. */
export function errand(s) { const k = doing(s), f = s.fetch; if (!f || k === s.job) return null; return { k, of: f.n, have: Math.min(f.n, f.herbs ? have(s, 'h' + f.t) : count(s, PUT[k])), herbs: f.herbs, got: f.herbs ? Math.min(f.herbs, have(s, 'he')) : 0, enough: doing({ ...s, fetch: null }) === s.job }; }
/** Cuts the trip short, if he has what he needs to do at least a little of the job. */
export function goBack(s) { if (!errand(s)?.enough) return false; s.fetch = null; return true; }
/** What he is really doing now. Cooking with no fish means going fishing first; he sorts that out himself. */
export function doing(s) {
  if (!s.job) return null; if (s.fetch && !['cook', 'smith', 'brew'].includes(s.job)) s.fetch = null; if (s.fetch) { const { k, n } = s.fetch; if (s.job === k || (s.fetch.herbs ? have(s, 'he') >= s.fetch.herbs && have(s, 'h' + s.fetch.t) >= n : count(s, PUT[k]) >= n)) s.fetch = null; else return k; } const need = (k, n) => { s.fetch = { k, n }; return k; };
  if (s.job === 'cook' || s.job === 'smith') { if (!(s.job === 'cook' ? raw(s, best(s, 'cook')) : best4(s, 'o', ALL, best(s, 'smith')))) { const k = s.job === 'cook' ? 'fish' : 'mine'; return need(k, stockOf(s, k)); } if (!s.fuel && !count(s, 'l')) return need('wood', stockOf(s, 'wood')); }
  if (s.job === 'brew' && mixable(s, best(s, 'brew')) < 0) { const [herbs, crop] = MIX[growable(s, best(s, 'brew'))]; const n = stockOf(s, 'farm'); s.fetch = { k: 'farm', n, t: crop, herbs: herbs * n }; return 'farm'; } return s.job;
}
/** Runs `n` ticks. Returns what happened, for the message on screen or the summary when you come back. */
export function run(s, n, random = Math.random) {
  const out = { xp: {}, got: {}, rares: [], pets: [], levels: {}, gold: 0, burnt: 0, kills: 0, caught: 0, left: 0, deaths: [], capes: [], helped: 0, beat: {}, loot: [], last: null, marks: 0, maps: [], huge: 0 }, was = Object.fromEntries(Object.keys(SKILLS).map(k => [k, lv(s, k)])); let L = { ...was }, E = Object.fromEntries(Object.keys(SKILLS).map(k => [k, perksAt(k, L[k])])), hands = rank(s).hands, lucky = luck(s), B = Object.fromEntries(Object.keys(SKILLS).map(k => [k, 1 + bonus(s, k)]));
  const did = id => { const r = T.solve(s, id); if (r) out.maps.push(r); }; let W = worn(s.gear), F = foeFor(s), M = sums(L.fight, W, F, boosts(s.buff, L.fight)); const look = () => { F = foeFor(s); M = sums(L.fight, W, F, boosts(s.buff, L.fight)); }; const bank = (id, n = 1) => { if (s.fetch) keep(s, id, n); else if (!stow(s, id, n)) out.left++; out.got[id] = (out.got[id] || 0) + n; did(id); }, gain = (k, xp) => { const v = Math.max(1, Math.round(xp * B[k])); s.xp[k] += v; out.xp[k] = (out.xp[k] || 0) + v; if (s.xp[k] >= xpFor(L[k] + 1) && L[k] < 99) { L[k] = lv(s, k); E[k] = perksAt(k, L[k]); hands = rank(s).hands; lucky = luck(s); if (k === 'fight') look(); } for (const r of RARES) if (r.from === k && random() * r.odds < lucky * (1 + E[k].rare)) { s.found[r.id] = (s.found[r.id] || 0) + 1; s.ever[r.id] = 1; out.rares.push(r.id); B[k] = 1 + bonus(s, k); } if (!s.pets[k] && random() * PET_ODDS < (k === 'fight' ? 7 : 1)) { s.pets[k] = 1; s.pet ||= k; out.pets.push(k); lucky = luck(s); B[k] = 1 + bonus(s, k); } };
  const cash = g => { s.gold += g; out.gold += g; };
  const two = k => 1 + (random() < E[k].two ? 1 : 0), extras = k => { for (const [id, odds] of E[k].find) if (random() * odds < 1) { bank(id); s.met[id] = 1; } };
  for (let i = 0; i < n; i++) {
    const j = doing(s); out.last = null; if (!j) break; if (s.chew > 0) s.chew--; if (s.helper && hands && random() < hands * .25) { const id = PUT[s.helper] + best(s, s.helper); put(s.bank, id, 1); out.helped++; out.hand = id; if (s.helper === 'farm' && random() < .3) put(s.bank, 'he', 1); } s.energy = Math.min(100, s.energy + .7); if (j !== 'fight') s.hp = Math.max(s.hp, Math.min(hpAt(L.fight), s.hp + .1)); const t = j === 'fight' ? 0 : s.fetch?.herbs ? s.fetch.t : j !== s.job && j !== 'wood' ? Math.min(best(s, j), best(s, s.job)) : best(s, j), q = TIERS[j]?.[t];
    if (j === 'wood' || j === 'fish' || j === 'mine' || j === 'farm') { if (random() < clamp(.34 + (L[j] - q[1]) * .011 + s.axe * .05, .15, .9) + E[j].fast) { bank(PUT[j] + t, two(j)); if (j === 'farm' && random() < (s.fetch ? .6 : .2)) { bank('he', E.farm.herbs ? 2 : 1); s.met.he = 1; } extras(j); gain(j, q[2]); out.last = ['got', PUT[j] + t]; } }
    else if (j === 'cook') { const id = raw(s, t), k = id === 'mt' ? 0 : +id[1], to = id === 'mt' ? 'cm' : 'c' + k; if (!s.fuel) { const l = [0, 1, 2, 3, 4, 5].find(a => have(s, 'l' + a)); take(s, 'l' + l); s.fuel = (8 + l * 6) * (E[j].fuel ? 2 : 1); out.last = ['fire']; continue; } s.fuel--; take(s, id); if (random() < clamp(.42 - (L.cook - TIERS.cook[k][1]) * .017 - (E.cook.burn || 0), .02, .5) / (E.cook.half ? 2 : 1)) { out.burnt++; out.last = ['burnt', to]; } else { bank(to, two('cook')); gain('cook', TIERS.cook[k][2]); out.last = ['got', to]; } }
    else if (j === 'smith') { const k = +best4(s, 'o', ALL, t)[1]; if (!s.fuel) { const l = [0, 1, 2, 3, 4, 5].find(a => have(s, 'l' + a)); take(s, 'l' + l); s.fuel = (8 + l * 6) * (E[j].fuel ? 2 : 1); out.last = ['fire']; continue; } s.fuel--; if (random() < .5 + E.smith.fast) { take(s, 'o' + k); bank('b' + k, two('smith')); gain('smith', TIERS.smith[k][2]); out.last = ['got', 'b' + k]; } }
    else if (j === 'brew') { const k = mixable(s, t); if (random() < .45 + E.brew.fast) { take(s, 'he', MIX[k][0]); take(s, 'h' + MIX[k][1]); bank('p' + k, two('brew')); gain('brew', TIERS.brew[k][2]); out.last = ['got', 'p' + k]; } }
    else if (j === 'steal') { if (s.rest > 0) { s.rest--; continue; } if (random() < clamp(.42 + (L.steal - q[1]) * .012,   .3, .94) + E.steal.fast) { const [lo, hi] = q[3]; cash(Math.round((lo + random() * (hi - lo)) * (1 + (E.steal.purse || 0)))); extras('steal'); gain('steal', q[2]); did('S:' + t); out.last = ['stole', q[0]]; } else if (!E.steal.ghost && random() < .3) { s.rest = E.steal.legs ? 3 : 6; out.caught++; out.last = ['caught', q[0]]; } }
    else if (j === 'fight') {
      const max = hpAt(L.fight); if (s.sip && E.brew.sip && s.rest < 1) { const k = thirsty(s, F, W.fire); if (k) { take(s, k); sup(s, k); look(); out.last = ['drank', k]; } } let over = false; for (const k in s.buff) { if (POWER[k].regen) s.hp = Math.max(s.hp, Math.min(max, s.hp + 1)); if (--s.buff[k] <= 0) { delete s.buff[k]; over = true; } } if (over) look();
      if (s.rest > 0) { s.hp = Math.min(max, s.hp + 1 + max / 40); s.rest--; if (s.hp >= max) s.rest = 0; continue; } if (!(s.foe > 0) || s.foeAt !== F.id) { if (s.foeAt !== F.id) s.big = 0; s.foe = F.hp * (s.big ? 3 : 1); s.foeAt = F.id; continue; } const on = s.bounty?.foe === F.id && s.bounty.left > 0;
      if (s.slow) s.slow = 0; else if (random() < M.rate) { let hit = random() < M.hit ? Math.floor(random() * (M.max * (on && T.has(s, 'hood') ? 7 / 6 : 1) + 1)) : 0; const crit = hit > 0 && random() < (E.fight.crit || 0); if (crit) hit *= 2; s.foe -= hit; out.last = ['hit', hit, crit]; }
      if (s.foe < .5) { s.foe = 0; const big = s.big; out.kills++; out.beat[F.id] = (out.beat[F.id] || 0) + 1; s.kills[F.id] = (s.kills[F.id] || 0) + 1; out.loot = spill(F, random); if (big) { out.loot.push(...spill(F, random), ...spill(F, random)); s.huge++; out.huge++; } s.big = on && random() * T.HUGE < (T.has(s, 'horn') ? 2 : 1) ? 1 : 0; out.marks += T.tally(s, F.id); did('F:' + F.id); if (!s.map && random() * T.mapOdds(s, F) < 1) { T.chart(s, T.mapTier(F), random); out.maps.push('new'); } let ash = 0; if (T.has(s, 'urn')) out.loot = out.loot.filter(([id, n]) => { const x = { bn: 5, bb: 15, db: 72, as: 25 }[id]; ash += (x || 0) * n; return !x; }); if (T.has(s, 'purse')) out.loot = out.loot.map(([id, n]) => [id, id === 'gold' ? Math.round(n * 1.25) : n]); out.from = F.id; for (const [id, n] of out.loot) { if (id === 'gold') cash(n); else { bank(id, n); s.met[id] = 1; } } gain('fight', F.hp * (big ? 12 : 4) + ash); out.last = ['won', F.name]; continue; }
      if (random() < M.foeRate) { const fire = F.fire && random() < 1 / 3, n = fire ? Math.floor(random() * (M.burn + 1)) : random() < M.foeHit ? Math.floor(random() * (F.max + 1)) : 0; s.hp -= s.big ? Math.ceil(n * 1.3) : n; if (fire && n) out.last = ['burn', n]; }
      if (s.hp <= 0) { out.deaths.push(F.id); out.last = ['died', F.name]; die(s); look(); continue; }
      if (s.hp <= Math.max(max * .4, Math.min(F.max, max * .7))) {
        let id = meal(s, ['bag']); if (!id && (id = meal(s, ['bank']))) { const n = Math.min(40, s.bank[id]); if (s.bag[id] || room(s) > 0) move(s, id, 'bank', 'bag', n); } // a quick run to the bank for more
        if (id) { take(s, id); if (!E.fight.quick) s.slow = 1; s.hp = Math.min(max, s.hp + good(id).heal + (E.cook.tasty || 0)); out.last = ['ate', id]; }
        else if (s.hp <= max * .4) { if (random() < M.foeRate * M.foeHit) s.hp -= Math.floor(random() * (F.max + 1)); if (s.hp <= 0) { out.deaths.push(F.id); out.last = ['died', F.name]; die(s); look(); } else { s.rest = 60; s.foe = 0; out.last = ['rest']; } } // running away is not free
      }
    }
  }
  for (const k in was) if (lv(s, k) > was[k]) out.levels[k] = lv(s, k); for (const k in SKILLS) if (L[k] > 98 && !s.capes[k]) { s.capes[k] = 1; keep(s, 'y' + k); out.capes.push(k); } return out;
}
/** Everything owed since last time, up to twelve hours, or more for somebody the harbour trusts. */
export function catchUp(s, now, random) { const gap = clamp(now - s.last, 0, away(s)), n = Math.floor(gap / TICK); s.last = now - s.last > away(s) ? now : s.last + n * TICK; return { n, ...run(s, n, random) }; }
/* Trading. Items travel between people as a code: pull one out of your collection, and whoever types the code gets it. */
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', check = (i, n) => { let h = 7919 + i * 104729; for (const c of n) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return ABC[h & 31] + ABC[h >>> 5 & 31] + ABC[h >>> 10 & 31]; };
export function wrap(s, id, random = Math.random) { const r = rare(id); if (!r || !(s.found[id] > 0)) return null; if (!--s.found[id]) delete s.found[id]; const n = Array.from({ length: 6 }, () => ABC[random() * 32 | 0]).join(''); return `CRAB-${ABC[r.i >> 5]}${ABC[r.i & 31]}${check(r.i, n)}-${n}`; }
export function unwrap(s, text) { const m = /CRAB-?(.)(.)(...)-?(.{6})$/.exec(String(text).toUpperCase().replace(/\s/g, '')); if (!m) return { error: 'That does not look like a trade code.' }; const i = ABC.indexOf(m[1]) * 32 + ABC.indexOf(m[2]), r = RARES[i]; if (!r || check(i, m[4]) !== m[3]) return { error: 'That code has a typing mistake in it.' }; if (s.used.includes(m[4])) return { error: 'You have already opened that one.' }; s.used.push(m[4]); s.found[r.id] = (s.found[r.id] || 0) + 1; s.ever[r.id] = 1; return { got: r }; }
const WHO = ['Old Marla', 'Captain Biscuit', 'A tall stranger', 'The potion lady', 'Two goblins in a coat', 'Ferret Joe', 'Sister Agnes'];
/** Three swaps at the dock, new every four hours. They always want something and give something of the same sort of rarity. */
export function offers(now) { const slot = Math.floor(now / 144e5), r = seeded(slot * 31 + 5), pool = RARES.filter(q => q.from !== 'crab'); return [0, 0, 1].map((rank, n) => { const l = pool.filter(q => q.rank === rank), a = l[r() * l.length | 0]; let b = l[r() * l.length | 0]; if (b === a) b = l[(l.indexOf(a) + 1) % l.length]; const up = r() < .3 && rank < 2, c = pool.filter(q => q.rank === rank + 1); return { id: `${slot}-${n}`, who: WHO[r() * WHO.length | 0], wants: a.id, n: up ? 3 : 1, gives: up ? c[r() * c.length | 0].id : b.id, ends: (slot + 1) * 144e5 }; }); }
export function swap(s, o) { if (s.done.includes(o.id) || !((s.found[o.wants] || 0) >= o.n)) return false; s.found[o.wants] -= o.n; if (!s.found[o.wants]) delete s.found[o.wants]; s.found[o.gives] = (s.found[o.gives] || 0) + 1; s.ever[o.gives] = 1; s.done.push(o.id); return true; }
export function craft(s) { const f = forge(s.axe); if (!f || have(s, f.bar) < f.n || s.gold < f.gold) return false; take(s, f.bar, f.n); s.gold -= f.gold; s.axe++; return true; }
const MANY = [2, 3, 6, 8, 12, 15, 20, 26], SMITH = [1, 15, 30, 50, 65, 72, 85, 95];
/** What one wearable takes to make: things, gold and a Smithing level. Null when it can only be found. */
export function recipe(id, thrift = 0) { const q = ITEMS[id], x = { ud: [{}, 500, 1], ua: [{ jr: 1 }, 2000, 1], ug: [{ jz: 1 }, 20000, 1], uf: [{ df: 1 }, 50000, 1] }[id]; if (x) return { needs: x[0], gold: x[1], level: x[2] }; return q?.bars ? { needs: { ['b' + [0, 1, 1, 2, 2, 3, 4, 5][q.metal]]: Math.ceil(q.bars * MANY[q.metal] * (1 - thrift)) }, gold: 0, level: SMITH[q.metal] } : null; }
export function make(s, id) { const r = recipe(id, perks(s, 'smith').thrift); if (!r || lv(s, 'smith') < r.level || s.gold < r.gold || Object.entries(r.needs).some(([k, n]) => have(s, k) < n)) return false; for (const k in r.needs) take(s, k, r.needs[k]); s.gold -= r.gold; keep(s, id); return true; }
/** Uses a key (or two halves of one) and tips out what was inside. */
export function unlock(s, id, random = Math.random) { const c = CHESTS[id], n = ITEMS[id]?.opens; if (!c || have(s, id) < n) return null; take(s, id, n); const out = c.sure.map(q => [...q]); let k = random() * c.of; for (const [what, w, many] of c.l) if ((k -= w) < 0) { out.push([what, many]); break; } for (const [what, many] of out) if (what === 'gold') s.gold += many; else { keep(s, what, many); s.met[what] = 1; } return out; }
/** The dock shop: plain things for somebody starting out. The best piece of each metal has to be made or won. */
export const SHOP = { gear: [0, 1, 2, 3].map(m => [...'dwmqc'].map(k => `g${m}${k}`)), goods: ['cm', 'be', 'c0', 'c1', 'l0', 'he'] };
export const price = id => Math.ceil(ITEMS[id].gold * (ITEMS[id].slot ? 2.5 : 3)) + 1;
export function buy(s, id, n = 1) { if (!(n >= 1) || !SHOP.goods.includes(id) && !SHOP.gear.flat().includes(id) || s.gold < price(id) * n) return false; s.gold -= price(id) * n; keep(s, id, n); return true; }
export const CRATE = 20000;
/** A crate off the boat: gold for a surprise. */
export function crate(s, random = Math.random) { if (s.gold < CRATE) return null; s.gold -= CRATE; const k = random(), rank = k < .03 ? 2 : k < .25 ? 1 : 0, l = RARES.filter(r => r.rank === rank && r.from !== 'crab'), r = l[random() * l.length | 0]; s.found[r.id] = (s.found[r.id] || 0) + 1; s.ever[r.id] = 1; return r; }
export function sell(s, id, from = 'bank', n = Infinity) { n = Math.min(n, s[from][id] || 0); if (!n) return 0; cut(s[from], id, n); const g = n * good(id).gold; s.gold += g; return g; }
export const cost = s => 50 - (perks(s, 'fight').cheap || 0);
/** Half his energy on a special attack. The blow lands at once; a beaten monster falls on the next tick. */
export function special(s, random = Math.random) { const f = foeFor(s); if (s.job !== 'fight' || s.energy < cost(s) || s.rest > 0 || !(s.foe >= .5) || s.foeAt !== f.id) return null; s.energy -= cost(s); const r = T.strike(s, sums(lv(s, 'fight'), worn(s.gear), f, boosts(s.buff, lv(s, 'fight'))), random); s.foe = Math.max(.1, s.foe - r.hits.reduce((a, b) => a + b, 0)); s.hp = Math.min(maxHp(s), s.hp + r.heal); return r; }
