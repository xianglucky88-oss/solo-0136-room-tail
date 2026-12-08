import { get, rows } from './dom.js';
import { requestDepth } from './client.js';
import { experiment } from './experiment.js';

import { audioFile } from './audio-file.js';

const labels = { agreed: '一致', ambiguous: '存在并列组', dispersed: '差异超限', insufficient: '有效测次不足',
  clipped: '削波', noise: '噪声余量不足', short: '时窗太短', fit: '回归未通过', unmeasured: '未配置', 'no-onset': '无直达声' };

export function bindCampaign(workspace) {
  const table = get('depth-rows');
  experiment(workspace, {
    request: requestDepth, buttonId: 'depth-run', noteId: 'depth-note', inputs: ['depth-recordings', 'depth-quorum', 'depth-tolerance'],
    async payload(source) {
      const files = [...get('depth-recordings').files];
      if (files.length < 2 || files.length > 5) throw new Error('请另选 2 至 5 份 WAV。');
      const added = await Promise.all(files.map(async (file, i) => ({ id: `${i + 2}. ${file.name.slice(0, 32).trim()}`, measurement: { ...source, wav: await audioFile(file), onsetMs: null } })));
      return { captures: [{ id: '1. 当前录音', measurement: source }, ...added], quorum: get('depth-quorum').valueAsNumber, toleranceSeconds: get('depth-tolerance').valueAsNumber };
    },
    clear: () => rows(table, []),
    render(result) {
      const measurements = result.bands.flatMap(({ frequency, metrics }) => metrics.map(metric => [frequency, metric]));
      rows(table, measurements.map(([hz, item]) => [hz ? `${hz} Hz` : '宽带', item.metric, labels[item.status], item.seconds?.toFixed(3),
        item.readings.map(reading => `${reading.id} ${reading.status === 'ok' ? `${reading.seconds.toFixed(3)} 秒` : labels[reading.status]}`).join(' · ')]));
      return `${result.captures.length} 份测次，${measurements.filter(([, item]) => item.status === 'agreed').length} 项形成共识。`;
    },
  });
}
