import { THREE, Hero, radius, label, dist, pick, rnd, sfx, clock, esc, clamp } from '../engine.js';
import { swallows } from '../rules.js';
import { Items, TYPES, towards } from './kit.js';
const NAMES = [['Big Dave', '#2f8fd8'], ['Gravy Jane', '#7a2f8f'], ['Lil Nugget', '#ff8a1f'], ['Meatloaf', '#3fae6a'], ['Queso', '#e0b000'], ['Noodles', '#ff5fa2'], ['The Mayor', '#2b1238']];
const bulkOf = m => .04 + .115 * Math.sqrt(m);
export default {
  id: 'royale', name: 'Blob Royale', color: '#2f6fd0', ink: '#ffffff', icon: 'chicken', tag: 'Seven hungry rivals. Swallow the small ones, dodge the big ones.',
  how: ['Eat food off the streets to get bigger.', 'A green ring means you can swallow that rival. A red ring means run.', 'Restaurants are a feast, then need a minute to restock.', 'Lunge is fast but burns some of your belly. Biggest at the bell wins.'],
  look: { sky: '#a9dcff', hat: 'crown', shirt: '#e5322d' }, unit: v => `${Math.round(v)} kg`,
  start(g) {
    g.zoomBy = 1.2; const home = { ...g.pos }, SIZE = 520, items = new Items(g); let left = 130, mass = 5, eaten = 0, lost = 0, safe = 3, cool = 0;
    const seed = () => { const s = g.street(0, SIZE, home); items.add(pick(TYPES), s.x, s.z); }; for (let i = 0; i < 80; i++) seed();
    const rivals = NAMES.map(([name, color], i) => { const h = new Hero(color), at = g.street(160, SIZE, home), tag = label(name, { bg: color, high: 1 }), ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.4, 36), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 2; ring.renderOrder = 3; g.scene.add(h.root, tag, ring); return { name, color, h, tag, ring, ...at, mass: 3 + i * 1.6, vx: 0, vz: 0, wit: .84 + i * .025, think: 0 }; });
    const feast = new Map(), kg = m => 60 + m * 6;
    const again = r => { Object.assign(r, g.street(220, SIZE, home)); r.mass = 4; };
    const lunge = g.button('Lunge', () => { if (cool > 0 || mass < 5) return; mass *= .9; cool = 2.5; g.dash(.42, 300); g.burst(g.pos.x, 8, g.pos.z, 8, ['#ffd25e'], 20); });
    function brain(r, dt) {
      r.think -= dt; if (r.think <= 0) {
        r.think = .25 + Math.random() * .25; const others = [{ x: g.pos.x, z: g.pos.z, mass: safe > 0 ? 0 : mass, me: 1 }, ...rivals.filter(o => o !== r)];
        const danger = others.filter(o => o.mass && swallows(o.mass, r.mass) && dist(o, r) < 130).sort((a, b) => dist(a, r) - dist(b, r))[0], prey = others.filter(o => o.mass && swallows(r.mass, o.mass) && dist(o, r) < 190).sort((a, b) => dist(a, r) - dist(b, r))[0], bite = items.nearest(r);
        const t = danger ? { x: 2 * r.x - danger.x, z: 2 * r.z - danger.z } : prey || bite || home; let dx = t.x - r.x, dz = t.z - r.z; if (dist(r, home) > SIZE + 80) { dx = home.x - r.x; dz = home.z - r.z; } const d = Math.hypot(dx, dz) || 1; r.dx = dx / d; r.dz = dz / d;
      }
      const v = (100 - 15 * bulkOf(r.mass)) * r.wit, k = 1 - Math.exp(-dt * 4); r.vx += (r.dx * v - r.vx) * k; r.vz += (r.dz * v - r.vz) * k;
      const b = g.world.bump(r.x + r.vx * dt, r.z + r.vz * dt, radius(bulkOf(r.mass)) * .8, false); r.x = b.x; r.z = b.z;
      for (const it of [...items.all]) if (dist(it, r) < r.h.R + 8) { items.drop(it); r.mass += 1.2; r.chew = g.time + .4; }
      if (Math.abs(bulkOf(r.mass) - r.h.bulk) > .03) r.h.shape(bulkOf(r.mass)); /* redrawing his shirt is slow, so only for real changes */ r.h.root.position.set(r.x, 1, r.z); r.h.move(dt, r.vx, r.vz, Math.hypot(r.vx, r.vz) > 9); r.h.chew(g.time < r.chew ? 1 : 0);
    }
    return {
      update(dt) {
        left -= dt; safe -= dt; cool -= dt; mass = Math.max(5, mass * (1 - dt * .012)); for (const r of rivals) r.mass = Math.max(4, r.mass * (1 - dt * .008)); /* big bellies burn faster */ g.speed = 104 - 15 * bulkOf(mass); g.size = bulkOf(mass);
        items.update(() => { mass += 1; sfx.coin(); g.chewing = g.time + .3; }); while (items.all.length < 80) seed();
        for (const r of rivals) brain(r, dt);
        for (const r of rivals) {
          const d = dist(r, g.pos), reach = Math.max(r.h.R, g.R) * .95 + 4;
          if (d < reach && safe <= 0) {
            if (swallows(mass, r.mass)) { mass += r.mass * .6; eaten++; sfx.chomp(); g.chewing = g.time + .8; g.float(`Swallowed ${r.name}`, r.x, r.z, 'good'); g.burst(r.x, 12, r.z, 24, [r.color, '#fff'], 40, 1.3); g.shake(6); again(r); }
            else if (swallows(r.mass, mass)) { r.mass += mass * .5; lost++; sfx.bad(); g.toast(`${r.name} swallowed you. Start small again.`); g.burst(g.pos.x, 12, g.pos.z, 24, ['#e5322d', '#fff'], 40); mass = Math.max(5, mass * .35); Object.assign(g.pos, g.street(220, SIZE, home)); safe = 3; }
          }
          for (const o of rivals) if (o !== r && swallows(r.mass, o.mass) && dist(o, r) < r.h.R * .95) { r.mass += o.mass * .5; again(o); }
        }
        for (const s of g.list) { const t = feast.get(s) || 0; s.ring.material.color.set(g.time > t ? '#ffc21a' : '#8d8792'); s.top.visible = g.time > t; if (g.time > t && dist(s, g.pos) < 26 + g.R) { feast.set(s, g.time + 45); mass += 6; sfx.good(); g.chewing = g.time + 1; g.float('Feast!', s.x, s.z, 'good'); } }
        if (dist(g.pos, home) > SIZE + 260) g.toast('Nothing to eat out here. Head back.');
        lunge.set(cool > 0 ? 'Resting' : 'Lunge', cool <= 0 && mass >= 5);
        const table = [{ name: 'You', mass, me: 1 }, ...rivals].sort((a, b) => b.mass - a.mass), place = table.findIndex(r => r.me) + 1;
        g.hud([['weight', `${Math.round(kg(mass))} kg`], ['left', clock(left), left < 20 ? 'hot' : ''], ['place', `${place} of 8`]]);
        g.side(`<ol class="table">${table.slice(0, 5).map(r => `<li class="${r.me ? 'me' : ''}">${esc(r.name)} <b>${Math.round(kg(r.mass))}</b></li>`).join('')}</ol>`);
        const prey = rivals.filter(r => swallows(mass, r.mass)).sort((a, b) => dist(a, g.pos) - dist(b, g.pos))[0]; g.target = prey ? { x: prey.x, z: prey.z, color: '#2f7a33' } : items.nearest();
        if (left <= 0) g.end({ title: place === 1 ? 'Biggest in town!' : `You came ${place}${['', 'st', 'nd', 'rd'][place] || 'th'}`, lost: place > 4, score: kg(mass), lines: [`Swallowed ${eaten} rival${eaten === 1 ? '' : 's'}`, `Got swallowed ${lost} time${lost === 1 ? '' : 's'}`, place > 1 ? `${table[0].name} won at ${Math.round(kg(table[0].mass))} kg` : 'Nobody was even close'] });
      },
      draw() { for (const r of rivals) { const high = g.far * .026; r.tag.scale.set(high * r.tag.ratio, high, 1); r.tag.position.set(r.x, r.h.mid + r.h.H + 10 + high, r.z); const c = swallows(mass, r.mass) ? '#35c04a' : swallows(r.mass, mass) ? '#ff2b2b' : '#ffffff'; r.ring.material.color.set(c); r.ring.scale.setScalar(r.h.R * 1.1); r.ring.position.set(r.x, 2, r.z); } },
      dots: () => [...items.all.map(i => ({ x: i.x, z: i.z, color: '#b4501f', r: 3, bare: 1 })), ...rivals.map(r => ({ x: r.x, z: r.z, cling: 1, r: 6 + bulkOf(r.mass) * 6, color: swallows(mass, r.mass) ? '#2f9a3a' : swallows(r.mass, mass) ? '#ff2b2b' : '#8d8792' }))],
      bot() { const bad = rivals.filter(r => swallows(r.mass, mass)).sort((a, b) => dist(a, g.pos) - dist(b, g.pos))[0]; if (bad && dist(bad, g.pos) < 120) { const t = towards(g, bad); return { x: -t.x, z: -t.z }; } return towards(g, items.nearest() || home); },
    };
  },
};
