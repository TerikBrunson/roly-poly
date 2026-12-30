import { play, stop, getTown, store, sound, params, debug, esc, THREE, MAT } from './engine.js';
import { food } from './models.js';
import bag from './games/bag.js';
import royale from './games/royale.js';
import snowball from './games/snowball.js';
import night from './games/night.js';
import salad from './games/salad.js';
import golf from './games/golf.js';
import craving from './games/craving.js';
import tycoon from './games/tycoon.js';
import flood from './games/flood.js';
import bite from './games/bite.js';

const GAMES = [bag, royale, snowball, night, salad, golf, craving, tycoon, flood, bite], $ = id => document.getElementById(id), svg = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const RATE = [['keep', 'Keep it', '<path d="M4 13l5 5L20 6"/>'], ['maybe', 'Maybe', '<path d="M4 12h16"/>'], ['drop', 'Bin it', '<path d="M6 6l12 12M18 6L6 18"/>']];
const say = t => $('status').textContent = t;
let spot = store.get('spot'), town = null, busy = false, playing = null;

/* ---- Pictures of the toy food for the menu, drawn once ---- */
const art = {};
try {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(200, 200); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 400); scene.add(new THREE.HemisphereLight('#fff', '#a58fc4', 2.2)); const l = new THREE.DirectionalLight('#fff', 2.2); l.position.set(-3, 6, 5); scene.add(l);
  for (const g of GAMES) { const m = new THREE.Mesh(food(g.icon), MAT), box = new THREE.Box3().setFromObject(m), mid = box.getCenter(new THREE.Vector3()), big = box.getSize(new THREE.Vector3()).length(); m.rotation.y = -.45; scene.add(m); cam.position.set(mid.x, mid.y + big * .7, mid.z + big * 1.75); cam.lookAt(mid); r.render(scene, cam); art[g.id] = r.domElement.toDataURL(); scene.remove(m); }
  r.dispose(); r.forceContextLoss();
} catch (e) { console.warn(e); say('These games need 3D graphics, and this browser has them turned off.'); }

const best = g => { const b = store.get('best:' + g.id); return b == null ? '' : `Best: ${g.unit(b)}`; };
const rated = g => RATE.find(r => r[0] === store.get('rate:' + g.id));
function list() {
  $('games').innerHTML = GAMES.map((g, i) => { const r = rated(g); return `<li><button data-game="${i}" style="--c:${g.color};--ink:${g.ink}">${art[g.id] ? `<img src="${art[g.id]}" alt="" width="92" height="92">` : ''}<span><strong>${g.name}</strong><em>${g.tag}</em>${best(g) || r ? `<small>${[best(g), r && r[1]].filter(Boolean).join(' · ')}</small>` : ''}</span></button></li>`; }).join('');
  $('copy').hidden = !GAMES.some(rated); $('here').textContent = spot ? 'Use where I am now' : 'Use where I am'; if (spot && !$('status').textContent) say(`Playing in ${spot.name || 'your town'}`);
}
function screen(name) { $('menu').hidden = name !== 'menu'; $('brief').hidden = name !== 'brief'; $('play').hidden = $('view').hidden = name !== 'play'; if (name !== 'play') { $('floats').innerHTML = ''; $('toast').hidden = true; } }
function menu() { stop(); playing = null; screen('menu'); list(); }
const setSpot = s => { spot = s; town = null; store.set('spot', s); say(`Playing in ${s.name || 'your town'}`); };

