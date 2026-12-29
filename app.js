import * as THREE from './vendor/three.module.min.js';
import { menuOf } from './menus.js';
import { findTown, metersBetween } from './places.js';
import { RULES, MODES, newRun, dayOf, roam, broke, review, points, foodPoints, starMarks, stars, random, enter, order, checkIn, gained, speed, pace, capacity, history, madeIt, addDeals } from './game.js';
import { TIERS, POWERS, PERKS, powerOf, smash, collect, multiplier, ultra, ultraCost, canUltra } from './powers.js';
import { World, hero as shade, join } from './world.js';
import { Hero, Portrait, sun } from './hero.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const usd = n => (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(2);
const num = n => Math.round(n).toLocaleString('en-US');
const time = m => { m = Math.floor(m); return `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}${m < 720 ? 'am' : 'pm'}`; };
const miles = m => `${(m / 1609.34).toFixed(1)} mi`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const params = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MINUTES = 2; // game minutes per real second: a full day is about five minutes

const svg = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  burger: ['#d42a26', '<path d="M4 10a8 6 0 0 1 16 0zM4 14h16M5 18h14"/>'],
  pizza: ['#c2560c', '<path d="M4 6q8-4 16 0L12 21z"/><path d="M10 10h.1M14 11h.1M12 15h.1"/>'],
  taco: ['#8a6100', '<path d="M3 17a9 9 0 0 1 18 0z"/><path d="M7 8l1-2 2 1 2-2 2 2 2-1 1 2"/>'],
  chicken: ['#a3461f', '<path d="M9 15c-3-4 0-10 5-10s7 6 3 9c-2 2-5 3-8 1zM9 15l-4 4M4 18l2 2"/>'],
  sandwich: ['#2f7a33', '<path d="M3 9q9-6 18 0v2H3zM3 15h18v2q0 2-2 2H5q-2 0-2-2z"/>'],
  coffee: ['#6b3f26', '<path d="M5 9h12v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM17 10h2a2 2 0 0 1 0 5h-2M9 5V3M13 5V3"/>'],
  bowl: ['#7a2f8f', '<path d="M3 11h18a9 9 0 0 1-18 0zM10 8l5-5M14 8l5-4"/>'],
  icecream: ['#c02a6d', '<path d="M7 11a5 5 0 1 1 10 0zM7.5 11L12 21l4.500-10"/>'],
  plate: ['#3f5578', '<path d="M7 3v18M4 3v4a3 3 0 0 0 6 0V3M17 21V3q-3 3-3 9h3"/>'],
};
const X = svg('<path d="M5 5l14 14M19 5L5 19"/>');
const kind = p => ICON[menuOf(p.menu).kind];

/* ---- Sound: a few made-up noises, no files ---- */
let ac, muted = false; try { muted = localStorage.getItem('muted') === '1'; } catch {}
function noise(freq, to, len, type = 'triangle', vol = .18, wait = 0) {
  if (muted) return;
  try {
    ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait; o.type = type;
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch {}
}
const sfx = { coin: () => noise(990, 1320, .09, 'sine', .07), launch: () => { noise(90, 700, .5, 'sawtooth', .12); }, power: () => [440, 660, 880].forEach((f, i) => noise(f, f * 1.2, .12, 'triangle', .13, i * .07)), chomp: () => [0, .16, .32].forEach(w => noise(260, 90, .1, 'square', .07, w)), crush: () => noise(120, 38, .28, 'sawtooth', .16), bonk: () => noise(190, 70, .16), no: () => { noise(220, 200, .14, 'square', .06); noise(160, 140, .22, 'square', .06, .16); }, door: () => { noise(660, 660, .1, 'sine', .12); noise(880, 880, .16, 'sine', .12, .1); }, roll: () => [330, 440, 550, 660].forEach((f, i) => noise(f, f, .16, 'triangle', .14, i * .09)) };
const showMute = () => { $('mute').innerHTML = svg(muted ? '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>' : '<path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M20 6q4 6 0 12"/>'); $('mute').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off'); };
$('mute').onclick = () => { muted = !muted; try { localStorage.setItem('muted', muted ? '1' : '0'); } catch {} showMute(); }; showMute();

/* ---- The start screen ---- */
let portrait; try { portrait = new Portrait(); } catch {}
function pose(el, bulk, shrink) { if (!portrait) return; portrait.target = bulk; portrait.shrink = shrink; portrait.hide(); requestAnimationFrame(() => portrait.show(el, still)); }
pose($('toy'), .35, true);
$('toy').onclick = () => { if (portrait) portrait.target = Math.min(1.3, portrait.target + .22); sfx.chomp(); };
const say = t => $('status').textContent = t;
if (!portrait) say('This game needs 3D graphics, and this browser has them turned off.');
function lock(on) { for (const b of $('start').querySelectorAll('button:not(#toy), input')) b.disabled = on; }
const locate = opts => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok(p.coords), no, opts) : no(Error('none')));

$('here').onclick = async () => {
  lock(true); say('Finding you...');
  try { const c = await locate({ timeout: 15000, maximumAge: 300000 }); await begin(c.latitude, c.longitude); }
  catch (e) { lock(false); say(e.code === 1 ? 'Location is turned off for this page. Allow it in your browser settings, or type a city.' : 'Your phone could not find you. Type a city instead.'); }
};
$('cityForm').onsubmit = async e => {
  e.preventDefault();
  const q = $('city').value.trim(); if (!q) return $('city').focus();
  lock(true); say(`Looking up ${q}...`);
  let r;
  try { r = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q))).json(); }
  catch { lock(false); return say('The city lookup is not answering. Try again in a moment.'); }
  if (!r[0]) { lock(false); return say(`No place called "${q}" was found. Try adding the state.`); }
  begin(+r[0].lat, +r[0].lon);
};
const spot = params.get('at')?.split(',').map(Number); // ?at=39.768,-86.158 fills in a spot, for testing
if (spot?.length === 2 && spot.every(Number.isFinite)) $('here').onclick = () => { lock(true); begin(...spot); };

// His life so far: which day it is, stars won, and how big he has become. Kept on this phone.
const FRESH = () => ({ day: 1, stars: {}, size: 0, perks: {}, picked: {}, known: {} });
let career = FRESH(); try { career = { ...career, ...JSON.parse(localStorage.getItem('career')) }; } catch {}
const keep = () => { try { localStorage.setItem('career', JSON.stringify(career)); } catch {} };
const starCount = () => Object.values(career.stars).reduce((a, b) => a + b, 0);
function welcome() {
  const d = dayOf(career.day);
  $('today').innerHTML = `<b>Day ${d.n}: ${d.name}</b><span>${usd(d.money).replace('.00', '')}. ${d.brief}</span>`;
  $('again').hidden = career.day === 1; $('again').textContent = `Start over from day 1 (you have ${starCount()} stars)`;
}
$('again').onclick = () => { career = FRESH(); keep(); welcome(); };
welcome();

let town, home;
async function begin(lat, lon) {
  const at = { lat: +lat.toFixed(3), lon: +lon.toFixed(3) }; // about a block; the exact spot never leaves the phone
  say('Finding food near there...');
  let found;
  try { found = await findTown(at, r => say(`Not much close by. Looking ${Math.round(r / 1609)} miles out...`)); }
  catch { lock(false); return say('The restaurant lookup is busy. Wait a few seconds and try again.'); }
  if (!found.places.length) { lock(false); return say('No restaurants on the map around there. Try a bigger town.'); }
  home = found; await play(params.has('debug') && +params.get('day') || career.day);
}

