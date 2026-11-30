const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const {chromium,devices}=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const normalize=s=>s.replace(/\r\n/g,'\n');
const before=normalize(cp.execFileSync('git',['show','5700e8a:body.html'],{encoding:'utf8'})),after=normalize(fs.readFileSync('body.html','utf8'));
const part=(s,start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));
assert.equal(part(after,'<figure class="problem-collage','</figure>'),part(before,'<figure class="problem-collage','</figure>'));
assert.equal(part(after,'<div class="comparison-grid">','<p class="comparison-end"'),part(before,'<div class="comparison-grid">','<p class="comparison-end"'));
assert.equal(part(after,'<figure class="care-photo"','</figure>'),part(before,'<figure class="care-photo"','</figure>'));
assert.equal(after.slice(after.indexOf('<!-- ORDER START -->')),before.slice(before.indexOf('<!-- ORDER START -->')));
assert.deepEqual([...after.matchAll(/<svg class="section-ribbon"[\s\S]*?<\/svg>/g)].map(m=>m[0]),[...before.matchAll(/<svg class="section-ribbon"[\s\S]*?<\/svg>/g)].map(m=>m[0]));
for(const f of ['directory.js','directory-search.js','styles-directory.css','legal.html'])assert.equal(normalize(fs.readFileSync(f,'utf8')),normalize(cp.execFileSync('git',['show','5700e8a:'+f],{encoding:'utf8'})),f);
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const results=[],errors=[];
 for(const width of [320,390,650,768,1024,1440,1920]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/script.google.com/**',r=>r.abort());
  const mediaRequests=[];page.on('request',r=>{if(r.url().includes('klik-in-use.mp4'))mediaRequests.push(r.url());});
  await page.goto('http://127.0.0.1:4175/',{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('html').getAttribute('lang'),'uk');
  assert.equal(mediaRequests.length,0,'Video downloaded before play');
  for(const lang of ['uk','ru']){
   await page.locator(`.site-header [data-language="${lang}"]`).click();
   const data=await page.evaluate(()=>{
    const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
    return {overflow:document.documentElement.scrollWidth>innerWidth,photo:box('.usage-photo'),video:box('.usage-video-wrap'),collage:box('.problem-collage'),composition:box('.usage-composition'),wordmark:{spacing:getComputedStyle(document.querySelector('.wordmark')).letterSpacing,kerning:getComputedStyle(document.querySelector('.wordmark')).fontKerning,color:getComputedStyle(document.querySelector('.wordmark')).color,font:getComputedStyle(document.querySelector('.wordmark')).fontFamily},care:[...document.querySelectorAll('.care-copy li')].map(x=>x.textContent),paragraphs:document.querySelectorAll('.care-copy>p').length};
   });
   assert.equal(data.overflow,false,`${width}/${lang} overflow`);assert.equal(data.paragraphs,1);
   assert(Math.abs(data.composition.width-data.collage.width)<1);
   assert(Math.abs(data.photo.width/data.photo.height-1666/944)<.01);
   assert(Math.abs(data.video.width/data.video.height-9/16)<.01);
   if(width<=650)assert(data.video.y>data.photo.y+data.photo.height);else{assert(data.video.x>data.photo.x);assert(Math.abs(data.video.height-data.photo.height)<1);}
   assert.equal(data.wordmark.spacing,'normal');assert.equal(data.wordmark.kerning,'none');
   const expected=lang==='uk'?['Дбайливий контакт','Без втручання в конструкцію','Надійне кріплення']:['Бережный контакт','Без вмешательства в конструкцию','Надёжное крепление'];expected.forEach((s,i)=>assert(data.care[i].includes(s)));
   if([390,1440].includes(width)){
    for(const [name,selector] of [['logo','.hero-copy'],['media','.usage-composition'],['care','.care-layout']]){
     await page.locator(selector).scrollIntoViewIfNeeded();await page.waitForTimeout(150);
     if(name==='logo'){
      const r=await page.locator(selector).boundingBox();
      await page.screenshot({path:`preview/usage-${name}-${width}-${lang}.png`,clip:{x:Math.max(0,r.x-12),y:Math.max(0,r.y-12),width:Math.min(width-Math.max(0,r.x-12),r.width+24),height:r.height+24}});
     }else await page.locator(selector).screenshot({path:`preview/usage-${name}-${width}-${lang}.png`});
    }
   }
   results.push({width,lang,...data});
  }
  await context.close();
 }
 const playback=[];
 for(const mobile of [false,true]){
  const context=await browser.newContext(mobile?{...devices['iPhone 13'],reducedMotion:'reduce'}:{viewport:{width:1440,height:1000},reducedMotion:'reduce'}),page=await context.newPage();
  await page.route('**/script.google.com/**',r=>r.abort());
  await page.goto('http://127.0.0.1:4175/');await page.locator('.usage-play').click();
  await page.waitForFunction(()=>document.getElementById('usage-video').currentTime>.3);
  const state=await page.locator('video').evaluate(async v=>{
   const initial={width:v.videoWidth,height:v.videoHeight,duration:v.duration,controls:v.controls,preload:v.preload,autoplay:v.autoplay,playsInline:v.playsInline};
   v.pause();v.volume=.4;v.muted=true;v.currentTime=8;
   await new Promise(resolve=>v.addEventListener('seeked',resolve,{once:true}));
   return {...initial,paused:v.paused,time:v.currentTime,volume:v.volume,muted:v.muted,fullscreenSupported:typeof v.requestFullscreen==='function'};
  });
  assert.equal(state.width,720);assert.equal(state.height,1280);assert(state.duration>16&&state.duration<17);assert(state.paused);assert.equal(state.autoplay,false);assert.equal(state.preload,'none');assert(state.controls&&state.playsInline);assert(Math.abs(state.time-8)<.2);
  playback.push({mobile,...state});await context.close();
 }
 assert.deepEqual(errors,[]);await browser.close();
 fs.writeFileSync('preview/usage-checks.json',JSON.stringify({preserved:'Comparison, collage, care photo, order block/dialogs, ribbons, legal and search sources',results,playback,errors},null,2)+'\n');
 console.log(JSON.stringify({layouts:results.length,playback,errors},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
