// The real town as a 3D toy: streets, buildings, water, parks and trees, built from map tiles around the player.
// One unit is one metre. x is east, z is south, and the starting point is 0,0.
import * as THREE from './vendor/three.module.min.js';
import { VectorTile, classifyRings } from './vendor/vector-tile.js';
import Pbf from './vendor/pbf.js';
import { inside, nearestOn, pushOut } from './geo.js';

const Z = 14, N = 2 ** Z, NEAR = 1000, FAR = 1900, CELL = 60;
const mercX = lon => (lon + 180) / 360 * N, mercY = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N;
const nap = () => new Promise(r => setTimeout(r));
const rand = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

const col = h => new THREE.Color(h);
const WALLS = ['#f4a58a', '#f7c873', '#a8d5e8', '#c9b3e6', '#f3b6cb', '#9fd8bd', '#f6e2b8', '#e88f7a'].map(col);
const ROOFS = ['#b8483c', '#c96f3b', '#4f7ea8', '#7a5aa6', '#a84a72', '#3f8a72', '#b98a4a', '#8a3f38'].map(col);
const TOPS = ['#fbe3d4', '#fdeccb', '#e0f1f7', '#ebe2f6', '#fce4ec', '#ddf3e8', '#fdf6e4', '#f9dbd2'].map(col);
const C = { water: col('#3fa9e0'), shore: col('#f0dfae'), park: col('#7cc653'), wood: col('#5fae48'), paved: col('#d8cdbf'), homes: col('#a9dc7a'), pitch: col('#8ed65e'),
  walk: col('#efe3d0'), road: col('#6d6780'), big: col('#5b566f'), path: col('#e3cfa0'), rail: col('#8b7a8f'), dash: col('#ffd24a') };
const ROAD = { motorway: 10, trunk: 9, primary: 8.5, secondary: 7.5, tertiary: 7, minor: 5.5, busway: 5, service: 2.6, track: 2, path: 1.4, rail: 1.4 };

/** Collects triangles and turns them into one mesh. */
class Mesher {
  p = []; n = []; c = []; w = [];
  tri(a, b, c, nx, ny, nz, color, wa = NONE, wb = NONE, wc = NONE) {
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(color.r, color.g, color.b); }
    this.w.push(...wa, ...wb, ...wc);
  }
  get count() { return this.p.length / 3; }
  mesh(material) {
    const g = new THREE.BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    set('position', this.p, 3); set('normal', this.n, 3); set('color', this.c, 3); set('win', this.w, 2);
    return new THREE.Mesh(g, material);
  }
}
const NONE = [-1, -1];

function flat(m, rings, y, color) {
  const v = rings.map(r => r.map(([x, z]) => new THREE.Vector2(x, z))), all = rings.flat();
  for (const f of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    let [a, b, c] = f.map(i => all[i]);
    if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b];
    m.tri([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], 0, 1, 0, color);
  }
}
function ribbon(m, line, half, y, color, round = true) {
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], len = Math.hypot(bx - ax, bz - az); if (len < .1) continue;
    const nx = -(bz - az) / len * half, nz = (bx - ax) / len * half;
    const a = [ax + nx, y, az + nz], b = [ax - nx, y, az - nz], c = [bx - nx, y, bz - nz], d = [bx + nx, y, bz + nz];
    m.tri(a, c, b, 0, 1, 0, color); m.tri(a, d, c, 0, 1, 0, color);
  }
  if (round) for (const [x, z] of line) for (let k = 0; k < 6; k++) {
    const p = k * Math.PI / 3, q = p + Math.PI / 3;
    m.tri([x, y, z], [x + Math.cos(q) * half, y, z + Math.sin(q) * half], [x + Math.cos(p) * half, y, z + Math.sin(p) * half], 0, 1, 0, color);
  }
}
const area = r => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; };

