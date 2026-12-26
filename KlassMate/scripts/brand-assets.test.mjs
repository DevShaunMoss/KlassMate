import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const require=createRequire(import.meta.url);
const Jimp=createRequire(require.resolve('@expo/image-utils'))('jimp-compact');
test('adaptive original mark survives Android safe masks and monochrome keeps its alpha', async()=>{
 const fg=await Jimp.read('assets/brand/adaptive-foreground.png');
 const mono=await Jimp.read('assets/brand/adaptive-monochrome.png');
 assert.equal(fg.bitmap.width,1024);assert.equal(fg.bitmap.height,1024);
 let visible=0;
 fg.scan(0,0,1024,1024,(x,y,i)=>{
  const d=fg.bitmap.data,m=mono.bitmap.data;assert.equal(d[i+3],m[i+3]);
  if(!d[i+3])return;visible++;
  assert.ok(Math.hypot(x-511.5,y-511.5)<1024*33/108,'logo must survive circle, rounded-square and squircle masks');
  assert.equal(m[i]+m[i+1]+m[i+2],0);
 });
 assert.ok(visible>20000);
});
test('official launcher/startup assets have correct size and transparency', async()=>{
 const config=JSON.parse(readFileSync('app.json','utf8')).expo;
 assert.ok(config.icon.startsWith('./assets/brand/'));assert.equal(config.ios.icon,config.icon);
 for(const file of ['icon.png','adaptive-background.png']){
  const i=await Jimp.read('assets/brand/'+file);assert.equal(i.bitmap.width,1024);assert.equal(i.bitmap.height,1024);
  i.scan(0,0,1024,1024,(_,__,n)=>assert.equal(i.bitmap.data[n+3],255));
 }
 for(const file of ['splash-mark.png','lockup-light.png','lockup-dark.png','wordmark-light.png','wordmark-dark.png']){
  const i=await Jimp.read('assets/brand/'+file);assert.ok(i.hasAlpha());
 }
 const splash=config.plugins.find(p=>Array.isArray(p)&&p[0]==='expo-splash-screen')[1];
 assert.equal(splash.image,'./assets/brand/splash-mark.png');assert.equal(splash.resizeMode,'contain');assert.equal(splash.dark.backgroundColor,'#192B34');
});
