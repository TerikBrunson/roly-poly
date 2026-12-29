import { menuOf } from './menus.js';
import { findTown, metersBetween } from './places.js';
import { RULES, MODES, newRun, trip, travel, quote, eat, checkIn, gained, fatness, isRolling, capacity, history, madeIt, addDeals, percent } from './game.js';
import { dude } from './dude.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const usd = n => (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(2);
const num = n => Math.round(n).toLocaleString('en-US');
const time = m => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')}${m < 720 ? 'am' : 'pm'}`;
const mins = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
const miles = m => `${(m / 1609.34).toFixed(1)} mi`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const svg = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  burger: ['#d42a26', svg('<path d="M4 10a8 6 0 0 1 16 0zM4 14h16M5 18h14"/>')],
  pizza: ['#c2560c', svg('<path d="M4 6q8-4 16 0L12 21z"/><path d="M10 10h.1M14 11h.1M12 15h.1"/>')],
  taco: ['#8a6100', svg('<path d="M3 17a9 9 0 0 1 18 0z"/><path d="M7 8l1-2 2 1 2-2 2 2 2-1 1 2"/>')],
  chicken: ['#a3461f', svg('<path d="M9 15c-3-4 0-10 5-10s7 6 3 9c-2 2-5 3-8 1zM9 15l-4 4M4 18l2 2"/>')],
  sandwich: ['#2f7a33', svg('<path d="M3 9q9-6 18 0v2H3zM3 15h18v2q0 2-2 2H5q-2 0-2-2z"/>')],
  coffee: ['#6b3f26', svg('<path d="M5 9h12v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM17 10h2a2 2 0 0 1 0 5h-2M9 5V3M13 5V3"/>')],
  bowl: ['#7a2f8f', svg('<path d="M3 11h18a9 9 0 0 1-18 0zM10 8l5-5M14 8l5-4"/>')],
  icecream: ['#c02a6d', svg('<path d="M7 11a5 5 0 1 1 10 0zM7.5 11L12 21l4.500-10"/>')],
  plate: ['#3f5578', svg('<path d="M7 3v18M4 3v4a3 3 0 0 0 6 0V3M17 21V3q-3 3-3 9h3"/>')],
};
const X = svg('<path d="M5 5l14 14M19 5L5 19"/>');
const kind = p => ICON[menuOf(p.menu).kind];

let map, guy, town, run, selected, busy = false, bestP, best, shownFat = 0, pins = new Map();

/* ---- The start screen ---- */
let toyFat = .05, toyTarget = .3;
(function toyLoop() {
  if ($('start').hidden) return;
  toyFat += (toyTarget - toyFat) * .12;
  toyTarget = Math.max(.12, toyTarget - .0012);
  $('toy').innerHTML = dude(toyFat, { mouth: toyTarget - toyFat > .03 ? 'open' : 'smile' });
  if (!still) requestAnimationFrame(toyLoop);
})();
$('toy').onclick = () => { toyTarget = Math.min(1, toyTarget + .2); if (still) $('toy').innerHTML = dude(toyFat = toyTarget); };

const say = t => $('status').textContent = t;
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
  try {
    const r = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q))).json();
    if (!r[0]) { lock(false); return say(`No place called "${q}" was found. Try adding the state.`); }
    await begin(+r[0].lat, +r[0].lon);
  } catch { lock(false); say('The city lookup is not answering. Try again in a moment.'); }
};

async function begin(lat, lon) {
  const at = { lat: +lat.toFixed(3), lon: +lon.toFixed(3) }; // about a block; the exact spot never leaves the phone
  say('Finding food near there...');
  let found;
  try { found = await findTown(at, r => say(`Not much close by. Looking ${Math.round(r / 1609)} miles out...`)); }
  catch { lock(false); return say('The restaurant lookup is busy. Wait a few seconds and try again.'); }
  if (!found.places.length) { lock(false); return say('No restaurants on the map around there. Try a bigger town.'); }
  town = addDeals(found, today());
  lock(false); say('');
  play(document.querySelector('[name=mode]:checked').value);
}

