// Runtime-independent orchestration. No provider request without authorization + durable claim.
export class Fault extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}
export async function boundedBytes(response, max, timeoutMs = 15000) {
  if (!response.ok || Number(response.headers.get('content-length')) > max) {
    await response.body?.cancel().catch(() => {});
    throw new Fault(!response.ok ? 'UPSTREAM_FAILED' : 'IMAGE_TOO_LARGE', !response.ok ? 502 : 400);
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Fault('EMPTY_RESPONSE', 502);
  const chunks = []; let size = 0; let timer;
  try {
    const read = async () => {
      while (true) {
        const part = await reader.read(); if (part.done) break;
        size += part.value.length;
        if (size > max) throw new Fault('IMAGE_TOO_LARGE');
        chunks.push(part.value);
      }
    };
    await Promise.race([read(), new Promise((_, reject) => {
      timer = setTimeout(() => { reader.cancel().catch(() => {}); reject(new Fault('UPSTREAM_TIMEOUT', 504)); }, timeoutMs);
    })]);
    const out = new Uint8Array(size); let offset = 0;
    for (const c of chunks) { out.set(c, offset); offset += c.length; }
    return out;
  } finally { clearTimeout(timer); await reader.cancel().catch(() => {}); }
}
export function sourceURL(value, base, bucket) {
  let u; try { u = new URL(value); } catch { throw new Fault('UNSUPPORTED_SOURCE'); }
  if (typeof value !== 'string' || /[\x00-\x20]/.test(value) || /(?:^|\/)\.{1,2}(?:\/|$)/.test(value)) throw new Fault('UNSUPPORTED_SOURCE');
  const origin = new URL(base).origin;
  const prefix = '/storage/v1/object/public/' + bucket + '/';
  if (u.protocol !== 'https:' || u.origin !== origin || u.username || u.password || u.search || u.hash ||
      !u.pathname.startsWith(prefix) || !/^[A-Za-z0-9_./-]+$/.test(u.pathname.slice(prefix.length)) ||
      u.pathname.slice(prefix.length).split('/').some(s => !s || s === '.' || s === '..') || /[%\\]/.test(String(value))) {
    throw new Fault('UNSUPPORTED_SOURCE');
  }
  return u.href;
}
export function imageSize(bytes, mime) {
  let width = 0, height = 0;
  if (mime === 'image/png' && bytes.length >= 24 &&
      [137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v)) {
    const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    width = d.getUint32(16); height = d.getUint32(20);
  } else if (mime === 'image/jpeg' && bytes[0] === 255 && bytes[1] === 216) {
    let i = 2;
    while (i + 8 < bytes.length) {
      if (bytes[i++] !== 255) break;
      const marker = bytes[i++]; if (marker === 217 || marker === 218) break;
      const len = (bytes[i] << 8) + bytes[i+1]; if (len < 2 || i + len > bytes.length) break;
      if ([192,193,194].includes(marker)) { height = (bytes[i+3]<<8)+bytes[i+4]; width = (bytes[i+5]<<8)+bytes[i+6]; break; }
      i += len;
    }
  }
  if (!width || !height || width > 2048 || height > 2048 || width * height > 4194304) throw new Fault('UNSUPPORTED_IMAGE');
  return { width, height };
}
export async function readSource(url, fetcher = fetch) {
  const r = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  const mime = (r.headers.get('content-type') || '').split(';')[0].toLowerCase();
  if (mime !== 'image/png') { await r.body?.cancel().catch(() => {}); throw new Fault('UNSUPPORTED_IMAGE'); }
  const bytes = await boundedBytes(r, 8 * 1024 * 1024);
  imageSize(bytes, mime); return bytes;
}
const knownErrors = new Set(['UNSUPPORTED_SOURCE','UNSUPPORTED_IMAGE','IMAGE_TOO_LARGE','UPSTREAM_FAILED','UPSTREAM_TIMEOUT','BAD_PROVIDER_IMAGE','MASK_REJECTED','SOURCE_CHANGED']);
export function handler(d, config) {
  return async req => {
    const origin = req.headers.get('origin');
    const allowed = config.origins.includes(origin);
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
    if (allowed) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-review-key', 'Access-Control-Allow-Methods': 'POST, OPTIONS' });
    const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
    if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers });
    if (req.method !== 'POST') return reply({ error: 'METHOD_NOT_ALLOWED' }, 405);
    if (origin && !allowed) return reply({ error: 'ORIGIN_NOT_ALLOWED' }, 403);
    const key = req.headers.get('x-review-key') || '';
    if (!key || key.length > 256) return reply({ error: 'UNAUTHORIZED' }, 401);
    if (!config.ready) return reply({ error: 'NOT_CONFIGURED' }, 503);
    let rows;
    try { rows = await d.authorize(key); } catch { return reply({ error: 'UNAUTHORIZED' }, 401); }
    // CORS and an anon/publishable API key are NOT authorization. authorize validates review_key in Postgres.
    if (!config.enabled || !config.ready) return reply({ error: 'NOT_CONFIGURED' }, 503);
    try {
      let body;
      try { body = JSON.parse(new TextDecoder().decode(await boundedBytes(new Response(req.body), 2048, 3000))); } catch { throw new Fault('BAD_REQUEST'); }
      if (!body || Array.isArray(body) || typeof body !== 'object') throw new Fault('BAD_REQUEST');
      const { action, weaponId } = body;
      if (action === 'list') return reply({ weapons: await Promise.all(rows.slice(0,25).map(async w => ({ id: w.id, name: w.name,
        original: d.original ? await d.original(w) : safeOriginal(w, config), status: w.status }))), truncated: rows.length>25 });
      if (!['status', 'generate', 'retry', 'attach'].includes(action)) throw new Fault('BAD_ACTION');
      const weapon = rows.find(w => w.id === weaponId && w.status === 'pending');
      if (!weapon) throw new Fault('NOT_PENDING', 409);
      const source = sourceURL(weapon.analysis?.ai_input_url || weapon.analysis?.original_image_url || weapon.image_url, config.base, config.inputBucket);
      const result = async (job, extra = {}) => ({ job: await d.view(job),
        original: d.original ? await d.original(weapon) : safeOriginal(weapon, config), ...extra });
      if (action === 'status') return reply(await result(await d.latest(weaponId)));
      if (action === 'attach') {
        // Adapter checks durable ready state and locked pending row again. Client never supplies asset URLs.
        return reply(await result(await d.attach(weapon, key)));
      }
      if (action === 'retry' && body.confirmExtraCost !== true) throw new Fault('COST_CONFIRMATION_REQUIRED');
      const job = await d.claim(weaponId, source, action === 'retry');
      if (!job.claimed) return reply(await result(job, { duplicate: true }));
      let ready;
      try {
        const bytes = await readSource(source, d.fetchSource);
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(n => n.toString(16).padStart(2,'0')).join('');
        await d.save(job.id, { source_sha256: hash, stage: 'source_validated' });
        const subject = await d.makeSubject(bytes, job); // AI mask only; RGB always copied from original photograph.
        await d.put(job.id + '/cutout.png', subject);
        await d.save(job.id, { stage: 'cutout_saved' });
        const background = await d.makeBackground(job); // No weapon or player text sent to background generator.
        const showcase = await d.compose(subject, background);
        await d.put(job.id + '/background.png', background);
        await d.put(job.id + '/showcase.png', showcase);
        ready = { ...job, state: 'ready', error_code: null };
      } catch (e) {
        const code = knownErrors.has(e.code) ? e.code : 'GENERATION_FAILED_OR_UNCERTAIN';
        // No automatic provider retries, even on timeout. A killed isolate remains running until manual reconciliation.
        const failed = await d.save(job.id, { state: 'failed', error_code: code });
        return reply(await result(failed, { error: code }), 502);
      }
      // A checkpoint/signing failure must NOT convert completed work into a retryable paid job.
      ready = await d.save(job.id, { state: 'ready', stage: 'artifacts_saved', error_code: null });
      return reply(await result(ready));
    } catch (e) {
      return reply({ error: e instanceof Fault ? e.code : 'REQUEST_FAILED' }, e instanceof Fault ? e.status : 503);
    }
  };
}
function safeOriginal(w, c) {
  try { return sourceURL(w.analysis?.original_image_url || w.image_url, c.base, c.inputBucket); } catch { return ''; }
}