/* ---- The 3D stage ---- */
let gl, scene, camera, light, world, dude, puffs, arrow, stage = 0;
function setup() {
  gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
  let sharp = 2; try { sharp = +localStorage.getItem('sharpness') || 2; } catch {} gl.setPixelRatio(Math.min(sharp, devicePixelRatio)); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe6f5'); scene.fog = new THREE.Fog('#bfe6f5', 600, 1300);
  camera = new THREE.PerspectiveCamera(42, 1, 20, 6000); light = sun(scene);
  light.castShadow = true; light.shadow.mapSize.set(2048, 2048); light.shadow.bias = -.0006; light.shadow.normalBias = .6;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshLambertMaterial({ color: '#97d269' })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; grass.name = 'grass'; scene.add(grass);
  dude = new Hero(); scene.add(dude.root);
  // An arrow over his head, so he is easy to find from high up.
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; x.lineJoin = 'round'; x.beginPath(); x.moveTo(22, 28); x.lineTo(106, 28); x.lineTo(64, 106); x.closePath(); x.lineWidth = 26; x.strokeStyle = '#fff'; x.stroke(); x.lineWidth = 10; x.strokeStyle = x.fillStyle = '#e5322d'; x.stroke(); x.fill();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; arrow = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false })); arrow.renderOrder = 9; scene.add(arrow);
  puffs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshLambertMaterial(), PUFFS); puffs.frustumCulled = false; puffs.list = []; scene.add(puffs);
  puffs.setColorAt(0, new THREE.Color('#ffffff'));
}
const PUFFS = 260;
function burst(x, y, z, n, colors, force = 26, big = 1, spread = 0) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = force * (.4 + Math.random()); puffs.list.push({ x: x + (Math.random() - .5) * spread, y: y * (.4 + Math.random()), z: z + (Math.random() - .5) * spread, spin: Math.random() * 9, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: force * (.6 + Math.random()), s: (1 + Math.random() * 1.8) * big, t: .8 + Math.random() * .5 * big, c: new THREE.Color(colors[i % colors.length]) }); }
  puffs.list = puffs.list.slice(-PUFFS);
}
/** Names go to the closest restaurants first; any that would overlap shrink to a badge, or step aside. */
const V3 = new THREE.Vector3();
function tidySigns() {
  const taken = [], W = innerWidth, H = innerHeight, fits = r => !taken.some(t => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]);
  // He comes first: no sign may cover him or his arrow.
  V3.set(pos.x, dude.mid + hop, pos.z).project(camera); const hx = (V3.x + 1) / 2 * W, hy = (1 - V3.y) / 2 * H; V3.set(pos.x + dude.R * 1.3, dude.mid + hop, pos.z).project(camera); const hr = Math.max(14, (V3.x + 1) / 2 * W - hx); taken.push([hx - hr, hy - hr - (arrow.visible ? H * .06 : 0), hx + hr, hy + hr]);
  for (const { s } of [...shops.values()].filter(s => s.real && s.group.visible).map(s => ({ s, d: Math.hypot(s.x - pos.x, s.z - pos.z) })).sort((a, b) => a.d - b.d)) {
    const at = y => { V3.set(s.x, y, s.z).project(camera); return [(V3.x + 1) / 2 * W, (1 - V3.y) / 2 * H]; };
    const [x, mid] = at(s.sign.position.y), high = Math.abs(at(s.sign.position.y + s.sign.scale.y / 2)[1] - mid) * 2.2, box = (w, top, bottom) => [x - w / 2 - 2, mid + high * top, x + w / 2 + 2, mid + high * bottom];
    const name = box(high * s.sign.wide, -.5, .5), badge = box(high * .6, -.5, .25);
    const inView = name[0] > 0 && name[2] < W; let use = null;
    if (inView && fits(name)) { use = s.sign.full; taken.push(name); } else if (fits(badge)) { use = s.sign.plain; taken.push(badge); }
    s.sign.visible = !!use; if (use) { s.sign.material = use; s.sign.ratio = use === s.sign.full ? s.sign.wide : 150 / 236; }
  }
}
const T3 = new THREE.Object3D();
function drawPuffs(dt) {
  puffs.list = puffs.list.filter(p => (p.t -= dt) > 0);
  for (let i = 0; i < PUFFS; i++) {
    const p = puffs.list[i]; T3.scale.setScalar(p ? p.s * Math.min(1, p.t * 3) : 0);
    if (p) { p.vy -= 70 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(1, p.y + p.vy * dt); T3.position.set(p.x, p.y, p.z); T3.rotation.set(p.spin + p.t * 6, p.spin, p.t * 5); puffs.setColorAt(i, p.c); }
    T3.updateMatrix(); puffs.setMatrixAt(i, T3.matrix);
  }
  puffs.instanceMatrix.needsUpdate = true; puffs.instanceColor.needsUpdate = true;
}

