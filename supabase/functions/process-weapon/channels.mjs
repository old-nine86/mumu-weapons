import { Fault, boundedBytes } from '../refine-weapon/core.mjs';
import { validModel } from '../refine-weapon/provider.mjs';
import { provider as cloudImages } from './provider.mjs';
import { decodePNG, encodePNG } from '../refine-weapon/png.mjs';
import { imageSize } from '../refine-weapon/core.mjs';

export const CHANNEL_IDS = ['cloud-images','local-workshop','custom-1','custom-2'];
export const AUTO_ORDER = ['local-workshop','custom-1','custom-2','cloud-images'];
const PRIVATE = /^(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)$/;

export function gatewayURL(value) {
  if (typeof value !== 'string' || value.length > 200 || /[\x00-\x20]/.test(value) || /[%\\]/.test(value) || value.includes('..')) throw new Fault('CHANNEL_UNAVAILABLE',503);
  let u; try { u = new URL(value); } catch { throw new Fault('CHANNEL_UNAVAILABLE',503); }
  if (u.username || u.password || u.search || u.hash || (u.pathname !== '/' && u.pathname !== '')) throw new Fault('CHANNEL_UNAVAILABLE',503);
  const host = u.hostname.toLowerCase();
  const loopback = host === 'localhost' || host === '127.0.0.1';
  const privateLan = PRIVATE.test(host);
  if (u.protocol === 'http:') {
    if (!loopback && !privateLan) throw new Fault('CHANNEL_UNAVAILABLE',503);
  } else if (u.protocol === 'https:') {
    if (!loopback && !privateLan && !/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(host)) {
      throw new Fault('CHANNEL_UNAVAILABLE',503);
    }
  } else throw new Fault('CHANNEL_UNAVAILABLE',503);
  if (host === '169.254.169.254' || host.startsWith('169.254.') || host === '0.0.0.0') throw new Fault('CHANNEL_UNAVAILABLE',503);
  if (u.port && (!/^\d{1,5}$/.test(u.port) || Number(u.port) < 1 || Number(u.port) > 65535)) throw new Fault('CHANNEL_UNAVAILABLE',503);
  return u.origin;
}

function label(value, fallback) {
  return typeof value === 'string' && /^[\u4e00-\u9fffA-Za-z0-9 _-]{1,40}$/.test(value.trim()) ? value.trim() : fallback;
}

function custom(get, n) {
  const prefix = 'MUMU_CUSTOM_IMAGE_' + n + '_';
  let gateway = '';
  if (get(prefix + 'GATEWAY')) { try { gateway = gatewayURL(get(prefix + 'GATEWAY')); } catch { gateway = ''; } }
  const enabled = get(prefix + 'ENABLED') === 'true';
  const token = get(prefix + 'TOKEN') || '';
  return {
    id: 'custom-' + n,
    label: label(get(prefix + 'LABEL'), '其他图像API ' + n),
    kind: 'custom',
    billed: get(prefix + 'BILLED') !== 'false',
    audience: get(prefix + 'AUDIENCE') === 'any' ? 'any' : 'review',
    enabled,
    gateway,
    token,
    configured: !!(enabled && gateway)
  };
}

export function readChannelConfig(get) {
  let localGateway = '';
  if (get('MUMU_LOCAL_IMAGE_GATEWAY')) { try { localGateway = gatewayURL(get('MUMU_LOCAL_IMAGE_GATEWAY')); } catch { localGateway = ''; } }
  const localEnabled = get('MUMU_LOCAL_IMAGE_ENABLED') === 'true';
  const reviewOrigins = (get('MUMU_PROCESS_REVIEW_ORIGINS') || '').split(',').map(s => s.trim()).filter(Boolean);
  return {
    reviewOrigins,
    channels: [
      {
        id: 'cloud-images',
        label: '云端图像API',
        kind: 'cloud',
        billed: true,
        audience: 'any',
        enabled: true,
        key: get('OPENAI_API_KEY') || '',
        model: get('MUMU_PROCESS_IMAGE_MODEL') || '',
        configured: !!(get('OPENAI_API_KEY') && validModel(get('MUMU_PROCESS_IMAGE_MODEL') || ''))
      },
      {
        id: 'local-workshop',
        label: '本地影像工坊',
        kind: 'local',
        billed: false,
        audience: 'review',
        enabled: localEnabled,
        gateway: localGateway,
        token: get('MUMU_LOCAL_IMAGE_TOKEN') || '',
        workshop: '本地影像工坊',
        configured: !!(localEnabled && localGateway)
      },
      custom(get, 1),
      custom(get, 2)
    ]
  };
}

