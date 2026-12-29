// The rules. No screen, no network: the page and the robot player both use exactly these functions.
import { menuOf } from './menus.js';
import { courseOf, tierFor } from './powers.js';
import { metersBetween } from './places.js';

export const RULES = {
  start: 10 * 60, end: 20 * 60, orderMinutes: 5,
  stomach: 1100, digestPerMinute: 2.5,   // grams
  repeat: .75,                            // each repeat of an item is worth this much of the last one
  ballAt: 5000,                           // net calories
  checkinCash: 2,
};
export const MODES = {
  huge: { goal: 'huge', money: 20 },
  deal: { goal: 'deal', money: 30, cal: 2000, protein: 100 },
  protein: { goal: 'protein', money: 20 },
};
const WEEK = [
  { name: 'Twenty bucks', goal: 'huge', money: 20, brief: 'Get as big as you can.' },
  { name: 'Lunch money', goal: 'huge', money: 10, brief: 'Half the cash. Get as big as you can.' },
  { name: 'Muscle day', goal: 'protein', money: 20, brief: 'Size does not count today. Eat the most protein you can.' },
  { name: 'Something new', goal: 'huge', money: 20, once: true, brief: 'He refuses to eat the same thing twice.' },
  { name: 'Cheap date', goal: 'deal', money: 30, brief: "Get a full day's food and protein, and spend as little as you can." },
  { name: 'Half day', goal: 'huge', money: 20, end: 14 * 60, brief: 'Home by 2pm. Every minute counts.' },
  { name: 'Payday', goal: 'huge', money: 50, brief: 'Plenty of cash. Now his stomach is the problem.' },
];
/** Day 1, 2, 3... The week repeats with less money each time round. */
export function dayOf(n) {
  const d = WEEK[(n - 1) % 7], week = Math.min(3, Math.floor((n - 1) / 7));
  return { ...d, n, money: d.goal === 'deal' ? d.money : Math.round(d.money * (1 - .15 * week)) };
}

export function newRun(day, town, perks = {}) {
  if (typeof day === 'string') day = MODES[day];
  return { mode: day.goal, budget: day.money, once: !!day.once, end: (day.end || RULES.end) + 45 * (perks.owl || 0), money: day.money + 3 * (perks.cash || 0),
    perks, coupons: perks.coupon || 0, free: 1 + (perks.free || 0), head: 700 * (perks.start || 0), tier: tierFor(700 * (perks.start || 0)), crushPoints: 0, bonus: 0, earned: 0, courses: {}, meals: 0, spent: 0, clock: RULES.start, lat: town.at.lat, lon: town.at.lon, place: null,
    eaten: 0, burned: 0, protein: 0, stomach: 0, counts: {}, log: null };
}
export const gained = s => Math.max(0, s.eaten - s.burned);
export const fatness = s => Math.min(1, gained(s) / RULES.ballAt);
export const capacity = s => RULES.stomach * (1 + .33 * (s.perks?.stomach || 0)) + gained(s) * .08;
export const history = s => { const out = []; for (let n = s.log; n; n = n.prev) out.unshift(n.entry); return out; };
export const madeIt = s => s.mode === 'deal' && s.eaten >= MODES.deal.cal && s.protein >= MODES.deal.protein;
export const MEAL = 1000;
export const cents = n => Math.round(n * 100) / 100;

/** Metres a minute. The rounder he is, the better he rolls. */
export const speed = s => 36 + 16 * fatness(s);

export function trip(s, place, town) {
  // 1.3: streets are longer than a straight line. Spread-out towns move him faster so they stay playable.
  const meters = metersBetween(s, place) * 1.3;
  return { meters, minutes: Math.ceil(meters / pace(town) / speed(s)), burn: Math.round(burnFor(s, meters, town)) };
}
export const pace = town => Math.min(2, Math.max(1, town.radius / 2500));
const burnFor = (s, meters, town) => meters / pace(town) * .03;
/** The player steering him about: distance burns calories, time digests. */
export function roam(s, meters, minutes, town) {
  const n = { ...s, burned: s.burned + burnFor(s, meters, town) };
  pass(n, Math.min(minutes, s.end - s.clock));
  return n;
}
export const enter = (s, place) => ({ ...s, lat: place.lat, lon: place.lon, place: place.id, log: { prev: s.log, entry: { type: 'go', id: place.id, place: place.name } } });
const pass = (s, minutes) => { s.clock += minutes; s.stomach = Math.max(0, s.stomach - minutes * RULES.digestPerMinute); };

