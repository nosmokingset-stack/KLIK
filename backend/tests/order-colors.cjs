const fs=require('fs');
const fixture=fs.readFileSync('backend/tests/orders-admin.cjs','utf8').split('const token=context.koBootstrap()')[0];
new Function('require',fixture+String.raw`
const token=context.koBootstrap().csrf,call=(action,p={})=>context.koAdminAction({action,...p,csrf:token});
let item=call('get',{number:'KLIK000001'});assert.deepEqual({...item.prices},{one:199,two:299});
call('baseline',{yellow:100,blue:100,revision:call('products').revision});
const originalOther=context.koRows_(book).filter(r=>r.number!==item.number).map(r=>r.revision);
function save(quantity,colors,status='Нове'){
 const values={...item,quantity,color1:colors[0],color2:colors[1]||'Жовтий',amount:item.amount,status,autoTrack:false};
 item=call('save',{number:item.number,revision:item.revision,values});
 assert.equal(item.quantity,quantity);assert.deepEqual([...item.colors],colors);assert.equal(sheets['Замовлення'].rows[1][13],quantity===2?colors[1]:'');
 const rows=context.koRows_(book),stock=context.koInventory_(rows,context.koSettings_(book)),statistics=context.koStatistics_(rows,{});
 for(const [key,color] of [['yellow','Жовтий'],['blue','Синій']]){
  const reserved=rows.filter(r=>!['Отримано','Скасовано','Повернення'].includes(r.status)).flatMap(r=>r.colors).filter(c=>c===color).length;
  const sold=rows.filter(r=>r.status==='Отримано').flatMap(r=>r.colors).filter(c=>c===color).length;
  assert.equal(stock[key].reserved,reserved);assert.equal(stock[key].sold,sold);assert.equal(stock[key].available,stock[key].made-reserved-sold);
  assert.equal(statistics[key],sold);
 }
 assert.equal(JSON.stringify(rows.filter(r=>r.number!==item.number).map(r=>r.revision)),JSON.stringify(originalOther));
}
for(const colors of [['Жовтий','Жовтий'],['Синій','Синій'],['Жовтий','Синій'],['Синій','Жовтий']]){save(2,colors);assert.equal(item.amount,299);for(const status of ['Отримано','Повернення','Скасовано','Нове'])save(2,colors,status);save(1,[colors[0]]);assert.equal(item.amount,199);}
const snapshot=item.revision;assert.throws(()=>call('save',{number:item.number,revision:item.revision,values:{...item,quantity:2,color1:'Жовтий',color2:'',amount:299}}),/invalid/);assert.equal(call('get',{number:item.number}).revision,snapshot);
console.log('PASS: single and all pair colors; required second color; clear on pair-to-single; current package prices; reserve, sale, cancellation and return balance; other records unchanged.');
`)(require);
