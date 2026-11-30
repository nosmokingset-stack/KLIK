/* Independent KLIK Reviews UI. User content is always rendered with textContent. */
(()=>{
 'use strict';
 const root=document.getElementById('reviews');if(!root)return;
 const endpoint=root.dataset.reviewsEndpoint||'',form=root.querySelector('form'),nameField=form.elements.name,textField=form.elements.text,status=root.querySelector('.reviews-form-status'),list=root.querySelector('.reviews-list'),loadState=root.querySelector('.reviews-load-status'),more=root.querySelector('.reviews-more'),sort=root.querySelector('.reviews-sort');
 const words={
 uk:{title:'Відгуки та коментарі',subtitle:'Вже користуєшся KLIK? Поділися своїми враженнями!',name:'Твоє ім’я',text:'Твій відгук або запитання',send:'Надіслати коментар',sending:'Надсилаємо…',reply:'Відповісти',cancel:'Скасувати відповідь',replyTo:'Відповідь для',more:'Показати ще',newest:'Спочатку нові',oldest:'Спочатку раніші',sort:'Сортування',refresh:'Оновити',loading:'Завантажуємо коментарі…',empty:'Тут поки немає опублікованих коментарів. Почни розмову!',loadError:'Не вдалося завантажити коментарі. Спробуй оновити.',unavailable:'Коментарі тимчасово недоступні. Спробуй пізніше.',success:'Дякуємо! Твій коментар буде опубліковано після модерації',error:'Не вдалося підтвердити збереження. Текст збережено у формі – спробуй ще раз.',invalid:'Укажи ім’я від 2 до 60 символів і повідомлення від 3 до 3000 символів.',rate:'Забагато спроб. Зачекай кілька хвилин і спробуй ще раз.',duplicate:'Таке повідомлення вже надіслано. Дочекайся модерації.',parent:'Цей діалог зараз недоступний для відповіді. Онови коментарі або напиши нове повідомлення.',moderation:'Нові коментарі та відповіді з’являються після модерації.',published:'Опубліковано коментарів',official:'Офіційна відповідь',admin:'KLIK | Адміністратор',prepared:'Підготовлені запитання та відповіді KLIK',demo:'Демонстраційний діалог',website:'Залиш це поле порожнім'},
 ru:{title:'Отзывы и комментарии',subtitle:'Уже пользуешься KLIK? Поделись своими впечатлениями!',name:'Твоё имя',text:'Твой отзыв или вопрос',send:'Отправить комментарий',sending:'Отправляем…',reply:'Ответить',cancel:'Отменить ответ',replyTo:'Ответ для',more:'Показать ещё',newest:'Сначала новые',oldest:'Сначала ранние',sort:'Сортировка',refresh:'Обновить',loading:'Загружаем комментарии…',empty:'Здесь пока нет опубликованных комментариев. Начни разговор!',loadError:'Не удалось загрузить комментарии. Попробуй обновить.',unavailable:'Комментарии временно недоступны. Попробуй позже.',success:'Спасибо! Твой комментарий будет опубликован после модерации',error:'Не удалось подтвердить сохранение. Текст сохранён в форме – попробуй ещё раз.',invalid:'Укажи имя от 2 до 60 символов и сообщение от 3 до 3000 символов.',rate:'Слишком много попыток. Подожди несколько минут и попробуй ещё раз.',duplicate:'Такое сообщение уже отправлено. Дождись модерации.',parent:'Этот диалог сейчас недоступен для ответа. Обнови комментарии или напиши новое сообщение.',moderation:'Новые комментарии и ответы появляются после модерации.',published:'Опубликовано комментариев',official:'Официальный ответ',admin:'KLIK | Администратор',prepared:'Подготовленные вопросы и ответы KLIK',demo:'Демонстрационный диалог',website:'Оставь это поле пустым'}
 };
 let items=[],total=0,next=null,initialized=false,busy=false,loading=false,sequence=0,parent=null,challenge=null,challengePromise=null,request=null,formMessage='',loadMessage='',visitor='';
 const lang=()=>document.documentElement.lang==='ru'?'ru':'uk',t=k=>words[lang()][k]||k;
 function random(bytes=16){const a=new Uint8Array(bytes);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,'0')).join('');}
 try{visitor=localStorage.getItem('klik.reviews.visitor')||'';if(!/^[a-f0-9]{32}$/.test(visitor)){visitor=random();localStorage.setItem('klik.reviews.visitor',visitor);}}catch(_){try{visitor=random();}catch(ignore){}}
 const validEndpoint=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint);
 function element(tag,className,text){const x=document.createElement(tag);if(className)x.className=className;if(text!==undefined)x.textContent=text;return x;}
 function message(key,good=false){formMessage=key;status.textContent=key?t(key):'';status.classList.toggle('is-success',good);status.hidden=!key;}
 function apiGet(action,params={}){
  if(!validEndpoint)return Promise.reject(Error('unavailable'));
  return new Promise((resolve,reject)=>{
   const callback='__klikReviews_'+random(12),script=document.createElement('script'),url=new URL(endpoint);url.searchParams.set('action',action);url.searchParams.set('callback',callback);Object.entries(params).forEach(([k,v])=>{if(v!==null&&v!==undefined)url.searchParams.set(k,String(v));});
   let timer=setTimeout(()=>finish(Error('timeout')),15000);
   function finish(error,data){clearTimeout(timer);script.remove();delete window[callback];error?reject(error):resolve(data);}
   window[callback]=data=>data&&data.ok===true?finish(null,data):finish(Error(data&&data.error||'unavailable'));
   script.onerror=()=>finish(Error('network'));script.src=url.href;document.head.append(script);
  });
 }
 function googleOrigin(origin){try{const u=new URL(origin);return u.protocol==='https:'&&(u.hostname==='script.google.com'||u.hostname==='script.googleusercontent.com'||/^[a-z0-9-]+-script\.googleusercontent\.com$/.test(u.hostname));}catch(_){return false;}}
 function apiPost(payload){
  return new Promise((resolve,reject)=>{
   const nonce=random(),iframe=element('iframe'),post=element('form');iframe.name='klik_reviews_'+nonce;iframe.title='KLIK Reviews';iframe.hidden=true;post.hidden=true;post.method='POST';post.action=endpoint;post.target=iframe.name;
   const timer=setTimeout(()=>finish(Error('timeout')),30000);
   function finish(error,data){clearTimeout(timer);window.removeEventListener('message',receive);post.remove();iframe.remove();error?reject(error):resolve(data);}
   function receive(event){const d=event.data;if(!googleOrigin(event.origin)||!d||d.channel!=='klik-reviews-v1'||d.nonce!==nonce)return;const r=d.result;if(r&&r.ok===true&&r.saved===true&&r.status==='PENDING'&&/^[a-zA-Z0-9_-]{8,80}$/.test(r.id||''))finish(null,r);else finish(Error(r&&r.error||'unavailable'));}
   window.addEventListener('message',receive);
   for(const [key,value] of Object.entries({origin:location.origin,nonce,comment:JSON.stringify(payload)})){const input=element('input');input.type='hidden';input.name=key;input.value=value;post.append(input);}
   document.body.append(iframe,post);post.submit();
  });
 }
 function render(){
  list.replaceChildren();const children=new Map();items.forEach(x=>{const key=x.parentId||'';if(!children.has(key))children.set(key,[]);children.get(key).push(x);});
  function card(item,depth){
   const article=element('article','review-card'+(item.official===true?' review-official':''));article.dataset.commentId=item.id;
   const top=element('div','review-top'),avatar=element('span','review-avatar',item.official===true?'KLIK':Array.from(item.name||'?')[0].toUpperCase()),author=element('div','review-author');
   avatar.setAttribute('aria-hidden','true');author.append(element('h3','',item.official===true?t('admin'):item.name));
   const date=new Date(item.created),time=element('time','',Number.isNaN(date.getTime())?'':date.toLocaleDateString(lang()==='ru'?'ru-UA':'uk-UA',{day:'numeric',month:'long',year:'numeric'}));if(!Number.isNaN(date.getTime()))time.dateTime=date.toISOString();author.append(time);top.append(avatar,author);
   if(item.official===true)author.append(element('span','review-badge',t('official')));article.append(top);
   if(!item.parentId&&item.source==='PREPARED_QA')article.append(element('p','review-source',t('prepared')));
   if(!item.parentId&&item.source==='DEMO')article.append(element('p','review-source',t('demo')));
   article.append(element('p','review-text',item.text));
   if(depth<3&&item.source!=='DEMO'){const reply=element('button','review-reply',t('reply'));reply.type='button';reply.addEventListener('click',()=>{parent={id:item.id,name:item.official===true?t('admin'):item.name};request=null;translate();form.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});textField.focus({preventScroll:true});});article.append(reply);}
   const replies=(children.get(item.id)||[]).sort((a,b)=>(a.created+'|'+a.id).localeCompare(b.created+'|'+b.id));
   if(replies.length&&depth<4){const wrap=element('div','review-replies');replies.forEach(x=>wrap.append(card(x,depth+1)));article.append(wrap);}
   return article;
  }
  (children.get('')||[]).sort((a,b)=>(sort.value==='oldest'?1:-1)*(a.created+'|'+a.id).localeCompare(b.created+'|'+b.id)).forEach(x=>list.append(card(x,0)));
  root.querySelector('.reviews-count').textContent=t('published')+': '+total;more.hidden=!next;more.disabled=loading;
 }
 function translate(){root.querySelectorAll('[data-review-i18n]').forEach(x=>{x.textContent=t(x.dataset.reviewI18n)});root.querySelector('.reviews-sort').setAttribute('aria-label',t('sort'));root.querySelector('.review-reply-target').hidden=!parent;root.querySelector('.review-reply-target span').textContent=parent?t('replyTo')+': '+parent.name:'';form.querySelector('[type="submit"]').textContent=t(busy?'sending':'send');if(formMessage)status.textContent=t(formMessage);if(loadMessage)loadState.textContent=t(loadMessage);render();}
 async function load(append=false){
  const token=++sequence;loading=true;loadMessage='loading';loadState.textContent=t(loadMessage);more.disabled=true;
  try{const data=await apiGet('list',{limit:4,cursor:append?next:'',order:sort.value});if(token!==sequence)return;items=append?[...items,...data.items.filter(x=>!items.some(y=>x.id===y.id))]:data.items;total=Number(data.total)||0;next=data.next||null;loadMessage=items.length?'':'empty';}
  catch(_){if(token===sequence)loadMessage=validEndpoint?'loadError':'unavailable';}
  finally{if(token===sequence){loading=false;loadState.textContent=loadMessage?t(loadMessage):'';render();}}
 }
 async function getChallenge(){if(challenge&&Date.now()-challenge.received<1200000)return challenge;if(challengePromise)return challengePromise;challengePromise=apiGet('challenge',{visitorId:visitor}).then(data=>{challenge={token:data.token,waitMs:Math.min(5000,Math.max(2000,Number(data.waitMs)||2000)),received:Date.now()};return challenge;}).finally(()=>{challengePromise=null;});return challengePromise;}
 form.addEventListener('focusin',()=>{if(validEndpoint)getChallenge().catch(()=>{});});
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy)return;
  const name=nameField.value.trim(),text=textField.value.trim();if(name.length<2||name.length>60||text.length<3||text.length>3000){message('invalid');return;}
  if(!validEndpoint||!visitor){message('unavailable');return;}
  const fingerprint=JSON.stringify([name,text,parent&&parent.id||'']);if(!request||request.fingerprint!==fingerprint)request={fingerprint,id:random()};
  const payload={name,text,parentId:parent&&parent.id||'',lang:lang(),visitorId:visitor,requestId:request.id,website:form.elements.website.value};busy=true;message('');form.querySelector('[type="submit"]').disabled=true;translate();
  try{const token=await getChallenge(),wait=token.waitMs-(Date.now()-token.received);if(wait>0)await new Promise(r=>setTimeout(r,wait));payload.challenge=token.token;await apiPost(payload);
   if(nameField.value.trim()===name&&textField.value.trim()===text){form.reset();parent=null;request=null;}challenge=null;message('success',true);
  }catch(error){const key=error.message==='invalid'?'invalid':error.message==='duplicate'?'duplicate':error.message==='rate_limited'?'rate':['parent_unavailable','thread_full'].includes(error.message)?'parent':'error';if(error.message==='spam')challenge=null;message(key);}
  finally{busy=false;form.querySelector('[type="submit"]').disabled=false;translate();}
 });
 root.querySelector('.review-cancel-reply').addEventListener('click',()=>{parent=null;request=null;translate();});
 more.addEventListener('click',()=>{if(!loading&&next)load(true);});sort.addEventListener('change',()=>load(false));root.querySelector('.reviews-refresh').addEventListener('click',()=>load(false));
 new MutationObserver(()=>translate()).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});translate();
 function begin(){if(initialized)return;initialized=true;load(false);}
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();begin();}},{rootMargin:'200px'});observer.observe(root);}else begin();
})();
