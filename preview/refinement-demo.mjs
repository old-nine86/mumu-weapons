// Explicit offline fixture. Never imported by the deployed Edge Function. No network/provider access.
import { handler, Fault } from '../supabase/functions/refine-weapon/core.mjs';
import { encodePNG, decodePNG } from '../supabase/functions/refine-weapon/png.mjs';
import { applyMask, composite } from '../supabase/functions/refine-weapon/pixels.mjs';
export async function createDemo() {
  const base='https://offline.invalid', source=base+'/storage/v1/object/public/mumu-weapon-images/demo.png';
  const make=fill=>({width:32,height:32,bitmap:Uint8Array.from({length:32*32*4},(_,i)=>fill(i%4,Math.floor(i/4)%32,Math.floor(i/128)))});
  const inside=(x,y)=>(x>=6&&x<=25&&y>=9&&y<=14)||(x>=12&&x<=16&&y>=15&&y<=25);
  const original=make((c,x,y)=>c===3?255:inside(x,y)?[220,91,139][c]:[246,239,224][c]);
  const mask=make((c,x,y)=>c===3?255:inside(x,y)?255:0);
  const bg=make(c=>[211,231,247,255][c]);
  const bytes=await encodePNG(original), assets=new Map(), jobs=[], urls=[];
  const weapon={id:'demo-weapon',name:'离线示例 · 积木小作品',image_url:source,status:'pending',analysis:{original_image_url:source,ai_input_url:source}};
  const control={failNext:false,providerCalls:0,attachCalls:0};
  const imageURL=data=>{const u=URL.createObjectURL(new Blob([data],{type:'image/png'}));urls.push(u);return u;};
  const d={
    original:async()=>imageURL(bytes),
    authorize:async key=>{if(key!=='offline-example-only')throw new Error('unauthorized');return [weapon];},
    fetchSource:async()=>new Response(bytes,{headers:{'Content-Type':'image/png'}}),
    latest:async()=>jobs.at(-1)||null,
    claim:async(id,url,retry)=>{
      const last=jobs.at(-1);
      if(last&&(!retry||!['failed','ready'].includes(last.state)))return {...last,claimed:false};
      if(jobs.length>=3)throw new Fault('ATTEMPT_LIMIT',409);
      if(last?.state==='ready')last.state='rejected';
      const j={id:'demo-job-'+(jobs.length+1),weapon_id:id,source_url:url,state:'generating',attempt:jobs.length+1};jobs.push(j);return {...j,claimed:true};
    },
    save:async(id,patch)=>Object.assign(jobs.find(j=>j.id===id),patch),
    put:async(key,data)=>assets.set(key,data),
    makeSubject:async input=>{control.providerCalls++;if(control.failNext){control.failNext=false;throw new Error('simulated-provider-failure');}return encodePNG(applyMask(await decodePNG(input),mask));},
    makeBackground:async()=>{control.providerCalls++;return encodePNG(bg);},
    compose:async(a,b)=>encodePNG(composite(await decodePNG(a),await decodePNG(b))),
    view:async j=>j?{...j,error:j.error_code||null,...(['ready','attached'].includes(j.state)?{cutout:imageURL(assets.get(j.id+'/cutout.png')),showcase:imageURL(assets.get(j.id+'/showcase.png'))}:{})}:null,
    attach:async()=>{control.attachCalls++;const j=jobs.at(-1);if(j?.state!=='ready'&&j?.state!=='attached')throw new Fault('NOT_READY',409);j.state='attached';weapon.image_url='approved-demo-cutout';return j;}
  };
  const config={enabled:true,ready:true,origins:[],base,inputBucket:'mumu-weapon-images'};
  return {handle:handler(d,config),d,config,weapon,control,assets,jobs,originalURL:imageURL(bytes),cleanup:()=>urls.forEach(u=>URL.revokeObjectURL(u))};
}
