// Toy food and vegetables, built from simple shapes. Each is about 12 units across and shared by every copy.
import * as THREE from '../vendor/three.module.min.js';
import { join } from '../world.js';
export const COLORS = { burger: '#d42a26', pizza: '#c2560c', taco: '#8a6100', chicken: '#a3461f', sandwich: '#2f7a33', coffee: '#6b3f26', bowl: '#7a2f8f', icecream: '#c02a6d', plate: '#3f5578' };
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h), dome = r => new THREE.SphereGeometry(r, 18, 9, 0, 6.3, 0, 1.57), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const eyes = (y, z, gap = 1.5, r = .8) => [[ball(r * 1.5), '#ffffff', -gap, y, z], [ball(r * 1.5), '#ffffff', gap, y, z], [ball(r * .8), '#2b1238', -gap, y - .1, z + r], [ball(r * .8), '#2b1238', gap, y - .1, z + r]];
const around = (n, r, f) => Array.from({ length: n }, (_, i) => f(Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r, i));
const MAKE = {
  burger: () => [[cyl(5.6, 5, 2.2), '#d98e3a', 0, -3], [cyl(6.2, 6.2, 1.1), '#4fa845', 0, -1.4], [cyl(5.8, 5.8, 1.8), '#6b3420', 0, -.2], [box(9.4, .5, 9.4), '#ffc21a', 0, .9], [dome(5.8).scale(1, .8, 1), '#e8a04c', 0, 1.2], ...around(6, 3, (x, z) => [ball(.45, 6, 4), '#fff1cf', x, 5, z])],
  pizza: () => [[cyl(6.6, 6.6, 1.2, 28), '#d9964a', 0, 0], [cyl(5.8, 5.8, .5, 28), '#ffd25e', 0, .8], ...around(6, 3.6, (x, z) => [cyl(1.1, 1.1, .4, 12), '#c2281f', x, 1.2, z]), [cyl(1.1, 1.1, .4, 12), '#c2281f', 0, 1.2]].map(p => { p[0].translate(p[2] || 0, p[3] || 0, p[4] || 0).rotateX(.75); return [p[0], p[1]]; }),
  taco: () => [[cyl(5.8, 5.8, 1, 24).rotateX(1.57), '#f0b040', 0, 0, 1.6], [cyl(5.8, 5.8, 1, 24).rotateX(1.57), '#f0b040', 0, 0, -1.6], ...[-4, -2, 0, 2, 4].flatMap((x, i) => [[ball(1.6, 8, 6), i % 2 ? '#4fa845' : '#d42a26', x, Math.sqrt(33 - x * x) - .3, 0]])],
  chicken: () => [[ball(4.6).scale(1, 1.15, .95), '#c9702a', -.6, 1.6], [cyl(1, 1.2, 5), '#fff4e2', 2.4, -4], [ball(1.3), '#fff4e2', 1.7, -6.5], [ball(1.3), '#fff4e2', 3.2, -6.3]],
  sandwich: () => [[box(11, 1.6, 5.4), '#d98e3a', 0, -2], [box(11.4, .7, 6.2), '#4fa845', 0, -.8], [box(10.8, .9, 5.4), '#f08a8a', 0, 0], [box(11, .5, 5.8), '#ffc21a', 0, .7], [cyl(2.9, 2.9, 11, 16).rotateZ(1.57).scale(1, .7, 1), '#e8a04c', 0, 1.8]],
  coffee: () => [[cyl(4, 3, 8.4), '#ffffff', 0, -1], [cyl(4.1, 3.6, 3.2), '#6b3f26', 0, -.8], [cyl(4.3, 4.3, 1), '#2b1238', 0, 3.6], [cyl(3.4, 3.8, .9), '#2b1238', 0, 4.4]],
  bowl: () => [[dome(5.8).rotateX(3.1416), '#d42a26', 0, 1], [cyl(5.5, 5.5, .6), '#fff1cf', 0, 1.1], ...around(5, 2.6, (x, z, i) => [ball(1.4, 8, 6), ['#4fa845', '#e8a04c', '#c9702a'][i % 3], x, 1.8, z]), [cyl(.3, .3, 10, 6).rotateZ(.7), '#8a5a3a', 3.4, 4.6, 0], [cyl(.3, .3, 10, 6).rotateZ(.7), '#8a5a3a', 3.4, 4.6, 1.4]],
  icecream: () => [[new THREE.ConeGeometry(3.4, 8, 18).rotateX(3.1416), '#e0a050', 0, -3.4], [ball(3.8), '#ff9cc4', 0, 2], [ball(3), '#fff4e2', 0, 5.8], [ball(1), '#d42a26', 0, 8.8]],
  plate: () => [[cyl(6.4, 4.6, 1), '#ffffff', 0, -1.6], [cyl(4.6, 4.6, .3), '#dfe6f2', 0, -1], [ball(2.7).scale(1.3, .7, 1), '#8a4a2a', -1, .4], [ball(1.6), '#4fa845', 2.8, .3, 1], [ball(1.6), '#ffc21a', 2.4, .3, -1.6]],
  donut: () => [[new THREE.TorusGeometry(3.9, 2.1, 12, 24).rotateX(1.57), '#e0a050', 0, 0], [new THREE.TorusGeometry(3.9, 2, 12, 24).rotateX(1.57).scale(1, .8, 1), '#ff7ab0', 0, .75], ...around(9, 3.9, (x, z, i) => [box(.4, .4, 1.3), ['#ffffff', '#ffc21a', '#2f8fd8'][i % 3], x, 2.4, z])],
  sauce: () => [[cyl(2.6, 2.6, 7), '#e5322d', 0, -1.6], [cyl(2.65, 2.65, 2.8), '#ffc21a', 0, -1.4], [cyl(1, 2.6, 2.4), '#e5322d', 0, 3], [cyl(1.2, 1.2, 1.8), '#2f7a33', 0, 5]],
  bag: () => [[box(7, 8, 5), '#c98d52', 0, 0], [box(7.4, 1.2, 5.4), '#a86f38', 0, 4.2], [box(4, 3, .3), '#d42a26', 0, 0, 2.6]],
  coin: () => [[cyl(4.4, 4.4, 1.2, 24).rotateX(1.57), '#e09a00'], [cyl(3.5, 3.5, 1.6, 24).rotateX(1.57), '#ffd24a']],
  house: () => [[box(13, 8, 11), '#fdf3dc', 0, 0], [new THREE.ConeGeometry(11, 7, 4).rotateY(.785), '#d42a26', 0, 7.4], [box(3, 5, .5), '#2f7a33', 0, -1.6, 5.6]],
  broccoli: () => [[cyl(1.8, 2.4, 7), '#a9d96b', 0, -2], ...around(6, 2.8, (x, z) => [ball(2.6, 8, 6), '#2f8a3a', x, 3.2, z]), [ball(3.3, 10, 8), '#3fa04a', 0, 5], ...eyes(.6, 2.3, 1.1, .7)],
  carrot: () => [[new THREE.ConeGeometry(3, 12, 14).rotateX(3.1416), '#ff8a1f', 0, -.5], ...[-1, 0, 1].map(i => [new THREE.ConeGeometry(.9, 5, 6).rotateZ(-i * .4), '#3fa04a', i * 1.6, 7.4]), ...eyes(2.6, 2.4, 1.1, .7)],
  tomato: () => [[ball(4.6).scale(1, .86, 1), '#e8352b', 0, 0], ...around(5, 1.6, (x, z) => [ball(1.1, 6, 4), '#2f8a3a', x, 4, z]), ...eyes(1, 4, 1.4, .8)],
  pumpkin: () => [...around(7, 2.4, (x, z) => [ball(4.4, 12, 9), '#f07a1a', x, 0, z]), [cyl(.9, 1.3, 3.4), '#3f7a2a', 0, 5], ...eyes(1.2, 6.2, 2, 1.1), [box(4.4, .8, .8), '#2b1238', 0, -2.2, 6.4]],
  ghost: () => [[ball(4.6), '#f2ecff', 0, 1.6], [cyl(4.6, 5.4, 6), '#f2ecff', 0, -1.8], ...around(6, 3.9, (x, z) => [ball(1.7, 8, 6), '#f2ecff', x, -4.8, z]), [cyl(4.75, 4.75, 1.5), '#ff5fa2', 0, 4], ...eyes(1.4, 4.1, 1.6, .9), [cyl(.6, .6, 9).rotateZ(1.57), '#6a6480', 0, -1.6, 6.2], [cyl(2.2, 2.2, 1.8).rotateZ(1.57), '#2b1238', -4.4, -1.6, 6.2], [cyl(2.2, 2.2, 1.8).rotateZ(1.57), '#2b1238', 4.4, -1.6, 6.2]],
  flag: () => [[cyl(.5, .5, 46, 8), '#ffffff', 0, 23], [box(15, 9, .6), '#e5322d', 7.6, 41]],
};
const made = {};
export const food = type => made[type] ||= join((MAKE[type] || MAKE.plate)());
export const has = type => !!MAKE[type];
