import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { encodePNG } from '../supabase/functions/refine-weapon/png.mjs';
async function setup(options={}) {
 const png=await encodePNG({width:2,height:2,bitmap:new Uint8Array(16).fill(255)});
 const dataURL='data:image/png;base64,'+Buffer.from(png).toString('base64');
 const calls=[],nodes=new Map();const node=selector=>{
 if(!nodes.has(selector))nodes.set(selector,{value:'',textContent:'',dataset:{},style:{},classList:{add(){},remove(){}},closest(){return this;},setAttribute(){},addEventListener(){}});return nodes.get(selector);};
 const context={crypto:webcrypto,AbortSignal,Blob,Uint8Array,atob,setTimeout,clearTimeout,console,localStorage:{getItem(){if(options.blockStorage)throw new Error('SecurityError');return null;},setItem(){if(options.blockStorage)throw new Error('SecurityError');}},document:{querySelector:node,querySelectorAll(){return [];}},window:{MUMU_SUPABASE:{enabled:true,url:'https://project.invalid',anonKey:'public-test-only'},MumuAutoCutout:{
 loadFileToCanvas:async()=>({canvas:{toDataURL:()=>dataURL},originalDataUrl:'data:image/webp;base64,b2xk'}),
 autoCutoutCanvas:()=>({canvas:{},report:{ok:true},dataUrl:'data:image/png;base64,Y3V0b3V0',mime:'image/png',ext:'png'}),
 analyzeCanvas:()=>({type:'sword',analysis:{pieceCount:20,aiPower:120,defense:80,crit:.1,confidence:80,tags:[]},profile:{type:'sword'}})
 }},fetch:async(url,request)=>{calls.push({url,request});if(options.fetch){const result=await options.fetch(url,request,calls);if(result)return result;}if(options.failOriginal&&url.includes('/mumu-weapon-originals/'))return new Response('failed',{status:500});return new Response(null,{status:url.includes('/rest/')?201:200});}};
 let source=readFileSync(new URL('../preview/v2-upload.js',import.meta.url),'utf8');
 source=source.slice(0,source.lastIndexOf('  bind();'))+'  window.testing = {onFile, saveToCloud, submitWeapon, clearFile, getLocalUploadCount, state};\n})();';
 vm.runInNewContext(source,context);
 return {...context.window.testing,calls,dataURL,nodes,context};
}
test('browser cutout is estimation only: pending submission is original PNG, never the automatic cutout',async()=>{
 const d=await setup(),file=Object.assign(new Blob(['original-exact-file-bytes'],{type:'image/jpeg'}),{name:'real-photo.jpg'});
 await d.onFile(file);assert.equal(d.state.pending.img,d.dataURL);assert.equal(d.state.pending.originalFile,file);assert.equal(d.state.pending.cutoutOk,true);
});
test('cloud submission stores exact original bytes and lossless PNG input; row is pending and has no provider credentials',async()=>{
 const d=await setup(),file=new Blob(['exact-camera-bytes'],{type:'image/jpeg'});
 const row=await d.saveToCloud({i:123,img:d.dataURL,originalFile:file,analysis:{pieceCount:20},def:{df:80,cr:.1}});
 assert.equal(d.calls.length,3);assert.equal(d.calls[1].request.headers['Content-Type'],'image/png');assert.equal(d.calls[0].request.body,file);
 assert.equal(await d.calls[0].request.body.text(),'exact-camera-bytes');assert.match(row.image_url,/weapon-123-.*[.]png$/);assert.match(d.calls[0].url,/mumu-weapon-originals/);assert.match(row.analysis.original_file_path,/original-weapon-123-.*[.]jpg$/);
 assert.equal(row.analysis.original_image_url,row.image_url);assert.match(row.analysis.ai_input_url,/weapon-123-.*[.]png$/);
 assert.equal(row.analysis.refined_image_url,'');assert.equal(row.analysis.auto_cutout_image_url,'');assert.equal(row.analysis.refinement_auto_queue,false);assert.equal(row.status,'pending');
 assert.ok(!/review_key|OPENAI|service_role/i.test(d.calls[2].request.body));
});
test('failed original preservation prevents insertion into review queue',async()=>{
 const d=await setup({failOriginal:true});await assert.rejects(()=>d.saveToCloud({i:456,img:d.dataURL,originalFile:new Blob(['original'],{type:'image/png'}),analysis:{},def:{}}),/原始照片保存失败/);
 assert.equal(d.calls.length,1);assert.ok(d.calls.every(c=>!c.url.includes('/rest/')));
});

