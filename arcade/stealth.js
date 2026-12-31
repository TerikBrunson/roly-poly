// The Last Light's sums: what she can hear, what she can see, what she makes of it, and what the crystals buy.
import { clamp } from './kit.js';
export const SHOP = {
  boots: { name: 'Felt soles', cost: 3, max: 3, how: 'Your steps carry a quarter less far' },
  stone: { name: 'Two more stones', cost: 1, max: 9, how: 'Throw one and she goes to look' },
  flare: { name: 'One more flare', cost: 4, max: 3, how: 'The only thing that drives her off' },
  shade: { name: 'Cat eyes', cost: 3, max: 2, how: 'See further with the lamp covered' },
  cloak: { name: 'Web cloak', cost: 5, max: 1, how: 'Slip out of her grip once' },
  chalk: { name: 'Chalk arrow', cost: 2, max: 1, how: 'Points to the stairs in every cave' },
};
export const START = { depth: 1, gems: 0, stone: 2, flare: 1, boots: 0, shade: 0, cloak: 0, chalk: 0 };
/** Puts right a save that is missing something or has nonsense in it. */
export const mend = s => { const o = { ...START }; for (const k in o) { const v = Math.floor(s?.[k]); if (v >= 0 && v < 1000) o[k] = v; } o.depth = clamp(o.depth, 1, 5); return o; };
export function buy(run, k) { const w = SHOP[k]; if (!w || run.gems < w.cost || run[k] >= w.max) return null; return { ...run, gems: run.gems - w.cost, [k]: run[k] + (k === 'stone' ? 2 : 1) }; }
/** How far a step carries. `pace` runs 0 to 1: creeping is silent, running is not. */
export const noise = (pace, { boots = 0, bones = false, web = false } = {}) => pace < .1 ? 0 : (pace < .55 ? 0 : 60 + (pace - .55) * 460) * .75 ** boots + (bones ? 240 : 0) + (web && pace >= .55 ? 200 : 0);
/** How far away she can make you out, in front of her. Behind her back it is almost nothing. */
export function sight({ covered, hidden, moving, facing }) { if (hidden) return 26; const front = covered ? (moving ? 125 : 80) : 330; return facing > .35 ? front : facing > -.3 ? front * .5 : covered ? 34 : 90; }
/** Her mood after `dt` seconds. `wary` fills up while she sees you; at 1 she comes. */
export function stir(s, { dt, sees, near, heard }) {
  let { wary, hunt, look } = s; if (sees) wary = Math.min(1, wary + dt * (near ? 5 : 1.5)); else wary = Math.max(0, wary - dt * .35); if (wary >= 1 && sees) hunt = 3.2; else hunt = Math.max(0, hunt - dt); if (heard) { look = 5; wary = Math.max(wary, .3); } else look = Math.max(0, look - dt); return { ...s, wary, hunt, look, mood: hunt > 0 ? 'hunt' : look > 0 ? 'look' : wary > .25 ? 'wary' : 'calm' };
}
