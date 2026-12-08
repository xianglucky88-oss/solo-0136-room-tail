import { band } from './band.js';
import { energyBins } from './energy.js';
import { noiseFloor } from './noise.js';
import { cutoff } from './cutoff.js';
import { decay } from './decay.js';
import { qualities } from './quality.js';
import { clarity } from './clarity.js';

export function measure(track, start, rate, frequency, clipped) {
  const filtered = band(track, rate, frequency);
  const bins = energyBins(filtered, start, rate);
  const noise = noiseFloor(bins);
  const stop = cutoff(bins, noise);
  const curve = decay(bins, stop.count);
  const best = bins.slice(0, Math.max(1, stop.count)).reduce((value, entry) => Math.max(value, entry.mean), 0);
  const dynamicDb = 10 * Math.log10(Math.max(1e-12, best) / Math.max(1e-12, noise.power));
  const endSample = Math.min(track.length, start + stop.count * Math.round(rate / 200));
  return { frequency, noise, stop, dynamicDb, curve, decays: qualities(curve, dynamicDb, clipped), clarity: clarity(filtered, start, endSample, rate) };
}
