// Synthetic pixels only. Records local runtime observations, NOT Supabase Edge CPU certification.
import { encodePNG,decodePNG } from '../supabase/functions/refine-weapon/png.mjs';
import { square,applyMask,composite } from '../supabase/functions/refine-weapon/pixels.mjs';
const started=performance.now(), stages={};let last=started;
function mark(name){const now=performance.now();stages[name]=Math.round(now-last);last=now;}
const original={width:900,height:675,bitmap:new Uint8Array(900*675*4)};
let seed=123456789;function noise(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&255;}
for(let i=0;i<original.bitmap.length;i++)original.bitmap[i]=i%4===3?255:noise();
const source=await encodePNG(original);mark('sourceEncodeMs');
const padded=square(await decodePNG(source));const editInput=await encodePNG(padded);mark('normalizeMs');
const mask={width:1024,height:1024,bitmap:new Uint8Array(1024*1024*4)};
for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){const i=(y*1024+x)*4,v=x>200&&x<820&&y>300&&y<700?255:0;mask.bitmap[i]=mask.bitmap[i+1]=mask.bitmap[i+2]=v;mask.bitmap[i+3]=255;}
const maskBytes=await encodePNG(mask);const subject=await encodePNG(applyMask(padded,await decodePNG(maskBytes)));mark('maskApplyMs');
const bg={width:1024,height:1024,bitmap:new Uint8Array(1024*1024*4)};for(let i=0;i<bg.bitmap.length;i++)bg.bitmap[i]=i%4===3?255:noise();
const background=await encodePNG(bg);
const showcase=await encodePNG(composite(await decodePNG(subject),await decodePNG(background)));mark('compositeMs');
const memory=typeof Deno!=='undefined'?Deno.memoryUsage():process.memoryUsage();
console.log(JSON.stringify({synthetic:true,providerCalls:0,...stages,totalWallMs:Math.round(performance.now()-started),bytes:{source:source.length,editInput:editInput.length,subject:subject.length,showcase:showcase.length},memory},null,2));
