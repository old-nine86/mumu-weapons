// Bounded, dependency-free PNG codec: 8-bit non-interlaced grayscale/RGB/palette/GA/RGBA.
// No JPEG/WebP decoder in the Edge runtime: the upload preview supplies a lossless normalized PNG.
import { boundedBytes, Fault, imageSize } from './core.mjs';
const signature = new Uint8Array([137,80,78,71,13,10,26,10]);
const encoder = new TextEncoder();
const table = new Uint32Array(256);
for (let n=0;n<256;n++) { let c=n; for(let k=0;k<8;k++) c=c&1 ? 0xedb88320^(c>>>1) : c>>>1; table[n]=c; }
function crc(bytes) { let c=0xffffffff; for(const b of bytes) c=table[(c^b)&255]^(c>>>8); return (c^0xffffffff)>>>0; }
function concat(parts) { const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0)); let i=0; for(const p of parts){out.set(p,i);i+=p.length;}return out; }
function chunk(type,data) {
  const name=encoder.encode(type), out=new Uint8Array(data.length+12), v=new DataView(out.buffer);
  v.setUint32(0,data.length);out.set(name,4);out.set(data,8);v.setUint32(data.length+8,crc(out.subarray(4,data.length+8)));return out;
}
export async function encodePNG(image) {
  const {width,height,bitmap}=image;
  if (!width || !height || width>2048 || height>2048 || bitmap.length!==width*height*4) throw new Fault('UNSUPPORTED_IMAGE');
  const raw=new Uint8Array(height*(width*4+1));
  for(let y=0;y<height;y++)raw.set(bitmap.subarray(y*width*4,(y+1)*width*4),y*(width*4+1)+1);
  const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
  const compressed=await boundedBytes(new Response(stream),20*1024*1024);
  const ihdr=new Uint8Array(13), v=new DataView(ihdr.buffer);v.setUint32(0,width);v.setUint32(4,height);ihdr[8]=8;ihdr[9]=6;
  return concat([signature,chunk('IHDR',ihdr),chunk('IDAT',compressed),chunk('IEND',new Uint8Array())]);
}
export async function decodePNG(bytes) {
  const {width,height}=imageSize(bytes,'image/png');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), parts=[];
  let type, palette, transparency, ended=false, offset=8, seenHeader=false;
  while(offset+12<=bytes.length) {
    const len=view.getUint32(offset);if(len>bytes.length-offset-12)throw new Fault('UNSUPPORTED_IMAGE');
    const name=String.fromCharCode(...bytes.subarray(offset+4,offset+8)), data=bytes.subarray(offset+8,offset+8+len);
    if(crc(bytes.subarray(offset+4,offset+8+len))!==view.getUint32(offset+8+len))throw new Fault('UNSUPPORTED_IMAGE');
    if(!seenHeader && name!=='IHDR')throw new Fault('UNSUPPORTED_IMAGE');
    if(name==='IHDR') {
      if(seenHeader || len!==13 || data[8]!==8 || data[10]!==0 || data[11]!==0 || data[12]!==0)throw new Fault('UNSUPPORTED_IMAGE');
      seenHeader=true;type=data[9];
    } else if(name==='PLTE')palette=data;
    else if(name==='tRNS')transparency=data;
    else if(name==='IDAT')parts.push(data);
    else if(name==='IEND'){ended=true;offset+=len+12;break;}
    else if(name[0]===name[0].toUpperCase())throw new Fault('UNSUPPORTED_IMAGE');
    offset+=len+12;
  }
  const channels=({0:1,2:3,3:1,4:2,6:4})[type];
  if(!ended || offset!==bytes.length || !channels || !parts.length || (type===3 && (!palette || palette.length%3)))throw new Fault('UNSUPPORTED_IMAGE');
  const stride=width*channels, expected=height*(stride+1);
  const stream=new Blob([concat(parts)]).stream().pipeThrough(new DecompressionStream('deflate'));
  const raw=await boundedBytes(new Response(stream),expected);
  if(raw.length!==expected)throw new Fault('UNSUPPORTED_IMAGE');
  const scan=new Uint8Array(stride*height);
  function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
  for(let y=0;y<height;y++) {
    const filter=raw[y*(stride+1)];if(filter>4)throw new Fault('UNSUPPORTED_IMAGE');
    for(let x=0;x<stride;x++) {
      const i=y*stride+x,a=x>=channels?scan[i-channels]:0,b=y?scan[i-stride]:0,c=y&&x>=channels?scan[i-stride-channels]:0;
      let predictor=0;
      if(filter===1)predictor=a;else if(filter===2)predictor=b;else if(filter===3)predictor=(a+b)>>>1;else if(filter===4)predictor=paeth(a,b,c);
      scan[i]=(raw[y*(stride+1)+1+x]+predictor)&255;
    }
  }
  const bitmap=new Uint8Array(width*height*4);
  if(type===6)bitmap.set(scan);
  for(let p=0;type!==6&&p<width*height;p++) {
    const s=p*channels,i=p*4;
    if(type===6)bitmap.set(scan.subarray(s,s+4),i);
    else if(type===2){bitmap[i]=scan[s];bitmap[i+1]=scan[s+1];bitmap[i+2]=scan[s+2];bitmap[i+3]=255;}
    else if(type===3){const n=scan[s];if(n*3+2>=palette.length)throw new Fault('UNSUPPORTED_IMAGE');bitmap.set(palette.subarray(n*3,n*3+3),i);bitmap[i+3]=transparency?.[n]??255;}
    else {bitmap[i]=bitmap[i+1]=bitmap[i+2]=scan[s];bitmap[i+3]=type===4?scan[s+1]:255;}
  }
  // Transparency keys for grayscale/RGB are uncommon provider outputs; reject rather than decode incorrectly.
  if(transparency && type!==3)throw new Fault('UNSUPPORTED_IMAGE');
  return {width,height,bitmap};
}
