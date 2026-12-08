import { requireInput } from '../server/errors.js';
import { indexMeasurement, measurementEstimate } from './measurement-pair.js';
import { agreement } from './agreement.js';
import { captureIdentity } from './capture-identity.js';
import { windows } from './window.js';

export function analyzeCampaign(input) {
  const { captures, quorum, toleranceSeconds } = input ?? {};
  requireInput(Array.isArray(captures) && captures.length >= 3 && captures.length <= 6, '需要 3 至 6 份独立测次。');
  requireInput(Number.isInteger(quorum) && quorum > captures.length / 2 && quorum <= captures.length, '一致测次下限须超过总数的一半。');
  requireInput(Number.isFinite(toleranceSeconds) && toleranceSeconds > 0 && toleranceSeconds <= 2, '允许差须大于零且不超过 2 秒。');
  const ids = captures.map(capture => capture?.id);
  requireInput(ids.every(id => typeof id === 'string' && id.trim() === id && id.length > 0 && id.length <= 40) && new Set(ids).size === captures.length, '测次名称须非空且唯一。');
  const identities = captures.map(capture => captureIdentity(capture.measurement?.wav));
  requireInput(new Set(identities).size === captures.length, '同一原始 PCM 不能作为独立测次重复计票。');
  const records = captures.map(capture => ({ id: capture.id, ...indexMeasurement(capture.measurement) }));
  const frequencies = [...new Set(records.flatMap(record => [...record.configured]))].sort((a,b) => a - b);
  const bands = frequencies.map(frequency => ({ frequency, metrics: windows.map(([metric]) => {
    const readings = records.map(record => ({ id: record.id, ...measurementEstimate(record, frequency, metric) }));
    return { metric, ...agreement(readings, quorum, toleranceSeconds), readings };
  }) }));
  const metrics = bands.flatMap(band => band.metrics);
  const agreed = metrics.filter(result => result.status === 'agreed').length;
  return { version: 1, quorum, toleranceSeconds, status: agreed === metrics.length ? 'complete' : agreed ? 'partial' : 'withheld', bands,
    captures: records.map(({ id, report }) => ({ id, onset: report.direct, rate: report.sampleRate, clipped: report.clipped })) };
}
