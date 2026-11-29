import { Fault, boundedBytes, sourceURL, readSource } from './core.mjs';
import { provider, validModel } from './provider.mjs';
import { decodePNG, encodePNG } from './png.mjs';
import { square, applyMask, composite } from './pixels.mjs';
export function configuration(get) {
  const base=(get('SUPABASE_URL')||'').replace(/\/+$/,'');
  const service=get('SUPABASE_SERVICE_ROLE_KEY')||'';
  const providerKey=get('OPENAI_API_KEY')||'';
  const model=get('MUMU_IMAGE_MODEL')||'';
  const origins=(get('MUMU_AI_ORIGINS')||'').split(',').map(x=>x.trim()).filter(Boolean);
  const dailyLimit=Number(get('MUMU_AI_DAILY_LIMIT')||'3');
  return {base,service,providerKey,model,origins,dailyLimit,
    enabled:get('MUMU_AI_ENABLED')==='true',
    ready:!!(base.startsWith('https://')&&service&&providerKey&&validModel(model)&&origins.length&&Number.isInteger(dailyLimit)&&dailyLimit>=1&&dailyLimit<=10),
    inputBucket:get('MUMU_AI_INPUT_BUCKET')||'mumu-weapon-images',
    candidateBucket:'mumu-ai-candidates',approvedBucket:'mumu-ai-approved'};
}
const dbCodes=['NOT_PENDING','SOURCE_CHANGED','NO_FAILED_JOB','ATTEMPT_LIMIT','DAILY_LIMIT','BAD_LIMIT','NO_JOB','NOT_READY','STATE_CONFLICT'];
export function dependencies(c, fetcher=fetch) {
  const headers={apikey:c.service,Authorization:'Bearer '+c.service};
  async function api(path,options={}) {
    const r=await fetcher(c.base+path,{...options,headers:{...headers,...options.headers},redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!r.ok) {
      let message='';try {const bytes=await boundedBytes(new Response(r.body),65536);message=new TextDecoder().decode(bytes);}catch{}
      const code=dbCodes.find(code=>message.includes(code));
      throw new Fault(code||'BACKEND_NOT_READY',code?409:503);
    }
    if(r.status===204)return null;
    const bytes=await boundedBytes(r,1024*1024);
    return bytes.length?JSON.parse(new TextDecoder().decode(bytes)):null;
  }
  const rpc=(name,body)=>api('/rest/v1/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const latest=async id=>(await api('/rest/v1/weapon_ai_jobs?weapon_id=eq.'+encodeURIComponent(id)+'&order=attempt.desc&limit=1'))[0]||null;
  const path=(bucket,key)=>'/storage/v1/object/'+bucket+'/'+key;
  async function putIn(bucket,key,bytes) {
    const r=await fetcher(c.base+path(bucket,key),{method:'POST',headers:{...headers,'Content-Type':'image/png','x-upsert':'false'},body:bytes,redirect:'error',signal:AbortSignal.timeout(15000)});
    // A previous attach may have uploaded an immutable object before DB commit. Never overwrite it.
    if(!r.ok) {
      let duplicate=r.status===409;
      if(!duplicate) {
        try { const raw=await boundedBytes(new Response(r.body),65536); const error=JSON.parse(new TextDecoder().decode(raw)); duplicate=String(error.statusCode)==='409'&&error.error==='Duplicate'; } catch {}
      }
      if(!duplicate)throw new Fault('STORAGE_FAILED',503);
      if(bucket!==c.approvedBucket)throw new Fault('STORAGE_CONFLICT',409);
    }
    await r.body?.cancel().catch(()=>{});
  }
  async function download(key) {
    const r=await fetcher(c.base+path(c.candidateBucket,key),{headers,redirect:'error',signal:AbortSignal.timeout(15000)});
    if((r.headers.get('content-type')||'').split(';')[0]!=='image/png')throw new Fault('BAD_PROVIDER_IMAGE');
    return boundedBytes(r,8*1024*1024);
  }
  async function signed(key,bucket=c.candidateBucket) {
    const result=await api('/storage/v1/object/sign/'+bucket+'/'+key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:300})});
    const url=new URL(c.base+'/storage/v1'+result.signedURL);
    if(url.origin!==new URL(c.base).origin)throw new Fault('BACKEND_NOT_READY',503);
    return url.href;
  }
  async function save(id,patch) {
    const rows=await api('/rest/v1/weapon_ai_jobs?id=eq.'+encodeURIComponent(id)+'&state=eq.generating',{
      method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},
      body:JSON.stringify({...patch,updated_at:new Date().toISOString()})});
    if(rows?.length!==1)throw new Fault('STATE_CONFLICT',409);
    return rows[0];
  }
  const generate=provider({key:c.providerKey,model:c.model,fetcher});
  return {
    fetchSource:fetcher,
    original:async weapon=> {
      const original=weapon.analysis?.original_file_path;
      if(original) {
        if(!/^original-weapon-[A-Za-z0-9-]+\.(png|jpg|webp)$/.test(original))throw new Fault('UNSUPPORTED_SOURCE');
        return signed(original,'mumu-weapon-originals');
      }
      return sourceURL(weapon.analysis?.original_image_url||weapon.image_url,c.base,c.inputBucket);
    },
    authorize:async key=>rpc('list_pending_weapons_v2',{input_review_key:key}),
    latest,
    claim:(id,source,retry)=>rpc('claim_weapon_ai_job',{p_weapon:id,p_source:source,p_retry:retry,p_daily_limit:c.dailyLimit}),
    save,
    put:(key,bytes)=>putIn(c.candidateBucket,key,bytes),
    makeSubject:async (bytes,job)=> {
      const source=square(await decodePNG(bytes));
      const normalized=await encodePNG(source);
      await save(job.id,{stage:'mask_requested'});
      const mask=await decodePNG(await generate('mask',normalized,id=>save(job.id,{mask_request_id:id})));
      return encodePNG(applyMask(source,mask));
    },
    makeBackground:async job=>{await save(job.id,{stage:'background_requested'});return generate('background',undefined,id=>save(job.id,{background_request_id:id}));},
    compose:async(subject,bg)=>encodePNG(composite(await decodePNG(subject),await decodePNG(bg))),
    view:async job=> {
      if(!job)return null;
      const result={id:job.id,state:job.state,attempt:job.attempt,error:job.error_code||null,stage:job.stage||'reserved',
        updatedAt:job.updated_at,maskRequestId:job.mask_request_id||null,backgroundRequestId:job.background_request_id||null};
      if(['ready','attached'].includes(job.state)) {
        result.cutout=await signed(job.id+'/cutout.png');
        result.showcase=await signed(job.id+'/showcase.png');
      }
      return result;
    },
    attach:async(weapon,key)=> {
      const job=await latest(weapon.id);
      if(!job||!['ready','attached'].includes(job.state))throw new Fault('NOT_READY',409);
      const current=sourceURL(weapon.analysis?.ai_input_url||weapon.analysis?.original_image_url||weapon.image_url,c.base,c.inputBucket);
      if(job.source_url!==current)throw new Fault('SOURCE_CHANGED',409);
      if(!/^[a-f0-9]{64}$/.test(job.source_sha256||''))throw new Fault('SOURCE_CHANGED',409);
      const actual=await readSource(current,fetcher);
      const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',actual))].map(n=>n.toString(16).padStart(2,'0')).join('');
      if(hash!==job.source_sha256)throw new Fault('SOURCE_CHANGED',409);
      const urls={};
      for(const name of ['cutout','background','showcase']) {
        const object=job.id+'/'+name+'.png';
        await putIn(c.approvedBucket,object,await download(object));
        urls[name]=c.base+'/storage/v1/object/public/'+c.approvedBucket+'/'+object;
      }
      return rpc('attach_weapon_ai_job',{p_job:job.id,p_key:key,p_cutout:urls.cutout,p_background:urls.background,p_showcase:urls.showcase});
    }
  };
}
