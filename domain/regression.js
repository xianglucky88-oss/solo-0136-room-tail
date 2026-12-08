export function regress(points) {
  const count = points.length;
  const avgX = points.reduce((s, p) => s + p.seconds, 0) / count;
  const avgY = points.reduce((s, p) => s + p.db, 0) / count;
  let xx = 0, xy = 0, yy = 0;
  for (const point of points) {
    const x = point.seconds - avgX, y = point.db - avgY;
    xx += x * x;
    xy += x * y;
    yy += y * y;
  }
  return { slope: xy / xx, r2: yy > 0 ? Math.min(1, xy * xy / (xx * yy)) : 0 };
}