$('games').onclick = e => { const b = e.target.closest('[data-game]'); if (b) brief(+b.dataset.game); };
function brief(i, note = '') {
  const g = GAMES[i]; stop(); screen('brief'); const el = $('brief'); el.style.setProperty('--c', g.color); el.style.setProperty('--ink', g.ink);
  el.innerHTML = `<div>${art[g.id] ? `<img src="${art[g.id]}" alt="" width="150" height="150">` : ''}<h2>${g.name}</h2><ul>${g.how.map(h => `<li>${h}</li>`).join('')}</ul><p id="wait" role="status">${note}</p><button class="go" data-do="play">Play</button><button class="plain" data-do="menu">All ten games</button></div>`; el.scrollTop = 0;
  el.onclick = e => { const d = e.target.closest('[data-do]')?.dataset.do; if (d === 'menu') menu(); if (d === 'play') begin(i); };
}
const locate = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok(p.coords), no, { timeout: 15000, maximumAge: 300000 }) : no(Error('none')));
async function whereAmI() { const c = await locate(); setSpot({ lat: +c.latitude.toFixed(3), lon: +c.longitude.toFixed(3) }); }
const lost = e => e.code === 1 ? 'Location is turned off for this page. Allow it in your browser settings, or type a city on the list page.' : 'Your phone could not find you. Type a city on the list page.';
async function begin(i) {
  if (busy) return; busy = true; const g = GAMES[i], tell = t => { const w = $('wait'); if (w) w.textContent = t; }, go = $('brief').querySelector('.go'); if (go) go.disabled = true;
  try {
    if (!spot) { tell('Finding you...'); try { await whereAmI(); } catch (e) { tell(lost(e)); return; } }
    if (!town) { tell('Finding food near you...'); try { town = await getTown(spot.lat, spot.lon, tell); } catch (e) { console.warn(e); tell('The restaurant lookup is busy. Wait a few seconds and press Play again.'); return; } if (!town) { tell('No restaurants on the map around there. Try a bigger town.'); return; } }
    screen('brief'); $('view').hidden = $('play').hidden = false;
    try { playing = await play(g, town, { say: tell, done: r => finish(i, r) }); } catch (e) { console.warn(e); tell('The map would not load. Check your connection and press Play again.'); $('view').hidden = $('play').hidden = true; return; }
    if (playing && !$('brief').hidden) { screen('play'); playing.toast(g.tag, 3200); }
  } finally { busy = false; if (go) go.disabled = false; }
}
function finish(i, r) {
  const g = GAMES[i], old = store.get('best:' + g.id), record = old == null || (g.low ? r.score < old : r.score > old); if (record) store.set('best:' + g.id, r.score);
  screen('brief'); $('view').hidden = false; const el = $('brief'); el.style.setProperty('--c', g.color); el.style.setProperty('--ink', g.ink);
  const rates = () => RATE.map(([k, name, d]) => `<button data-rate="${k}" aria-pressed="${store.get('rate:' + g.id) === k}">${svg(d)}${name}</button>`).join('');
  el.innerHTML = `<div class="done"><h2>${esc(r.title)}</h2><p class="score">${esc(g.unit(r.score))}</p><p>${record ? old == null ? 'Your first score' : 'A new best!' : `Your best is ${esc(g.unit(old))}`}</p><ul>${r.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul><p class="q">Is ${g.name} worth keeping?</p><div class="rates">${rates()}</div><p id="wait" role="status"></p><button class="go" data-do="play">Play again</button><button class="go second" data-do="next">Next: ${GAMES[(i + 1) % 10].name}</button><button class="plain" data-do="menu">All ten games</button></div>`; el.scrollTop = 0;
  el.onclick = e => { const d = e.target.closest('[data-do]')?.dataset.do, k = e.target.closest('[data-rate]')?.dataset.rate; if (k) { store.set('rate:' + g.id, k); el.querySelector('.rates').innerHTML = rates(); } if (d === 'menu') menu(); if (d === 'play') begin(i); if (d === 'next') brief((i + 1) % 10); };
}
$('here').onclick = async () => { say('Finding you...'); $('here').disabled = true; try { await whereAmI(); } catch (e) { say(lost(e)); } $('here').disabled = false; };
$('cityForm').onsubmit = async e => {
  e.preventDefault(); const q = $('city').value.trim(); if (!q) return $('city').focus(); say(`Looking up ${q}...`);
  try { const r = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q))).json(); if (!r[0]) return say(`No place called "${q}" was found. Try adding the state.`); setSpot({ lat: +(+r[0].lat).toFixed(3), lon: +(+r[0].lon).toFixed(3), name: r[0].name || q }); } catch { say('The city lookup is not answering. Try again in a moment.'); }
};
$('quit').onclick = menu;
const showMute = () => { $('mute').textContent = sound.off ? 'Sound on' : 'Mute'; }; $('mute').onclick = () => { sound.flip(); showMute(); }; showMute();
$('copy').onclick = async () => { const t = GAMES.map(g => `${g.name}: ${rated(g)?.[1] || 'not rated'}${best(g) ? ` (${best(g).toLowerCase()})` : ''}`).join('\n'); try { await navigator.clipboard.writeText(t); $('copy').textContent = 'Copied. Paste it to Claude.'; } catch { $('copy').textContent = 'Could not copy on this browser'; } };
const at = params.get('at')?.split(',').map(Number); if (at?.length === 2 && at.every(Number.isFinite)) { spot = { lat: at[0], lon: at[1], name: 'the spot in the address' }; }
list(); const direct = +params.get('game'); if (direct >= 1 && direct <= 10) brief(direct - 1);
if (debug) window.lab = { GAMES, begin, menu };
