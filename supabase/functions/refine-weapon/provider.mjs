import { boundedBytes, Fault, imageSize } from './core.mjs';
// Required deployment configuration: operator must verify this model supports both Images endpoints.
export function validModel(model) { return typeof model === 'string' && /^[A-Za-z0-9._-]{1,100}$/.test(model); }
// Fixed official endpoint only. No user-controlled model, base URL, prompt, quality, dimensions or image URL.
export function provider({ key, model, fetcher = fetch }) {
  return async (kind, input, onReceipt) => {
    if (!key || !validModel(model)) throw new Fault('NOT_CONFIGURED', 503);
    const maskPrompt = 'Return ONLY a binary segmentation mask for the real brick toy weapon in this photograph. Preserve exact framing, position, orientation, scale and silhouette. White RGB(255,255,255) for ALL real weapon bricks including pale parts and holes correctly cut out; black RGB(0,0,0) for everything else including tabletop, shadows, hands and background. Do not render a weapon, do not redesign, add, remove or rearrange parts. Full canvas 1024x1024, no crop or camera change, opaque PNG.';
    const bgPrompt = 'Empty premium toy display cabinet background, macaron cream pink and baby blue, rounded brick display niche, soft studio lighting, subtle brick studs around edges. Large completely empty central area for a real photographed collectible. No weapon, no character, no hand, no product, no writing, no logo. Square front-facing product photograph.';
    const options = { model, n: 1, size: '1024x1024', quality: 'low', output_format: 'png' };
    let body, headers = { Authorization: 'Bearer ' + key };
    if (kind === 'mask') {
      body = new FormData(); for (const [k,v] of Object.entries(options)) body.set(k,String(v));
      body.set('prompt',maskPrompt); body.set('image',new Blob([input],{type:'image/png'}),'source.png');
    } else { body = JSON.stringify({ ...options, prompt: bgPrompt }); headers['Content-Type']='application/json'; }
    const r = await fetcher('https://api.openai.com/v1/images/' + (kind === 'mask' ? 'edits' : 'generations'), {
      method:'POST', headers, body, redirect:'error', signal:AbortSignal.timeout(65000)
    });
    const requestId = r.headers.get('x-request-id') || '';
    if (onReceipt && /^[A-Za-z0-9_-]{1,128}$/.test(requestId)) {
      try { await onReceipt(requestId); } catch(e) { await r.body?.cancel().catch(() => {}); throw e; }
    }
    const bytes = await boundedBytes(r,8*1024*1024,65000);
    let result; try { result=JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new Fault('BAD_PROVIDER_IMAGE'); }
    const encoded = result.data?.[0]?.b64_json;
    if (typeof encoded !== 'string' || encoded.length > 6*1024*1024 || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) throw new Fault('BAD_PROVIDER_IMAGE');
    const image=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const dimensions=imageSize(image,'image/png');
    if(dimensions.width!==1024 || dimensions.height!==1024) throw new Fault('BAD_PROVIDER_IMAGE');
    return image;
  };
}