function building(m, rings, h, seed, paint) {
  const k = Math.floor(rand(seed) * WALLS.length), wall = paint ? col(paint) : WALLS[k], size = Math.abs(area(rings[0]));
  rings.forEach((r, hole) => {
    const sign = Math.sign(area(r)) * (hole ? -1 : 1);
    let run = 0;
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < .05) continue;
      const nx = (q[1] - p[1]) / len * sign, nz = -(q[0] - p[0]) / len * sign, u0 = run, u1 = run += len;
      const A = [p[0], 0, p[1]], B = [q[0], 0, q[1]], D = [q[0], h, q[1]], E = [p[0], h, p[1]], wA = [u0, 0], wB = [u1, 0], wD = [u1, h], wE = [u0, h];
      if (sign > 0) { m.tri(A, D, B, nx, 0, nz, wall, wA, wD, wB); m.tri(A, E, D, nx, 0, nz, wall, wA, wE, wD); }
      else { m.tri(A, B, D, nx, 0, nz, wall, wA, wB, wD); m.tri(A, D, E, nx, 0, nz, wall, wA, wD, wE); }
    }
  });
  const r = rings[0];
  if (rings.length === 1 && r.length <= 6 && size < 420 && h < 16) { // little houses get a pointy roof
    let cx = 0, cz = 0; for (const [x, z] of r) { cx += x / r.length; cz += z / r.length; }
    const top = h + Math.min(7, Math.sqrt(size) * .4);
    for (let i = 0; i < r.length; i++) {
      let p = r[i], q = r[(i + 1) % r.length]; if (area(r) > 0) [p, q] = [q, p];
      const a = new THREE.Vector3(p[0], h, p[1]), b = new THREE.Vector3(q[0], h, q[1]), c = new THREE.Vector3(cx, top, cz), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      m.tri(a.toArray(), b.toArray(), c.toArray(), n.x, n.y, n.z, ROOFS[k]);
    }
  } else {
    flat(m, rings, h, TOPS[k]);
    if (size > 150) for (const ring of rings) ribbon(m, [...ring, ring[0]], 1.1, h + .25, ROOFS[k], false);
    if (size > 500) {
      const xs = r.map(p => p[0]), zs = r.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0;
      for (let i = 0, n = Math.min(14, size / 350); i < n; i++) {
        const a = 2 + rand(seed, i) * 2.5, x = x0 + rand(i, seed) * w, z = z0 + rand(seed + i, 5) * d, tall = 2 + rand(i, 3) * 3;
        const box = [[x - a, z - a], [x + a, z - a], [x + a, z + a], [x - a, z + a]];
        if (box.every(p => inside(r, ...p)) && !rings.slice(1).some(q => inside(q, x, z))) crate(m, box, h, h + tall, i % 3 ? VENT : ROOFS[k]);
      }
    }
  }
}
const VENT = col('#b9b3c4');
function crate(m, b, y0, y1, color) {
  const n = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  b.forEach((p, i) => { const q = b[(i + 1) % 4], A = [p[0], y0, p[1]], B = [q[0], y0, q[1]], D = [q[0], y1, q[1]], E = [p[0], y1, p[1]]; m.tri(A, D, B, n[i][0], 0, n[i][1], color); m.tri(A, E, D, n[i][0], 0, n[i][1], color); });
  flat(m, [b], y1, color);
}

