// Compose existing production UIs, without changing the public Blogger template.
const fs=require('fs');
let s=fs.readFileSync('backend/apps-script/OrdersPanel.html','utf8');
const cardStart=s.includes('async function copyPhone(')?s.indexOf('async function copyPhone('):s.indexOf('function confirmAction('),cardEnd=s.indexOf('async function mutate(',cardStart);
if(cardStart<0||cardEnd<0)throw Error('Order card source markers missing');
s=s.slice(0,cardStart)+fs.readFileSync('backend/apps-script/OrderCardClient.js','utf8')+'\n'+fs.readFileSync('backend/apps-script/CRMClient.js','utf8')+'\n'+s.slice(cardEnd);
s=s.replace(/\/\* CRM_NEXT_STYLE \*\/[\s\S]*?\/\* CRM_NEXT_END \*\//,'');
s=s.replace('</style>','/* CRM_NEXT_STYLE */'+fs.readFileSync('backend/apps-script/AdminNext.css','utf8')+'/* CRM_NEXT_END */</style>');
fs.writeFileSync('backend/apps-script/OrdersPanel.html',s);

const reviews=fs.readFileSync('backend/reviews/Admin.html','utf8');
const ids=[...reviews.matchAll(/id="([\w-]+)"/g)].map(m=>m[1]);
let reviewBody=reviews.match(/<main[\s\S]*?<\/main>/)[0].replace(/<header>[\s\S]*?<\/header>/,'<div hidden id="account"></div><button id="refresh" type="button">Обновить комментарии</button>').replace(/<p class="footer">[\s\S]*?<\/p>/,'');
reviewBody=reviewBody.replace(/<\?[^]*?\?>/g,'');
let reviewScript=reviews.match(/<script>([\s\S]*?)<\/script>/)[1];
reviewScript=reviewScript.replace("const actions=el('div','actions');if(item.status==='PENDING')","if(item.technical){n.append(el('p','meta','Технический архив – не отзыв покупателя. Только просмотр.'));return n;}const actions=el('div','actions');if(item.status==='PENDING')");
reviewScript=reviewScript.replace('document.querySelector(s)',"document.querySelector('#reviews').querySelector(s)");
reviewScript=reviewScript.replace(/function rpc\(method,p\)\{[^\n]+\}/,"function rpc(method,p){return method==='bootstrap'?Promise.resolve({csrf:'unified',email:window.KA.profile.email}):window.KA.rpc('comments',{values:p});}");
for(const id of ids){reviewBody=reviewBody.replaceAll('id="'+id+'"','id="review-'+id+'"');reviewScript=reviewScript.replaceAll("'#"+id+"'","'#review-"+id+"'");}
reviewBody=reviewBody.replace('data-focus-id=""','data-focus-id="<?= comment ?>"');
reviewScript=reviewScript.replaceAll("'Удалить'","'В архив'").replaceAll('Удалить комментарий? Копия останется в Audit.','Перенести комментарий в архив? Текст и история сохранятся.').replaceAll('Да, удалить','Да, в архив');
reviewScript=reviewScript.replace('await load();initialized=true;if(focusId)await showThread(focusId);',"if(focusId){const thread=await rpc('action',{action:'thread',id:focusId}),map=new Map(thread.items.map(x=>[x.id,x]));let node=map.get(focusId),pending=false,hidden=false,seen=new Set();while(node&&!seen.has(node.id)){seen.add(node.id);pending=pending||node.status==='PENDING';hidden=hidden||['HIDDEN','REJECTED'].includes(node.status);node=map.get(node.parentId);}category=hidden?'HIDDEN':pending?'PENDING':'APPROVED';}await load();initialized=true;if(focusId)await showThread(focusId);");
const css=reviews.match(/<style>([\s\S]*?)<\/style>/)[1];
s=s.replace('<main hidden id="app"','<div class="box-note" id="qa-banner" hidden>Техническая проверка – отдельные таблицы, не реальные продажи.</div><main hidden id="app"');
s=s.replace('</style>','@scope (#reviews){'+css+'}\n#activity pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:300px;overflow:auto}#login{max-width:560px;margin:70px auto;padding:26px;align-self:start}aside{overflow:auto}#staff .panel{margin-bottom:12px}#staff form{display:grid;gap:12px}.nav-count{background:#ffd200;color:#102b8c;border-radius:5px;padding:2px 5px;margin-left:5px}</style>');
s=s.replace('<small>Orders</small>','<small>Admin</small>').replace(/<nav id="navigation">[\s\S]*?<\/nav>/,'<nav id="navigation"><button data-view="home">Главная</button><button data-view="orders">Заказы <span id="nav-orders-count" class="nav-count"></span></button><button data-view="reviews">Отзывы и комментарии <span id="nav-reviews-count" class="nav-count"></span></button><button data-view="products">Товары и остатки</button><button data-view="statistics">Статистика</button><button data-view="staff">Сотрудники и доступ</button><button data-view="notifications">Уведомления</button><button data-view="activity">История действий</button><button data-view="settings">Настройки</button></nav>');
s=s.replace('<a id="comments-link" hidden>Комментарии</a>','<a id="comments-link" hidden></a><a id="reviews-sheet-link" target="_blank" hidden>Таблица комментариев</a>');
s=s.replace('<main id="app"', '<section id="login" class="panel" hidden><h1>KLIK Admin</h1><p id="login-message">Войдите своим Google-аккаунтом. Доступ предоставляется активным сотрудникам KLIK.</p><label>Рабочий Gmail (необязательно)<input id="login-email" type="email" autocomplete="email" placeholder="name@gmail.com"></label><button id="google-login" class="primary">Войти через Google</button><p class="muted">На Android при ошибке Google откройте эту ссылку в Chrome и выберите рабочий аккаунт. Встроенный браузер Gmail может ограничивать вход Google.</p><button id="copy-admin-link" type="button">Скопировать ссылку для Chrome</button><a id="login-link" target="_blank" hidden>Открыть окно Google</a></section><main hidden id="app" data-entry="<?= entry ?>" data-qa="<?= qa ?>"');
s=s.replace('<button id="refresh">Обновить</button>','<div class="actions"><button id="refresh">Обновить</button><button id="switch-account">Сменить аккаунт</button></div>');
s=s.replace('<section id="orders">','<section id="home" hidden></section><section id="staff" hidden></section><section id="notifications" hidden></section><section id="activity" hidden></section><section id="reviews" hidden>'+reviewBody+'</section><section id="orders">');
s=s.replace('Доступ только владельцу KLIK.','Доступ только активным сотрудникам KLIK.');
s=s.replace("function rpc(action,params={}){return new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(e=>reject(Error(e.message||'server_error'))).koAdminAction({action,...params,csrf}));}","function rpc(action,params={}){return window.KA.rpc('orders',{action,...params});}");
s=s.replace("box.append(form);if(data.delivery)","box.append(form);if(data.technical){box.prepend(el('p','notice','Технический архив – не продажа. Только просмотр.'));box.querySelectorAll('input,select,textarea,button').forEach(n=>n.disabled=true);}if(data.delivery)");
s=s.replace("focusOrder=$('#app').dataset.order;","focusOrder=$('#app').dataset.order,focusComment='<?= comment ?>';");
s=s.replace("const map={owner_only:","const map={forbidden:'Недостаточно прав для этого действия.',access_denied:'Доступ отключён. Войдите другим аккаунтом.',self_change_forbidden:'Нельзя изменять собственные права.',owner_immutable:'Данные владельца защищены.',cannot_delegate_permission:'Нельзя передавать права, которых у вас нет.',owner_only:");
s=s.replace("$('#navigation').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;", "/* replaced navigation */$('#navigation').querySelectorAll('button').forEach(b=>{});void(()=>{view='orders';");
// Drop only the old navigation registration; keep filters, refresh and period handlers.
s=s.replace(/\/\* replaced navigation \*\/[\s\S]*?\}\)\);let timer;/,'let timer;');
s=s.replace(/google\.script\.run\.withSuccessHandler\(async data=>\{csrf=data\.csrf;[\s\S]*?\.koBootstrap\(\);/,fs.readFileSync('backend/apps-script/AdminCenterClient.js','utf8'));
s=s.replace("kaProfile=data;statuses=data.statuses;","kaProfile=data;window.KA.profile=data;statuses=data.statuses;");
s=s.replace("else if(!$('#'+view).querySelector(':focus'))loadProducts();","else if(view==='products'||view==='settings'){if(!$('#'+view).querySelector(':focus'))loadProducts();}else if(view==='home')kaHome();else if(view==='staff')kaStaff();else if(view==='activity')kaHistory();");
s=s.replace("renderProducts(productData);renderSettings(productData);", "renderProducts(productData);if(kaProfile.permissions.settings)renderSettings(productData);if(!kaProfile.permissions.prices)$('#products form').querySelectorAll('input,button').forEach(n=>n.disabled=true);");
s=s.replace('</script></body>', '</script><script>window.addEventListener("klikReviewsReady",()=>{'+reviewScript+'});</script></body>');
if(s.includes('.koBootstrap()')||s.includes('.koAdminAction(')||s.includes('void(()=>'))throw Error('Legacy boot not fully replaced');
fs.writeFileSync('backend/apps-script/AdminCenter.html',s);
console.log('Built unified center from OrdersPanel + Reviews Admin.');
