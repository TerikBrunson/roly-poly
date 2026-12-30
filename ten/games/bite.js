import { THREE, label, dist, pick, sfx, clamp, esc } from '../engine.js';
import { question } from '../rules.js';
import { toy, towards } from './kit.js';
export default {
  id: 'bite', name: 'Bigger Bite', color: '#e5322d', ink: '#ffffff', icon: 'burger', tag: 'Two dishes drop from the sky. Roll to the right one, fast.',
  how: ['Read the question, then roll onto the dish you think wins.', 'The real numbers show after every answer, so you get sharper as you go.', 'Three wrong and you are out. Questions get closer and quicker.'],
  look: { sky: '#ffd0c2', grass: '#a4d86e', hat: 'chef', shirt: '#ffc21a' }, unit: v => `${v} points`,
  start(g) {
    const near = g.byDistance().slice(0, 14), dishes = near.flatMap(s => s.items.map(i => ({ ...i, type: s.type }))).filter((d, i, l) => l.findIndex(o => o.name === d.name) === i);
    let round = 0, lives = 3, points = 0, streak = 0, best = 0, q = null, plates = [], left = 0, limit = 9, wait = 1.2, right = 0, mid = 0; g.size = .3; g.speed = 118; g.hideNames = true;
    const wipe = () => { for (const p of plates) for (const o of [p.m, p.tag, p.ring, p.disk]) g.remove(o); plates = []; };
    function ask() {
      wipe(); q = question(dishes, round); if (!q) return g.end({ title: 'That is the whole menu', score: points, lines: [] }); round++; limit = left = Math.max(4.2, 9 - round * .28);
      const tall = innerWidth < innerHeight, spots = tall ? [[-62, -78], [62, -78], [0, 108]] : [[-150, 0], [150, 0], [0, -140]], cols = ['#2f8fd8', '#ff8a1f', '#7a2f8f'];
      mid = g.pos.x; plates = q.set.map((d, i) => { const x = g.pos.x + spots[i][0], z = g.pos.z + spots[i][1], disk = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 3, 40), new THREE.MeshLambertMaterial({ color: cols[i] })); disk.position.set(x, 2, z); disk.receiveShadow = true; g.world.clear(x, z, 40); const m = g.food(toy(d.name, d.type), 3), ring = g.ringAt(x, z, 38, '#ffffff'), tag = label(d.name, { bg: cols[i], high: 1 }); g.scene.add(disk, m, tag); return { d, i, x, z, m, ring, disk, tag, fall: 260 + i * 60, high: 1 }; });
    }
    function answer(i) {
      const ok = i === q.win; wait = ok ? 1.9 : 2.8; g.vel.x *= .3; g.vel.z *= .3;
      if (ok) { streak++; right++; best = Math.max(best, streak); const won = 100 + Math.round(left / limit * 50) + 20 * Math.min(10, streak - 1); points += won; g.size = Math.min(1.7, g.size + .06); g.chewing = g.time + 1; sfx.good(); g.float(`+${won}`, plates[i].x, plates[i].z, 'good'); g.burst(plates[i].x, 16, plates[i].z, 26, ['#ffc21a', '#fff', '#e5322d'], 40); }
      else { streak = 0; lives--; g.size = Math.max(.1, g.size - .12); sfx.bad(); g.shake(7); g.float(i < 0 ? 'Too slow' : 'Nope', g.pos.x, g.pos.z, 'bad'); }
      for (const p of plates) { g.remove(p.tag); p.tag = label(`${p.d.name}: ${q.ask.show(p.d)}`, { bg: p.i === q.win ? '#2f7a33' : '#2b1238', high: 1 }); g.scene.add(p.tag); p.ring.material.color.set(p.i === q.win ? '#35c04a' : '#8d8792'); }
      left = 0; if (!lives) g.end({ title: right > 14 ? 'Walking menu' : right > 6 ? 'Knows his food' : 'Needs more field work', lost: right < 5, score: points, wait: 2600, lines: [`${right} right answers`, `Longest streak ${best}`, `Last one: ${q.set[q.win].name}, ${q.ask.show(q.set[q.win])}`] });
    }
    return {
      update(dt) {
        if (wait > 0) { wait -= dt; if (wait <= 0) ask(); }
        else if (left > 0) { left -= dt; const hit = plates.find(p => p.fall < 30 && dist(p, g.pos) < 32 + g.R * .4); if (hit) answer(hit.i); else if (left <= 0) answer(-1); }
        for (const p of plates) { if (p.fall > 0) { p.fall = Math.max(0, p.fall - dt * 420); if (!p.fall) { g.shake(3); sfx.bonk(); g.burst(p.x, 3, p.z, 8, ['#fff'], 24); } } }
        g.hud([['points', points], ['lives', lives, lives === 1 ? 'hot' : ''], ['streak', streak]], left > 0 ? ['Time', left / limit, '#b4501f'] : null); g.side(q ? `<h2 class="ask">${esc(q.ask.q)}</h2>` : '<h2 class="ask">Get ready</h2>'); g.target = null; g.seat = { x: g.vel.x * .08, z: g.vel.z * .08 }; g.zoomBy = innerWidth < innerHeight ? .95 : 1.5;
      },
      draw(dt, now) { const high = g.far * (innerWidth < innerHeight ? .03 : .04); for (const p of plates) { p.m.position.set(p.x, 22 + p.fall + Math.sin(now / 300 + p.i) * 2, p.z); p.m.rotation.y = now / 700; const fit = Math.min(1, (innerWidth < innerHeight ? 215 : 330) / (high * p.tag.ratio)); p.tag.scale.set(high * p.tag.ratio * fit, high * fit, 1); p.tag.position.set(innerWidth < innerHeight ? mid + (p.x - mid) * .5 : p.x, 58 + p.fall * .3, p.z + (innerWidth < innerHeight ? p.i % 2 * 44 - 10 : 0)); } },
      dots: () => plates.map(p => ({ x: p.x, z: p.z, r: 14, color: '#' + p.disk.material.color.getHexString() })),
      bot: () => left > 0 && q ? towards(g, plates[q.win]) : { x: 0, z: 0 },
    };
  },
};