// Shared look. Buildings get windows, and turn see-through where they would hide the dude.
export const hero = { value: new THREE.Vector4(0, 0, 0, 10) };
const ground = new THREE.MeshLambertMaterial({ vertexColors: true });
ground.onBeforeCompile = s => { // faint paving and mowing patches, so open ground is not one flat colour
  s.vertexShader = 'varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
  s.fragmentShader = 'varying vec3 vAt;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    if (vAt.y < .55) {
      vec2 slab = floor(vAt.xz / 9.); diffuseColor.rgb *= .955 + .09 * fract(sin(dot(slab, vec2(12.9, 78.2))) * 43758.5);
      vec2 seam = abs(fract(vAt.xz / 9.) - .5); diffuseColor.rgb *= 1. - .07 * step(.485, max(seam.x, seam.y));
    }`);
};
const walls = new THREE.MeshLambertMaterial({ vertexColors: true });
walls.onBeforeCompile = s => {
  s.uniforms.hero = hero;
  s.vertexShader = 'attribute vec2 win; varying vec2 vWin; varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWin = win; vAt = (modelMatrix * vec4(position, 1.)).xyz;');
  s.fragmentShader = 'uniform vec4 hero; varying vec2 vWin; varying vec3 vAt;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 toHero = hero.xyz - cameraPosition; float along = dot(vAt - cameraPosition, toHero) / dot(toHero, toHero);
    if (along < .985 && length(vAt - cameraPosition - toHero * along) < hero.w) discard;
    if (vWin.x >= 0.) {
      vec2 cell = fract(vec2(vWin.x / 6., vWin.y / 5.5)); float row = floor(vWin.y / 5.5);
      float pane = step(.24, cell.x) * step(cell.x, .76) * step(.3, cell.y) * step(cell.y, .8);
      float lit = step(.82, fract(sin(floor(vWin.x / 6.) * 12.9 + row * 78.2) * 43758.5));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.16, .3, .5), vec3(1., .85, .45), lit), pane * .85);
      diffuseColor.rgb *= mix(.8, 1., smoothstep(0., 5., vWin.y));
    }`);
};
const solid = new THREE.MeshLambertMaterial({ vertexColors: true });

