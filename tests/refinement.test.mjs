import test from 'node:test';
import assert from 'node:assert/strict';
import { handler, sourceURL, readSource, boundedBytes, imageSize } from '../supabase/functions/refine-weapon/core.mjs';
import { square, applyMask, composite } from '../supabase/functions/refine-weapon/pixels.mjs';
import { encodePNG, decodePNG } from '../supabase/functions/refine-weapon/png.mjs';
import { provider } from '../supabase/functions/refine-weapon/provider.mjs';
import { configuration, dependencies } from '../supabase/functions/refine-weapon/runtime.mjs';
import { deflateSync } from 'node:zlib';
import { createDemo } from '../preview/refinement-demo.mjs';
const base='https://offline.invalid';
const request=(action='generate',extra={},key='offline-example-only',origin)=>new Request(base+'/refine',{method:'POST',headers:{'Content-Type':'application/json',...(key?{'x-review-key':key}:{}),...(origin?{Origin:origin}:{})},body:JSON.stringify({action,weaponId:'demo-weapon',...extra})});
const call=async(demo,action,extra,key,origin)=>{const r=await demo.handle(request(action,extra,key,origin));return {status:r.status,...await r.json()};};
const fixture=async t=>{const d=await createDemo();t.after(d.cleanup);return d;};

