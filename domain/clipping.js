export function clipping(track) {
  let count = 0;
  for (const value of track) count += Number(value >= 32767 / 32768 || value <= -1);
  return count;
}
