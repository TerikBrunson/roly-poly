import { THREE, Hero, label, dist, sfx, clock, clamp, rnd } from '../engine.js';
import { income } from '../rules.js';
import { keepNearest, towards } from './kit.js';
const PRICES = [20, 28, 40, 55, 75, 100, 130, 170, 220, 280, 350, 450], BEAT = 4;
export default {
  id: 'tycoon', name: 'Snack Tycoon', color: '#f0a02a', ink: '#2b1238', icon: 'coin', tag: 'Buy up every restaurant before Broccoli Bob does.',
  how: ['Buy a restaurant, then roll past it to empty the till.', 'Smashing buildings pays cash now, but neighbours are customers. Flatten the block and that shop earns less.', 'Upgrade to earn more. Bob is buying too, and you can buy him out.', 'Richest when time runs out wins.'],
  look: { sky: '#ffe9b0', tint: '#ffe6a8', shirt: '#2b1238', hat: 'top' }, unit: v => `$${Math.round(v)}`,
  start(g) {
    const shops = keepNearest(g, 12).map((s, i, l) => ({ s, i, price: 0, owner: null, level: 1, till: 0, beat: Math.random() * BEAT, homes: 12 })); [...shops].sort((a, b) => Math.sin(a.i * 7.3 + 1) - Math.sin(b.i * 7.3 + 1)).forEach((o, i) => o.price = PRICES[i]);
    let left = 210, cash = 30, bobCash = 45, count = 0; g.speed = 112; g.size = .3;
    const bob = new Hero('#2f8a3a'), tag = label('Broccoli Bob', { bg: '#2f7a33', high: 1 }), b = { ...g.street(150, 350), vx: 0, vz: 0, goal: null, wait: 6 }; bob.shape(.5); g.scene.add(bob.root, tag);
    for (const o of shops) { o.coins = Array.from({ length: 5 }, (_, i) => { const m = g.food('coin', 1.2); m.position.set(o.s.x - 13, 4 + i * 3, o.s.z + 9); m.rotation.x = 1.57; m.visible = false; g.scene.add(m); return m; }); }
    const worth = o => o.price * (1 + .7 * (o.level - 1)), earns = o => income(o.price, o.level, o.homes), cap = o => earns(o) * 6, cost = o => o.owner === 'bob' ? Math.round(worth(o) * 1.6) : o.owner === 'me' ? Math.round(o.price * .8 * o.level) : o.price;
    const buy = g.button('Buy', () => { const o = shops.find(o => o.s === g.near); if (!o) return; const c = cost(o); if (cash < c || o.owner === 'me' && o.level >= 4) return sfx.bad(); cash -= c; if (o.owner === 'bob') bobCash += c; if (o.owner === 'me') { o.level++; g.float('Upgraded!', o.s.x, o.s.z, 'good'); } else { o.owner = 'me'; o.till = 0; g.float('Yours!', o.s.x, o.s.z, 'good'); g.size = Math.min(1.4, g.size + .07); } sfx.good(); g.burst(o.s.x, 14, o.s.z, 22, ['#ffc21a', '#fff'], 38); });
    const total = who => (who === 'me' ? cash : bobCash) + shops.filter(o => o.owner === who).reduce((a, o) => a + worth(o) + o.till, 0);
    return {
      onCrush(list) { const c = list.reduce((a, s) => a + 1 + s.size * .05, 0); cash += c; g.float(`+$${c.toFixed(0)}`, g.pos.x, g.pos.z); sfx.coin(); }, onCars(n) { cash += 2 * n; },
      update(dt) {
        left -= dt; bobCash += dt * (.8 + g.time * .012); /* Bob has a rich uncle */ count -= dt; if (count <= 0) { count = 1.5; for (const o of shops) o.homes = [...g.world.near('solids', o.s.x, o.s.z, 130)].filter(s => !s.down).length; }
        for (const o of shops) {
          if (o.owner) { o.beat += dt; if (o.beat >= BEAT) { o.beat = 0; if (o.owner === 'bob') bobCash += earns(o); else o.till = Math.min(cap(o), o.till + earns(o)); } }
          if (o.owner === 'me' && o.till > .5 && dist(o.s, g.pos) < 34 + g.R) { cash += o.till; g.float(`+$${o.till.toFixed(0)}`, o.s.x, o.s.z, 'good'); g.burst(o.s.x, 10, o.s.z, 12, ['#ffc21a'], 28); o.till = 0; sfx.coin(); }
          o.s.ring.material.color.set(o.owner === 'me' ? '#ffc21a' : o.owner === 'bob' ? '#2f9a3a' : '#ffffff'); const n = o.owner === 'me' ? Math.ceil(o.till / cap(o) * 5) : 0; o.coins.forEach((m, i) => m.visible = i < n);
        }
        if (!b.goal || b.goal.owner === 'bob' || b.goal.price > bobCash * 1.4) { const free = shops.filter(o => !o.owner && o.price <= bobCash); b.goal = free.sort((p, q) => q.price / (dist(q.s, b) + 200) - p.price / (dist(p.s, b) + 200))[0] || null; }
        b.wait -= dt; const best = shops.filter(o => o.owner === 'bob' && o.level < 4).sort((p, q) => p.level - q.level)[0]; if (best && !b.goal && bobCash > best.price * 1.6 * best.level) { bobCash -= best.price * .8 * best.level; best.level++; } const t = b.goal ? b.goal.s : { x: b.x + Math.cos(g.time * .6) * 90, z: b.z + Math.sin(g.time * .6) * 90 }, d = dist(t, b) || 1, v = b.wait > 0 ? 0 : 62; b.vx += ((t.x - b.x) / d * v - b.vx) * Math.min(1, dt * 4); b.vz += ((t.z - b.z) / d * v - b.vz) * Math.min(1, dt * 4); b.x += b.vx * dt; b.z += b.vz * dt;
        if (b.goal && d < 26) { if (!b.goal.owner && bobCash >= b.goal.price) { bobCash -= b.goal.price; b.goal.owner = 'bob'; g.toast(`Bob bought ${b.goal.s.p.name}`); sfx.bonk(); } b.goal = null; b.wait = 5; }
        if (dist(b, g.pos) < g.R + bob.R && b.wait < 3) { b.wait = 4; b.vx = g.vel.x * 1.4; b.vz = g.vel.z * 1.4; sfx.bonk(); g.shake(4); g.float('Oof! Bob is dizzy', b.x, b.z, 'good'); }
        bob.root.position.set(b.x, 1, b.z); bob.move(dt, b.vx, b.vz, Math.hypot(b.vx, b.vz) > 9);
        const o = shops.find(o => o.s === g.near); if (!o) buy.set('Buy', false, false); else { const c = cost(o), full = o.owner === 'me' && o.level >= 4; buy.set(full ? 'Fully upgraded' : `${o.owner === 'me' ? 'Upgrade' : o.owner === 'bob' ? 'Buy out Bob' : 'Buy'}: $${c}`, !full && cash >= c); }
        g.side(o ? `<div class="notes"><p>${o.owner === 'me' ? 'Yours' : o.owner === 'bob' ? 'Bob owns this' : 'For sale'}. Earns <b>$${earns(o).toFixed(0)}</b> every ${BEAT} seconds with ${o.homes} neighbour${o.homes === 1 ? '' : 's'}.</p></div>` : '');
        const mine = shops.filter(o => o.owner === 'me'), full = mine.filter(o => o.till > cap(o) * .45).sort((p, q) => dist(p.s, g.pos) - dist(q.s, g.pos))[0], sale = shops.filter(o => !o.owner && o.price <= cash).sort((p, q) => dist(p.s, g.pos) - dist(q.s, g.pos))[0], next = sale || full || shops.filter(o => o.owner !== 'me').sort((p, q) => cost(p) - cost(q))[0]; g.target = next ? { x: next.s.x, z: next.s.z, color: next === full ? '#8a6100' : '#d42a26' } : null; g.plan = { sale, full };
        g.hud([['cash', `$${Math.floor(cash)}`], ['left', clock(left), left < 20 ? 'hot' : ''], ['you own', mine.length]], [`You $${Math.round(total('me'))}, Bob $${Math.round(total('bob'))}`, total('me') / (total('me') + total('bob')), '#b4501f']);
        if (left <= 0) { const me = total('me'), him = total('bob'); g.end({ title: me >= him ? 'You own this town' : 'Bob runs this town now', lost: me < him, score: me, lines: [`${mine.length} restaurants to Bob’s ${shops.filter(o => o.owner === 'bob').length}`, `Bob finished with $${Math.round(him)}`] }); }
      },
      draw() { const high = g.far * .026; tag.scale.set(high * tag.ratio, high, 1); tag.position.set(b.x, bob.mid + bob.H + 10 + high, b.z); },
      dots: () => [...shops.map(o => ({ x: o.s.x, z: o.s.z, r: 10, cling: 1, color: o.owner === 'me' ? '#ffc21a' : o.owner === 'bob' ? '#2f7a33' : '#d42a26' })), { x: b.x, z: b.z, color: '#7be07f', r: 7 }],
      bot() { const { sale, full } = g.plan || {}; if (sale && g.near === sale.s) document.querySelector('#moves button:not(:disabled)')?.click(); return towards(g, sale?.s || full?.s || g.street(100, 300)); },
    };
  },
};
