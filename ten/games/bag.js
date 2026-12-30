import { dist, pick, sfx, clock, esc } from '../engine.js';
import { tip } from '../rules.js';
import { towards, toy } from './kit.js';
const COLORS = ['#e5322d', '#2f8fd8', '#7a2f8f'], names = ['Red', 'Blue', 'Purple'];
export default {
  id: 'bag', name: 'Hot Bag', color: '#ffc21a', ink: '#2b1238', icon: 'bag', tag: 'Deliver dinner while it is hot. Try not to eat it.',
  how: ['Roll through a glowing restaurant to grab an order, up to three at once.', 'Follow the colours to the right house before it goes cold.', 'Smashing buildings shakes the bag and cools it, so stick to the streets.', 'He gets tired. Sneak a bite for energy, but the tip shrinks.'],
  look: { sky: '#ffd9a8', shirt: '#ffffff', hat: 'cap', tint: '#ffd9a0' }, unit: v => `$${v.toFixed(2)}`,
  start(g) {
    let left = 150, cash = 0, streak = 0, done = 0, energy = 1, bags = [], ready = [];
    g.size = .15;
    const bite = g.button('Sneak a bite', () => { const b = [...bags].sort((a, c) => a.heat - c.heat)[0]; if (!b) return; b.bites++; energy = Math.min(1, energy + .5); g.size += .06; g.chewing = g.time + .8; sfx.chomp(); g.float('Yum. Smaller tip', g.pos.x, g.pos.z); if (b.bites > 2) { finish(b); streak = 0; g.toast(`He ate the whole ${b.item.name}. No tip.`); } });
    const offer = () => { const free = g.byDistance().filter(s => !ready.some(r => r.s === s) && !bags.some(b => b.s === s) && dist(s, g.pos) < 700); const s = pick(free.slice(0, 7)); if (s) ready.push({ s, beam: g.beam(s.x, s.z, '#ffc21a', 15) }); };
    const finish = b => { bags = bags.filter(o => o !== b); g.remove(b.house); g.remove(b.ring); g.remove(b.beam); };
    function grab(r) {
      const slot = [0, 1, 2].find(i => !bags.some(b => b.slot === i)), s = r.s, item = pick(s.items), at = g.street(230, 520, s), color = COLORS[slot], house = g.food('house', 1.5);
      house.position.set(at.x, 7, at.z); g.scene.add(house); g.remove(r.beam); ready = ready.filter(o => o !== r);
      bags.push({ s, slot, item, color, ...at, meters: dist(s, at), heat: 1, bites: 0, last: 26 + dist(s, at) / 13, house, ring: g.ringAt(at.x, at.z, 26, color), beam: g.beam(at.x, at.z, color) });
      sfx.good(); g.toast(`${item.name} for the ${names[slot].toLowerCase()} house`);
    }
    return {
      onCrush(list) { if (!bags.length) return; for (const b of bags) b.heat -= .035 * Math.min(3, list.length); g.float('Shaken!', g.pos.x, g.pos.z, 'bad'); },
      update(dt) {
        left -= dt; energy = Math.max(0, energy - dt * .03); g.speed = 62 + 52 * energy; g.size = Math.max(.1, g.size - dt * .0015);
        while (ready.length < 3 && g.shops.size > ready.length + bags.length) { const n = ready.length; offer(); if (ready.length === n) break; }
        for (const r of [...ready]) if (bags.length < 3 && dist(r.s, g.pos) < 26 + g.R) grab(r);
        for (const b of [...bags]) {
          b.heat -= dt / b.last;
          if (b.heat <= 0) { finish(b); streak = 0; sfx.bad(); g.toast(`The ${b.item.name} went cold. Order lost.`); continue; }
          if (dist(b, g.pos) < 26 + g.R) { const t = tip(b.meters, b.heat, b.bites, streak); cash += t; done++; streak++; finish(b); sfx.coin(); sfx.good(); g.float(`+$${t.toFixed(2)}`, b.x, b.z, 'good'); g.burst(b.x, 14, b.z, 14, ['#ffc21a', '#fff'], 30); }
        }
        const go = [...bags].sort((a, b) => dist(a, g.pos) - dist(b, g.pos))[0], shop = [...ready].sort((a, b) => dist(a.s, g.pos) - dist(b.s, g.pos))[0]; g.target = go || shop && { ...shop.s, color: '#8a6100' };
        bite.set('Sneak a bite', !!bags.length);
        g.hud([['tips', `$${cash.toFixed(2)}`], ['left', clock(left), left < 20 ? 'hot' : ''], ['delivered', done]], [energy < .25 ? 'Running on empty' : 'Energy', energy]);
        g.side(bags.map(b => `<div class="bag" style="--c:${b.color};--k:${b.heat.toFixed(2)}"><b>${esc(b.item.name)}</b><span>${b.heat > .6 ? 'Hot' : b.heat > .3 ? 'Warm' : 'Nearly cold'}${b.bites ? `, ${b.bites} bitten` : ''}</span><i></i></div>`).join(''));
        if (left <= 0) g.end({ title: done ? 'Shift over' : 'Nobody got dinner', score: cash, lines: [`${done} deliveries made`, streak > 1 ? `Finished on a streak of ${streak}` : 'Deliver in a row without losing one for bigger tips'] });
      },
      dots: () => [...ready.map(r => ({ x: r.s.x, z: r.s.z, color: '#ffc21a', cling: 1 })), ...bags.map(b => ({ x: b.x, z: b.z, color: b.color, cling: 1, r: 11 }))],
      bot: () => towards(g, g.target || g.pos),
    };
  },
};
