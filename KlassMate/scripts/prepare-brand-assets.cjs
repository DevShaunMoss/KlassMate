// Exact-source asset conversion only: no generated/traced replacement logo.
const { createRequire } = require('node:module');
const { writeFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const requireExpo = createRequire(require.resolve('@expo/image-utils'));
const Jimp = requireExpo('jimp-compact');
const dir = 'assets/brand';
(async () => {
 const original = await Jimp.read(`${dir}/klassmate-original.png`);
 const clean = original.clone();
 // White is the export's matte, including the empty interior of letterforms.
 clean.scan(0,0,clean.bitmap.width,clean.bitmap.height,(_,__,i) => {
  const d=clean.bitmap.data;
  if(d[i]===255&&d[i+1]===255&&d[i+2]===255)d[i+3]=0;
 });
 const mark=clean.clone().crop(381,315,560,459);
 const lockup=clean.clone().crop(130,315,1000,644);
 const dark=lockup.clone();
 dark.scan(0,471,dark.bitmap.width,173,(_,__,i)=>{
  const d=dark.bitmap.data;
  // Theme the original wordmark silhouette; mark colours remain the original.
  if(d[i+3]){d[i]=241;d[i+1]=245;d[i+2]=247;}
 });
 await mark.writeAsync(`${dir}/mark.png`);
 await clean.clone().crop(130,786,1000,173).writeAsync(`${dir}/wordmark-light.png`);
 await dark.clone().crop(0,471,1000,173).writeAsync(`${dir}/wordmark-dark.png`);
 await lockup.writeAsync(`${dir}/lockup-light.png`);
 await dark.writeAsync(`${dir}/lockup-dark.png`);
 const foreground=new Jimp(1024,1024,0x00000000);
 const fit=mark.clone().contain(480,480,Jimp.HORIZONTAL_ALIGN_CENTER|Jimp.VERTICAL_ALIGN_MIDDLE);
 foreground.composite(fit,272,272);
 await foreground.writeAsync(`${dir}/adaptive-foreground.png`);
 const mono=foreground.clone();
 mono.scan(0,0,1024,1024,(_,__,i)=>{const d=mono.bitmap.data;d[i]=d[i+1]=d[i+2]=0;});
 await mono.writeAsync(`${dir}/adaptive-monochrome.png`);
 await new Jimp(1024,1024,0xEAF5F5FF).writeAsync(`${dir}/adaptive-background.png`);
 const icon=new Jimp(1024,1024,0xEAF5F5FF).composite(mark.clone().contain(670,670),177,177);
 icon.scan(0,0,1024,1024,(_,__,i)=>{icon.bitmap.data[i+3]=255;});
 await icon.writeAsync(`${dir}/icon.png`);
 // Same safe mark canvas on native splash prevents Android's circular clipping.
 await foreground.writeAsync(`${dir}/splash-mark.png`);
 await new Jimp(64,64,0xEAF5F5FF).composite(mark.clone().contain(48,48),8,8).writeAsync(`${dir}/favicon.png`);
 writeFileSync(`${dir}/provenance.json`,JSON.stringify({source:'KlassMate — Native Shapes.png',sourceSha256:createHash('sha256').update(require('node:fs').readFileSync(`${dir}/klassmate-original.png`)).digest('hex'),conversion:'Original pixels cropped/resized; exact white matte removed; monochrome alpha and light wordmark silhouette for dark appearance. No logo redesign.',markCrop:[381,315,560,459],lockupCrop:[130,315,1000,644],adaptiveCanvas:1024,adaptiveMarkBox:480},null,2)+'\n');
})();
