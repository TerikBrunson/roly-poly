// Which real things go on the table, what the sticker says, and what the price book remembers.
import { shuffle } from './kit.js';
/** The sticker. Sellers half know what they have: dear things are usually underpriced, cheap things overpriced, never reliably. */
export const sticker = (sold, random = Math.random) => Math.max(1, Math.round(sold ** .45 * 11 ** .55 * (.55 + random() * 1.15)));
/** A table of `n`: some junk, some fair things, a few good ones, no more than two of a kind, nothing seen lately if it can be helped, and the newest sales first. */
export function mix(finds, lately = [], n = 12, random = Math.random) {
  const old = new Set(lately), newest = finds.reduce((a, q) => q.d > a ? q.d : a, ''), age = q => (Date.parse(newest) - Date.parse(q.d)) / 864e5 || 0, rank = new Map(finds.map(q => [q, old.has(q.id) * 9 + random() + Math.min(3, age(q)) * .3])), l = [...finds].sort((a, b) => rank.get(a) - rank.get(b)), price = [...finds].map(q => q.p).sort((a, b) => a - b), lo = price[price.length / 3 | 0], hi = price[price.length * 2 / 3 | 0], got = [], kinds = {}, add = (q, most) => { if (got.length >= n || got.includes(q) || (kinds[q.k] || 0) >= most) return false; got.push(q); kinds[q.k] = (kinds[q.k] || 0) + 1; return true; };
  for (const band of [q => q.p < lo, q => q.p >= lo && q.p < hi, q => q.p >= hi]) { let k = 0; for (const q of l) if (k < n / 3 && band(q) && add(q, 2)) k++; } for (const most of [2, 99]) for (const q of l) add(q, most); return shuffle(got, random).map(q => ({ ...q, ask: sticker(q.p, random) }));
}
/** Notes a sale in the book, once for each listing. */
export function seen(book, q) { const l = book[q.k] ||= []; if (!l.some(e => e[0] === q.id)) { l.push([q.id, q.p]); if (l.length > 40) l.shift(); } }
export const range = book => Object.entries(book).map(([k, l]) => { const p = l.map(e => e[1]).sort((a, b) => a - b); return { k, n: p.length, lo: p[0], hi: p.at(-1), mid: p.length % 2 ? p[p.length >> 1] : (p[p.length / 2 - 1] + p[p.length / 2]) / 2 }; }).sort((a, b) => a.k < b.k ? -1 : 1);
/* The other shoppers. Each has a taste and a temper, and says so. */
export const RIVALS = [
  { id: 'dealer', name: 'The dealer', look: 0, how: 'knows what things are worth', eye: 7, says: ['Mine, I think.', 'They have no idea what this is.'] }, { id: 'marge', name: 'Marge', look: 1, how: 'buys anything pretty', eye: 9, likes: ['Vase', 'Teapot', 'Brooch', 'Figurine', 'Ornament', 'Cookie jar', 'Pottery', 'Mug', 'Music box', 'Handbag', 'Pyrex dish', 'Doll'], says: ['Ooh, that is darling.', 'That would look lovely.'] },
  { id: 'kev', name: 'Kev', look: 2, how: 'collects toys and games', eye: 8, likes: ['Video game', 'Action figure', 'Toy car', 'Tin toy', 'Board game', 'Comic', 'Train', 'Record', 'Lunch box', 'Electric guitar', 'Card binder'], says: ['I had one of these!', 'No way. No way!'] }, { id: 'walt', name: 'Walt', look: 4, how: 'likes tools and old machines', eye: 9, likes: ['Hand tool', 'Fishing lure', 'Fishing reel', 'Garage tin', 'Pocket knife', 'Radio', 'Clock', 'Watch', 'Camera', 'Typewriter', 'Lighter', 'Lamp', 'Telephone', 'Binoculars', 'Fountain pen', 'Sign'], says: ['They made things properly then.', 'That still works, that.'] },
];
/** What a shopper goes for next: the dealer wants the best bargain left, the others what they like. */
export function fancy(who, table, random = Math.random) { const free = table.filter(i => !i.gone && !i.eyed && !i.held); if (free.length < 4) return null; const bargain = i => i.value / i.ask, l = who.likes ? free.filter(i => who.likes.includes(i.name)) : [...free].sort((a, b) => bargain(b) - bargain(a)).slice(0, 3), from = l.length ? l : free; return from[random() * from.length | 0]; }
/** Seconds until the next one makes a move, and how many can at once. It gets busier every Saturday. */
export const rush = (day, things = 24) => ({ first: Math.max(4, 9 - day), gap: Math.max(3, 7.5 - day * .8) * Math.max(1, 24 / Math.max(8, things)), most: day < 2 ? 2 : day < 4 ? 3 : 4, eye: Math.max(.62, 1.08 - day * .09) });
