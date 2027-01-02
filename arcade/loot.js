// One More Lobster's monsters, what they drop and what you can wear.
// Hit points, levels, attack bonuses, gear numbers and drop odds follow the Old School RuneScape Wiki (read 30 Dec 2026). Names, pictures and words are our own.
import { TIERS } from './tiers.js';
import { hpAt } from './grow.js';
import { withCharms, powers } from './charms.js';
export const METAL = ['Bronze', 'Iron', 'Steel', 'Cobalt', 'Obsidian', 'Star', 'Wyrm', 'Moon'], NEED = [1, 1, 5, 20, 30, 40, 60, 80];
export const SLOTS = { weapon: 'Weapon', shield: 'Shield', head: 'Head', body: 'Body', legs: 'Legs', feet: 'Feet', neck: 'Neck', back: 'Back' };
// kind: name, slot, attack by metal, strength by metal, defence by metal, speed (4 is quick, 7 slow), shop price by metal, bars to make one
const KIND = {
  d: ['dagger', 'weapon', [4, 5, 8, 11, 15, 25, 40, 56], [3, 4, 7, 10, 14, 24, 40, 55], 0, 4, [10, 35, 125, 325, 800, 8000, 30000, 90000], 1],
  s: ['curved sword', 'weapon', [7, 10, 15, 21, 29, 45, 67, 90], [6, 9, 14, 20, 28, 44, 66, 89], 0, 4, [32, 112, 400, 1040, 2560, 25600, 100000, 300000], 2],
  w: ['longsword', 'weapon', [5, 8, 14, 20, 29, 47, 69, 93], [7, 10, 16, 22, 31, 49, 71, 95], 0, 5, [40, 140, 500, 1300, 3200, 32000, 100000, 300000], 2],
  a: ['battleaxe', 'weapon', [6, 8, 16, 22, 31, 48, 70, 95], [9, 13, 20, 29, 41, 64, 85, 116], 0, 6, [52, 182, 650, 1690, 4160, 41600, 200000, 500000], 3],
  t: ['two-handed sword', 'weapon', [9, 13, 21, 30, 43, 69, 92, 124], [10, 14, 22, 31, 44, 70, 93, 126], 0, 7, [80, 280, 1000, 2600, 6400, 64000, 220000, 600000], 3],
  m: ['half helm', 'head', 0, 0, [4, 5, 8, 11, 15, 23, 35, 46], 0, [24, 84, 300, 780, 1920, 19200, 100000, 300000], 1],
  h: ['full helm', 'head', 0, 0, [5, 7, 10, 14, 21, 32, 48, 63], 0, [44, 154, 550, 1430, 3520, 35200, 150000, 450000], 2],
  q: ['square shield', 'shield', 0, 0, [6, 9, 13, 19, 26, 40, 52, 66], 0, [48, 168, 600, 1560, 3840, 38400, 500000, 900000], 2],
  k: ['tall shield', 'shield', 0, 0, [7, 10, 15, 22, 31, 48, 60, 77], 0, [68, 238, 850, 2210, 5440, 54400, 1600000, 2400000], 3],
  c: ['chainmail', 'body', 0, 0, [11, 15, 25, 35, 50, 72, 93, 120], 0, [60, 210, 750, 1950, 4800, 50000, 250000, 700000], 3],
  p: ['breastplate', 'body', 0, 0, [14, 20, 31, 44, 63, 80, 107, 138], 0, [160, 560, 2000, 5200, 16640, 65000, 2000000, 3000000], 5],
  l: ['leg plates', 'legs', 0, 0, [7, 10, 16, 22, 31, 49, 66, 86], 0, [80, 280, 1000, 2600, 6400, 64000, 270000, 800000], 3],
  f: ['boots', 'feet', 0, [0, 0, 0, 0, 1, 2, 4, 6], [2, 3, 6, 9, 11, 13, 17, 23], 0, [24, 84, 300, 780, 1920, 12500, 20000, 80000], 1],
};
const HEAL = { c: [3, 7, 12, 20, 24, 28], h: [2, 5, 9, 15, 18, 22] }, GOODS = { l: 'wood', r: 'fish', c: 'cook', o: 'mine', b: 'smith', h: 'farm', p: 'brew' };
/** Everything that can sit in the bag or the bank, by id. */
export const ITEMS = withCharms({});
for (const [c, k] of Object.entries(GOODS)) TIERS[k].forEach((t, i) => { ITEMS[c + i] = { name: c === 'r' ? `Raw ${t[0].toLowerCase()}` : c === 'c' ? `Cooked ${t[0].toLowerCase()}` : t[0], gold: t[3], heal: HEAL[c]?.[i] || 0 }; });
for (const [k, [name, slot, att, str, def, spd, val, bars]] of Object.entries(KIND)) METAL.forEach((m, i) => { ITEMS[`g${i}${k}`] = { name: `${m} ${name}`, slot, metal: i, kind: k, need: NEED[i], att: att ? att[i] : 0, str: str ? str[i] : 0, def: def ? def[i] : k === 's' || k === 'w' ? 1 : 0, spd, two: k === 't', bars, gold: Math.max(1, Math.round(val[i] * .4)) }; });
Object.assign(ITEMS, {
  uw: { name: 'Nightwhip', slot: 'weapon', kind: 'whip', metal: 6, need: 70, att: 82, str: 82, def: 0, spd: 4, gold: 48000 }, um: { name: 'Stone maul', slot: 'weapon', kind: 'maul', metal: 4, need: 50, att: 81, str: 79, def: 0, spd: 7, two: true, gold: 20000 },
  ud: { name: 'Fireproof shield', slot: 'shield', kind: 'fire', metal: 6, need: 1, att: 0, str: 0, def: 9, fire: 1, gold: 10 }, uf: { name: 'Dragonface shield', slot: 'shield', kind: 'face', metal: 6, need: 75, att: 0, str: 7, def: 75, fire: 1, gold: 800000 },
  ua: { name: 'Strong necklace', slot: 'neck', kind: 'neck', metal: 5, need: 1, att: 0, str: 10, def: 0, gold: 800, col: '#ff4a5a' }, up: { name: 'Power necklace', slot: 'neck', kind: 'neck', metal: 5, need: 1, att: 6, str: 6, def: 6, gold: 1400, col: '#e8f4ff' }, ug: { name: 'Glory necklace', slot: 'neck', kind: 'neck', metal: 5, need: 1, att: 10, str: 6, def: 3, gold: 7000, col: '#c07aff' },
  bn: { name: 'Bones', gold: 2 }, bb: { name: 'Big bones', gold: 10 }, db: { name: 'Dragon bones', gold: 90 }, as: { name: 'Demon ash', gold: 25 }, lb: { name: 'Long bone', gold: 400 }, cb: { name: 'Curved bone', gold: 6000 },
  mt: { name: 'Raw meat', gold: 2, cooks: 'cm' }, cm: { name: 'Roast meat', gold: 4, heal: 3 }, fe: { name: 'Feathers', gold: 1 }, hi: { name: 'Cowhide', gold: 15 }, hg: { name: 'Green dragon skin', gold: 120 }, hu: { name: 'Blue dragon skin', gold: 160 }, hk: { name: 'Black dragon skin', gold: 260 },
  na: { name: 'Air rune', gold: 2 }, nw: { name: 'Water rune', gold: 2 }, ne: { name: 'Earth rune', gold: 2 }, nf: { name: 'Fire rune', gold: 2 }, nc: { name: 'Chaos rune', gold: 25 }, nn: { name: 'Nature rune', gold: 40 }, nl: { name: 'Law rune', gold: 50 }, nd: { name: 'Death rune', gold: 60 }, nb: { name: 'Blood rune', gold: 90 },
  he: { name: 'Herb', gold: 12 }, se: { name: 'Seeds', gold: 8 }, rr: { name: 'Red root', gold: 60 }, be: { name: 'Beer', gold: 1, heal: 1 }, go: { name: 'Gold ore', gold: 60 },
  js: { name: 'Sapphire', gold: 100 }, je: { name: 'Emerald', gold: 200 }, jr: { name: 'Ruby', gold: 400 }, jd: { name: 'Diamond', gold: 800 }, jz: { name: 'Dragon gem', gold: 4000 },
  kh: { name: 'Half a crystal key', gold: 500, opens: 2 }, kg: { name: 'Giant’s key', gold: 200, opens: 1 }, km: { name: 'Mossy key', gold: 300, opens: 1 }, sc: { name: 'Champion’s scroll', gold: 15000 }, q0: { name: 'Small casket', gold: 50, opens: 1 }, q1: { name: 'Iron-bound casket', gold: 200, opens: 1 }, q2: { name: 'Captain’s casket', gold: 800, opens: 1 }, q3: { name: 'Sunken casket', gold: 3000, opens: 1 },
  uk: { name: 'Pirate’s necklace', slot: 'neck', kind: 'neck', metal: 5, need: 1, att: 8, str: 9, def: 8, gold: 30000, col: '#ffb02e' }, ub: { name: 'Seven-league boots', slot: 'feet', kind: 'f', metal: 5, need: 1, att: 4, str: 5, def: 12, gold: 30000 }, uz: { name: 'Admiral’s hat', slot: 'head', kind: 'tricorn', metal: 3, need: 1, att: 5, str: 5, def: 20, gold: 60000 }, df: { name: 'Dragon’s face', gold: 100000 }, uh: { name: 'Cowhide boots', slot: 'feet', kind: 'f', metal: 0, need: 1, att: 0, str: 0, def: 1, gold: 12 },
});
/* Bows need arrows, staffs need runes. Both follow the same Fighting level as swords. */
[['Shortbow', 1, 8], ['Oak bow', 15, 15], ['Willow bow', 30, 26], ['Yew bow', 45, 42], ['Glowwood bow', 60, 66], ['Ghostwood bow', 80, 94]].forEach(([name, need, att], i) => { ITEMS['x' + i] = { name, slot: 'weapon', kind: 'bow', style: 'bow', metal: i, need, att, str: 0, def: 0, spd: 4, two: true, gold: [20, 80, 300, 1500, 9000, 60000][i] }; });
[['Bronze', 1, 6], ['Iron', 1, 10], ['Steel', 5, 16], ['Cobalt', 20, 25], ['Star', 40, 46], ['Moon', 80, 84]].forEach(([m, need, str], i) => { ITEMS['a' + i] = { name: `${m} arrows`, ammo: str, need, gold: [1, 2, 4, 9, 30, 90][i], metal: [0, 1, 2, 3, 5, 7][i] }; });
[['Ash staff', 1, 9], ['Sapphire staff', 20, 22], ['Emerald staff', 40, 40], ['Ruby staff', 60, 64], ['Dragon staff', 80, 94]].forEach(([name, need, att], i) => { ITEMS['z' + i] = { name, slot: 'weapon', kind: 'staff', style: 'magic', metal: i, need, att, str: 0, def: 2, spd: 4, gold: [20, 200, 1200, 6000, 60000][i], col: ['#d8e8ff', '#3a6af0', '#2fae5a', '#e0203a', '#a04ae0'][i] }; });
Object.assign(ITEMS, { xs: { name: 'Old bow', slot: 'weapon', kind: 'bow', style: 'bow', metal: 0, need: 1, att: 4, str: 0, def: 0, spd: 4, two: true, gold: 8 }, zs: { name: 'Crooked staff', slot: 'weapon', kind: 'staff', style: 'magic', metal: 0, need: 1, att: 4, str: 0, def: 0, spd: 4, gold: 8, col: '#a8b0b8' }, uo: { name: 'Keeper’s lantern', slot: 'shield', kind: 'lantern', metal: 5, need: 1, att: 12, str: 8, def: 48, fire: 1, gold: 100000 } });
/* name, rune it uses, level, hardest hit */
export const SPELLS = [['Air dart', 'na', 1, 2], ['Water dart', 'nw', 10, 3], ['Earth dart', 'ne', 20, 5], ['Fire dart', 'nf', 35, 8], ['Chaos bolt', 'nc', 50, 11], ['Death bolt', 'nd', 65, 16], ['Blood bolt', 'nb', 80, 24]].map(([name, rune, level, max]) => ({ name, rune, level, max }));
export const STYLE = { sword: 'a blade', bow: 'arrows', magic: 'magic' };
const WEAK = { chicken: 'bow', cow: 'sword', rat: 'sword', goblin: 'magic', skeleton: 'sword', guard: 'magic', hill: 'bow', moss: 'magic', ice: 'magic', lesser: 'bow', dust: 'magic', green: 'bow', fire: 'magic', mage: 'bow', blue: 'bow', gargoyle: 'sword', blink: 'bow', demon: 'magic', black: 'bow', steel: 'magic', three: 'bow', crow: 'sword', stump: 'sword', chef: 'bow', troll: 'magic', witch: 'bow', thief: 'magic', beetle: 'magic', monk: 'magic', forge: 'bow' }, QUIVER = { goblin: 'a0', guard: 'a1', hill: 'a2', lesser: 'a3', fire: 'a4' };
for (const [k, n, col] of [['wood', 'Woodcutting', '#4a9a3a'], ['fish', 'Fishing', '#3a78d8'], ['cook', 'Cooking', '#7a3a9a'], ['fight', 'Fighting', '#c8301e'], ['mine', 'Mining', '#6a7488'], ['smith', 'Smithing', '#d98a2a'], ['farm', 'Farming', '#8aa82a'], ['steal', 'Thieving', '#3a2a5a'], ['brew', 'Brewing', '#1f9a8a'], ['pray', 'Prayer', '#e8e0c0']]) ITEMS['y' + k] = { name: `${n} cape`, slot: 'back', kind: 'cape', metal: 0, need: 1, att: 6, str: 6, def: 14, gold: 99, col };
export const isGear = id => !!ITEMS[id]?.slot;
/* Drops are [what, one in how many, least, most]. "*" means it rolls again on a shared table. Odds with a 128 in them are the wiki's own fractions. */
const o = n => 128 / n, GOLD = 'gold';
const giants = [['lb', 400], ['cb', 5012], ['sc', 5000]], demon = [['g2w', o(4)], ['g2a', o(3)], ['g3k', 128], ['g5m', 128], ['g5c', 128], ['na', o(8), 50, 50], ['nc', o(7), 10, 10], ['nb', o(4), 7, 7], ['nl', 128, 3, 3]], drake = [['g2l', o(4)], ['g2a', o(3)], ['g3k', 128], ['g4h', 128], ['g5d', 128], ['nw', o(8), 75, 75], ['nn', o(5), 15, 15], ['nl', o(3), 3, 3], ['nf', 128, 37, 37], ['he', o(15)], [GOLD, o(70), 11, 200], ['c1', o(3)], ['*gem', o(5)]];
export const TABLES = {
  gem: { name: 'Gem table', of: 128, l: [['js', 32], ['je', 16], ['jr', 8], ['jd', 2], ['kh', 2], ['*mega', 1]] }, // anything left over is nothing
  rare: { name: 'Rare table', of: 128, l: [['nn', 3, 67], ['nd', 2, 45], ['nl', 2, 45], ['g5t', 3], ['g5a', 3], ['g5q', 2], ['g6m', 1], ['g5k', 1], [GOLD, 21, 3000], ['kh', 40], ['b3', 5], ['jz', 2], ['*gem', 20], ['*mega', 15]] },
  mega: { name: 'Mega-rare table', of: 128, l: [['g5w', 8], ['g6q', 4], ['g6w', 3]] },
};
// id, name, their combat level there, hit points, biggest hit, attack, defence, attack bonus, defence bonus, speed, picture
export const FOES = [
  ['chicken', 'Chicken', 1, 3, 1, 1, 1, -47, -42, 4, [['bn', 1], ['mt', 1], ['fe', 2, 5, 5], ['fe', 4, 15, 15]]],
  ['cow', 'Cow', 2, 8, 1, 1, 1, -15, -21, 4, [['bn', 1], ['mt', 1], ['hi', 1]]],
  ['rat', 'Giant rat', 3, 5, 1, 2, 2, 0, 0, 4, [['bn', 1], ['mt', 1]]],
  ['goblin', 'Cave goblin', 5, 12, 2, 3, 4, 0, 0, 4, [['bn', 1], ['g0q', o(3)], ['g0s', 128], ['g0d', o(9)], ['nw', o(6), 6, 6], ['ne', o(3), 4, 4], ['nc', 128], ['nn', 128], ['he', o(2)], [GOLD, o(54), 5, 24], ['be', o(2)], ['g0f', 40], ['sc', 5000]]],
  ['crow', 'Scarecrow', 8, 15, 2, 6, 6, 0, 0, 4, [['h0', 1, 2, 5], ['h1', 4, 1, 4], ['se', 3, 1, 3], ['he', 4, 1, 2], [GOLD, 2, 5, 30], ['g1h', 60], ['g0f', 30]]],
  ['stump', 'Grumpy stump', 14, 24, 2, 11, 12, 0, 5, 5, [['l0', 1, 3, 8], ['l1', 3, 2, 6], ['l2', 9, 2, 5], ['se', 5, 1, 3], ['x1', 50], ['nn', 6, 2, 4], ['ne', 3, 5, 12], ['je', 60]]],
  ['chef', 'Mad chef', 24, 30, 4, 19, 17, 4, 5, 4, [['bn', 1], ['c0', 2, 3, 8], ['c1', 3, 2, 6], ['c2', 8, 2, 5], ['cm', 3, 3, 9], ['be', 4, 1, 3], ['g2d', 40], [GOLD, 2, 20, 90], ['g2f', 90]]],
  ['troll', 'River troll', 36, 48, 5, 26, 27, 15, 0, 5, [['bb', 1], ['r1', 2, 3, 9], ['r2', 3, 3, 8], ['r3', 20, 2, 5], ['nw', 4, 20, 50], ['g2m', 30], ['g3d', 60], [GOLD, 2, 20, 140], ['kh', 200], ['*gem', 40]]],
  ['witch', 'Swamp witch', 46, 55, 7, 35, 28, 10, 0, 4, [['bn', 1], ['he', 2, 2, 6], ['p0', 6, 1, 2], ['p1', 8, 1, 2], ['p2', 12], ['p4', 40], ['h2', 4, 2, 5], ['rr', 15], ['nc', 4, 8, 20], ['nn', 6, 5, 12], ['z1', 50], ['*gem', 30]]],
  ['thief', 'Master thief', 65, 65, 8, 50, 45, 20, 10, 4, [['bn', 1], [GOLD, 1, 60, 400], ['js', 8], ['je', 14], ['jr', 30], ['jd', 120], ['kh', 90], ['g3d', 16], ['g4d', 60], ['ua', 90], ['q0', 120], ['nl', 8, 3, 8]]],
  ['beetle', 'Ore beetle', 95, 95, 9, 75, 90, 10, 40, 5, [['o1', 1, 8, 20], ['o2', 2, 6, 14], ['o3', 8, 3, 8], ['o4', 60, 2, 5], ['go', 8, 2, 6], ['js', 8], ['jr', 24], ['jd', 70], ['g4q', 50], ['g5m', 90], ['ne', 4, 40, 90]]],
  ['monk', 'Ghost monk', 105, 95, 12, 82, 60, 10, 0, 4, [['bb', 1, 2, 4], ['as', 3, 1, 3], ['db', 12], ['nl', 4, 5, 15], ['nd', 6, 8, 20], ['nn', 4, 8, 20], ['z2', 50], ['up', 60], [GOLD, 3, 100, 600], ['g5h', 120], ['*gem', 20]]],
  ['forge', 'Forge spirit', 150, 140, 14, 120, 125, 10, 30, 5, [['as', 1], ['b1', 2, 6, 14], ['b2', 3, 4, 10], ['b3', 12, 2, 5], ['b4', 60, 1, 3], ['nf', 3, 80, 200], ['g4a', 24], ['g5t', 60], ['g5c', 80], ['g6d', 160], [GOLD, 3, 200, 900], ['*rare', 90], ['*gem', 18]]],
  ['skeleton', 'Skeleton', 21, 24, 3, 17, 17, 0, 5, 4, [['bn', 1], ['g1m', o(6)], ['g1w', o(4)], ['g1s', 128], ['na', o(3), 12, 15], ['nw', o(3), 9, 9], ['nc', o(3), 5, 5], ['nl', o(2), 2, 2], ['he', o(20)], [GOLD, o(86), 5, 65], ['b0', o(5)], ['g1f', 60], ['*gem', o(2)], ['sc', 5000]]],
  ['guard', 'Guard', 21, 22, 3, 19, 14, 4, 25, 4, [['bn', 1], ['g1d', o(6)], ['na', o(2), 6, 6], ['ne', o(2), 3, 3], ['nf', o(2), 2, 2], ['nb', 128], ['nc', 128], ['nn', 128], ['se', o(18), 1, 4], [GOLD, o(80), 1, 30], ['o1', 128]]],
  ['hill', 'Hill giant', 28, 35, 4, 18, 26, 18, 0, 6, [['bb', 1], ['g1d', o(4)], ['g1m', o(5)], ['g1h', o(5)], ['g1k', o(3)], ['g2s', o(2)], ['g2w', o(2)], ['g2f', 90], ['nf', o(3), 15, 15], ['nw', o(3), 7, 7], ['nl', o(3), 2, 2], ['nn', o(2), 6, 6], ['nc', 128, 2, 2], ['nd', 128, 2, 2], ['he', o(7)], ['se', o(18), 1, 4], ['rr', o(11)], ['be', o(6)], [GOLD, o(65), 5, 88], ['*gem', o(3)], ['kg', 128], ...giants]],
  ['moss', 'Moss giant', 42, 60, 6, 30, 30, 33, 0, 6, [['bb', 1], ['g2q', o(5)], ['g2m', o(2)], ['g2k', 128], ['g3d', o(4)], ['g3f', 110], ['nl', o(4), 3, 3], ['na', o(3), 18, 18], ['ne', o(3), 27, 27], ['nc', o(3), 7, 7], ['nn', o(3), 6, 6], ['nd', 128, 3, 3], ['nb', 128], ['he', o(5)], ['se', o(35), 1, 4], [GOLD, o(82), 2, 119], [GOLD, o(2), 300, 300], ['b1', o(6)], ['*gem', o(4)], ['km', 150], ...giants]],
  ['ice', 'Ice giant', 53, 70, 7, 40, 40, 29, 3, 5, [['bb', 1], ['g1t', o(5)], ['g2k', o(5)], ['g1l', 128], ['g2d', o(4)], ['g3q', 128], ['nn', o(4), 6, 6], ['nl', o(2), 3, 3], ['nw', 128, 12, 12], ['nd', 128, 3, 3], ['nb', 128, 2, 2], ['se', o(8), 1, 4], [GOLD, o(75), 5, 196], [GOLD, o(2), 400, 400], ['o2', 128], ['*gem', o(4)], ...giants]],
  ['lesser', 'Lesser demon', 82, 79, 8, 68, 71, 0, 0, 4, [['as', 1], ['g2h', o(4)], ['g2s', o(3)], ['g3q', 128], ['g3c', 128], ['g5m', 128], ['nf', o(8), 60, 60], ['nc', o(5), 12, 12], ['nd', o(3), 3, 3], ['he', 128], [GOLD, o(87), 10, 200], [GOLD, 128, 450, 450], ['go', o(2)], ['*gem', o(4)], ['sc', 5000]]],
  ['green', 'Green dragon', 79, 75, 8, 68, 68, 0, 40, 4, [['db', 1], ['hg', 1], ...drake], 50],
  ['fire', 'Fire giant', 86, 111, 11, 65, 65, 29, 3, 5, [['bb', 1], ['g3q', o(2)], ['g5s', 128], ['nf', o(10), 150, 150], ['nc', o(7), 5, 5], ['nb', o(4), 5, 5], ['nl', 128, 2, 2], ['he', o(19)], [GOLD, o(54), 15, 60], [GOLD, o(2), 300, 300], ['c2', o(3)], ['b1', o(2)], ['*rare', 128], ['*gem', o(11)], ...giants]],
  ['dust', 'Dust imp', 93, 105, 8, 105, 40, 0, 0, 4, [['bn', 1], ['g5d', o(2)], ['g6d', 128], ['g6c', 32768], ['ne', o(10), 300, 300], ['nf', o(10), 300, 300], ['nc', o(7), 65, 65], ['he', o(19)], [GOLD, o(28), 2000, 4000], ['b2', o(3), 10, 10], ['*gem', o(11)]]],
  ['blue', 'Blue dragon', 111, 105, 10, 95, 95, 0, 70, 4, [['db', 1], ['hu', 1], ...drake], 50],
  ['gargoyle', 'Gargoyle', 111, 105, 11, 75, 107, 0, 60, 4, [['um', 256], ['g4l', o(4)], ['g5h', o(3)], ['g5t', o(2)], ['g4f', 128], ['g5a', 128], ['g5l', 128], ['nf', o(16), 75, 150], ['nc', o(8), 30, 30], ['nd', o(5), 15, 15], ['go', o(10), 10, 20], ['b1', o(6), 15, 15], ['b2', o(2), 15, 15], ['o3', o(2)], [GOLD, o(48), 400, 1000], [GOLD, o(5), 10000, 10000], ['*gem', o(5)]]],
  ['mage', 'War mage', 121, 75, 19, 80, 61, 0, 0, 4, [['g6f', 128], ['na', o(11), 30, 50], ['nw', o(15), 15, 50], ['nf', o(2), 65, 65], ['nc', o(19), 10, 25], ['nd', o(8), 15, 15], ['nn', o(11), 18, 25], ['nl', o(2), 15, 15], ['nb', o(2), 10, 10], ['*gem', o(2)]]],
  ['blink', 'Night stalker', 124, 150, 8, 97, 135, 0, 20, 4, [['as', 1], ['uw', 512], ...demon, ['he', o(19)], [GOLD, o(57), 30, 220], [GOLD, 128, 460, 460], ['c2', o(2)], ['b2', o(2), 2, 2], ['*rare', o(2)], ['*gem', o(5)]]],
  ['demon', 'Black demon', 172, 157, 16, 145, 152, 0, 0, 4, [['as', 1], ...demon, ['he', o(23)], [GOLD, o(59), 30, 220], [GOLD, 128, 460, 460], ['c2', o(3)], ['b2', o(2), 2, 2], ['*rare', 128], ['*gem', o(5)]]],
  ['black', 'Black dragon', 227, 190, 21, 200, 200, 0, 70, 4, [['db', 1], ['hk', 1], ['g3t', o(4)], ['g3a', o(3)], ['g3k', 128], ['g4p', 128], ['g5w', 128], ['nf', o(8), 50, 50], ['nb', o(3), 15, 15], ['nl', o(5), 10, 10], ['na', 128, 75, 75], [GOLD, o(50), 196, 330], [GOLD, 128, 690, 690], ['b2', o(3), 2, 2], ['*rare', o(2)], ['*gem', o(3)], ['df', 10000]], 50],
  ['steel', 'Steel dragon', 246, 210, 22, 215, 215, 0, 70, 4, [['db', 1], ['b1', 1, 5, 5], ['g6l', 256], ['g4k', o(2)], ['g5h', 128], ['g5d', o(4)], ['nb', o(19), 20, 20], [GOLD, o(22), 470, 650], ['b3', o(3)], ['*rare', o(4)], ['*gem', o(4)], ['df', 10000]], 50],
  ['three', 'Three-headed dragon', 276, 240, 25, 240, 240, 0, 90, 4, [['db', 1], ['hk', 1, 2, 2], ['g5w', o(10)], ['g4p', o(9)], ['g4k', o(3)], ['g6m', 128], ['nf', o(5), 300, 300], ['na', o(10), 300, 300], ['nl', o(5), 30, 30], ['nb', o(5), 30, 30], ['l3', o(10), 150, 150], ['b2', o(5), 6, 6], ['b3', o(3)], ['go', o(2), 100, 100], ['up', o(7)], ['c3', o(4), 4, 4], ['*rare', o(8)], ['*gem', o(2)], ['df', 5000]], 65],
].map(([id, name, cb, hp, max, att, def, ab, db, spd, drops, fire = 0], i) => ({ i, id, name, cb, hp, max, att, def, ab, db, spd, fire, weak: WEAK[id], drops: [...drops, ...(QUIVER[id] ? [[QUIVER[id], 9, 10, 30]] : [])].map(([what, odds, lo = 1, hi = lo]) => ({ id: what, odds, lo, hi })) }));
export const foe = id => FOES.find(f => f.id === id), most = hpAt, NONE = { att: 0, str: 0, def: 0, fire: 0 };
/** Adds up everything worn. */
export function worn(gear) { const w = { att: 0, str: 0, def: 0, spd: 4, fire: false }; for (const id of Object.values(gear)) { const q = ITEMS[id]; if (!q) continue; w.att += q.att; w.str += q.str; w.def += q.def; if (q.slot === 'weapon') w.spd = q.spd; if (q.fire) w.fire = true; } w.pow = powers(gear, ITEMS); w.more = 1 + (w.pow.e || 0) + (w.pow.h || 0); return w; }
/** What he fights with right now: everything worn, plus the best arrow or spell he has the makings of. `out` means he has run dry. */
export function arms(s, lvl) { const w = worn(s.gear), has = id => s.bag[id] || s.bank[id]; w.style = ITEMS[s.gear.weapon]?.style || 'sword'; if (w.style === 'bow') { w.uses = ['a5', 'a4', 'a3', 'a2', 'a1', 'a0'].find(id => has(id) && ITEMS[id].need <= lvl); if (w.uses) w.str += ITEMS[w.uses].ammo; } else if (w.style === 'magic') { const can = SPELLS.filter(q => q.level <= lvl && has(q.rune)); w.spell = can.find(q => q.rune === s.spell) || can.at(-1); w.uses = w.spell?.rune; } if (w.style !== 'sword' && !w.uses) { w.out = true; w.att = 0; w.str = 0; } return w; }
/** The old game's hit sums: a roll for each side, and the better one tends to win. */
const lands = (a, d) => a > d ? 1 - (d + 2) / (2 * (a + 1)) : a / (2 * (d + 1));
/** How much harder you hit something that is well below you: a sixth more for each level, up to three times. It fades for monsters from level 30 and is gone at 40, so the long road to 99 stays as long. */
export const mastery = (lvl, f) => 1 + Math.min(2, Math.max(0, lvl - (f.level ?? 99)) * .17) * Math.min(1, Math.max(0, (40 - (f.level ?? 99)) / 10));
export function sums(lvl, w, f, b = NONE) {
  const L = lvl + 9, cool = (w.fire ? 1 : 0) + (b.fire ? 1 : 0), weak = w.style && !w.out && w.style === f.weak, far = !w.out && (w.style === 'bow' || w.style === 'magic'), top = w.spell ? w.spell.max * (1 + b.str / (lvl + 20)) + w.str / 30 : .5 + (L + b.str) * (w.str + 64) / 640;
  return { hit: Math.min(.98, lands((L + b.att) * (w.att + 64), (f.def + 9) * ((w.spell ? f.db / 2 : f.db) + 64)) * (weak ? 1.2 : 1)), max: Math.max(1, Math.floor(top * (weak ? 1.15 : 1) * mastery(lvl, f))), rate: 4 / w.spd, foeHit: lands((f.att + 9) * (f.ab + 64), (L + b.def) * (w.def + 64)), foeRate: 4 / f.spd * (far ? .8 : 1), burn: f.fire ? [f.fire, 10, 0][cool] : 0 }; // it has to walk up to somebody who shoots
}
/** How a fight tends to go: ticks to win, and hit points it costs. */
export function guess(lvl, w, f, b) { const s = sums(lvl, w, f, b), ticks = f.hp / (s.hit * s.max / 2 * s.rate * (w.more || 1)), blow = s.foeHit * f.max / 2 * (1 - (w.pow?.w || 0)) * (1 - (w.pow?.f || 0) * s.hit); return { ticks, cost: ticks * s.foeRate * (f.fire ? blow * 2 / 3 + s.burn / 6 : blow), worst: Math.max(f.max, f.fire ? s.burn : 0) }; }
/** What share of the usual xp a win gives. Up to level 20 all of it; from 40 on, an easy win gives as much less as it was quicker, so xp an hour stays what it was. */
export function lesson(lvl, w, f, b) { const m = mastery(lvl, f), k = Math.min(1, Math.max(0, (lvl - 20) / 20)); if (m === 1 || !k) return 1; const t = guess(lvl, w, f, b).ticks; return 1 - k * (1 - (t + 2) / (t * m + 2)); }
/** 0 fine, 1 risky, 2 he will probably die. */
export function danger(lvl, w, f, b, hp = most(lvl)) { const g = guess(lvl, w, f, b); return g.cost > hp * 1.1 || g.worst >= hp ? 2 : g.cost > hp * .5 || g.worst > hp * .6 ? 1 : 0; }
// Suggested level: the first one where somebody in the armour of that level manages with some food.
const plain = l => { const m = NEED.reduce((a, n, i) => l >= n ? i : a, 0); return ['s', 'h', 'p', 'l', 'k'].map(k => `g${m}${k}`); };
for (const f of FOES) { f.level = 99; for (let l = 1; l < 100; l++) { const kit = plain(l); if (f.fire) kit[4] = 'ud'; const g = guess(l, worn(kit), f); if (g.cost <= most(l) * (f.fire ? 2.4 : .8) && g.worst < most(l) * .6 && g.ticks < 90) { f.level = l; break; } }
FOES.sort((a, b) => a.level - b.level || a.cb - b.cb).forEach((f, i) => { f.i = i; }); }
/** What one win leaves on the ground: a list of [id, how many]. "gold" is coins. */
/** One roll on a shared table: [[id, how many]], or nothing. */
export const roll = (name, random = Math.random) => spill({ drops: [{ id: '*' + name, odds: 1 }] }, random);
export function spill(f, random = Math.random) {
  const out = [], table = name => { const t = TABLES[name]; let k = random() * t.of; for (const [id, w, n = 1] of t.l) { k -= w; if (k < 0) return id[0] === '*' ? table(id.slice(1)) : out.push([id, n]); } };
  for (const d of f.drops) if (random() * d.odds < 1) d.id[0] === '*' ? table(d.id.slice(1)) : out.push([d.id, d.lo + Math.floor(random() * (d.hi - d.lo + 1))]); return out;
}
// What a key opens. Sure things first (gold between two amounts), then `rolls` tries at the list.
export const CHESTS = {
  q0: { name: 'the small casket', sure: [[GOLD, 200, 600]], rolls: 2, of: 100, l: [['g2h', 12, 1], ['g2p', 10, 1], ['g2s', 12, 1], ['js', 14, 3], ['c1', 14, 25], ['nc', 14, 25], ['ua', 6, 1], [GOLD, 14, 900], ['uk', 2, 1], ['ub', 2, 1]] },
  q1: { name: 'the iron-bound casket', sure: [[GOLD, 1200, 3800]], rolls: 3, of: 100, l: [['g3h', 11, 1], ['g3p', 10, 1], ['g4s', 10, 1], ['g4k', 8, 1], ['je', 14, 5], ['c2', 14, 40], ['nn', 12, 50], ['up', 6, 1], ['uk', 6, 1], ['ub', 6, 1], ['uz', 3, 1]] },
  q2: { name: 'the captain’s casket', sure: [[GOLD, 5000, 13000], ['jr', 3]], rolls: 3, of: 100, l: [['g5h', 12, 1], ['g5p', 9, 1], ['g5l', 11, 1], ['g5w', 11, 1], ['c3', 13, 60], ['nb', 13, 80], ['jz', 5, 1], ['g6m', 4, 1], ['g6f', 4, 1], ['uk', 6, 1], ['ub', 6, 1], ['uz', 6, 1]] },
  q3: { name: 'the sunken casket', sure: [[GOLD, 20000, 60000], ['jd', 4]], rolls: 4, of: 100, l: [['g6h', 8, 1], ['g6l', 7, 1], ['g6w*e2', 6, 1], ['g6c*w2', 6, 1], ['g5p*k3', 6, 1], ['g7d*h3', 2, 1], ['g7k*t3', 2, 1], ['g7f', 3, 1], ['z4*l2', 4, 1], ['x5*f2', 4, 1], ['c4', 12, 60], ['nb', 12, 200], ['jz', 10, 3], ['nl', 10, 150], ['uz', 4, 1], ['uk', 4, 1]] },
  kh: { name: 'the crystal chest', sure: [['jz', 1]], of: 128, l: [[GOLD, 34, 2000], ['nd', 12, 50], ['jr', 12, 10], ['b3', 10, 3], ['kh', 10, 1], ['o1', 8, 150], ['c3', 8, 5], ['g4q', 2, 1], ['g5l', 1, 1], [GOLD, 31, 1000]] },
  kg: { name: 'the giant’s lockup', sure: [['bb', 1]], of: 118, l: [['g5a', 5, 1], ['g5w', 6, 1], ['g5h', 4, 1], ['g5c', 4, 1], ['g5p', 2, 1], ['g5l', 3, 1], ['g5k', 3, 1], ['g5t', 5, 1], ['nn', 10, 100], ['nl', 10, 100], ['nd', 8, 60], ['jr', 5, 5], [GOLD, 53, 8000]] },
  km: { name: 'the mossy cellar', sure: [['bb', 1]], of: 118, l: [['g5s', 5, 1], ['g5w', 5, 1], ['g5h', 5, 1], ['g5c', 5, 1], ['g5p', 3, 1], ['g5l', 5, 1], ['g5q', 5, 1], ['nb', 10, 60], ['nd', 10, 80], ['nl', 8, 100], ['jd', 5, 5], [GOLD, 52, 10000]] },
};
