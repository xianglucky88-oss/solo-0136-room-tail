import { get, rows } from './dom.js';
import { plot } from './plot.js';
import { audioFile, attachAudio } from './audio-file.js';

let current;
const states = { ok: '可用', clipped: '削顶', noise: '信噪余量不足', short: '区间覆盖不足', fit: '相关度不足' };

function inspect() {
  const band = current?.bands.find(item => item.frequency === Number(get('band').value));
  const canvas = get('curve');
  if (!band) {
    rows(get('fits'), []);
    plot(canvas, [], { min: -60, max: 0, guides: [-40, -20] });
    get('summary').textContent = '未定位直达声，请确认文件或手动标记。';
    return;
  }
  const max = band.curve.at(-1)?.seconds || 1;
  const points = band.curve.map(point => [point.seconds / max, Math.max(-60, point.db)]);
  plot(canvas, [{ points, color: '#ffb272' }], { min: -60, max: 0, guides: [-40, -20] });
  get('summary').textContent = `直达声 ${Math.round(current.direct.seconds * 1000)} 毫秒 · 曲线 ${max.toFixed(3)} 秒 · ${band.stop.reason === 'noise' ? '根据尾噪截断' : '计算至文件尾'} · 削顶 ${current.clipped} 样本`;
  rows(get('fits'), Object.entries(band.decays).map(([name, value]) => [name, value.seconds?.toFixed(3), states[value.status]]));
}

export function show(report, source) {
  current = report;
  const select = get('band');
  const previous = select.value;
  select.replaceChildren(...report.bands.map(band => new Option(band.frequency ? `${band.frequency} Hz` : '宽带', band.frequency)));
  if (report.bands.some(band => String(band.frequency) === previous)) select.value = previous;
  get('onset').value = source.onsetMs ?? '';
  attachAudio(get('original'), source.wav);
  inspect();
}

export function bindProduct({ input, evaluate, status }) {
  get('band').onchange = inspect;
  get('mark').onclick = () => {
    try {
      const field = get('onset');
      if (!field.checkValidity()) throw new Error('请填写有效的直达声时间。');
      input.replace({ ...input.read(), onsetMs: field.value === '' ? null : Number(field.value) });
      evaluate();
    } catch (error) { status.textContent = error.message; }
  };
  get('file').onchange = async event => {
    try {
      if (!event.target.files[0]) return;
      input.replace({ version: 1, wav: await audioFile(event.target.files[0]) });
      await evaluate();
    } catch (error) { status.textContent = error.message; }
    finally { event.target.value = ''; }
  };
}
