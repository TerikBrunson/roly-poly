// Who is playing One More Lobster: a name and a face, up to eight characters on one phone, and a code to carry a save to another one.
import { store, clamp } from './kit.js';
export const LOOKS = {
  skin: [['#f2bd92', '#d6976c'], ['#ffd9b8', '#e0a880'], ['#d99a68', '#b0744a'], ['#a86a42', '#7e4a2c'], ['#6e4430', '#4c2c1e'], ['#8fcf7a', '#5f9a52']],
  hair: [['#7a4a26', '#b07a44', '#5a3318'], ['#2a2028', '#54465a', '#17111a'], ['#e0b04a', '#ffe08a', '#a87a24'], ['#c0502a', '#f08a4a', '#803018'], ['#d8d8e0', '#ffffff', '#9a9aa8'], ['#4a7ad8', '#8fb8ff', '#2c4c94'], ['#d85a9a', '#ff9ac8', '#963466']],
  shirt: [['#d9a066', '#a8683a', '#7a4626'], ['#ff8a7a', '#c83a30', '#84201c'], ['#8ab4ff', '#3a66c8', '#22408a'], ['#9ae08a', '#3f9a46', '#25682e'], ['#c8a0ff', '#7a4ac8', '#4c2a88'], ['#fff6d0', '#d8c89a', '#a08f60'], ['#6a6478', '#3a3648', '#221f2c']],
  legs: [['#4a6ab0', '#34508f'], ['#8a5a32', '#633c22'], ['#5a5a6a', '#3e3e4c'], ['#4a8a4a', '#306030'], ['#a04040', '#742a2a']],
  cut: ['Short', 'Long', 'Mohawk', 'Curly', 'Bun', 'Bald'], beard: ['None', 'Stubble', 'Beard'],
};
export const PLAIN = { name: '', she: 0, skin: 0, hair: 0, shirt: 0, legs: 0, cut: 0, beard: 0 }, MOST = 8;
export function face(w) { const o = { ...PLAIN }; if (!w || typeof w !== 'object') return o; o.name = String(w.name || '').replace(/\s+/g, ' ').trim().slice(0, 16); o.she = w.she ? 1 : 0; for (const k in LOOKS) o[k] = clamp(Math.floor(+w[k]) || 0, 0, LOOKS[k].length - 1); return o; }
/** The game is written about a "him"; on screen every one of those becomes the name. `safe` makes the name fit for a page. */
export const speak = (t, who, safe = v => v) => t.replace(/\b(he|him|his|himself)\b/gi, w => (who?.name ? safe(who.name) : w[0] === 'H' ? 'Your hero' : 'your hero') + (/^his$/i.test(w) ? '’s' : ''));
/* Slot 0 is where the game always saved, so nobody's old save has to move. */
export const keyOf = i => i ? `idle-p${i}` : 'idle', current = () => { const n = store.get('idle-now', 0) | 0; return n >= 0 && n < MOST ? n : 0; };
export const people = () => Array.from({ length: MOST }, (_, i) => ({ i, save: store.get(keyOf(i), null) })).filter(p => p.save);
export const freeSlot = () => { const l = people().map(p => p.i); return Array.from({ length: MOST }, (_, i) => i).find(i => !l.includes(i)) ?? -1; };
const sum = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h.toString(36); };
export function pack(s) { const t = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s)))); return `LOBSTER.${sum(t)}.${t}`; }
/** The save inside a code, or null if any of it is missing or changed. */
export function unpack(code) { try { const [a, b, t] = String(code).replace(/\s/g, '').split('.'); if (a !== 'LOBSTER' || sum(t) !== b || t.length > 400000) return null; const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), c => c.charCodeAt(0)))); return s && typeof s.xp === 'object' ? s : null; } catch { return null; } }
/** Puts the character from a code into an empty place, and checks it really got saved. Nobody already there is touched. Returns { i } or { error }. */
export function adopt(code) {
  const s = unpack(code), i = freeSlot(); if (!s) return { error: 'That code is not complete. Copy all of it and try again.' }; if (i < 0) return { error: `Every place is full (${MOST} characters). Delete one first.` };
  const taken = people().map(p => p.save.who?.name), name = s.who?.name; if (name && taken.includes(name)) for (let n = 2; ; n++) { const t = `${name.slice(0, 13)} ${n}`; if (!taken.includes(t)) { s.who.name = t; break; } }
  store.set(keyOf(i), s); if (JSON.stringify(store.get(keyOf(i), null)) !== JSON.stringify(s)) { drop(i); return { error: 'This phone has no room left to save another character.' }; } return { i };
}
/** Deletes one character for good. The first place also has two old copies from earlier versions of the game. */
export function drop(i) { for (const k of i ? [keyOf(i)] : [keyOf(0), 'grind', 'idle-v2']) try { localStorage.removeItem('arcade:' + k); } catch {} }
