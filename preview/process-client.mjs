// Receipt stays in memory only. One logical request ID survives duplicate notifications/network errors.
export class ProcessClient {
 constructor({enabled=false,transport,randomUUID=()=>crypto.randomUUID(),channel='auto'}){this.enabled=enabled;this.transport=transport;this.randomUUID=randomUUID;this.channel=channel;this.items=new Map();this.busy=new Map();}
 async dispatch(item,body){
  try{
   const result=await this.transport(body,item.token);
   if(result.channels)item.lastChannels=result.channels;
   if(result.job){item.job=result.job;item.uncertain=['generating','uncertain'].includes(result.job.state);if(body.action==='retry')item.retryRequest=null;}
   if(!result.job&&!['status','channels'].includes(body.action)&&!['NOT_CONFIGURED','UNAUTHORIZED','PAID_CONFIRMATION_REQUIRED','NO_CHANNEL','CHANNEL_UNAVAILABLE'].includes(result.error))item.uncertain=true;
   return result;
  }catch{
   if(['channels','status'].includes(body.action))return {error:'CONNECTION_UNCERTAIN',mayHaveCharged:false};
   item.uncertain=true;return {error:'CONNECTION_UNCERTAIN',mayHaveCharged:true};
  }
 }
 acceptPending(receipt,options={}){
  if(!receipt||typeof receipt.weaponId!=='string')return Promise.resolve({error:'NO_RECEIPT'});
  if(!this.enabled)return Promise.resolve({error:'NOT_CONFIGURED'});
  if(!/^[a-f0-9]{64}$/.test(receipt.processingReceipt||''))return Promise.resolve({error:'NO_RECEIPT'});
  if(!this.items.has(receipt.weaponId))this.items.set(receipt.weaponId,{token:receipt.processingReceipt,requestId:this.randomUUID(),job:null,uncertain:false,channel:options.channel||this.channel||'auto'});
  const item=this.items.get(receipt.weaponId);
  item.token=receipt.processingReceipt;
  if(options.channel)item.channel=options.channel;
  if(item.job)return this.call(receipt.weaponId,'status');
  if(this.busy.has(receipt.weaponId))return this.busy.get(receipt.weaponId);
  const work=Promise.resolve().then(async()=>{
   if((item.channel||'auto')==='auto'&&!options.confirmPaidFallback){
    const listed=await this.dispatch(item,{action:'channels',weaponId:receipt.weaponId});
    if(listed.error&&!listed.channels)return listed;
    const unpaid=(listed.channels||[]).some(channel=>channel.available&&!channel.billed);
    if(!unpaid)return {error:(listed.channels||[]).some(channel=>channel.available&&channel.billed)?'PAID_CONFIRMATION_REQUIRED':'NO_CHANNEL',channels:listed.channels,autoPolicy:listed.autoPolicy,publication:'pending',reviewRequired:true,original:listed.original,job:listed.job||null};
   }
   return this.dispatch(item,{action:'process',weaponId:receipt.weaponId,requestId:item.requestId,channel:item.channel||'auto',confirmPaidFallback:!!options.confirmPaidFallback});
  }).finally(()=>this.busy.delete(receipt.weaponId));
  this.busy.set(receipt.weaponId,work);return work;
 }
 call(id,action,confirmExtraCost=false,extra={}){
  if(this.busy.has(id))return this.busy.get(id);
  const item=this.items.get(id);if(!item)return Promise.resolve({error:'NO_RECEIPT'});
  if(action==='retry'&&(!confirmExtraCost||item.uncertain||!['failed','ready'].includes(item.job?.state)))return Promise.resolve({error:'RETRY_BLOCKED'});
  if(action==='retry'&&!item.retryRequest)item.retryRequest=this.randomUUID();
  const body={action,weaponId:id};
  if(action==='process')Object.assign(body,{requestId:item.requestId,channel:extra.channel||item.channel||'auto',confirmPaidFallback:!!extra.confirmPaidFallback});
  if(action==='retry')Object.assign(body,{requestId:item.retryRequest,previousJobId:item.job.id,confirmExtraCost:true,channel:extra.channel||item.channel||'auto',confirmPaidFallback:true});
  const work=this.dispatch(item,body).finally(()=>this.busy.delete(id));
  this.busy.set(id,work);return work;
 }
 clear(){this.items.clear();this.busy.clear();}
}
export function liveTransport(cloud,fetcher=fetch){
 const u=new URL(cloud.url);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw new Error('Invalid project URL');
 return async(body,token)=>{
  const r=await fetcher(u.origin+'/functions/v1/process-weapon',{method:'POST',headers:{'Content-Type':'application/json',apikey:cloud.anonKey||'','x-upload-receipt':token},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(100000)});
  return r.json();
 };
}
export const messages={NOT_CONFIGURED:'成品图处理尚未开启；没有发起生成。',NO_RECEIPT:'作品已待审，但尚无云端签发的处理回执；没有发起生成。',UNAUTHORIZED:'处理回执无效或已过期，请通过原提交入口续领；不要反复提交原照。',NOT_PENDING:'作品已不在待审状态，请返回站长后仓核对。',SOURCE_CHANGED:'原照记录已变化，旧任务不能用于此作品。',DAILY_LIMIT:'已到今日处理次数上限，失败也计入；请稍后再来。',ATTEMPT_LIMIT:'这件作品已到三次尝试上限。',RETRY_BLOCKED:'处理或计费状态尚未核对，不能再次生成；请先查看任务。',STALE_RETRY:'任务已更新，已阻止重复重做；请查看任务。',PROVIDER_REJECTED:'图像服务未接受请求，请检查格式、配置或额度后再决定重试。',UPSTREAM_TIMEOUT:'图像服务超时，可能已计费；需站长核对记录后恢复，不会自动重试。',UNSUPPORTED_IMAGE:'照片格式或尺寸暂不支持（PNG/JPEG，每边最多2048像素、8MiB）；原照不变。',UNSUPPORTED_SOURCE:'没有可核验的私有原照，请通过新版提交入口交图。',BAD_PROVIDER_IMAGE:'返回图片格式不合格；可能已计费，已停止后续操作。',CONNECTION_UNCERTAIN:'连接中断，任务可能仍在处理或已计费。请查看任务，不要重复生成。',PAID_CONFIRMATION_REQUIRED:'当前可用的是可能计费的云端或第三方通道。自动模式不会在未确认时扣费，请手动选择或确认后再生成。',NO_CHANNEL:'没有可用的处理通道。云端需先完成配置，本地影像工坊需本机或局域网网关可达。',CHANNEL_UNAVAILABLE:'所选通道当前不可用，请查看原因后改选或稍后再试。',LOCAL_UNREACHABLE:'本机或局域网网关不可达，未改走付费云端。',CHANNEL_NOT_ALLOWED:'该通道仅供站长本机审核使用，不能从公网上传直接访问台式机。'};
