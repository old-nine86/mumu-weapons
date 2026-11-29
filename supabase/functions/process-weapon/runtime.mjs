import { Fault, boundedBytes, imageSize } from '../refine-weapon/core.mjs';
import { sourcePath, uuid } from './core.mjs';
import { decodePNG } from '../refine-weapon/png.mjs';
import { readChannelConfig, listChannels, bindProviders } from './channels.mjs';
export function configuration(get){
 const base=(get('SUPABASE_URL')||'').replace(/\/+$/,''),service=get('SUPABASE_SERVICE_ROLE_KEY')||'',key=get('OPENAI_API_KEY')||'',model=get('MUMU_PROCESS_IMAGE_MODEL')||'';
 const origins=(get('MUMU_PROCESS_ORIGINS')||'').split(',').map(s=>s.trim()).filter(Boolean),dailyLimit=Number(get('MUMU_PROCESS_DAILY_LIMIT')||3);
 const channelConfig=readChannelConfig(get);
 let valid=false;try{const u=new URL(base);valid=u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash;}catch{}
 const coreReady=!!(valid&&service&&origins.length&&Number.isInteger(dailyLimit)&&dailyLimit>=1&&dailyLimit<=10);
 return {base,service,key,model,origins,dailyLimit,channelConfig,
  enabled:get('MUMU_PROCESS_ENABLED')==='true',
  ready:!!(coreReady&&get('MUMU_PROCESS_ENABLED')==='true'&&channelConfig.channels.some(channel=>channel.configured))};
}
const codes=['UNAUTHORIZED','NOT_PENDING','SOURCE_CHANGED','DAILY_LIMIT','ATTEMPT_LIMIT','RETRY_BLOCKED','STALE_RETRY','BAD_LIMIT','NOT_READY'];
export function dependencies(c,fetcher=fetch){
 const headers={apikey:c.service,Authorization:'Bearer '+c.service};
 async function api(path,opts={}){
  const r=await fetcher(c.base+path,{...opts,headers:{...headers,...opts.headers},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok){let text='';try{text=new TextDecoder().decode(await boundedBytes(new Response(r.body),65536));}catch{}const code=codes.find(x=>text.includes(x));throw new Fault(code||'BACKEND_NOT_READY',code==='UNAUTHORIZED'?401:code?409:503);}
  if(r.status===204)return null;return JSON.parse(new TextDecoder().decode(await boundedBytes(r,1024*1024)));
 }
 const rpc=(name,body)=>api('/rest/v1/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const latest=async id=>(await api('/rest/v1/weapon_process_jobs?weapon_id=eq.'+encodeURIComponent(id)+'&order=attempt.desc&limit=1'))[0]||null;
 const sign=async(bucket,path)=>{
  const j=await api('/storage/v1/object/sign/'+bucket+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:300})});
  if(typeof j.signedURL!=='string'||!j.signedURL.startsWith('/object/sign/'+bucket+'/'+path+'?'))throw new Fault('BACKEND_NOT_READY',503);
  const u=new URL(c.base+'/storage/v1'+j.signedURL);if(u.origin!==new URL(c.base).origin)throw new Fault('BACKEND_NOT_READY',503);return u.href;
 };
 const save=async(id,patch)=>{
  const rows=await api('/rest/v1/weapon_process_jobs?id=eq.'+encodeURIComponent(id)+'&state=eq.generating',{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({...patch,updated_at:new Date().toISOString()})});
  if(rows?.length!==1)throw new Fault('STATE_CONFLICT',409);return rows[0];
 };
 return {
  access:(id,digest)=>rpc('access_weapon_process',{p_weapon:id,p_digest:digest}),latest,
  claim:({weaponId,digest,requestId,previousJobId})=>rpc('claim_weapon_process',{p_weapon:weaponId,p_digest:digest,p_request:requestId,p_previous:previousJobId,p_daily_limit:c.dailyLimit}),save,
  finish:id=>rpc('finish_weapon_process',{p_job:id}),
  original:w=>sign('mumu-weapon-originals',sourcePath(w.analysis?.original_file_path)),
  read:async path=>{
   const r=await fetcher(c.base+'/storage/v1/object/mumu-weapon-originals/'+sourcePath(path),{headers,redirect:'error',signal:AbortSignal.timeout(15000)});
   const mime=(r.headers.get('content-type')||'').split(';')[0].toLowerCase();
   if(!['image/png','image/jpeg'].includes(mime)){await r.body?.cancel().catch(()=>{});throw new Fault('UNSUPPORTED_IMAGE');}
   const bytes=await boundedBytes(r,8*1024*1024);imageSize(bytes,mime);if(mime==='image/png')await decodePNG(bytes);return {bytes,mime};
  },
  listChannels:origin=>listChannels(c.channelConfig||readChannelConfig(()=>undefined),{origin,fetcher}),
  generate:bindProviders(c.channelConfig||{channels:[]},fetcher),
  put:async(path,bytes)=>{
   if(!/^[0-9a-f-]{36}\/showcase\.png$/.test(path)||!uuid(path.split('/')[0]))throw new Fault('STORAGE_FAILED');
   const r=await fetcher(c.base+'/storage/v1/object/mumu-process-candidates/'+path,{method:'POST',headers:{...headers,'Content-Type':'image/png','x-upsert':'false'},body:bytes,redirect:'error',signal:AbortSignal.timeout(15000)});
   if(!r.ok){await r.body?.cancel().catch(()=>{});throw new Fault('STORAGE_FAILED',503);}await r.body?.cancel().catch(()=>{});
  },
  view:async j=>{
   if(!j)return null;
   if(!uuid(j.id))throw new Fault('BACKEND_NOT_READY',503);
   return {id:j.id,state:j.state,attempt:j.attempt,stage:j.stage,error:j.error_code||null,requestId:j.request_id,providerRequestId:j.provider_request_id||null,
    selectedChannel:j.selected_channel||'auto',usedChannel:j.used_channel||null,tried:Array.isArray(j.tried)?j.tried:[],
    showcase:j.state==='ready'?await sign('mumu-process-candidates',j.id+'/showcase.png'):null,expiresIn:j.state==='ready'?300:null,aiEdited:true,fidelityVerified:false};
  }
 };
}
