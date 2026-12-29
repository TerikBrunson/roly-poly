// Flat shapes: outlines are lists of [x, z] in metres.
export function inside(ring, x, z) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}
export function nearestOn(ax, az, bx, bz, x, z) {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  const px = ax + dx * t, pz = az + dz * t;
  return { x: px, z: pz, d: Math.hypot(x - px, z - pz) };
}
/** Where a circle ends up after bumping into an outline, with the direction it was pushed. Null if they do not touch. */
export function pushOut(ring, x, z, r) {
  let best = { d: Infinity };
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const n = nearestOn(ring[j][0], ring[j][1], ring[i][0], ring[i][1], x, z);
    if (n.d < best.d) best = n;
  }
  const within = inside(ring, x, z);
  if (!within && best.d >= r) return null;
  const k = (within ? -1 : 1) / (best.d || 1), nx = (x - best.x) * k, nz = (z - best.z) * k;
  return { x: best.x + nx * r, z: best.z + nz * r, nx, nz };
}