function uploadItem(d){return {i:123,img:d.dataURL,originalFile:new Blob(['original-exact'],{type:'image/jpeg'}),analysis:{},def:{df:80,cr:.1}};}
test('retry after photo-copy failure reuses private original and stable immutable paths',async()=>{
 let failed=false;const d=await setup({fetch:async url=>{if(url.includes('/mumu-weapon-images/')&&!failed){failed=true;return new Response('no',{status:503});}}});
 const item=uploadItem(d);await assert.rejects(()=>d.saveToCloud(item),/副本保存失败/);assert.equal(item.uploadReceipt.originalDone,true);
 const row=await d.saveToCloud(item);assert.equal(d.calls.length,4);assert.equal(d.calls.filter(c=>c.url.includes('/mumu-weapon-originals/')).length,1);assert.equal(d.calls[1].url,d.calls[2].url);assert.equal(row.status,'pending');
});
test('lost pending-insert response replays only same pending row identity, never uploads again',async()=>{
 let lost=false;const d=await setup({fetch:async url=>{if(url.includes('/rest/')&&!lost){lost=true;throw new Error('lost-response');}}});
 const item=uploadItem(d);await assert.rejects(()=>d.saveToCloud(item),/lost-response/);const row=await d.saveToCloud(item);assert.equal(d.calls.length,4);
 assert.equal(d.calls[2].request.body,d.calls[3].request.body);assert.equal(d.calls[3].request.headers.Prefer,'return=minimal');
 assert.equal(await d.saveToCloud(item),row);assert.equal(d.calls.length,4);
});
test('lost original upload response retries its nonce and accepts only a duplicate, with no overwrite',async()=>{
 let lost=false;const d=await setup({fetch:async url=>{if(url.includes('/mumu-weapon-originals/')){if(!lost){lost=true;throw new Error('lost');}return Response.json({statusCode:'409',error:'Duplicate'},{status:400});}}});
 const item=uploadItem(d);await assert.rejects(()=>d.saveToCloud(item));await d.saveToCloud(item);assert.equal(d.calls[0].url,d.calls[1].url);assert.equal(d.calls[1].request.headers['x-upsert'],'false');assert.equal(d.calls.length,4);
});
test('blocked localStorage and rapid submit clicks still submit one logical work and do not leak a key',async()=>{
 const d=await setup({blockStorage:true}),file=Object.assign(new Blob(['original'],{type:'image/jpeg'}),{name:'work.jpg'});
 await d.onFile(file);await Promise.all(Array.from({length:6},()=>d.submitWeapon()));assert.equal(d.calls.length,3);assert.equal(d.getLocalUploadCount(),1);assert.equal(d.state.pending,null);assert.equal(d.state.submitting,false);
 assert.equal(d.nodes.get('#fileInput').disabled,false);assert.ok(d.calls.every(c=>!c.url.includes('/functions/')));
});
test('submission retry preserves its numeric-safe ID and uploaded photos after insert rejection',async()=>{
 let failed=false;const d=await setup({fetch:async url=>{if(url.includes('/rest/')&&!failed){failed=true;return new Response('no',{status:503});}}});
 await d.onFile(Object.assign(new Blob(['original'],{type:'image/jpeg'}),{name:'work.jpg'}));await d.submitWeapon();const id=d.state.submission.i;assert.ok(Number.isSafeInteger(id));assert.equal(d.getLocalUploadCount(),0);
 await d.submitWeapon();assert.equal(d.calls.length,4);assert.equal(JSON.parse(d.calls[3].request.body).id,String(id));assert.equal(d.getLocalUploadCount(),1);
});

test('uncertain duplicate INSERT never pretends pending data was read or confirmed',async()=>{
 let n=0;const d=await setup({fetch:async url=>{if(url.includes('/rest/')){if(n++===0)throw new Error('lost-response');return new Response('duplicate',{status:409});}}});
 await d.onFile(Object.assign(new Blob(['original'],{type:'image/jpeg'}),{name:'work.jpg'}));await d.submitWeapon();await d.submitWeapon();
 assert.equal(d.state.submission.reviewReceiptPending,true);assert.equal(d.nodes.get('#submitBtn').disabled,true);assert.match(d.nodes.get('#status').textContent,/参考号/);assert.equal(d.getLocalUploadCount(),0);
 await d.submitWeapon();assert.equal(d.calls.length,4);
});
