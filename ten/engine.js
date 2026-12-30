// The shared stage for the ten experiments: a real town, a dude who rolls through it, buttons, labels and an end screen.
// Each game is a module in games/ whose start(g) returns { update(dt), ...hooks }.
import * as THREE from '../vendor/three.module.min.js';
import { World, hero as shade, join } from '../world.js';
import { Hero, radius, sun } from '../hero.js';
import { findTown, metersBetween } from '../places.js';
import { menuOf } from '../menus.js';
import { food, COLORS } from './models.js';
export { THREE, Hero, radius, join, menuOf };

const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const params = new URLSearchParams(location.search), debug = params.has('debug'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ten:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ten:' + k, JSON.stringify(v)); } catch {} } };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a);
export const clock = s => `${Math.floor(Math.max(0, Math.ceil(s)) / 60)}:${String(Math.max(0, Math.ceil(s)) % 60).padStart(2, '0')}`;

/* ---- Sound ---- */
let ac, muted = false; try { muted = localStorage.getItem('muted') === '1'; } catch {}
export function tone(freq, to, len, type = 'triangle', vol = .14, wait = 0) {
  if (muted) return;
  try {
    ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + wait; o.type = type;
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch {}
}
export const sfx = {
  coin: () => tone(990, 1320, .09, 'sine', .08), good: () => [523, 659, 784].forEach((f, i) => tone(f, f, .15, 'triangle', .13, i * .07)), bad: () => { tone(220, 190, .16, 'square', .06); tone(160, 130, .25, 'square', .06, .15); },
  chomp: () => [0, .13].forEach(w => tone(260, 90, .1, 'square', .07, w)), crush: () => tone(120, 38, .26, 'sawtooth', .13), bonk: () => tone(190, 70, .16), whoosh: () => tone(90, 640, .45, 'sawtooth', .1), win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .22, 'triangle', .14, i * .1)),
};
export const sound = { get off() { return muted; }, flip() { muted = !muted; try { localStorage.setItem('muted', muted ? '1' : '0'); } catch {} } };

/* ---- Finding the town ---- */
/** Starts where the restaurants are thickest, so every game has something close by. */
export async function getTown(lat, lon, say) {
  const at = { lat: +lat.toFixed(3), lon: +lon.toFixed(3) }, town = await findTown(at, r => say(`Not much close by. Looking ${Math.round(r / 1609)} miles out...`));
  if (!town.places.length) return null;
  const score = p => town.places.filter(o => metersBetween(o, p) < 600).length - p.meters / 1200;
  const mid = town.places.map(p => ({ p, s: score(p) })).sort((a, b) => b.s - a.s)[0].p, from = { lat: mid.lat, lon: mid.lon };
  return { at: from, prices: town.prices, places: town.places.map(p => ({ ...p, meters: metersBetween(from, p) })).filter(p => p.meters < 1500).sort((a, b) => a.meters - b.meters).slice(0, 40) };
}