// A toy restaurant with a striped awning, a sign you can read from down the street, and a ring to roll into.
const shops = new Map();
function shopSign(p) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), [color, icon] = kind(p), font = '700 40px Rubik, sans-serif';
  x.font = font; let name = p.name; while (name.length > 4 && x.measureText(name).width > 400) name = name.slice(0, -2).trimEnd() + '…';
  const w = c.width = Math.ceil(Math.max(180, x.measureText(name).width + 44)); c.height = 236;
  const pill = (y, h, fill, text, ink, f) => { x.font = f; const tw = Math.min(w, x.measureText(text).width + 40); x.fillStyle = fill; x.beginPath(); x.roundRect((w - tw) / 2, y, tw, h, h / 2); x.fill(); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, y + h / 2 + 2); };
  x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, 104, 66, 0, 7); x.fill(); x.fillStyle = color; x.beginPath(); x.arc(w / 2, 104, 57, 0, 7); x.fill();
  x.save(); x.translate(w / 2 - 42, 62); x.scale(3.5, 3.5); x.strokeStyle = '#fff'; x.lineWidth = 2; x.lineCap = x.lineJoin = 'round'; for (const m of icon.matchAll(/ d="([^"]+)"/g)) x.stroke(new Path2D(m[1])); x.restore();
  pill(176, 56, '#2b1238', name, '#fff', font);
  if (p.deal) pill(8, 44, '#ffc21a', 'Deal', '#2b1238', '700 32px Rubik, sans-serif');
  const look = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false }); };
  const dot = document.createElement('canvas'); dot.width = 150; dot.height = 236; dot.getContext('2d').drawImage(c, w / 2 - 75, 0, 150, 172, 0, 0, 150, 172); // the badge alone, for when names would collide
  const s = new THREE.Sprite(look(c)); Object.assign(s, { full: s.material, plain: look(dot), wide: w / 236, ratio: w / 236, renderOrder: 5 }); return s;
}
function openShop(p, x, z) {
  // Neighbours in one strip mall land on the same bit of kerb: spread them out so each can be reached.
  const free = (a, b) => ![...shops.values()].some(s => s.real && s.p.id !== p.id && Math.hypot(s.x - a, s.z - b) < 27), [ox, oz] = [x, z];
  for (let i = 0; i < 60 && !free(x, z); i++) { const turn = i * 2.4, out = 12 * Math.sqrt(i + 4); x = ox + Math.cos(turn) * out; z = oz + Math.sin(turn) * out; }
  shops.get(p.id)?.group?.removeFromParent();
  const color = kind(p)[0], group = new THREE.Group(), slats = Array.from({ length: 6 }, (_, i) => [new THREE.BoxGeometry(2.4, .7, 5), i % 2 ? '#ffffff' : color, -6 + i * 2.4, 8, 7.5]);
  const hut = new THREE.Mesh(join([[new THREE.BoxGeometry(14, 10, 11), '#fff4e2', 0, 5], [new THREE.BoxGeometry(15.5, 1.8, 12.5), color, 0, 10.8], [new THREE.BoxGeometry(3.4, 6, .5), '#6b3f26', -3.4, 3, 5.7], [new THREE.BoxGeometry(5, 3.6, .5), '#7cc7ea', 2.8, 4.6, 5.7], ...slats]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  hut.castShadow = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(13.5, 16.5, 40), new THREE.MeshBasicMaterial({ color: p.deal ? '#ffc21a' : '#ffffff', transparent: true, opacity: .9 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.7;
  const sign = shopSign(p); sign.position.y = 27; group.add(hut, ring, sign); group.position.set(x, 0, z); scene.add(group);
  shops.set(p.id, { p, x, z, group, sign, ring, hut, real: true });
}

/* ---- A day ---- */
let day, run, best, bestP, pos, vel, armed, open, over, ending, stats, near = null, driven = false, seen = 0;
function askRobot() {
  best = null;
  bestP = new Promise((ok, no) => {
    const w = new Worker('robot.js', { type: 'module' });
    w.onmessage = e => { w.terminate(); ok(best = e.data.best); }; w.onerror = no; w.postMessage({ mode: day, town, perks: run.perks });
  });
  bestP.catch(() => {});
}
async function play(n) {
  const mine = ++stage; day = dayOf(n); town = addDeals(home, `${today()}#${n}`); run = newRun(day, town, { ...career.perks }); askRobot();
  say('Building your town...');
  try {
    if (!gl) setup();
    await document.fonts.load('600 44px Rubik');
    world?.dispose(); for (const s of shops.values()) s.group?.removeFromParent(); shops.clear();
    world = new World(scene, town.at, town.places, openShop, p => kind(p)[0]);
    for (const p of town.places) { const { x, z } = world.toXZ(p); shops.set(p.id, { p, x, z }); } // rough spots until their streets load
    await world.update(0, 0);
    if (!world.tiles.get(world.home())) throw Error('no map');
  } catch (e) { console.warn(e); lock(false); $('start').hidden = false; $('result').hidden = true; return say('The map would not load. Check your connection and try again.'); }
  if (mine !== stage) return;
  pos = world.kerb(); vel = { x: 0, z: 0 }; world.clear(pos.x, pos.z, 10);
  armed = open = near = null; over = ending = driven = false; stats = { flat: 0, cars: 0, meters: 0, best: 0 }; resetMoves();
  dude.shape(bulk()); dude.facing = 0; dude.tilt.quaternion.identity(); camera.ready = false;
  lock(false); say(''); portrait?.hide();
  $('start').hidden = $('result').hidden = $('sheet').hidden = $('stop').hidden = true; $('hud').hidden = $('tools').hidden = $('moves').hidden = false; $('goals').hidden = day.goal !== 'deal'; $('view').hidden = false; $('night').className = '';
  $('until').textContent = `Day ${n}, home by ${time(run.end).replace(':00', '')}`;
  toast(`${day.name}: ${day.brief}`, 5000); if (n === 1) { const m = mine; setTimeout(() => m === stage && !ending && !open && toast('Buildings drop coins. Hold Ultra to charge, aim, then let go.', 6000), 5600); } hud(); size(); last = performance.now(); requestAnimationFrame(frame);
}

/* ---- Steering and zoom ---- */
const keys = new Set(), fingers = new Map(), stick = { on: false };
let zoom = 1; try { zoom = +localStorage.getItem('zoom') || 1; } catch {}
function setZoom(z) { zoom = Math.max(.4, Math.min(2.3, z)); try { localStorage.setItem('zoom', zoom); } catch {} }
$('in').onclick = () => setZoom(zoom / 1.3); $('out').onclick = () => setZoom(zoom * 1.3);
$('view').addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .003)); }, { passive: false });
const KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' && open) return leaveShop();
  if (open || !$('start').hidden || !$('result').hidden) return;
  if (KEY[e.code]) { small(); keys.add(KEY[e.code]); e.preventDefault(); }
  if (e.code.startsWith('Shift') && !e.repeat) startCharge(); if (e.code === 'KeyF' && !e.repeat) bellyFlop();
  if ((e.code === 'Space' || e.code === 'Enter') && near) { e.preventDefault(); enterShop(near); }
  if (e.key === '+' || e.key === '=') setZoom(zoom / 1.2); if (e.key === '-') setZoom(zoom * 1.2);
});
addEventListener('keyup', e => { keys.delete(KEY[e.code]); if (e.code.startsWith('Shift')) launch(); }); addEventListener('blur', () => { keys.clear(); fingers.clear(); letGo(); });
const showStick = () => { $('stick').style.translate = `${stick.x}px ${stick.y}px`; $('stick').firstElementChild.style.translate = `${stick.dx * 40}px ${stick.dy * 40}px`; };
const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
let pinch = 0;
$('view').onpointerdown = e => {
  if (open) return; small(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); $('view').setPointerCapture(e.pointerId);
  if (fingers.size === 2) { letGo(); pinch = gap() * zoom; return; }
  if (fingers.size === 1) { Object.assign(stick, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); $('stick').hidden = false; showStick(); }
};
$('view').onpointermove = e => {
  if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) return setZoom(pinch / Math.max(20, gap()));
  if (!stick.on || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy) || 1, REACH = 44;
  if (d > REACH) { stick.x += dx / d * (d - REACH); stick.y += dy / d * (d - REACH); } // the pad trails the thumb, so turning back is instant
  const k = d < 5 ? 0 : Math.min(1, d / REACH); stick.dx = dx / d * k; stick.dy = dy / d * k; showStick();
};
const letGo = () => { stick.on = false; stick.dx = stick.dy = 0; $('stick').hidden = true; };
$('view').onpointerup = $('view').onpointercancel = e => { fingers.delete(e.pointerId); if (e.pointerId === stick.id || !fingers.size) letGo(); };
function wish() {
  if (ending) return { x: 0, z: 0 };
  let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), z = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
  if (x || z) { const d = Math.hypot(x, z); return { x: x / d, z: z / d }; }
  return stick.on ? { x: stick.dx, z: stick.dy } : { x: 0, z: 0 };
}
$('stop').onclick = () => near && !open && !ending && enterShop(near);

