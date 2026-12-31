// Hand-drawn pixel art. `python tools/art.py` packs the drawings in pixel-art/drawings into mine.png and mine.json,
// and anything found there takes the place of the picture the game would draw by itself.
let art = {}, sheet = null, version = '';
const still = {};
/** Reads the sheet again. The studio calls this whenever a drawing is saved. */
export async function reload() {
  const book = await (await fetch(new URL('./mine.json', import.meta.url), { cache: 'no-cache' })).json(); if (book.v === version) return false;
  let pic = null; if (Object.keys(book.art).length) { pic = new Image(); pic.src = new URL(`./mine.png?v=${book.v}`, import.meta.url).href; await pic.decode(); }
  for (const k in still) delete still[k]; art = book.art; sheet = pic; version = book.v; return true;
}
export const ready = typeof document === 'undefined' ? null : reload().catch(() => false);
/** [x, y, width, height, frames in each row, how tall it stands], or undefined when nobody has drawn it. */
export const mine = id => art[id];
/** Changes when the sheet does, so pictures kept from before are thrown away. */
export const edition = () => version;
/** Draws one frame with the feet on 0,0. A single drawing breathes: it dips one pixel now and then. */
export function stamp(x, id, t = 0, row = 0) {
  const [a, b, w, h, rows] = art[id], n = rows[row] || 0, k = n ? row : 0, count = rows[k], dip = count < 2 && Math.sin(t * 2.6) > .35 ? 1 : 0;
  x.imageSmoothingEnabled = false; x.drawImage(sheet, a + (Math.floor(t * 6) % count) * w, b + k * h, w, h, -w / 2, 4 - h + dip, w, h - dip);
}
/** An item as a picture that behaves like the game's own drawn ones. */
export function minePic(id) {
  const q = art[id]; if (!q) return null; still[id] ||= (() => { const c = document.createElement('canvas'); c.width = q[2]; c.height = q[3]; c.getContext('2d').drawImage(sheet, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); return c.toDataURL(); })();
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><image href="${still[id]}" width="24" height="24" style="image-rendering:pixelated"/></svg>`;
}
