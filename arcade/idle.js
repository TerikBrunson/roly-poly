// One More Lobster's sums. The same function runs the game while you watch, while the tab is hidden, and for the hours you were away.
import { clamp, seeded } from './kit.js';
import { xpFor, levelOf } from './rules.js';
export const TICK = 1800, AWAY = 12 * 3600 * 1000;
export const SKILLS = { wood: 'Woodcutting', fish: 'Fishing', cook: 'Cooking', fight: 'Fighting', mine: 'Mining', smith: 'Smithing', farm: 'Farming', steal: 'Thieving' };
export const VERB = { wood: 'Chop', fish: 'Fish', cook: 'Cook', fight: 'Fight', mine: 'Mine', smith: 'Smith', farm: 'Farm', steal: 'Steal' };
// name, level, xp, then what it is worth in gold
export const TIERS = {
  wood: [['Logs', 1, 25, 3], ['Oak logs', 15, 38, 8], ['Willow logs', 30, 68, 16], ['Yew logs', 60, 175, 45]], fish: [['Shrimp', 1, 10, 3], ['Trout', 15, 50, 9], ['Lobster', 30, 90, 20], ['Shark', 60, 110, 42]],
  cook: [['Shrimp', 1, 12, 6], ['Trout', 15, 60, 15], ['Lobster', 30, 108, 32], ['Shark', 60, 132, 65]], fight: [['Giant rat', 1, 26, 8, 1, [3, 12]], ['Cave goblin', 12, 70, 20, 3, [10, 40]], ['Moss giant', 30, 170, 48, 6, [40, 130]], ['Fire demon', 55, 340, 95, 10, [150, 420]]],
  mine: [['Copper', 1, 18, 4], ['Iron', 15, 36, 11], ['Cobalt', 30, 66, 24], ['Star rock', 60, 150, 60]], smith: [['Copper bar', 1, 14, 11], ['Iron bar', 15, 34, 28], ['Cobalt bar', 30, 70, 60], ['Star bar', 60, 160, 150]],
  farm: [['Turnip', 1, 14, 4], ['Leek', 15, 34, 10], ['Pumpkin', 30, 72, 24], ['Fire pepper', 60, 150, 55]], steal: [['Farmer', 1, 12, [1, 5]], ['Baker', 15, 30, [3, 12]], ['Guard', 30, 62, [8, 30]], ['Duke', 60, 140, [25, 90]]],
};
// What lands in the bank: l logs, r raw fish, c cooked, o ore, b bars, h crops
const PUT = { wood: 'l', fish: 'r', cook: 'c', mine: 'o', smith: 'b', farm: 'h' }, FROM = { l: 'wood', r: 'fish', c: 'cook', o: 'mine', b: 'smith', h: 'farm' }, HEAL = { c: [3, 7, 12, 20], h: [2, 5, 9, 15] };
export const good = id => { const k = FROM[id[0]], t = TIERS[k][+id[1]]; return { name: (id[0] === 'r' ? 'Raw ' + t[0].toLowerCase() : id[0] === 'c' ? 'Cooked ' + t[0].toLowerCase() : t[0]), gold: t[3], heal: HEAL[id[0]]?.[+id[1]] || 0 }; };
export const GEAR = ['Bronze', 'Iron', 'Steel', 'Cobalt', 'Obsidian', 'Star'], KIT = { axe: 'tools', sword: 'sword', armour: 'armour' };
/** What the next piece of gear takes: bars of one kind, and gold. */
export const forge = n => n >= 5 ? null : { bar: 'b' + [0, 1, 1, 2, 3][n], n: [10, 20, 60, 90, 120][n], gold: [100, 500, 2500, 12000, 60000][n] };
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
].map(([id, name, from, odds, pic, col], i) => ({ id, name, from, odds, pic, col, i, rank: from === 'crab' ? (odds > 9 ? 3 : 2) : (from === 'fight' ? odds * 6.6 : odds) < 1000 ? 0 : odds < 5000 ? 1 : odds < 20000 ? 2 : 3 }));
export const RANK = ['Uncommon', 'Rare', 'Epic', 'Legendary'], rare = id => RARES.find(r => r.id === id);
export const PETS = { wood: ['Twiglet', 'squirrel'], fish: ['Splosh', 'otter'], cook: ['Cinder', 'little flame'], fight: ['Nibbles', 'cave rat'], mine: ['Pebble', 'rock'], smith: ['Clink', 'live anvil'], farm: ['Root', 'walking turnip'], steal: ['Pockets', 'magpie'], crab: ['Snips', 'crablet'] }, PET_ODDS = 26000;
export const fresh = now => ({ v: 2, xp: Object.fromEntries(Object.keys(SKILLS).map(k => [k, 0])), bank: {}, gold: 0, axe: 0, sword: 0, armour: 0, job: null, fetch: null, tier: {}, hp: 10, foe: 0, rest: 0, fuel: 0, found: {}, ever: {}, pets: {}, pet: null, crabs: 0, last: now, used: [], done: [] });
/** Makes a sound save out of whatever was stored, including one from the first version of the game. Nothing earned is lost. */
export function wake(s, now, old = null) {
  const o = fresh(now), num = v => Number.isFinite(+v) && +v > 0 ? +v : 0; if (!s && old) { for (const k in old.xp || {}) if (k in o.xp) o.xp[k] = num(old.xp[k]); o.gold = num(old.gold); for (const k of ['axe', 'sword', 'armour']) o[k] = clamp(num(old[k]) | 0, 0, 5); o.crabs = num(old.crabs); for (const b of old.bag || []) if (/^[lrc][0-3]$/.test(b)) o.bank[b] = (o.bank[b] || 0) + 1; if (old.pet) { o.pets.crab = 1; o.pet = 'crab'; } o.job = old.job in SKILLS ? old.job : null; o.hp = maxHp(o); return o; }
  if (!s || typeof s !== 'object') return o; for (const k in o.xp) o.xp[k] = num(s.xp?.[k]); for (const k of ['gold', 'crabs', 'foe', 'rest', 'fuel']) o[k] = num(s[k]); for (const k of ['axe', 'sword', 'armour']) o[k] = clamp(num(s[k]) | 0, 0, 5); for (const k in s.bank || {}) if (/^[lrcobh][0-3]$/.test(k) && num(s.bank[k])) o.bank[k] = Math.floor(num(s.bank[k])); for (const r of RARES) { if (num(s.found?.[r.id])) o.found[r.id] = Math.floor(num(s.found[r.id])); if (s.ever?.[r.id] || o.found[r.id]) o.ever[r.id] = 1; } for (const k in PETS) if (s.pets?.[k]) o.pets[k] = 1;
  o.pet = o.pets[s.pet] ? s.pet : null; o.job = s.job in SKILLS ? s.job : null; for (const k in TIERS) if (s.tier?.[k] >= 0 && s.tier[k] < 4) o.tier[k] = s.tier[k] | 0; o.hp = clamp(num(s.hp) || 1, 1, maxHp(o)); o.last = Math.min(now, num(s.last) || now); o.used = Array.isArray(s.used) ? s.used.map(String).slice(-400) : []; o.done = Array.isArray(s.done) ? s.done.map(String).slice(-40) : []; return o;
}
export const lv = (s, k) => levelOf(s.xp[k]), total = s => Object.keys(SKILLS).reduce((a, k) => a + lv(s, k), 0), maxHp = s => 10 + Math.floor(lv(s, 'fight') * .8);
export const progress = (s, k) => { const l = lv(s, k), a = xpFor(l), b = xpFor(l + 1); return l > 98 ? 1 : (s.xp[k] - a) / (b - a); };
/** Extra xp, as a share: every different rare from that skill helps, and so does the pet that follows you. */
export const bonus = (s, k) => RARES.reduce((a, r) => a + (r.from === k && s.ever[r.id] ? [.02, .04, .08, .15][r.rank] : 0), 0) + (s.pet === k ? .1 : 0);
export const luck = s => 1 + Object.keys(s.pets).length * .04 + (s.pet === 'crab' ? .1 : 0);
export const best = (s, k) => { const l = lv(s, k), t = TIERS[k].reduce((a, q, i) => l >= q[1] ? i : a, 0); return Math.min(t, s.tier[k] ?? 9); };
/** Who he fights. With no food he will not pick a fight he keeps losing. */
export const foeFor = s => { let t = best(s, 'fight'); if (!food(s)) while (t && TIERS.fight[t][4] - s.armour * .7 > maxHp(s) * .125) t--; return t; };
const count = (s, c) => [0, 1, 2, 3].reduce((a, i) => a + (s.bank[c + i] || 0), 0), dig = (s, c, top = 3) => { for (let i = top; i >= 0; i--) if (s.bank[c + i]) return i; return -1; }, take = (s, id, n = 1) => { s.bank[id] -= n; if (s.bank[id] <= 0) delete s.bank[id]; };
export const food = s => count(s, 'c') + count(s, 'h');
/** What he is really doing now. Cooking with no fish means going fishing first; he sorts that out himself. */
export function doing(s) {
  if (!s.job) return null; if (s.fetch) { const { k, n } = s.fetch; if (s.job === k || count(s, PUT[k]) >= n) s.fetch = null; else return k; } const need = (k, n) => { s.fetch = { k, n }; return k; };
  if (s.job === 'cook' || s.job === 'smith') { const raw = s.job === 'cook' ? 'r' : 'o'; if (dig(s, raw, best(s, s.job)) < 0) { const k = s.job === 'cook' ? 'fish' : 'mine', cap = best(s, s.job); return best(s, k) > cap ? s.job + '-stuck' : need(k, 60); } if (!s.fuel && !count(s, 'l')) return need('wood', 20); } return s.job;
}
/** Runs `n` ticks. Returns what happened, for the message on screen or the summary when you come back. */
export function run(s, n, random = Math.random) {
  const out = { xp: {}, got: {}, rares: [], pets: [], levels: {}, gold: 0, burnt: 0, kills: 0, caught: 0, last: null }, was = Object.fromEntries(Object.keys(SKILLS).map(k => [k, lv(s, k)])); let L = { ...was }, lucky = luck(s), B = Object.fromEntries(Object.keys(SKILLS).map(k => [k, 1 + bonus(s, k)]));
  const bank = id => { s.bank[id] = (s.bank[id] || 0) + 1; out.got[id] = (out.got[id] || 0) + 1; }, gain = (k, xp) => { const v = Math.max(1, Math.round(xp * B[k])); s.xp[k] += v; out.xp[k] = (out.xp[k] || 0) + v; if (s.xp[k] >= xpFor(L[k] + 1) && L[k] < 99) L[k] = lv(s, k); for (const r of RARES) if (r.from === k && random() * r.odds < lucky) { s.found[r.id] = (s.found[r.id] || 0) + 1; s.ever[r.id] = 1; out.rares.push(r.id); B[k] = 1 + bonus(s, k); } if (!s.pets[k] && random() * PET_ODDS < (k === 'fight' ? 7 : 1)) { s.pets[k] = 1; s.pet ||= k; out.pets.push(k); lucky = luck(s); B[k] = 1 + bonus(s, k); } };
  const cash = g => { s.gold += g; out.gold += g; }, pay = ([a, b]) => cash(a + Math.floor(random() * (b - a + 1)));
  for (let i = 0; i < n; i++) {
    const j = doing(s); out.last = null; if (!j) break; if (j !== 'fight' && s.hp < 10 + Math.floor(L.fight * .8)) s.hp += .1; if (j.endsWith('-stuck')) { s.tier[s.job === 'cook' ? 'fish' : 'mine'] = best(s, s.job); continue; } const t = j === 'fight' ? foeFor(s) : best(s, j), q = TIERS[j][t];
    if (j === 'wood' || j === 'fish' || j === 'mine' || j === 'farm') { if (random() < clamp(.34 + (L[j] - q[1]) * .011 + s.axe * .055, .15, .92)) { bank(PUT[j] + t); gain(j, q[2]); out.last = ['got', PUT[j] + t]; } }
    else if (j === 'cook') { const k = dig(s, 'r', t); if (!s.fuel) { const l = [0, 1, 2, 3].find(a => s.bank['l' + a]); take(s, 'l' + l); s.fuel = 8 + l * 6; out.last = ['fire']; continue; } s.fuel--; take(s, 'r' + k); if (random() < clamp(.42 - (L.cook - TIERS.cook[k][1]) * .017, .02, .5)) { out.burnt++; out.last = ['burnt', 'c' + k]; } else { bank('c' + k); gain('cook', TIERS.cook[k][2]); out.last = ['got', 'c' + k]; } }
    else if (j === 'smith') { const k = dig(s, 'o', t); if (!s.fuel) { const l = [0, 1, 2, 3].find(a => s.bank['l' + a]); take(s, 'l' + l); s.fuel = 8 + l * 6; out.last = ['fire']; continue; } s.fuel--; if (random() < .5) { take(s, 'o' + k); bank('b' + k); gain('smith', TIERS.smith[k][2]); out.last = ['got', 'b' + k]; } }
    else if (j === 'steal') { if (s.rest > 0) { s.rest--; continue; } if (random() < clamp(.42 + (L.steal - q[1]) * .012, .3, .94)) { pay(q[3]); gain('steal', q[2]); out.last = ['stole', q[0]]; } else if (random() < .3) { s.rest = 6; out.caught++; out.last = ['caught', q[0]]; } }
    else if (j === 'fight') {
      const max = 10 + Math.floor(L.fight * .8); if (s.rest > 0) { s.hp = Math.min(max, s.hp + 1 + max / 40); s.rest--; if (s.hp >= max) s.rest = 0; continue; } if (!(s.foe > 0) || s.foeAt !== t) { s.foe = q[3]; s.foeAt = t; continue; }
      const hit = Math.floor(random() * (3 + Math.floor(L.fight * .14) + s.sword * 2)); s.foe -= hit; out.last = ['hit', hit]; if (s.foe <= 0) { s.foe = 0; out.kills++; pay(q[5]); gain('fight', q[2]); out.last = ['won', q[0]]; } else if (random() < .62) s.hp -= Math.max(0, Math.floor(random() * (q[4] + 1)) - Math.floor(s.armour * .7));
      if (s.hp <= max * .4) { const c = dig(s, 'c'), h = dig(s, 'h'), id = c >= 0 ? 'c' + c : h >= 0 ? 'h' + h : null; if (id) { take(s, id); s.hp = Math.min(max, Math.max(1, s.hp) + good(id).heal); out.last = ['ate', id]; } else { s.hp = Math.max(1, s.hp); s.rest = 60; s.foe = 0; out.last = ['rest']; } }
    }
  }
  for (const k in was) if (lv(s, k) > was[k]) out.levels[k] = lv(s, k); return out;
}
/** Everything owed since last time, up to twelve hours. */
export function catchUp(s, now, random) { const gap = clamp(now - s.last, 0, AWAY), n = Math.floor(gap / TICK); s.last = now - s.last > AWAY ? now : s.last + n * TICK; return { n, ...run(s, n, random) }; }
/* Trading. Items travel between people as a code: pull one out of your collection, and whoever types the code gets it. */
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', check = (i, n) => { let h = 7919 + i * 104729; for (const c of n) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return ABC[h & 31] + ABC[h >>> 5 & 31] + ABC[h >>> 10 & 31]; };
export function wrap(s, id, random = Math.random) { const r = rare(id); if (!r || !(s.found[id] > 0)) return null; if (!--s.found[id]) delete s.found[id]; const n = Array.from({ length: 6 }, () => ABC[random() * 32 | 0]).join(''); return `CRAB-${ABC[r.i >> 5]}${ABC[r.i & 31]}${check(r.i, n)}-${n}`; }
export function unwrap(s, text) { const m = /CRAB-?(.)(.)(...)-?(.{6})$/.exec(String(text).toUpperCase().replace(/\s/g, '')); if (!m) return { error: 'That does not look like a trade code.' }; const i = ABC.indexOf(m[1]) * 32 + ABC.indexOf(m[2]), r = RARES[i]; if (!r || check(i, m[4]) !== m[3]) return { error: 'That code has a typing mistake in it.' }; if (s.used.includes(m[4])) return { error: 'You have already opened that one.' }; s.used.push(m[4]); s.found[r.id] = (s.found[r.id] || 0) + 1; s.ever[r.id] = 1; return { got: r }; }
const WHO = ['Old Marla', 'Captain Biscuit', 'A tall stranger', 'The potion lady', 'Two goblins in a coat', 'Ferret Joe', 'Sister Agnes'];
/** Three swaps at the dock, new every four hours. They always want something and give something of the same sort of rarity. */
export function offers(now) { const slot = Math.floor(now / 144e5), r = seeded(slot * 31 + 5), pool = RARES.filter(q => q.from !== 'crab'); return [0, 0, 1].map((rank, n) => { const l = pool.filter(q => q.rank === rank), a = l[r() * l.length | 0]; let b = l[r() * l.length | 0]; if (b === a) b = l[(l.indexOf(a) + 1) % l.length]; const up = r() < .3 && rank < 2, c = pool.filter(q => q.rank === rank + 1); return { id: `${slot}-${n}`, who: WHO[r() * WHO.length | 0], wants: a.id, n: up ? 3 : 1, gives: up ? c[r() * c.length | 0].id : b.id, ends: (slot + 1) * 144e5 }; }); }
export function swap(s, o) { if (s.done.includes(o.id) || !((s.found[o.wants] || 0) >= o.n)) return false; s.found[o.wants] -= o.n; if (!s.found[o.wants]) delete s.found[o.wants]; s.found[o.gives] = (s.found[o.gives] || 0) + 1; s.ever[o.gives] = 1; s.done.push(o.id); return true; }
export function craft(s, k) { const f = forge(s[k]); if (!f || (s.bank[f.bar] || 0) < f.n || s.gold < f.gold) return false; take(s, f.bar, f.n); s.gold -= f.gold; s[k]++; return true; }
export const CRATE = 20000;
/** A crate off the boat: gold for a surprise. */
export function crate(s, random = Math.random) { if (s.gold < CRATE) return null; s.gold -= CRATE; const k = random(), rank = k < .03 ? 2 : k < .25 ? 1 : 0, l = RARES.filter(r => r.rank === rank && r.from !== 'crab'), r = l[random() * l.length | 0]; s.found[r.id] = (s.found[r.id] || 0) + 1; s.ever[r.id] = 1; return r; }
export function sell(s, id, keep = 0) { const n = (s.bank[id] || 0) - keep; if (n <= 0) return 0; take(s, id, n); const g = n * good(id).gold; s.gold += g; return g; }