/* ---- Big moves: ultra roll, belly flop, food powers, coins and chains ---- */
let charge = null, dash = null, flop = null, flopReady = 0, power = null, chain = 0, chainEnd = 0, coins = [], coinMesh, aim, dodgedTower = false;
function resetMoves() {
  charge = dash = flop = power = null; flopReady = chain = chainEnd = 0; coins = []; dodgedTower = false; $('combo').hidden = $('power').hidden = true; $('ultra').classList.remove('charging');
  if (!coinMesh) {
    coinMesh = new THREE.InstancedMesh(join([[new THREE.CylinderGeometry(4.6, 4.6, 1.2, 20).rotateX(Math.PI / 2), '#6a5240'], [new THREE.CylinderGeometry(3.6, 3.6, 1.8, 20).rotateX(Math.PI / 2), '#ffffff']]), new THREE.MeshBasicMaterial({ vertexColors: true }), 240); coinMesh.frustumCulled = false; coinMesh.setColorAt(0, GOLD); scene.add(coinMesh);
    const shape = new THREE.Shape([[-.5, 0], [.5, 0], [.5, .72], [1.3, .72], [0, 1], [-1.3, .72], [-.5, .72]].map(p => new THREE.Vector2(...p))); aim = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#ffc21a', transparent: true, opacity: .85, depthTest: false, side: THREE.DoubleSide })); aim.renderOrder = 4; aim.rotation.order = 'YXZ'; aim.visible = false; scene.add(aim);
  }
}
const GOLD = new THREE.Color('#ffc21a'), SILVER = new THREE.Color('#e4e6ee');
const charged = now => Math.min(1, (now - charge.t) / 1500);
function startCharge() {
  if (open || ending || over || charge || dash || !run) return;
  if (!canUltra(run)) { sfx.no(); return toast('No fuel. Ultra rolls burn what he has eaten.'); }
  small(); const w = wish(); charge = { t: performance.now(), dir: w.x || w.z ? Math.atan2(w.x, w.z) : dude.facing }; $('ultra').classList.add('charging');
}
function launch() {
  if (!charge) return; const k = charged(performance.now()), dir = charge.dir; charge = null; $('ultra').classList.remove('charging');
  if (open || ending || over) return; const cost = ultraCost(run, k);
  run = ultra(run, k); dash = { x: Math.sin(dir), z: Math.cos(dir), left: .45 + 1.25 * k }; driven = false; armed = null; shake = 5; sfx.launch(); toast(cost ? `Ultra roll! It burned ${cost < 250 ? 'some' : 'a lot'} of lunch` : 'Ultra roll!', 1200);
}
$('ultra').onpointerdown = e => { e.preventDefault(); $('ultra').setPointerCapture(e.pointerId); startCharge(); if (charge) { charge.x = e.clientX; charge.y = e.clientY; } };
$('ultra').onpointermove = e => { if (charge?.x === undefined) return; const dx = e.clientX - charge.x, dy = e.clientY - charge.y; if (Math.hypot(dx, dy) > 14) charge.dir = Math.atan2(dx, dy); }; // drag from the button to aim with one thumb
$('ultra').onpointerup = launch; $('ultra').onpointercancel = () => { charge = null; $('ultra').classList.remove('charging'); };
$('ultra').onclick = e => { if (e.detail === 0) { startCharge(); setTimeout(launch, 700); } }; // keyboard or screen reader press
$('ultra').oncontextmenu = $('flop').oncontextmenu = e => e.preventDefault();
const flopWait = () => 11000 * .75 ** (run.perks.flop || 0);
function bellyFlop() { if (!run || run.tier < 2 || flop || open || ending || over || dash || performance.now() < flopReady) return; flop = { t: 0 }; driven = false; noise(200, 520, .35, 'triangle', .12); }
$('flop').onclick = bellyFlop;
/** Brings down everything in a circle except restaurants. */
function blast(r) {
  const down = []; for (const s of world.near('solids', pos.x, pos.z, r)) if (!s.down && !s.keep && s.ring.some(p => Math.hypot(p[0] - pos.x, p[1] - pos.z) < r)) { s.down = true; world.falling.push(s); down.push(s); }
  wreck(down); shake = 9; burst(pos.x, 3, pos.z, 40, ['#e6dccb', '#d5cabb', '#ffffff'], 60, 2.4, r * .5);
}
function wreck(list) {
  if (!list.length) return; const now = performance.now(), before = stats.flat, r = smash(run, list, now < chainEnd ? chain : 0); run = r.run; stats.flat += list.length;
  const was = multiplier(chain); chain = r.chain; chainEnd = now + 2300 + 900 * (run.perks.chain || 0); stats.best = Math.max(stats.best, chain);
  if (multiplier(chain) > 1) { const c = $('combo'); c.hidden = false; c.textContent = `${chain} in a row, x${multiplier(chain)}`; if (multiplier(chain) !== was) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); noise(400 + 90 * multiplier(chain), 700 + 90 * multiplier(chain), .14, 'triangle', .12); } }
  shake = Math.max(shake, Math.min(7, 2.5 + list.reduce((a, s) => a + s.size, 0) * .05)); if (now - (sfx.at || 0) > 90) { sfx.at = now; sfx.crush(); }
  list.slice(0, 7).forEach(s => {
    const [cx, cz] = middle(s), c = '#' + s.color.getHexString(), n = Math.min(26, 8 + s.size * .4), large = Math.min(3, 1 + s.size * .02);
    burst(cx, s.h * .7, cz, n, [c, '#8d8792', c, '#c9beb2'], 26, large, s.size * .9); burst(cx, 3, cz, n * .6, ['#e6dccb', '#d5cabb'], 20, large * 1.7, s.size);
  });
  for (const s of list) drop(...middle(s), smash({ ...run }, [s], 0).cash, s.size);
  if (r.tooBig && !dodgedTower) { dodgedTower = true; toast('Get fatter to shake more cash out of big buildings'); }
  else for (const m of [25, 50, 100, 200, 400]) if (before < m && stats.flat >= m) toast(`${stats.flat} buildings crushed`);
}
const middle = s => s.ring.reduce((a, p) => [a[0] + p[0] / s.ring.length, a[1] + p[1] / s.ring.length], [0, 0]);
function drop(x, z, cash, size) { // gold is a quarter, silver a nickel
  let left = Math.round(cash * 20); while (left > 0) { const worth = left >= 5 ? 5 : 1; left -= worth; const a = Math.random() * 7, d = 4 + Math.random() * Math.min(26, size * .6); coins.push({ x, z, tx: x + Math.cos(a) * d + vel.x * .9, tz: z + Math.sin(a) * d + vel.z * .9, /* thrown ahead, so he rolls into them */ cash: worth / 20, t: 0 }); }
  while (coins.length > 240) run = collect(run, coins.shift().cash); // never lose what was earned
}
function moveCoins(dt, now) {
  const R = dude.R, sticky = run.perks.magnet || 0, pull = (run.tier >= 1 ? 130 : 48) + 55 * sticky; let got = 0;
  coins = coins.filter(c => {
    c.t += dt; const k = Math.min(1, dt * 5); if (!c.fly) { c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k; }
    const d = Math.hypot(c.x - pos.x, c.z - pos.z); if (c.t > .35 && d < pull + R) c.fly = true;
    if (c.fly) { const step = Math.min(d, (170 + c.t * 160) * dt); c.x += (pos.x - c.x) / (d || 1) * step; c.z += (pos.z - c.z) / (d || 1) * step; }
    if (c.t > .3 && d < R + 9) { got += c.cash; return false; } return c.t < 25;
  });
  if (got && !ending) { run = collect(run, got); if (now - (sfx.coined || 0) > 60) { sfx.coined = now; sfx.coin(); } }
  for (let i = 0; i < 240; i++) { const c = coins[i]; T3.scale.setScalar(c ? c.t > 21 && Math.sin(now / 60) > 0 ? .4 : c.cash > .1 ? 1.9 : 1.5 : 0); if (c) { T3.position.set(c.x, 10 + Math.sin(now / 200 + i) + (c.fly ? 4 : 0), c.z); T3.rotation.set(0, now / 260 + i, 0); coinMesh.setColorAt(i, c.cash > .1 ? GOLD : SILVER); } T3.updateMatrix(); coinMesh.setMatrixAt(i, T3.matrix); }
  coinMesh.instanceMatrix.needsUpdate = coinMesh.instanceColor.needsUpdate = true;
}
let waiting = null; // the food's power kicks in when he leaves the table
function tastePower(item) { const p = powerOf(item); if (!p) return; waiting = p; if (!career.known[item]) { career.known[item] = p; keep(); } }
function startPower() {
  if (!waiting) return; const p = waiting, P = POWERS[p]; waiting = null; sfx.power(); toast(`${P.word}: ${P.does}`);
  if (!P.seconds) return setTimeout(() => { if (run && !open && !ending && !over) { noise(110, 55, .5, 'sawtooth', .2); blast(60 + dude.R * 1.6); } }, 450);
  power = { p, left: P.seconds, all: P.seconds };
}
function moves(dt, now) { // timers and buttons
  if (power && !open) { power.left -= dt; if (power.left <= 0) power = null; }
  $('power').hidden = !power; if (power) { $('power').firstElementChild.style.transform = `scaleX(${power.left / power.all})`; $('power').lastElementChild.textContent = POWERS[power.p].word; }
  if (open || power?.p === 'ice') chainEnd += dt * 1000; if (chain && now > chainEnd) { chain = 0; $('combo').hidden = true; }
  const u = $('ultra'), k = charge ? charged(now) : 0; u.lastElementChild.style.transform = `scaleY(${k})`; u.classList.toggle('empty', !canUltra(run)); const label = run.free ? `${run.free} free` : canUltra(run) ? 'burns food' : 'no fuel'; if (u.querySelector('small').textContent !== label) u.querySelector('small').textContent = label;
  $('flop').hidden = run.tier < 2; $('flop').lastElementChild.style.transform = `scaleY(${Math.max(0, Math.min(1, (flopReady - now) / flopWait()))})`;
  aim.visible = !!charge; if (charge) { const w = wish(); if (w.x || w.z) charge.dir = Math.atan2(w.x, w.z); const long = ULTRA * (.45 + 1.25 * k) * .5; aim.position.set(pos.x, 3, pos.z); aim.rotation.set(Math.PI / 2, charge.dir, 0); aim.scale.set(11 + dude.R * .6, long, 1); }
}
const ULTRA = 430; // metres a second

