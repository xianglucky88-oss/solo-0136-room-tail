import { readRequest } from './body.js';
import { InputError } from './errors.js';
import { json, respond } from './response.js';
import { evaluate } from '../domain/evaluate.js';
import { compareMeasurements } from '../domain/measurement-pair.js';
import { analyzeCampaign } from '../domain/campaign.js';
import { sample } from '../domain/sample.js';
import { api } from '../runtime.js';

export async function route(request, response, assets) {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (request.method === 'GET') {
    const asset = assets.get(path);
    if (asset) return respond(response, 200, asset.type, asset.buffer);
    if (path === `${api}/sample`) return json(response, 200, sample());
  }
  if (request.method === 'POST' && path === `${api}/evaluate`) {
    return json(response, 200, evaluate(await readRequest(request)));
  }
  if (request.method === 'POST' && path === `${api}/compare`) {
    return json(response, 200, compareMeasurements(await readRequest(request, 6 * 1024 * 1024)));
  }
  if (request.method === 'POST' && path === `${api}/campaign`) {
    return json(response, 200, analyzeCampaign(await readRequest(request, 18 * 1024 * 1024)));
  }
  throw new InputError('找不到该操作。', 404);
}
