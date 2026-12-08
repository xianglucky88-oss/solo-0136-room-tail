import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from '../server/service.js';
import { api } from '../runtime.js';
import { sample } from '../domain/sample.js';
import { agreement } from '../domain/agreement.js';
const server = await makeServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const url = `http://127.0.0.1:${server.address().port}${api}/campaign`;
async function submit(input, status = 200) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  const data = await response.json();
  assert.equal(response.status, status, data.error);
  return data;
}
try {
  const model = sample();
  const varied = (change, silence = false) => {
    const bytes = Buffer.from(model.wav, 'base64');
    if (silence) bytes.fill(0, 44);
    bytes.writeInt16LE(change, 44);
    return { ...model, wav: bytes.toString('base64') };
  };
  const captures = [varied(1), varied(2), varied(3, true)].map((measurement, i) => ({ id: `录音 ${i}`, measurement }));
  const request = { captures, quorum: 2, toleranceSeconds: 0.05 };
  const result = await submit(request);
  assert.ok(result.bands.some(band => band.metrics.some(metric => metric.status === 'agreed' && metric.groups[0].length === 2)));
  assert.ok(result.bands.every(band => band.metrics.every(metric => metric.readings[2].status === 'no-onset')));
  const completeQuorum = await submit({ ...request, quorum: 3 });
  assert.equal(completeQuorum.status, 'withheld');
  assert.ok(completeQuorum.bands.every(band => band.metrics.every(metric => metric.seconds === null)));
  await submit({ ...request, captures: [...captures.slice(0, 2), { ...captures[0], id: '重复测次' }] }, 422);
  await submit({ ...request, quorum: 1 }, 422);
  const values = [1.00, 1.05, 1.10, 1.15].map((seconds, id) => ({ id, seconds, status: 'ok' }));
  assert.equal(agreement(values, 3, 0.10).status, 'ambiguous');
  assert.equal(agreement(values, 3, 0.05).status, 'dispersed');
  assert.ok(Math.abs(agreement(values, 3, 0.15).seconds - 1.075) < 1e-12);
  console.log('独立 PCM、法定多数、并列共识与静音测次通过');
} finally {
  server.close();
}
