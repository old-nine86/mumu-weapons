import { Fault } from './core.mjs';
// These operations never synthesize subject RGB. The AI mask only decides which source pixels survive.
export function square(source, size = 1024) {
  const out = { width: size, height: size, bitmap: new Uint8Array(size * size * 4) };
  out.bitmap.fill(255);
  const scale = Math.min(size * .82 / source.width, size * .82 / source.height);
  const w = Math.max(1, Math.round(source.width * scale)), h = Math.max(1, Math.round(source.height * scale));
  const ox = Math.floor((size-w)/2), oy = Math.floor((size-h)/2);
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const si = (Math.min(source.height-1,Math.floor(y/scale))*source.width+Math.min(source.width-1,Math.floor(x/scale)))*4;
    const di = ((y+oy)*size+x+ox)*4;
    out.bitmap[di]=source.bitmap[si];out.bitmap[di+1]=source.bitmap[si+1];out.bitmap[di+2]=source.bitmap[si+2];out.bitmap[di+3]=255;
  }
  out.contentBounds={x:ox,y:oy,width:w,height:h};
  return out;
}
export function applyMask(source, mask) {
  if (source.width !== mask.width || source.height !== mask.height) throw new Fault('MASK_REJECTED');
  const out = { width: source.width, height: source.height, bitmap: new Uint8Array(source.bitmap) };
  let count = 0, outside = 0;
  const bounds=source.contentBounds;
  for (let i=0;i<out.bitmap.length;i+=4) {
    const alpha = mask.bitmap[i+3] >= 128 && (mask.bitmap[i]+mask.bitmap[i+1]+mask.bitmap[i+2])/3 > 160 ? 255 : 0;
    const pixel=i/4,x=pixel%source.width,y=Math.floor(pixel/source.width);
    const inPhoto=!bounds||(x>=bounds.x&&x<bounds.x+bounds.width&&y>=bounds.y&&y<bounds.y+bounds.height);
    if(alpha&&!inPhoto)outside++;
    out.bitmap[i+3]=inPhoto?alpha:0;if(alpha&&inPhoto)count++;
  }
  const ratio = count / (source.width*source.height);
  if (ratio < .01 || ratio > .80 || outside > Math.max(8,count*.005)) throw new Fault('MASK_REJECTED');
  return out;
}
export function composite(subject, background) {
  if (subject.width !== background.width || subject.height !== background.height) throw new Fault('BAD_PROVIDER_IMAGE');
  const out = { width: subject.width, height: subject.height, bitmap: new Uint8Array(background.bitmap) };
  for(let i=0;i<out.bitmap.length;i+=4) {
    if(subject.bitmap[i+3]) {out.bitmap[i]=subject.bitmap[i];out.bitmap[i+1]=subject.bitmap[i+1];out.bitmap[i+2]=subject.bitmap[i+2];}
    out.bitmap[i+3]=255;
  }
  return out;
}
