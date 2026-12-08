export function clarity(track, start, end, rate) {
  const split = Math.min(end, start + Math.round(rate * 0.05));
  let early = 0, late = 0;
  for (let i = start; i < split; i++) early += track[i] ** 2;
  for (let i = split; i < end; i++) late += track[i] ** 2;
  return { early, late, c50: early > 0 && late > 0 ? 10 * Math.log10(early / late) : null };
}