test('missing/invalid review credentials and CORS alone cannot trigger provider',async t=>{
 const d=await fixture(t);assert.equal((await call(d,'generate',{},'')).status,401);assert.equal((await call(d,'generate',{},'wrong')).status,401);
 assert.equal((await call(d,'generate',{},'offline-example-only','https://evil.invalid')).status,403);
 assert.equal(d.control.providerCalls,0);assert.equal(d.jobs.length,0);
});
test('disabled or unconfigured deployment explicitly rejects before paying',async t=>{
 const d=await fixture(t);for(const setting of [{enabled:false},{ready:false}]){
 const h=handler(d.d,{...d.config,...setting});const r=await h(request());assert.equal(r.status,503);assert.equal((await r.json()).error,'NOT_CONFIGURED');}
 assert.equal(d.control.providerCalls,0);assert.equal(d.jobs.length,0);
});
test('successful generation is private candidate only; original and pending status stay intact',async t=>{
 const d=await fixture(t),before=structuredClone(d.weapon);const out=await call(d,'generate');
 assert.equal(out.status,200);assert.equal(out.job.state,'ready');assert.equal(d.control.providerCalls,2);
 assert.deepEqual(d.weapon,before);assert.equal(d.control.attachCalls,0);assert.equal(d.assets.size,3);
 assert.equal((await call(d,'attach')).job.state,'attached');assert.equal(d.weapon.status,'pending');
 assert.deepEqual(d.weapon.analysis,before.analysis);assert.equal(d.control.providerCalls,2);
});
test('concurrent clicks and post-completion replay create one durable attempt and two calls',async t=>{
 const d=await fixture(t);const out=await Promise.all(Array.from({length:8},()=>call(d,'generate')));
 assert.equal(d.jobs.length,1);assert.equal(d.control.providerCalls,2);assert.equal(out.filter(r=>r.duplicate).length,7);
 assert.equal((await call(d,'generate')).duplicate,true);assert.equal((await call(d,'status')).job.state,'ready');assert.equal(d.control.providerCalls,2);
});
test('failure does not auto-retry; explicit extra-cost consent required for retry',async t=>{
 const d=await fixture(t);d.control.failNext=true;
 assert.equal((await call(d,'generate')).job.state,'failed');assert.equal(d.control.providerCalls,1);
 assert.equal((await call(d,'generate')).duplicate,true);assert.equal(d.control.providerCalls,1);
 assert.equal((await call(d,'retry')).error,'COST_CONFIRMATION_REQUIRED');assert.equal(d.control.providerCalls,1);
 const retry=await call(d,'retry',{confirmExtraCost:true});assert.equal(retry.job.state,'ready');assert.equal(retry.job.attempt,2);assert.equal(d.control.providerCalls,3);
});
test('pending authorization rejects another id, approved rows, and attach-before-ready',async t=>{
 const d=await fixture(t);assert.equal((await call(d,'generate',{weaponId:'someone-else'})).status,409);
 assert.equal((await call(d,'attach')).status,409);d.weapon.status='approved';assert.equal((await call(d,'generate')).error,'NOT_PENDING');assert.equal(d.control.providerCalls,0);
});
test('third failed attempt exhausts fixture cap; no fourth paid attempt',async t=>{
 const d=await fixture(t);for(let i=0;i<3;i++){d.control.failNext=true;await call(d,i?'retry':'generate',{confirmExtraCost:true});}
 assert.equal((await call(d,'retry',{confirmExtraCost:true})).error,'ATTEMPT_LIMIT');assert.equal(d.control.providerCalls,3);
});
test('signing/checkpoint errors after generation do not mark completed work retryable',async t=>{
 const d=await fixture(t);d.d.view=async()=>{throw new Error('sign unavailable');};
 assert.equal((await call(d,'generate')).status,503);assert.equal(d.jobs[0].state,'ready');assert.equal(d.control.providerCalls,2);
 await call(d,'generate');assert.equal(d.control.providerCalls,2);
});
test('malformed and oversized body rejected without claim',async t=>{
 const d=await fixture(t);for(const body of ['null','{',JSON.stringify({pad:'x'.repeat(3000)})]){
 const r=await d.handle(new Request(base,{method:'POST',headers:{'x-review-key':'offline-example-only'},body}));assert.equal(r.status,400);}
 assert.equal(d.jobs.length,0);
});
test('SSRF: only canonical own-bucket HTTPS URLs accepted; signed/external/local/encoded rejected',()=>{
 const valid=base+'/storage/v1/object/public/mumu-weapon-images/photo.png';assert.equal(sourceURL(valid,base,'mumu-weapon-images'),valid);
 for(const u of ['http://127.0.0.1/a','https://evil.invalid/a',valid+'?x=y',valid+'#x',valid.replace('photo','%2e%2e/photo'),valid.replace('mumu-weapon-images','other'),valid.replace('https://','https://user:pass@')])assert.throws(()=>sourceURL(u,base,'mumu-weapon-images'));
});
test('image download rejects invalid MIME, oversize, redirect responses, bad header and pixels',async()=>{
 for(const response of [new Response('svg',{headers:{'Content-Type':'image/svg+xml'}}),new Response('x',{headers:{'Content-Type':'image/png','Content-Length':String(9*1024*1024)}}),new Response(null,{status:302,headers:{'Content-Type':'image/png',Location:'http://127.0.0.1'}}),new Response('not png',{headers:{'Content-Type':'image/png'}})]){
 await assert.rejects(()=>readSource(base,async(_url,opt)=>{assert.equal(opt.redirect,'error');assert.ok(opt.signal);return response;}));}
 const png=await encodePNG({width:1,height:1,bitmap:new Uint8Array([1,2,3,255])});new DataView(png.buffer).setUint32(16,99999);assert.throws(()=>imageSize(png,'image/png'));
});
test('bounded streaming enforces size without Content-Length and cancels stalled streams',async()=>{
 await assert.rejects(()=>boundedBytes(new Response(new Uint8Array(100)),10),/IMAGE_TOO_LARGE/);
 let cancelled=false;const stream=new ReadableStream({cancel(){cancelled=true;}});
 await assert.rejects(()=>boundedBytes(new Response(stream),10,10),/UPSTREAM_TIMEOUT/);assert.equal(cancelled,true);
});
test('PNG roundtrip, CRC/truncation rejection and no decoded-pixel explosion',async()=>{
 const source={width:4,height:4,bitmap:Uint8Array.from({length:64},(_,i)=>(i*13)%256)};
 const encoded=await encodePNG(source),decoded=await decodePNG(encoded);assert.deepEqual(decoded,source);
 await assert.rejects(()=>decodePNG(encoded.subarray(0,encoded.length-5)));
 const corrupt=new Uint8Array(encoded);corrupt[35]^=1;await assert.rejects(()=>decodePNG(corrupt));
});
test('masking and cabinet composite retain every surviving source RGB value without changing source',()=>{
 const original={width:2,height:2,bitmap:new Uint8Array([21,31,41,255,51,61,71,255,81,91,101,255,111,121,131,255])};
 const before=new Uint8Array(original.bitmap);const mask={width:2,height:2,bitmap:new Uint8Array([255,255,255,255,0,0,0,255,255,255,255,255,0,0,0,255])};
 const cut=applyMask(original,mask);assert.deepEqual([...cut.bitmap].filter((_,i)=>i%4!==3),[...before].filter((_,i)=>i%4!==3));assert.deepEqual(original.bitmap,before);
 const bg={width:2,height:2,bitmap:new Uint8Array(16).fill(222)},result=composite(cut,bg);
 assert.deepEqual([...result.bitmap.subarray(0,3)],[21,31,41]);assert.deepEqual([...result.bitmap.subarray(4,7)],[222,222,222]);
 assert.throws(()=>applyMask(original,{...mask,bitmap:new Uint8Array(16).fill(255)}),/MASK_REJECTED/);
 assert.equal(square(original,8).width,8);
});
test('provider has required explicit model, fixed endpoints, one image per request and no automatic retries',async()=>{
 let count=0;
 const missing=provider({key:'test',model:'',fetcher:async()=>{count++;}});await assert.rejects(()=>missing('background'));assert.equal(count,0);
 const png=await encodePNG({width:1024,height:1024,bitmap:new Uint8Array(1024*1024*4).fill(255)});
 const mock=provider({key:'test-provider-only',model:'operator-verified-test-model',fetcher:async(url,opt)=>{
 count++;assert.equal(url,'https://api.openai.com/v1/images/edits');assert.equal(opt.redirect,'error');assert.equal(opt.body.get('n'),'1');assert.equal(opt.body.get('output_format'),'png');assert.ok(opt.body.get('image') instanceof Blob);
 return Response.json({data:[{b64_json:Buffer.from(png).toString('base64')}]});}});
 assert.deepEqual(await mock('mask',png),png);assert.equal(count,1);
 const failing=provider({key:'test',model:'explicit-model',fetcher:async()=>{count++;return new Response('no',{status:429});}});
 await assert.rejects(()=>failing('background'));assert.equal(count,2);
});
test('runtime defaults off with required secrets/model/origins and bounded daily limit',()=>{
 const env={SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:'test-service',OPENAI_API_KEY:'test-provider',MUMU_IMAGE_MODEL:'operator-verified',MUMU_AI_ORIGINS:'https://site.invalid'};
 assert.equal(configuration(k=>env[k]).enabled,false);assert.equal(configuration(k=>env[k]).ready,true);
 for(const k of ['OPENAI_API_KEY','MUMU_IMAGE_MODEL','SUPABASE_SERVICE_ROLE_KEY','MUMU_AI_ORIGINS']){const e={...env};delete e[k];assert.equal(configuration(k=>e[k]).ready,false);}
 assert.equal(configuration(k=>({...env,MUMU_AI_DAILY_LIMIT:'999'})[k]).ready,false);
});
test('runtime sends review key to server validation RPC and claims through atomic service-only RPC',async()=>{
 const seen=[];const c=configuration(k=>({SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:'test-service',OPENAI_API_KEY:'test-provider',MUMU_IMAGE_MODEL:'test-explicit-model',MUMU_AI_ORIGINS:'https://site.invalid'})[k]);
 const d=dependencies(c,async(url,opt)=>{seen.push([url,JSON.parse(opt.body)]);assert.equal(opt.headers.apikey,'test-service');assert.equal(opt.redirect,'error');return Response.json(url.includes('list_pending')?[]:{id:'job',claimed:true});});
 await d.authorize('server-checked-review-key');await d.claim('weapon','own-source',true);
 assert.ok(seen[0][0].endsWith('/rpc/list_pending_weapons_v2'));assert.equal(seen[0][1].input_review_key,'server-checked-review-key');assert.equal(seen[1][1].p_daily_limit,3);
});

