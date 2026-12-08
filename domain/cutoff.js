export function cutoff(bins, noise) {
  if (noise.power <= 1e-11) return { count: bins.length, reason: 'end' };
  const threshold = noise.power * 5;
  const persistence = 8;
  for (let i = 10; i + persistence <= bins.length; i++) {
    const settled = bins.slice(i, i + persistence).every(bin => bin.mean <= threshold);
    if (settled) return { count: i, reason: 'noise' };
  }
  return { count: bins.length, reason: 'end' };
}
