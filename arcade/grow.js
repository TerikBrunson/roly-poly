// One More Lobster's long climb: what every few levels bring, what the total level brings, and what food and potions do.
import { TIERS } from './tiers.js';
/* Per skill: level, name, what it does, and the sums behind it. Together with the tiers there is something new every five to ten levels.
   two: chance of a second one. fast: better odds each try. rare: luckier with rare finds. find: [thing, one in how many]. */
const RARE = [50, 'Sharp eye', 'Rare finds here turn up a quarter more often', { rare: .25 }], twins = (at, name, what) => [[20, name, `One time in ten he gets two ${what}`, { two: .1 }], [70, `${name}, again`, `Two ${what}, one time in four`, { two: .15 }], [95, 'Twice as nice', `Two ${what}, half the time`, { two: .25 }]].slice(...at);
export const MILES = {
  wood: [[10, 'Bird nests', 'Seeds fall out of the tree now and then', { find: ['se', 40] }], ...twins([], 'Double chop', 'logs'), [40, 'Slow burners', 'A log on the fire lasts twice as long', { fuel: 1 }], [80, 'Gem in the bark', 'Emeralds turn up in the wood', { find: ['je', 300] }]],
  fish: [[10, 'Loose net', 'Fewer torn nets, so more fish', { fast: .05 }], ...twins([], 'Two on a hook', 'fish'), [40, 'Better bait', 'They bite more often', { fast: .06 }], [80, 'Sunken keys', 'Half a crystal key comes up in the net', { find: ['kh', 1200] }]],
  cook: [[10, 'Watchful', 'Burns less', { burn: .08 }], ...twins([], 'Big pan', 'meals'), [40, 'Steady hand', 'Burns half as much', { half: 1 }], [80, 'Secret seasoning', 'Everything he eats heals 3 more', { tasty: 3 }]],
  fight: [[10, 'Eats on the run', 'Stopping to eat no longer costs a swing', { quick: 1 }], [20, 'Heavy hand', 'One hit in twenty lands double', { crit: .05 }], [40, 'Thick skin', '5 more hit points', { hp: 5 }], [70, 'Heavier hand', 'One hit in seven lands double', { crit: .1 }], [80, 'Deep breath', 'Special attacks cost 40 energy, not 50', { cheap: 10 }], [95, 'Leather all over', '10 more hit points', { hp: 10 }]],
  mine: [[10, 'Glitter', 'Sapphires turn up in the rock', { find: ['js', 150] }], ...twins([], 'Rich seam', 'lots of ore'), [40, 'Good swing', 'The rock gives way more often', { fast: .06 }], [80, 'Deep pocket', 'Diamonds turn up in the rock', { find: ['jd', 600] }]],
  smith: [[10, 'Hot coals', 'Bars come quicker', { fast: .06 }], ...twins([], 'Clean pour', 'bars'), [40, 'Banked fire', 'A log on the fire lasts twice as long', { fuel: 1 }], [80, 'No waste', 'Gear takes a fifth fewer bars', { thrift: .2 }]],
  farm: [[10, 'Green fingers', 'Twice as many herbs in the rows', { herbs: 1 }], ...twins([], 'Full rows', 'crops'), [40, 'Good soil', 'Crops come up more often', { fast: .06 }], [80, 'Something shiny', 'Rubies turn up in the soil', { find: ['jr', 400] }]],
  steal: [[10, 'Quick legs', 'Back on the job in half the time when caught', { legs: 1 }], [20, 'Deep pockets', 'A fifth more gold', { purse: .2 }], [40, 'Rings too', 'Now and then he comes away with a sapphire', { find: ['js', 200] }], [70, 'Deeper pockets', 'Half as much gold again', { purse: .3 }], [80, 'Soft shoes', 'Gets away with it more often', { fast: .05 }], [95, 'Ghost', 'He is never caught again', { ghost: 1 }]],
  brew: [[10, 'Clean glass', 'Potions come quicker', { fast: .08 }], ...twins([], 'Two bottles', 'potions'), [40, 'Sips without asking', 'He can drink potions in a fight, even while you are away', { sip: 1 }], [80, 'Strong stuff', 'Potions last twice as long', { long: 1 }]],
  pray: [[10, 'Candle stub', 'Faith comes back a quarter faster', { calm: .25 }], [20, 'Old hymn', 'Burying bones gives half as much xp again', { dig: .5 }], [40, 'Thick altar', 'One offered bone in four is not used up', { spare: .25 }], [70, 'Open ears', 'Guards change by themselves to fit the monster', { ears: 1 }], [80, 'Peace and quiet', 'Prayers cost a fifth less faith', { cheap: .2 }], [95, 'Saintly', 'Faith comes back twice as fast', { calm: .75 }]],
};
for (const k in MILES) MILES[k] = [...MILES[k], RARE].sort((a, b) => a[0] - b[0]).map(([level, name, how, does]) => ({ level, name, how, does }));
/** Everything a skill's level has earned, added up. */
export function perksAt(k, level) { const e = { two: 0, fast: 0, rare: 0, find: [] }; for (const m of MILES[k]) if (level >= m.level) for (const [q, v] of Object.entries(m.does)) q === 'find' ? e.find.push(v) : e[q] = (e[q] || 0) + v; return e; }
/** Everything still to come in a skill, nearest first. `all` includes what he already has. */
export function ahead(k, level, all = false, foes = []) {
  const l = [...MILES[k].map(m => ({ level: m.level, name: m.name, how: m.how })), ...(TIERS[k] || []).map(t => ({ level: t[1], name: t[0], how: k === 'steal' ? 'A new pocket' : k === 'pray' ? 'A better place to pray, for more xp' : 'New, and worth more xp' })), ...(k === 'fight' || k === 'pray' ? foes : []), { level: 99, name: 'The cape', how: 'Only for the very best' }];
  return l.filter(q => all || q.level > level).sort((a, b) => a.level - b.level);
}
export const hpAt = level => 10 + Math.floor(level * .9) + (perksAt('fight', level).hp || 0);
/* The total of all levels, and what the harbour does for him because of it. */
export const RANKS = [
  { at: 60, name: 'Known on the dock', how: '2 more spaces in the bag', bag: 2 }, { at: 120, name: 'Good with animals', how: 'Two pets can be out fetching things', hands: 1 }, { at: 200, name: 'Trusted', how: 'Keeps working 16 hours while you are away', hours: 4 }, { at: 300, name: 'A small pack', how: 'Three pets can be out fetching things', hands: 1 },
  { at: 400, name: 'Lucky coat', how: 'All rare finds turn up a tenth more often', luck: .1 }, { at: 500, name: 'Friend of the harbour', how: '4 more spaces in the bag', bag: 4 }, { at: 600, name: 'Never stops', how: 'Keeps working 24 hours while you are away', hours: 8 }, { at: 700, name: 'Whole crew', how: 'Four pets can be out fetching things', hands: 1 }, { at: 800, name: 'Harbour master', how: '10% more xp in everything', xp: .1 },
];
export const standing = total => RANKS.reduce((a, r) => { if (total >= r.at) for (const k in a) a[k] += r[k] || 0; return a; }, { bag: 0, hands: 0, hours: 0, luck: 0, xp: 0 });
/* What goes into each potion: herbs, and one crop. */
export const MIX = [[1, 0], [1, 1], [1, 2], [2, 2], [2, 3], [3, 4], [4, 5]];
/* What food and potions do in a fight. A pair is a flat bonus and a share of his level. Time is in ticks of the clock (1.8 seconds). */
export const POWER = {
  p0: { ticks: 170, att: [3, .1], how: 'Hits more often' }, p1: { ticks: 170, str: [3, .1], how: 'Hits harder' }, p2: { ticks: 170, def: [3, .1], how: 'Gets hit less' }, p3: { ticks: 170, fire: 1, how: 'Stops most dragon fire, and all of it with the right shield' }, p4: { ticks: 60, regen: 1, how: 'Heals 1 every moment' },
  p5: { ticks: 170, att: [5, .15], str: [5, .15], how: 'Hits harder and more often' }, p6: { ticks: 170, att: [5, .15], str: [5, .15], def: [5, .15], fire: 1, how: 'Better at everything, and fireproof' },
  cm: { ticks: 35, str: [3, 0], how: 'Hits a bit harder' }, be: { ticks: 35, str: [5, 0], att: [-4, 0], how: 'Hits harder, misses more' }, h2: { ticks: 35, def: [5, 0], how: 'Gets hit less' }, h3: { ticks: 20, str: [8, 0], how: 'Mouth on fire, hits much harder' }, h4: { ticks: 20, regen: 1, how: 'Heals 1 every moment' }, h5: { ticks: 60, fire: 1, how: 'Stops most dragon fire' }, c5: { over: 15, how: 'Can take him 15 over full health' },
};
export const isPotion = id => /^p\d$/.test(id);
/** Adds up what is working on him now. Two potions of a kind do not stack; food goes on top of a potion. */
export function boosts(buff, level) { const b = { att: 0, str: 0, def: 0, fire: 0, regen: 0 }, food = { att: 0, str: 0, def: 0 }; for (const id in buff) { const p = POWER[id]; if (!p) continue; for (const k of ['att', 'str', 'def']) if (p[k]) { const v = p[k][0] + Math.floor(level * p[k][1]); if (isPotion(id)) b[k] = Math.max(b[k], v); else food[k] += v; } if (p.fire) b.fire = 1; if (p.regen) b.regen += 1; } for (const k in food) b[k] += food[k]; return b; }