export function publicChannel(channel, {available=false, reason='', origin=null, reviewOrigins=[]}={}) {
  const reviewOnly = channel.audience === 'review';
  const originAllowed = !reviewOnly || reviewOrigins.includes(origin);
  let shownAvailable = available && originAllowed;
  let shownReason = reason;
  if (!channel.configured) {
    shownAvailable = false;
    shownReason = channel.id === 'local-workshop'
      ? (channel.enabled ? '本机或局域网网关地址无效，默认不探测；不表示本地影像工坊已接通。' : '本地影像工坊默认关闭。仅供站长本机或局域网审核，不会对公网玩家开放。')
      : (channel.id.startsWith('custom-') ? '预留槽位尚未配置网关，当前不可用。' : '云端图像API未配置明确模型或密钥，当前不可用。');
  } else if (reviewOnly && origin && !originAllowed) {
    shownAvailable = false;
    shownReason = '本地或预留网关仅供站长审核入口使用，公网上传不能访问台式机。';
  } else if (reviewOnly && !origin && !reviewOrigins.length) {
    shownAvailable = false;
    shownReason = shownReason || '未配置站长审核来源，本地通道保持关闭。';
  }
  return {
    id: channel.id,
    label: channel.label,
    kind: channel.kind,
    billed: channel.billed,
    audience: channel.audience,
    configured: channel.configured,
    available: shownAvailable,
    reason: shownAvailable ? '' : shownReason
  };
}

export async function probeChannel(channel, fetcher=fetch) {
  if (channel.id === 'cloud-images') {
    return channel.configured
      ? {available: true, reason: ''}
      : {available: false, reason: '云端图像API未配置明确模型或密钥，当前不可用。'};
  }
  if (!channel.configured) {
    return {available: false, reason: publicChannel(channel).reason};
  }
  try {
    const r = await fetcher(channel.gateway + '/mumu/v1/health', {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(4000)
    });
    if (!r.ok) { await r.body?.cancel().catch(() => {}); return {available: false, reason: '网关已配置但健康检查未通过，通道不可用。'}; }
    const text = new TextDecoder().decode(await boundedBytes(r, 2048, 4000));
    let body; try { body = JSON.parse(text); } catch { return {available: false, reason: '网关响应无效，通道不可用。'}; }
    if (body && body.ok === true) return {available: true, reason: ''};
    return {available: false, reason: '网关未报告就绪，通道不可用。'};
  } catch {
    return {available: false, reason: channel.kind === 'local' ? '本机或局域网网关不可达，未接通本地影像工坊。' : '预留图像API网关不可达。'};
  }
}

const probeCache=new Map();
export async function listChannels(config, {origin=null, fetcher=fetch}={}) {
  const reviewOrigins = config.reviewOrigins || [];
  const channels = [];
  for (const channel of config.channels) {
    let probe={available:false,reason:''};
    if(channel.configured){
      const key=channel.id+'|'+(channel.gateway||'cloud');
      const hit=probeCache.get(key);
      if(hit&&Date.now()-hit.at<15000)probe=hit.value;
      else {probe=await probeChannel(channel,fetcher);probeCache.set(key,{at:Date.now(),value:probe});}
    }
    channels.push(publicChannel(channel, {...probe, origin, reviewOrigins}));
  }
  return {
    channels,
    autoPolicy: {
      order: AUTO_ORDER,
      skipsUnconfirmedPaid: true,
      excludesBuiltinGenerateImage: true,
      localReviewOnly: true
    }
  };
}

export function planChannels(publicList, {channel='auto', confirmPaid=false}={}) {
  if (channel && channel !== 'auto' && !CHANNEL_IDS.includes(channel)) throw new Fault('BAD_REQUEST');
  if (channel && channel !== 'auto') {
    if (!CHANNEL_IDS.includes(channel)) throw new Fault('BAD_REQUEST');
    const chosen = publicList.find(item => item.id === channel);
    if (!chosen || !chosen.available) throw new Fault('CHANNEL_UNAVAILABLE', 409);
    return {mode: 'manual', queue: [chosen], paid: [], needsPaidConfirmation: false};
  }
  const unpaid = AUTO_ORDER.map(id => publicList.find(item => item.id === id)).filter(item => item?.available && !item.billed);
  const paid = AUTO_ORDER.map(id => publicList.find(item => item.id === id)).filter(item => item?.available && item.billed);
  if (unpaid.length) return {mode: 'auto', queue: confirmPaid ? unpaid.concat(paid) : unpaid, paid, needsPaidConfirmation: false};
  if (paid.length && confirmPaid) return {mode: 'auto', queue: paid, paid, needsPaidConfirmation: false};
  if (paid.length) throw new Fault('PAID_CONFIRMATION_REQUIRED', 409);
  throw new Fault('NO_CHANNEL', 503);
}