/* ---- Every frame ---- */
let last = 0, tick = 0, slow = 0, wet = false, shake = 0, over2 = 0, side = 1, hugged = 0, hop = 0;
const bulk = () => Math.min(2.4, career.size + gained(run) / RULES.ballAt * .9);
function size() { if (!gl) return; const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', size);

function frame(now) {
  if (over) return;
  const real = (now - last) / 1000, dt = Math.min(.05, Math.max(.001, real)); last = now; tick++;
  slow += real > .03 && real < .5 ? 1 : slow > 0 ? -.5 : 0; // a struggling phone gets a softer picture instead of a jerky one
  // No canvas resize mid-game: Playwright's Windows WebKit shows any resized canvas blank (even on a bare page; real iPhones unchecked). Shadows go now, sharpness next visit.
  if (slow > 60) { slow = 0; if (light.castShadow) light.castShadow = false; else if (gl.getPixelRatio() > 1) try { localStorage.setItem('sharpness', Math.max(1, gl.getPixelRatio() - .5)); } catch {} }

  const R = dude.R, reach = R * .85, top = speed(run) * MINUTES * pace(town) * (wet ? .6 : 1) * (power?.p === 'spicy' ? 1.6 : power?.p === 'ice' ? 1.3 : 1);
  if (!open) {
    // Quick to answer, a touch heavier as he grows. Letting go brakes.
    const w = charge ? { x: 0, z: 0 } : wish(), icy = power?.p === 'ice' ? .3 : 1, ease = 1 - Math.exp(-dt * icy * (w.x || w.z ? 8 - 2 * Math.min(1.5, dude.bulk) : 4.5));
    if (w.x || w.z) driven = true;
    vel.x += (w.x * top - vel.x) * ease; vel.z += (w.z * top - vel.z) * ease;
    if (dash) { // a little steering, over the top of anything that will not break
      dash.left -= dt; const a = Math.atan2(dash.x, dash.z), t = w.x || w.z ? Math.atan2(w.x, w.z) - a : 0, turn = a + Math.max(-1, Math.min(1, Math.atan2(Math.sin(t), Math.cos(t)))) * dt * 1.6; dash.x = Math.sin(turn); dash.z = Math.cos(turn);
      vel.x = dash.x * ULTRA; vel.z = dash.z * ULTRA; if (dash.left <= 0) { dash = null; vel.x *= .3; vel.z *= .3; }
    }
    if (flop) { flop.t += dt; if (flop.t > .85) { flop = null; flopReady = now + flopWait(); dude.wobble = .22; sfx.crush(); blast((85 + R * 2) * (1 + .3 * (run.perks.flop || 0))); } }
    const hops = dash ? Math.ceil(ULTRA * dt / 9) : 1, b = { x: pos.x, z: pos.z, nx: 0, nz: 0, crushed: [], over: 0 };
    for (let i = 0; i < hops; i++) { const s = world.bump(b.x + vel.x * dt / hops, b.z + vel.z * dt / hops, reach * (dash ? 1.4 : 1), dash || flop); Object.assign(b, s, { crushed: [...b.crushed, ...s.crushed], over: Math.max(b.over, s.over) }); }
    over2 = b.over;
    const into = vel.x * b.nx + vel.z * b.nz; if (into < 0) { // restaurants do not budge: he glances off and keeps his speed round the side
      const pace = Math.max(Math.hypot(vel.x, vel.z), top * Math.hypot(w.x, w.z)), along = vel.x * -b.nz + vel.z * b.nx; if (now - hugged > 250) { side = along < 0 ? -1 : 1; if (into < -30) { dude.wobble = .12; sfx.bonk(); } } hugged = now;
      vel.x = -b.nz * side * pace * .95; vel.z = b.nx * side * pace * .95;
    }
    wreck(b.crushed);
    const went = Math.hypot(b.x - pos.x, b.z - pos.z); stats.meters += went; pos = { x: b.x, z: b.z };
    if (!ending) { run = roam(run, went, dt * MINUTES * (power?.p === 'coffee' ? .3 : 1), town); if (run.clock >= run.end) endDay('It is late. Time to go home.'); }
    if (tick % 6 === 0) { wet = world.swimming(pos.x, pos.z); if (went > .3) burst(pos.x, 1, pos.z, 1, wet ? ['#d8f3ff'] : ['#e8dcc2'], 9); }
    if (armed) { const s = shops.get(armed); if (Math.hypot(s.x - pos.x, s.z - pos.z) > 30 + R) armed = null; }
    near = null; let d0 = 20 + R * 1.05;
    for (const s of shops.values()) { const d = Math.hypot(s.x - pos.x, s.z - pos.z); if (d < d0) { d0 = d; near = s; } }
    // Rolling past never stops him: he goes in when he slows down there, or when the button is pressed.
    if (near && driven && !ending && !charge && !dash && !flop && near.p.id !== armed && Math.hypot(vel.x, vel.z) < top * .3 && !(w.x || w.z)) enterShop(near);
  } else { vel.x *= Math.exp(-dt * 10); vel.z *= Math.exp(-dt * 10); }
  const offer = near && !open && !ending ? `Eat at ${near.p.name}` : ''; $('stop').hidden = !offer; if (offer && $('stop').textContent !== offer) $('stop').textContent = offer;

  const cars = world.animate(dt, pos.x, pos.z, flop ? -9 : reach); if (cars) { stats.cars += cars; run = { ...run, crushPoints: run.crushPoints + 10 * cars }; drop(pos.x, pos.z, .1 * cars, 20); sfx.bonk(); }
  moves(dt, now); moveCoins(dt, now);
  const goal = bulk(), next = dude.bulk + (goal - dude.bulk) * Math.min(1, dt * 5); dude.shape(Math.abs(goal - next) < .001 ? goal : next);
  dude.chew(performance.now() < seen ? Math.abs(Math.sin(now / 55)) : 0);
  // He bounds over the little restaurant huts instead of bumping into them.
  let roof = 0; for (const s of shops.values()) if (s.real) { const d = Math.hypot(s.x - pos.x, s.z - pos.z), k = Math.max(0, Math.min(1, (24 - d) / 14)); roof = Math.max(roof, k * k * (3 - 2 * k)); }
  hop += (Math.max(roof * 11.7, dash ? over2 : 0) - hop) * Math.min(1, dt * 18); const leap = flop ? Math.sin(Math.PI * Math.min(1, flop.t / .85)) * 85 : 0;
  dude.root.position.set(pos.x, (wet ? -4 : 1) + hop + leap, pos.z); dude.move(dt, open ? 0 : vel.x, open ? 0 : vel.z, !open && Math.hypot(vel.x, vel.z) > 9);
  drawPuffs(dt);

  const wide = camera.aspect, want = open || ending ? 90 + R * 3.2 : (250 + R * 6) * zoom * (dash || charge ? 1.45 : 1), far = Math.max(want * (open ? 1.5 : 1.15), want / wide * (wide < 1 ? .92 : .6)) / (2 * Math.tan(21 * Math.PI / 180));
  // With the menu open, slide him into the part of the screen it leaves free.
  const seat = open ? innerWidth < 800 ? { x: 0, z: far * .24 } : { x: -far * .24, z: 0 } : charge ? { x: Math.sin(charge.dir) * 70, z: Math.cos(charge.dir) * 70 } : { x: vel.x * (dash ? .06 : .2), z: vel.z * (dash ? .06 : .2) };
  const aim = { x: pos.x + seat.x, z: pos.z + seat.z, far }, k = camera.ready ? 1 - Math.exp(-dt * 7) : 1; camera.at ||= { ...aim }; for (const i in aim) camera.at[i] += (aim[i] - camera.at[i]) * k; camera.ready = true;
  shake *= Math.exp(-dt * 9); const j = still ? 0 : shake;
  camera.position.set(camera.at.x + Math.sin(now / 17) * j, camera.at.far * .76, camera.at.z + camera.at.far * .65 + Math.cos(now / 13) * j); camera.lookAt(camera.at.x, dude.mid + (open ? hop : 0), camera.at.z);
  scene.fog.near = camera.at.far * 1.1 + 420; scene.fog.far = camera.at.far * 1.25 + 900;
  const tag = camera.at.far * .055; arrow.visible = !open && !ending && camera.at.far > R * 28; arrow.scale.setScalar(tag); arrow.position.set(pos.x, dude.mid + dude.H + 12 + hop + tag * (.6 + Math.sin(now / 220) * .08), pos.z);
  shade.value.set(pos.x, dude.mid + hop, pos.z, R + 9);
  light.target.position.set(pos.x, 0, pos.z); light.position.set(pos.x - 270, 520, pos.z + 205);
  const span = Math.min(620, camera.at.far * .8), s = light.shadow.camera; if (Math.abs(s.right - span) > 12) { s.left = s.bottom = -span; s.right = s.top = span; s.near = 20; s.far = 1500; s.updateProjectionMatrix(); }
  scene.getObjectByName('grass').position.set(pos.x, 0, pos.z);
  for (const s of shops.values()) if (s.real) {
    const d = Math.hypot(s.x - pos.x, s.z - pos.z); s.group.visible = d < 1100; if (!s.group.visible) continue;
    const high = camera.at.far * (s.p.id === open ? .001 : d > 420 ? .05 : .075); s.sign.scale.set(high * s.sign.ratio, high, 1); s.sign.position.y = 15 + high * .5; s.ring.scale.setScalar(1 + Math.sin(now / 260) * .05);
  }
  gl.render(scene, camera);
  if (tick % 5 === 0) { hud(); radar(); }
  if (tick % 12 === 1) tidySigns();
  if (tick % (dash ? 12 : 45) === 0) world.update(pos.x, pos.z);
  requestAnimationFrame(frame);
}

/* ---- The little map ---- */
let zoomed = false;
$('radar').onclick = () => { zoomed = !zoomed; $('radar').classList.toggle('big', zoomed); radar(); };
function small() { if (zoomed) $('radar').onclick(); } // the big map folds away as soon as he moves
function radar() {
  const c = $('radar').firstElementChild, w = c.clientWidth * 2; if (!w) return; if (c.width !== w) c.width = c.height = w;
  const x = c.getContext('2d'), range = zoomed ? 1500 : 520, k = w / 2 / range, at = (a, b) => [w / 2 + (a - pos.x) * k, w / 2 + (b - pos.z) * k];
  x.fillStyle = '#8fce62'; x.fillRect(0, 0, w, w); x.lineCap = 'round';
  for (const t of world.tiles.values()) {
    x.fillStyle = '#3fa9e0'; for (const q of t.water || []) { x.beginPath(); q[0].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...at(...p))); x.fill(); }
    x.strokeStyle = '#fff'; x.beginPath(); x.lineWidth = zoomed ? 3 : 5;
    for (const { l } of t.roads) l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...at(...p))); x.stroke();
  }
  const far = [...shops.values()].map(s => ({ s, d: Math.hypot(s.x - pos.x, s.z - pos.z) })).sort((a, b) => b.d - a.d), edge = w / 2 - 12;
  far.forEach(({ s, d }, i) => {
    let [a, b] = at(s.x, s.z); const out = Math.max(Math.abs(a - w / 2), Math.abs(b - w / 2)) / edge; if (out > 1) { if (far.length - i > 8) return; a = w / 2 + (a - w / 2) / out; b = w / 2 + (b - w / 2) / out; } // the closest few cling to the edge
    x.fillStyle = s.p.deal ? '#ffc21a' : kind(s.p)[0]; x.strokeStyle = s.p.deal ? '#2b1238' : '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(a, b, out > 1 ? 6 : 9, 0, 7); x.fill(); x.stroke();
  });
  x.fillStyle = '#2b1238'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(w / 2, w / 2, 11, 0, 7); x.fill(); x.stroke();
}

