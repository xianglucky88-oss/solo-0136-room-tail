export const windows = [['EDT', 0, -10], ['T20', -5, -25], ['T30', -5, -35]];

export function select(curve, upper, lower) {
  const from = curve.findIndex(point => point.db <= upper);
  const to = curve.findIndex(point => point.db <= lower);
  if (from < 0 || to - from < 5) return null;
  return curve.slice(from, to + 1);
}
