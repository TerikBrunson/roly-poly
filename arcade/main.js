import { store, sound, icon, I, esc, tick, toast, still } from './kit.js';
import { canvas } from './fx.js';
import cards from './games/cards.js'; import garage from './games/garage.js'; import grind from './games/grind.js'; import flush from './games/flush.js'; import lock from './games/lock.js';
import doodle from './games/doodle.js'; import dark from './games/dark.js'; import stamps from './games/stamps.js'; import punch from './games/punch.js'; import ship from './games/ship.js';
import { POSTERS } from './posters.js';
export const GAMES = [cards, garage, grind, flush, lock, doodle, dark, stamps, punch, ship];
const $ = id => document.getElementById(id), best = store.get('best', {}), votes = store.get('votes', {}); let live = null, now = null, menuY = 0;
const record = g => best[g.id] ? `Best: ${g.unit(best[g.id])}` : '';
$('games').innerHTML = GAMES.map((g, i) => `<li><button class="poster" data-game="${i}" style="--bg:${g.bg};--ink:${g.ink};--face:${g.font}"><canvas width="640" height="400"></canvas><strong>${g.name}</strong><span class="tag">${g.tag}</span></button><div class="rate" role="group" aria-label="Rate ${esc(g.name)}">${['Keep', 'Maybe', 'Bin'].map(v => `<button data-vote="${g.id}" data-v="${v}">${v}</button>`).join('')}</div><p class="record" data-best="${g.id}"></p></li>`).join('');
const fonts = ['Bowlby', 'Pixel', 'Patrick', 'Fell', 'Elite', 'Rubik'].map(f => document.fonts.load(`40px ${f}`)); Promise.allSettled(fonts).then(posters);
/** Every poster is painted once; the one nearest the middle of the screen moves. */
function posters() {
  const all = [...document.querySelectorAll('.poster canvas')].map((c, i) => ({ c, x: c.getContext('2d'), p: POSTERS[GAMES[i].id], t: 1.2, back: canvas(640, 400) })), draw = (q, dt) => { q.t += dt; q.x.drawImage(q.back, 0, 0); q.p.live(q.x, q.t, dt); };
  const paint = i => { const q = all[i]; if (!q) return; try { q.p.back(q.back.getContext('2d')); draw(q, .016); q.ok = 1; } catch (e) { console.error(e); } setTimeout(paint, 0, i + 1); }; paint(0); if (still) return; let last = 0, over = null; $('games').addEventListener('pointerover', e => over = e.target.closest('.poster')?.querySelector('canvas'));
  const frame = now => { requestAnimationFrame(frame); if ($('menu').hidden || document.hidden || now - last < 30) return; const dt = Math.min(.05, (now - last) / 1000); last = now; let near = null, d = 1e9; for (const q of all) { if (!q.ok) continue; const r = q.c.getBoundingClientRect(), k = q.c === over ? -1 : Math.hypot(r.y + r.height / 2 - innerHeight * .45, (r.x + r.width / 2 - innerWidth / 2) * .3); if (r.bottom > 0 && r.top < innerHeight && k < d) { d = k; near = q; } } if (near) draw(near, dt); }; requestAnimationFrame(frame);
}
/** The score beside the name: shortened, or left out, when there is no room. It is always on the menu. */
function fitBest() { const e = $('best'), full = now ? record(now) : ''; for (const s of [full, full.replace('Best: ', ''), '']) { e.textContent = s; if (e.scrollWidth <= e.clientWidth) break; } }
function marks() { document.querySelectorAll('[data-vote]').forEach(b => b.setAttribute('aria-pressed', votes[b.dataset.vote] === b.dataset.v)); document.querySelectorAll('[data-best]').forEach(p => p.textContent = record(GAMES.find(g => g.id === p.dataset.best))); $('copy').hidden = !Object.keys(votes).length; fitBest(); } marks();
const mute = () => { $('mute').innerHTML = icon(sound.off ? '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>' : '<path d="M4 9v6h4l5 4V5L8 9zM17 8.500a5 5 0 0 1 0 7M19.500 6a9 9 0 0 1 0 12"/>'); $('mute').setAttribute('aria-label', sound.off ? 'Sound on' : 'Sound off'); }; mute(); $('mute').onclick = () => { sound.flip(); mute(); }; $('back').innerHTML = I.back;
function brief(g, done) { const d = $('brief'); d.style.cssText = `--bg:${g.bg};--ink:${g.ink};--face:${g.font}`; d.innerHTML = `<div><h2>${g.name}</h2><p>${g.how}</p><button>Play</button></div>`; d.querySelector('button').onclick = () => { tick(); d.close(); }; d.onclose = () => done?.(); d.showModal(); }
function open(g) {
  menuY = scrollY; now = g; $('menu').hidden = true; $('play').hidden = false; $('title').textContent = g.name; document.title = g.name; marks(); let css = $('gamecss'); if (!css) { css = document.createElement('style'); css.id = 'gamecss'; document.head.append(css); } css.textContent = g.css;
  const begin = () => { if (now !== g || live) return; const old = $('host'), host = document.createElement('div'); host.id = 'host'; host.className = 'g-' + g.id; old.replaceWith(host); live = g.start(host, { best(v) { if (!(v > (best[g.id] || 0))) return false; best[g.id] = v; store.set('best', best); marks(); return true; } }); if (location.search.includes('debug')) window.game = live; };
  if (store.get('seen', {})[g.id]) begin(); else brief(g, () => { store.set('seen', { ...store.get('seen', {}), [g.id]: 1 }); begin(); });
}
function close() { live?.stop(); live = null; now = null; $('host').replaceChildren(); $('toast').hidden = true; if ($('brief').open) { $('brief').onclose = null; $('brief').close(); } $('play').hidden = true; $('menu').hidden = false; document.title = 'Ten games'; marks(); scrollTo(0, menuY); }
// The phone's back button leaves a game instead of the page.
const go = () => { const g = GAMES.find(g => '#' + g.id === location.hash); if (g === now) return; if (live || now) close(); if (g) open(g); }; addEventListener('hashchange', go); addEventListener('popstate', go);
$('back').onclick = () => { if (history.state?.in) history.back(); else { history.replaceState(null, '', location.pathname + location.search); go(); } }; $('help').onclick = () => now && brief(now);
$('games').onclick = e => { const b = e.target.closest('button'); if (!b) return; tick(); if (b.dataset.game) { history.pushState({ in: 1 }, '', '#' + GAMES[b.dataset.game].id); go(); } else { const k = b.dataset.vote; votes[k] === b.dataset.v ? delete votes[k] : votes[k] = b.dataset.v; store.set('votes', votes); marks(); } };
$('copy').onclick = async () => { const text = GAMES.filter(g => votes[g.id]).map(g => `${g.name}: ${votes[g.id]}${best[g.id] ? ` (${record(g)})` : ''}`).join('\n'); try { await navigator.clipboard.writeText(text); toast('Copied. Paste it to me.'); } catch { toast(text, 9000); } }; go();
