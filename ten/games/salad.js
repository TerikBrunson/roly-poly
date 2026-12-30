import { THREE, dist, pick, rnd, sfx, esc, clamp } from '../engine.js';
import { Items, towards, keepNearest } from './kit.js';
const KIND = { tomato: { hp: 1, v: 30, bite: .035, s: 1.7 }, carrot: { hp: 1, v: 21, bite: .05, s: 1.9 }, broccoli: { hp: 3, v: 15, bite: .08, s: 2.3 }, pumpkin: { hp: 14, v: 10, bite: .2, s: 4 } };
export default {
  id: 'salad', name: 'Salad Attack', color: '#2f7a33', ink: '#ffffff', icon: 'broccoli', tag: 'Vegetables are marching on the restaurants. Flatten them.',
  how: ['Roll over the vegetables before they turn your restaurants into salad bars.', 'Broccoli needs a few hits. Body slam hits harder and wider.', 'After each wave, pick an upgrade.', 'Lose every restaurant and the town goes vegan.'],
  look: { sky: '#d6f5c4', grass: '#86c95c', hat: 'helmet', shirt: '#d42a26' }, unit: v => `${v} wave${v === 1 ? '' : 's'}`,
  start(g) {
    const guard = keepNearest(g, 5).map(s => ({ s, hp: 1 })), mid = { x: guard.reduce((a, o) => a + o.s.x, 0) / guard.length, z: guard.reduce((a, o) => a + o.s.z, 0) / guard.length };
    let wave = 0, foes = [], queue = [], gapT = 0, squashed = 0, cool = 0, power = 1, slamR = 62, slamT = 4, turret = 0, shots = [], rest = .6; g.size = .35; g.speed = 105; g.zoomBy = 1.05;
    const splat = { tomato: '#e8352b', carrot: '#ff8a1f', broccoli: '#3fa04a', pumpkin: '#f07a1a' };
    const slam = g.button('Body slam', () => { if (cool > 0) return; cool = slamT; g.jump = .5; sfx.whoosh(); });
    const next = () => { wave++; const n = 5 + wave * 4; queue = Array.from({ length: n }, (_, i) => wave % 4 === 0 && i === 0 ? 'pumpkin' : Math.random() < Math.min(.4, wave * .06) ? 'broccoli' : Math.random() < .5 ? 'tomato' : 'carrot'); g.toast(wave % 4 === 0 ? `Wave ${wave}: something big is coming` : `Wave ${wave}`); };
    const live = () => guard.filter(o => o.hp > 0);
    function spawn(type) { const k = KIND[type], a = Math.random() * 6.28 , far = 230 + Math.random() * 70, m = g.food(type, k.s); g.scene.add(m); foes.push({ type, m, ...k, hp: Math.ceil(k.hp * (1 + wave * .07)), x: mid.x + Math.cos(a) * far, z: mid.z + Math.sin(a) * far, hurt: 0, seed: Math.random() * 9 }); }
    function hit(f, n) { f.hp -= n; f.hurt = .3; if (f.hp > 0) { sfx.bonk(); return; } foes = foes.filter(o => o !== f); g.remove(f.m); squashed++; sfx.chomp(); g.burst(f.x, 8, f.z, f.type === 'pumpkin' ? 50 : 12, [splat[f.type], '#fff4e2'], 30, f.s * .6); if (f.type === 'pumpkin') { g.shake(10); g.toast('The big one is down!'); } }
    const UP = [
      { name: 'Second helping', note: 'He gets bigger and hits harder', go: () => { g.size += .22; power++; } },
      { name: 'Greased belly', note: 'Rolls faster', go: () => g.speed += 14 },
      { name: 'Bigger slam', note: 'Body slam reaches farther', go: () => slamR += 24 },
      { name: 'Quick slam', note: 'Body slam recharges faster', go: () => slamT = Math.max(1.4, slamT * .72) },
      { name: 'Ketchup cannon', note: 'Restaurants squirt back', go: () => turret++ },
      { name: 'Repair crew', note: 'Every restaurant still open is fixed', go: () => live().forEach(o => o.hp = 1) },
      { name: 'Grand reopening', note: 'One lost restaurant comes back', only: () => live().length < guard.length, go: () => { const o = guard.find(o => o.hp <= 0); if (o) { o.hp = 1; o.s.hut.material.color.set('#ffffff'); o.s.top.visible = true; g.remove(o.salad); } } },
    ];
    return {
      update(dt) {
        cool -= dt; rest -= dt;
        if (g.jump > 0) { g.jump -= dt; g.flying = Math.sin(clamp(1 - g.jump / .5, 0, 1) * 3.14) * 46; if (g.jump <= 0) { g.flying = 0; sfx.crush(); g.shake(9); g.burst(g.pos.x, 3, g.pos.z, 26, ['#e6dccb', '#fff'], 60, 1.4); for (const f of [...foes]) if (dist(f, g.pos) < slamR + g.R) hit(f, 2 + power); } }
        if (rest <= 0 && !wave) next();
        gapT -= dt; if (queue.length && gapT <= 0) { spawn(queue.shift()); gapT = Math.max(.25, 1.3 - wave * .08); }
        for (const f of [...foes]) {
          const goal = live().sort((a, b) => dist(a.s, f) - dist(b.s, f))[0]; if (!goal) break; const d = dist(goal.s, f); f.hurt -= dt;
          if (d > 17 + f.s * 3) { f.x += (goal.s.x - f.x) / d * f.v * dt; f.z += (goal.s.z - f.z) / d * f.v * dt; }
          else { goal.hp -= f.bite * dt; if (goal.hp <= 0) { goal.s.hut.material.color.set('#4fa845'); goal.s.top.visible = false; goal.salad = g.food('broccoli', 2.4); goal.salad.position.set(goal.s.x, 24, goal.s.z); g.scene.add(goal.salad); sfx.bad(); g.shake(8); g.toast(`${goal.s.p.name} is a salad bar now`); } }
          f.m.position.set(f.x, 6 * f.s + Math.abs(Math.sin(g.time * 7 + f.seed)) * 3, f.z); f.m.rotation.set(0, Math.atan2(goal.s.x - f.x, goal.s.z - f.z), Math.sin(g.time * 7 + f.seed) * .16); f.m.scale.setScalar(f.s * (f.hurt > 0 ? .8 : 1));
          if (dist(f, g.pos) < g.R + 5 * f.s && f.hurt <= 0 && (g.flying || 0) < 12) { hit(f, power); if (f.hp > 0) { const a = dist(f, g.pos) || 1, push = f.type === 'pumpkin' ? 1 : 26; if (f.type === 'pumpkin') { g.vel.x = (g.pos.x - f.x) / a * 170; g.vel.z = (g.pos.z - f.z) / a * 170; } else { f.x += (f.x - g.pos.x) / a * push; f.z += (f.z - g.pos.z) / a * push; } } }
        }
        if (turret) for (const o of live()) { o.fire = (o.fire || 0) - dt; const f = foes.filter(f => dist(f, o.s) < 130).sort((a, b) => dist(a, o.s) - dist(b, o.s))[0]; if (f && o.fire <= 0) { o.fire = 2.6 / turret; const m = g.food('sauce', .9); g.scene.add(m); shots.push({ m, f, x: o.s.x, z: o.s.z, t: 0 }); } }
        for (const s of [...shots]) { s.t += dt; const d = dist(s, s.f) || 1; s.x += (s.f.x - s.x) / d * Math.min(d, 160 * dt); s.z += (s.f.z - s.z) / d * Math.min(d, 160 * dt); s.m.position.set(s.x, 16, s.z); s.m.rotation.x += dt * 12; if (d < 8 || s.t > 3) { if (s.f.hp > 0 && d < 8) hit(s.f, 1); g.remove(s.m); shots = shots.filter(o => o !== s); } }
        for (const o of guard) o.s.ring.material.color.set(o.hp <= 0 ? '#4fa845' : o.hp < .4 ? '#ff2b2b' : o.hp < 1 ? '#ffc21a' : '#ffffff');
        const boss = [...foes].sort((a, b) => Math.min(...live().map(o => dist(o.s, a))) - Math.min(...live().map(o => dist(o.s, b))))[0]; g.target = boss ? { x: boss.x, z: boss.z, color: '#2f7a33' } : null; g.boss = boss;
        slam.set(cool > 0 ? 'Getting up' : 'Body slam', cool <= 0);
        g.hud([['wave', wave || 1], ['squashed', squashed], ['still coming', foes.length + queue.length]]);
        g.side(guard.map(o => `<div class="bag" style="--c:${o.hp <= 0 ? '#3f7a2a' : o.hp < .4 ? '#d42a26' : '#b4501f'};--k:${Math.max(0, o.hp).toFixed(2)}"><b>${esc(o.s.p.name)}</b><span>${o.hp <= 0 ? 'Salad bar' : o.hp < .4 ? 'In trouble' : 'Open'}</span><i></i></div>`).join(''));
        if (!live().length) return g.end({ title: 'The town went vegan', lost: true, score: wave - 1, lines: [`${squashed} vegetables flattened`, `Held out until wave ${wave}`] });
        if (wave && !foes.length && !queue.length) { sfx.win(); const options = UP.filter(u => !u.only || u.only()).sort(() => Math.random() - .5).slice(0, 3); g.ask({ title: `Wave ${wave} squashed`, note: 'Pick one.', options }, i => { options[Math.max(0, i)].go(); next(); }); }
      },
      dots: () => [...guard.map(o => ({ x: o.s.x, z: o.s.z, color: o.hp <= 0 ? '#3f7a2a' : '#d42a26', r: 11, cling: 1 })), ...foes.map(f => ({ x: f.x, z: f.z, color: splat[f.type], r: f.type === 'pumpkin' ? 12 : 6, cling: 1 }))],
      bot: () => { if (g.boss && dist(g.boss, g.pos) < 60) document.querySelector('#moves button:not(:disabled)')?.click(); return towards(g, g.boss || mid); },
    };
  },
};
