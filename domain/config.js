import { requireInput } from '../server/errors.js';

export function config(input) {
  requireInput(input?.version === 1, '量测格式版本须为 1。');
  const { wav, channel = 0, bands = [0, 250, 500, 1000], onsetMs = null } = input;
  requireInput([0, 1].includes(channel), '声道编号须为 0 或 1。');
  requireInput(Array.isArray(bands) && bands.length > 0 && bands.length <= 6 && bands.every(x => [0, 125, 250, 500, 1000, 2000].includes(x)) && new Set(bands).size === bands.length, '频带须唯一，可选宽带、125、250、500、1000、2000 Hz。');
  requireInput(onsetMs === null || Number.isFinite(onsetMs) && onsetMs >= 0, '直达声标记须为非负毫秒。');
  return { wav, channel, bands, onsetMs };
}
