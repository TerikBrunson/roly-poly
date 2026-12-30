// The little dude in 3D. `bulk` 0 is skinny, 1 is a perfect ball, and he can keep going past that.
import * as THREE from './vendor/three.module.min.js';

const SKIN = '#f3b68a', INK = '#2b1238', RED = '#e5322d', BLUE = '#2c62bd', HAIR = '#5b2c17';
const toon = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: 0, ...more }); // soft and slightly shiny, like a vinyl toy
const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const ball = new THREE.SphereGeometry(1, 40, 28), up = new THREE.Vector3(0, 1, 0);
const mesh = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };

export const radius = bulk => 8.5 + bulk * 16;

export class Hero {
  constructor(tint = RED) {
    this.tint = tint; this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt);
    this.canvas = document.createElement('canvas'); this.canvas.width = 512; this.canvas.height = 256;
    this.shirt = new THREE.CanvasTexture(this.canvas); this.shirt.colorSpace = THREE.SRGBColorSpace;
    this.body = mesh(ball, toon('#ffffff', { map: this.shirt })); this.line = mesh(ball, ink); this.line.castShadow = false;
    this.head = new THREE.Group();
    const skin = toon(SKIN), dark = new THREE.MeshBasicMaterial({ color: INK });
    this.mouth = mesh(ball, new THREE.MeshBasicMaterial({ color: '#7a1220' }), 0, -1.7, 4.55, 1.5, .5, .6);
    this.head.add(mesh(ball, skin, 0, 0, 0, 5), Object.assign(mesh(ball, ink, 0, 0, 0, 5.35), { castShadow: false }),
      mesh(new THREE.SphereGeometry(5.25, 28, 14, 0, Math.PI * 2, 0, Math.PI * .44), toon(HAIR), 0, .35, -.5),
      mesh(ball, toon(HAIR), 1.2, 5, 1.6, 2, 1.3, 1.8), mesh(ball, skin, 0, -.2, 5, .9),
      mesh(ball, dark, -1.8, .7, 4.55, .62, .9, .4), mesh(ball, dark, 1.8, .7, 4.55, .62, .9, .4),
      mesh(ball, skin, -5, 0, 0, 1.1), mesh(ball, skin, 5, 0, 0, 1.1), this.mouth);
    this.cheeks = [-1, 1].map(s => mesh(ball, toon('#ee8f74'), s * 3.2, -1.2, 3.5, 1.2)); this.head.add(...this.cheeks);
    const limb = (color, thick, end, endMat, ex, ez) => { const g = new THREE.Group(), stick = mesh(new THREE.CapsuleGeometry(thick, 1, 6, 12), toon(color)); g.stick = stick; g.end = mesh(ball, endMat, 0, 0, 0, end, end * .8, end * ez); g.ex = ex; g.add(stick, g.end); return g; };
    this.arms = [-1, 1].map(() => limb(SKIN, 1.6, 2.1, skin, 0, 1)); this.legs = [-1, 1].map(() => limb(BLUE, 1.9, 2.3, toon(INK), 1, 1.5));
    this.tilt.add(this.body, this.line, this.head, ...this.arms, ...this.legs);
    this.bulk = -1; this.facing = 0; this.phase = 0; this.wobble = 0; this.tuck = 0; this.shape(0);
  }
  paint(b) { // shirt rides up as he grows
    const x = this.canvas.getContext('2d'), hem = 256 * Math.max(.36, .66 - .27 * b), belt = 256 * Math.min(.7, .67 + .04 * b);
    x.fillStyle = SKIN; x.fillRect(0, 0, 512, 256);
    x.fillStyle = this.tint; x.fillRect(0, 0, 512, hem); x.fillStyle = '#ffffff'; for (let y = 34; y < hem - 6; y += 34) x.fillRect(0, y, 512, 13);
    x.fillStyle = BLUE; x.fillRect(0, belt, 512, 256); x.fillStyle = '#1f478c'; x.fillRect(0, belt, 512, 7);
    if (belt - hem > 16) { x.fillStyle = '#b87348'; x.beginPath(); x.ellipse(128, (hem + belt) / 2 + 3, 4, 5, 0, 0, 7); x.fill(); }
    this.shirt.needsUpdate = true;
  }
  shape(b) {
    if (Math.abs(b - this.bulk) < .0005) return;
    this.bulk = b; const f = Math.min(1, b), R = this.R = radius(b), H = this.H = R * (1.12 - .12 * f), leg = this.leg = 8 - 4 * f;
    this.mid = leg + H; this.body.scale.set(R, H, R * (.86 + .14 * f)); this.line.scale.set(R + .4, H + .4, R * (.86 + .14 * f) + .4);
    const big = 1 + b * .35; this.head.scale.setScalar(big); this.headY = H + 3.4 * big - f * 3.6; this.head.position.set(0, this.headY, f * 1.5);
    for (const c of this.cheeks) c.scale.setScalar(.4 + f * 1.3);
    this.arms.forEach((g, i) => { const s = i ? 1 : -1, len = 9 + b * 3; g.position.set(s * R * (.8 + .1 * f), H * .42, 0); g.rest = s * (.5 + f * .9); g.stick.scale.set(1 + b * .5, len / 4.2, 1 + b * .5); g.stick.position.y = -len / 2; g.end.position.y = -len; });
    this.legs.forEach((g, i) => { const s = i ? 1 : -1, len = leg + H * .3; g.position.set(s * R * .42, -H * .7, 0); g.stick.scale.set(1 + b * .6, len / 4.8, 1 + b * .6); g.stick.position.y = -len / 2; g.end.position.set(0, -len + .6, 1); g.end.scale.setScalar(2.3 + b); });
    this.tilt.position.y = this.mid; this.paint(b);
  }
  /** vx, vz in metres a second. */
  move(dt, vx, vz, rolling) {
    const v = Math.hypot(vx, vz), q = this.tilt.quaternion;
    this.wobble *= Math.exp(-dt * 5); this.phase += dt * Math.min(17, 5 + v * .16);
    const bounce = Math.sin(this.phase * 1.6) * this.wobble, s = this.root.scale; s.set(1 - bounce * .5, 1 + bounce, 1 - bounce * .5);
    // Rolling, he tucks his head, arms and legs in; when he stops he pops back up onto his feet.
    this.tuck += ((rolling ? 1 : 0) - this.tuck) * Math.min(1, dt * 9); const t = this.tuck;
    this.head.position.y = this.headY - 6 * t; this.head.scale.setScalar((1 + this.bulk * .35) * (1 - .12 * t)); this.legs.forEach(g => { g.rotation.x = 0; g.scale.setScalar(1 - .85 * t); });
    this.arms.forEach((g, i) => { g.rotation.set(0, 0, g.rest + Math.sin(this.phase * .5) * .06 * (i ? 1 : -1)); g.scale.setScalar(1 - .6 * t); });
    if (rolling) {
      if (v > .5) { q.premultiply(TURN.setFromAxisAngle(AXIS.set(vz / v, 0, -vx / v), v * dt / this.H)); this.facing = Math.atan2(vx, vz); }
    } else q.slerp(TURN.setFromAxisAngle(up, this.facing), Math.min(1, dt * 9));
    this.tilt.position.y = this.mid + (this.H - this.mid) * t;
  }
  chew(open) { this.mouth.scale.y = .5 + open * 1.5; }
}
const TURN = new THREE.Quaternion(), AXIS = new THREE.Vector3();

