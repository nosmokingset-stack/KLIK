/* Deterministic origin-boundary checks. Cloud tests are documented separately. */
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const {chromium}=require('C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/playwright');
const norm=s=>s.replace(/\r\n/g,'\n');
for(const file of ['body.html','site.js','site.css','styles-v1.2.css','styles-v1.3.css','styles-v1.4.css','styles-v1.5.css','styles-directory.css','styles-design.css','styles-reviews.css','directory-search.js','legal.html'])assert.equal(norm(fs.readFileSync(file,'utf8')),norm(cp.execFileSync('git',['show','0d196e5:'+file],{encoding:'utf8'})),file+' changed');
const html=fs.readFileSync('klik-preview.html','utf8');assert(html.includes('rel="canonical" href="https://www.klik.kh.ua/"'));assert(html.includes('property="og:url" content="https://www.klik.kh.ua/"'));
const city={ref:'e71f8842-4b33-11e4-ab6d-005056801329',label:'м. Харків, Харківська обл.'};
const point={ref:'169227f4-e1c2-11e3-8c4a-0050568002cf',name:'Відділення №1: тестова адреса',nameRu:'Отделение №1: тестовый адрес',address:'Тестова адреса',kind:'branch',number:'1'};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),report=[],errors=[];
 for(const [origin,width,lang,accepted] of [['https://www.klik.kh.ua',1440,'uk',true],['https://www.klik.kh.ua',390,'ru',true],['https://klik.kh.ua',1440,'ru',true],['https://klik.kh.ua',390,'uk',true],['https://www.klik.kh.ua.attacker.example',1440,'uk',false],['https://attacker.example',390,'ru',false]]){
  const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});let posts=0,resolvePost;const postSeen=new Promise(resolve=>{resolvePost=resolve;});
  page.on('pageerror',e=>errors.push(e.message));await page.route(origin+'/',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.route('https://script.google.com/macros/s/**',async r=>{
   const request=r.request(),url=new URL(request.url());
   if(request.method()==='POST'){posts++;const p=new URLSearchParams(request.postData());assert.equal(p.get('origin'),origin);resolvePost();await r.fulfill({contentType:'text/html',body:'<!doctype html><title>Mock order transport</title>'});return;}
   const action=url.searchParams.get('action');let data;
   if(action==='config')data={ok:true,enabled:true,yellow:true,blue:true,one:199,two:299,legal:'1.5-draft'};
   else if(action==='cities')data={ok:true,items:[city],features:{pointSearch:true}};
   else if(action==='pointsSearch'||action==='points')data={ok:true,items:[point],more:false};
   else data={ok:true,items:[],total:0,next:null};
   await r.fulfill({contentType:'application/javascript',body:url.searchParams.get('callback')+'('+JSON.stringify(data)+')'});
  });
  await page.goto(origin+'/');await page.locator('.site-header [data-language="'+lang+'"]').click();await page.waitForFunction(()=>window.klikPublicConfig);
  await page.locator('[data-order-quantity="1"]').first().click();await page.locator('#customer-name').fill('Тест Домен');await page.locator('#customer-phone').fill('669479384');await page.locator('#customer-city').fill('Харків');await page.locator('#city-options [role=option]').first().click();await page.locator('#branch-options [role=option]').first().click();await page.locator('#order-consent').check();await page.locator('.order-submit').click();
  if(accepted){await Promise.race([postSeen,new Promise((_,reject)=>setTimeout(()=>reject(Error('POST not sent')),10000))]);assert.equal(posts,1);assert(!(await page.locator('#order-submit-status').innerText()).includes('лише на сайті'));}
  else{await page.waitForFunction(()=>document.querySelector('#order-submit-status').textContent.includes('KLIK.'));assert.equal(posts,0);assert.equal(await page.locator('.order-success').count(),0);}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);report.push({origin,width,lang,accepted,posts});await page.close();
 }
 assert.deepEqual(errors,[]);await browser.close();fs.writeFileSync('preview/domain-ui-tests.json',JSON.stringify({report,errors,transport:'Controlled API; real cloud order tested separately'},null,2));console.log(JSON.stringify({passed:true,layouts:report.length,errors}));
})().catch(e=>{console.error(e);process.exit(1)});
