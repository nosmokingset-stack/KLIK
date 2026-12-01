/* Explicit owner-invoked migration. Copies every sheet before removing known fixtures. */
function krBackupAndCleanLegacy_(){
  krOwner_();const book=krBook_(),lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const backup=SpreadsheetApp.create('KLIK Reviews – резервная копия '+Utilities.formatDate(new Date(),'Europe/Kyiv','yyyy-MM-dd HH-mm-ss'));
    const blank=backup.getSheets()[0];book.getSheets().forEach(s=>s.copyTo(backup).setName(s.getName()));if(blank.getLastRow()===0&&backup.getSheets().length>1)backup.deleteSheet(blank);SpreadsheetApp.flush();
    const known=[
      ['KLIK Test','Технічна перевірка KLIK Reviews 2026-11-30. Тестовий коментар, після перевірки буде прихований.'],
      ['KLIK','Технічна відповідь адміністратора KLIK. Перевірка вкладеної гілки.'],
      ['KLIK Test','Тест вкладеної відповіді відвідувача на офіційну відповідь KLIK 2026-11-30.'],
      ['KLIK Test Domain','Технічна перевірка коментарів на www.klik.kh.ua 2026-11-30. Не відгук покупця.'],
      ['KLIK Test Domain 2','Технічна перевірка коментарів на www.klik.kh.ua 2026-11-30. Не відгук покупця. Повторна перевірка підтвердження.']
    ];
    const all=krRows_(book),selected=all.filter(r=>(r.source==='PREPARED_QA'&&/^prepared_\d{3}$/.test(r.id)&&r.raw[12]==='PREPARED_QA')||(r.source==='DEMO'&&/^demo_\d{3}$/.test(r.id)&&r.raw[12]==='DEMO')||(r.source==='REAL'&&r.created.indexOf('2026-11-30')===0&&known.some(x=>x[0]===r.name&&x[1]===r.text)));
    selected.sort((a,b)=>a.sheet.localeCompare(b.sheet)||b.row-a.row).forEach(r=>{krAudit_(book,r.id,'CLEANUP_AFTER_BACKUP',JSON.stringify(r.raw),backup.getUrl());book.getSheetByName(r.sheet).deleteRow(r.row);});
    const settings=book.getSheetByName('Settings'),values=settings.getRange(2,1,settings.getLastRow()-1,2).getValues();values.forEach((r,i)=>{if(['SHOW_PREPARED','SHOW_DEMO'].indexOf(r[0])>=0)settings.getRange(i+2,2).setValue('FALSE');});
    krProperties_().setProperty('LEGACY_BACKUP_URL',backup.getUrl());SpreadsheetApp.flush();krInvalidate_();return {backup:backup.getUrl(),removed:selected.length,preserved:all.length-selected.length};
  }finally{lock.releaseLock();}
}
