import { requireInput } from '../server/errors.js';

export function onset(track, rate, marked) {
  if (marked !== null) {
    const sample = Math.round(marked * rate / 1000);
    requireInput(sample + Math.round(rate / 4) < track.length, '直达声标记后至少须保留 250 毫秒。');
    return { sample, mode: 'marked' };
  }
  const group = Math.max(1, Math.ceil(rate * 0.001));
  const max = Math.min(track.length - Math.round(rate / 4), Math.round(rate * 0.4));
  let peak = 0;
  for (let i = 0; i < max; i++) peak = Math.max(peak, Math.abs(track[i]));
  if (peak < 0.002) return null;
  const first = track.findIndex((value, index) => index < max && Math.abs(value) >= peak * 0.18);
  return { sample: Math.max(0, first - Math.floor(group / 3)), mode: 'detected' };
}