export function sun(scene) {
  scene.add(new THREE.HemisphereLight('#fff6e4', '#a58fc4', 1.7));
  const light = new THREE.DirectionalLight('#fff0cf', 2.3); light.position.set(-120, 220, 110); scene.add(light, light.target);
  return light;
}

/** A small standing picture of him, for the first and last screens. */
export class Portrait {
  constructor() {
    this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true }); this.gl.setPixelRatio(Math.min(2, devicePixelRatio));
    this.scene = new THREE.Scene(); sun(this.scene); this.hero = new Hero(); this.scene.add(this.hero.root);
    this.camera = new THREE.PerspectiveCamera(28, 1, 1, 800); this.bulk = this.target = .1; this.canvas = this.gl.domElement;
  }
  show(el, still) {
    el.append(this.canvas); this.live = true; let last = performance.now();
    const frame = now => {
      if (!this.live) return;
      const dt = Math.min(.05, (now - last) / 1000), w = el.clientWidth, h = el.clientHeight; last = now;
      if (w && (w !== this.w || h !== this.h)) { this.w = w; this.h = h; this.gl.setSize(w, h, false); this.camera.aspect = w / h; }
      this.bulk += (this.target - this.bulk) * Math.min(1, dt * 6); if (this.shrink) this.target = Math.max(.08, this.target - dt * .06);
      this.hero.shape(this.bulk); this.hero.chew(this.target - this.bulk > .03 ? Math.abs(Math.sin(now / 60)) : 0);
      this.hero.facing = still ? .3 : Math.sin(now / 1500) * .5; this.hero.move(dt, 0, 0, false);
      const top = this.hero.mid + this.hero.H + 12, need = Math.max(top, (this.hero.R * 2 + 22) / this.camera.aspect) * 1.12;
      this.camera.position.set(0, top * .62, need / (2 * Math.tan(14 * Math.PI / 180)) + this.hero.R); this.camera.lookAt(0, top * .48, 0); this.camera.updateProjectionMatrix();
      this.gl.render(this.scene, this.camera); requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  hide() { this.live = false; }
}
