import { writeWave } from './write-wave.js';

export function sample() {
  const rate = 16000;
  const track = Float64Array.from({ length: rate * 2 }, (_, i) => {
    const t = i / rate - 0.075;
    const hash = Math.imul(i + 19, 374761393);
    const noise = (((Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0) / 2 ** 32) * 2 - 1) * 0.00035;
    if (t < 0) return noise;
    const waves = Math.cos(2 * Math.PI * 250 * t) * 0.29 + Math.cos(2 * Math.PI * 520 * t) * 0.20 + Math.cos(2 * Math.PI * 1015 * t) * 0.12;
    return noise + waves * Math.exp(-8 * t);
  });
  return { version: 1, wav: writeWave([track], rate), channel: 0, bands: [0, 250, 500, 1000] };
}
