// Draws the little dude at any size, from skinny (0) to perfectly round (1). Feet are at y = 0.
let ids = 0;
export function dude(f, { mouth = 'smile', turn = 0 } = {}) {
  const id = 'shirt' + ids++, rx = 10 + f * 33, ry = 16 + f * 27, leg = 17 - f * 12, cy = -(leg + ry);
  const headY = cy - ry - 7 + f * 15, hem = cy + ry * (.6 - .42 * f), belt = cy + ry * (.6 + .06 * f), sh = cy - ry * .35;
  const armX = rx * (.86 + .06 * f), out = 7 + f * 9, down = 15 - f * 17, hip = rx * .42;
  const stripes = [-.75, -.4, -.05, .3].map(k => `<rect x="-50" y="${cy + ry * k}" width="100" height="${ry * .15}" fill="#fff"/>`).join('');
  const limb = (x1, y1, x2, y2, c, w) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const face = mouth === 'open' ? `<ellipse cx="0" cy="${headY + 5}" rx="4.5" ry="4" fill="#7a1220"/>`
    : `<path d="M-4 ${headY + 4}q4 4 8 0" stroke="#2b1238" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="-62 -112 124 116" aria-hidden="true"><g transform="rotate(${turn} 0 ${cy})">
  <g class="leg l">${limb(-hip, cy + ry * .75, -hip, -3, '#2c5fb3', 7)}${limb(-hip - 3, -2, -hip + 1, -2, '#2b1238', 6)}</g>
  <g class="leg r">${limb(hip, cy + ry * .75, hip, -3, '#2c5fb3', 7)}${limb(hip - 1, -2, hip + 3, -2, '#2b1238', 6)}</g>
  ${limb(-armX, sh, -armX - out, sh + down, '#f0b488', 6)}${limb(armX, sh, armX + out, sh + down, '#f0b488', 6)}
  <clipPath id="${id}"><ellipse cx="0" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>
  <g clip-path="url(#${id})"><rect x="-60" y="-120" width="120" height="130" fill="#f0b488"/>
    <rect x="-60" y="-120" width="120" height="${hem + 120}" fill="#e5322d"/>
    <g>${stripes}</g>
    <rect x="-60" y="${hem}" width="120" height="60" fill="#f0b488"/>
    <rect x="-60" y="${belt}" width="120" height="60" fill="#2c5fb3"/></g>
  ${f > .15 ? `<circle cx="0" cy="${(hem + belt) / 2}" r="1.7" fill="#b87348"/>` : ''}
  <circle cx="0" cy="${headY}" r="${10 + f * 3}" fill="#f0b488"/>
  <path d="M${-10 - f * 3} ${headY - 1}a${10 + f * 3} ${10 + f * 3} 0 0 1 ${20 + f * 6} 0q-6 -5 -10 -5t-10 5z" fill="#5b2c17"/>
  <circle cx="-4" cy="${headY}" r="1.6" fill="#2b1238"/><circle cx="4" cy="${headY}" r="1.6" fill="#2b1238"/>
  ${f > .3 ? `<circle cx="-8" cy="${headY + 4}" r="2.6" fill="#ec8a6c"/><circle cx="8" cy="${headY + 4}" r="2.6" fill="#ec8a6c"/>` : ''}${face}
  </g></svg>`;
}
