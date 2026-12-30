import { THREE, dist, sfx, clamp } from '../engine.js';
import { par, golfWord } from '../rules.js';
import { toy } from './kit.js';
const G = 120;
export default {
  id: 'golf', name: 'Food Golf', color: '#8ed65e', ink: '#2b1238', icon: 'flag', tag: 'He is the ball. The restaurants are the holes.',
  how: ['Pull back anywhere on the screen and let go, like a slingshot.', 'Loft flies over buildings. Roll stays low and smashes through them, losing speed.', 'Stop inside the ring, or roll into it slowly enough, to sink it.', 'Landing in water costs a stroke. Six holes. He eats at each one, and heavier balls roll farther.'],
  look: { sky: '#c8f0ff', grass: '#7fd05a', hat: 'visor', shirt: '#ffffff' }, unit: v => v === 0 ? 'even par' : v > 0 ? `${v} over par` : `${-v} under par`, low: true,
  start(g) {
    const HOLES = 6, used = new Set(); let n = 0, total = 0, strokes = 0, hole = null, parNow = 2, vy = 0, moving = false, loft = true, aim = null, from = { ...g.pos }, flag = null, card = [], idle = 0, bounced = 0;
    g.size = .25; g.hideNames = true; const swap = g.button('Loft', () => { loft = !loft; swap.set(loft ? 'Loft' : 'Roll'); }, 'alt');
    const dots = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false })); m.renderOrder = 6; m.visible = false; g.scene.add(m); return m; }), land = g.ringAt(0, 0, 22, '#ffffff'); land.visible = false;
    const flight = p => ({ v: 70 + 190 * p, up: 34 + 86 * p }), rollV = p => 60 + 330 * p;
    function tee() {
      from = { ...g.pos }; strokes = 0; const l = g.byDistance().filter(s => !used.has(s)), ok = l.filter(s => dist(s, g.pos) > 230 && dist(s, g.pos) < 720); hole = ok[Math.random() * Math.min(5, ok.length) | 0] || l.at(-1) || g.byDistance().at(-1); used.add(hole); g.onlyName = hole; n++; parNow = par(dist(hole, g.pos));
      g.remove(flag); flag = g.food('flag', 1.5); flag.position.set(hole.x + 12, 0, hole.z + 12); g.scene.add(flag); g.toast(`Hole ${n}: ${hole.p.name}, par ${parNow}`);
    }
    tee();
    const shoot = (dir, p) => {
      if (moving || g.over) return; moving = true; bounced = 0; idle = 0; strokes++; from = { ...g.pos }; const f = flight(p), v = loft ? f.v : rollV(p); g.vel.x = Math.sin(dir) * v; g.vel.z = Math.cos(dir) * v; vy = loft ? f.up : 0; g.flying = loft ? .1 : 0; sfx.whoosh(); g.burst(g.pos.x, 3, g.pos.z, 10, ['#e6dccb'], 24);
    };
    const pull = d => { const len = Math.hypot(d.x, d.y); return len < 14 ? null : { dir: Math.atan2(-d.x, -d.y), p: clamp((len - 14) / 150, .04, 1) }; };
    function rest() { moving = false; g.vel.x = g.vel.z = 0; g.flying = 0; if (g.wet) { strokes++; sfx.bad(); g.toast('Splash! One extra stroke.'); Object.assign(g.pos, from); } else if (strokes >= parNow + 4) { g.toast('Close enough. The next hole is waiting.'); sink(true); } }
    function sink(gaveUp) {
      moving = false; g.vel.x = g.vel.z = 0; g.flying = 0; const over = strokes - parNow; total += over; card.push(`${hole.p.name}: ${strokes} (par ${parNow})`); g.size += .13; g.chewing = g.time + 1.2;
      if (!gaveUp) { sfx.win(); g.float(strokes === 1 ? 'Hole in one!' : golfWord(over), hole.x, hole.z, over <= 0 ? 'good' : 'bad'); g.burst(hole.x, 20, hole.z, 40, ['#ffc21a', '#e5322d', '#2f8fd8', '#fff'], 48, 1.3); }
      if (n >= HOLES) return g.end({ title: total < 0 ? 'Under par, over weight' : total === 0 ? 'Right on par' : 'In the clubhouse', score: total, wait: 1500, lines: card }); tee();
    }
    const show = a => { aim = a; const on = !!a && !moving; for (const [i, m] of dots.entries()) { m.visible = on; if (!on) continue; const u = (i + 1) / dots.length; let far, y = 5; if (loft) { const f = flight(a.p), t = 2 * f.up / G * u; far = f.v * t; y = 5 + f.up * t - G * t * t / 2; } else far = rollV(a.p) / 1.35 * u; m.position.set(g.pos.x + Math.sin(a.dir) * far, y, g.pos.z + Math.cos(a.dir) * far); m.scale.setScalar((g.far || 400) * .006 * (1.2 - u * .5)); } land.visible = on; if (on) { const e = dots.at(-1).position; land.position.set(e.x, 2, e.z); } };
    return {
      onDrag(d) { show(d && !moving ? pull(d) : null); }, onDrop(d) { const a = !d.cancelled && pull(d); show(null); if (a) shoot(a.dir, a.p); }, shoot,
      physics(dt) {
        if (!moving) { g.vel.x = g.vel.z = 0; return; }
        if (g.flying > 0) { vy -= G * dt; g.flying += vy * dt; if (g.flying <= 0) { if (vy < -40 && bounced++ < 1) { vy *= -.32; g.flying = .1; g.vel.x *= .6; g.vel.z *= .6; } else { g.flying = 0; vy = 0; } sfx.bonk(); g.shake(3); g.burst(g.pos.x, 2, g.pos.z, 8, ['#e6dccb'], 22); } }
        else { const k = Math.exp(-dt * (g.wet ? 3 : 1.35)); g.vel.x *= k; g.vel.z *= k; }
      },
      onCrush(list) { const k = .93 ** Math.min(4, list.length); g.vel.x *= k; g.vel.z *= k; },
      onWall(b, into) { const v = g.vel; v.x -= b.nx * into * 1.6; v.z -= b.nz * into * 1.6; sfx.bonk(); g.shake(3); },
      update(dt) {
        const d = dist(hole, g.pos), v = Math.hypot(g.vel.x, g.vel.z); hole.ring.material.color.set('#ffc21a');
        if (moving) { if (g.flying < 14 && d < 22 + g.R && v < 165) sink(); else if (!g.flying && v < 9) { idle += dt; if (idle > .15) rest(); } }
        const far = dist(hole, g.pos); g.zoomBy = moving ? clamp(1.4 + (g.flying || 0) / 70, 1.4, 2.4) : clamp(far / 165, 1.2, 3.6); g.seat = moving ? { x: g.vel.x * .25, z: g.vel.z * .25 } : { x: (hole.x - g.pos.x) * .42, z: (hole.z - g.pos.z) * .42 }; g.target = { x: hole.x, z: hole.z, color: '#d42a26' }; g.range = Math.max(400, far * 1.2);
        g.hud([['hole', `${n} of ${HOLES}`], ['strokes', `${strokes}, par ${parNow}`], ['total', total === 0 ? 'Even' : total > 0 ? `+${total}` : total]]); swap.set(loft ? 'Loft' : 'Roll', !moving);
      },
      draw() { flag.scale.setScalar(Math.max(1.2, g.far / 330)); },
      dots: () => [{ x: hole.x, z: hole.z, color: '#d42a26', r: 13, cling: 1 }],
      bot() { if (!moving) { const d = dist(hole, g.pos), dir = Math.atan2(hole.x - g.pos.x, hole.z - g.pos.z); loft = d > 110; let p = 1; if (loft) { for (p = .04; p < 1; p += .02) { const f = flight(p); if (f.v * 2 * f.up / G * 1.12 >= d) break; } } else p = clamp((d * 1.35 + 40 - 60) / 330, .04, 1); shoot(dir, Math.min(1, p)); } return { x: 0, z: 0 }; },
    };
  },
};
