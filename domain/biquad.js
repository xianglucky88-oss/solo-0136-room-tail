export function bandpass(rate, frequency) {
  const angle = 2 * Math.PI * frequency / rate;
  const alpha = Math.sin(angle) / (2 * Math.SQRT2);
  const norm = 1 + alpha;
  const b = alpha / norm, a1 = -2 * Math.cos(angle) / norm, a2 = (1 - alpha) / norm;
  let first = 0, second = 0;
  return value => {
    const result = b * value + first;
    first = -a1 * result + second;
    second = -b * value - a2 * result;
    return result;
  };
}
