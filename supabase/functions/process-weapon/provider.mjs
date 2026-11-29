import { Fault, boundedBytes } from '../refine-weapon/core.mjs';
import { decodePNG, encodePNG } from '../refine-weapon/png.mjs';
import { validModel } from '../refine-weapon/provider.mjs';
export const prompt = `Edit this real photograph into ONE finished premium toy-product showcase image. The child's physical construction-brick weapon is the sole subject. Preserve its real silhouette, proportions, length, thickness, holes, negative spaces, studs, thin tips, colors, exact visible parts and arrangement. Do not redesign, straighten, add, duplicate, remove, recolor or invent pieces. Do not replace the weapon with a similar toy. Remove the entire original wood floor/table/background and its cast shadows, including gray-brown remnants at the sword tip, tiny outer studs, narrow gaps and holes. Replace all background pixels with a soft refined pale pink, baby blue and cream macaron toy-cabinet niche. Subtle studio lighting, generous breathing room, low contrast backdrop, no floor texture or dirty edge halo. Show the whole weapon unclipped; no character, hand, person, text, logos or extra weapon. Deliver a single opaque square PNG with the finished backdrop, not a mask, not a transparent cutout, not a checkerboard. Fidelity is more important than decoration.`;
export function provider({key,model,fetcher=fetch}){
 return async(input,_job,onReceipt)=>{
  if(!key||!validModel(model))throw new Fault('NOT_CONFIGURED',503);
  const body=new FormData();
  for(const [k,v] of Object.entries({model,n:1,size:'1024x1024',quality:'medium',output_format:'png',background:'opaque',prompt}))body.set(k,String(v));
  body.set('image',new Blob([input.bytes],{type:input.mime}),input.mime==='image/png'?'source.png':'source.jpg');
  let r;try{r=await fetcher('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+key},body,redirect:'error',signal:AbortSignal.timeout(65000)});}catch{throw new Fault('UPSTREAM_TIMEOUT',504);}
  const id=r.headers.get('x-request-id')||'';
  if(/^[A-Za-z0-9_-]{1,128}$/.test(id)){try{await onReceipt(id);}catch(e){await r.body?.cancel().catch(()=>{});throw e;}}
  if(!r.ok){await r.body?.cancel().catch(()=>{});throw new Fault([400,401,403,404,413,422,429].includes(r.status)?'PROVIDER_REJECTED':'UPSTREAM_TIMEOUT',502);}
  const raw=await boundedBytes(r,8*1024*1024,65000);let j;try{j=JSON.parse(new TextDecoder().decode(raw));}catch{throw new Fault('BAD_PROVIDER_IMAGE');}
  const b64=j.data?.length===1?j.data[0].b64_json:null;
  if(typeof b64!=='string'||!b64.length||b64.length>6*1024*1024||b64.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b64))throw new Fault('BAD_PROVIDER_IMAGE');
  let image;try{image=await decodePNG(Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0)));}catch{throw new Fault('BAD_PROVIDER_IMAGE');}
  if(image.width!==1024||image.height!==1024)throw new Fault('BAD_PROVIDER_IMAGE');
  for(let i=3;i<image.bitmap.length;i+=4)if(image.bitmap[i]!==255)throw new Fault('BAD_PROVIDER_IMAGE');
  // Validate and strip metadata, but NEVER run the failed mask/old-floor pasteback pipeline.
  return encodePNG(image);
 };
}