/* ---- Bars, messages, menus ---- */
const bar = (id, k, text) => { const b = $(id); b.firstElementChild.style.transform = `scaleX(${Math.min(1, k)})`; b.setAttribute('aria-valuenow', Math.round(Math.min(1, k) * 100)); if (b.lastElementChild.textContent !== text) b.lastElementChild.textContent = text; };
function hud() {
  $('money').textContent = usd(run.money); $('clock').textContent = time(run.clock); $('score').textContent = num(run.crushPoints + run.bonus);
  ['main', 'side', 'drink'].forEach((c, i) => $('meal').children[i].classList.toggle('got', !!run.courses[c])); $('meal').setAttribute('aria-label', `Full meal so far: ${Object.keys(run.courses).join(', ') || 'nothing'}`);
  const full = run.stomach / capacity(run); bar('belly', full, full < .02 ? 'Stomach empty' : full > .85 ? 'Stomach stuffed' : 'Stomach');
  if (run.mode === 'deal') { bar('food', run.eaten / MODES.deal.cal, 'Food'); bar('protein', run.protein / MODES.deal.protein, 'Protein'); }
}
let toastT; function toast(t, ms = 2200) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, ms); }

function enterShop(s) { charge = null; $('ultra').classList.remove('charging'); $('moves').hidden = true; driven = false; fingers.clear(); armed = open = s.p.id; run = enter(run, s.p); letGo(); keys.clear(); sfx.door(); $('toast').hidden = true; menu(s.p); }
function leaveShop() { open = null; $('sheet').hidden = true; $('moves').hidden = false; startPower(); }
function menu(p, word = '') {
  const items = menuOf(p.menu).items;
  $('sheet').hidden = false;
  $('sheet').innerHTML = `<div class="head"><div><h2>${esc(p.name)}</h2><p class="note" role="status">${word || (p.guessed ? 'No menu on file, so this is a guess' : day.goal === 'protein' ? 'What has the most protein?' : 'What looks filling?')}</p></div><button class="x" data-do="close" aria-label="Leave">${X}</button></div>
    ${p.deal ? `<p class="dealline">${esc(p.deal.text)}</p>` : ''}
    <div class="menu">${items.map((it, i) => `<button class="dish" data-eat="${i}">${esc(it.name)}${run.counts[it.name] ? `<span>${run.counts[it.name] > 1 ? `Had ${run.counts[it.name]}, getting bored of it` : 'Had one'}</span>` : ''}${career.known[it.name] ? `<span class="known">${POWERS[career.known[it.name]].word}</span>` : ''}</button>`).join('')}</div>
    <div class="row"><button class="go" data-do="close">Leave</button>${run.counts['here ' + p.id] ? '' : `<button class="quiet" data-do="checkin">I'm really here</button>`}</div>`;
}
const NO = { money: 'Card declined. That costs more than he has. Crush things for coins.', again: 'He already had that today and refuses to repeat it.', full: 'No room. Go and crush some buildings to work it off.', time: 'The kitchen is closing.' };
$('sheet').onclick = async e => {
  const b = e.target.closest('button'); if (!b || b.disabled || !open) return;
  const p = shops.get(open).p;
  if (b.dataset.do === 'close') return leaveShop();
  if (b.dataset.eat) {
    const item = menuOf(p.menu).items[b.dataset.eat], top = $('sheet').scrollTop, r = order(run, p, item, town);
    if (r.no) { sfx.no(); menu(p, NO[r.no]); }
    else {
      const was = run; run = r.run; seen = performance.now() + 900; dude.wobble = .13; sfx.chomp(); burst(pos.x, dude.mid + dude.H + hop, pos.z, 9, ['#ffc21a', '#c2560c', '#fff4e2', '#d42a26'], 20); hud(); tastePower(item.name);
      let word = `He ate the ${esc(item.name)}`;
      if (run.meals > was.meals) { word = 'A full meal! 1,000 bonus points'; sfx.roll(); }
      else if (run.tier > was.tier) { word = `He is ${TIERS[run.tier].name.toLowerCase()} now! ${TIERS[run.tier].gift}`; sfx.roll(); }
      else if (madeIt(run) && !madeIt(was)) { word = 'Fed for the day! Everything from here is crushing for points'; sfx.roll(); }
      else if (broke(run, town)) word += '. That is all the money. Crush things for coins, or end the day';
      menu(p, word);
    }
    $('sheet').scrollTop = top; $('sheet').querySelector(`[data-eat="${b.dataset.eat}"]`)?.focus({ preventScroll: true });
  }
  if (b.dataset.do === 'checkin') {
    b.disabled = true; b.textContent = 'Checking...'; let word = 'Could not get your location.';
    try {
      const c = await locate({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }), away = metersBetween({ lat: c.latitude, lon: c.longitude }, p);
      if (away <= 120 + Math.min(80, c.accuracy)) { run = checkIn(run, p); word = run.mode === 'deal' ? 'You really came! $2 off your bill.' : 'You really came! Here is $2.'; hud(); }
      else word = `You are ${miles(away)} away from the real one.`;
    } catch {}
    if (open === p.id) menu(p, word);
  }
};
$('done').onclick = () => run && !over && endDay('Early night.');

