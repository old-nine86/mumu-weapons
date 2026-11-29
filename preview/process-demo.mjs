import { handler, hash } from '../supabase/functions/process-weapon/core.mjs';
import { Fault } from '../supabase/functions/refine-weapon/core.mjs';
export async function createProcessDemo(){
 const control={calls:0,failNext:false,timeoutNext:false,localAvailable:false,lastChannel:null},urls=[];
 const make=bg=>{const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" rx="50" fill="${bg}"/><rect x="100" y="55" width="400" height="490" rx="100" fill="#edf4f6"/><path d="M280 100h40v220h30v50h-30v130h-40V370h-30v-50h30z" fill="#7cc8d0"/><path d="M280 370h40v90h-40z" fill="#f1ce61"/><text x="48" y="570" font-size="20" fill="#765c70">OFFLINE DIAGRAM / NOT AI / NOT LOCAL WORKSHOP</text></svg>`;const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));urls.push(url);return url;};
 let original=make('#e4ddd4'),showcase=make('#f7dfe9'),job=null;
 const token='a'.repeat(64),digest=await hash(new TextEncoder().encode(token));
 const weapon={id:'demo-weapon',status:'pending',analysis:{original_file_path:'original-weapon-offline.png'}};
 const deps={
  access:async(id,h)=>{if(id!==weapon.id||h!==digest)throw new Fault('UNAUTHORIZED',401);return weapon;},
  latest:async()=>job,
  listChannels:async()=>({channels:[
   {id:'cloud-images',label:'云端图像API',kind:'cloud',billed:true,audience:'any',configured:true,available:true,reason:''},
   {id:'local-workshop',label:'本地影像工坊',kind:'local',billed:false,audience:'review',configured:!!control.localAvailable,available:!!control.localAvailable,reason:control.localAvailable?'':'离线演示默认不假装本地影像工坊已接通。'},
   {id:'custom-1',label:'其他图像API 1',kind:'custom',billed:true,audience:'review',configured:false,available:false,reason:'预留槽位尚未配置网关，当前不可用。'},
   {id:'custom-2',label:'其他图像API 2',kind:'custom',billed:true,audience:'review',configured:false,available:false,reason:'预留槽位尚未配置网关，当前不可用。'}
  ],autoPolicy:{order:['local-workshop','custom-1','custom-2','cloud-images'],skipsUnconfirmedPaid:true,excludesBuiltinGenerateImage:true,localReviewOnly:true}}),
  claim:async({requestId,previousJobId})=>{
   if(job&&(job.request_id===requestId||!previousJobId))return {...job,claimed:false};
   if(previousJobId&&job?.id!==previousJobId)throw new Fault('STALE_RETRY',409);
   if(job&&!['ready','failed'].includes(job.state))throw new Fault('RETRY_BLOCKED',409);
   if((job?.attempt||0)>=3)throw new Fault('ATTEMPT_LIMIT',409);
   job={id:crypto.randomUUID(),request_id:requestId,attempt:(job?.attempt||0)+1,state:'generating',stage:'reserved',source_path:weapon.analysis.original_file_path};return {...job,claimed:true};
  },
  read:async()=>({bytes:new Uint8Array([1,2,3]),mime:'image/png'}),
  save:async(_id,patch)=>Object.assign(job,patch),
  generate:async(_i,_j,channel)=>{control.calls++;control.lastChannel=channel.id;await Promise.resolve();if(control.timeoutNext)throw new Fault('UPSTREAM_TIMEOUT');if(control.failNext)throw new Fault('PROVIDER_REJECTED');return new Uint8Array([4,5,6]);},
  put:async()=>{},finish:async()=>Object.assign(job,{state:'ready',stage:'artifacts_saved',used_channel:control.lastChannel}),original:async()=>original,
  view:async j=>j?{id:j.id,state:j.state,attempt:j.attempt,stage:j.stage,error:j.error_code,usedChannel:j.used_channel,tried:j.tried,showcase:j.state==='ready'?showcase:null,aiEdited:true,fidelityVerified:false}:null
 };
 const handle=handler(deps,{origins:['https://offline.invalid'],enabled:true,ready:true});
 return {control,receipt:{weaponId:weapon.id,processingReceipt:token},transport:async(body,t)=>{const r=await handle(new Request('https://offline.invalid/process',{method:'POST',headers:{'content-type':'application/json','origin':'https://offline.invalid','x-upload-receipt':t},body:JSON.stringify(body)}));return r.json();},cleanup:()=>urls.splice(0).forEach(u=>URL.revokeObjectURL(u))};
}
