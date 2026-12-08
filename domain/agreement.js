export function agreement(readings, quorum, tolerance) {
  const values = readings.filter(reading => reading.status === 'ok').sort((a, b) => a.seconds - b.seconds);
  const qualified = values.length;
  if (qualified < quorum) return { status: 'insufficient', qualified, seconds: null, groups: [] };
  let size = 0;
  let groups = [];
  let end = 0;
  for (let start = 0; start < values.length; start++) {
    while (end < values.length && values[end].seconds - values[start].seconds <= tolerance + 1e-12) end++;
    const count = end - start;
    if (count < size) continue;
    if (count > size) { size = count; groups = []; }
    groups.push(values.slice(start, end));
  }
  const evidence = groups.map(group => group.map(item => item.id));
  if (size < quorum) return { status: 'dispersed', qualified, seconds: null, groups: evidence };
  if (groups.length !== 1) return { status: 'ambiguous', qualified, seconds: null, groups: evidence };
  const group = groups[0];
  const middle = Math.floor(group.length / 2);
  const seconds = (group[middle].seconds + group[Math.ceil(group.length / 2) - 1].seconds) / 2;
  return { status: 'agreed', qualified, seconds, groups: evidence,
    spreadSeconds: group.at(-1).seconds - group[0].seconds,
    outside: values.filter(value => !group.includes(value)).map(value => value.id) };
}
