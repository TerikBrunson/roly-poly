// Finding real restaurants near a point (OpenStreetMap, through the public Overpass servers).
import { CHAINS, GENERIC } from './menus.js';

export function metersBetween(a, b) {
  const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r;
  return Math.hypot(x, y) * 6371000;
}

/** Which menu a place gets. `guessed` is true when it is not a chain we know. */
export function matchMenu(tags) {
  for (const label of [tags.brand, tags.name]) for (const key in CHAINS) if (label && CHAINS[key].match.test(label)) return { menu: key, guessed: false };
  const cuisine = (tags.cuisine || '').toLowerCase();
  const pick = text => Object.keys(GENERIC).find(k => k !== 'diner' && GENERIC[k].match.test(text));
  const menu = (cuisine && pick(cuisine)) || pick((tags.name || '').toLowerCase())
    || { cafe: 'coffee', ice_cream: 'icecream', fast_food: 'burger' }[tags.amenity] || 'diner';
  return { menu, guessed: true };
}

export function parsePlaces(elements, center, limit = 50) {
  const out = [];
  for (const e of elements) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat == null || !e.tags?.name) continue;
    // Named by where it is, so both sources agree on who has a deal today.
    const p = { id: `${e.tags.name}@${lat.toFixed(3)},${lon.toFixed(3)}`, name: e.tags.name, lat, lon, ...matchMenu(e.tags) };
    p.meters = metersBetween(center, p);
    // The same place is often mapped twice, as a dot and as a building.
    if (!out.some(o => o.id === p.id || o.name === p.name && metersBetween(o, p) < 60)) out.push(p);
  }
  out.sort((a, b) => a.meters - b.meters);
  if (out.length <= limit) return out;
  // Too many to show: keep every known chain in reach first, then the closest of the rest.
  const chains = out.filter(p => !p.guessed).slice(0, Math.round(limit * .6));
  return [...chains, ...out.filter(p => p.guessed).slice(0, limit - chains.length)].sort((a, b) => a.meters - b.meters);
}

// Rough price level by state, national average = 1. Placeholder numbers.
const STATE = { CA: 1.18, NY: 1.14, WA: 1.14, MA: 1.12, HI: 1.25, AK: 1.2, NJ: 1.1, CT: 1.1, OR: 1.08, CO: 1.08, DC: 1.15, MD: 1.06, FL: 1.03, IL: 1.03, MS: .9, AR: .9, AL: .92, OK: .92, KY: .93, WV: .93, IN: .95, OH: .95, TN: .95, MO: .94, KS: .94, IA: .94, LA: .95, SC: .96, TX: .97 };
export function priceLevel(elements) {
  const n = {};
  for (const e of elements) { const s = e.tags?.['addr:state']?.toUpperCase(); if (s) n[s] = (n[s] || 0) + 1; }
  const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  return STATE[top] || 1;
}

async function overpass(url, at, radius, timeout) {
  const q = `[out:json][timeout:25];nwr[amenity~"^(fast_food|restaurant|cafe|ice_cream)$"][name](around:${radius},${at.lat},${at.lon});out center tags;`;
  const r = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw Error(`answered ${r.status}`);
  const j = await r.json();
  if (!j.elements.length && j.remark) throw Error(j.remark);
  return j.elements;
}

const KINDS = ['restaurant', 'fast_food', 'cafe', 'ice_cream'];
/** The same restaurants, read out of the map tiles. Knows less (no cuisine, no state) but copes with crowds. */
export async function fromTiles(at, radius, get = fetch) {
  const [{ VectorTile }, { default: Pbf }] = await Promise.all([import('./vendor/vector-tile.js'), import('./vendor/pbf.js')]);
  const signal = AbortSignal.timeout(12000), z = 14, n = 2 ** z;
  const template = (await (await get('https://tiles.openfreemap.org/planet', { signal })).json()).tiles[0];
  const X = lon => (lon + 180) / 360 * n, Y = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n;
  const dLat = radius / 111320, dLon = dLat / Math.cos(at.lat * Math.PI / 180), jobs = [];
  for (let x = Math.floor(X(at.lon - dLon)); x <= X(at.lon + dLon); x++) for (let y = Math.floor(Y(at.lat + dLat)); y <= Y(at.lat - dLat); y++) jobs.push((async () => {
    const r = await get(template.replace('{z}', z).replace('{x}', x).replace('{y}', y), { signal });
    if (r.status === 204 || r.status === 404) return [];
    if (!r.ok) throw Error(`answered ${r.status}`);
    const layer = new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer()))).layers.poi, out = [];
    for (let i = 0; i < (layer?.length || 0); i++) {
      const f = layer.feature(i), kind = KINDS.find(k => k === f.properties.subclass || k === f.properties.class);
      if (!kind || !f.properties.name) continue;
      const [lon, lat] = f.toGeoJSON(x, y, z).geometry.coordinates, e = { lat, lon, tags: { name: f.properties.name, amenity: kind } };
      if (metersBetween(at, e) <= radius) out.push(e);
    }
    return out;
  })());
  return (await Promise.all(jobs)).flat();
}

/** Tries each source in turn; the free lookups do go down. */
async function query(at, radius) {
  const main = 'https://overpass-api.de/api/interpreter', spare = 'https://overpass.private.coffee/api/interpreter', failed = [];
  const tries = [['main', () => overpass(main, at, radius, radius > 2500 ? 12000 : 6000)],
    ...(radius <= 7000 ? [['tiles', () => fromTiles(at, radius)]] : []), ['spare', () => overpass(spare, at, radius, 12000)]];
  for (const [name, attempt] of tries) try { return await attempt(); } catch (e) { failed.push(`${name}: ${e.message}`); }
  throw Error(failed.join(', '));
}

/** Looks wider and wider until there is enough to play with. `radius` also sets how fast he moves. */
export async function findTown(at, onWiden = () => {}) {
  const key = `town2:${at.lat},${at.lon}`;
  try { const c = JSON.parse(localStorage.getItem(key)); if (c && Date.now() - c.when < 3 * 864e5) return c.town; } catch {}
  let town;
  for (const radius of [2500, 7000, 18000]) {
    if (radius > 2500) onWiden(radius);
    let el;
    try { el = await query(at, radius); }
    catch (e) { if (town?.places.length) break; throw e; } // a few places nearby beat an error
    town = { at, radius, prices: priceLevel(el), places: parsePlaces(el, at) };
    if (town.places.length >= 12) break;
  }
  if (town.places.length) try { localStorage.setItem(key, JSON.stringify({ when: Date.now(), town })); } catch {}
  return town;
}