/* ---- The renderer is made once; every game gets a fresh scene ---- */
let gl, live = 0;
const V = new THREE.Vector3(), T = new THREE.Object3D(), PUFFS = 220, BOX = new THREE.BoxGeometry(1.6, 1.6, 1.6);
const keys = new Set(), stick = { on: false, dx: 0, dy: 0 }, fingers = new Map(); let zoom = store.get('zoom', 1), pinch = 0, cur = null;
const KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
export const setZoom = z => { zoom = clamp(z, .5, 2); store.set('zoom', zoom); };
const letGo = () => { stick.on = false; stick.dx = stick.dy = 0; $('stick').hidden = true; }, showStick = () => { $('stick').style.translate = `${stick.x}px ${stick.y}px`; $('stick').firstElementChild.style.translate = `${stick.dx * 40}px ${stick.dy * 40}px`; };
const view = $('view'), gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
view.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.exp(clamp(e.deltaY, -60, 60) * .003)); }, { passive: false });
view.onpointerdown = e => {
  if (!cur || cur.paused || cur.over) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { view.setPointerCapture(e.pointerId); } catch {}
  if (fingers.size === 2) { letGo(); cur.game.onDrag?.(null); pinch = gap() * zoom; return; }
  if (fingers.size > 2) return;
  Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0 });
  if (cur.game.onDrag) { stick.drag = true; cur.game.onDrag({ x: 0, y: 0 }); } else { stick.on = true; stick.drag = false; $('stick').hidden = false; showStick(); }
};
view.onpointermove = e => {
  if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) return setZoom(pinch / Math.max(20, gap()));
  if (e.pointerId !== stick.id) return;
  if (stick.drag) return cur?.game.onDrag?.({ x: e.clientX - stick.sx, y: e.clientY - stick.sy });
  if (!stick.on) return;
  let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy) || 1, REACH = 44;
  if (d > REACH) { stick.x += dx / d * (d - REACH); stick.y += dy / d * (d - REACH); }
  const k = d < 5 ? 0 : Math.min(1, d / REACH); stick.dx = dx / d * k; stick.dy = dy / d * k; showStick();
};
view.onpointerup = view.onpointercancel = e => { fingers.delete(e.pointerId); if (e.pointerId !== stick.id) return; if (stick.drag) { stick.drag = false; cur?.game.onDrop?.({ x: e.clientX - stick.sx, y: e.clientY - stick.sy, cancelled: e.type === 'pointercancel' }); } letGo(); };
addEventListener('keydown', e => {
  if (!cur || cur.over) return;
  if (cur.paused) { const n = +e.key; if (n) $('ask').querySelectorAll('[data-pick]')[n - 1]?.click(); return; }
  if (KEY[e.code]) { keys.add(KEY[e.code]); e.preventDefault(); }
  if (e.code === 'Space' && !e.repeat) { e.preventDefault(); [...$('moves').children].filter(b => !b.hidden && !b.disabled).at(-1)?.click(); }
  if (e.code === 'KeyF' && !e.repeat) { const b = [...$('moves').children].filter(b => !b.hidden && !b.disabled); if (b.length > 1) b[0].click(); }
  if (e.key === '+' || e.key === '=') setZoom(zoom / 1.2); if (e.key === '-') setZoom(zoom * 1.2);
});
addEventListener('keyup', e => keys.delete(KEY[e.code])); addEventListener('blur', () => { keys.clear(); fingers.clear(); letGo(); });
function size() { if (!gl || !cur) return; gl.setSize(innerWidth, innerHeight, false); cur.camera.aspect = innerWidth / innerHeight; cur.camera.updateProjectionMatrix(); }
addEventListener('resize', size);

/** A sign made of text that always faces the camera. */
export function label(text, { bg = '#2b1238', ink = '#fff', high = 14, icon } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 40px Rubik, sans-serif'; x.font = font;
  let name = text; while (name.length > 4 && x.measureText(name).width > 420) name = name.slice(0, -2).trimEnd() + '…';
  const w = c.width = Math.ceil(x.measureText(name).width + 44); c.height = 60; x.font = font; x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, 60, 30); x.fill(); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, w / 2, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.ratio = w / 60; s.high = high; s.renderOrder = 6; s.scale.set(high * s.ratio, high, 1); return s;
}

