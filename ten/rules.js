// The bits of the ten games worth testing on their own.
/** Secret Craving: how a tasted dish compares with the craved one. 'more' means the craving has more. */
export function clue(taste, craving) {
  const cmp = (a, b) => a === b ? 'same' : Math.abs(a - b) <= .1 * Math.max(a, b) ? (b > a ? 'bit more' : 'bit less') : b > a ? 'more' : 'less';
  return { solved: taste.name === craving.name && taste.menu === craving.menu, kind: taste.kind === craving.kind, cal: cmp(taste.cal, craving.cal), price: cmp(taste.price, craving.price), protein: cmp(taste.protein, craving.protein) };
}
/** Bigger Bite: the things it can ask, each with the number that wins. */
export const ASKS = [
  { q: 'Which has more calories?', of: d => d.cal, show: d => `${d.cal} calories` },
  { q: 'Which costs less?', of: d => 1 / d.price, show: d => `$${d.price.toFixed(2)}` },
  { q: 'Which has more protein?', of: d => d.protein, show: d => `${d.protein}g protein`, from: 2 },
  { q: 'Which has fewer calories?', of: d => 1 / d.cal, show: d => `${d.cal} calories`, from: 4 },
  { q: 'Most calories for your dollar?', of: d => d.cal / d.price, show: d => `${Math.round(d.cal / d.price)} per dollar`, from: 6 },
];
/** `n` dishes with one clear winner. The gap shrinks as the rounds go by. */
export function question(dishes, round, random = Math.random) {
  const asks = ASKS.filter(a => (a.from || 0) <= round), ask = asks[random() * asks.length | 0], n = round >= 8 && random() > .4 ? 3 : 2, want = Math.max(1.12, 2.1 - round * .08);
  for (let i = 0; i < 400; i++) {
    const set = []; while (set.length < n) { const d = dishes[random() * dishes.length | 0]; if (!set.some(o => o.name === d.name)) set.push(d); }
    const by = set.map(ask.of).sort((a, b) => b - a); if (by[1] <= 0) continue;
    const gap = by[0] / by[1]; if (gap >= want - i * .004 && gap > 1.04 && gap < want + 2) return { ask, set, win: set.findIndex(d => ask.of(d) === by[0]) };
  }
  return null;
}
/** Hot Bag: what a customer pays. Cold food is refused. */
export const tip = (meters, heat, bites, streak = 0) => heat <= 0 ? 0 : Math.round((3 + meters / 90) * (.35 + .65 * heat) * .65 ** bites * (1 + Math.min(5, streak) * .1) * 100) / 100;
/** Snack Tycoon: neighbours are customers, so flattening the block empties the shop. */
export const crowd = homes => Math.max(.25, Math.min(1.5, homes / 14));
export const income = (price, level, homes) => Math.round(price * .08 * 1.8 ** (level - 1) * crowd(homes) * 100) / 100;
/** Food Golf. */
export const par = meters => Math.max(2, Math.ceil(meters / 300) + 1);
export const golfWord = d => d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : `${d} over`;
/** Blob Royale: who can swallow whom. */
export const swallows = (a, b) => a > b * 1.15;
/** Snowball: how much wider one more thing makes him. */
export const grow = (R, size) => .045 * size ** 1.5 / R * Math.min(1, 38 / R) ** 1.4;
