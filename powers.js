// Everything that makes him more than an eater: sizes, food powers, smashing for cash, the ultra roll and morning perks.
// Pure rules, like game.js.

/** Sizes he reaches during a day, in calories gained. Once reached, a size's power lasts until night. */
export const TIERS = [
  { name: 'Regular', at: 0 },
  { name: 'Chubby', at: 1000, gift: 'Coins now fly to him' },
  { name: 'Huge', at: 2600, gift: 'Belly flop unlocked' },
  { name: 'Colossal', at: 4500, gift: 'Crushing pays double' },
];
export const tierFor = calories => TIERS.findLastIndex(t => calories >= t.at);

/** Buildings by the square root of their footprint. Until he is big enough for one, all it drops is a nickel. */
const PAY = [.05, .15, .4, 1];
export const needs = size => size < 17 ? 0 : size < 32 ? 1 : size < 60 ? 2 : 3;
export const multiplier = chain => Math.min(5, 1 + Math.floor(chain / 8));
/** Knocking down `buildings` ([{size}]) as part of a chain. Coins are dropped, not banked: he has to pick them up. */
export function smash(s, buildings, chain) {
  let points = 0, cash = 0, tooBig = 0;
  for (const b of buildings) {
    points += Math.round((4 + Math.min(120, b.size) * .4) * multiplier(++chain));
    const n = needs(b.size); if (s.tier >= n) cash += PAY[n] * (s.tier >= 3 ? 2 : 1); else { tooBig++; cash += PAY[0]; } // a nickel shakes loose, the real money needs a bigger dude
  }
  return { run: { ...s, crushPoints: s.crushPoints + points, stomach: Math.max(0, s.stomach - 15 * buildings.length) }, points, chain, tooBig, cash: Math.round(cash * 100) / 100 };
}
export const collect = (s, cash) => ({ ...s, money: Math.round((s.money + cash) * 100) / 100, earned: Math.round((s.earned + cash) * 100) / 100 });

/** Charge is 0 to 1. The first one or more each day are free, after that it runs on what he has eaten. */
export const ultraCost = (s, charge) => s.free > 0 ? 0 : Math.round((120 + 280 * charge) * .75 ** (s.perks.fuel || 0));
export const canUltra = s => s.free > 0 || s.eaten - s.burned >= ultraCost(s, 0);
export function ultra(s, charge) {
  if (s.free > 0) return { ...s, free: s.free - 1 };
  return { ...s, burned: s.burned + Math.min(ultraCost(s, charge), s.eaten - s.burned) };
}

export const POWERS = {
  soda: { word: 'Burp', does: 'blasts what is nearby', seconds: 0 },
  spicy: { word: 'Spicy', does: 'much faster', seconds: 12 },
  coffee: { word: 'Caffeine', does: 'the clock crawls', seconds: 14 },
  ice: { word: 'Brain freeze', does: 'slides, and chains never break', seconds: 14 },
};
export function powerOf(item) {
  if (/mocha|coffee|latte|frap/i.test(item)) return 'coffee';
  if (/shake|frosty|blizzard|sundae|scoop|pint|split|frozen/i.test(item)) return 'ice';
  if (/coke|soda|baja blast/i.test(item)) return 'soda';
  if (/spicy|cajun|wings|taco|chili|masala|tso|butter chicken|buffalo|5-layer/i.test(item)) return 'spicy';
  return null;
}
export function courseOf(item) {
  if (/coke|soda|baja blast|mocha|frap|shake|frozen chocolate/i.test(item)) return 'drink';
  if (/fries|rings|tots|chips|bread|naan|samosa|knots|cookie|\bpies?\b(?<!cheese pie|pot pie)|donut|munchkin|biscuit|twists|churros|roll(s)?$|rangoon|potatoes|mac & cheese|beans & rice$|nuggets$|cake|danish|croissant$|muffin|tiramisu|pudding|frosty|blizzard|sundae|scoop|split|pint|bites|sticks/i.test(item)) return 'side';
  return 'main';
}

export const PERKS = {
  stomach: ['Stretchy stomach', 'Fits a third more food'],
  fuel: ['Good gas mileage', 'Ultra rolls burn a quarter less'],
  free: ['Spare tank', 'One more free ultra roll every day'],
  coupon: ['Coupon book', 'His first buy each day is half price, and one more for each extra book'],
  magnet: ['Sticky belly', 'Coins fly to him from further away, at any size'],
  chain: ['Long fuse', 'Crush chains last longer'],
  cash: ['Pocket money', '$3 more every morning'],
  flop: ['Elbow drop', 'Belly flops hit wider and recharge faster'],
  start: ['Big breakfast', 'Starts each day closer to his next size'],
  owl: ['Night owl', 'Stays out 45 minutes later'],
};