export async function play(def, town, { say, done }) {
  stop(); const mine = ++live; await Promise.all([document.fonts.load('700 40px Rubik'), document.fonts.load('400 40px Chango')]);
  if (!gl) { gl = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' }); let sharp = 2; try { sharp = +localStorage.getItem('sharpness') || 2; } catch {} gl.setPixelRatio(Math.min(sharp, devicePixelRatio)); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; }
  const look = { sky: '#bfe6f5', grass: '#97d269', light: 2.3, tint: '#fff0cf', ambient: 1.7, shirt: '#e5322d', ...def.look };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 20, 6000), light = sun(scene); scene.background = new THREE.Color(look.sky); scene.fog = new THREE.Fog(look.sky, 600, 1300);
  scene.children.find(o => o.isHemisphereLight).intensity = look.ambient; if (look.glow) scene.children.find(o => o.isHemisphereLight).color.set(look.glow); light.intensity = look.light; light.color.set(look.tint);
  light.castShadow = true; light.shadow.mapSize.set(2048, 2048); light.shadow.bias = -.0006; light.shadow.normalBias = .6;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: look.grass })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const dude = new Hero(look.shirt); scene.add(dude.root); if (look.hat) dude.head.add(HATS[look.hat]());
  const puffs = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial(), PUFFS); puffs.frustumCulled = false; puffs.setColorAt(0, new THREE.Color('#fff')); scene.add(puffs); let bits = [];
  const arrow = label('You', { bg: '#e5322d', high: 1 }); scene.add(arrow);

  const shops = new Map(), floats = [];
  function openShop(p, x, z) {
    if (shops.has(p.id) || g.locked) return; // streets reload as he roams; the restaurants a game is using must stay the same ones
    const free = (a, b) => ![...shops.values()].some(s => s.p.id !== p.id && Math.hypot(s.x - a, s.z - b) < 34), [ox, oz] = [x, z];
    for (let i = 0; i < 60 && !free(x, z); i++) { const turn = i * 2.4, out = 12 * Math.sqrt(i + 4); x = ox + Math.cos(turn) * out; z = oz + Math.sin(turn) * out; }
    const type = menuOf(p.menu).kind, color = COLORS[type] || '#3f5578', group = new THREE.Group();
    const slats = Array.from({ length: 6 }, (_, i) => [new THREE.BoxGeometry(2.4, .7, 5), i % 2 ? '#ffffff' : color, -6 + i * 2.4, 8, 7.5]);
    const hut = new THREE.Mesh(join([[new THREE.BoxGeometry(14, 10, 11), '#fff4e2', 0, 5], [new THREE.BoxGeometry(15.5, 1.8, 12.5), color, 0, 10.8], [new THREE.BoxGeometry(3.4, 6, .5), '#6b3f26', -3.4, 3, 5.7], [new THREE.BoxGeometry(5, 3.6, .5), '#7cc7ea', 2.8, 4.6, 5.7], ...slats]), new THREE.MeshLambertMaterial({ vertexColors: true })); hut.castShadow = true;
    const ring = new THREE.Mesh(new THREE.RingGeometry(16, 19.5, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.7;
    const top = new THREE.Mesh(food(type), MAT); top.scale.setScalar(1.15); top.position.y = 19; top.castShadow = true;
    const sign = label(p.name, { high: 1 }); group.add(hut, ring, top, sign); group.position.set(x, 0, z); scene.add(group);
    const s = { p, id: p.id, x, z, type, group, hut, ring, top, sign, items: menuOf(p.menu).items }; shops.set(p.id, s); g.game?.onShopReady?.(s);
  }

  const g = {
    THREE, scene, camera, dude, shops, town, look, light, pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, speed: 95, size: .1, bulk: .1, grip: 1, time: 0, paused: false, over: false, near: null, dots: () => [], zoomBy: 1, hop: 0, seat: null, target: null, still,
    get R() { return dude.R; }, get list() { return [...shops.values()].filter(s => !s.gone); }, get zoom() { return zoom; },
    /** Nearest first. */
    byDistance(from = g.pos) { return g.list.sort((a, b) => dist(a, from) - dist(b, from)); },
    food: (type, scale = 1) => { const m = new THREE.Mesh(food(type), MAT); m.scale.setScalar(scale); m.castShadow = true; return m; },
    ringAt(x, z, r, color) { const m = new THREE.Mesh(new THREE.RingGeometry(r * .8, r, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthTest: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 2, z); m.renderOrder = 3; scene.add(m); return m; },
    beam(x, z, color, r = 9) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 170, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .38, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.position.set(x, 85, z); m.renderOrder = 4; scene.add(m); return m; },
    burst(x, y, z, n, colors, force = 26, big = 1, spread = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = force * (.4 + Math.random()); bits.push({ x: x + (Math.random() - .5) * spread, y: y * (.4 + Math.random()), z: z + (Math.random() - .5) * spread, spin: Math.random() * 9, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: force * (.6 + Math.random()), s: (1 + Math.random() * 1.8) * big, t: .8 + Math.random() * .5 * big, c: new THREE.Color(colors[i % colors.length]) }); } bits = bits.slice(-PUFFS); },
    shake(n) { shake = Math.max(shake, n); },
    /** Text that pops up in the town and drifts away. */
    float(text, x, z, kind = '') { if (floats.some(f => f.d.textContent === text && f.t < 1.1)) return; const d = document.createElement('b'); d.className = 'float ' + kind; d.textContent = text; $('floats').append(d); floats.push({ d, x, z, t: 0, w: d.offsetWidth / 2 + 8 }); if (floats.length > 9) floats.shift().d.remove(); },
    toast(text, ms = 2600) { const t = $('toast'); t.textContent = text; t.hidden = false; clearTimeout(g.toasting); g.toasting = setTimeout(() => t.hidden = true, ms); },
    hud(rows, bar) { const html = rows.map(([n, v, c = '']) => `<div class="stat ${c}"><b>${esc(v)}</b><span>${esc(n)}</span></div>`).join('') + (bar ? `<div class="belly" style="--k:${clamp(bar[1], 0, 1).toFixed(3)};--c:${bar[2] || '#b4501f'}"><i></i><span>${esc(bar[0])}</span></div>` : ''); if (html !== g.was) { g.was = html; $('hud').innerHTML = html; } },
    side(html) { if (html !== g.sideWas) { g.sideWas = html; $('side').innerHTML = html; $('side').hidden = !html; } },
    button(text, fn, kind = '') { const b = document.createElement('button'); b.className = kind; b.textContent = text; b.onclick = () => { if (!g.paused && !g.over) fn(); }; $('moves').append(b); return { el: b, set(t, on = true, show = true) { if (b.textContent !== t) b.textContent = t; b.disabled = !on; b.hidden = !show; } }; },
    /** Stops time and offers a choice. `pick` gets the chosen index, or -1 for leaving. */
    ask({ title, note = '', options, leave }, pick) {
      g.paused = true; keys.clear(); letGo(); $('ask').innerHTML = `<div class="card"><h2>${esc(title)}</h2>${note ? `<p>${note}</p>` : ''}<div class="picks">${options.map((o, i) => `<button data-pick="${i}" ${o.off ? 'disabled' : ''}><b>${esc(o.name)}</b>${o.note ? `<span>${o.note}</span>` : ''}</button>`).join('')}</div>${leave ? `<button class="plain" data-pick="-1">${esc(leave)}</button>` : ''}</div>`;
      $('ask').hidden = false; $('ask').onclick = e => { const b = e.target.closest('[data-pick]'); if (!b) return; $('ask').hidden = true; g.paused = false; pick(+b.dataset.pick); };
    },
    dash(seconds, speed = 330) { const w = wish(), v = Math.hypot(g.vel.x, g.vel.z), dir = w.x || w.z ? Math.atan2(w.x, w.z) : v > 4 ? Math.atan2(g.vel.x, g.vel.z) : dude.facing; dash = { x: Math.sin(dir), z: Math.cos(dir), left: seconds, speed }; g.shake(4); sfx.whoosh(); },
    get dashing() { return !!dash; },
    /** A random spot on a street, `min` to `max` metres from `from`. */
    street(min, max, from = g.pos) {
      const tiles = [...world.tiles.values()].filter(t => t.roads.length); let last = null;
      for (let i = 0; i < 260 && tiles.length; i++) { const r = pick(pick(tiles).roads); if (r.half >= 9) continue; const j = 1 + Math.random() * (r.l.length - 1) | 0, u = Math.random(), a = r.l[j - 1], b = r.l[j], s = { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u }, d = dist(s, from); if (d < min || d > max) continue; last = s; if (!world.blocked(s.x, s.z)) return s; }
      const a = Math.random() * 7, d = (min + max) / 2; return last || { x: from.x + Math.cos(a) * d, z: from.z + Math.sin(a) * d };
    },
    remove(o) { o?.removeFromParent?.(); },
    end(r) { if (g.over) return; g.over = true; letGo(); keys.clear(); (r.lost ? sfx.bad : sfx.win)(); setTimeout(() => { if (mine === live) done(r); }, r.wait ?? 900); },
  };
  let dash = null, shake = 0, last = performance.now(), tick = 0, slow = 0, wet = false, side = 1, hugged = 0, cam = null;
  const world = g.world = new World(scene, town.at, town.places, openShop, p => COLORS[menuOf(p.menu).kind]);
  cur = g; g.game = {}; g.stop = () => { world.dispose(); floats.forEach(f => f.d.remove()); g.over = true; clearTimeout(g.toasting); scene.traverse(o => { if (o.isMesh && o.material !== MAT) o.material?.map?.dispose?.(); if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); } }); };
  say('Building your town...'); await world.update(0, 0); if (mine !== live) return;
  if (!world.tiles.get(world.home())) throw Error('no map');
  await Promise.race([world.queue, new Promise(r => setTimeout(r, 9000))]); if (mine !== live) return; // the streets next door too, so games can place things there
  Object.assign(g.pos, world.kerb()); world.clear(g.pos.x, g.pos.z, 14);
  // A quiet town gets a few food trucks, so there is always enough to play with.
  const TRUCKS = [['Taco Truck', 'mexican'], ['Pizza Truck', 'pizza'], ['Burger Truck', 'burger'], ['Wing Truck', 'chicken'], ['Noodle Truck', 'asian'], ['Curry Truck', 'indian'], ['Coffee Cart', 'coffee'], ['Ice Cream Truck', 'icecream'], ['Lunch Truck', 'chinese']].filter(t => menuOf(t[1]));
  for (let i = 0; g.list.filter(s => dist(s, g.pos) < 900).length < 9 && i < TRUCKS.length; i++) { const at = g.street(90, 650); openShop({ id: 'truck' + i, name: TRUCKS[i][0], menu: TRUCKS[i][1], guessed: true }, at.x, at.z); }
  $('moves').innerHTML = $('hud').innerHTML = $('side').innerHTML = $('floats').innerHTML = ''; $('side').hidden = $('ask').hidden = $('toast').hidden = true;
  g.bulk = g.size; g.game = def.start(g); g.bulk = g.size; dude.shape(g.bulk); size(); requestAnimationFrame(frame);
  if (debug) window.ten = g;

  function wish() {
    if (g.over) return { x: 0, z: 0 };
    if (g.auto) return g.auto;
    const x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), z = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
    if (x || z) { const d = Math.hypot(x, z); return { x: x / d, z: z / d }; }
    return stick.on ? { x: stick.dx, z: stick.dy } : { x: 0, z: 0 };
  }
  g.wish = wish;
  function step(dt) {
    g.time += dt; const { pos, vel, game } = g, R = dude.R, w = game.steer ? game.steer(wish(), dt) : wish(), top = g.speed * (wet && !g.floats ? .65 : 1);
    if (game.physics) game.physics(dt); else { const ease = 1 - Math.exp(-dt * g.grip * (w.x || w.z ? 7 : 4.5)); vel.x += (w.x * top - vel.x) * ease; vel.z += (w.z * top - vel.z) * ease; }
    if (dash) { dash.left -= dt; const a = Math.atan2(dash.x, dash.z), t = w.x || w.z ? Math.atan2(w.x, w.z) - a : 0, turn = a + clamp(Math.atan2(Math.sin(t), Math.cos(t)), -1, 1) * dt * 2.4; dash.x = Math.sin(turn); dash.z = Math.cos(turn); vel.x = dash.x * dash.speed; vel.z = dash.z * dash.speed; if (dash.left <= 0) dash = null; }
    const v = Math.hypot(vel.x, vel.z), hops = Math.max(1, Math.ceil(v * dt / (R * .7))), b = { x: pos.x, z: pos.z, nx: 0, nz: 0, crushed: [] }, up = g.flying || 0;
    if (up > 34) { b.x += vel.x * dt; b.z += vel.z * dt; } else for (let i = 0; i < hops; i++) { const s = world.bump(b.x + vel.x * dt / hops, b.z + vel.z * dt / hops, R * .85, false); Object.assign(b, s, { crushed: [...b.crushed, ...s.crushed] }); }
    const into = vel.x * b.nx + vel.z * b.nz;
    if (into < 0) { if (game.onWall) game.onWall(b, into); else { const pace = Math.max(v, top * Math.hypot(w.x, w.z)), along = vel.x * -b.nz + vel.z * b.nx, now = g.time; if (now - hugged > .25) { side = along < 0 ? -1 : 1; if (into < -35) { dude.wobble = .12; sfx.bonk(); } } hugged = now; vel.x = -b.nz * side * pace * .95; vel.z = b.nx * side * pace * .95; } }
    pos.x = b.x; pos.z = b.z; g.moved = v * dt;
    if (b.crushed.length) {
      g.shake(Math.min(6, 2 + b.crushed.length)); sfx.crush();
      for (const s of b.crushed.slice(0, 5)) { const [cx, cz] = middle(s), c = '#' + s.color.getHexString(); g.burst(cx, s.h * .7, cz, Math.min(18, 7 + s.size * .3), [c, '#8d8792', c, '#c9beb2'], 26, Math.min(3, 1 + s.size * .02), s.size * .9); }
      game.onCrush?.(b.crushed.map(s => ({ ...s, at: middle(s) })));
    }
    const hits = world.animate(dt, pos.x, pos.z, up > 12 ? -99 : R); if (hits) { sfx.bonk(); game.onCars?.(hits); }
    g.near = null; let d0 = 26 + R; for (const s of g.list) { const d = dist(s, pos); if (d < d0) { d0 = d; g.near = s; } }
    if (tick % 8 === 0) wet = world.swimming(pos.x, pos.z); g.wet = wet;
    game.update?.(dt);
  }
  const hopOver = () => { let r = 0; for (const s of shops.values()) if (s.group.visible && !s.gone) { const k = clamp((24 - dist(s, g.pos)) / 14, 0, 1); r = Math.max(r, k * k * (3 - 2 * k)); } return r * 11.7; };
  function frame(now) {
    if (mine !== live) return; requestAnimationFrame(frame);
    const real = (now - last) / 1000, dt = clamp(real, .001, .05); last = now; tick++;
    slow += real > .03 && real < .5 ? 1 : slow > 0 ? -.5 : 0; if (slow > 60) { slow = 0; if (light.castShadow) light.castShadow = false; else if (gl.getPixelRatio() > 1) try { localStorage.setItem('sharpness', Math.max(1, gl.getPixelRatio() - .5)); } catch {} } // no canvas resize mid-game, see app.js
    if (!g.paused && !g.over) for (let i = 0, n = debug && g.fast || 1; i < n && !g.over && !g.paused; i++) step(dt);
    const { pos, vel } = g; g.bulk += (g.size - g.bulk) * Math.min(1, dt * 5); dude.shape(Math.abs(g.size - g.bulk) < .002 ? g.size : g.bulk);
    if (tick % 30 === 0) world.update(pos.x, pos.z).catch(() => {});
    g.hop += (hopOver() - g.hop) * Math.min(1, dt * 18); const lift = g.hop + (g.flying || 0), moving = !g.paused && !g.over && Math.hypot(vel.x, vel.z) > 9;
    dude.root.position.set(pos.x, (wet ? -4 : 1) + lift, pos.z); dude.move(dt, moving ? vel.x : 0, moving ? vel.z : 0, moving); dude.chew(g.time < (g.chewing || 0) ? Math.abs(Math.sin(now / 55)) : 0);
    bits = bits.filter(p => (p.t -= dt) > 0); for (let i = 0; i < PUFFS; i++) { const p = bits[i]; T.scale.setScalar(p ? p.s * Math.min(1, p.t * 3) : 0); if (p) { p.vy -= 70 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(1, p.y + p.vy * dt); T.position.set(p.x, p.y, p.z); T.rotation.set(p.spin + p.t * 6, p.spin, p.t * 5); puffs.setColorAt(i, p.c); } T.updateMatrix(); puffs.setMatrixAt(i, T.matrix); } puffs.instanceMatrix.needsUpdate = puffs.instanceColor.needsUpdate = true;
    const wide = camera.aspect, want = (185 + dude.R * 7) * zoom * g.zoomBy, far = Math.max(want * 1.15, want / wide * (wide < 1 ? .92 : .6)) / (2 * Math.tan(21 * Math.PI / 180)), lead = g.seat || { x: vel.x * .2, z: vel.z * .2 }, aim = { x: pos.x + lead.x, z: pos.z + lead.z, far }, k = cam ? 1 - Math.exp(-dt * 6) : 1; cam ||= { ...aim }; for (const i in aim) cam[i] += (aim[i] - cam[i]) * k;
    shake *= Math.exp(-dt * 9); const j = still ? 0 : shake; camera.position.set(cam.x + Math.sin(now / 17) * j, cam.far * .76, cam.z + cam.far * .65 + Math.cos(now / 13) * j); camera.lookAt(cam.x, dude.mid, cam.z); camera.far = Math.max(6000, cam.far * 3); camera.near = Math.max(20, cam.far * .04); camera.updateProjectionMatrix(); g.far = cam.far;
    scene.fog.near = cam.far * 1.1 + 420; scene.fog.far = cam.far * 1.25 + 900; shade.value.set(pos.x, dude.mid + lift, pos.z, dude.R + 9);
    light.target.position.set(pos.x, 0, pos.z); light.position.set(pos.x - 270, 520, pos.z + 205); const span = Math.min(620, cam.far * .8), sc = light.shadow.camera; if (Math.abs(sc.right - span) > 12) { sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 20; sc.far = 1500; sc.updateProjectionMatrix(); }
    grass.position.set(pos.x, 0, pos.z); const tag = cam.far * .032; arrow.visible = g.time < 5 && !g.over; arrow.scale.set(tag * arrow.ratio, tag, 1); arrow.position.set(pos.x, dude.mid + dude.H + 12 + lift + tag, pos.z);
    for (const s of shops.values()) { const d = dist(s, pos); s.group.visible = !s.gone && d < 1300; if (!s.group.visible) continue; const high = cam.far * .028; s.sign.scale.set(high * s.sign.ratio, high, 1); s.sign.position.y = 34 + high; s.top.rotation.y = now / 900; s.ring.scale.setScalar(1 + Math.sin(now / 260) * .05); }
    if (tick % 6 === 1) tidy(); g.game.draw?.(dt, now);
    for (const f of [...floats]) { f.t += dt; V.set(f.x, 30 + dude.R * 2 + f.t * 26, f.z).project(camera); f.d.style.translate = `${clamp((V.x + 1) / 2 * innerWidth, f.w, innerWidth - f.w)}px ${(1 - V.y) / 2 * innerHeight}px`; f.d.style.opacity = clamp(2.6 - f.t * 2, 0, 1); if (f.t > 1.3) { f.d.remove(); floats.splice(floats.indexOf(f), 1); } }
    gl.render(scene, camera); if (tick % 6 === 0) { point(); radar(); }
  }
  /** Nearest names first; any that would overlap are hidden, the food on the roof still shows. */
  function tidy() {
    const W = innerWidth, H = innerHeight, taken = [], box = (x, y, z, w, h) => { V.set(x, y, z).project(camera); const a = (V.x + 1) / 2 * W, b = (1 - V.y) / 2 * H; return [a - w / 2, b - h / 2, a + w / 2, b + h / 2]; }, high = H * .037;
    V.set(g.pos.x + dude.R * 1.3, dude.mid, g.pos.z).project(camera); const edge = (V.x + 1) / 2 * W; V.set(g.pos.x, dude.mid, g.pos.z).project(camera); const r = edge - (V.x + 1) / 2 * W; taken.push(box(g.pos.x, dude.mid, g.pos.z, r * 2, r * 2.6)); for (const el of [$('hud'), $('side'), $('tools'), $('toast'), ...$('moves').children]) { const q = el.getBoundingClientRect(); if (q.width) taken.push([q.left, q.top, q.right, q.bottom]); }
    for (const s of g.byDistance().filter(s => s.group.visible)) { const b = box(s.x, s.sign.position.y, s.z, high * s.sign.ratio, high); s.sign.visible = (!g.hideNames || s === g.onlyName) && b[0] > 0 && b[2] < W && !taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]); if (s.sign.visible) taken.push(b); }
  }
  /** An arrow at the edge of the screen towards g.target, with the distance. */
  function point() {
    const el = $('point'), t = g.target; if (!t || g.over || g.paused) return el.hidden = true; V.set(t.x, 10, t.z).project(camera); const back = V.z > 1, sx = back ? -V.x : V.x, sy = back ? -V.y : V.y;
    if (!back && Math.abs(sx) < .86 && Math.abs(sy) < .72) return el.hidden = true; const a = Math.atan2(t.z - g.pos.z, t.x - g.pos.x), W = innerWidth, H = innerHeight, k = Math.min((W / 2 - 46) / Math.abs(Math.cos(a) || .001), (H / 2 - 190) / Math.abs(Math.sin(a) || .001));
    el.hidden = false; el.style.translate = `${W / 2 + Math.cos(a) * k}px ${H / 2 + Math.sin(a) * k}px`; el.firstElementChild.style.rotate = `${a}rad`; el.lastElementChild.textContent = `${Math.round(dist(t, g.pos) / 10) * 10} m`; el.style.setProperty('--c', t.color || '#d42a26');
  }
  function radar() {
    const c = $('radar'), w = c.clientWidth * 2; if (!w) return; if (c.width !== w) c.width = c.height = w; const { pos } = g, x = c.getContext('2d'), range = g.range || 620, k = w / 2 / range, at = (a, b) => [w / 2 + (a - pos.x) * k, w / 2 + (b - pos.z) * k];
    x.fillStyle = look.night ? '#2b2356' : '#8fce62'; x.fillRect(0, 0, w, w); x.lineCap = 'round';
    for (const t of world.tiles.values()) { x.fillStyle = '#3fa9e0'; for (const q of t.water || []) { x.beginPath(); q[0].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...at(...p))); x.fill(); } x.strokeStyle = look.night ? '#6a5bb0' : '#fff'; x.beginPath(); x.lineWidth = 5; for (const { l } of t.roads) l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...at(...p))); x.stroke(); }
    for (const d of g.dots()) { let [a, b] = at(d.x, d.z); const out = Math.max(Math.abs(a - w / 2), Math.abs(b - w / 2)) / (w / 2 - 12); if (out > 1) { if (!d.cling) continue; a = w / 2 + (a - w / 2) / out; b = w / 2 + (b - w / 2) / out; } x.fillStyle = d.color; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(a, b, d.r || 8, 0, 7); x.fill(); if (!d.bare) x.stroke(); }
    x.fillStyle = '#2b1238'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(w / 2, w / 2, 11, 0, 7); x.fill(); x.stroke();
  }
  return g;
}
export function stop() { live++; cur?.stop?.(); cur = null; $('point').hidden = $('toast').hidden = $('ask').hidden = $('stick').hidden = true; letGo(); }
const middle = s => { let x = 0, z = 0; for (const p of s.ring) { x += p[0]; z += p[1]; } return [x / s.ring.length, z / s.ring.length]; };
export const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 });

