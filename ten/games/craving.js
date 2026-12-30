import { dist, pick, sfx, esc } from '../engine.js';
import { clue } from '../rules.js';
import { keepNearest, towards } from './kit.js';
const TRIES = 7, svg = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, UP = svg('<path d="M12 20V5M5 12l7-7 7 7"/>'), DOWN = svg('<path d="M12 4v15M5 12l7 7 7-7"/>'), YES = svg('<path d="M4 13l5 5L20 6"/>'), NO = svg('<path d="M6 6l12 12M18 6L6 18"/>');
const FAMILY = { burger: 'burger joints', pizza: 'pizza and pasta', taco: 'Mexican', chicken: 'chicken places', sandwich: 'sandwich shops', coffee: 'cafes', bowl: 'bowls and noodles', icecream: 'ice cream', plate: 'sit-down places' };
export default {
  id: 'craving', name: 'Secret Craving', color: '#6b3f26', ink: '#ffffff', icon: 'coffee', tag: 'He wants one exact dish in this town. Work out which.',
  how: ['Roll to any restaurant and taste a dish.', 'Every taste tells you whether the craving has more or less calories, price and protein.', 'Green means you are within a tenth. A tick means the same type of food.', 'Seven tastes to crack each case. Three cases.'],
  look: { sky: '#f3dcc0', grass: '#b5cf7a', tint: '#ffe0b0', shirt: '#8a5a3a', hat: 'detective' }, unit: v => `${v} points`,
  start(g) {
    const shops = keepNearest(g, 12), menu = s => s.items.map(i => ({ ...i, menu: s.p.menu, kind: s.type })), all = shops.flatMap(menu).filter((d, i, l) => l.findIndex(o => o.name === d.name && o.menu === d.menu) === i);
    let round = 0, points = 0, tastes = [], want = null, solved = 0, over = 0, lines = [], heading = null; g.speed = 112; g.size = .2;
    const begin = () => { round++; want = pick(all.filter(d => d !== want)); tastes = []; g.toast(`Case ${round}: he is craving something. Taste around.`, 3800); }; begin();
    const eat = g.button('Taste something', () => { if (g.near) order(g.near); });
    function order(s) { const m = menu(s); g.ask({ title: s.p.name, note: `${TRIES - tastes.length} taste${TRIES - tastes.length === 1 ? '' : 's'} left`, options: m.map(d => ({ name: d.name, off: tastes.some(t => t.d.name === d.name && t.d.menu === d.menu), note: tastes.some(t => t.d.name === d.name && t.d.menu === d.menu) ? 'Tried it' : '' })), leave: 'Leave' }, i => { if (i >= 0) taste(m[i]); }); }
    function taste(d) {
      const c = clue(d, want); tastes.push({ d, c }); g.chewing = g.time + 1; g.size += .05; sfx.chomp();
      if (c.solved) { const won = (TRIES + 1 - tastes.length) * 100; points += won; solved++; sfx.win(); g.burst(g.pos.x, 20, g.pos.z, 40, ['#ffc21a', '#e5322d', '#fff'], 46, 1.3); wrap(`That was it: ${d.name}!`, `Cracked in ${tastes.length}. ${won} points.`); lines.push(`${want.name}: found in ${tastes.length}`); }
      else if (tastes.length >= TRIES) { sfx.bad(); wrap('Case gone cold', `He was craving <b>${esc(want.name)}</b> from ${esc(shops.find(s => s.p.menu === want.menu).p.name)}.`); lines.push(`${want.name}: never found`); }
    }
    const facts = d => `${d.cal} calories, $${d.price.toFixed(2)}, ${d.protein}g protein`;
    function wrap(title, note) { g.ask({ title, note: `${note}<br>${facts(want)}`, options: [{ name: round < 3 ? 'Next case' : 'Finish' }] }, () => { if (round < 3) begin(); else g.end({ title: solved === 3 ? 'Case closed, all three' : solved ? `${solved} of 3 solved` : 'He is still hungry', lost: !solved, score: points, wait: 200, lines }); }); }
    const chip = (name, v) => `<i class="${/bit|same/.test(v) ? 'close' : ''}">${name}${v === 'same' ? YES : /more/.test(v) ? UP : DOWN}</i>`;
    return {
      update() {
        const s = g.near; eat.set(s ? `Taste at ${s.p.name}` : 'Taste something', !!s, !!s);
        g.hud([['case', `${round} of 3`], ['tastes left', TRIES - tastes.length, tastes.length > 4 ? 'hot' : ''], ['points', points]]);
        g.side(tastes.length ? `<div class="notes"><p>The craving has</p>${tastes.map(({ d, c }) => `<div><b>${esc(d.name)}</b><span><i class="${c.kind ? 'close' : ''}">${c.kind ? 'Same type' : 'Other type'}${c.kind ? YES : NO}</i>${chip('Cal', c.cal)}${chip('Price', c.price)}${chip('Protein', c.protein)}</span></div>`).join('')}</div>` : '<div class="notes"><p>No clues yet. Taste anything to start.</p></div>');
        const kind = tastes.find(t => t.c.kind)?.d.kind, not = new Set(tastes.filter(t => !t.c.kind).map(t => t.d.kind)); for (const o of shops) o.ring.material.color.set(kind ? o.type === kind ? '#ffc21a' : '#8d8792' : not.has(o.type) ? '#8d8792' : '#ffffff'); heading = kind;
      },
      dots: () => shops.map(s => ({ x: s.x, z: s.z, r: 10, cling: 1, color: '#' + s.ring.material.color.getHexString() })),
      /** Plays like a careful person: only tastes dishes that fit every clue so far. */
      bot() {
        const left = all.filter(d => tastes.every(t => { const c = clue(t.d, d); return !c.solved && ['kind', 'cal', 'price', 'protein'].every(k => c[k] === t.c[k]); })), d = left[0]; if (!d) return { x: 0, z: 0 }; const s = shops.filter(s => s.p.menu === d.menu).sort((a, b) => dist(a, g.pos) - dist(b, g.pos))[0];
        if (g.near && g.near.p.menu === d.menu) { taste(left[left.length >> 1].menu === d.menu ? left[left.length >> 1] : d); return { x: 0, z: 0 }; } return towards(g, s);
      },
    };
  },
};
