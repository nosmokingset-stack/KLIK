const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const {chromium,devices}=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const sharp=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/sharp');
const norm=s=>s.replace(/\r\n/g,'\n'),before=norm(cp.execFileSync('git',['show','14f434b:body.html'],{encoding:'utf8'})),after=norm(fs.readFileSync('body.html','utf8'));
const between=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
assert.equal(between(after,'<!-- ORDER START -->','<section class="reviews'),between(before,'<!-- ORDER START -->','</main>'),'Order and FAQ content changed');
assert.equal(after.slice(after.indexOf('<footer')),before.slice(before.indexOf('<footer')),'Contacts or dialogs changed');
assert.equal(between(after,'<figure class="care-photo"','</figure>'),between(before,'<figure class="care-photo"','</figure>'));
assert(!after.includes('class="how-end"'));assert.equal((between(after,'<div class="care-copy">','<!-- ORDER START -->').match(/<li>/g)||[]).length,5);
for(const file of ['site.css','directory-search.js','styles-directory.css','legal.html'])assert.equal(norm(fs.readFileSync(file,'utf8')),norm(cp.execFileSync('git',['show','14f434b:'+file],{encoding:'utf8'})),file+' changed');
assert.equal(norm(fs.readFileSync('directory.js','utf8')),norm(cp.execFileSync('git',['show','0d196e5:directory.js'],{encoding:'utf8'})).replace("'https://klik.kh.ua'].includes(location.origin)","'https://klik.kh.ua','https://www.klik.kh.ua'].includes(location.origin)"),'Only the official www domain may change in order client');
const examples=JSON.parse(fs.readFileSync('backend/reviews/examples.json','utf8'));
function fixture(rows,prefix,source){const result=[];rows.forEach((r,i)=>{const id=prefix+'_'+String(i+1).padStart(3,'0'),parentId=r[3]===null?'':prefix+'_'+String(r[3]+1).padStart(3,'0');result.push({id,parentId,rootId:parentId?result[r[3]].rootId:id,created:new Date(Date.UTC(2026,10,30,9,i)).toISOString(),name:r[0],text:r[1],official:r[4],lang:r[2],source});});return result;}
const prepared=fixture(examples.prepared,'prepared','PREPARED_QA'),demo=fixture(examples.demo,'demo','DEMO');
const endpoint='https://script.google.com/macros/s/KLIK_REVIEWS_TEST/exec';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),results=[],errors=[],submissions=[];
 let mode='ok',dataset=prepared;
 async function setup(page){
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://127.0.0.1:4177/',async route=>{const response=await route.fetch();let html=await response.text();html=html.replace(/data-reviews-endpoint="[^"]*"/,'data-reviews-endpoint="'+endpoint+'"');await route.fulfill({response,body:html});});
  await page.route('https://script.google.com/**',async route=>{
   const request=route.request(),url=new URL(request.url());if(!request.url().startsWith(endpoint)){await route.abort();return;}
   if(request.method()==='POST'){
    const fields=new URLSearchParams(request.postData()),payload=JSON.parse(fields.get('comment'));submissions.push(payload);
    const result=mode==='ok'?{ok:true,saved:true,id:'saved_comment_001',status:'PENDING'}:{ok:true,saved:false};
    await new Promise(r=>setTimeout(r,mode==='ok'?(Number(process.env.KLIK_REVIEW_POST_DELAY_MS)||400):400));await route.fulfill({contentType:'text/html',body:`<script>window.top.postMessage(${JSON.stringify({channel:'klik-reviews-v1',nonce:fields.get('nonce'),result})},'*')</script>`});return;
   }
   const action=url.searchParams.get('action');let data;
   if(action==='challenge')data={ok:true,token:'mock-challenge-signed-server',waitMs:2000};
   else{
    const asc=url.searchParams.get('order')==='oldest',roots=dataset.filter(x=>!x.parentId).sort((a,b)=>(asc?1:-1)*(a.created+'|'+a.id).localeCompare(b.created+'|'+b.id)),cursor=url.searchParams.get('cursor'),start=cursor?roots.findIndex(r=>r.created+'|'+r.id===cursor)+1:0,chosen=roots.slice(start,start+4),ids=new Set(chosen.map(x=>x.id)),last=chosen.at(-1);
    data={ok:true,items:dataset.filter(x=>ids.has(x.rootId)),total:dataset.length,next:start+4<roots.length&&last?last.created+'|'+last.id:null};
   }
   await route.fulfill({contentType:'application/javascript',body:`${url.searchParams.get('callback')}(${JSON.stringify(data)});`});
  });
 }
 for(const width of [320,390,650,768,1024,1440,1920]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage();await setup(page);await page.goto('http://127.0.0.1:4177/',{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('html').getAttribute('lang'),'uk');assert.equal(await page.locator('#reviews .review-card').count(),0,'Reviews loaded before scroll');
  await page.locator('#reviews').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelectorAll('#reviews .review-card').length===8);
  for(const lang of ['uk','ru']){
   await page.locator(`.site-header [data-language="${lang}"]`).click();
   assert.equal(await page.locator('#care-title').textContent(),lang==='uk'?'Особливості KLIK':'Особенности KLIK');
   assert.equal(await page.locator('.care-copy>p').count(),0);assert.equal(await page.locator('.care-copy li').count(),5);
   assert.equal(await page.locator('#reviews-title').textContent(),lang==='uk'?'Відгуки та коментарі':'Отзывы и комментарии');
   assert.equal(await page.locator('main>section').last().getAttribute('id'),'reviews');
   const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,photo:(()=>{const r=document.querySelector('.care-photo').getBoundingClientRect();return {width:r.width,height:r.height}})(),cards:document.querySelectorAll('.care-copy li').length,official:document.querySelectorAll('.review-official').length,prepared:document.querySelectorAll('.review-source').length}));assert.equal(layout.overflow,false,`${width}/${lang} overflow`);assert.equal(layout.official,4);assert.equal(layout.prepared,4);
   if([390,1440].includes(width)){
    await page.locator('.care-photo').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.care-photo img').complete&&document.querySelector('.care-photo img').naturalWidth>0);await page.locator('.care-photo img').evaluate(img=>img.decode());
    const height=await page.evaluate(()=>Math.min(20000,Math.ceil(document.documentElement.scrollHeight)));
    await page.setViewportSize({width,height});await page.evaluate(()=>{scrollTo(0,0);return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
    const full=await page.screenshot({fullPage:true,style:'.site-header,.skip{visibility:hidden!important}'});
    for(const [name,selector] of [['features','.care-layout'],['comments','#reviews']]){const box=await page.locator(selector).evaluate(x=>{const r=x.getBoundingClientRect();return {left:Math.max(0,Math.floor(r.x)),top:Math.floor(r.y+scrollY),width:Math.ceil(r.width),height:Math.ceil(r.height)}});await sharp(full).extract(box).png().toFile(`preview/reviews-${name}-${width}-${lang}.png`);}
    await page.setViewportSize({width,height:1000});
   }
   results.push({width,lang,...layout});
  }
  await context.close();
 }
 const context=await browser.newContext({...devices['iPhone 13'],reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(75000);await setup(page);await page.goto('http://127.0.0.1:4177/');await page.locator('#reviews').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelectorAll('.review-card').length===8);
 await page.locator('.review-reply').first().click();await page.locator('#review-name').fill('Юрій');await page.locator('#review-text').fill('Питання без реєстрації, українською <img src=x onerror=alert(1)>');await page.locator('.site-header [data-language="ru"]').click();
 assert.equal(await page.locator('#review-name').inputValue(),'Юрій');assert((await page.locator('#review-text').inputValue()).includes('<img'));assert(await page.locator('.review-reply-target').isVisible());
 mode='unconfirmed';await page.locator('.reviews-form [type="submit"]').click();await page.waitForFunction(()=>!document.querySelector('.reviews-form [type=submit]').disabled);assert(!(await page.locator('.reviews-form-status').textContent()).includes('Спасибо'));assert((await page.locator('#review-text').inputValue()).includes('Питання'));
 mode='ok';await page.locator('.reviews-form [type="submit"]').click();await page.waitForFunction(()=>document.querySelector('.reviews-form-status').classList.contains('is-success'));assert.equal(await page.locator('.reviews-form-status').textContent(),'Спасибо! Твой комментарий будет опубликован после модерации');assert.equal(submissions.length,2);assert.equal(submissions[0].requestId,submissions[1].requestId);assert.equal(submissions[0].parentId,submissions[1].parentId);assert.equal(await page.locator('#review-text').inputValue(),'');assert.equal(await page.locator('.review-card').count(),8,'Pending submission leaked into public list');
 dataset=demo;await page.locator('.reviews-refresh').click();await page.waitForFunction(()=>document.querySelector('.review-source')?.textContent==='Демонстрационный диалог');assert(await page.locator('.reviews-more').isVisible());const n=await page.locator('.review-card').count();await page.locator('.reviews-more').click();await page.waitForFunction(previous=>document.querySelectorAll('.review-card').length>previous,n);
 const raw={id:'xss_test_001',rootId:'xss_test_001',parentId:'',created:new Date().toISOString(),name:'<svg onload=alert(1)>',text:'<img src=x onerror=alert(1)>',official:false,source:'REAL'};dataset=[raw];await page.locator('.reviews-refresh').click();await page.waitForFunction(()=>document.querySelector('.review-text')?.textContent.includes('<img'));assert.equal(await page.locator('.review-card img,.review-card svg').count(),0);assert.equal(await page.locator('.review-official').count(),0);
 await context.close();assert.deepEqual(errors,[]);await browser.close();fs.writeFileSync('preview/reviews-ui-tests.json',JSON.stringify({layouts:results,tests:['lazy initial load','both languages','draft and parent survive language switch','confirmed-save-only success','idempotent retry request','PENDING not rendered','nested official replies','demo labels and pagination','XSS text-only render','features and unchanged order/FAQ/search'],errors},null,2));console.log(JSON.stringify({layouts:results.length,submissions:submissions.length,passed:true,errors},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
