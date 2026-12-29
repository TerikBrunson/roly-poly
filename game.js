// The rules. No screen, no network: the page and the robot player both use exactly these functions.
import { menuOf } from './menus.js';
import { metersBetween } from './places.js';

export const RULES = {
  start: 10 * 60, end: 20 * 60, orderMinutes: 5,
  stomach: 1100, digestPerMinute: 2.5,   // grams
  repeat: .75,                            // each repeat of an item is worth this much of the last one
  rollAt: 2500, ballAt: 5000,             // net calories
  checkinCash: 2,
};
export const MODES = {
  huge: { money: 20 },
  deal: { money: 30, cal: 2000, protein: 100 },
};

export function newRun(mode, town) {
  return { mode, money: MODES[mode].money, spent: 0, clock: RULES.start, lat: town.at.lat, lon: town.at.lon, place: null,
    eaten: 0, burned: 0, protein: 0, stomach: 0, counts: {}, log: null };
}
export const gained = s => Math.max(0, s.eaten - s.burned);
export const fatness = s => Math.min(1, gained(s) / RULES.ballAt);
export const isRolling = s => gained(s) >= RULES.rollAt;
export const capacity = s => RULES.stomach + gained(s) * .08;
export const history = s => { const out = []; for (let n = s.log; n; n = n.prev) out.unshift(n.entry); return out; };
export const madeIt = s => s.mode === 'deal' && s.eaten >= MODES.deal.cal && s.protein >= MODES.deal.protein;
export const cents = n => Math.round(n * 100) / 100;

/** Metres a minute: waddles slower and slower, then tips over and rolls, which is quicker than walking ever was. */
export const speed = s => isRolling(s) ? 120 : 80 - 35 * gained(s) / RULES.rollAt;

export function trip(s, place, town) {
  // 1.3: streets are longer than a straight line. Spread-out towns move him faster so they stay playable.
  const meters = metersBetween(s, place) * 1.3;
  return { meters, minutes: Math.ceil(meters / pace(town) / speed(s)), burn: Math.round(burnFor(s, meters, town)) };
}
export const pace = town => Math.min(2, Math.max(1, town.radius / 2500));
const burnFor = (s, meters, town) => meters / pace(town) * .06 * (isRolling(s) ? .5 : 1 + gained(s) / RULES.ballAt);
/** The player steering him about: distance burns calories, time digests. */
export function roam(s, meters, minutes, town) {
  const n = { ...s, burned: s.burned + burnFor(s, meters, town) };
  pass(n, Math.min(minutes, RULES.end - s.clock));
  return n;
}
export const enter = (s, place) => ({ ...s, lat: place.lat, lon: place.lon, place: place.id, log: { prev: s.log, entry: { type: 'go', id: place.id, place: place.name } } });
const pass = (s, minutes) => { s.clock += minutes; s.stomach = Math.max(0, s.stomach - minutes * RULES.digestPerMinute); };

export function travel(s, place, town) {
  const t = trip(s, place, town);
  if (s.clock + t.minutes > RULES.end) return null;
  const n = { ...s, lat: place.lat, lon: place.lon, place: place.id, burned: s.burned + t.burn };
  pass(n, t.minutes);
  n.log = { prev: s.log, entry: { type: 'go', id: place.id, place: place.name, ...t } };
  return n;
}

/** What ordering this right now would mean. `reason` is set when he can't. */
export function quote(s, place, item, town) {
  const over = s.stomach + item.grams - capacity(s);
  const wait = over > 0 ? Math.ceil(over / RULES.digestPerMinute) : 0;
  const count = s.counts[item.name] || 0, worth = RULES.repeat ** count;
  const at = s.clock + wait, d = place.deal;
  let price = item.price * town.prices, deal = false;
  if (d && (!d.item || d.item === item.name) && at >= d.from && at < d.to && !(d.once && s.counts['deal ' + place.id])) {
    price = d.price ?? price * d.times; deal = true;
  }
  price = cents(price);
  const reason = at + RULES.orderMinutes > RULES.end ? 'time' : price > s.money + 1e-9 ? 'money' : null;
  return { price, deal, wait, count, cal: Math.round(item.cal * worth), protein: Math.round(item.protein * worth), reason };
}
export function eat(s, place, item, town) {
  const q = quote(s, place, item, town);
  if (q.reason) return null;
  const n = { ...s, counts: { ...s.counts, [item.name]: q.count + 1 } };
  if (q.deal) n.counts['deal ' + place.id] = 1;
  pass(n, q.wait);
  n.stomach += item.grams;
  pass(n, RULES.orderMinutes);
  n.money = cents(s.money - q.price); n.spent = cents(s.spent + q.price);
  n.eaten += q.cal; n.protein += q.protein;
  n.log = { prev: s.log, entry: { type: 'eat', place: place.name, item: item.name, price: q.price, cal: q.cal, deal: q.deal, at: s.clock + q.wait } };
  return n;
}

/** What the player gets when he asks for something. Prices are secret, so being refused is how he finds out. */
export function order(s, place, item, town) {
  const q = quote(s, place, item, town);
  if (q.reason === 'money') return { no: 'money' };
  if (q.wait) return { no: 'full' };
  if (q.reason) return { no: 'time' };
  return { run: eat(s, place, item, town) };
}

export function random(seed) { // same text, same numbers, on every phone
  let h = 1779033703;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19;
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
/** Made-up deals of the day, the same for everyone playing the same town on the same date. */
export function addDeals(town, date) {
  const places = town.places.map(p => {
    const r = random(p.id + date);
    if (r() > .28) return { ...p, deal: null };
    const items = menuOf(p.menu).items, item = items[Math.floor(r() * items.length)], kind = r(), h = 11 + Math.floor(r() * 7);
    const clock = m => `${(m + 11) % 12 + 1}${m < 12 ? 'am' : 'pm'}`;
    let deal;
    if (kind < .4) deal = { item: item.name, times: .5, from: 0, to: 1440, text: `Half off ${item.name}` };
    else if (kind < .75) deal = { times: .65, from: h * 60, to: (h + 2) * 60, text: `35% off everything, ${clock(h)} to ${clock(h + 2)}` };
    else deal = { item: item.name, price: Math.min(1, item.price / 2), once: true, from: 0, to: 1440, text: `First ${item.name} is nearly free` };
    return { ...p, deal };
  });
  return { ...town, places };
}

/** Bigger is better in both modes. For the deal mode it is money NOT spent, and nothing if the target was missed. */
export const score = s => s.mode === 'huge' ? gained(s) : madeIt(s) ? MODES.deal.money - s.spent : 0;
/** 0-100+, against the robot. */
export function percent(s, best) {
  if (s.mode === 'deal') return madeIt(s) ? Math.round(100 * best.spent / Math.max(.01, s.spent)) : 0;
  return Math.round(100 * score(s) / Math.max(1, score(best)));
}
/** The bonus for a real visit: cash to spend, or money off the bill when the bill is the score. Once per place. */
export function checkIn(s, place) {
  if (s.counts['here ' + place.id]) return s;
  const n = { ...s, counts: { ...s.counts, ['here ' + place.id]: 1 } };
  n.money = cents(s.money + RULES.checkinCash);
  if (s.mode === 'deal') n.spent = cents(s.spent - RULES.checkinCash);
  return n;
}
