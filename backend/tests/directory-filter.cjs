const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const c=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../apps-script/Directory.gs'),'utf8'),c);
const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const result=c.mapPoints_([
 {Ref:id,Description:'Відділення №1',WarehouseStatus:'Working'},
 {Ref:id,Description:'Поштомат №2',CategoryOfWarehouse:'Postomat'},
 {Ref:id,Description:'Пункт приймання',CategoryOfWarehouse:'ParcelShop'},
 {Ref:id,Description:'Поштомат №3',WarehouseStatus:'Closed'},
 {Ref:'invalid',Description:'Відділення'}
]);
assert.deepEqual(Array.from(result,r=>r.kind),['branch','locker']);
console.log('PASS: carrier branch and locker mapping, closed and invalid locations excluded');
// The isolated preview exposes the public price whitelist only, never a caller-selected book.
let opened;
c.PropertiesService={getScriptProperties:()=>({getProperty:key=>({SPREADSHEET_ID:'production',KA_QA_ORDERS_BOOK:'isolated'}[key])})};
c.SpreadsheetApp={openById:id=>(opened=id,{id})};
c.orderSettings_=()=>({one:220,two:330,yellow:true,blue:true,enabled:true,legal:'public',private:'hidden'});
c.koPublicSettings_=(_,cfg)=>cfg;
c.ContentService={MimeType:{JSON:'json',JAVASCRIPT:'js'},createTextOutput:text=>({text,setMimeType(){return this;}})};
let config=JSON.parse(c.doGet({parameter:{action:'config',qaPrices:'1',book:'attacker'}}).text);
assert.equal(opened,'isolated');assert.equal(config.enabled,false);
assert.deepEqual(Object.keys(config).sort(),['blue','enabled','legal','ok','one','two','yellow']);
config=JSON.parse(c.doGet({parameter:{action:'config',book:'isolated'}}).text);
assert.equal(opened,'production');assert.equal(config.enabled,true);
console.log('PASS: public price whitelist, server-selected QA book and disabled QA checkout');
