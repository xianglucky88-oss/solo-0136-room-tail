import { requireInput } from '../server/errors.js';
import { config } from './config.js';
import { readWave } from './read-wave.js';
import { onset } from './onset.js';
import { clipping } from './clipping.js';
import { measure } from './measure.js';

export function evaluate(input) {
  const settings = config(input);
  const { tracks, rate, frames } = readWave(settings.wav);
  const track = tracks[settings.channel];
  requireInput(track, '所选声道不存在。');
  const direct = onset(track, rate, settings.onsetMs);
  const clipped = clipping(track);
  return {
    version: 1, sampleRate: rate, duration: frames / rate, channel: settings.channel,
    direct: direct && { ...direct, seconds: direct.sample / rate }, clipped,
    bands: direct ? settings.bands.map(hz => measure(track, direct.sample, rate, hz, clipped)) : [],
  };
}
