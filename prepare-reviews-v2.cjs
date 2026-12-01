const fs=require('fs');
fs.mkdirSync('output/reviews-v2',{recursive:true});
fs.writeFileSync('output/reviews-v2/Deploy.gs',['Code.gs','Admin.gs','Maintenance.gs','Seed.gs'].map(f=>fs.readFileSync('backend/reviews/'+f,'utf8')).join('\n'));
console.log('Prepared existing KLIK Reviews sources without production fixtures.');
