const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
let now=Date.now(),failMail=false;const sent=[],props={REVIEWS_SPREADSHEET_ID:'reviews-only',OWNER_EMAIL:'owner@example.test',CHALLENGE_SECRET:'private-test-secret',PUBLIC_REVISION:'0'},cache=new Map();
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
class Sheet{
 constructor(name,rows=[]){this.name=name;this.rows=rows;}
 getName(){return this.name;}getLastRow(){return this.rows.length;}appendRow(r){this.rows.push(r.slice());return this;}deleteRow(n){this.rows.splice(n-1,1);}
 getRange(row,col,height=1,width=1){const self=this;return {getValues(){return Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>(self.rows[row+y-1]||[])[col+x-1]??''));},setValue(v){return this.setValues([[v]]);},setValues(rows){rows.forEach((r,y)=>r.forEach((v,x)=>{self.rows[row+y-1]??=[];self.rows[row+y-1][col+x-1]=v;}));return this;},clearContent(){return this.setValue('');},getSheet(){return self;},getRow(){return row;},getLastRow(){return row+height-1;},getColumn(){return col;},getLastColumn(){return col+width-1;}};}
}
const sheets=Object.fromEntries(['Comments','Prepared QA','Demo'].map(n=>[n,new Sheet(n,[Array(19).fill('header')])]));
sheets.Settings=new Sheet('Settings',[['Setting','Value'],['ACCEPT_COMMENTS','TRUE'],['NOTIFY_EMAIL','moderator@example.test'],['SHOW_PREPARED','TRUE'],['SHOW_DEMO','FALSE']]);sheets.Audit=new Sheet('Audit',[['headers']]);
let selection;
const book={getSheetByName:n=>sheets[n],getId:()=> 'reviews-only',getUrl:()=> 'https://docs.google.com/spreadsheets/d/reviews-only/edit',getActiveRange:()=>selection};
const context=vm.createContext({Date:Clock,console,JSON,Math,Error,Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()],base64EncodeWebSafe:b=>Buffer.from(b).toString('base64url'),computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()],formatDate:d=>d.toISOString()},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=String(v)}})},CacheService:{getScriptCache:()=>({get:k=>{const i=cache.get(k);return i&&i.until>now?i.value:null;},put:(k,v,seconds)=>cache.set(k,{value:v,until:now+seconds*1000})})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},SpreadsheetApp:{openById:id=>{assert.equal(id,'reviews-only');return book},getActiveSpreadsheet:()=>book,flush(){}},Session:{getActiveUser:()=>({getEmail:()=> 'owner@example.test'})},MailApp:{sendEmail:m=>{if(failMail)throw Error('mail quota');sent.push(m)}},ContentService:{MimeType:{JSON:'JSON',JAVASCRIPT:'JS'},createTextOutput:s=>({text:s,setMimeType(){return this}})},HtmlService:{XFrameOptionsMode:{ALLOWALL:'ALL'},createHtmlOutput:s=>({html:s,setXFrameOptionsMode(){return this}})}});
vm.runInContext(fs.readFileSync('backend/reviews/Code.gs','utf8'),context);
const c=context;
sheets.Settings.rows[1][1]=true;assert.equal(c.krSettings_(book).ACCEPT_COMMENTS,'TRUE');sheets.Settings.rows[1][1]='TRUE';
function payload(name='Ірина',text='Дуже зручно набирати воду.',parentId='',visitorId=crypto.randomBytes(16).toString('hex')){const p={name,text,parentId,visitorId,lang:'uk',requestId:crypto.randomUUID()};p.challenge=c.krChallenge_(p).token;now+=2100;return p;}
function select(id){const sh=Object.values(sheets).find(s=>s.rows.some(r=>r[0]===id)),idx=sh.rows.findIndex(r=>r[0]===id);selection=sh.getRange(idx+1,1);return {sh,idx};}
function approve(id){select(id);c.krApprove_();}
function list(){return c.krList_({limit:4});}
const a=payload();a.role='ADMIN';a.status='APPROVED';a.source='PREPARED_QA';let r=c.krSubmit_(a);assert(r.saved&&r.status==='PENDING');const root=r.id;
assert.equal(sheets.Comments.rows[1][10],'VISITOR');assert.equal(sheets.Comments.rows[1][12],'REAL');assert.equal(list().items.length,0);assert.equal(sent.length,1);assert(sent[0].body.includes(a.text));
const duplicate=c.krSubmit_(a);assert(duplicate.duplicate);assert.equal(sheets.Comments.rows.length,2);assert.equal(sent.length,1);
assert.throws(()=>c.krSubmit_({...a,text:'Інший текст'}),/request_conflict/);
approve(root);assert.equal(list().items.length,1);
const selected=select(root);selected.sh.rows[selected.idx][17]='Дякуємо! Якщо маєш питання – напиши.';c.krPublishReplies_();let items=list().items;assert.equal(items.length,2);assert(items.some(x=>x.official&&x.parentId===root));
const reply=payload('Олег','А на опуклій кнопці тримається?',root);const rr=c.krSubmit_(reply);assert.equal(list().items.length,2);approve(rr.id);assert.equal(list().items.length,3);
const nested=c.krSubmit_(payload('Ірина','Можна перевірити сумісність на місці.',rr.id));approve(nested.id);assert.equal(list().items.length,4);
select(root);c.krHide_();assert.equal(list().items.length,0);assert.throws(()=>c.krSubmit_(payload('Інна','Відповідь прихованому коментарю',root)),/parent_unavailable/);approve(root);assert.equal(list().items.length,4);
const html=c.krSubmit_(payload('=IMPORTXML("bad")','<img src=x onerror=alert(1)>'));const row=sheets.Comments.rows.find(x=>x[0]===html.id);assert(row[6].startsWith("'="));assert.equal(row[10],'VISITOR');assert.equal(row[9],'<img src=x onerror=alert(1)>');approve(html.id);assert(list().items.some(x=>x.text.includes('<img')),'Server returns plain strings; renderer must use textContent');
assert.throws(()=>c.krSubmit_(payload('a','short name')),/invalid/);assert.throws(()=>c.krSubmit_(payload('Valid','x'.repeat(3001))),/invalid/);assert.throws(()=>c.krSubmit_({...payload(),website:'spam'}),/invalid/);
const fast=payload();fast.challenge=c.krChallenge_(fast).token;assert.throws(()=>c.krSubmit_(fast),/spam/);
const signed=payload();signed.challenge+='x';assert.throws(()=>c.krSubmit_(signed),/spam/);
const sameText=payload('Ірина','Дуже зручно набирати воду.');assert.throws(()=>c.krSubmit_(sameText),/duplicate/);
now=Math.ceil(now/60000)*60000+1000;
const visitor=crypto.randomBytes(16).toString('hex');c.krSubmit_(payload('Rate','Перший тест ліміту','',visitor));c.krSubmit_(payload('Rate','Другий тест ліміту','',visitor));assert.throws(()=>c.krSubmit_(payload('Rate','Третій тест ліміту','',visitor)),/rate_limited/);
failMail=true;const stored=c.krSubmit_(payload('Mail','Повідомлення з відкладеним листом'));assert(stored.saved);assert.equal(sheets.Comments.rows.find(x=>x[0]===stored.id)[16],'RETRY');failMail=false;c.krRetryNotifications_();assert.equal(sheets.Comments.rows.find(x=>x[0]===stored.id)[16],'SENT');
const edit=select(root),original=edit.sh.rows[edit.idx][9];edit.sh.rows[edit.idx][7]='Уточнений текст';c.krEdit_({source:book,range:edit.sh.getRange(edit.idx+1,8),oldValue:a.text});assert.equal(edit.sh.rows[edit.idx][9],original);assert(list().items.some(x=>x.id===root&&x.text==='Уточнений текст'));
const copy=edit.sh.rows[edit.idx].slice();copy[0]='prepared_question_001';copy[2]=copy[0];copy[12]='PREPARED_QA';sheets['Prepared QA'].appendRow(copy);const demo=copy.slice();demo[0]='demo_question_001';demo[2]=demo[0];demo[12]='DEMO';sheets.Demo.appendRow(demo);c.krInvalidate_();assert(list().items.some(x=>x.source==='PREPARED_QA'));assert(!list().items.some(x=>x.source==='DEMO'));
sheets.Comments.rows.slice(1).filter(r=>r[6]==='Rate'||r[6]==='Mail').forEach(r=>approve(r[0]));
let page=list(),all=[...page.items],pages=1;while(page.next){page=c.krList_({limit:4,cursor:page.next});all.push(...page.items);pages++;}assert.equal(new Set(all.map(x=>x.id)).size,all.length);assert(pages>=2);
select(root);c.krDelete_();assert(!list().items.some(x=>x.id===root||x.rootId===root));assert(sheets.Audit.rows.some(x=>x[2]==='DELETE'));
const json=c.doGet({parameter:{action:'approve',id:root}}).text;assert.equal(JSON.parse(json).ok,false);
assert.equal(c.doGet({parameter:{action:'list',callback:'alert(1)'}}).setMimeType().text.includes('alert(1)'),false);
const publicJson=JSON.stringify(c.krList_({limit:8}));for(const secret of ['private-test-secret','Visitor hash','Content hash','requestId','original_text','notification'])assert(!publicJson.includes(secret));
console.log(JSON.stringify({passed:true,checks:['persisted PENDING','notification','idempotency','role spoofing blocked','pre-moderation','official reply','nested replies','hide subtree','formula escaping','text-only payload','validation','challenge timing/signature','spam limits','mail retry','original edit preserved','separate prepared/demo','pagination','recoverable deletion','no public admin route','JSONP callback validation','no private fields'],pages},null,2));
