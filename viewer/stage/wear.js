import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { randomSequence } from './textures.js';

// One metre of handling marks. Draw sub-texel scratches into a periodic tile
// once, then let mipmaps filter the marks as the camera moves. The channels
// store cuts, directional brushing, fine stipple and the rubber tread relief.
export function makeWear() {
  const size = 512, mask = size - 1;
  const random = randomSequence(0x98e2c84);
  const pixels = new Uint8ClampedArray(size * size * 4);
  const brush = Float32Array.from({ length: size }, () => random() - 0.5);
  for (let y = 0; y < size; y++) {
    let grain = 0;
    for (let x = 0; x < size; x++) {
      const j = 4 * (y * size + x);
      const grit = random() - 0.5;
      grain = grain * 0.876 + (random() - 0.5) * 0.365;
      pixels[j + 1] = 127 + 125 * grain + brush[y] * 86 + grit * 73;
      pixels[j + 2] = 127 + grit * 189 + (random() - 0.5) * 65;
      const u = x + y, v = x - y;
      // Staggered lozenges with rounded ends.
      const along = ((u & 15) - 7.5) / 6.5, across = ((v & 7) - 3.5) / 2.6;
      const relief = (v & 8) ? across * across + along * along : 2;
      pixels[j + 3] = (1 - relief) * 340;
    }
  }
  function cut(x, y, strength) {
    const index = (((y & mask) * size) + (x & mask)) * 4;
    pixels[index] += strength;
  }
  for (let n = 0; n < 780; ++n) {
    const x0 = random() * size, y0 = random() * size;
    const angle = random() * Math.PI;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const length = 2 + 55 * random() ** 4;
    const count = 1 + Math.floor(4 * random() ** 5);
    // A bundle of mostly parallel scores from a single scrape.
    for (let k = 0; k < count; ++k) {
      const strength = 57 + 89 * random(), shift = k * (1.25 + random() * 3);
      const curve = 0.04 * (random() - 0.5);
      for (let t = 0; t < length; t += 0.65) {
        const across = shift + curve * (t / length) * t;
        const u = x0 + t * dx - across * dy, v = y0 + t * dy + across * dx;
        const x = Math.floor(u), y = Math.floor(v), fx = u - x, fy = v - y;
        const ink = strength * Math.sin(Math.PI * t / length) * (0.45 + 0.55 * random());
        cut(x, y, ink * (1 - fx) * (1 - fy));
        cut(x + 1, y, ink * fx * (1 - fy));
        cut(x, y + 1, ink * (1 - fx) * fy);
        cut(x + 1, y + 1, ink * fx * fy);
      }
    }
  }
  const tile = new DataTexture(new Uint8Array(pixels.buffer), size, size);
  tile.name = 'Intrepid / handling marks';
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.magFilter = LinearFilter;
  tile.generateMipmaps = tile.needsUpdate = true;
  return tile;
}