const hat = parts => new THREE.Mesh(join(parts), MAT), cyl = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 20);
const HATS = {
  cap: () => hat([[cyl(4.6, 5.5, 3), '#ffc21a', 0, 4.4, -.3], [new THREE.BoxGeometry(7, .7, 5), '#ffc21a', 0, 3.4, 5.6]]),
  crown: () => hat([[cyl(5, 4.6, 2.6), '#ffc21a', 0, 5.4], ...[0, 1, 2, 3, 4, 5].map(i => [new THREE.ConeGeometry(1.4, 3.4, 4), '#ffc21a', Math.cos(i * 1.047) * 4.1, 7.8, Math.sin(i * 1.047) * 4.1])]),
  detective: () => hat([[cyl(4.8, 5.6, 4), '#8a5a3a', 0, 5], [cyl(7.6, 8, .8), '#6b3f26', 0, 3.4], [cyl(5.7, 5.8, 1), '#2b1238', 0, 4]]),
  top: () => hat([[cyl(5, 4.7, 8), '#2b1238', 0, 7.6], [cyl(7.4, 7.4, .8), '#2b1238', 0, 3.8], [cyl(5.05, 5.05, 1.6), '#ffc21a', 0, 5]]),
  visor: () => hat([[cyl(5.6, 5.6, 1.6), '#ffffff', 0, 3], [new THREE.BoxGeometry(8, .6, 5), '#2f7a33', 0, 2.8, 5.8]]),
  helmet: () => hat([[new THREE.SphereGeometry(5.9, 20, 10, 0, 6.3, 0, 1.45), '#8d8792', 0, .8, -.4], [new THREE.ConeGeometry(1.2, 5, 8), '#d42a26', 0, 8.6]]),
  sweatband: () => hat([[cyl(5.55, 5.55, 1.8), '#ff5fa2', 0, 2.2]]),
  chef: () => hat([[cyl(4.8, 4.8, 3.4), '#ffffff', 0, 5], ...[0, 1, 2, 3, 4].map(i => [new THREE.SphereGeometry(2.9, 12, 8), '#ffffff', Math.cos(i * 1.257) * 2.7, 8, Math.sin(i * 1.257) * 2.7])]),
  goggles: () => hat([[new THREE.TorusGeometry(1.9, .55, 8, 18), '#2b1238', -2.1, 2.9, 4.6], [new THREE.TorusGeometry(1.9, .55, 8, 18), '#2b1238', 2.1, 2.9, 4.6], [cyl(5.6, 5.6, .9), '#2f8fd8', 0, 2.9]]),
  party: () => hat([[new THREE.ConeGeometry(4, 9, 18), '#2f8fd8', 0, 8.6], [new THREE.SphereGeometry(1.4, 10, 8), '#ffc21a', 0, 13.2]]),
};
