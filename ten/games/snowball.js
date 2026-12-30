import { THREE, dist, pick, rnd, sfx, clock, clamp } from '../engine.js';
import { grow } from '../rules.js';
import { Items, TYPES, towards } from './kit.js';
const MAX = 320, STEPS = [[13, 'a minivan'], [18, 'a house'], [26, 'a restaurant'], [36, 'a supermarket'], [50, 'a city block'], [70, 'the mayor’s problem'], [95, 'most weather']];
const feet = R => Math.round(R * 2 * 3.281);
export default {
  id: 'snowball', name: 'Snowball', color: '#c9b3e6', ink: '#2b1238', icon: 'donut', tag: 'He is sticky. Roll up snacks, then cars, then the whole town.',
  how: ['Everything smaller than him sticks. Everything bigger stops him cold.', 'Start with snacks and sheds, then come back for the big stuff.', 'Get big enough and even the restaurants come along.'],
  look: { sky: '#e6dcff', grass: '#a9e08a', shirt: '#2f8fd8', hat: 'party' }, unit: v => `${Math.round(v)} ft wide`,
  start(g) {
    let R = 9, left = 150, n = 0, step = 0, shops = 0; const items = new Items(g), stuck = [], home = { ...g.pos };
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAX), T = new THREE.Object3D(); mesh.frustumCulled = false; mesh.castShadow = true; mesh.count = 0; mesh.setColorAt(0, new THREE.Color('#fff')); g.dude.tilt.add(mesh);
    const foods = []; let laid = 0, drawn = 0;
    const place = i => { const s = stuck[i]; T.position.copy(s.dir).multiplyScalar(g.R * s.out); T.quaternion.setFromUnitVectors(UP, s.dir); T.rotateY(s.turn); T.scale.set(...s.size); T.updateMatrix(); mesh.setMatrixAt(i, T.matrix); };
    const UP = new THREE.Vector3(0, 1, 0);
    function stick(color, size, x, z) {
      // It lands on the side that touched it, in the ball's own turning frame.
      const dir = new THREE.Vector3(x - g.pos.x, rnd(-.8, .1) * g.R, z - g.pos.z).normalize().applyQuaternion(g.dude.tilt.quaternion.clone().invert()), k = Math.min(size * .42, g.R * .5), i = laid++ % MAX;
      stuck[i] = { dir, out: rnd(.93, 1.03), turn: Math.random() * 6, size: [k * rnd(.8, 1.3), k * rnd(.7, 1.3), k * rnd(.8, 1.2)] }; mesh.setColorAt(i, new THREE.Color(color)); mesh.count = Math.min(MAX, laid); place(i); mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
    function stickFood(type, x, z, scale) { const m = g.food(type, scale), dir = new THREE.Vector3(x - g.pos.x, rnd(-.6, .4) * g.R, z - g.pos.z).normalize().applyQuaternion(g.dude.tilt.quaternion.clone().invert()); m.userData.dir = dir; m.quaternion.setFromUnitVectors(UP, dir); m.position.copy(dir).multiplyScalar(g.R); g.dude.tilt.add(m); foods.push(m); if (foods.length > 45) foods.shift().removeFromParent(); }
    const seed = (min = 0, max = 420) => { const s = g.street(min, max); items.add(pick(TYPES), s.x, s.z, {}, rnd(1, 1.6)); }; for (let i = 0; i < 90; i++) seed();
    const fits = size => size < R * 2.1; g.world.rule = s => !fits(s.size); let warned = -9;
    return {
      onCrush(list) { for (const s of list) { R += grow(R, s.size); n++; for (let i = 0; i < Math.min(5, 1 + s.size / 14); i++) stick(i % 3 === 2 ? '#e8e0d0' : '#' + s.color.getHexString(), Math.min(22, s.size * .6), s.at[0] + rnd(-9, 9), s.at[1] + rnd(-9, 9)); } },
      onCars(c) { R += .25 * c; n += c; stick(pick(['#e5322d', '#ffc21a', '#2f8fd8', '#ffffff']), 14, g.pos.x + g.vel.x, g.pos.z + g.vel.z); },
      update(dt) {
        left -= dt; g.size = (R - 8.5) / 16; g.speed = 88 + R * 1.25; g.zoomBy = 1;
        items.update(it => { R += Math.min(.6, 6 / R); n++; sfx.coin(); stickFood(it.type, it.x, it.z, it.scale * .8); }, 8); if (items.all.length < 60) seed(150, 520);
        for (const s of g.list) if (!s.gone && R > 25 && dist(s, g.pos) < R + 10) { s.gone = true; shops++; R += 26 / R; sfx.good(); g.shake(6); g.float(`${s.p.name} came along`, s.x, s.z, 'good'); stickFood(s.type, s.x, s.z, 3.2); stick('#fff4e2', 26, s.x, s.z); }
        if (step < STEPS.length && R * 2 > STEPS[step][0] * 2) { g.toast(`Now bigger than ${STEPS[step][1]}`); sfx.win(); step++; }
        const next = STEPS[step]; g.hud([['wide', `${feet(R)} ft`], ['left', clock(left), left < 20 ? 'hot' : ''], ['stuck on', n]], next ? [`Next: ${next[1]}`, (R - (STEPS[step - 1]?.[0] || 9)) / (next[0] - (STEPS[step - 1]?.[0] || 9)), '#7a2f8f'] : null);
        if (left <= 0) g.end({ title: R > 50 ? 'What have you done' : R > 26 ? 'Magnificent lump' : 'A modest lump', score: feet(R), lines: [`${n} things stuck to him`, `${shops} whole restaurant${shops === 1 ? '' : 's'}`, `Bigger than ${STEPS[Math.max(0, step - 1)][1]}`] });
      },
      onWall(b, into) { if (into < -40 && g.time - warned > 1.2) { warned = g.time; sfx.bonk(); g.shake(4); g.dude.wobble = .16; g.float('Too big', g.pos.x, g.pos.z, 'bad'); } const v = g.vel, d = v.x * b.nx + v.z * b.nz; v.x -= b.nx * d * 1.35; v.z -= b.nz * d * 1.35; },
      draw() { if (Math.abs(g.R - drawn) > .4) { drawn = g.R; for (let i = 0; i < mesh.count; i++) place(i); mesh.instanceMatrix.needsUpdate = true; for (const m of foods) m.position.copy(m.userData.dir).multiplyScalar(g.R); } },
      dots: () => [...items.all.map(i => ({ x: i.x, z: i.z, color: '#b4501f', r: 4, bare: 1 })), ...g.list.filter(s => !s.gone).map(s => ({ x: s.x, z: s.z, color: R > 25 ? '#2f9a3a' : '#8d8792' }))],
      bot: () => towards(g, (R > 25 && g.byDistance().find(s => !s.gone)) || items.nearest() || home),
    };
  },
};
