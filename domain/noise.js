export function noiseFloor(bins) {
  const count = Math.max(4, Math.floor(bins.length * 0.12));
  const tail = bins.slice(-count).map(bin => bin.mean).sort((a, b) => a - b);
  const median = tail[Math.floor(tail.length / 2)];
  return { power: median, tailFrom: bins.at(-count).at, blocks: tail.length };
}
