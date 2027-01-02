// One More Lobster's things to aim for: bounties, treasure maps, special attacks, visitors and a list of deeds.
// The ideas come from reading the Old School RuneScape Wiki (slayer tasks, clue scrolls, special attacks, random events, diaries). Words, names and sums are our own.
import { levelOf } from './rules.js';
import { TIERS } from './tiers.js';
import { ITEMS, FOES, foe, arms, danger, guess } from './loot.js';
const lv = (s, k) => levelOf(s.xp[k], k), pickOf = (l, random) => l[Math.floor(random() * l.length)];
/* Bounties: a number of one monster to beat, for marks to spend at the board. */
export const PERKS = {
  hood: { name: 'Hunter’s hood', cost: 25, how: 'Hits a sixth harder on a bounty' }, sack: { name: 'Bigger bag', cost: 30, how: 'Four more spaces in the bag' }, purse: { name: 'Heavy purse', cost: 35, how: 'A quarter more gold from monsters' },
  horn: { name: 'Loud horn', cost: 40, how: 'Huge ones turn up twice as often' }, urn: { name: 'Bone urn', cost: 45, how: 'Bones and ash give Fighting xp as they drop, and you still keep them' }, nose: { name: 'Nose for maps', cost: 50, how: 'Treasure maps turn up twice as often' },
};
export const has = (s, k) => !!s.perks?.[k], HUGE = 60, SKIP = 3;
/** Somebody he can beat without much risk, and not the one he just did. */
export function bounty(s, random = Math.random) {
  const l = lv(s, 'fight'), w = arms(s, l), ok = FOES.filter(f => danger(l, w, f) < 2 && guess(l, w, f).ticks < 90), near = ok.slice(-6).filter(f => f.id !== s.bounty?.foe), f = pickOf(near.length ? near : ok.length ? ok : [FOES[0]], random);
  const n = Math.max(12, Math.min(60, Math.round(700 / Math.max(8, guess(l, w, f).ticks)) + Math.floor(random() * 9))); s.bounty = { foe: f.id, n, left: n }; return s.bounty;
}
/** What finishing one pays: more for tougher monsters, and extra every fifth in a row. */
export const pay = (f, streak) => (3 + Math.floor(f.level / 9)) * (streak % 5 === 0 ? 3 : 1);
/** Counts a win towards the bounty. Returns the marks when that finishes it. */
export function tally(s, id) { const b = s.bounty; if (!b || b.foe !== id || b.left < 1) return 0; if (--b.left) return 0; s.streak++; const n = pay(foe(id), s.streak); s.marks += n; s.bounties++; s.bounty = { ...b, left: 0 }; return n; }
export function perk(s, k) { const p = PERKS[k]; if (!p || has(s, k) || s.marks < p.cost) return false; s.marks -= p.cost; s.perks[k] = 1; return true; }
/* Treasure maps. Each step is a riddle for something he can do; doing it is the answer. Kinds: an item id, F: a monster, S: a pocket. */
const RIDDLES = [
  { l0: 'It stood in one place all its life and was rewarded with an axe.', r0: 'Small, pink and curled up. The sea is full of them and so is the starter plate.', c0: 'Take the smallest thing in the sea and make it warm.', o0: 'The colour of a penny, and the hill is full of it.', h0: 'White at the bottom, purple at the top, rude in a stew.', 'F:chicken': 'Why did it cross the road? Ask it, firmly.', 'F:cow': 'She has four stomachs and no idea you are coming.', 'F:rat': 'Bigger than a cat, and it has eaten one.', 'S:0': 'He grows everything he eats and never counts his coins.' },
  { l1: 'I was an acorn once. Now I am a table, nearly.', r1: 'It swims upstream and is very pleased with its spots.', c1: 'The spotty one from the river, done until the skin goes crisp.', o1: 'Grey, stubborn, and it goes red if you leave it in the rain.', b1: 'What the rain turns red, made into a brick.', h1: 'Long, green and white. An onion that went to a good school.', 'F:goblin': 'Short, green, and he left his homework in a cave.', 'F:skeleton': 'He has no body to go with.', 'F:guard': 'He has stood at the gate for years. Give him something to do.', 'F:hill': 'Lives on a small one, is a big one.', 'S:1': 'Up at four, covered in flour, never checks his back pocket.' },
  { l2: 'It weeps by the water and will not say why.', r2: 'Red coat, two knives, walks sideways out of an argument.', c2: 'One more. You know the one. Hot.', o2: 'As blue as the sky and three times heavier.', b2: 'The heavy sky, hammered flat.', h2: 'Cut a face in it and people leave sweets.', 'F:moss': 'He sat still for so long that things grew on him.', 'F:ice': 'A cold welcome from a very tall gentleman.', 'F:lesser': 'Not the great one. He is sensitive about it.', 'F:fire': 'Tall, warm, and no good around curtains.', 'F:green': 'Scales the colour of grass and a breath you will remember.', 'S:2': 'He is paid to catch thieves. Embarrass him.' },
  { l3: 'Churchyards are full of it, and long ago so were armies.', l4: 'You could read by this tree, if it stopped humming.', r3: 'All teeth and no small talk.', r4: 'It flies, but only where it is wet.', c3: 'It would have eaten you. Season well.', o3: 'It fell, it was wished on, and then it was dug up.', b3: 'A wish, hammered flat.', h3: 'Small, red, and it bites back.', h4: 'A bee and a fruit had an idea together.', 'F:witch': 'Her kitchen is a puddle and her cat is not a cat.', 'F:thief': 'You will not see him coming. Check your pockets. Too late.', 'F:monk': 'He took a vow of silence, and then he took it too far.', 'F:beetle': 'It eats rock and it has the figure to show for it.', 'F:gargoyle': 'It held up a church roof until it got bored.', 'F:forge': 'The fire went out years ago. Nobody told him.', 'F:blue': 'The colour of the sea, the temper of the weather.', 'F:demon': 'The lesser one has an older brother.', 'S:3': 'He owns the hill, the river and a wig. Take one of the three.', 'S:4': 'He counts it every night. Make tonight shorter.' },
];
export const TIER = ['Smudged map', 'Torn map', 'Burnt map', 'Sunken map'], STEPS = [3, 4, 5, 6];
const can = (s, id) => { const k = { l: 'wood', r: 'fish', c: 'cook', o: 'mine', b: 'smith', h: 'farm', S: 'steal' }[id[0]]; if (id[0] === 'F') return danger(lv(s, 'fight'), arms(s, lv(s, 'fight')), foe(id.slice(2))) < 2; return lv(s, k) >= TIERS[k][+id.at(-1)][1]; };
export const riddle = id => RIDDLES.find(r => r[id])?.[id];
/** Draws up a map. Only asks for things he is able to do today. */
export function chart(s, tier, random = Math.random) { const steps = []; for (let t = tier; t >= 0 && steps.length < STEPS[tier]; t--) { const l = Object.keys(RIDDLES[t]).filter(id => can(s, id)); while (l.length && steps.length < STEPS[tier]) steps.push(l.splice(Math.floor(random() * l.length), 1)[0]); } s.map = { tier, steps, at: 0 }; return s.map; }
/** Something was done. Moves the map on if that was the answer; hands over a casket at the end. Returns 'step', a casket id, or null. */
export function solve(s, id) { const m = s.map; if (!m || m.steps[m.at] !== id) return null; if (++m.at < m.steps.length) return 'step'; s.map = null; s.maps++; const c = 'q' + m.tier; s.bank[c] = (s.bank[c] || 0) + 1; return c; }
export const mapOdds = (s, f) => (f.level < 15 ? 90 : f.level < 45 ? 70 : 55) / (has(s, 'nose') ? 2 : 1), mapTier = f => f.level < 15 ? 0 : f.level < 45 ? 1 : f.level < 66 ? 2 : 3;
/* Special attacks: half his energy for something clever, depending on what he holds. */
export const SPECIAL = {
  d: ['Two quick stabs', 'Hits twice'], s: ['Lucky slice', 'Hits, and heals you for half of it'], w: ['Clean cut', 'Cannot miss'], a: ['Big swing', 'Up to half as hard again'], t: ['Over the top', 'Cannot miss, and up to a quarter harder'], whip: ['Triple crack', 'Hits three times'], maul: ['Earthquake', 'Two heavy blows'], bow: ['Two on the string', 'Two sure shots'], staff: ['Big bang', 'Cannot miss, and up to half as hard again'],
};
export const special = s => SPECIAL[ITEMS[s.gear.weapon]?.kind] || SPECIAL.d;
/** Works out one special attack against odds `m` (from sums). Returns the hits and what it heals. */
export function strike(s, m, random = Math.random) {
  const k = ITEMS[s.gear.weapon]?.kind, roll = (times = 1, sure = false) => sure || random() < Math.min(.97, m.hit * 1.4) ? Math.max(1, Math.round((.25 + random() * .75) * m.max * times)) : 0;
  const hits = k === 's' ? [roll(1.1)] : k === 'w' ? [roll(1.15, true)] : k === 'a' ? [roll(1.5)] : k === 't' ? [roll(1.25, true)] : k === 'bow' ? [roll(.9, true), roll(.9, true)] : k === 'staff' ? [roll(1.5, true)] : k === 'whip' ? [roll(.8), roll(.8), roll(.8)] : k === 'maul' ? [roll(1.1), roll(1.1)] : [roll(), roll()]; return { hits, heal: k === 's' ? Math.ceil(hits[0] / 2) : 0 };
}
/* Deeds: a list to tick off. Every six give 2% more xp in everything. */
const n = v => Number(v) || 0, all = o => Object.values(o).reduce((a, b) => a + n(b), 0), top = s => Math.max(...Object.keys(s.xp).map(k => lv(s, k))), low = s => Math.min(...Object.keys(s.xp).map(k => lv(s, k)));
export const DEEDS = [
  ['a1', 'Beat a cow', s => s.kills.cow], ['a2', 'Reach level 10 in anything', s => top(s) >= 10], ['a3', 'Wear a helmet', s => s.gear.head], ['a4', 'Beat 25 of anything', s => all(s.kills) >= 25], ['a5', 'Finish a bounty', s => s.bounties], ['a6', 'Die once. It happens', s => s.deaths],
  ['b1', 'Reach level 10 in everything', s => low(s) >= 10], ['b2', 'Finish a treasure map', s => s.maps], ['b3', 'Beat a hill giant', s => s.kills.hill], ['b4', 'Make a set of steel tools', s => s.axe > 1], ['b5', 'Find your first rare thing', s => Object.keys(s.ever).length], ['b6', 'Wear something on head, body, legs and arm', s => s.gear.head && s.gear.body && s.gear.legs && s.gear.shield],
  ['c1', 'Beat the Crab King', s => s.crabs], ['c2', 'Finish 5 bounties', s => s.bounties >= 5], ['c3', 'Beat something huge', s => s.huge], ['c4', 'Own a pet', s => Object.keys(s.pets).length], ['c5', 'Reach level 50 in anything', s => top(s) >= 50], ['c6', 'Beat a lesser demon', s => s.kills.lesser],
  ['d1', 'Beat a dragon', s => ['green', 'blue', 'black', 'steel', 'three'].some(k => s.kills[k])], ['d2', 'Finish 5 treasure maps', s => s.maps >= 5], ['d3', 'Reach level 40 in everything', s => low(s) >= 40], ['d4', 'Find 15 different rare things', s => Object.keys(s.ever).length >= 15], ['d5', 'Hold 100,000 gold', s => s.gold >= 1e5], ['d6', 'Buy everything on the bounty board', s => Object.keys(PERKS).every(k => has(s, k))],
  ['e1', 'Beat every kind of monster', s => FOES.every(f => s.kills[f.id])], ['e2', 'Reach level 99 in anything', s => top(s) > 98], ['e3', 'Wear a piece of wyrm gear', s => Object.values(s.gear).some(id => /^g6/.test(id))], ['e4', 'Finish 25 bounties', s => s.bounties >= 25], ['e5', 'Own five pets', s => Object.keys(s.pets).length > 4], ['e6', 'Beat 5,000 of anything', s => all(s.kills) >= 5000],
].map(([id, text, test]) => ({ id, text, test }));
/** Ticks off whatever has been done since last time, and pays for it. */
export function deeds(s) { const l = DEEDS.filter(d => !s.deeds[d.id] && d.test(s)); for (const d of l) { s.deeds[d.id] = 1; s.gold += prize(d); } return l; }
export const prize = d => ({ a: 200, b: 1500, c: 6000, d: 25000, e: 150000 })[d.id[0]], deedBonus = s => Math.floor(Object.keys(s.deeds || {}).length / 6) * .02;
/* Visitors turn up while somebody is watching, and leave after a minute. */
const FOODS = ['cm', 'c1', 'c2', 'h2', 'be'], SETS = [['c0', 'c1', 'c2', 'h0', 'h1', 'h2'], ['na', 'nw', 'nf', 'nc', 'nn', 'nl'], ['js', 'je', 'jr', 'jd'], ['g1h', 'g2p', 'g3l', 'g1k', 'g4m'], ['l0', 'l1', 'l2'], ['bn', 'bb', 'db']];
export function visitor(s, random = Math.random) {
  const r = random(), mix = l => l.map(v => [random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), purse = 60 + Object.keys(s.xp).reduce((a, k) => a + lv(s, k), 0) * 6;
  if (r < .28) return { kind: 'lamp', who: 'A man in a lamp', says: 'One wish! No, not that one. Pick a skill.', choices: Object.keys(s.xp) };
  if (r < .54) { const l = mix(FOODS).slice(0, 3); return { kind: 'pie', who: 'The pie lady', want: l[0], says: `Have the ${ITEMS[l[0]].name.toLowerCase()}, dear. Only that one, mind.`, choices: mix(l) }; }
  if (r < .8) { const [a, b] = mix(SETS), two = mix(a).slice(0, 2), odd = pickOf(b, random); return { kind: 'odd', who: 'A man with a microphone', want: odd, says: `For ${purse} gold: which is the odd one out?`, purse, choices: mix([...two, odd]) }; }
  return { kind: 'star', who: 'A star has crashed next to him', says: 'Tap it until it breaks, before it cools.', left: 12 };
}
/** Answers a visitor. Returns what to say, and whether it went well. */
export function answer(s, v, what, random = Math.random) {
  if (v.kind === 'lamp') { if (!(what in s.xp)) return null; const xp = lv(s, what) * 40; s.xp[what] += xp; return { ok: true, xp, say: `${xp} xp, just like that.` }; }
  if (v.kind === 'star') { if (--v.left > 0) return { more: true, ok: true }; const l = lv(s, 'mine'), id = l < 15 ? 'o0' : l < 30 ? 'o1' : l < 60 ? 'o2' : 'o3', gem = pickOf(['js', 'js', 'je', 'je', 'jr', 'jd'], random); s.bank[id] = (s.bank[id] || 0) + 25; s.bank[gem] = (s.bank[gem] || 0) + 1; s.xp.mine += l * 30; return { ok: true, say: `It cracks open: 25 ${ITEMS[id].name.toLowerCase()} and a ${ITEMS[gem].name.toLowerCase()}, sent to the bank.` }; }
  if (what !== v.want) return { ok: false, say: v.kind === 'pie' ? 'Not THAT one! She hits him with the tray.' : 'Wrong! The crowd groans. There is a crowd.' };
  if (v.kind === 'pie') { s.bank[what] = (s.bank[what] || 0) + 12; return { ok: true, say: `Lovely. She sends 12 ${ITEMS[what].name.toLowerCase()} to the bank.` }; } s.gold += v.purse; return { ok: true, say: `Correct! ${v.purse} gold.` };
}
/** Puts right the part of a save that belongs here. */
export function mend(o, s) {
  const num = v => Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0; for (const k of ['marks', 'streak', 'bounties', 'maps', 'huge']) o[k] = num(s[k]); o.energy = Math.min(100, s.energy == null ? 100 : num(s.energy)); o.big = s.big ? 1 : 0; for (const k in PERKS) if (s.perks?.[k]) o.perks[k] = 1; for (const d of DEEDS) if (s.deeds?.[d.id]) o.deeds[d.id] = 1;
  const b = s.bounty; if (b && foe(b.foe) && num(b.n)) o.bounty = { foe: b.foe, n: num(b.n), left: Math.min(num(b.left), num(b.n)) }; const m = s.map; if (m && [0, 1, 2, 3].includes(m.tier) && Array.isArray(m.steps) && m.steps.length && m.steps.every(riddle) && num(m.at) < m.steps.length) o.map = { tier: m.tier, steps: [...m.steps], at: num(m.at) }; return o;
}
