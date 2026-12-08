import assert from 'node:assert/strict';
import { evaluate } from '../domain/evaluate.js';
import { sample } from '../domain/sample.js';
import { readWave } from '../domain/read-wave.js';
import { writeWave } from '../domain/write-wave.js';

const input = sample();
const report = evaluate(input);
const source = readWave(input.wav);

const checks = {
  direct() { assert.equal(report.direct.mode, 'detected'); assert.ok(Math.abs(report.direct.seconds - 0.075) < 0.002); },
  marked() { assert.equal(evaluate({ ...input, onsetMs: 80 }).direct.sample, 1280); },
  silence() {
    const result = evaluate({ ...input, wav: writeWave([new Float64Array(16000)], 16000) });
    assert.equal(result.direct, null); assert.deepEqual(result.bands, []);
  },
  bands() {
    assert.deepEqual(report.bands.map(entry => entry.frequency), input.bands);
    assert.notEqual(report.bands[0].noise.power, report.bands[1].noise.power);
  },
  cutoff() {
    const wide = report.bands[0];
    assert.equal(wide.stop.reason, 'noise'); assert.ok(wide.stop.count * 0.005 < report.duration);
  },
  curve() {
    const curve = report.bands[0].curve;
    assert.ok(curve.length > 40);
    assert.ok(curve.at(-1).db < -35);
    assert.ok(curve.every((entry, i) => i === 0 || entry.db <= curve[i - 1].db));
  },
  decays() {
    for (const name of ['EDT', 'T20', 'T30']) {
      const decay = report.bands[0].decays[name];
      assert.equal(decay.status, 'ok'); assert.ok(Math.abs(decay.seconds - 0.864) < 0.03);
    }
  },
  clipped() {
    source.tracks[0][1220] = -1;
    const result = evaluate({ ...input, wav: writeWave(source.tracks, source.rate) });
    source.tracks[0][1220] = readWave(input.wav).tracks[0][1220];
    assert.equal(result.clipped, 1); assert.equal(result.bands[0].decays.T20.status, 'clipped');
  },
  clarity() {
    const values = Object.values(report.bands[0].clarity);
    assert.ok(values.length >= 2); assert.ok(values.every(Number.isFinite));
  },
  invalid_input() {
    assert.throws(() => evaluate({ ...input, channel: 1 }), /声道不存在/);
    assert.throws(() => evaluate({ ...input, bands: [250, 250] }), /唯一/);
  },
};

const requested = process.argv[2];
if (requested) assert.ok(Object.hasOwn(checks, requested), `未知工作流 ${requested}`);
for (const [name, check] of Object.entries(checks)) {
  if (!requested || requested === name) {
    check();
    console.log(`通过 ${name}`);
  }
}
