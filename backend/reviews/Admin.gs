/* Owner UI and RPCs share the existing Reviews store. No order access. */
function krReservedName_(name){
  const map={'к':'k','κ':'k','л':'l','λ':'l','і':'i','ї':'i','и':'i','ι':'i','ı':'i','1':'i','!':'i','|':'i'};
  const value=String(name).normalize('NFKD').toLowerCase().replace(/[кκлλіїиιı1!|]/g,c=>map[c]).replace(/[^a-zа-яё]/g,'');
  return /k[li]{2}k/.test(value)||/^(admin|administrator|администратор|адміністратор)$/.test(value);
}
function krAdminPage_(p){
  const center=krProperties_().getProperty('KA_ADMIN_URL');
  if(/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(center||'')){
    const url=center+'?admin=1'+(krId_(p.comment)?'&comment='+encodeURIComponent(p.comment):''),safe=url.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
    return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><base target="_top"><title>KLIK Admin</title><p>Административный центр KLIK переехал.</p><p><a href="'+safe+'">Открыть KLIK Admin</a></p><script>try{window.top.location.replace('+JSON.stringify(url).replace(/</g,'\\u003c')+');}catch(_){}<\/script>');
  }
  try{krOwner_();const t=HtmlService.createTemplateFromFile('Admin');t.focusId=krId_(p.comment)?String(p.comment):'';const orders=krProperties_().getProperty('ORDERS_ADMIN_URL')||'';t.ordersUrl=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(?:\?admin=1)?$/.test(orders)?orders+(orders.includes('?')?'':'?admin=1'):'';return t.evaluate().setTitle('KLIK – управление комментариями').addMetaTag('viewport','width=device-width, initial-scale=1');}
  catch(_){return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><title>KLIK</title><p>Доступ запрещён. Используйте аккаунт владельца проекта.</p>');}
}
function adminBootstrap(){
  krOwner_();const csrf=Utilities.getUuid()+Utilities.getUuid();CacheService.getScriptCache().put('kr:admin:'+krHash_(csrf),'nosmokingset@gmail.com',3600);
  return {csrf,email:'nosmokingset@gmail.com'};
}
function krAdminGuard_(p){
  if(typeof krUnifiedActor_!=='undefined'&&krUnifiedActor_)return;
  krOwner_();if(!p||typeof p!=='object'||typeof p.csrf!=='string'||CacheService.getScriptCache().get('kr:admin:'+krHash_(p.csrf))!=='nosmokingset@gmail.com')throw Error('session_expired');
}
function krAdminItem_(r){return {id:r.id,parentId:r.parentId,rootId:r.rootId,created:r.created,updated:r.updated,status:r.status,name:r.role==='ADMIN'?'KLIK':r.name,text:r.text,official:r.role==='ADMIN',lang:r.lang,technical:r.sheet==='Technical tests'};}
function krAdminState_(rows){
  const map={};rows.forEach(r=>map[r.id]=r);
  const state=r=>{if(['HIDDEN','REJECTED'].indexOf(r.status)>=0)return 'HIDDEN';let p=r,seen={},pending=r.status==='PENDING';
    while(p.parentId){if(seen[p.id])return 'HIDDEN';seen[p.id]=true;p=map[p.parentId];if(!p||['HIDDEN','REJECTED'].indexOf(p.status)>=0)return 'HIDDEN';if(p.status==='PENDING')pending=true;}return pending?'PENDING':'APPROVED';};
  return {map,state};
}
function adminAction(p){
  krAdminGuard_(p);const actions=['list','thread','approve','hide','restore','hideThread','restoreThread','reply','approveReply','edit','delete'];if(actions.indexOf(p.action)<0)throw Error('invalid_action');
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const book=krBook_(),rows=krRows_(book),states=krAdminState_(rows),counts={PENDING:0,APPROVED:0,HIDDEN:0};rows.forEach(r=>counts[states.state(r)]++);
    if(p.action==='list'){
      const category=['PENDING','APPROVED','HIDDEN'].indexOf(p.category)>=0?p.category:'PENDING',offset=Math.max(0,Math.min(100000,Math.floor(Number(p.offset)||0)));
      const all=rows.filter(r=>states.state(r)===category).sort((a,b)=>b.created.localeCompare(a.created)||b.id.localeCompare(a.id));
      return {ok:true,counts,items:all.slice(offset,offset+30).map(krAdminItem_),more:all.length>offset+30,revision:krRevision_()};
    }
    if(!krId_(p.id))throw Error('invalid');const target=states.map[p.id];
    if(!target&&p.action==='thread'){const archived=krRows_(book,['Technical tests']),test=archived.find(r=>r.id===p.id);if(test)return {ok:true,items:archived.filter(r=>r.rootId===test.rootId).map(krAdminItem_)};}
    if(!target){if(p.action==='delete')return {ok:true};throw Error('not_found');}
    if(p.action==='thread')return {ok:true,items:rows.filter(r=>r.rootId===target.rootId).sort((a,b)=>a.created.localeCompare(b.created)).map(krAdminItem_)};
    const sheet=book.getSheetByName(target.sheet),now=new Date();
    function status(row,next,action){if(row.status===next)return;krAudit_(book,row.id,action,JSON.stringify({status:row.status}),next);book.getSheetByName(row.sheet).getRange(row.row,5,1,2).setValues([[now,next]]);row.status=next;}
    function approve(row){let current=row,seen={},chain=[];while(current){if(seen[current.id])throw Error('invalid_thread');seen[current.id]=true;if(['HIDDEN','REJECTED'].indexOf(current.status)>=0)throw Error('parent_hidden');chain.push(current);if(current.parentId&&!states.map[current.parentId])throw Error('parent_missing');current=current.parentId?states.map[current.parentId]:null;}chain.reverse().forEach(r=>{if(r.status==='PENDING')status(r,'APPROVED','APPROVE');});}
    if(p.action==='approve')approve(target);
    else if(p.action==='hide'||p.action==='hideThread'){
      const selected=p.action==='hideThread'?rows.filter(r=>r.rootId===target.rootId):[target];selected.forEach(r=>status(r,'HIDDEN','HIDE'));
    }else if(p.action==='restore'||p.action==='restoreThread'){
      const audit=book.getSheetByName('Audit'),history=audit.getLastRow()>1?audit.getRange(2,1,audit.getLastRow()-1,6).getValues():[],previous={};
      history.forEach(r=>{if(r[2]==='HIDE'){try{previous[String(r[1])]=JSON.parse(String(r[4])).status;}catch(_){}}});
      const selected=p.action==='restoreThread'?rows.filter(r=>r.rootId===target.rootId):[target];selected.forEach(r=>{if(r.status==='HIDDEN')status(r,['PENDING','APPROVED','REJECTED'].indexOf(previous[r.id])>=0?previous[r.id]:'PENDING','RESTORE');});
    }else if(p.action==='delete'){
      if(p.confirm!==true)throw Error('confirmation_required');if(typeof krUnifiedActor_!=='undefined'&&krUnifiedActor_){status(target,'HIDDEN','ARCHIVE');SpreadsheetApp.flush();krInvalidate_();return {ok:true};}krAudit_(book,target.id,'DELETE',JSON.stringify(target.raw),'');sheet.deleteRow(target.row);
    }else if(p.action==='edit'){
      if(!target.role||target.role!=='ADMIN')throw Error('own_replies_only');const text=krText_(p.text,3000,3);
      if(target.text!==text){if(p.updated!==target.updated)throw Error('edit_conflict');krAudit_(book,target.id,'EDIT_REPLY',target.text,text);sheet.getRange(target.row,8).setValue(krCell_(text));sheet.getRange(target.row,5).setValue(now);}
    }else if(p.action==='reply'||p.action==='approveReply'){
      const text=krText_(p.text,3000,3);if(!krId_(p.requestId))throw Error('invalid');
      const previous=rows.find(r=>r.role==='ADMIN'&&r.requestId===p.requestId);if(previous){if(previous.parentId!==target.id||previous.text!==text)throw Error('request_conflict');return {ok:true,id:previous.id};}
      if(p.action==='reply'&&states.state(target)!=='APPROVED')throw Error('approve_parent_first');
      let node=target,depth=0,visited={};while(node){if(visited[node.id])throw Error('invalid_thread');visited[node.id]=true;depth++;node=node.parentId?states.map[node.parentId]:null;}
      if(depth>=4||rows.filter(r=>r.rootId===target.rootId).length>=40)throw Error('thread_full');
      if(p.action==='approveReply')approve(target);
      const id=Utilities.getUuid();sheet.appendRow([id,target.id,target.rootId,now,now,'APPROVED','KLIK',krCell_(text),'KLIK',krCell_(text),'ADMIN',p.lang==='ru'?'ru':'uk',target.raw[12]||'REAL',p.requestId,'','ADMIN','NOT_REQUIRED','','uk']);krAudit_(book,id,'OFFICIAL_REPLY','',text);
    }
    SpreadsheetApp.flush();krInvalidate_();return {ok:true};
  }finally{lock.releaseLock();}
}
