// The robot player: tries thousands of runs under the same rules and keeps the best it finds.
// It is very good, not perfect, so beating 100% is possible.
import { MODES, newRun, travel, eat, gained, madeIt, score } from './game.js';
import { menuOf } from './menus.js';

export function bestRun(day, town, perks = {}, width = 70) {
  const start = newRun(day, town, perks), mode = start.mode, T = MODES.deal;
  const seen = new Set();
  const pool = town.places.filter(p => p.deal || !seen.has(p.menu) && seen.add(p.menu)).slice(0, 30);
  const worth = i => mode === 'huge' ? i.cal / i.price : mode === 'protein' ? i.protein / i.price : Math.min(i.cal / T.cal, 99) / i.price + i.protein / T.protein / i.price;
  const options = pool.map(place => ({ place, items: [...menuOf(place.menu).items].sort((a, b) => worth(b) - worth(a)).slice(0, start.once ? 8 : 5)
    .concat(place.deal?.item ? menuOf(place.menu).items.filter(i => i.name === place.deal.item) : []) }));
  // A hopeful guess of where a half-finished run could end up, to compare runs that have spent different amounts.
  const hope = s => mode === 'huge' ? gained(s) + s.money * 170 : mode === 'protein' ? s.protein + s.money * 9
    : -(s.spent + 4.2 * Math.max(0, 1 - s.eaten / T.cal) + 8 * Math.max(0, 1 - s.protein / T.protein));
  let beam = [start], best = start;
  for (let depth = 0; depth < 18 && beam.length; depth++) {
    const next = new Map();
    for (const s of beam) for (const { place, items } of options) {
      const here = s.place === place.id ? s : travel(s, place, town);
      if (!here) continue;
      for (const item of items) {
        const n = eat(here, place, item, town);
        if (!n) continue;
        if (score(n) > score(best)) best = n;
        if (madeIt(n)) continue;
        const key = `${n.place}|${n.spent}|${n.eaten}`, h = hope(n), old = next.get(key);
        if (!old || h > old.h) next.set(key, { s: n, h });
      }
    }
    beam = [...next.values()].sort((a, b) => b.h - a.h).slice(0, width).map(x => x.s);
  }
  return best;
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage({ id: e.data.id, best: bestRun(e.data.mode, e.data.town, e.data.perks) });