/** Joins simple shapes into one, each with its own colour. */
export function join(parts) {
  const p = [], n = [], c = [];
  for (const [geo, color, x = 0, y = 0, z = 0] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo, k = col(color); g.translate(x, y, z);
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
const TREE = join([[new THREE.CylinderGeometry(.7, 1, 5, 5), '#8a5a3a', 0, 2.5], [new THREE.IcosahedronGeometry(4.2, 1), '#4fa845', 0, 8], [new THREE.IcosahedronGeometry(2.8, 1), '#6cc255', 1.2, 11, .8]]);
const CAR = join([[new THREE.BoxGeometry(4.4, 2, 9), '#ffffff', 0, 1.8], [new THREE.BoxGeometry(3.8, 1.8, 4.6), '#34405e', 0, 3.6, -.4], [new THREE.BoxGeometry(4.8, 1.3, 1.6), '#2a2433', 0, .8, 2.8], [new THREE.BoxGeometry(4.8, 1.3, 1.6), '#2a2433', 0, .8, -2.8]]);
const PAINT = ['#e5322d', '#ffc21a', '#2f8fd8', '#ffffff', '#3fae6a', '#f08ab0'].map(col);

const names = new Map();
function nameMaterial(text) {
  if (names.has(text)) return names.get(text);
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '600 44px Rubik, sans-serif';
  x.font = font; c.width = Math.ceil(x.measureText(text).width) + 24; c.height = 60;
  x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.fillText(text, 12, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = { mat: new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .92, depthWrite: false }), ratio: c.width / c.height };
  names.set(text, m); return m;
}

export class World {
  constructor(scene, at, places, onDoor, colorOf) {
    Object.assign(this, { scene, places, onDoor, colorOf, tiles: new Map(), falling: [], X0: mercX(at.lon), Y0: mercY(at.lat), S: 40075016.7 * Math.cos(at.lat * Math.PI / 180) / N });
    this.template = fetch('https://tiles.openfreemap.org/planet').then(r => r.json()).then(j => j.tiles[0]);
    this.template.catch(() => {});
  }
  toXZ({ lat, lon }) { return { x: (mercX(lon) - this.X0) * this.S, z: (mercY(lat) - this.Y0) * this.S }; }
  toLatLon(x, z) { return { lon: (x / this.S + this.X0) / N * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * (z / this.S + this.Y0) / N))) * 180 / Math.PI }; }

  home() { return `${Math.floor(this.X0)},${Math.floor(this.Y0)}`; }
  /** The nearest street to the starting point, so he never begins inside a building. */
  kerb() {
    let best = { x: 0, z: 0, d: 400 };
    for (const t of this.tiles.values()) for (const { l } of t.roads) for (let i = 1; i < l.length; i++) { const n = nearestOn(l[i - 1][0], l[i - 1][1], l[i][0], l[i][1], 0, 0); if (n.d < best.d) best = n; }
    return { x: best.x, z: best.z };
  }

  /** Loads what is close, drops what is far. Resolves when the tile underfoot is ready. */
  async update(x, z) {
    const { S, X0, Y0 } = this, span = NEAR / S, cx = x / S + X0, cy = z / S + Y0;
    for (const [key, t] of this.tiles) if (t.meshes && Math.hypot(Math.max(t.x0 - x, 0, x - t.x0 - S), Math.max(t.z0 - z, 0, z - t.z0 - S)) > FAR) {
      for (const m of t.meshes) { this.scene.remove(m); if (!m.isInstancedMesh) m.geometry.dispose(); else m.dispose(); }
      t.gone = true; this.tiles.delete(key);
    }
    for (let i = Math.floor(cx - span); i <= cx + span; i++) for (let j = Math.floor(cy - span); j <= cy + span; j++) if (!this.tiles.has(`${i},${j}`)) {
      const t = { i, j, x0: (i - X0) * S, z0: (j - Y0) * S, solids: new Map(), trees: new Map(), roads: [], cars: [] };
      this.tiles.set(`${i},${j}`, t);
      t.ready = this.queue = (this.queue || Promise.resolve()).then(() => this.load(t)).catch(e => { console.warn("map tile", e); this.tiles.delete(`${i},${j}`); });
    }
    await this.tiles.get(`${Math.floor(cx)},${Math.floor(cy)}`)?.ready;
  }

  async load(t) {
    const r = await fetch((await this.template).replace('{z}', Z).replace('{x}', t.i).replace('{y}', t.j), { signal: AbortSignal.timeout(12000) });
    if (t.gone) return;
    if (!r.ok && r.status !== 404) throw Error('tile ' + r.status);
    const layers = r.status === 200 ? new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer()))).layers : {};
    const { S } = this, k = S / 4096, pt = p => [t.x0 + p.x * k, t.z0 + p.y * k];
    const each = (name, fn) => { const l = layers[name]; for (let i = 0; i < (l?.length || 0); i++) { const f = l.feature(i); fn(f.properties, f); } };
    const polys = f => classifyRings(f.loadGeometry()).map(p => p.map(r => r.slice(0, -1).map(pt)).filter(r => r.length > 2)).filter(p => p.length);
    const lines = f => f.loadGeometry().map(l => l.map(pt));
    const meshes = [], add = m => { if (t.gone) return; meshes.push(m); this.scene.add(m); };

    const g = new Mesher(), greens = []; t.water = [];
    each('landuse', (p, f) => { const c = { commercial: C.paved, industrial: C.paved, retail: C.paved, hospital: C.paved, residential: C.homes, pitch: C.pitch, stadium: C.pitch, playground: C.pitch }[p.class]; if (c) for (const q of polys(f)) flat(g, q, c === C.pitch ? .5 : .1, c); });
    each('landcover', (p, f) => { if (p.class !== 'grass' && p.class !== 'wood' && p.class !== 'sand') return; for (const q of polys(f)) { flat(g, q, p.class === 'wood' ? .4 : .3, p.class === 'sand' ? C.shore : p.class === 'wood' ? C.wood : C.park); if (p.class !== 'sand') greens.push([q[0], p.class === 'wood']); } });
    each('park', (p, f) => { for (const q of polys(f)) { flat(g, q, .2, C.park); greens.push([q[0], false]); } });
    each('waterway', (p, f) => { if (p.class !== 'stream' && p.brunnel !== 'tunnel') for (const l of lines(f)) ribbon(g, l, 6, .55, C.water); });
    each('water', (p, f) => { if (p.brunnel === 'tunnel') return; for (const q of polys(f)) { t.water.push(q); for (const ring of q) ribbon(g, [...ring, ring[0]], 4, .55, C.shore, false); flat(g, q, .6, C.water); } });
    await nap();
    const roads = [];
    each('transportation', (p, f) => { const half = ROAD[p.class]; if (!half || p.brunnel === 'tunnel' || p.subclass === 'platform' || p.subclass === 'corridor') return; for (const l of lines(f)) if (l.length > 1) roads.push({ l, half: p.ramp ? 5 : half, cls: p.class }); });
    for (const { l, half, cls } of roads) if (half >= 5) ribbon(g, l, half + 3, .8, C.walk);
    for (const { l, half, cls } of roads) ribbon(g, l, half, cls === 'path' ? .9 : half >= 7 ? 1.1 : 1, cls === 'path' ? C.path : cls === 'rail' ? C.rail : half >= 7 ? C.big : C.road);
    for (const { l, half } of roads) if (half >= 7) for (let i = 1; i < l.length; i++) {
      const [ax, az] = l[i - 1], [bx, bz] = l[i], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let d = 4; d + 6 < len; d += 14) ribbon(g, [[ax + ux * d, az + uz * d], [ax + ux * (d + 6), az + uz * (d + 6)]], .5, 1.25, C.dash, false);
    }
    t.roads = roads.filter(r => r.half >= 5);
    if (g.count) { const m = g.mesh(ground); m.receiveShadow = true; add(m); }
    await nap();

    // Buildings go in sixteen blocks so the ones off screen cost nothing.
    const spots = this.places.map(p => ({ p, ...this.toXZ(p) })).filter(s => s.x > t.x0 - 50 && s.z > t.z0 - 50 && s.x < t.x0 + S + 50 && s.z < t.z0 + S + 50);
    const blocks = new Map(); let seed = t.i * 7 + t.j * 13;
    each('building', (p, f) => {
      if (p.hide_3d) return;
      const real = Math.max(7, (p.render_height || 6) * 1.25), h = real < 16 ? real : 16 + (real - 16) * .3; // towers squeezed, or you would see nothing else
      for (const q of polys(f)) {
        const [x, z] = q[0][0]; if (x < t.x0 || z < t.z0 || x >= t.x0 + S || z >= t.z0 + S || Math.abs(area(q[0])) < 25) continue;
        const id = `${Math.floor((x - t.x0) / S * 4)},${Math.floor((z - t.z0) / S * 4)}`;
        if (!blocks.has(id)) blocks.set(id, { m: new Mesher(), list: [] });
        // A restaurant's own building is painted its colour and cannot be knocked down. One shop inside a huge block does not save the block.
        const own = Math.abs(area(q[0])) < 1500 && spots.find(s => inside(q[0], s.x, s.z));
        const b = blocks.get(id), s = { ring: q[0], h, from: b.m.count, size: Math.sqrt(Math.abs(area(q[0]))), keep: !!own, color: WALLS[Math.floor(rand(seed + 1) * WALLS.length)] };
        building(b.m, q, h, ++seed, own && this.colorOf(own.p)); s.to = b.m.count; b.list.push(s);
        let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [a, c] of q[0]) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, c); z1 = Math.max(z1, c); }
        for (let a = Math.floor(x0 / CELL); a <= x1 / CELL; a++) for (let c = Math.floor(z0 / CELL); c <= z1 / CELL; c++) { const key = `${a},${c}`; t.solids.has(key) ? t.solids.get(key).push(s) : t.solids.set(key, [s]); }
      }
    });
    for (const { m, list } of blocks.values()) { const mesh = m.mesh(walls); mesh.castShadow = mesh.receiveShadow = true; for (const s of list) s.mesh = mesh; add(mesh); await nap(); }

    this.plant(t, greens, add); this.traffic(t, add); await nap();
    const seen = new Set();
    each('transportation_name', (p, f) => {
      if (!p.name || !(ROAD[p.class] >= 5) || seen.size > 45) return;
      const text = nameMaterial(p.name), h = ROAD[p.class] >= 7 ? 9 : 7, w = h * text.ratio;
      for (const l of lines(f)) for (let i = 1; i < l.length; i++) {
        const [ax, az] = l[i - 1], [bx, bz] = l[i], len = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2, key = `${p.name}${Math.round(x / 300)},${Math.round(z / 300)}`;
        if (len < w * 1.1 || seen.has(key)) continue; seen.add(key);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), text.mat); let turn = Math.atan2(-(bz - az), bx - ax); if (Math.cos(turn) < -1e-6) turn += Math.PI;
        m.rotation.set(-Math.PI / 2, 0, turn); m.position.set(x, 1.5, z); add(m);
      }
    });
    t.meshes = meshes;
    if (t.gone) return;
    // Each restaurant stands at the kerb of its nearest street, where he can get to it.
    for (const p of this.places) {
      const { x, z } = this.toXZ(p); if (x < t.x0 || z < t.z0 || x >= t.x0 + S || z >= t.z0 + S) continue;
      let best = { d: 160 };
      for (const { l, half } of t.roads) for (let i = 1; i < l.length; i++) { const n = nearestOn(l[i - 1][0], l[i - 1][1], l[i][0], l[i][1], x, z); if (n.d < best.d) best = { ...n, half }; }
      if (!best.half) { this.onDoor(p, x, z); continue; }
      // Prefer the side the real one is on; if a building fills the pavement there, cross over or edge into the street.
      const d = best.d || 1, ux = (x - best.x) / d, uz = (z - best.z) / d, spot = o => [best.x + ux * o, best.z + uz * o];
      const free = ([a, b]) => [[0, 0], [-8, -6], [8, -6], [-8, 6], [8, 6]].every(([i, j]) => !this.blocked(a + i, b + j));
      this.onDoor(p, ...([best.half + 7, best.half + 3, -best.half - 7].map(spot).find(free) || spot(best.half - 1)));
    }
  }

  near(map, x, z, r) {
    const out = new Set();
    for (const t of this.tiles.values()) for (let a = Math.floor((x - r) / CELL); a <= (x + r) / CELL; a++) for (let c = Math.floor((z - r) / CELL); c <= (z + r) / CELL; c++) for (const s of t[map].get(`${a},${c}`) || []) out.add(s);
    return out;
  }
  blocked(x, z) { for (const s of this.near('solids', x, z, 1)) if (inside(s.ring, x, z)) return true; return false; }

  plant(t, greens, add) {
    const spots = [];
    const put = (x, z) => { if (spots.length < 1100 && x > t.x0 && z > t.z0 && x < t.x0 + this.S && z < t.z0 + this.S && !this.blocked(x, z) && !t.water.some(q => inside(q[0], x, z))) spots.push([x, z]); };
    for (const { l, half } of t.roads) if (half < 8) for (let i = 1; i < l.length; i++) {
      const [ax, az] = l[i - 1], [bx, bz] = l[i], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let d = 18; d < len - 12; d += 34) for (const side of [-1, 1]) if (rand(ax + d, bz * side) > .5) put(ax + ux * d - uz * side * (half + 9), az + uz * d + ux * side * (half + 9));
    }
    for (const [ring, wood] of greens) {
      const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, h = Math.max(...zs) - z0;
      const count = Math.min(160, w * h / (wood ? 500 : 1700));
      for (let i = 0; i < count; i++) { const x = x0 + rand(i, x0) * w, z = z0 + rand(i, z0 + 9) * h; if (inside(ring, x, z)) put(x, z); }
    }
    // Keep trees off the tarmac.
    const clear = spots.filter(([x, z]) => !t.roads.some(({ l, half }) => l.some((p, i) => i && Math.abs(p[0] - x) < 400 && Math.abs(p[1] - z) < 400 && nearestOn(l[i - 1][0], l[i - 1][1], p[0], p[1], x, z).d < half + 4)));
    if (!clear.length) return;
    const m = new THREE.InstancedMesh(TREE, solid, clear.length), at = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    clear.forEach(([x, z], i) => {
      const s = .75 + rand(x, z) * .6, tree = { x, z, m, i, s };
      m.setMatrixAt(i, at.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, rand(z, x) * 6), new THREE.Vector3(s, s, s)));
      const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; t.trees.has(key) ? t.trees.get(key).push(tree) : t.trees.set(key, [tree]);
    });
    m.castShadow = true; m.computeBoundingSphere(); add(m);
  }

  traffic(t, add) {
    const long = t.roads.filter(r => r.half < 9).map(r => { let len = 0; const at = [0]; for (let i = 1; i < r.l.length; i++) at.push(len += Math.hypot(r.l[i][0] - r.l[i - 1][0], r.l[i][1] - r.l[i - 1][1])); return { ...r, at, len }; }).filter(r => r.len > 90).sort((a, b) => rand(a.len) - rand(b.len)).slice(0, 26);
    if (!long.length) return;
    const m = new THREE.InstancedMesh(CAR, solid, long.length); m.castShadow = true; m.frustumCulled = false;
    long.forEach((r, i) => { m.setColorAt(i, PAINT[i % PAINT.length]); t.cars.push({ r, m, i, d: rand(i, r.len) * r.len, dir: i % 2 ? 1 : -1, v: 14 + rand(i) * 12, flat: 0 }); });
    add(m);
  }
  /** Moves the traffic and the things being flattened. Returns how many cars he just ran over. */
  animate(dt, x, z, r) {
    let hit = 0;
    for (const t of this.tiles.values()) for (const c of t.cars) {
      if (!c.flat) { c.d += c.v * c.dir * dt; if (c.d < 0 || c.d > c.r.len) { c.dir *= -1; c.d = Math.max(0, Math.min(c.r.len, c.d)); } }
      const i = Math.max(1, c.r.at.findIndex(a => a >= c.d)), [ax, az] = c.r.l[i - 1], [bx, bz] = c.r.l[i], seg = c.r.at[i] - c.r.at[i - 1] || 1, u = (c.d - c.r.at[i - 1]) / seg, dx = (bx - ax) / seg * c.dir, dz = (bz - az) / seg * c.dir;
      const px = ax + (bx - ax) * u - dz * c.r.half * .45, pz = az + (bz - az) * u + dx * c.r.half * .45;
      if (!c.flat && Math.hypot(px - x, pz - z) < r + 3) { c.flat = 1; hit++; }
      TMP.position.set(px, 1, pz); TMP.rotation.set(0, Math.atan2(dx, dz), 0); TMP.scale.set(c.flat ? 1.35 : 1, c.flat ? .15 : 1, c.flat ? 1.2 : 1); TMP.updateMatrix();
      c.m.setMatrixAt(c.i, TMP.matrix); c.m.instanceMatrix.needsUpdate = true;
    }
    for (const s of this.near('trees', x, z, r + 2)) if (!s.down && Math.hypot(s.x - x, s.z - z) < r + 1) {
      s.down = true; TMP.position.set(s.x, .5, s.z); TMP.rotation.set(0, 0, 0); TMP.scale.set(s.s * 1.3, .12, s.s * 1.3); TMP.updateMatrix();
      s.m.setMatrixAt(s.i, TMP.matrix); s.m.instanceMatrix.needsUpdate = true;
    }
    this.falling = this.falling.filter(s => this.crumble(s, dt));
    // He grinds a path through the rubble, so he is never buried in it.
    for (let i = 0, n = this.blocks?.count || 0; i < n; i++) {
      const big = this.heap[i * 3 + 2]; if (!big || Math.hypot(this.heap[i * 3] - x, this.heap[i * 3 + 1] - z) > r + 5) continue;
      this.heap[i * 3 + 2] = 0; TMP.position.set(this.heap[i * 3], 1.3, this.heap[i * 3 + 1]); TMP.rotation.set(0, i, 0); TMP.scale.set(big * 1.3, .35, big * 1.1); TMP.updateMatrix();
      this.blocks.setMatrixAt(i, TMP.matrix); this.blocks.instanceMatrix.needsUpdate = true;
    }
    return hit;
  }
  /** The building shudders, leans and goes down into the ground, leaving a heap of broken blocks. */
  crumble(s, dt) {
    const pos = s.mesh.geometry.attributes.position, from = s.from * 3, n = (s.to - s.from) * 3;
    if (!s.was) { s.was = pos.array.slice(from, from + n); s.t = 0; s.lean = [rand(s.from, 1) - .5, rand(s.from, 2) - .5]; this.rubble(s); }
    s.t += dt; const k = Math.min(1, s.t / .75), e = k * k, drop = e * (s.h + 9), shiver = (1 - k) * .7;
    const sx = Math.sin(s.t * 70) * shiver, sz = Math.cos(s.t * 83) * shiver;
    for (let i = 0; i < n; i += 3) { const y = s.was[i + 1]; pos.array[from + i] = s.was[i] + sx + y * s.lean[0] * e; pos.array[from + i + 1] = y - drop; pos.array[from + i + 2] = s.was[i + 2] + sz + y * s.lean[1] * e; }
    pos.addUpdateRange(from, n); pos.needsUpdate = true; if (k === 1) s.was = null; return k < 1;
  }
  rubble(s) {
    const MAX = 2600;
    if (!this.blocks) { this.blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAX); this.blocks.frustumCulled = false; this.blocks.castShadow = this.blocks.receiveShadow = true; this.blocks.count = 0; this.laid = 0; this.heap = new Float32Array(MAX * 3); this.blocks.setColorAt(0, s.color); this.scene.add(this.blocks); }
    const xs = s.ring.map(p => p[0]), zs = s.ring.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0, want = Math.min(70, 8 + s.size * 1.1);
    for (let i = 0, put = 0; put < want && i < want * 4; i++) {
      const a = rand(i, x0), b = rand(z0, i), x = x0 + a * w, z = z0 + b * d; if (!inside(s.ring, x, z)) continue; put++;
      const big = 1.2 + rand(i, 7) * Math.min(4.5, 1.5 + s.size * .06), at = this.laid++ % MAX;
      TMP.position.set(x, 1 + big * .2, z); TMP.rotation.set(rand(i, 1) * 3, rand(i, 2) * 3, rand(i, 3) * 3); TMP.scale.set(big * 1.3, big * .8, big); TMP.updateMatrix();
      this.blocks.setMatrixAt(at, TMP.matrix); this.heap.set([x, z, big], at * 3); this.blocks.setColorAt(at, i % 3 ? s.color : i % 2 ? DUST : STONE); this.blocks.count = Math.min(MAX, this.laid);
    }
    this.blocks.instanceMatrix.needsUpdate = this.blocks.instanceColor.needsUpdate = true;
  }
  /** Goes straight through ordinary buildings, bringing them down. Restaurants stay up, and he slides round them. */
  bump(x, z, r, flying) {
    const out = { x, z, nx: 0, nz: 0, crushed: [], over: 0 };
    for (const s of this.near('solids', x, z, r)) {
      if (s.down) continue;
      const p = pushOut(s.ring, out.x, out.z, r); if (!p) continue;
      const hard = this.rule ? this.rule(s) : s.keep; // `rule` lets another game decide what stands firm
      if (hard && flying) out.over = Math.max(out.over, s.h); else if (hard) Object.assign(out, p); else { s.down = true; this.falling.push(s); out.crushed.push(s); }
    }
    return out;
  }
  clear(x, z, r) { for (const s of this.near('solids', x, z, r)) if (!s.down && pushOut(s.ring, x, z, r)) { s.down = true; this.falling.push(s); } }
  swimming(x, z) { for (const t of this.tiles.values()) for (const q of t.water || []) if (inside(q[0], x, z) && !q.slice(1).some(h => inside(h, x, z)) && !this.onRoad(t, x, z)) return true; return false; }
  onRoad(t, x, z) { return t.roads.some(({ l, half }) => l.some((p, i) => i && nearestOn(l[i - 1][0], l[i - 1][1], p[0], p[1], x, z).d < half + 3)); }
  dispose() { if (this.blocks) { this.scene.remove(this.blocks); this.blocks.dispose(); } for (const t of this.tiles.values()) { t.gone = true; for (const m of t.meshes || []) { this.scene.remove(m); if (!m.isInstancedMesh) m.geometry.dispose(); else m.dispose(); } } this.tiles.clear(); }
}
const TMP = new THREE.Object3D(), DUST = col('#d9cdbd'), STONE = col('#8d8792');
