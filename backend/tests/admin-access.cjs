const fs=require('fs');
// Reuse the existing isolated Sheets/Orders service fixture; never contacts Google or sends mail.
const fixture=fs.readFileSync('backend/tests/orders-admin.cjs','utf8').split('const token=context.koBootstrap()')[0];
const checks=String.raw`
props.KA_BACKUP_ORDERS='verified-orders-copy';props.KA_BACKUP_REVIEWS='verified-reviews-copy';props.KA_ADMIN_URL='https://script.google.com/macros/s/test/exec';props.KA_IDENTITY_URL='https://script.google.com/macros/s/identity/exec';props.KA_IDENTITY_SECRET='identity-secret';props.KA_BRIDGE_SECRET='reviews-secret';
context.CacheService.getScriptCache=()=>({get:k=>cache.get(k)||null,put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)});
context.Utilities.computeHmacSha256Signature=(s,key)=>crypto.createHmac('sha256',key).update(s).digest();
const mail=[];context.MailApp={sendEmail:p=>mail.push(p)};
for(const name of ['AdminAccess.gs','AdminCenter.gs','AdminNotifications.gs'])vm.runInContext(fs.readFileSync('backend/apps-script/'+name,'utf8'),context,{filename:name});
context.kaInstall_();assert.equal(context.kaEmployees_().length,2);assert.equal(mail.length,0);
const owner=context.kaNewSession_('nosmokingset@gmail.com'),admin=context.kaNewSession_('igoryarmack@gmail.com');
const call=(who,area,p={})=>context.kaAction({session:who.session,csrf:who.csrf,area,...p});
assert.equal(call(owner,'session').role,'owner');assert.equal(call(admin,'session').links.sheets,'');
props.KA_QA_ORDERS_BOOK='isolated-qa';
assert.throws(()=>call(admin,'session',{qa:true}),/owner_only/);
assert.equal(call(owner,'session',{qa:true}).qa,true);
assert.equal(call(owner,'session').qa,false);
assert.throws(()=>call(owner,'orders',{qa:true,action:'unknown'}),/invalid_action/);
assert.equal(call(owner,'session').qa,false);
assert.throws(()=>context.kaAction({area:'orders',action:'list',email:'nosmokingset@gmail.com'}),/session_expired/);
assert.throws(()=>context.kaNewSession_('unknown@gmail.com'),/access_denied/);
assert.throws(()=>call({...admin,csrf:'0'.repeat(64)},'orders',{action:'list'}),/session_expired/);
const add=(email,role,who=owner,extra={})=>call(who,'staff',{action:'save',values:{email,name:'Тест сотрудник',role,active:true,removed:false,overrides:{},notify:{orders:true,comments:true,replies:true},...extra}});
add('manager@gmail.com','orders');add('moderator@gmail.com','moderator');add('combined@gmail.com','combined');
assert.equal(mail.length,3);assert(mail.every(m=>m.htmlBody.includes('Войти в KLIK Admin')));
const manager=context.kaNewSession_('manager@gmail.com'),moderator=context.kaNewSession_('moderator@gmail.com');
assert.throws(()=>call(manager,'orders',{action:'stats'}),/forbidden/);assert.throws(()=>call(manager,'orders',{action:'productsSave'}),/forbidden/);assert.throws(()=>call(manager,'staff',{action:'list'}),/forbidden/);
assert.throws(()=>call(moderator,'orders',{action:'list'}),/forbidden/);assert.throws(()=>call(moderator,'orders',{action:'get',number:'KLIK000001'}),/forbidden/);assert.throws(()=>call(moderator,'orders',{action:'products'}),/forbidden/);
assert.equal(call(manager,'orders',{action:'list'}).items.length,4);assert.equal(call(manager,'orders',{action:'products'}).notify,undefined);
assert.throws(()=>add('newadmin@gmail.com','admin',admin),/owner_only/);
assert.throws(()=>add('igoryarmack@gmail.com','orders',admin),/self_change_forbidden/);
assert.throws(()=>add('nosmokingset@gmail.com','orders'),/owner_immutable/);
assert.throws(()=>add('escalate@gmail.com','orders',admin,{overrides:{staff:true}}),/owner_only/);
add('ordinary@gmail.com','orders',admin);assert(context.kaEmployee_('ordinary@gmail.com').active);
const before=context.kaEmployee_('manager@gmail.com');add('manager@gmail.com','orders',owner,{revision:before.revision,active:false});
for(const area of ['session','dashboard','orders','notifications','staff','history','comments'])assert.throws(()=>call(manager,area,{action:'list'}),/access_denied/);
const off=context.kaEmployees_().find(p=>p.email==='manager@gmail.com');add('manager@gmail.com','orders',owner,{revision:off.revision,active:true});assert.equal(call(manager,'session').email,'manager@gmail.com');
let mod=context.kaEmployee_('moderator@gmail.com');add('moderator@gmail.com','moderator',owner,{revision:mod.revision,removed:true});assert.throws(()=>call(moderator,'session'),/access_denied/);
const restored=context.kaEmployees_().find(p=>p.email==='moderator@gmail.com');add('moderator@gmail.com','moderator',owner,{revision:restored.revision,removed:false});
// Issued login states require both the server-signed identity proof and client-only verifier.
const verifier='a'.repeat(64),login=context.kaLoginStart({verifier});assert(context.kaLoginPoll({challenge:login.challenge,verifier}).pending);
assert.throws(()=>context.kaLoginPoll({challenge:login.challenge,verifier:'b'.repeat(64)}),/login_expired/);
function proof(email,challenge=login.challenge){const body=JSON.stringify({purpose:'identity',data:{email,challenge},at:Date.now(),nonce:crypto.randomBytes(32).toString('hex')});return {body,signature:crypto.createHmac('sha256',props.KA_IDENTITY_SECRET).update(body).digest('base64url')};}
assert.throws(()=>context.kaIdentityReceive_({body:'{}',signature:'forged'}),/access_denied/);
const signed=proof('igoryarmack@gmail.com');assert(context.kaIdentityReceive_(signed).ok);assert.throws(()=>context.kaIdentityReceive_(signed),/replay/);assert.equal(context.kaLoginPoll({challenge:login.challenge,verifier}).email,'igoryarmack@gmail.com');assert.throws(()=>context.kaLoginPoll({challenge:login.challenge,verifier}),/login_expired/);
const stale=proof('igoryarmack@gmail.com');const bad=JSON.parse(stale.body);bad.at-=120000;stale.body=JSON.stringify(bad);stale.signature=crypto.createHmac('sha256',props.KA_IDENTITY_SECRET).update(stale.body).digest('base64url');assert.throws(()=>context.kaIdentityReceive_(stale),/access_denied/);
// Each notification recipient is checked again at delivery; claims survive repeated event delivery.
mail.length=0;context.kaNotifyOrder_('KLIK900001',order(900001,'Нове','Жовтий'));const delivered=mail.map(m=>m.to);assert(!delivered.includes('moderator@gmail.com'));assert(delivered.includes('nosmokingset@gmail.com'));assert(delivered.includes('igoryarmack@gmail.com'));const sent=mail.length;context.kaNotifyOrder_('KLIK900001',order(900001,'Нове','Жовтий'));assert.equal(mail.length,sent);
let person=context.kaEmployee_('combined@gmail.com');add('combined@gmail.com','combined',owner,{revision:person.revision,active:false});mail.length=0;context.kaNotifyOrder_('KLIK900002',order(900002,'Нове','Жовтий'));assert(!mail.some(m=>m.to==='combined@gmail.com'));
assert.throws(()=>call(admin,'history',{action:'delete'}),/invalid_action/);
const history=call(owner,'history',{q:'manager@gmail.com'});assert(history.some(x=>x.action==='STAFF_UPDATE'));assert(history.some(x=>x.action==='LOGIN'));
// A user's identity cannot be injected into the existing legacy RPC surface.
actor='outsider@gmail.com';assert.throws(()=>context.koAdminAction({action:'list',email:'nosmokingset@gmail.com',csrf:owner.csrf}),/owner_only/);
actor='nosmokingset@gmail.com';assert.throws(()=>context.kaOwnerBootstrap(),/owner_login_disabled/);props.KA_OWNER_ONLY='1';assert.equal(context.kaOwnerBootstrap().email,'nosmokingset@gmail.com');assert.throws(()=>call(admin,'session'),/access_denied/);assert.throws(()=>context.kaNewSession_('igoryarmack@gmail.com'),/access_denied/);mail.length=0;context.kaNotifyOrder_('KLIK900003',order(900003,'Нове','Жовтий'));assert.deepEqual(mail.map(m=>m.to),['nosmokingset@gmail.com']);actor='igoryarmack@gmail.com';assert.throws(()=>context.kaOwnerBootstrap(),/owner_only/);props.KA_OWNER_ONLY='0';assert.equal(call(admin,'session').email,'igoryarmack@gmail.com');
console.log('PASS: temporary owner-only Google bootstrap, existing employee session revocation and mail suppression, reversible role preservation; roles, owner immutability, self-escalation, inactive-session rejection, CSRF, login challenge/verifier/HMAC/replay, per-recipient notification deduplication and revocation, audit access, unchanged Orders services');
`;
new Function('require',fixture+checks)(require);
