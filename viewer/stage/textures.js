import {
  DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType,
  LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, RepeatWrapping,
  RGBAFormat, Vector3,
} from 'three';

// Seeded, independent of Math.random (also used for Three's object IDs).
export function randomSequence(seed) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}

// One seamless tile shared by the alloys, the star clouds, and the engine throats.
// R and G are independent fractal fields, B is longitudinal wear, A is fine grain.
// Mip filtering is important when zooming from a few centimetres out to 100+ m.
export function makeGrain() {
  const size = 256;
  const random = randomSequence(0xa71c3b);
  const noise = new Float32Array(size * size * 4);
  function layer(channel, cols, rows, gain) {
    const cells = Float32Array.from({ length: cols * rows }, () => random() - 0.5);
    for (let y = 0; y < size; ++y) {
      const v = y * rows / size;
      const top = Math.floor(v) * cols, bottom = (top + cols) % cells.length;
      const dy = v % 1, ty = dy * dy * (3 - 2 * dy);
      for (let x = 0; x < size; ++x) {
        const u = x * cols / size;
        const left = Math.floor(u), right = (left + 1) % cols;
        const dx = u % 1, tx = dx * dx * (3 - 2 * dx);
        const a = cells[top + left] * (1 - tx) + cells[top + right] * tx;
        const b = cells[bottom + left] * (1 - tx) + cells[bottom + right] * tx;
        noise[(y * size + x) * 4 + channel] += gain * (a + ty * (b - a));
      }
    }
  }
  for (let n = 4, gain = 0.52; n <= size; n *= 2, gain *= 0.69) {
    layer(0, n, n, gain);
    layer(1, n, n, gain);
  }
  layer(2, 64, 4, 0.48);
  layer(2, 128, 9, 0.36);
  layer(2, 256, 24, 0.31);
  layer(3, size, size, 1);
  const pixels = new Uint8ClampedArray(noise.length);
  for (let i = 0; i < noise.length; ++i) pixels[i] = (noise[i] + 0.5) * 255;
  const map = new DataTexture(new Uint8Array(pixels.buffer), size, size);
  map.name = 'Intrepid / etched metal and dust';
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

// The camera sees deep space. Reflections see broad sources like the soft lights
// on the model's photographic set. Three prefilters this linear HDR probe by
// roughness. The narrow white bounce picks out lips and the blue one the chine.
export function makeEnvironment() {
  const width = 256, height = 128;
  const pixels = new Uint16Array(width * height * 4);
  const cards = [
    // axis, angular half extents (tangents), linear radiance
    [[ 0.62, 0.54,  0.67], 1.32, 0.185, [2.25, 2.82, 3.65]],
    [[-0.88, 0.36, -0.26], 0.33, 0.680, [1.29, 1.84, 2.65]],
    [[ 0.48, 0.49, -0.79], 0.70, 0.113, [4.41, 4.08, 3.54]],
    [[ 0.13, 0.93, -0.14], 0.74, 0.255, [1.24, 1.47, 1.75]],
    [[-0.51,-0.29,  0.79], 1.16, 0.096, [0.83, 1.26, 2.00]],
    [[ 0.82,-0.38,  0.42], 0.36, 0.085, [1.02, 0.79, 0.59]],
  ].map(([axis, w, h, rgb]) => {
    const front = new Vector3(...axis).normalize();
    const right = new Vector3(front.z, 0, -front.x).normalize();
    const up = new Vector3().crossVectors(front, right);
    return { front, right: right.divideScalar(w), up: up.divideScalar(h), rgb };
  });
  const dir = new Vector3();
  let i = 0;
  for (let j = 0; j < height; j++) {
    const lat = ((j + 0.5) / height - 0.5) * Math.PI;
    for (let k = 0; k < width; k++) {
      const lon = ((k + 0.5) / width - 0.5) * 2 * Math.PI;
      dir.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
      const sky = 0.036 + 0.074 * (dir.y * 0.5 + 0.5) + 0.15 * Math.exp(-36 * dir.y ** 2);
      let r = sky * 0.69, g = sky * 0.84, b = sky * 1.02;
      for (const card of cards) {
        const d = card.front.dot(dir);
        if (d <= 0) continue;
        const edge = Math.max(Math.abs(card.right.dot(dir)), Math.abs(card.up.dot(dir))) / d;
        if (edge >= 1.3) continue;
        const strength = Math.min(1, (1.3 - edge) * 2.5) * (1 - 0.24 * edge);
        r += card.rgb[0] * strength;
        g += card.rgb[1] * strength;
        b += card.rgb[2] * strength;
      }
      pixels[i++] = DataUtils.toHalfFloat(r);
      pixels[i++] = DataUtils.toHalfFloat(g);
      pixels[i++] = DataUtils.toHalfFloat(b);
      pixels[i++] = DataUtils.toHalfFloat(1);
    }
  }
  const map = new DataTexture(pixels, width, height, RGBAFormat, HalfFloatType);
  map.name = 'Intrepid / orbital reflections';
  map.mapping = EquirectangularReflectionMapping;
  map.colorSpace = LinearSRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
