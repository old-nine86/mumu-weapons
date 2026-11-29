import { Fault, boundedBytes } from '../refine-weapon/core.mjs';
import { planChannels } from './channels.mjs';
export const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export const hash = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
export function sourcePath(value) {
  if(typeof value!=='string'||!/^original-weapon-[A-Za-z0-9-]{1,150}\.(png|jpg)$/.test(value))throw new Fault('UNSUPPORTED_SOURCE');
  return value;
}
const allowedKeys = ['action','weaponId','requestId','previousJobId','confirmExtraCost','channel','confirmPaidFallback'];
const knownErrors = ['SOURCE_CHANGED','UNSUPPORTED_SOURCE','UNSUPPORTED_IMAGE','IMAGE_TOO_LARGE','PROVIDER_REJECTED','UPSTREAM_TIMEOUT','BAD_PROVIDER_IMAGE','LOCAL_UNREACHABLE','CHANNEL_UNAVAILABLE','NO_CHANNEL'];
export function handler(d,c) {
 return async req=>{
  const origin=req.headers.get('origin'),allowed=c.origins.includes(origin);
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
  if(allowed)Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type, apikey, x-upload-receipt','Access-Control-Allow-Methods':'POST, OPTIONS'});
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{headers,status});
  if(req.method==='OPTIONS')return new Response(null,{headers,status:allowed?204:403});
  if(req.method!=='POST')return reply({error:'METHOD_NOT_ALLOWED'},405);
  if(origin&&!allowed)return reply({error:'ORIGIN_NOT_ALLOWED'},403);
  const token=req.headers.get('x-upload-receipt')||'';
  if(!/^[a-f0-9]{64}$/.test(token))return reply({error:'UNAUTHORIZED'},401);
  try {
   if((req.headers.get('content-type')||'').split(';')[0]!=='application/json')throw new Fault('BAD_REQUEST');
   let b;try{b=JSON.parse(new TextDecoder().decode(await boundedBytes(new Response(req.body),2048,3000)));}catch{throw new Fault('BAD_REQUEST');}
   if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!allowedKeys.includes(k)))throw new Fault('BAD_REQUEST');
   if(typeof b.weaponId!=='string'||!/^[A-Za-z0-9-]{1,100}$/.test(b.weaponId)||!['process','status','retry','channels'].includes(b.action))throw new Fault('BAD_REQUEST');
   if(b.channel!=null&&b.channel!=='auto'&&!['cloud-images','local-workshop','custom-1','custom-2'].includes(b.channel))throw new Fault('BAD_REQUEST');
   // CORS, public API keys, and existence of a pending record are NEVER authorization.
   const digest=await hash(new TextEncoder().encode(token));
   const weapon=await d.access(b.weaponId,digest);
   const channels=await d.listChannels(origin);
   const result=async (j,extra={})=>({weaponId:b.weaponId,publication:'pending',reviewRequired:true,job:j?await d.view(j):null,original:await d.original(weapon),channels:channels.channels,autoPolicy:channels.autoPolicy,...extra});
   if(b.action==='channels'||b.action==='status'){
    if(b.action==='channels')return reply(await result(await d.latest(b.weaponId)));
    return reply(await result(await d.latest(b.weaponId)));
   }
   if(!c.enabled||!c.ready)return reply(await result(null,{error:'NOT_CONFIGURED'}),503);
   if(!uuid(b.requestId))throw new Fault('BAD_REQUEST');
   if(b.action==='retry'&&(b.confirmExtraCost!==true||!uuid(b.previousJobId)))throw new Fault('COST_CONFIRMATION_REQUIRED');
   const confirmPaid=b.confirmPaidFallback===true||(b.action==='retry'&&b.confirmExtraCost===true);
   let plan;
   try { plan=planChannels(channels.channels,{channel:b.channel||'auto',confirmPaid}); }
   catch(e){ return reply(await result(await d.latest(b.weaponId),{error:e instanceof Fault?e.code:'NO_CHANNEL'}),e instanceof Fault?e.status||409:503); }
   const job=await d.claim({weaponId:b.weaponId,digest,requestId:b.requestId,previousJobId:b.action==='retry'?b.previousJobId:null});
   if(!job.claimed)return reply(await result(job,{duplicate:true}),job.state==='generating'?202:200);
   let billedStarted=false,tried=[],output=null,used=null;
   try {
    const path=sourcePath(weapon.analysis?.original_file_path);
    if(job.source_path!==path)throw new Fault('SOURCE_CHANGED',409);
    const input=await d.read(path);
    await d.save(job.id,{source_sha256:await hash(input.bytes),stage:'source_validated',selected_channel:b.channel||'auto'});
    for (const channel of plan.queue) {
     const billable=!!channel.billed;
     await d.save(job.id,{stage:'image_requested',tried,used_channel:channel.id});
     if(billable)billedStarted=true;
     try {
      output=await d.generate(input,job,channel,async id=>d.save(job.id,{provider_request_id:id}));
      tried=[...tried,{id:channel.id,result:'ok'}];
      used=channel;
      await d.save(job.id,{tried,used_channel:channel.id});
      break;
     } catch(e) {
      const code=knownErrors.includes(e.code)?e.code:'PROCESSING_FAILED';
      tried=[...tried,{id:channel.id,result:'failed',error:code}];
      await d.save(job.id,{tried});
      const uncertain=billable&&code!=='PROVIDER_REJECTED';
      const rest=plan.queue.slice(plan.queue.findIndex(item=>item.id===channel.id)+1);
      if(uncertain) throw Object.assign(new Fault(code,502),{uncertain:true});
      // Auto never silently starts a billed channel; tell the operator to confirm instead of ending on the unpaid error only.
      if((rest[0]?.billed||(!rest.length&&plan.paid?.length))&&!confirmPaid) throw Object.assign(new Fault('PAID_CONFIRMATION_REQUIRED',409),{uncertain:false});
      if(!rest.length) throw Object.assign(new Fault(code,e.status||502),{uncertain:false});
     }
    }
    if(!output||!used)throw new Fault('NO_CHANNEL',503);
    await d.put(job.id+'/showcase.png',output);
   }catch(e){
    const uncertain=e.uncertain===true||(billedStarted&&e.code!=='PROVIDER_REJECTED'&&e.code!=='PAID_CONFIRMATION_REQUIRED'&&e.code!=='CHANNEL_UNAVAILABLE'&&e.code!=='NO_CHANNEL'&&e.code!=='SOURCE_CHANGED');
    const safe=knownErrors.includes(e.code)||e.code==='PAID_CONFIRMATION_REQUIRED'?e.code:'PROCESSING_FAILED';
    const failed=await d.save(job.id,{state:uncertain?'uncertain':'failed',error_code:safe,tried});
    return reply(await result(failed,{error:safe,mayHaveCharged:billedStarted,tried}),safe==='PAID_CONFIRMATION_REQUIRED'?409:502);
   }
   const ready=await d.finish(job.id);
   return reply(await result(ready,{tried,usedChannel:used.id}));
  }catch(e){return reply({error:e instanceof Fault?e.code:'BACKEND_NOT_READY'},e instanceof Fault?e.status:503);}
 };
}
