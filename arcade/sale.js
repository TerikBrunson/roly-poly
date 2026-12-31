// Which real things go on the table, what the sticker says, and what the price book remembers.
import { shuffle } from './kit.js';
/** The sticker. Sellers half know what they have: dear things are usually underpriced, cheap things overpriced, never reliably. */
export const sticker = (sold, random = Math.random) => Math.max(1, Math.round(sold ** .45 * 11 ** .55 * (.55 + random() * 1.15)));
/** A table of `n`: some junk, some fair things, a few good ones, no more than two of a kind, nothing seen lately if it can be helped. */
export function mix(finds, lately = [], n = 12, random = Math.random) {
  const old = new Set(lately), l = shuffle(finds, random).sort((a, b) => old.has(a.id) - old.has(b.id)), price = [...finds].map(q => q.p).sort((a, b) => a - b), lo = price[price.length / 3 | 0], hi = price[price.length * 2 / 3 | 0], got = [], kinds = {}, add = (q, most) => { if (got.length >= n || got.includes(q) || (kinds[q.k] || 0) >= most) return false; got.push(q); kinds[q.k] = (kinds[q.k] || 0) + 1; return true; };
  for (const band of [q => q.p < lo, q => q.p >= lo && q.p < hi, q => q.p >= hi]) { let k = 0; for (const q of l) if (k < n / 3 && band(q) && add(q, 2)) k++; } for (const most of [2, 99]) for (const q of l) add(q, most); return shuffle(got, random).map(q => ({ ...q, ask: sticker(q.p, random) }));
}
/** Notes a sale in the book, once for each listing. */
export function seen(book, q) { const l = book[q.k] ||= []; if (!l.some(e => e[0] === q.id)) { l.push([q.id, q.p]); if (l.length > 40) l.shift(); } }
export const range = book => Object.entries(book).map(([k, l]) => { const p = l.map(e => e[1]).sort((a, b) => a - b); return { k, n: p.length, lo: p[0], hi: p.at(-1), mid: p.length % 2 ? p[p.length >> 1] : (p[p.length / 2 - 1] + p[p.length / 2]) / 2 }; }).sort((a, b) => a.k < b.k ? -1 : 1);
