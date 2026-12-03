/* KLIK Reviews: independent moderated comments store. No order APIs or shared sheets. */
const KR_HEADERS = ['ID','Parent ID','Root ID','Created','Updated','Status','Name','Text','Original name','Original text','Role','Language','Source','Request ID','Content hash','Visitor hash','Notification','Reply draft','Reply language'];
const KR_SHEETS = ['Comments','Prepared QA','Demo'];
const KR_STATUSES = ['PENDING','APPROVED','REJECTED','HIDDEN'];
const KR_ORIGINS = ['https://klickkhua.blogspot.com','https://klik.kh.ua','https://www.klik.kh.ua','http://127.0.0.1:4177','null'];

function krProperties_(){ return PropertiesService.getScriptProperties(); }
let krQABookId_='';
function krBook_(){ const id=krQABookId_||krProperties_().getProperty('REVIEWS_SPREADSHEET_ID'); if(!id)throw Error('unavailable'); return SpreadsheetApp.openById(id); }
function krOwner_(){
  const active=Session.getActiveUser().getEmail(),owner=krProperties_().getProperty('OWNER_EMAIL');
  if(!active||!owner||active.toLowerCase()!=='nosmokingset@gmail.com'||owner.toLowerCase()!=='nosmokingset@gmail.com')throw Error('owner_only');
}
function krHash_(s){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s))).replace(/=+$/,'');}
function krText_(s,max,min){
  if(typeof s!=='string')throw Error('invalid');
  const v=s.normalize('NFC').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim();
  if(v.length<min||v.length>max)throw Error('invalid');return v;
}
function krCell_(s){const v=String(s==null?'':s);return /^[\s\uFEFF]*[=+\-@\t\r]/.test(v)?"'"+v:v;}
function krPlainCell_(s){const v=String(s==null?'':s);return /^'[\s\uFEFF]*[=+\-@\t\r]/.test(v)?v.slice(1):v;}
function krId_(s){return /^[a-zA-Z0-9_-]{8,80}$/.test(String(s||''));}
function krRows_(book,names=KR_SHEETS){
  const rows=[];
  names.forEach(name=>{const sh=book.getSheetByName(name);if(!sh||sh.getLastRow()<2)return;
    sh.getRange(2,1,sh.getLastRow()-1,KR_HEADERS.length).getValues().forEach((r,i)=>{
      if(!r[0])return;
      rows.push({id:String(r[0]),parentId:String(r[1]||''),rootId:String(r[2]||r[0]),created:r[3] instanceof Date?r[3].toISOString():String(r[3]),updated:r[4] instanceof Date?r[4].toISOString():String(r[4]),status:String(r[5]),name:krPlainCell_(r[6]),text:krPlainCell_(r[7]),role:String(r[10]),lang:String(r[11]),source:name==='Demo'?'DEMO':name==='Prepared QA'?'PREPARED_QA':'REAL',requestId:String(r[13]),hash:String(r[14]),visitor:String(r[15]),sheet:name,row:i+2,raw:r});
    });
  });return rows;
}
function krSettings_(book){
  const sh=book.getSheetByName('Settings'),values=sh&&sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,2).getValues():[];
  return values.reduce((o,r)=>{const key=String(r[0]),value=String(r[1]).trim();o[key]=['ACCEPT_COMMENTS','SHOW_PREPARED','SHOW_DEMO'].indexOf(key)>=0?value.toUpperCase():value;return o;},{});
}
function krRevision_(){return krProperties_().getProperty('PUBLIC_REVISION')||'0';}
function krInvalidate_(){krProperties_().setProperty('PUBLIC_REVISION',Utilities.getUuid());}
function krAudit_(book,id,action,before,after){
  book.getSheetByName('Audit').appendRow([new Date(),krCell_(id),action,krCell_(typeof krUnifiedActor_!=='undefined'&&krUnifiedActor_?krUnifiedActor_:Session.getActiveUser().getEmail()||'public submit'),krCell_(String(before||'').slice(0,12000)),krCell_(String(after||'').slice(0,12000))]);
}
function krPublic_(r){return {id:r.id,parentId:r.parentId,rootId:r.rootId,created:r.created,name:r.role==='ADMIN'?'KLIK':r.name,text:r.text,official:r.role==='ADMIN',lang:r.lang,source:r.source};}
function krApproved_(rows,settings){
  const map={};rows.forEach(r=>{map[r.id]=r;});
  return rows.filter(r=>{
    if(r.status!=='APPROVED'||r.source==='DEMO'&&settings.SHOW_DEMO!=='TRUE'||r.source==='PREPARED_QA'&&settings.SHOW_PREPARED!=='TRUE')return false;
    let p=r,visited={};
    for(let depth=0;p.parentId;depth++){
      if(depth>=4||visited[p.id])return false;visited[p.id]=true;p=map[p.parentId];
      if(!p||p.status!=='APPROVED'||p.source==='DEMO'&&settings.SHOW_DEMO!=='TRUE'||p.source==='PREPARED_QA'&&settings.SHOW_PREPARED!=='TRUE')return false;
    }return true;
  });
}
function krList_(p){
  const limit=Math.min(8,Math.max(1,Number(p.limit)||5)),cursor=String(p.cursor||''),order=p.order==='oldest'?'oldest':'newest';
  if(cursor&&!/^\d{4}-[^|]{10,40}\|[a-zA-Z0-9_-]{8,80}$/.test(cursor))throw Error('invalid');
  const cache=CacheService.getScriptCache(),key='kr:list:'+krRevision_()+':'+order+':'+limit+':'+cursor;
  const cached=cache.get(key);if(cached)return JSON.parse(cached);
  const book=krBook_(),approved=krApproved_(krRows_(book),krSettings_(book));
  const roots=approved.filter(r=>!r.parentId).sort((a,b)=>(order==='oldest'?1:-1)*(a.created+'|'+a.id).localeCompare(b.created+'|'+b.id));
  const available=roots.filter(r=>!cursor||(order==='oldest'?(r.created+'|'+r.id)>cursor:(r.created+'|'+r.id)<cursor)),selected=available.slice(0,limit),ids={};selected.forEach(r=>{ids[r.id]=true;});
  const items=approved.filter(r=>ids[r.rootId]).map(krPublic_);
  const last=selected[selected.length-1],result={ok:true,items,total:approved.length,totalThreads:roots.length,next:available.length>limit&&last?last.created+'|'+last.id:null,revision:krRevision_()};
  const encoded=JSON.stringify(result);if(encoded.length<85000)cache.put(key,encoded,120);return result;
}
function krChallenge_(p){
  if(!/^[a-f0-9]{32}$/.test(String(p.visitorId||'')))throw Error('invalid');
  const stamp=Date.now(),nonce=Utilities.getUuid(),body=stamp+'.'+nonce+'.'+krHash_(p.visitorId);
  const secret=krProperties_().getProperty('CHALLENGE_SECRET');if(!secret)throw Error('unavailable');
  return {ok:true,token:body+'.'+Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body,secret)),waitMs:2000,expiresIn:1800000};
}
function krVerifyChallenge_(p){
  const parts=String(p.challenge||'').split('.');if(parts.length!==4)throw Error('spam');
  const age=Date.now()-Number(parts[0]);if(age<2000||age>1800000||parts[2]!==krHash_(p.visitorId))throw Error('spam');
  const body=parts.slice(0,3).join('.'),sig=Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body,krProperties_().getProperty('CHALLENGE_SECRET')));
  if(sig.length!==parts[3].length)throw Error('spam');let d=0;for(let i=0;i<sig.length;i++)d|=sig.charCodeAt(i)^parts[3].charCodeAt(i);if(d)throw Error('spam');
  const used=CacheService.getScriptCache().get('kr:challenge:'+krHash_(p.challenge));if(used&&used!==p.requestId)throw Error('spam');
}
function krRate_(visitor){
  const cache=CacheService.getScriptCache(),now=Date.now();
  const counters=[['kr:minute:'+visitor+':'+Math.floor(now/60000),2,120],['kr:hour:'+visitor+':'+Math.floor(now/3600000),8,7200],['kr:global:'+Math.floor(now/60000),30,120]];
  counters.forEach(c=>{if(Number(cache.get(c[0])||0)>=c[1])throw Error('rate_limited');});
  counters.forEach(c=>cache.put(c[0],String(Number(cache.get(c[0])||0)+1),c[2]));
}
function krSubmit_(p){
  if(!p||typeof p!=='object'||p.website||!/^([a-f0-9]{32})$/.test(String(p.visitorId||''))||!krId_(p.requestId))throw Error('invalid');
  const name=krText_(p.name,60,2).replace(/\s+/g,' '),text=krText_(p.text,3000,3),parentId=String(p.parentId||''),lang=p.lang==='ru'?'ru':'uk';
  if(krReservedName_(name))throw Error('reserved_name');
  if(parentId&&!krId_(parentId)||/https?:\/\//gi.test(text)&&((text.match(/https?:\/\//gi)||[]).length>2))throw Error('invalid');
  const visitor=krHash_(p.visitorId),hash=krHash_(name+'\n'+text+'\n'+parentId),lock=LockService.getScriptLock();lock.waitLock(10000);
  let saved,book;
  try{
    book=krBook_();const settings=krSettings_(book);if(settings.ACCEPT_COMMENTS!=='TRUE')throw Error('closed');
    const rows=krRows_(book),existing=rows.find(r=>r.source==='REAL'&&r.requestId===p.requestId);
    if(existing){if(existing.hash!==hash||existing.visitor!==visitor)throw Error('request_conflict');return {ok:true,saved:true,id:existing.id,status:'PENDING',duplicate:true};}
    krVerifyChallenge_(p);krRate_(visitor);
    if(rows.some(r=>r.source==='REAL'&&r.hash===hash&&Date.now()-Date.parse(r.created)<86400000))throw Error('duplicate');
    let rootId='',depth=0;
    if(parentId){
      const allowed=krApproved_(rows,settings),parent=allowed.find(r=>r.id===parentId);if(!parent||parent.source==='DEMO')throw Error('parent_unavailable');rootId=parent.rootId;
      let current=parent;while(current){depth++;current=current.parentId?allowed.find(r=>r.id===current.parentId):null;}
      if(depth>=4||rows.filter(r=>r.rootId===rootId).length>=40)throw Error('thread_full');
    }
    const id=Utilities.getUuid(),now=new Date(),row=[id,parentId,rootId||id,now,now,'PENDING',krCell_(name),krCell_(text),krCell_(name),krCell_(text),'VISITOR',lang,'REAL',p.requestId,hash,visitor,'QUEUED','','uk'];
    book.getSheetByName('Comments').appendRow(row);SpreadsheetApp.flush();
    saved={id,name,text,row:book.getSheetByName('Comments').getLastRow(),date:now};
    CacheService.getScriptCache().put('kr:challenge:'+krHash_(p.challenge),p.requestId,1800);
  }finally{lock.releaseLock();}
  // A notification failure never converts a durably saved comment into a failed submission.
  try{krNotify_(book,saved);}catch(err){try{krNotificationStatus_(book,saved.id,'RETRY');}catch(ignore){}}
  return {ok:true,saved:true,id:saved.id,status:'PENDING'};
}
function krNotify_(book,item){
  if(typeof krNotifyUnified_==='function'&&krNotifyUnified_(book,item))return;
  const to=krSettings_(book).NOTIFY_EMAIL;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to||''))throw Error('notification_config');
  if(krProperties_().getProperty('KA_ADMIN_URL'))throw Error('notification_config');
  const panel=krProperties_().getProperty('ADMIN_PANEL_URL');
  MailApp.sendEmail({to,subject:'KLIK: новий коментар на модерацію',body:'Ім’я: '+item.name+'\nДата: '+Utilities.formatDate(item.date,'Europe/Kyiv','yyyy-MM-dd HH:mm:ss')+'\n\n'+item.text+'\n\nМодерація: '+(panel?panel+'?admin=1&comment='+encodeURIComponent(item.id):book.getUrl())});
  krNotificationStatus_(book,item.id,'SENT');
}
function krNotificationStatus_(book,id,status){const sheet=book.getSheetByName('Comments');if(sheet.getLastRow()<2)return;const ids=sheet.getRange(2,1,sheet.getLastRow()-1,1).getValues(),index=ids.findIndex(r=>r[0]===id);if(index>=0)sheet.getRange(index+2,17).setValue(status);}
function krError_(err){const safe=['invalid','reserved_name','spam','rate_limited','duplicate','request_conflict','closed','parent_unavailable','thread_full'];return {ok:false,error:safe.indexOf(err&&err.message)>=0?err.message:'unavailable'};}
function doGet(e){
  const p=e&&e.parameter||{};let result;
  if(p.admin==='1')return krAdminPage_(p);
  try{result=p.action==='list'?krList_(p):p.action==='challenge'?krChallenge_(p):{ok:false,error:'invalid'};}catch(err){result=krError_(err);}
  const json=JSON.stringify(result).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  if(p.callback){if(!/^__klikReviews_[a-f0-9]{24}$/.test(p.callback))return ContentService.createTextOutput('{"ok":false,"error":"invalid"}').setMimeType(ContentService.MimeType.JSON);return ContentService.createTextOutput(p.callback+'('+json+');').setMimeType(ContentService.MimeType.JAVASCRIPT);}
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e){
  if(e?.parameter?.ka==='reviews')return krBridgePost_(e);
  const p=e&&e.parameter||{},origin=String(p.origin||''),nonce=String(p.nonce||'');let result={ok:false,error:'invalid'};
  if(KR_ORIGINS.indexOf(origin)>=0&&/^[a-f0-9]{32}$/.test(nonce)){
    try{const raw=String(p.comment||'');if(raw.length>7000)throw Error('invalid');result=krSubmit_(JSON.parse(raw));}catch(err){result=krError_(err);}
  }
  const message=JSON.stringify({channel:'klik-reviews-v1',nonce,result}).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  const target=origin==='null'?'*':origin;
  return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><script>window.top.postMessage('+message+','+JSON.stringify(KR_ORIGINS.indexOf(origin)>=0?target:'https://invalid.example')+');<\/script>').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* Owner-only maintenance. These functions are never routed by public GET/POST. */
function onOpen(){
  SpreadsheetApp.getUi().createMenu('KLIK Reviews').addItem('Схвалити вибрані','krApprove_').addItem('Відхилити вибрані','krReject_').addItem('Приховати вибрані','krHide_').addSeparator().addItem('Опублікувати чернетки відповідей KLIK','krPublishReplies_').addItem('Видалити вибрані до архіву','krDelete_').addItem('Повторити невдалі сповіщення','krRetryNotifications_').addItem('Оновити публічний кеш','krRefresh_').addToUi();
}
function krSelected_(){krOwner_();const book=SpreadsheetApp.getActiveSpreadsheet();if(book.getId()!==krBook_().getId())throw Error('wrong_spreadsheet');const range=book.getActiveRange(),sh=range.getSheet();if(KR_SHEETS.indexOf(sh.getName())<0)throw Error('select_comments');return {book,sheet:sh,start:Math.max(2,range.getRow()),end:range.getLastRow()};}
function krStatus_(status){const x=krSelected_(),lock=LockService.getScriptLock();lock.waitLock(10000);try{for(let r=x.start;r<=x.end;r++){const row=x.sheet.getRange(r,1,1,KR_HEADERS.length).getValues()[0];if(!row[0])continue;krAudit_(x.book,row[0],'STATUS',row[5],status);x.sheet.getRange(r,6).setValue(status);x.sheet.getRange(r,5).setValue(new Date());}SpreadsheetApp.flush();krInvalidate_();}finally{lock.releaseLock();}}
function krApprove_(){krStatus_('APPROVED');}function krReject_(){krStatus_('REJECTED');}function krHide_(){krStatus_('HIDDEN');}
function krRefresh_(){krOwner_();krInvalidate_();}
function krPublishReplies_(){
  const x=krSelected_(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{for(let r=x.start;r<=x.end;r++){
    const row=x.sheet.getRange(r,1,1,KR_HEADERS.length).getValues()[0];if(!row[0]||!String(row[17]||'').trim())continue;
    if(row[5]!=='APPROVED')throw Error('approve_parent_first');
    const all=krRows_(x.book),available=krApproved_(all,{SHOW_DEMO:'TRUE',SHOW_PREPARED:'TRUE'});
    let ancestor=available.find(item=>item.id===row[0]),depth=0;
    if(!ancestor)throw Error('approve_parent_first');
    while(ancestor){depth++;ancestor=ancestor.parentId?available.find(item=>item.id===ancestor.parentId):null;}
    if(depth>=4||all.filter(item=>item.rootId===(row[2]||row[0])).length>=40)throw Error('thread_full');
    const text=krText_(String(row[17]),3000,3),id=Utilities.getUuid(),now=new Date(),lang=row[18]==='ru'?'ru':'uk';
    const target=x.sheet.getName()==='Demo'?'Demo':x.sheet.getName()==='Prepared QA'?'Prepared QA':'Comments';
    x.book.getSheetByName(target).appendRow([id,row[0],row[2]||row[0],now,now,'APPROVED','KLIK',krCell_(text),'KLIK',krCell_(text),'ADMIN',lang,target==='Demo'?'DEMO':target==='Prepared QA'?'PREPARED_QA':'REAL','','','','NOT_REQUIRED','','uk']);
    krAudit_(x.book,id,'OFFICIAL_REPLY','',text);x.sheet.getRange(r,18).clearContent();
  }SpreadsheetApp.flush();krInvalidate_();}finally{lock.releaseLock();}
}
function krDelete_(){
  const x=krSelected_(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try{for(let r=x.end;r>=x.start;r--){const row=x.sheet.getRange(r,1,1,KR_HEADERS.length).getValues()[0];if(!row[0])continue;krAudit_(x.book,row[0],'DELETE',JSON.stringify(row),'');x.sheet.deleteRow(r);}SpreadsheetApp.flush();krInvalidate_();}finally{lock.releaseLock();}
}
function krRetryNotifications_(){krOwner_();const book=krBook_();krRows_(book).filter(r=>r.sheet==='Comments'&&['QUEUED','RETRY'].indexOf(r.raw[16])>=0).slice(0,10).forEach(r=>{try{krNotify_(book,{row:r.row,id:r.id,name:r.name,text:r.text,date:new Date(r.created)});}catch(err){}});}
function krEdit_(e){
  if(!e||!e.range||!e.source||e.source.getId()!==krBook_().getId())return;
  const sheet=e.range.getSheet(),name=sheet.getName();if(name!=='Settings'&&KR_SHEETS.indexOf(name)<0)return;
  const lock=LockService.getScriptLock();lock.waitLock(10000);
  try{
    if(KR_SHEETS.indexOf(name)>=0&&e.range.getLastRow()>=2){
      const start=Math.max(2,e.range.getRow()),end=e.range.getLastRow();
      for(let r=start;r<=end;r++){
        const row=sheet.getRange(r,1,1,KR_HEADERS.length).getValues()[0];if(!row[0])continue;
        if(KR_STATUSES.indexOf(row[5])<0)sheet.getRange(r,6).setValue('PENDING');
        if(e.range.getColumn()<=8&&e.range.getLastColumn()>=7){
          krAudit_(e.source,row[0],'EDIT',e.oldValue===undefined?'Bulk edit; originals kept in I:J':String(e.oldValue),String(row[6])+'\n'+String(row[7]));
          sheet.getRange(r,7,1,2).setValues([[krCell_(String(row[6])),krCell_(String(row[7]))]]);
        }
        sheet.getRange(r,5).setValue(new Date());
      }
    }
    SpreadsheetApp.flush();krInvalidate_();
  }finally{lock.releaseLock();}
}
function krChange_(e){if(e&&e.source&&e.source.getId()===krBook_().getId())krInvalidate_();}
function initializeReviews_(){
  const props=krProperties_(),email=Session.getActiveUser().getEmail();
  if(!email||props.getProperty('OWNER_EMAIL')&&props.getProperty('OWNER_EMAIL')!==email)throw Error('owner_only');
  if(!props.getProperty('REVIEWS_SPREADSHEET_ID')){
    const active=SpreadsheetApp.getActiveSpreadsheet();
    if(!active||active.getName()!=='KLIK – Відгуки та коментарі')throw Error('Open the new KLIK reviews spreadsheet only');
    props.setProperty('REVIEWS_SPREADSHEET_ID',active.getId());
  }
  props.setProperty('OWNER_EMAIL',email);const book=krBook_();book.setSpreadsheetTimeZone('Europe/Kyiv');book.setSpreadsheetLocale('uk_UA');
  KR_SHEETS.forEach(name=>{
    const sh=book.getSheetByName(name)||book.insertSheet(name);sh.getRange(1,1,1,KR_HEADERS.length).setValues([KR_HEADERS]);
    sh.setFrozenRows(1);sh.getRange(1,1,1,KR_HEADERS.length).setBackground('#09278c').setFontColor('#ffffff').setFontWeight('bold');sh.setColumnWidths(1,KR_HEADERS.length,135);sh.setColumnWidth(7,160);sh.setColumnWidth(8,420);sh.setColumnWidth(10,420);sh.setColumnWidth(18,420);
    sh.getRange(2,6,Math.max(1,sh.getMaxRows()-1),1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(KR_STATUSES,true).setAllowInvalid(false).build());
    sh.getRange(2,7,Math.max(1,sh.getMaxRows()-1),4).setNumberFormat('@');sh.getRange(1,1,sh.getMaxRows(),KR_HEADERS.length).setVerticalAlignment('top').setWrap(true);
    sh.getRange(2,4,Math.max(1,sh.getMaxRows()-1),2).setNumberFormat('yyyy-MM-dd HH:mm');sh.setRowHeight(1,36);
    sh.hideColumns(1,3);sh.hideColumns(5);sh.hideColumns(9,9);
  });
  const settings=book.getSheetByName('Settings')||book.insertSheet('Settings');
  if(settings.getLastRow()<2)settings.getRange(1,1,6,3).setValues([['Setting','Value','Purpose'],['ACCEPT_COMMENTS','TRUE','Public submissions enter PENDING'],['NOTIFY_EMAIL','nosmokingset@gmail.com','New comment notifications'],['SHOW_PREPARED','TRUE','Clearly labelled prepared questions and KLIK replies'],['SHOW_DEMO','FALSE','Separate fictional demo data, off by default'],['LANGUAGE','uk','Default interface language']]);
  settings.setFrozenRows(1);settings.setColumnWidths(1,2,220);settings.setColumnWidth(3,480);settings.getRange(1,1,1,3).setBackground('#09278c').setFontColor('#ffffff').setFontWeight('bold');
  const audit=book.getSheetByName('Audit')||book.insertSheet('Audit');if(audit.getLastRow()===0)audit.appendRow(['Date','Comment ID','Action','Actor','Before / archived row','After']);audit.setFrozenRows(1);audit.setColumnWidths(5,2,420);audit.getRange(1,1,1,6).setBackground('#09278c').setFontColor('#ffffff').setFontWeight('bold');audit.setRowHeight(1,36);
  if(!props.getProperty('CHALLENGE_SECRET'))props.setProperty('CHALLENGE_SECRET',Utilities.getUuid()+Utilities.getUuid());
  ScriptApp.getProjectTriggers().forEach(t=>{if(['krEdit_','krChange_'].indexOf(t.getHandlerFunction())>=0)ScriptApp.deleteTrigger(t);});
  ScriptApp.newTrigger('krEdit_').forSpreadsheet(book).onEdit().create();ScriptApp.newTrigger('krChange_').forSpreadsheet(book).onChange().create();
  book.getSheets().forEach(sh=>{if(KR_SHEETS.indexOf(sh.getName())<0&&['Settings','Audit'].indexOf(sh.getName())<0&&sh.getLastRow()===0)book.deleteSheet(sh);});
  krInvalidate_();return {spreadsheet:book.getUrl()};
}
