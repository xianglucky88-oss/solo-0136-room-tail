import { createHash } from 'node:crypto';
import { riff } from './riff.js';
import { waveFormat } from './wave-format.js';

export function captureIdentity(encoded) {
  const { rate, channels, data } = waveFormat(riff(encoded));
  return createHash('sha256').update(`${rate}/${channels}/`).update(data).digest('hex');
}
