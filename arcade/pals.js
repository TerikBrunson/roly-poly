// Pets beyond fetching: how they grow, the shiny ones, and what they wear.
/** What a level is worth. Up to 10 every level counts in full; after that it takes ten levels to count for one. */
export const TOP = 99, grow = l => l <= 10 ? l : 10 + (l - 10) / 10;
/** A new pet is shiny once in so many; for one he has already, the same lucky moment turns it shiny once in so many. */
export const SHINY = { fresh: 25, later: 3 };
/** The moment a pet would turn up. Returns 'new', 'both' (new and shiny), 'shiny' (he had it, now it shines) or ''. */
export function hit(s, k, random = Math.random) {
  if (!s.pets[k]) { s.pets[k] = 1; s.pet ||= k; if (random() * SHINY.fresh >= 1) return 'new'; s.shiny[k] = 1; return 'both'; }
  if (s.shiny[k] || random() * SHINY.later >= 1) return ''; s.shiny[k] = 1; return 'shiny';
}
/* Only for looks. Each is bought once, and fits one pet at a time. */
export const HATS = [
  ['bow', 'Red bow', 'head', 500], ['cone', 'Party cone', 'head', 2000], ['daisy', 'Single daisy', 'head', 3500], ['wool', 'Woolly hat', 'head', 9000], ['chef', 'Chef’s hat', 'head', 25000], ['tri', 'Pirate hat', 'head', 70000], ['horn', 'Horned helmet', 'head', 180000], ['wiz', 'Wizard hat', 'head', 450000], ['prop', 'Propeller cap', 'head', 1.2e6], ['top', 'Top hat', 'head', 3.5e6], ['cake', 'Birthday cake', 'head', 1.2e7], ['crown', 'Heavy crown', 'head', 6e7], ['halo', 'Real halo', 'head', 2e8], ['lob', 'Tiny lobster', 'head', 7.5e8],
  ['specs', 'Round glasses', 'face', 6000], ['tash', 'Moustache', 'face', 15000], ['shade', 'Sunglasses', 'face', 90000], ['star', 'Star glasses', 'face', 5e6],
  ['scarf', 'Striped scarf', 'neck', 4000], ['tie', 'Bow tie', 'neck', 30000], ['bell', 'Little bell', 'neck', 110000], ['gold', 'Gold chain', 'neck', 2.5e7],
].map(([id, name, at, gold]) => ({ id, name, at, gold })), PLACES = { head: 'On its head', face: 'On its face', neck: 'Round its neck' };
export const hat = id => HATS.find(h => h.id === id), wearing = (s, k) => s.dress[k] || {}, wearer = (s, id) => { const h = hat(id); return h && Object.keys(s.dress).find(k => s.dress[k][h.at] === id) || null; };
export function buyHat(s, id) { const h = hat(id); if (!h || s.hats[id] || s.gold < h.gold) return false; s.gold -= h.gold; s.hats[id] = 1; return true; }
/** Dresses a pet. Whoever wore it before hands it over, and the same one again takes it off. */
export function putOn(s, k, id) {
  const h = hat(id); if (!h || !s.hats[id] || !s.pets[k]) return false; const was = wearer(s, id); if (was) { delete s.dress[was][h.at]; if (!Object.keys(s.dress[was]).length) delete s.dress[was]; }
  if (was !== k) (s.dress[k] ||= {})[h.at] = id; return true;
}
/** Keeps what is real from a stored save. Saves from before this had none of it. */
export function mendPals(o, s) {
  for (const k in o.pets) if (s.shiny?.[k]) o.shiny[k] = 1; for (const h of HATS) if (s.hats?.[h.id]) o.hats[h.id] = 1;
  for (const k in o.pets) for (const at in PLACES) { const id = s.dress?.[k]?.[at]; if (o.hats[id] && hat(id).at === at && !wearer(o, id)) (o.dress[k] ||= {})[at] = id; }
}
