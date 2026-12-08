import { evaluate } from './evaluate.js';
import { config } from './config.js';
import { windows } from './window.js';

function index(input) {
  const { bands } = config(input);
  const report = evaluate(input);
  return { report, configured: new Set(bands), bands: new Map(report.bands.map(band => [band.frequency, band])) };
}

function estimate(record, hz, metric) {
  if (!record.configured.has(hz)) return { status: 'unmeasured', seconds: null };
  if (!record.report.direct) return { status: 'no-onset', seconds: null };
  return record.bands.get(hz).decays[metric];
}

export function compareMeasurements(input) {
  const reference = index(input?.reference);
  const observed = index(input?.observed);
  const frequencies = [...new Set([...reference.configured, ...observed.configured])].sort((a, b) => a - b);
  const bands = frequencies.map(frequency => ({
    frequency,
    estimates: windows.map(([metric]) => {
      const from = estimate(reference, frequency, metric);
      const to = estimate(observed, frequency, metric);
      return { metric, reference: from, observed: to, deltaSeconds: from.status === 'ok' && to.status === 'ok' ? to.seconds - from.seconds : null };
    }),
  }));
  const capture = ({ report }) => ({ onset: report.direct, clipped: report.clipped, rate: report.sampleRate, channel: report.channel });
  return { version: 1, reference: capture(reference), observed: capture(observed), bands };
}
