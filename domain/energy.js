export function energyBins(track, start, rate) {
  const stride = Math.round(rate / 200);
  const bins = [];
  for (let i = start; i < track.length; i += stride) {
    const end = Math.min(track.length, i + stride);
    let power = 0;
    for (let j = i; j < end; j++) power += track[j] ** 2;
    bins.push({ at: (i - start) / rate, count: end - i, energy: power, mean: power / (end - i) });
  }
  return bins;
}
