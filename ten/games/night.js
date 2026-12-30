import { THREE, dist, pick, sfx, clamp } from '../engine.js';
import { food } from '../models.js';
import { Items, towards } from './kit.js';
const glow = (color = '#ffffff') => new THREE.MeshBasicMaterial({ vertexColors: true, color });
export default {
  id: 'night', name: 'Cheat Night', color: '#2a1d5e', ink: '#ffffff', icon: 'ghost', tag: 'Midnight donuts. The ghosts of gym class want you to do laps.',
  how: ['Eat every donut on the block. Buildings are solid tonight, so use the streets.', 'The ghosts float straight through walls. You cannot.', 'Hot sauce scares them for a few seconds: roll them flat while they are blue.', 'Three lives. Each block has more ghosts than the last.'],
  look: { sky: '#17103a', grass: '#4d6f86', light: 1, tint: '#b4c0ff', ambient: 1.35, glow: '#a9a4ff', shirt: '#ff5fa2', hat: 'sweatband', night: true }, unit: v => `${Math.round(v)} points`,
  start(g) {
    g.size = .08; g.bulk = .08; g.speed = 98; g.world.rule = () => true; g.hideNames = false;
    const donuts = new Items(g, { scale: 1.25, material: glow() }), sauces = new Items(g, { scale: 1.6, material: glow() }); let ghosts = [], level = 0, lives = 3, score = 0, scare = 0, safe = 2.5, combo = 0, home = { ...g.pos };
    const spread = (n, max, min = 45) => { const out = []; for (let i = 0; i < n * 14 && out.length < n; i++) { const s = g.street(30, max, home); if (out.every(o => dist(o, s) > min)) out.push(s); } return out; };
    function block() {
      level++; home = { ...g.pos }; for (const s of spread(22 + level * 3, 300 + level * 20)) donuts.add('donut', s.x, s.z); for (const s of spread(4, 280, 130)) sauces.add('sauce', s.x, s.z);
      ghosts.forEach(o => g.remove(o.m)); ghosts = Array.from({ length: 2 + level }, (_, i) => { const m = new THREE.Mesh(food('ghost'), glow()); m.scale.setScalar(2.3); g.scene.add(m); const a = i / (2 + level) * 6.28; return { m, i, x: home.x + Math.cos(a) * 330, z: home.z + Math.sin(a) * 330, out: 0 }; });
      safe = 2.5; g.toast(level === 1 ? 'Eat every donut' : `Block ${level}. Here they come.`);
    }
    block();
    return {
      update(dt) {
        scare -= dt; safe -= dt; if (scare <= 0) combo = 0;
        donuts.update(() => { score += 10; sfx.coin(); g.chewing = g.time + .25; g.size = Math.min(.3, g.size + .003); }, 10);
        sauces.update(it => { scare = 8; combo = 0; score += 25; sfx.whoosh(); g.toast('Hot sauce! Flatten them.'); g.burst(it.x, 10, it.z, 16, ['#e5322d', '#ff8a1f'], 34); }, 12);
        const v = Math.hypot(g.vel.x, g.vel.z) || 1, pace = Math.min(86, 52 + level * 6);
        for (const o of ghosts) {
          if (o.out > 0) { o.out -= dt; o.m.visible = false; if (o.out <= 0) { const a = Math.random() * 6.28; o.x = g.pos.x + Math.cos(a) * 340; o.z = g.pos.z + Math.sin(a) * 340; } continue; }
          // One chases, one cuts him off, one swings wide, the rest wander in.
          const role = o.i % 4, d = dist(o, g.pos), t = role === 1 ? { x: g.pos.x + g.vel.x * 1.1, z: g.pos.z + g.vel.z * 1.1 } : role === 2 && d > 110 ? { x: g.pos.x + Math.cos(g.time * .5) * 100, z: g.pos.z + Math.sin(g.time * .5) * 100 } : role === 3 && Math.sin(g.time * .4 + o.i) > .3 ? home : g.pos;
          const e = dist(o, t) || 1, s = scare > 0 ? -pace * .55 : pace * (role === 3 ? .85 : 1); o.x += (t.x - o.x) / e * s * dt; o.z += (t.z - o.z) / e * s * dt;
          o.m.visible = true; o.m.position.set(o.x, 19 + Math.sin(g.time * 4 + o.i) * 2.5, o.z); o.m.rotation.y = Math.atan2(g.pos.x - o.x, g.pos.z - o.z); o.m.material.color.set(scare > 0 ? scare < 2 && Math.sin(g.time * 20) > 0 ? '#ffffff' : '#5f8bff' : '#ffffff');
          if (d < g.R + 9) {
            if (scare > 0) { combo++; score += 100 * combo; o.out = 5; sfx.good(); g.float(`+${100 * combo}`, o.x, o.z, 'good'); g.burst(o.x, 14, o.z, 18, ['#b9c8ff', '#fff'], 36); }
            else if (safe <= 0) { lives--; safe = 3; sfx.bad(); g.shake(8); g.toast(lives ? `Caught! Twenty push-ups. ${lives} ${lives === 1 ? 'life' : 'lives'} left.` : 'Caught!'); for (const q of ghosts) { const a = q.i / ghosts.length * 6.28; q.x = g.pos.x + Math.cos(a) * 320; q.z = g.pos.z + Math.sin(a) * 320; } if (!lives) return g.end({ title: 'Back to gym class', lost: true, score, lines: [`Reached block ${level}`, `${donuts.all.length} donuts left behind`] }); }
          }
        }
        g.dude.root.visible = safe <= 0 || Math.sin(g.time * 22) > -.3; g.target = donuts.all.length < 9 && donuts.all.length ? { ...pos(donuts.nearest()), color: '#ff5fa2' } : null;
        g.hud([['points', score], ['lives', lives, lives === 1 ? 'hot' : ''], ['donuts left', donuts.all.length]], scare > 0 ? ['Hot sauce', scare / 8, '#d42a26'] : null);
        if (!donuts.all.length) { score += 250; sfx.win(); sauces.all.slice().forEach(s => sauces.drop(s)); block(); }
      },
      dots: () => [...donuts.all.map(i => ({ x: i.x, z: i.z, color: '#ff9cc4', r: 4, bare: 1 })), ...sauces.all.map(i => ({ x: i.x, z: i.z, color: '#ff4a3a', r: 8 })), ...ghosts.filter(o => o.out <= 0).map(o => ({ x: o.x, z: o.z, color: scare > 0 ? '#5f8bff' : '#ffffff', r: 9, cling: 1 }))],
      bot() { const o = ghosts.filter(o => o.out <= 0).sort((a, b) => dist(a, g.pos) - dist(b, g.pos))[0], t = towards(g, donuts.nearest() || home); if (o && scare <= 0 && dist(o, g.pos) < 70) { const a = towards(g, o); return { x: -a.x, z: -a.z }; } return t; },
    };
  },
};
const pos = o => ({ x: o.x, z: o.z });