/* ---- Night, then the morning after, where the secrets come out ---- */
function endDay(why) {
  if (ending || over) return; ending = true; open = null; near = null; letGo(); fingers.clear(); keys.clear();
  charge = dash = null; for (const id of ['sheet', 'hud', 'tools', 'stop', 'moves', 'combo', 'power']) $(id).hidden = true; toast(why, 2300);
  if (!still) $('night').className = 'fall'; const mine = stage; setTimeout(() => mine === stage && morning(), still ? 900 : 2100);
}
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.700.8-5 4.600 1.300 6.600L12 17.300l-5.900 3.300 1.300-6.600-5-4.600 6.700-.8z"/></svg>';
const food = e => day.goal === 'huge' ? `${num(e.cal)} calories` : day.goal === 'protein' ? `${num(e.protein)}g protein` : `${num(e.cal)} calories, ${num(e.protein)}g protein`;
/** Three perks to choose from, the same ones if the page is reloaded. */
function perkOffers(n) { const r = random(`perk${n}`), all = Object.keys(PERKS), out = []; while (out.length < 3) out.push(...all.splice(Math.floor(r() * all.length), 1)); return out; }
async function morning() {
  over = true; const r = $('result'), ended = run, mine = stage, n = day.n, next = dayOf(n + 1);
  const amount = day.goal === 'huge' ? `${num(gained(ended))} calories` : day.goal === 'protein' ? `${num(ended.protein)}g of protein` : madeIt(ended) ? `Fed for ${usd(ended.spent)}` : 'Still hungry';
  let bot = null; try { bot = await Promise.race([bestP, new Promise((_, no) => setTimeout(no, 6000))]); } catch {}
  if (mine !== stage) return;
  const total = points(ended), marks = bot ? starMarks(bot) : [], got = bot ? stars(total, bot) : 0, rows = bot ? review(ended, town, bot) : history(ended).filter(e => e.type === 'eat'), worst = rows.filter(e => e.instead).sort((a, b) => b.price - a.price)[0];
  const first = career.stars[n] === undefined, grew = bulk();
  career.stars[n] = Math.max(got, career.stars[n] || 0);
  if (first) { career.day = Math.max(career.day, n + 1); career.size = Math.min(1.5, career.size + (grew - career.size) * .22); } // some of every feast stays on
  keep();
  const offers = first || !career.picked[n] ? perkOffers(n) : []; let pick = null;
  const verdict = !bot ? 'Nobody kept score last night, so there is nothing to compare with.' : day.goal === 'deal' && !madeIt(ended) ? 'He never got a full day of food and protein.' : got === 3 ? 'All three stars. What a day.' : `${num(marks[got] - total)} more points for ${got ? 'the next' : 'the first'} star.`;
  const plan = bot ? history(bot).filter(e => e.type === 'eat') : [];
  $('toast').hidden = true; $('view').hidden = true; $('night').className = ''; r.hidden = false; r.scrollTop = 0;
  r.innerHTML = `<div><h2>The morning after day ${n}</h2><div class="big"></div>
    <p class="stars" role="img" aria-label="${got} of 3 stars">${[0, 1, 2].map(i => `<i class="${i < got ? 'won' : ''}" style="--i:${i}">${STAR}</i>`).join('')}</p>
    <p class="amount">${num(total)} points</p><p class="verdict">${verdict}</p>
    <div class="total"><div><span>${amount}</span><span>${num(foodPoints(ended))}</span></div><div><span>Crushing, best chain ${stats.best}</span><span>${num(ended.crushPoints)}</span></div><div><span>${ended.meals ? `${ended.meals} full meal${ended.meals > 1 ? 's' : ''}` : 'Full meals: a main, side and drink from three places'}</span><span>${num(ended.bonus)}</span></div></div>
    <section class="tomorrow"><h3>Day ${n + 1}: ${next.name}</h3><p>${usd(next.money).replace('.00', '')}. ${next.brief}</p>${offers.length ? `<p><b>Pick a perk to keep</b></p><div class="perks">${offers.map(k => `<button data-perk="${k}" aria-pressed="false"><b>${PERKS[k][0]}</b>${PERKS[k][1]}</button>`).join('')}</div>` : ''}<button class="go" data-r="next" ${offers.length ? 'disabled' : ''}>${offers.length ? 'Pick a perk first' : `Start day ${n + 1}`}</button></section>
    ${worst ? `<h3>Biggest mistake</h3><p class="oops">You paid ${usd(worst.price)} for the ${esc(worst.item)}. ${usd(worst.instead.price)} at ${esc(worst.instead.place)} would have got you the <b>${esc(worst.instead.item)}</b>.</p>` : rows.length && bot ? '<h3>No bad buys</h3><p class="oops">Every single thing was good value. Now find more of it.</p>' : ''}
    <h3>What you picked</h3><ol>${rows.map(e => `<li><div><b>${esc(e.item)}</b><small>${esc(e.place)}. ${food(e)} for ${usd(e.price)}</small>${e.instead ? `<p class="swap">Should have been: <b>${esc(e.instead.item)}</b> at ${esc(e.instead.place)}, ${food(e.instead)} for ${usd(e.instead.price)}${e.instead.deal ? ' on a deal' : ''}</p>` : bot ? '<p class="nice">Good pick</p>' : ''}</div></li>`).join('') || '<li>Nothing at all</li>'}</ol>
    ${plan.length ? `<details><summary><b>The best day possible</b></summary><p class="note">${day.goal === 'huge' ? num(gained(bot)) + ' calories' : day.goal === 'protein' ? num(bot.protein) + 'g of protein' : 'A full day of food'} for ${usd(bot.spent)}</p><ol>${plan.map(e => `<li><div><b>${esc(e.item)}</b><small>${esc(e.place)}. ${food(e)} for ${usd(e.price)}${e.deal ? ' on a deal' : ''}</small></div></li>`).join('')}</ol></details>` : ''}
    <p class="note">He rolled ${miles(stats.meters)}, crushed ${stats.flat} building${stats.flat === 1 ? '' : 's'} and flattened ${stats.cars} car${stats.cars === 1 ? '' : 's'}. He found ${usd(ended.earned)} in coins. ${starCount()} star${starCount() === 1 ? '' : 's'} so far.</p>
    <div class="row"><button class="quiet" data-r="retry">Replay day ${n}</button><button class="quiet" data-r="share">Share</button><button class="quiet" data-r="town">Change town</button></div></div>`;
  pose(r.querySelector('.big'), grew, false);
  for (let i = 0; i < got; i++) noise([523, 659, 784][i], [523, 659, 784][i], .22, 'triangle', .14, .35 + i * .22);
  r.onclick = async e => {
    const b = e.target.closest('button'), act = b?.dataset.r;
    if (b?.dataset.perk) { pick = b.dataset.perk; for (const x of r.querySelectorAll('[data-perk]')) x.setAttribute('aria-pressed', x === b); const go = r.querySelector('[data-r=next]'); go.disabled = false; go.textContent = `Start day ${n + 1}`; sfx.coin(); }
    if (act === 'next') { if (pick && !career.picked[n]) { career.picked[n] = pick; career.perks[pick] = (career.perks[pick] || 0) + 1; keep(); } b.disabled = true; b.textContent = 'Waking up...'; play(n + 1); }
    if (act === 'retry') { b.disabled = true; b.textContent = 'Going back...'; play(n); }
    if (act === 'town') { stage++; r.hidden = true; $('start').hidden = false; welcome(); pose($('toy'), .35, true); }
    if (act === 'share') {
      const text = `Roly Poly day ${n}, ${day.name}: ${num(total)} points, ${got} of 3 stars.`, url = location.origin + location.pathname;
      try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'Copied'; } } catch {}
    }
  };
}