export function travel(s, place, town) {
  const t = trip(s, place, town);
  if (s.clock + t.minutes > s.end) return null;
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
  if (s.coupons > 0) price *= .5;
  price = cents(price);
  const reason = s.once && count ? 'again' : at + RULES.orderMinutes > s.end ? 'time' : price > s.money + 1e-9 ? 'money' : null;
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
  n.eaten += q.cal; n.protein += q.protein; if (s.coupons) n.coupons--;
  n.tier = Math.max(s.tier, tierFor(gained(n) + s.head));
  // A main, a side and a drink from three different places make a full meal.
  const course = courseOf(item.name);
  if (!s.courses[course] && !Object.values(s.courses).includes(place.id)) {
    n.courses = { ...s.courses, [course]: place.id };
    if (Object.keys(n.courses).length === 3) { n.courses = {}; n.meals++; n.bonus += MEAL; }
  }
  n.log = { prev: s.log, entry: { type: 'eat', place: place.name, item: item.name, price: q.price, cal: q.cal, protein: q.protein, deal: q.deal, at: s.clock + q.wait } };
  return n;
}

/** What the player gets when he asks for something. Prices are secret, so being refused is how he finds out. */
export function order(s, place, item, town) {
  const q = quote(s, place, item, town);
  if (q.reason === 'money' || q.reason === 'again') return { no: q.reason };
  if (q.wait) return { no: 'full' };
  if (q.reason) return { no: 'time' };
  return { run: eat(s, place, item, town) };
}

/** True when there is nothing left in town he could still buy. */
export const broke = (s, town) => !town.places.some(p => menuOf(p.menu).items.some(i => !quote(s, p, i, town).reason));

/** How much one item helps with the goal of the day. */
export const worth = (goal, cal, protein) => goal === 'huge' ? cal : goal === 'protein' ? protein : cal / MODES.deal.cal * 1000 + protein / MODES.deal.protein * 1000;

/** The morning after: each thing he bought, and the best thing the same money would have bought at that moment. */
export function review(s, town, best) {
  const used = new Set(Object.keys(s.counts)), fresh = newRun(MODES[s.mode], town);
  const should = new Set(history(best).filter(e => e.type === 'eat').map(e => e.item));
  return history(s).filter(e => e.type === 'eat').map(e => {
    const value = worth(s.mode, e.cal, e.protein); let instead = null;
    for (const p of town.places) for (const i of menuOf(p.menu).items) {
      if (used.has(i.name)) continue;
      const q = quote({ ...fresh, clock: e.at, end: 1440, money: 999 }, p, i, town), v = worth(s.mode, q.cal, q.protein) * (should.has(i.name) ? 1.1 : 1);
      if (q.price <= e.price + .005 && v > value * 1.25 && v > (instead?.v || 0)) instead = { v, item: i.name, place: p.name, price: q.price, cal: q.cal, protein: q.protein, deal: q.deal };
    }
    if (instead) used.add(instead.item);
    return { ...e, instead };
  });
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

/** What the robot plays for: how well the day's goal went, in the goal's own units. */
export const score = s => s.mode === 'huge' ? gained(s) : s.mode === 'protein' ? s.protein : madeIt(s) ? s.budget - s.spent : 0;
/** The food part of the points. Calories spent on ultra rolls are gone, so fuel has a price. */
export function foodPoints(s) {
  if (s.mode === 'huge') return Math.round(gained(s));
  if (s.mode === 'protein') return s.protein * 25;
  if (madeIt(s)) return 3000 + Math.max(0, Math.round((s.budget - s.spent) * 100));
  return Math.round(750 * (Math.min(1, s.eaten / MODES.deal.cal) + Math.min(1, s.protein / MODES.deal.protein)));
}
export const points = s => foodPoints(s) + s.crushPoints + s.bonus;
/** Points needed for one, two and three stars: food alone earns two at best, three takes smashing as well. */
export const starMarks = best => [.5, 1, 1.7].map(k => Math.max(300, Math.round(foodPoints(best) * k / 50) * 50));
export const stars = (total, best) => starMarks(best).filter(m => total >= m).length;
/** The bonus for a real visit: cash to spend, or money off the bill when the bill is the score. Once per place. */
export function checkIn(s, place) {
  if (s.counts['here ' + place.id]) return s;
  const n = { ...s, counts: { ...s.counts, ['here ' + place.id]: 1 } };
  n.money = cents(s.money + RULES.checkinCash);
  if (s.mode === 'deal') n.spent = cents(s.spent - RULES.checkinCash);
  return n;
}