function askRobot(mode) {
  best = null;
  bestP = new Promise((ok, no) => {
    const w = new Worker('robot.js', { type: 'module' });
    w.onmessage = e => { w.terminate(); ok(best = e.data.best); };
    w.onerror = no;
    w.postMessage({ mode, town });
  });
  bestP.catch(() => {});
}

function play(mode) {
  run = newRun(mode, town); selected = null; busy = false; shownFat = 0;
  askRobot(mode);
  $('start').hidden = $('result').hidden = true; $('hud').hidden = $('sheet').hidden = false;
  drawMap(); hud(); nearby();
}

/* ---- The map ---- */
async function drawMap() {
  if (map) map.remove();
  pins.clear();
  map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/liberty', center: [town.at.lon, town.at.lat], zoom: zoomFor(), pitch: 48, maxPitch: 60, attributionControl: false,
    padding: pad() });
  map.addControl(new maplibregl.AttributionControl({ compact: true }), innerWidth < 800 ? 'top-right' : 'bottom-right');
  const el = document.createElement('div'); el.id = 'guy';
  el.innerHTML = '<div class="bob"></div>';
  guy = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([town.at.lon, town.at.lat]).addTo(map);
  drawGuy();
  for (const p of town.places) {
    const b = document.createElement('button'), [c, icon] = kind(p);
    b.className = 'pin' + (p.guessed ? ' guessed' : '') + (p.deal ? ' deal' : '');
    b.style.setProperty('--c', c); b.innerHTML = `<i>${icon}</i>`;
    b.setAttribute('aria-label', p.name + (p.deal ? ', deal today' : ''));
    b.dataset.id = p.id;
    b.onclick = e => { e.stopPropagation(); if (!busy) show(p); };
    new maplibregl.Marker({ element: b }).setLngLat([p.lon, p.lat]).addTo(map);
    pins.set(p.id, b);
  }
  el.style.zIndex = 5;
  map.on('click', () => { if (!busy && selected) nearby(); });
  map.on('style.load', paint);
}
const zoomFor = () => 15.5 - Math.log2(town.radius / 2500);
const pad = () => innerWidth < 800 ? { top: 110, bottom: innerHeight * .4, left: 0, right: 0 } : { left: 470, top: 0, bottom: 0, right: 0 };
function paint() {
  for (const l of map.getStyle().layers) {
    const s = l['source-layer'] || '', id = l.id, set = (k, v) => map.setPaintProperty(id, k, v);
    if (s === 'poi' || /shield|arrow|natural_earth|hatching|pattern/.test(id)) map.setLayoutProperty(id, 'visibility', 'none');
    else if (l.type === 'background') set('background-color', '#d3ebae');
    else if (l.type === 'fill-extrusion') { set('fill-extrusion-color', '#d6c4ea'); set('fill-extrusion-opacity', .75); }
    else if (l.type === 'fill') {
      if (s === 'water') set('fill-color', '#74c4f0');
      else if (s === 'building') set('fill-color', '#d6c4ea');
      else if (/park|wood|grass/.test(id)) { set('fill-color', '#a5d472'); set('fill-opacity', .8); }
      else if (s === 'landuse') set('fill-color', '#dcefbd');
    } else if (l.type === 'line' && s === 'waterway') set('line-color', '#74c4f0');
    else if (l.type === 'line' && s === 'transportation') set('line-color', /rail/.test(id) ? '#a999b8' : /casing/.test(id) ? '#b8d08f' : /motorway|trunk/.test(id) ? '#ffd766' : '#ffffff');
    else if (l.type === 'symbol') { set('text-color', '#4d3560'); set('text-halo-color', '#ffffff'); }
  }
}
function drawGuy(opts) {
  const bob = guy.getElement().firstChild;
  bob.style.width = 138 + shownFat * 22 + 'px';
  bob.innerHTML = dude(shownFat, opts);
}
function grow() { // swell to the new size, mouth open while it happens
  const from = shownFat, to = fatness(run), t0 = performance.now(), el = guy.getElement();
  if (still) { shownFat = to; return drawGuy(); }
  el.classList.remove('chomp'); void el.offsetWidth; el.classList.add('chomp');
  (function tick(t) {
    const k = Math.min(1, Math.max(0, (t - t0) / 700)), e = 1 - (1 - k) ** 3;
    shownFat = from + (to - from) * e; drawGuy({ mouth: k < .8 ? 'open' : 'smile' });
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

/* ---- Bars and sheets ---- */
function hud() {
  $('money').textContent = usd(run.money); $('clock').textContent = time(run.clock);
  if (run.mode === 'huge') { $('cal').textContent = num(gained(run)); $('calNote').textContent = isRolling(run) ? 'calories, rolling' : 'calories gained'; }
  else { $('cal').textContent = `${num(run.eaten)} / ${num(run.protein)}g`; $('calNote').textContent = 'need 2,000 / 100g'; }
  const full = Math.min(1, run.stomach / capacity(run));
  $('belly').firstElementChild.style.transform = `scaleX(${full})`;
  $('belly').lastElementChild.textContent = full < .02 ? 'Stomach empty' : `Stomach ${Math.round(full * 100)}% full`;
  $('belly').setAttribute('aria-valuenow', Math.round(full * 100));
}
function select(p) {
  if (selected) pins.get(selected.id)?.classList.remove('on');
  selected = p;
  if (p) pins.get(p.id)?.classList.add('on');
}
const sheet = html => { $('sheet').innerHTML = html; $('sheet').scrollTop = 0; };

function nearby() {
  select(null);
  const list = town.places.filter(p => p.id !== run.place).map(p => ({ p, t: trip(run, p, town) })).sort((a, b) => a.t.minutes - b.t.minutes);
  const deals = list.filter(x => x.p.deal).slice(0, 6), rest = list.filter(x => !x.p.deal && !x.p.guessed).slice(0, 8), other = list.filter(x => !x.p.deal && x.p.guessed).slice(0, 6);
  sheet(`<h2>Where to?</h2><p class="note">Tap a pin, or pick from here. Repeats of the same food count for less each time.</p>
    <ul>${[...deals, ...rest, ...other].map(({ p, t }) => `<li><button class="near" data-go="${esc(p.id)}"><i style="--c:${kind(p)[0]}">${kind(p)[1]}</i><div><b>${esc(p.name)}</b><span class="note">${mins(t.minutes)} away${p.deal ? '. ' + esc(p.deal.text) : ''}</span></div></button></li>`).join('')}</ul>
    <div class="row"><button class="quiet" data-do="finish">Finish the day</button><button class="quiet" data-do="quit">Change town</button></div>`);
}

function show(p) {
  if (selected !== p) { select(p); map.easeTo({ center: [p.lon, p.lat], padding: pad(), duration: still ? 0 : 500 }); }
  const here = run.place === p.id, t = trip(run, p, town), late = run.clock + t.minutes > RULES.end, items = menuOf(p.menu).items;
  // Prices are shown for when he would get there, so a timed deal is never promised too early or too late.
  const then = here ? run : travel(run, p, town) || run;
  sheet(`<div class="head"><div><h2>${esc(p.name)}</h2><p class="note">${here ? 'He is here' : `${miles(t.meters)}, ${mins(t.minutes)}, burns ${t.burn} calories`}${p.guessed ? '. Guessed menu' : ''}</p></div><button class="x" data-do="close" aria-label="Back to the list">${X}</button></div>
    ${p.deal ? `<p class="dealline">${esc(p.deal.text)}</p>` : ''}
    ${here ? '' : `<button class="go" data-do="travel" ${late ? 'disabled' : ''}>${late ? 'Too far to make it by 8pm' : isRolling(run) ? 'Roll there' : 'Walk there'}</button>`}
    <ul>${items.map((it, i) => {
      const q = quote(then, p, it, town);
      const why = q.reason === 'time' ? 'No time left' : q.wait ? `Digests ${mins(q.wait)} first` : q.count ? `Had ${q.count} already, worth less` : '';
      return `<li><div><b>${esc(it.name)}</b><span class="note">${num(q.cal)} cal, ${q.protein}g protein${why ? '. ' + why : ''}</span></div>
        ${here ? `<button class="eat${q.deal ? ' sale' : ''}" data-eat="${i}" ${q.reason ? 'disabled' : ''} aria-label="Eat ${esc(it.name)} for ${usd(q.price)}">Eat ${usd(q.price)}</button>` : `<b>${usd(q.price)}</b>`}</li>`;
    }).join('')}</ul>
    <div class="row">${run.counts['here ' + p.id] ? '' : `<button class="quiet" data-do="checkin">I'm really here: ${run.mode === 'deal' ? '$2 off' : 'get $2'}</button>`}<button class="quiet" data-do="finish">Finish the day</button></div>`);
}

$('sheet').onclick = async e => {
  const b = e.target.closest('button'); if (!b || busy || b.disabled) return;
  if (b.dataset.go) return show(town.places.find(p => p.id === b.dataset.go));
  if (b.dataset.eat) return bite(menuOf(selected.menu).items[b.dataset.eat]);
  const act = b.dataset.do;
  if (act === 'close') nearby();
  if (act === 'finish') finish();
  if (act === 'quit') leave();
  if (act === 'travel') go(selected);
  if (act === 'checkin') {
    const p = selected, label = b.textContent; b.disabled = true; b.textContent = 'Checking...';
    try {
      const c = await locate({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
      const away = metersBetween({ lat: c.latitude, lon: c.longitude }, p);
      if (away <= 120 + Math.min(80, c.accuracy)) { run = checkIn(run, p); hud(); if (selected === p) show(p); return; }
      b.textContent = `You are ${miles(away)} away`;
    } catch { b.textContent = 'Could not get your location'; }
    setTimeout(() => { b.disabled = false; b.textContent = label; }, 2500);
  }
};

function bite(item) {
  const before = run, wasRolling = isRolling(run), next = eat(run, selected, item, town);
  if (!next) return;
  run = next; const plus = document.createElement('div');
  plus.className = 'plus'; plus.textContent = !wasRolling && isRolling(run) ? 'He rolls now!' : `+${num(run.eaten - before.eaten)}`;
  guy.getElement().append(plus); setTimeout(() => plus.remove(), 1300);
  map.easeTo({ center: guy.getLngLat(), padding: pad(), duration: still ? 0 : 400 });
  grow(); hud();
  const top = $('sheet').scrollTop; show(selected); $('sheet').scrollTop = top;
  if (madeIt(run)) { busy = true; setTimeout(finish, still ? 0 : 1300); }
}

async function streets(a, b) { // the real streets, only for looks; a straight line will do if the service is slow
  try {
    const r = await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${a.lon},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson`, { signal: AbortSignal.timeout(2500) });
    const c = (await r.json()).routes[0].geometry.coordinates;
    if (c.length > 1) return [[a.lon, a.lat], ...c, [b.lon, b.lat]];
  } catch {}
  return [[a.lon, a.lat], [b.lon, b.lat]];
}
async function go(p) {
  const next = travel(run, p, town); if (!next) return;
  busy = true; const from = run, rolling = isRolling(run), el = guy.getElement(), t = trip(run, p, town), current = map;
  sheet(`<h2>${rolling ? 'Rolling' : 'Walking'} to ${esc(p.name)}</h2><p class="note">${mins(t.minutes)}, burning ${t.burn} calories</p>`);
  const path = await streets(from, p), at = [0];
  if (map !== current) return;
  const ll = ([lon, lat]) => ({ lon, lat });
  for (let i = 1; i < path.length; i++) at.push(at[i - 1] + metersBetween(ll(path[i - 1]), ll(path[i])));
  const total = at.at(-1), ms = still ? 0 : Math.min(5200, 1600 + t.minutes * 70), start = performance.now();
  if (!rolling) el.classList.add('walk');
  await new Promise(done => {
    let i = 1;
    (function frame(now) {
      if (map !== current) return done();
      const k = ms ? Math.min(1, Math.max(0, (now - start) / ms)) : 1, d = total * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
      while (i < path.length - 1 && at[i] < d) i++;
      const u = Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1)), A = path[i - 1], B = path[i], pos = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
      guy.setLngLat(pos); map.jumpTo({ center: pos, padding: pad() });
      if (rolling) drawGuy({ turn: (p.lon >= from.lon ? 1 : -1) * 360 * Math.max(2, Math.round(ms / 900)) * d / (total || 1) });
      $('clock').textContent = time(from.clock + Math.round(t.minutes * k));
      k < 1 ? requestAnimationFrame(frame) : done();
    })(start);
  });
  if (map !== current) return;
  el.classList.remove('walk'); guy.setLngLat([p.lon, p.lat]);
  run = next; busy = false; shownFat = fatness(run); drawGuy(); hud(); show(p);
}

/* ---- The end ---- */
function leave() { $('hud').hidden = $('sheet').hidden = $('result').hidden = true; $('start').hidden = false; }
const meals = s => history(s).filter(e => e.type === 'eat');
const list = s => meals(s).map(e => `<li><span>${esc(e.item)}<br><small>${esc(e.place)}${e.deal ? ', deal' : ''}</small></span><span>${num(e.cal)} cal</span><span>${usd(e.price)}</span></li>`).join('') || '<li>Nothing at all</li>';

async function finish() {
  busy = true;
  const r = $('result'), ended = run; $('sheet').hidden = $('hud').hidden = true; r.hidden = false; r.scrollTop = 0;
  const won = madeIt(ended), title = ended.mode === 'huge' ? `${num(gained(ended))} calories` : won ? `Fed for ${usd(ended.spent)}` : 'Still hungry';
  const page = (verdict, robot = '') => r.innerHTML = `<div><div class="big">${dude(fatness(ended))}</div><h2>${title}</h2><p class="verdict">${verdict}</p>
    <button class="go" data-r="again">Try again</button><div class="row"><button class="quiet" data-r="share">Share</button><button class="quiet" data-r="town">Change game or town</button></div>
    <h3>What he ate</h3><ol>${list(ended)}</ol>${robot}</div>`;
  page('Checking against the best run the robot found...');
  let verdict, bot, share = title;
  try {
    bot = await bestP;
    if (ended.mode === 'deal' && !madeIt(bot)) verdict = won ? 'The robot could not do it at all here. You win.' : 'The robot could not do it here either.';
    else {
      const pc = percent(ended, bot), key = `best:${ended.mode}:${town.at.lat},${town.at.lon}:${today()}`;
      let old = 0; try { old = +localStorage.getItem(key) || 0; if (pc > old) localStorage.setItem(key, pc); } catch {}
      verdict = ended.mode === 'deal' && !won ? `He needed 2,000 calories and 100g of protein, and got ${num(ended.eaten)} and ${num(ended.protein)}g.`
        : pc > 100 ? `${pc}% of the robot's best run. You beat it.` : `${pc}% of the best run the robot could find here today.`;
      if (old > pc) verdict += ` Your best today is ${old}%.`;
      if (pc) share = `${title}, ${pc}% of perfect`;
    }
  } catch { verdict = 'The robot is not answering, so there is nothing to compare with this time.'; }
  if (run !== ended || r.hidden) return;
  page(verdict, bot ? `<details><summary><b>Show the robot's run</b> (spoils today's best deals)</summary><p class="note">${ended.mode === 'huge' ? num(gained(bot)) + ' calories for ' + usd(bot.spent) : usd(bot.spent)}</p><ol>${list(bot)}</ol></details>` : '');
  r.onclick = async e => {
    const b = e.target.closest('button'), act = b?.dataset.r;
    if (act === 'again') play(ended.mode);
    if (act === 'town') leave();
    if (act === 'share') {
      const text = `Roly Poly: ${share}. ${ended.mode === 'huge' ? 'On $20.' : ''}`.trim(), url = location.origin + location.pathname;
      try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'Copied'; } } catch {}
    }
  };
}

const at = new URLSearchParams(location.search).get('at')?.split(',').map(Number); // ?at=39.768,-86.158 fills in a spot, for testing
if (at?.length === 2 && at.every(Number.isFinite)) $('here').onclick = () => { lock(true); begin(...at); };