if (params.has('debug')) window.roly = { get run() { return run; }, get pos() { return pos; }, get town() { return town; }, get best() { return best; }, get open() { return open; }, get fps() { return tick; }, shops, get stats() { return stats; }, get zoom() { return zoom; }, get coins() { return coins.length; }, coinInfo() { const a = coins.slice(0, 6).map(c => { const v = new THREE.Vector3(c.x, 10, c.z).project(camera); return { away: Math.round(Math.hypot(c.x - pos.x, c.z - pos.z)), t: +c.t.toFixed(2), cash: c.cash, sx: +((v.x + 1) / 2).toFixed(2), sy: +((1 - v.y) / 2).toFixed(2) }; }); return { inScene: coinMesh.parent === scene, visible: coinMesh.visible, count: coinMesh.count, a }; }, get perks() { return career.perks; }, get power() { return power?.p; }, get flopping() { return !!flop; }, get tuck() { return dude.tuck; }, get size0() { return career.size; }, walls: () => [...world.near('solids', pos.x, pos.z, 30)].filter(s => s.keep).map(s => s.ring.map(p => [Math.round(p[0] - pos.x), Math.round(p[1] - pos.z)]).slice(0, 8)), kept: () => { let up = 0, down = 0; for (const t of world.tiles.values()) for (const l of t.solids.values()) for (const s of l) if (s.keep) s.down ? down++ : up++; return { up, down }; }, info: () => gl.info.render,
  go(id) { const s = shops.get(id); if (open) leaveShop(); pos = { x: s.x, z: s.z }; vel = { x: 0, z: 0 }; armed = null; driven = true; }, feed(n) { run = { ...run, eaten: run.eaten + n, tier: Math.max(run.tier, TIERS.findLastIndex(t => run.eaten + n >= t.at)) }; }, size(n) { career.size = n; }, rich() { run = { ...run, money: 50 }; }, digest(clock) { run = { ...run, stomach: 0, clock }; } };
