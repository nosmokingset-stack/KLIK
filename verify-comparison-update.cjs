const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const {chromium,devices}=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const sharp=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/sharp');
const norm=s=>s.replace(/\r\n/g,'\n'),baseline='4eded29';
const old=norm(cp.execFileSync('git',['show',baseline+':body.html'],{encoding:'utf8'})),body=norm(fs.readFileSync('body.html','utf8'));
const start='<section class="how section-band"';assert.equal(body.slice(body.indexOf(start)),old.slice(old.indexOf(start)),'Existing how/care/order and following content changed');
for(const file of ['directory.js','directory-search.js','styles-directory.css','legal.html','site.css','styles-v1.2.css','styles-v1.3.css','styles-v1.4.css','styles-v1.5.css'])assert.equal(norm(fs.readFileSync(file,'utf8')),norm(cp.execFileSync('git',['show',baseline+':'+file],{encoding:'utf8'})),file);
const copies=s=>[...s.matchAll(/<div class="comparison-copy">[\s\S]*?<\/ul><\/div>/g)].map(m=>m[0]);assert.deepEqual(copies(body),copies(old));
const arrow=s=>s.match(/<div class="comparison-arrow[\s\S]*?<\/svg><\/div>/)[0];assert.equal(arrow(body),arrow(old));
const ribbons=s=>[...s.matchAll(/<svg class="section-ribbon"[\s\S]*?<\/svg>/g)].map(m=>m[0]).filter(x=>!x.includes('flag-blue-universal'));assert.deepEqual(ribbons(body),ribbons(old));
for(const f of ['assets/usage/klik-in-use.mp4','assets/usage/klik-woman-1666.webp','assets/usage/klik-woman-800.webp','assets/usage/klik-video-poster.webp'])assert.equal(cp.execFileSync('git',['hash-object',f],{encoding:'utf8'}).trim(),cp.execFileSync('git',['rev-parse',baseline+':'+f],{encoding:'utf8'}).trim(),f+' changed');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),results=[],errors=[],playback=[];
 for(const width of [320,390,650,768,1024,1440,1920]){
  const c=await b.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),p=await c.newPage(),requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('.mp4'))requests.push(r.url())});await p.route('**/script.google.com/**',r=>r.abort());
  await p.goto('http://127.0.0.1:4176/',{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('html').getAttribute('lang'),'uk');assert.equal(requests.length,0);
  for(const lang of ['uk','ru']){
   await p.locator(`.site-header [data-language="${lang}"]`).click();
   const data=await p.evaluate(()=>{
    const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}};
    const selectors=['.problem-introduction','.problem-collage','.problem-subtitle','.comparison-grid','.comparison-end','.usage-block','#universality','#how-to-use'];
    return {overflow:document.documentElement.scrollWidth>innerWidth,order:selectors.map(selector=>({selector,...r(selector)})),cards:[...document.querySelectorAll('.compatibility-card')].map(x=>({width:x.getBoundingClientRect().width,height:x.getBoundingClientRect().height})),photo:r('.usage-photo'),video:r('.usage-video-wrap'),label:document.querySelector('.usage-play-label').textContent,universalTitle:document.getElementById('universality-title').textContent,wordmarkSpacing:getComputedStyle(document.querySelector('.wordmark')).letterSpacing};
   });
   assert.equal(data.overflow,false,`${width}/${lang}`);for(let i=1;i<data.order.length;i++)assert(data.order[i].y>data.order[i-1].y,'Section order');
   assert(Math.abs(data.cards[0].width-data.cards[1].width)<1);assert(Math.abs(data.cards[0].height-data.cards[1].height)<1);
   assert.equal(data.label,lang==='uk'?'Дивитися відео':'Смотреть видео');assert.equal(data.universalTitle,lang==='uk'?'Різні кнопки – один KLIK!':'Разные кнопки – один KLIK!');
   assert.equal(data.wordmarkSpacing,'normal');if(width<=650)assert(data.video.y>data.photo.y);else assert(data.video.x>data.photo.x);
   for(const selector of ['.comparison-card>img','.compatibility-photo img','.usage-photo']){
    await p.locator(selector).first().scrollIntoViewIfNeeded();
    await p.waitForFunction(s=>[...document.querySelectorAll(s)].every(x=>x.complete&&x.naturalWidth>0),selector);
   }
   if([390,1440].includes(width)){
    const full=await p.screenshot({fullPage:true,style:'.site-header,.skip{visibility:hidden!important}'});
    for(const [name,selector] of [['comparison','.comparison-grid'],['usage','.usage-block'],['universality','#universality']]){
     const box=await p.evaluate(({name,selector})=>{
      const first=document.querySelector(name==='comparison'?'.problem-subtitle':selector).getBoundingClientRect(),last=document.querySelector(name==='comparison'?'.comparison-end':selector).getBoundingClientRect();
      const x=Math.max(0,Math.floor(first.x)-3),y=Math.max(0,Math.floor(first.y+scrollY)-3);
      return {left:x,top:y,width:Math.min(innerWidth-x,Math.ceil(first.width)+6),height:Math.ceil(last.bottom+scrollY)-y+3};
     },{name,selector});
     await sharp(full).extract(box).png().toFile(`preview/comparison-update-${name}-${width}-${lang}.png`);
    }
   }
   results.push({width,lang,...data});
  }
  await c.close();
 }
 for(const mobile of [false,true]){
  const c=await b.newContext(mobile?{...devices['iPhone 13'],reducedMotion:'reduce'}:{viewport:{width:1440,height:1000},reducedMotion:'reduce'}),p=await c.newPage();await p.route('**/script.google.com/**',r=>r.abort());
  await p.goto('http://127.0.0.1:4176/');
  await p.locator('.usage-play').click({position:{x:15,y:15}});await p.waitForFunction(()=>document.querySelector('video').currentTime>.5);
  assert.equal(await p.locator('.usage-play').isVisible(),false);
  const data=await p.locator('video').evaluate(async v=>{const data={width:v.videoWidth,height:v.videoHeight,controls:v.controls,autoplay:v.autoplay,preload:v.preload,audioBytes:v.webkitAudioDecodedByteCount,muted:v.muted};v.pause();v.currentTime=8;await new Promise(r=>v.addEventListener('seeked',r,{once:true}));return {...data,paused:v.paused,time:v.currentTime}});
  assert(data.controls&&!data.autoplay&&!data.muted&&data.audioBytes>0);assert.equal(data.width,720);assert.equal(data.height,1280);assert.equal(data.preload,'none');assert(data.paused&&Math.abs(data.time-8)<.2);playback.push({mobile,...data});await c.close();
 }
 assert.deepEqual(errors,[]);await b.close();fs.writeFileSync('preview/comparison-update-checks.json',JSON.stringify({baseline,preserved:'Existing how/care/order, comparison copy and arrow, six existing ribbons, usage media, search and legal sources',results,playback,errors},null,2)+'\n');console.log(JSON.stringify({layouts:results.length,playback,errors},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