export function nextAfterFailure(plan, triedId, error) {
  const rest = plan.queue.slice(plan.queue.findIndex(item => item.id === triedId) + 1);
  if (!rest.length) return {continue: false, error};
  if (error === 'UPSTREAM_TIMEOUT' || error === 'BAD_PROVIDER_IMAGE' || error === 'PROCESSING_FAILED') {
    const current = plan.queue.find(item => item.id === triedId);
    if (current?.billed) return {continue: false, error, lockUncertain: true};
  }
  return {continue: true, queue: rest};
}

async function decodeShowcase(bytes) {
  const image = await decodePNG(bytes);
  if (image.width !== 1024 || image.height !== 1024) throw new Fault('BAD_PROVIDER_IMAGE');
  for (let i = 3; i < image.bitmap.length; i += 4) if (image.bitmap[i] !== 255) throw new Fault('BAD_PROVIDER_IMAGE');
  return encodePNG(image);
}

export function gatewayProvider(channel, fetcher=fetch) {
  return async (input, _job, onReceipt) => {
    if (!channel.configured) throw new Fault('CHANNEL_UNAVAILABLE', 409);
    const headers = {};
    if (channel.token) headers.Authorization = 'Bearer ' + channel.token;
    const body = new FormData();
    body.set('prompt', 'finished-showcase');
    body.set('image', new Blob([input.bytes], {type: input.mime}), input.mime === 'image/png' ? 'source.png' : 'source.jpg');
    let r;
    try {
      r = await fetcher(channel.gateway + '/mumu/v1/jobs', {method: 'POST', headers, body, redirect: 'error', signal: AbortSignal.timeout(65000)});
    } catch { throw new Fault('LOCAL_UNREACHABLE', 503); }
    const id = r.headers.get('x-request-id') || '';
    if (/^[A-Za-z0-9_-]{1,128}$/.test(id)) { try { await onReceipt(id); } catch (e) { await r.body?.cancel().catch(() => {}); throw e; } }
    if (!r.ok) { await r.body?.cancel().catch(() => {}); throw new Fault([400,401,403,404,413,422].includes(r.status) ? 'PROVIDER_REJECTED' : 'LOCAL_UNREACHABLE', 502); }
    const raw = await boundedBytes(r, 8 * 1024 * 1024, 65000);
    let result; try { result = JSON.parse(new TextDecoder().decode(raw)); } catch { throw new Fault('BAD_PROVIDER_IMAGE'); }
    if (result.status === 'pending' && /^[A-Za-z0-9_-]{1,128}$/.test(result.id || '')) {
      if (onReceipt && !id) await onReceipt(result.id);
      const started = Date.now();
      while (Date.now() - started < 60000) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const poll = await fetcher(channel.gateway + '/mumu/v1/jobs/' + result.id, {headers, redirect: 'error', signal: AbortSignal.timeout(8000)});
        if (!poll.ok) { await poll.body?.cancel().catch(() => {}); throw new Fault('LOCAL_UNREACHABLE', 503); }
        const page = JSON.parse(new TextDecoder().decode(await boundedBytes(poll, 8 * 1024 * 1024, 8000)));
        if (page.status === 'ready' && typeof page.b64_json === 'string') {
          result = page; break;
        }
        if (page.status === 'failed') throw new Fault('PROVIDER_REJECTED');
      }
      if (result.status !== 'ready') throw new Fault('UPSTREAM_TIMEOUT', 504);
    }
    const b64 = result.b64_json;
    if (typeof b64 !== 'string' || !b64.length || b64.length > 6 * 1024 * 1024 || b64.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) throw new Fault('BAD_PROVIDER_IMAGE');
    return decodeShowcase(Uint8Array.from(atob(b64), ch => ch.charCodeAt(0)));
  };
}

export function bindProviders(config, fetcher=fetch) {
  const map = {};
  for (const channel of config.channels) {
    if (channel.id === 'cloud-images') map[channel.id] = cloudImages({key: channel.key, model: channel.model, fetcher});
    else map[channel.id] = gatewayProvider(channel, fetcher);
  }
  return (input, job, channel, onReceipt) => {
    const run = map[channel.id];
    if (!run) throw new Fault('CHANNEL_UNAVAILABLE', 409);
    return run(input, job, onReceipt);
  };
}

export { imageSize };
