// This endpoint only serves public carrier directory data. It never opens the order sheet.
function refOK_(v){return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v||'');}
function directoryCache_(key,load){
  const c=CacheService.getScriptCache(),prefix='ua4:',cached=c.get(prefix+key);
  if(cached!==null)return JSON.parse(cached);
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(12000))throw Error('busy');
  try{
    const prior=c.get(prefix+key);if(prior!==null)return JSON.parse(prior);
    const now=Date.now(),bucket=String(Math.floor(now/60000)),calls=Number(c.get(prefix+bucket)||0);
    if(calls>=24)throw Error('busy');
    c.put(prefix+bucket,String(calls+1),120);
    npNextCallMs_=Math.max(npNextCallMs_,Number(c.get(prefix+'next')||0));
    try{
      const value=load(), json=JSON.stringify(value);
      if(Utilities.newBlob(json).getBytes().length<98000)c.put(prefix+key,json,600);
      return value;
    }finally{c.put(prefix+'next',String(npNextCallMs_),300);}
  }finally{lock.releaseLock();}
}
function cityLookup_(raw){
  const q=String(raw||'').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
  if(q.length<3||q.length>60||!/^[\p{L}\p{M} '\u2019\u02bc.\-]+$/u.test(q))return [];
  const result=directoryCache_('s:'+q,()=>{
    const d=directoryRequest_('searchSettlements',{CityName:q,Limit:'30'}).data;
    return (d[0] && Array.isArray(d[0].Addresses)?d[0].Addresses:[]).filter(c=>refOK_(c.Ref)&&c.Present)
      .map(c=>({ref:c.Ref,label:c.Present}));
  });
  const c=CacheService.getScriptCache();
  for(const item of result)c.put('ua4:valid:'+item.ref,item.label,600);
  return result;
}
function cityPage_(ref,p){
  if(!refOK_(ref)||!Number.isInteger(p)||p<1||p>200)throw Error('invalid');
  const c=CacheService.getScriptCache();
  if(!c.get('ua4:valid:'+ref) || p>1 && !c.get('ua4:page:'+ref+':'+p))throw Error('expired');
  const result=directoryCache_('w:'+ref+':'+p,()=>{
    const r=directoryRequest_('getWarehouses',{SettlementRef:ref,Page:String(p),Limit:'200'});
    const total=Number(r.info && r.info.totalCount);
    return {items:mapPoints_(r.data),
      more:r.data.length>0&&(total>0?p*200<total:r.data.length>=200)};
  });
  if(result.more)c.put('ua4:page:'+ref+':'+(p+1),'1',600);
  return result;
}
function mapPoints_(rows,includeAliases){
  return rows.filter(w=>refOK_(w.Ref)&&w.Description&&(!w.WarehouseStatus||String(w.WarehouseStatus).toLowerCase()==='working'))
    .map(w=>{
      const name=String(w.Description),heading=name.split(':')[0].trim();
      const kind=/^(?:поштомат|почтомат|постамат)(?:\s|№|:|$)/i.test(heading)?'locker':
        /^(?:(?:поштове|вантажне)\s+)?відділення(?:\s|№|:|$)/i.test(heading)?'branch':null;
      const category=String(w.CategoryOfWarehouse||'').toLowerCase();
      if(!kind||category&&kind==='branch'&&category!=='branch'||category&&kind==='locker'&&!/postomat|poshtomat|postmachine/.test(category))return null;
      const point={ref:w.Ref,number:String(w.Number||''),name,address:w.ShortAddress||w.SettlementStreetDescription||name,kind};
      return includeAliases?Object.assign(point,{nameRu:String(w.DescriptionRu||''),addressRu:String(w.ShortAddressRu||'')}):point;
    }).filter(Boolean);
}
// Targeted lookup: one small carrier request rather than every page of a large city.
// Legacy paged clients and private order verification keep their existing contract.
function pointSearch_(ref,raw){
  const q=String(raw||'').normalize('NFC').trim().replace(/\s+/g,' ');
  if(!refOK_(ref)||q.length>80||/[\u0000-\u001f]/.test(q))throw Error('invalid');
  if(!CacheService.getScriptCache().get('ua4:valid:'+ref))throw Error('expired');
  return directoryCache_('search1:'+ref+':'+q.toLowerCase(),()=>{
    const fields={SettlementRef:ref,Page:'1',Limit:'50'};
    const number=q.match(/^(?:№\s*)?(\d+)$/);
    if(q)fields.FindByString=number?number[1]:q;
    const response=directoryRequest_('getWarehouses',fields);
    return {items:mapPoints_(response.data,true),more:Number(response.info&&response.info.totalCount)>50};
  });
}
// Read-only owner diagnostic: public directory data only; no sheets, orders or email.
function testPointSearchReadOnly(){
  const cityTests=[];
  for(const query of ['Івано-Франківськ','Івано-Франківськ','Харьков','Львов']){
    const key='ua4:s:'+query.toLowerCase(),cached=CacheService.getScriptCache().get(key)!==null,start=Date.now(),items=cityLookup_(query);
    cityTests.push({query,serverCacheBefore:cached,ms:Date.now()-start,count:items.length});
  }
  const choices=cityLookup_('Харків'),city=choices.find(item=>/^м\.\s*Харків[,\s(]/.test(item.label));
  if(!city)throw Error('city_not_found');
  const result={scope:'KLIK carrier lookup only',city:city.label,cityLookups:cityTests,lookups:[]};
  for(const query of ['1','1','Польова','Полевая','Поштомат']){
    const key='ua4:search1:'+city.ref+':'+query.toLowerCase();
    const cached=CacheService.getScriptCache().get(key)!==null,start=Date.now(),response=pointSearch_(city.ref,query);
    result.lookups.push({query,serverCacheBefore:cached,ms:Date.now()-start,count:response.items.length,
      branches:response.items.filter(item=>item.kind==='branch').length,lockers:response.items.filter(item=>item.kind==='locker').length});
  }
  console.log(JSON.stringify(result));return result;
}
function verifiedPoint_(settlementRef,pointRef){
  if(!refOK_(settlementRef)||!refOK_(pointRef))throw Error('invalid_point');
  return directoryCache_('verify:'+settlementRef+':'+pointRef,()=>{
    const r=directoryRequest_('getWarehouses',{SettlementRef:settlementRef,Ref:pointRef,Page:'1',Limit:'10'});
    const points=mapPoints_(r.data).filter(x=>x.ref.toLowerCase()===pointRef.toLowerCase());
    if(points.length!==1)throw Error('invalid_point');
    return points[0];
  });
}
function doGet(e){
  const p=e&&e.parameter||{};let body;
  if(p.admin==='1')return typeof kaPage_==='function'&&PropertiesService.getScriptProperties().getProperty('KA_ENABLED')==='1'?kaPage_(p):koPage_(p);
  try{
    if(p.action==='health')body={ok:true,scope:'UA',features:{pointSearch:true}};
    else if(p.action==='cities')body={ok:true,items:cityLookup_(p.q),features:{pointSearch:true}};
    else if(p.action==='points')body=Object.assign({ok:true},cityPage_(p.city,Number(p.page||1)));
    else if(p.action==='pointsSearch')body=Object.assign({ok:true},pointSearch_(p.city,p.q));
    else if(p.action==='config'){
      const props=PropertiesService.getScriptProperties(),qa=p.qaPrices==='1',id=props.getProperty(qa?'KA_QA_ORDERS_BOOK':'SPREADSHEET_ID');if(!id)throw Error('not_configured');
      const book=SpreadsheetApp.openById(id),cfg=koPublicSettings_(book,orderSettings_(book));if(qa)cfg.enabled=false;
      body={ok:true,one:cfg.one,two:cfg.two,yellow:cfg.yellow,blue:cfg.blue,enabled:cfg.enabled,legal:cfg.legal};
    }
    else body={ok:false,error:'unknown_action'};
  }catch(_){body={ok:false,error:'directory_unavailable'};}
  const json=JSON.stringify(body);
  if(/^(klikDirectory_[a-f0-9]{32})$/.test(p.callback||''))return ContentService.createTextOutput(p.callback+'('+json+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function testDirectoryOwner_(){
  const ui=SpreadsheetApp.getUi(),book=SpreadsheetApp.getActiveSpreadsheet();
  if(!book || book.getId()!==PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'))throw Error('Не та таблиця.');
  const log=book.getSheetByName('Журнал');
  try{
    const choices=cityLookup_('Харків');
    const city=choices.find(c=>/^(?:м\.\s*)?Харків(?:\s*\(|\s*,)/i.test(c.label)&&/Харківськ/i.test(c.label));
    if(!city)throw Error('kharkiv_not_found');
    let page=1,branches=0,lockers=0,more=true;
    while(more && page<=12){
      const r=cityPage_(city.ref,page++);
      branches+=r.items.filter(x=>x.kind==='branch').length;
      lockers+=r.items.filter(x=>x.kind==='locker').length;
      more=r.more;
    }
    if(more || !branches || !lockers)throw Error('incomplete_or_missing_types');
    log.appendRow([new Date(),'Тест довідника','Інформація','','Населений пункт, відділення, поштомати','PASS branches='+branches+' lockers='+lockers]);
    ui.alert('Перевірку завершено: відділень '+branches+', поштоматів '+lockers+'.');
  }catch(e){
    const safe=/^(kharkiv_not_found|incomplete_or_missing_types)$/.test(e.message)?e.message:(e.npReason||'service_error');
    log.appendRow([new Date(),'Тест довідника','Помилка','','Перевірку не завершено','NP:test '+safe]);
    ui.alert('Перевірку не завершено. Код: '+safe);
  }
}
