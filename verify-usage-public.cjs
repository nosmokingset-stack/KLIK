const fs=require('fs'),assert=require('assert/strict');
const {chromium}=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
(async()=>{
 const links=JSON.parse(fs.readFileSync('asset-links.json','utf8')),results=[];
 for(let i=0;i<links.length;i+=4)await Promise.all(links.slice(i,i+4).map(async l=>{
  const response=await fetch(l.url,{method:'HEAD',signal:AbortSignal.timeout(30000)});
  results.push({path:l.path,url:l.url,status:response.status,type:response.headers.get('content-type'),bytes:Number(response.headers.get('content-length'))});assert(response.ok,l.path+' unavailable');
 }));
 const base=JSON.parse(fs.readFileSync('assets.config.json','utf8')).baseUrl;
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),page=await browser.newPage();
 await page.setContent(`<video controls playsinline preload="none" poster="${base}assets/usage/klik-video-poster.webp" src="${base}assets/usage/klik-in-use.mp4"></video><button id="play">Play</button><button id="full">Fullscreen</button><img src="${base}assets/usage/klik-woman-1666.webp"/>`);
 await page.evaluate(()=>{
  document.getElementById('play').onclick=()=>document.querySelector('video').play();
  document.getElementById('full').onclick=()=>document.querySelector('video').requestFullscreen();
 });
 await page.locator('#play').click();await page.waitForFunction(()=>document.querySelector('video').currentTime>.5,{},{timeout:60000});
 await page.locator('#full').click();await page.waitForFunction(()=>document.fullscreenElement===document.querySelector('video'));
 const media=await page.evaluate(()=>({videoWidth:document.querySelector('video').videoWidth,videoHeight:document.querySelector('video').videoHeight,currentTime:document.querySelector('video').currentTime,duration:document.querySelector('video').duration,error:document.querySelector('video').error,fullscreen:!!document.fullscreenElement,photoLoaded:document.querySelector('img').naturalWidth,audioBytes:document.querySelector('video').webkitAudioDecodedByteCount}));
 assert.equal(media.videoWidth,720);assert(media.photoLoaded>0);assert.equal(media.error,null);assert(media.fullscreen);assert(media.audioBytes>0);
 await browser.close();fs.writeFileSync('preview/usage-public-links.json',JSON.stringify({checkedAt:new Date().toISOString(),results,publicPlayback:media},null,2)+'\n');
 console.log(JSON.stringify({links:results.length,publicPlayback:media},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
