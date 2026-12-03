const fs=require('fs');
const fixture=fs.readFileSync('backend/tests/orders-admin.cjs','utf8').split('const token=context.koBootstrap()')[0];
new Function('require',fixture+String.raw`
const token=context.koBootstrap().csrf,call=(action,p={})=>context.koAdminAction({action,...p,csrf:token});
// Google Sheets consumes a leading apostrophe when accepting literal text.
// The response revision must describe the stored row, not the write payload.
for(const sheet of Object.values(sheets)){const range=sheet.getRange.bind(sheet);sheet.getRange=(...args)=>{const r=range(...args),write=r.setValues;r.setValues=values=>write.call(r,values.map(row=>row.map(v=>typeof v==='string'?v.replace(/^'/,''):v)));return r;};}
// A legacy delivery record must not prevent an unrelated status change.
sheets['Замовлення'].rows[1][9]='';let item=call('get',{number:'KLIK000001'});
const originalOther=JSON.stringify(context.koRows_(book).filter(r=>r.number!==item.number).map(r=>r.raw));
function status(next,extra={}){item=call('status',{number:item.number,revision:item.revision,status:next,...extra});assert.equal(call('get',{number:item.number}).status,next);assert.equal(item.revision,call('get',{number:item.number}).revision);assert.equal(item.delivery.auto,false);}
const initialBalance=JSON.stringify(call('products').inventory);call('archive',{number:item.number,revision:item.revision,confirm:true});item=call('get',{number:item.number});assert.equal(JSON.stringify(call('products').inventory),initialBalance);call('restore',{number:item.number,revision:item.revision,confirm:true});item=call('get',{number:item.number});status('Підтверджено');assert.equal(call('list',{category:'confirmed'}).items.length,1);
status('Готове до відправки');const revision=item.revision;
assert.throws(()=>call('status',{number:item.number,revision:item.revision,status:'Відправлено',ttn:'bad'}),/invalid_ttn/);assert.equal(call('get',{number:item.number}).revision,revision);
status('Відправлено',{ttn:'20450000000000'});assert(item.sent);status('Отримано');assert(item.received);
const stats=JSON.stringify(call('stats')),balance=JSON.stringify(call('products').inventory);
call('archive',{number:item.number,revision:item.revision,confirm:true});assert.equal(call('get',{number:item.number}).archived,true);assert.equal(JSON.stringify(call('stats')),stats);assert.equal(JSON.stringify(call('products').inventory),balance);
assert.equal(call('list',{archived:true}).counts.archive,1);assert.equal(call('list',{archived:true}).counts.all,3);
item=call('get',{number:item.number});call('restore',{number:item.number,revision:item.revision,confirm:true});item=call('get',{number:item.number});assert.equal(item.status,'Отримано');assert.throws(()=>status('Скасовано'),/use_return/);status('Повернення');assert.equal(call('stats').actual,0);
// Active orders may be archived without cancellation or releasing reservations.
const reserved=JSON.stringify(call('products').inventory);call('archive',{number:item.number,revision:item.revision,confirm:true});assert.equal(call('get',{number:item.number}).status,'Повернення');assert.equal(JSON.stringify(call('products').inventory),reserved);
assert.equal(JSON.stringify(context.koRows_(book).filter(r=>r.number!==item.number).map(r=>r.raw)),originalOther);
assert.throws(()=>call('status',{number:item.number,revision:item.revision,status:'Unknown'}),/restore_first/);
console.log('PASS: status workflow, legacy delivery preservation, TTN validation, manual tracking off, archive/restore preserve status, sales and stock; independent active/archive counts; other orders untouched.');
`)(require);