test('manual rejection of a ready candidate keeps old private assets and requires a fresh bounded attempt',async t=>{
 const d=await fixture(t);await call(d,'generate');const old=d.jobs[0].id;
 assert.equal((await call(d,'retry')).error,'COST_CONFIRMATION_REQUIRED');
 const out=await call(d,'retry',{confirmExtraCost:true});assert.equal(out.job.attempt,2);assert.equal(d.jobs[0].state,'rejected');
 assert.ok(d.assets.has(old+'/cutout.png'));assert.equal(d.control.providerCalls,4);assert.equal(d.weapon.status,'pending');
});

// Independent PNG fixtures exercise formats/filters the production encoder does not emit.
function fixturePNG(width,height,type,raw,extra=[]) {
 const crc=bytes=>{let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;}return(c^0xffffffff)>>>0;};
 const chunk=(name,data)=>{const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);out.write(name,4);Buffer.from(data).copy(out,8);out.writeUInt32BE(crc(out.subarray(4,out.length-4)),out.length-4);return out;};
 const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=type;
 return new Uint8Array(Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),...extra.map(([n,d])=>chunk(n,d)),chunk('IDAT',deflateSync(new Uint8Array(raw))),chunk('IEND',[])]));
}
test('PNG decoder supports all five scanline filters with independent zlib fixtures',async()=>{
 const row=[10,20,30,255,40,50,60,255],next=[15,25,35,255,45,55,65,255];
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let filter=0;filter<5;filter++){
 const encoded=next.map((n,x)=>{const a=x>=4?next[x-4]:0,b=row[x],c=x>=4?row[x-4]:0;return(n-[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;});
 const image=await decodePNG(fixturePNG(2,2,6,[0,...row,filter,...encoded]));assert.deepEqual([...image.bitmap],[...row,...next]);}
});
test('PNG decoder handles RGB, grayscale, grayscale alpha and indexed alpha; rejects expansion bombs',async()=>{
 const rgb=await decodePNG(fixturePNG(1,1,2,[0,9,19,29]));assert.deepEqual([...rgb.bitmap],[9,19,29,255]);
 const gray=await decodePNG(fixturePNG(1,1,0,[0,81]));assert.deepEqual([...gray.bitmap],[81,81,81,255]);
 const ga=await decodePNG(fixturePNG(1,1,4,[0,81,55]));assert.deepEqual([...ga.bitmap],[81,81,81,55]);
 const indexed=await decodePNG(fixturePNG(1,1,3,[0,0],[['PLTE',[8,18,28]],['tRNS',[99]]]));assert.deepEqual([...indexed.bitmap],[8,18,28,99]);
 await assert.rejects(()=>decodePNG(fixturePNG(1,1,6,new Uint8Array(100000))),/IMAGE_TOO_LARGE/);
});
test('runtime original signing is constrained to private photo paths and expires in five minutes',async()=>{
 const seen=[],c={base,service:'service-test',providerKey:'test',model:'explicit-model',inputBucket:'mumu-weapon-images',candidateBucket:'mumu-ai-candidates'};
 const d=dependencies(c,async(url,opt)=>{seen.push([url,JSON.parse(opt.body)]);return Response.json({signedURL:'/object/sign/mumu-weapon-originals/original-weapon-123-abc.jpg?token=mock'});});
 const original=await d.original({analysis:{original_file_path:'original-weapon-123-abc.jpg'}});
 assert.ok(original.startsWith(base+'/storage/v1/object/sign/mumu-weapon-originals/'));assert.equal(seen[0][1].expiresIn,300);
 await assert.rejects(()=>d.original({analysis:{original_file_path:'../../secrets'}}),/UNSUPPORTED_SOURCE/);assert.equal(seen.length,1);
});
test('attach constructs immutable approved URLs server-side and handles Storage duplicate response without overwriting',async()=>{
 const original=await encodePNG({width:1,height:1,bitmap:new Uint8Array([1,2,3,255])});
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',original))].map(n=>n.toString(16).padStart(2,'0')).join('');
 const source=base+'/storage/v1/object/public/mumu-weapon-images/photo.png',calls=[],job={id:'11111111-1111-4111-8111-111111111111',source_url:source,state:'ready',source_sha256:hash};
 const c={base,service:'service-test',providerKey:'test',model:'explicit-model',inputBucket:'mumu-weapon-images',candidateBucket:'mumu-ai-candidates',approvedBucket:'mumu-ai-approved'};
 const d=dependencies(c,async(url,opt)=>{
 calls.push([url,opt]);if(url===source)return new Response(original,{headers:{'Content-Type':'image/png'}});if(url.includes('/weapon_ai_jobs?'))return Response.json([job]);
 if(url.includes('/object/mumu-ai-candidates/'))return new Response(new Uint8Array([1]),{headers:{'Content-Type':'image/png'}});
 if(url.includes('/object/mumu-ai-approved/')){assert.equal(opt.headers['x-upsert'],'false');return Response.json({statusCode:'409',error:'Duplicate'},{status:400});}
 if(url.endsWith('/rpc/attach_weapon_ai_job')){const body=JSON.parse(opt.body);assert.equal(body.p_cutout,base+'/storage/v1/object/public/mumu-ai-approved/'+job.id+'/cutout.png');assert.equal(body.p_key,'review-test');return Response.json({...job,state:'attached'});}
 throw new Error('unexpected URL');
 });
 const out=await d.attach({id:'w',image_url:source},'review-test');assert.equal(out.state,'attached');assert.equal(calls.length,9);assert.ok(calls.every(([url])=>url.startsWith(base)));
});

test('read-only refresh renews original signature as well as candidate images',async t=>{
 const d=await fixture(t);let signed=0;d.d.original=async()=> 'blob:renewed-'+(++signed);
 await call(d,'generate');const out=await call(d,'status');assert.equal(out.original,'blob:renewed-2');assert.equal(d.control.providerCalls,2);
});
test('generation captures a source fingerprint and ready checkpoint without exposing secret material',async t=>{
 const d=await fixture(t);const out=await call(d,'generate');assert.match(d.jobs[0].source_sha256,/^[a-f0-9]{64}$/);assert.equal(d.jobs[0].stage,'artifacts_saved');
 assert.ok(!JSON.stringify(out).includes('offline-example-only'));
});
test('stale worker saves cannot overwrite a terminal database state',async()=>{
 const d=dependencies({base,service:'test',model:'test',providerKey:'test'},async(url)=>{assert.ok(url.includes('&state=eq.generating'));return Response.json([]);});
 await assert.rejects(()=>d.save('job',{state:'failed'}),/STATE_CONFLICT/);
});
test('safe provider request receipts are available even on rejection; unsafe header values are never persisted',async()=>{
 const receipts=[];let calls=0;const p=provider({key:'test-only',model:'explicit-test',fetcher:async()=>{calls++;return new Response('secret-provider-error-body',{status:429,headers:{'x-request-id':'req_safe_123'}});}});
 await assert.rejects(()=>p('background',undefined,id=>receipts.push(id)),/UPSTREAM_FAILED/);assert.deepEqual(receipts,['req_safe_123']);assert.equal(calls,1);
 const unsafe=provider({key:'test-only',model:'explicit-test',fetcher:async()=>new Response('secret-body',{status:500,headers:{'x-request-id':'unsafe.value.with.dots'}})});
 await assert.rejects(()=>unsafe('background',undefined,id=>receipts.push(id)),e=>e.message==='UPSTREAM_FAILED');assert.deepEqual(receipts,['req_safe_123']);
});

test('mask cannot include synthetic padding outside the original photo bounds',()=>{
 const source=square({width:8,height:2,bitmap:new Uint8Array(64).fill(255)},32);
 const mask={width:32,height:32,bitmap:new Uint8Array(32*32*4)};
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4,v=x>4&&x<25&&y>2&&y<12?255:0;mask.bitmap[i]=mask.bitmap[i+1]=mask.bitmap[i+2]=v;mask.bitmap[i+3]=255;}
 assert.throws(()=>applyMask(source,mask),/MASK_REJECTED/);
});

