import { THREE, dist, pick, rnd, sfx, clamp } from '../engine.js';
import { Items, TYPES } from './kit.js';
export default {
  id: 'flood', name: 'Milkshake Flood', color: '#ff9cc4', ink: '#2b1238', icon: 'icecream', tag: 'The milkshake factory burst. Roll north and do not stop.',
  how: ['He rolls by himself. You only steer left and right.', 'Small buildings crumble but slow him down. Big ones stop him dead, so go round.', 'Five snacks fill the burp. Let it rip to blast straight through anything.', 'Hold up to push harder: it is quicker, but burns snacks.'],
  look: { sky: '#ffd6e8', tint: '#ffe3ee', shirt: '#2f8fd8', hat: 'goggles' }, unit: v => `${Math.round(v)} m`,
  start(g) {
    g.size = .2; g.floats = true; const from = { ...g.pos }, items = new Items(g, { scale: 1.5 }); let front = g.pos.z + 170, far = 0, snacks = 0, laid = g.pos.z - 90, grip = 1, eaten = 0, blasts = 0, zip = 0;
    const milk = new THREE.Mesh(new THREE.BoxGeometry(2600, 26, 1400), new THREE.MeshLambertMaterial({ color: '#ff9cc4' })), foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshLambertMaterial(), 150), T = new THREE.Object3D(); foam.frustumCulled = false; g.scene.add(milk, foam);
    for (let i = 0; i < 150; i++) foam.setColorAt(i, new THREE.Color(i % 5 === 0 ? '#ffffff' : i % 3 ? '#ffb3d1' : '#ff86b6'));
    const cherry = g.food('icecream', 5); cherry.rotation.z = .5; g.scene.add(cherry);
    g.world.rule = s => !g.dashing && s.size > 40;
    const burp = g.button('Burp', () => { if (snacks < 5) return; snacks -= 5; blasts++; g.dash(1.1, 270); g.burst(g.pos.x, 10, g.pos.z + 20, 30, ['#c8f56a', '#fff'], 50, 1.4); g.toast('Buuuurp!', 900); });
    return {
      steer(w) { const push = w.z < -.3 && snacks > 0 ? 1.22 : 1; zip = push; const x = w.x * .95, z = -1; const d = Math.hypot(x, z); return { x: x / d * push, z: z / d * push }; },
      onCrush(list) { grip = Math.max(.45, grip - .05 * Math.min(4, list.length)); },
      onWall(b, into) { if (into < -40) { sfx.bonk(); g.shake(4); g.dude.wobble = .15; g.float('Too big!', g.pos.x, g.pos.z, 'bad'); } const v = g.vel, d = v.x * b.nx + v.z * b.nz; v.x -= b.nx * d * 1.2; v.z -= b.nz * d * 1.2; if (Math.abs(b.nz) > .5) { // square on: slip along the wall, the way he is steering or else round the nearer corner
          let side = Math.sign(g.wish().x); if (!side) { side = 1; for (const s of g.world.near('solids', g.pos.x, g.pos.z - g.R, g.R)) if (!s.down && s.size > 40) { const xs = s.ring.map(p => p[0]); side = g.pos.x - Math.min(...xs) < Math.max(...xs) - g.pos.x ? -1 : 1; break; } } v.x = side * 105; v.z = -30; } },
      update(dt) {
        far = Math.max(far, from.z - g.pos.z); grip = Math.min(1, grip + dt * .4); if (zip > 1) snacks = Math.max(0, snacks - dt * .8); g.speed = 98 * grip;
        items.update(it => { snacks = Math.min(10, snacks + 1); eaten++; grip = Math.min(1.25, grip + .12); g.size = Math.min(1, g.size + .008); sfx.coin(); g.chewing = g.time + .3; }, 12);
        for (const it of [...items.all]) if (it.z > front) items.drop(it);
        while (laid > g.pos.z - 900) { laid -= rnd(45, 85); const x = g.pos.x + rnd(-190, 190), n = 1 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) items.add(pick(TYPES), x + i * 20, laid - i * 14); }
        for (const s of g.list) if (!s.fed && dist(s, g.pos) < 30 + g.R) { s.fed = true; snacks = Math.min(10, snacks + 5); grip = 1.25; sfx.good(); g.float('Takeaway! Burp ready', s.x, s.z, 'good'); s.ring.material.color.set('#8d8792'); }
        const v = Math.min(140, 54 + g.time * .42); front -= v * dt; if (front - g.pos.z > 210) front = g.pos.z + 210; const gap = front - g.pos.z - g.R;
        burp.set(snacks >= 5 ? 'Burp' : `${Math.floor(snacks)} of 5`, snacks >= 5); g.seat = { x: g.vel.x * .2, z: -45 };
        g.hud([['metres', Math.round(far)], ['snacks', Math.floor(snacks)], ['behind you', `${Math.max(0, Math.round(gap))} m`, gap < 70 ? 'hot' : '']], ['Burp', snacks / 5, '#5a8a1a']);
        if (gap < 60 && g.time % 1 < dt) sfx.bonk(); if (gap <= -4) { sfx.bad(); g.burst(g.pos.x, 10, g.pos.z, 40, ['#ff9cc4', '#fff'], 50, 1.6); g.end({ title: 'Swallowed by a milkshake', lost: far < 1500, score: far, lines: [`${eaten} snacks grabbed on the run`, `${blasts} burp${blasts === 1 ? '' : 's'} let rip`, `The wave was doing ${Math.round(v * 2.237)} mph`] }); }
      },
      draw(dt, now) {
        const x0 = Math.round(g.pos.x / 40) * 40; milk.position.set(g.pos.x, 11, front + 712); cherry.position.set(g.pos.x + 90, 34 + Math.sin(now / 500) * 5, front + 70);
        for (let i = 0; i < 150; i++) { const row = i % 3, x = x0 + ((i / 3 | 0) - 25) * 40 + row * 14, r = 20 + Math.sin(i * 7.1) * 6 - row * 3; T.position.set(x, 10 + Math.sin(now / 260 + i) * 6 + row * 5, front + row * 24 + Math.sin(now / 340 + i * 2) * 8); T.scale.set(r * 1.3, r, r); T.updateMatrix(); foam.setMatrixAt(i, T.matrix); } foam.instanceMatrix.needsUpdate = true;
      },
      dots: () => [...items.all.map(i => ({ x: i.x, z: i.z, color: '#b4501f', r: 5, bare: 1 })), ...g.list.filter(s => !s.fed).map(s => ({ x: s.x, z: s.z, color: '#ffc21a' })), ...Array.from({ length: 13 }, (_, i) => ({ x: g.pos.x + (i - 6) * 110, z: front + 40, color: '#ff5fa2', r: 22, bare: 1 }))],
      bot() { const it = items.all.filter(i => i.z < g.pos.z - 20 && i.z > g.pos.z - 260).sort((a, b) => Math.abs(a.x - g.pos.x) - Math.abs(b.x - g.pos.x))[0]; if (snacks >= 5) document.querySelector('#moves button:not(:disabled)')?.click(); return { x: it ? clamp((it.x - g.pos.x) / 40, -1, 1) : 0, z: 0 }; },
    };
  },
};
