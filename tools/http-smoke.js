import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from '../server/service.js';
import { api } from '../runtime.js';

const server = await makeServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
try {
  const home = await fetch(`${origin}/`);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /type="module"/);
  const script = await fetch(`${origin}/assets/app.js`);
  assert.match(script.headers.get('content-type'), /javascript/);
  await script.text();
  const model = await (await fetch(`${origin}${api}/sample`)).json();
  const post = body => fetch(`${origin}${api}/evaluate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
  });
  const legacy = await post(JSON.stringify(model));
  assert.equal(legacy.status, 200);
  assert.equal((await legacy.json()).version, 1);
  const malformed = await post('{');
  assert.equal(malformed.status, 400);
  const invalid = await post('{}');
  assert.equal(invalid.status, 422);
  const missing = await fetch(`${origin}/assets/unknown.js`);
  assert.equal(missing.status, 404);
  const submit = async (operation, input, expected = 200) => {
    const response = await fetch(`${origin}${api}/${operation}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
    });
    const data = await response.json();
    assert.equal(response.status, expected, data.error);
    return data;
  };
  const experiment = (input, expected) => submit('compare', input, expected);


  const result = await experiment({ reference: model, observed: { ...model, bands: [0, 500, 2000] } });
  assert.equal(result.reference.onset.sample, result.observed.onset.sample);
  assert.ok(result.bands.find(band => band.frequency === 0).estimates.some(estimate => estimate.deltaSeconds === 0));
  assert.ok(result.bands.find(band => band.frequency === 250).estimates.every(estimate => estimate.observed.status === 'unmeasured' && estimate.deltaSeconds === null));
  const silence = Buffer.from(model.wav, 'base64');
  silence.fill(0, 44);
  const unavailable = await experiment({ reference: model, observed: { ...model, wav: silence.toString('base64') } });
  assert.equal(unavailable.observed.onset, null);
  assert.ok(unavailable.bands.every(band => band.estimates.every(estimate => estimate.observed.status === 'no-onset' && estimate.deltaSeconds === null)));
  await experiment({ reference: model, observed: { ...model, channel: 1 } }, 422);
  console.log('HTTP 与复测直达声、估计差值、未测频带和静音通过');
} finally {
  server.close();
}