test('same-URL source-byte changes block acceptance before any public asset is uploaded',async()=>{
 const original=await encodePNG({width:1,height:1,bitmap:new Uint8Array([1,2,3,255])});const source=base+'/storage/v1/object/public/mumu-weapon-images/photo.png',calls=[];
 const c={base,service:'test',model:'explicit-model',providerKey:'test',inputBucket:'mumu-weapon-images'};
 const d=dependencies(c,async(url,opt)=>{calls.push([url,opt]);if(url.includes('/weapon_ai_jobs?'))return Response.json([{id:'test-job',state:'ready',source_url:source,source_sha256:'0'.repeat(64)}]);if(url===source)return new Response(original,{headers:{'Content-Type':'image/png'}});throw new Error('unexpected request');});
 await assert.rejects(()=>d.attach({id:'w',image_url:source},'test-key'),/SOURCE_CHANGED/);assert.equal(calls.length,2);assert.ok(calls.every(([,o])=>!o.method||o.method==='GET'));
});

test('full runtime adapter bridge generates real PNG candidates through mocked HTTP with no public write',async()=>{
 const source=base+'/storage/v1/object/public/mumu-weapon-images/photo.png',assets=new Map(),calls=[];
 const photo={width:16,height:16,bitmap:new Uint8Array(16*16*4)};for(let i=0;i<photo.bitmap.length;i++)photo.bitmap[i]=[55,111,180,255][i%4];
 const photoPNG=await encodePNG(photo),mask={width:1024,height:1024,bitmap:new Uint8Array(1024*1024*4)};
 for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){const i=(y*1024+x)*4,v=x>300&&x<700&&y>300&&y<700?255:0;mask.bitmap[i]=mask.bitmap[i+1]=mask.bitmap[i+2]=v;mask.bitmap[i+3]=255;}
 const maskPNG=await encodePNG(mask),bgPNG=await encodePNG({width:1024,height:1024,bitmap:new Uint8Array(1024*1024*4).fill(222)});
 const job={id:'11111111-1111-4111-8111-111111111111',weapon_id:'w',source_url:source,state:'generating',attempt:1,stage:'reserved'};
 const weapon={id:'w',name:'synthetic',image_url:source,status:'pending',analysis:{ai_input_url:source,original_image_url:source}};
 const c={base,service:'fixture-service',providerKey:'fixture-provider',model:'explicit-fixture-model',origins:[],dailyLimit:3,inputBucket:'mumu-weapon-images',candidateBucket:'mumu-ai-candidates',approvedBucket:'mumu-ai-approved',ready:true,enabled:true};
 const fake=async(url,opt={})=>{
 calls.push(url);if(url===source)return new Response(photoPNG,{headers:{'Content-Type':'image/png'}});
 if(url.endsWith('/rpc/list_pending_weapons_v2'))return Response.json([weapon]);
 if(url.endsWith('/rpc/claim_weapon_ai_job'))return Response.json({...job,claimed:true});
 if(url.includes('/rest/v1/weapon_ai_jobs?')){Object.assign(job,JSON.parse(opt.body));return Response.json([job]);}
 if(url.startsWith('https://api.openai.com/v1/images/'))return Response.json({data:[{b64_json:Buffer.from(url.endsWith('/edits')?maskPNG:bgPNG).toString('base64')}]},{headers:{'x-request-id':url.endsWith('/edits')?'req_mask_fixture':'req_background_fixture'}});
 if(url.includes('/object/mumu-ai-candidates/')){assets.set(url.split('/mumu-ai-candidates/')[1],opt.body);return Response.json({});}
 if(url.includes('/object/sign/mumu-ai-candidates/'))return Response.json({signedURL:'/object/sign/mumu-ai-candidates/'+url.split('/mumu-ai-candidates/')[1]+'?token=fixture'});
 throw new Error('Unexpected request '+url);
 };
 const h=handler(dependencies(c,fake),c);const r=await h(request('generate',{weaponId:'w'}));const data=await r.json();assert.equal(r.status,200);assert.equal(data.job.state,'ready');assert.equal(job.mask_request_id,'req_mask_fixture');assert.equal(job.background_request_id,'req_background_fixture');assert.equal(job.stage,'artifacts_saved');assert.equal(weapon.status,'pending');
 assert.equal(assets.size,3);assert.equal(calls.filter(u=>u.startsWith('https://api.openai.com')).length,2);assert.ok(calls.every(u=>!u.includes('/object/mumu-ai-approved/')));
 const cut=await decodePNG(assets.get(job.id+'/cutout.png')),show=await decodePNG(assets.get(job.id+'/showcase.png')),i=(512*1024+512)*4;
 assert.deepEqual([...cut.bitmap.subarray(i,i+4)],[55,111,180,255]);assert.deepEqual([...show.bitmap.subarray(i,i+4)],[55,111,180,255]);assert.equal(cut.bitmap[3],0);
});
