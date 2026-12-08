export function decay(bins, limit) {
  const truncated = bins.slice(0, limit);
  let sum = 0;
  const accumulated = truncated.map(() => 0);
  for (let i = truncated.length - 1; i >= 0; i--) {
    sum += truncated[i].energy;
    accumulated[i] = sum;
  }
  if (sum <= 1e-12) return [];
  return truncated.map(({ at }, index) => ({ seconds: at, db: 10 * Math.log10(Math.max(1e-12, accumulated[index] / sum)) }));
}
