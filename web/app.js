import { get, rows } from './dom.js';
import { workspace } from './workspace.js';
import { experiment } from './experiment.js';
import { bindCampaign } from './campaign-panel.js';
import { audioFile } from './audio-file.js';

const survey = workspace();
const table = get('experiment-rows');
const followup = get('followup');
const marker = get('followup-onset');
const messages = { clipped: '削顶', noise: '噪声限制', short: '区间不足', fit: '拟合不合格', unmeasured: '未选频带', 'no-onset': '无直达声' };
const resultCell = estimate => estimate.status === 'ok' ? estimate.seconds.toFixed(3) : messages[estimate.status];
experiment(survey, {
  inputs: ['followup', 'followup-channel', 'followup-onset'],
  async payload(reference) {
    if (!followup.files[0]) throw new Error('请先选择复测 WAV。');
    const wav = await audioFile(followup.files[0]);
    const observed = { version: 1, wav, channel: Number(get('followup-channel').value), bands: reference.bands, onsetMs: marker.value === '' ? null : marker.valueAsNumber };
    return { reference, observed };
  },
  clear: () => rows(table, []),
  render({ reference, observed, bands }) {
    rows(table, bands.flatMap(band => band.estimates.map(row => [band.frequency ? `${band.frequency} Hz` : '宽带', row.metric, resultCell(row.reference), resultCell(row.observed), row.deltaSeconds?.toFixed(3)])));
    const onset = item => item.onset ? `${(1000 * item.onset.seconds).toFixed(1)} 毫秒` : '未找到直达声';
    const pairs = bands.flatMap(band => band.estimates).filter(row => row.deltaSeconds !== null).length;
    return `基准 ${onset(reference)} · 复测 ${onset(observed)} · ${pairs} 项估计可比较`;
  },
});

bindCampaign(survey);
await survey.load();
