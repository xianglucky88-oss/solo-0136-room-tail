import { bandpass } from './biquad.js';

export function band(track, rate, hz) {
  if (hz === 0) return track;
  const filter = bandpass(rate, hz);
  return track.map(filter);
}
