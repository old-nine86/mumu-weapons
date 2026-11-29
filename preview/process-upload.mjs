import { liveEnabled } from './ai-refinement-config.mjs';
import { ProcessClient, liveTransport, messages } from './process-client.mjs';
const root=document.querySelector('#processingStatus');
let client;try{client=new ProcessClient({enabled:liveEnabled,transport:liveEnabled?liveTransport(window.MUMU_SUPABASE||{}):null});}catch{}
window.addEventListener('mumu:pending-weapon',async e=>{
 if(!root)return;const result=client?await client.acceptPending(e.detail):{error:'NOT_CONFIGURED'};
 root.textContent=result.error?(messages[result.error]||'成品图暂未完成，原照已待审。'):'成品图已生成，仍需站长对照原照审核后公开。';
 // Uploaders do not get a paid retry or image-acceptance control here.
});
window.addEventListener('pagehide',()=>client?.clear());
