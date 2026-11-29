import { liveEnabled } from './ai-refinement-config.mjs';
import { ProcessClient, liveTransport, messages } from './process-client.mjs';
import { createProcessDemo } from './process-demo.mjs';
const $=s=>document.querySelector(s),cloud=window.MUMU_SUPABASE||{};
let demo=null,client=null,item=null,epoch=0,mode='locked';
const channelLabel={auto:'自动', 'cloud-images':'云端图像API','local-workshop':'本地影像工坊','custom-1':'其他图像API 1','custom-2':'其他图像API 2'};
function selectedChannel(){return document.querySelector('input[name="channel"]:checked')?.value||'auto';}
function status(text){$('#status').textContent=text;}
function el(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
function reset(){epoch++;client?.clear();demo?.cleanup();client=null;demo=null;item=null;mode='locked';$('#items').replaceChildren();$('#channelStatus').replaceChildren();status('本页已清空。已发出的处理不会因此撤销，不要重复提交原照。');}
function paintChannels(list){
 const root=$('#channelStatus');root.replaceChildren();
 for(const channel of list||[]){
  const li=el('li',channel.label+'：'+(channel.available?'可用'+(channel.billed?'（可能计费）':''):'不可用。 '+(channel.reason||'')));
  li.dataset.id=channel.id;root.append(li);
 }
}
function image(url,label){
 const f=el('figure');f.append(el('figcaption',label));
 if(!url){f.append(el('p','尚无图片'));return f;}
 let safe=false;try{const u=new URL(url);safe=mode==='demo'?u.protocol==='blob:':u.protocol==='https:'&&u.origin===new URL(cloud.url).origin&&u.pathname.startsWith('/storage/v1/object/sign/');}catch{}
 if(!safe){f.append(el('p','图片暂不可用'));return f;}
 const img=el('img');img.src=url;img.alt=label;img.referrerPolicy='no-referrer';img.loading='lazy';img.addEventListener('error',()=>img.replaceWith(el('p','图片可能过期，请查看任务刷新图片；不会重新生成。')));f.append(img);return f;
}
function render(){
 const root=$('#items');root.replaceChildren();if(!item)return;
 const card=el('article');card.className='work';const busy=client?.busy.has(item.id);card.setAttribute('aria-busy',String(!!busy));
 card.append(el('h2',mode==='demo'?'离线待审示意（非 AI、非本地工坊成果）':'待审作品'));
 const j=item.job;card.append(el('p',({generating:'处理中，请勿重复提交。',ready:'成品图已备好，仍待人工审核；细节保真未经确认。',failed:'未生成成功，请看失败原因。',uncertain:'状态未知，可能已计费；需站长核对后才能恢复。'})[j?.state]||'等待选择通道或处理回执。'));
 if(j?.usedChannel||item.usedChannel)card.append(el('p','实际使用通道：'+(channelLabel[j?.usedChannel||item.usedChannel]||j?.usedChannel)));
 if(item.error)card.append(el('p',messages[item.error]||'处理未完成；请核对任务，不要直接重复生成。'));
 paintChannels(item.channels||client?.items.get(item.id)?.lastChannels);
 const images=el('div');images.className='images';images.append(image(item.original,'原始照片 · 保留不变'),image(j?.showcase,'橱窗成品图 · 未审核'));card.append(images);
 if(j?.providerRequestId)card.append(el('p','核对用请求编号：'+j.providerRequestId));
 const actions=el('div');actions.className='actions';
 const start=el('button',item.error==='PAID_CONFIRMATION_REQUIRED'?'确认使用可能计费的云端通道':'按当前通道开始处理');start.type='button';start.dataset.action='process';start.disabled=!!busy||['generating','ready'].includes(j?.state);start.addEventListener('click',()=>act('process'));actions.append(start);
 for(const [action,label] of [['status','查看任务 / 刷新图片'],['retry','核对后重做']]){
  const button=el('button',label);button.type='button';button.dataset.action=action;button.disabled=!!busy||(action==='retry'&&(!['ready','failed'].includes(j?.state)||client.items.get(item.id)?.uncertain||j.attempt>=3));button.addEventListener('click',()=>act(action));actions.append(button);
 }
 card.append(actions);root.append(card);
}
async function act(action){
 if(!client||!item||client.busy.has(item.id))return;
 const channel=selectedChannel();client.channel=channel;if(client.items.get(item.id))client.items.get(item.id).channel=channel;
 if(action==='process'&&channel==='cloud-images'&&!window.confirm('将使用可能计费的云端图像API，最多一次图像请求。确认已了解费用并继续？'))return;
 if(action==='process'&&channel==='auto'&&item.error==='PAID_CONFIRMATION_REQUIRED'&&!window.confirm('自动模式将在确认后使用可能计费的通道。确认已了解费用并继续？'))return;
 if(action==='retry'&&!window.confirm('这将再尝试一次处理。若使用云端通道，失败仍可能计费。确定已经核对上次记录？'))return;
 if(mode==='demo'){demo.control.failNext=$('#failure').checked;demo.control.timeoutNext=$('#timeout').checked;demo.control.localAvailable=$('#localAvailable').checked;}
 const current=epoch,id=item.id;
 const work=action==='process'?client.acceptPending(demo?.receipt||{weaponId:id,processingReceipt:client.items.get(id).token},{channel,confirmPaidFallback:channel==='auto'&&item.error==='PAID_CONFIRMATION_REQUIRED'}):client.call(id,action,action==='retry',{channel});
 render();
 const result=await work;if(current!==epoch)return;Object.assign(item,result);render();status(result.error?(messages[result.error]||'未完成，请核对任务。'):'已更新；仍待人工审核，未自动公开。');
 const button=[...$('#items').querySelectorAll('button')].find(b=>b.dataset.action==='status');button?.focus({preventScroll:true});
}
async function receive(receipt){
 if(!client){if(!liveEnabled){status(messages.NOT_CONFIGURED);return;}try{client=new ProcessClient({enabled:true,transport:liveTransport(cloud),channel:selectedChannel()});mode='live';}catch{status(messages.NOT_CONFIGURED);return;}}
 const current=epoch;item={id:receipt.weaponId,...(item?.id===receipt.weaponId?item:{})};
 if(mode==='demo'){demo.control.failNext=$('#failure').checked;demo.control.timeoutNext=$('#timeout').checked;demo.control.localAvailable=$('#localAvailable').checked;}
 const work=client.acceptPending(receipt,{channel:selectedChannel()});render();const result=await work;if(current!==epoch||item?.id!==receipt.weaponId)return;Object.assign(item,result);render();status(result.error?(messages[result.error]||'未完成，请核对任务。'):'自动处理完成；未公开，等待站长审核。');
}
$('#demo').addEventListener('click',async()=>{reset();const current=epoch;const fixture=await createProcessDemo();if(current!==epoch){fixture.cleanup();return;}demo=fixture;mode='demo';demo.control.localAvailable=$('#localAvailable').checked;client=new ProcessClient({enabled:true,channel:selectedChannel(),transport:(body,token)=>demo.transport(body,token)});await receive(demo.receipt);});
$('#leave').addEventListener('click',reset);
window.addEventListener('mumu:pending-weapon',e=>receive(e.detail||{}));
window.addEventListener('pagehide',reset);
