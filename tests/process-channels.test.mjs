import test from 'node:test';
import assert from 'node:assert/strict';
import { gatewayURL, readChannelConfig, probeChannel, listChannels, planChannels, publicChannel, CHANNEL_IDS, AUTO_ORDER, gatewayProvider } from '../supabase/functions/process-weapon/channels.mjs';
import { configuration } from '../supabase/functions/process-weapon/runtime.mjs';
import { encodePNG } from '../supabase/functions/refine-weapon/png.mjs';

const env = entries => name => entries[name];

test('gateway URL allows loopback and private LAN only for http, and rejects SSRF shapes',()=>{
 assert.equal(gatewayURL('http://127.0.0.1:8188'),'http://127.0.0.1:8188');
 assert.equal(gatewayURL('http://localhost:8188/'),'http://localhost:8188');
 assert.equal(gatewayURL('http://192.168.1.20:8188'),'http://192.168.1.20:8188');
 assert.equal(gatewayURL('https://workshop.example.com'),'https://workshop.example.com');
 for (const bad of ['http://example.com','http://169.254.169.254/','http://127.0.0.1:8188/secret','http://user:pass@127.0.0.1:8188','http://127.0.0.1:8188?x=1','https://127.0.0.1:8188/../','not-a-url','http://0.0.0.0:80']) {
  assert.throws(()=>gatewayURL(bad));
 }
});

test('unconfigured channels stay unavailable and never fetch',async()=>{
 let calls=0;const cfg=readChannelConfig(()=>undefined);
 assert.equal(cfg.channels.every(channel=>!channel.configured),true);
 for (const channel of cfg.channels) {
  const probe=await probeChannel(channel,async()=>{calls++;throw new Error('network forbidden');});
  if(channel.id==='cloud-images')assert.equal(probe.available,false);
  else assert.equal(probe.available,false);
 }
 assert.equal(calls,0);
 const listed=await listChannels(cfg,{origin:'https://preview.invalid',fetcher:async()=>{calls++;}});
 assert.equal(listed.channels.find(c=>c.id==='local-workshop').reason.includes('默认关闭'),true);
 assert.equal(listed.autoPolicy.skipsUnconfirmedPaid,true);
 assert.equal(listed.autoPolicy.excludesBuiltinGenerateImage,true);
 assert.equal(CHANNEL_IDS.includes('generate-image'),false);
 assert.deepEqual(AUTO_ORDER[0],'local-workshop');
 assert.equal(calls,0);
});

test('cloud availability is configuration-only and does not ping a provider',async()=>{
 let calls=0;
 const cfg=readChannelConfig(env({OPENAI_API_KEY:'offline-dummy',MUMU_PROCESS_IMAGE_MODEL:'explicit-model'}));
 const listed=await listChannels(cfg,{origin:'https://preview.invalid',fetcher:async()=>{calls++;return new Response('{}');}});
 assert.equal(listed.channels.find(c=>c.id==='cloud-images').available,true);
 assert.equal(calls,0);
});

test('local workshop is review-only: public origin cannot use a reachable gateway',async()=>{
 const cfg=readChannelConfig(env({
  MUMU_LOCAL_IMAGE_ENABLED:'true',
  MUMU_LOCAL_IMAGE_GATEWAY:'http://127.0.0.1:8188',
  MUMU_PROCESS_REVIEW_ORIGINS:'https://preview.invalid'
 }));
 const fetcher=async url=>{assert.equal(url,'http://127.0.0.1:8188/mumu/v1/health');return new Response(JSON.stringify({ok:true}));};
 const review=await listChannels(cfg,{origin:'https://preview.invalid',fetcher});
 assert.equal(review.channels.find(c=>c.id==='local-workshop').available,true);
 const pub=await listChannels(cfg,{origin:'https://public.invalid',fetcher});
 assert.equal(pub.channels.find(c=>c.id==='local-workshop').available,false);
 assert.match(pub.channels.find(c=>c.id==='local-workshop').reason,/公网/);
});

