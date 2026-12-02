const fs=require('fs');
const fixture=fs.readFileSync('backend/tests/orders-admin.cjs','utf8').split('const token=context.koBootstrap()')[0];
new Function('require',fixture+String.raw`
props.KA_BACKUP_ORDERS='backup';props.KA_BACKUP_REVIEWS='backup';props.KA_ADMIN_URL='https://script.google.com/macros/s/unified/exec';props.KA_BRIDGE_SECRET='test-only';
context.Utilities.computeHmacSha256Signature=(s,key)=>crypto.createHmac('sha256',key).update(s).digest();
context.CacheService.getScriptCache=()=>({get:k=>cache.get(k)||null,put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)});
const mail=[];context.MailApp={sendEmail:p=>mail.push(p)};context.UrlFetchApp={fetch:()=>{throw Error('unexpected_reverse_fetch');}};
for(const file of ['AdminAccess.gs','AdminCenter.gs','AdminNotifications.gs'])vm.runInContext(fs.readFileSync('backend/apps-script/'+file,'utf8'),context);context.kaInstall_();
const item={id:'technical-comment-001',parentId:'',name:'Технический тест',text:'Проверка единого адреса.',created:new Date().toISOString()};
const send=x=>context.kaReviewNoticeReceive_(context.kaSigned_('review-notice',{id:x.id,item:x}));
assert(send(item).ok);assert.equal(mail.length,2);assert.deepEqual(mail.map(m=>m.to).sort(),['igoryarmack@gmail.com','nosmokingset@gmail.com']);
for(const m of mail){assert(m.body.includes('https://script.google.com/macros/s/unified/exec?admin=1&comment='+item.id));assert(m.htmlBody.includes('/exec?admin=1&amp;comment='+item.id));assert(m.htmlBody.includes('Открыть комментарий'));}
send(item);assert.equal(mail.length,2);assert.throws(()=>context.kaReviewNoticeReceive_({body:'{}',signature:'forged'}),/access_denied/);
assert.throws(()=>context.kaReviewNoticeReceive_(context.kaSigned_('review-notice',{id:item.id,item:{...item,id:'another-id'}})),/invalid/);
const before=context.kaEmployee_('igoryarmack@gmail.com');context.kaStaffSave_(context.kaEmployee_('nosmokingset@gmail.com'),{...before,active:false});send({...item,id:'technical-comment-002'});assert.equal(mail.length,3);assert.equal(mail.at(-1).to,'nosmokingset@gmail.com');
send({...item,id:'technical-reply-001',parentId:item.id});assert.equal(mail.length,3);
assert.equal(context.kaPanelLink_('orders','KLIK000007'),'https://script.google.com/macros/s/unified/exec?admin=1&order=KLIK000007');
const base=props.KA_ADMIN_URL;for(const bad of ['https://evil.example/exec','https://script.google.com/macros/u/1/s/id/exec',base+'?authuser=0',base.replace('/exec','/dev')]){props.KA_ADMIN_URL=bad;assert.throws(()=>context.kaPanelLink_('comments',item.id),/admin_link_not_configured/);}props.KA_ADMIN_URL=base;
context.HtmlService={createHtmlOutput:s=>s};props.REVIEWS_SPREADSHEET_ID='reviews';vm.runInContext(fs.readFileSync('backend/reviews/Code.gs','utf8'),context);vm.runInContext(fs.readFileSync('backend/reviews/Admin.gs','utf8'),context);
const redirect=context.krAdminPage_({comment:item.id});assert(redirect.includes('/exec?admin=1&amp;comment='+item.id));assert(!context.krAdminPage_({comment:'"><script>bad'}).includes('bad'));
console.log('PASS: signed comment snapshot delivers to both authorized recipients without reverse callbacks; HTML/plaintext deep links; per-event deduplication; disabled recipient and reply preferences; canonical URL validation; safe legacy redirect. No real email sent.');
`)(require);