test('auto planning prefers unpaid local and requires confirmation before paid cloud',()=>{
 const local={id:'local-workshop',available:true,billed:false};
 const cloud={id:'cloud-images',available:true,billed:true};
 const custom={id:'custom-1',available:false,billed:true};
 const auto=planChannels([local,cloud,custom],{channel:'auto'});
 assert.deepEqual(auto.queue.map(c=>c.id),['local-workshop']);
 assert.throws(()=>planChannels([cloud,custom],{channel:'auto'}),/PAID_CONFIRMATION_REQUIRED/);
 const confirmed=planChannels([cloud],{channel:'auto',confirmPaid:true});
 assert.deepEqual(confirmed.queue.map(c=>c.id),['cloud-images']);
 const manual=planChannels([cloud],{channel:'cloud-images'});
 assert.equal(manual.mode,'manual');
 assert.throws(()=>planChannels([cloud],{channel:'local-workshop'}),/CHANNEL_UNAVAILABLE/);
});

test('function can be ready with only a local gateway and no cloud key',()=>{
 const cfg=configuration(env({
  SUPABASE_URL:'https://project.invalid',
  SUPABASE_SERVICE_ROLE_KEY:'dummy',
  MUMU_PROCESS_ENABLED:'true',
  MUMU_PROCESS_ORIGINS:'https://preview.invalid',
  MUMU_LOCAL_IMAGE_ENABLED:'true',
  MUMU_LOCAL_IMAGE_GATEWAY:'http://127.0.0.1:8188'
 }));
 assert.equal(cfg.ready,true);
 assert.equal(cfg.channelConfig.channels.find(c=>c.id==='cloud-images').configured,false);
 assert.equal(cfg.channelConfig.channels.find(c=>c.id==='local-workshop').configured,true);
 assert.equal(configuration(()=>undefined).ready,false);
});

test('reserved custom slots stay empty by default and accept a later allowlisted gateway',()=>{
 const empty=readChannelConfig(()=>undefined).channels.filter(c=>c.id.startsWith('custom-'));
 assert.equal(empty.every(c=>!c.configured&&c.billed&&c.audience==='review'),true);
 const cfg=readChannelConfig(env({MUMU_CUSTOM_IMAGE_1_ENABLED:'true',MUMU_CUSTOM_IMAGE_1_GATEWAY:'https://images.example.com',MUMU_CUSTOM_IMAGE_1_LABEL:'自建模型',MUMU_CUSTOM_IMAGE_1_BILLED:'false'}));
 const slot=cfg.channels.find(c=>c.id==='custom-1');
 assert.equal(slot.configured,true);assert.equal(slot.billed,false);assert.equal(slot.label,'自建模型');
});

test('local gateway provider posts to the reserved workshop contract and validates an opaque PNG',async()=>{
 const bytes=await encodePNG({width:1024,height:1024,bitmap:Uint8Array.from({length:1024*1024*4},(_,i)=>i%4===3?255:1)});
 let seen='';
 const run=gatewayProvider({id:'local-workshop',configured:true,gateway:'http://127.0.0.1:8188',token:'offline-token'},async(url,opts)=>{
  seen=url;assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,'Bearer offline-token');
  return new Response(JSON.stringify({status:'ready',b64_json:Buffer.from(bytes).toString('base64')}));
 });
 const out=await run({bytes:new Uint8Array([1,2,3]),mime:'image/png'},null,async()=>{});
 assert.ok(out.length>0);assert.equal(seen,'http://127.0.0.1:8188/mumu/v1/jobs');
});

test('public channel helper never leaks tokens or raw keys',()=>{
 const view=publicChannel({id:'local-workshop',label:'本地影像工坊',kind:'local',billed:false,audience:'review',configured:false,token:'super-secret',key:'also-secret'});
 assert.equal('token' in view,false);assert.equal('key' in view,false);assert.equal(JSON.stringify(view).includes('secret'),false);
});
