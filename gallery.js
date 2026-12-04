/* Documentary media only. Configuration is embedded by build.cjs, with no extra request. */
function initKlikMediaGallery(root,config){
 'use strict';
 if(!root||!config)return;
 const sourceItems=JSON.parse(config.textContent);
 const groupOf=item=>item.type==='video'?'video':item.width>=item.height?'landscape':'portrait';
 const items=['landscape','portrait','video'].flatMap(kind=>sourceItems.filter(item=>groupOf(item)===kind));
 if(!items.length)return;
 const ru=()=>document.documentElement.lang==='ru',text=(uk,rus)=>ru()?rus:uk;
 const localized=value=>value[ru()?'ru':'uk'];
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const el=(tag,cls='')=>{const n=document.createElement(tag);n.className=cls;return n;};
 const button=(cls,action)=>{const b=el('button',cls);b.type='button';b.addEventListener('click',action);return b;};
 const videos=new Set(),labels=[];
 const label=(node,uk,rus)=>{labels.push({node,update:()=>node.setAttribute('aria-label',text(uk,rus))});};
 const pauseAll=()=>videos.forEach(v=>{if(!v.paused)v.pause();});
 let opened=-1,opener=null;
 const rows=[],photoLabels=[];
 const posterObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.poster=e.target.dataset.poster;posterObserver.unobserve(e.target);}}),{rootMargin:'300px'}):null;
 const playbackObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting||e.intersectionRatio<.35)e.target.pause();}),{threshold:[0,.35]}):null;
 function playOverlay(video,item){
  const play=button('usage-play',()=>{pauseAll();if(!video.getAttribute('src'))video.src=item.src;video.play().catch(()=>{play.hidden=false;});});
  play.innerHTML='<span class="usage-play-icon"><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><path d="M11 6L27 16 11 26Z" fill="currentColor"/></svg></span><span class="usage-play-label"></span>';
  const caption=play.querySelector('.usage-play-label');
  const update=()=>{caption.textContent=text('Дивитися відео','Смотреть видео');play.setAttribute('aria-label',text('Відтворити відео','Воспроизвести видео'));};
  update();labels.push({node:play,update});
  video.addEventListener('play',()=>{play.hidden=true;});video.addEventListener('ended',()=>{play.hidden=false;});
  return play;
 }
 function media(item,fullscreen=false){
  const frame=el('div','usage-media');
  if(item.type==='photo'){
   const image=el('img');image.src=fullscreen?item.src:item.preview||item.src;image.width=item.width;image.height=item.height;image.loading=fullscreen?'eager':'lazy';image.decoding='async';image.alt=localized(item.alt);photoLabels.push({image,item});
   if(fullscreen)frame.append(image);
   else{const open=button('usage-photo-open',()=>openViewer(items.indexOf(item),open));open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-label',text('Відкрити фото: ','Открыть фото: ')+localized(item.alt));photoLabels.push({open,item});open.append(image);frame.append(open);}
  }else{
   const video=el('video');video.controls=true;video.playsInline=true;video.preload='none';video.width=item.width;video.height=item.height;video.setAttribute('aria-label',localized(item.alt));photoLabels.push({video,item});videos.add(video);
   if(item.preview){if(fullscreen||!posterObserver)video.poster=item.preview;else{video.dataset.poster=item.preview;posterObserver.observe(video);}}
   frame.append(video,playOverlay(video,item));if(!fullscreen&&playbackObserver)playbackObserver.observe(video);
  }
  return frame;
 }
 function createRow(kind,rowItems){
  if(!rowItems.length)return;
  const row=el('div','usage-row'),track=el('div','usage-track');row.dataset.kind=kind;row.dataset.count=String(rowItems.length);track.tabIndex=0;track.setAttribute('role','region');row.append(track);root.append(row);
  let active=0,scrollFrame=0;
  const slides=rowItems.map(item=>{
   const slide=el('figure','usage-slide');slide.style.setProperty('--media-ratio',String(item.width/item.height));slide.dataset.mediaId=item.id;
   slide.append(media(item));track.append(slide);return slide;
  });
  const pauseRow=()=>slides.forEach(slide=>slide.querySelector('video')?.pause());
  let controls=null,previous=null,next=null,dotButtons=[];
  if(rowItems.length>1){
   controls=el('div','usage-gallery-controls');const dots=el('div','carousel-dots usage-dots');
   previous=button('usage-step',()=>move(-1));next=button('usage-step',()=>move(1));previous.textContent='‹';next.textContent='›';label(previous,'Попередній матеріал','Предыдущий материал');label(next,'Наступний матеріал','Следующий материал');
   dotButtons=rowItems.map((item,i)=>{const b=button('carousel-dot',()=>go(i));label(b,'Показати матеріал '+(i+1),'Показать материал '+(i+1));dots.append(b);return b;});controls.append(previous,dots,next);row.append(controls);
  }
  function update(){
   const r=track.getBoundingClientRect();active=slides.reduce((best,slide,i)=>Math.abs(slide.getBoundingClientRect().left-r.left)<Math.abs(slides[best].getBoundingClientRect().left-r.left)?i:best,0);
   dotButtons.forEach((b,i)=>b.setAttribute('aria-current',String(i===active)));
   if(controls){previous.disabled=track.scrollLeft<=2;next.disabled=track.scrollLeft>=track.scrollWidth-track.clientWidth-2;controls.hidden=track.scrollWidth<=track.clientWidth+2;}
   slides.forEach((slide,i)=>{if(i!==active)slide.querySelector('video')?.pause();});
  }
  function go(i){if(i<0||i>=slides.length)return;pauseRow();track.scrollTo({left:track.scrollLeft+slides[i].getBoundingClientRect().left-track.getBoundingClientRect().left,behavior:reduced()?'instant':'smooth'});}
  function move(step){if(matchMedia('(max-width:650px)').matches){go(active+step);return;}pauseRow();track.scrollBy({left:step*track.clientWidth*.85,behavior:reduced()?'instant':'smooth'});}
  track.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;update();});},{passive:true});
  track.addEventListener('keydown',event=>{if(event.target!==track)return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();go(active+(event.key==='ArrowRight'?1:-1));}});
  rows.push({kind,track,update});update();
 }
 const mobileGallery=matchMedia('(max-width:650px)');
 function layout(){
  pauseAll();root.querySelectorAll('video').forEach(v=>{videos.delete(v);posterObserver?.unobserve(v);playbackObserver?.unobserve(v);v.removeAttribute('src');v.load();});root.replaceChildren();rows.length=0;
  for(let i=labels.length-1;i>=0;i--)if(!labels[i].node.isConnected)labels.splice(i,1);
  for(let i=photoLabels.length-1;i>=0;i--){const entry=photoLabels[i];if(!(entry.image||entry.video||entry.open).isConnected)photoLabels.splice(i,1);}
  if(mobileGallery.matches){createRow('landscape',items.filter(i=>i.type==='photo'&&i.width>=i.height));createRow('vertical',items.filter(i=>!(i.type==='photo'&&i.width>=i.height)));}
  else createRow('all',items);
 }
 layout();mobileGallery.addEventListener('change',()=>{layout();localize();});
 const viewer=el('dialog','usage-lightbox');viewer.id=root.id+'-viewer';viewer.setAttribute('aria-labelledby',root.id+'-viewer-caption');
 const close=button('usage-viewer-close',closeViewer),back=button('usage-viewer-step usage-viewer-back',()=>show(opened-1)),forward=button('usage-viewer-step usage-viewer-forward',()=>show(opened+1));
 close.textContent='×';back.textContent='‹';forward.textContent='›';label(close,'Закрити галерею','Закрыть галерею');label(back,'Попередній матеріал','Предыдущий материал');label(forward,'Наступний матеріал','Следующий материал');
 const stage=el('div','usage-viewer-stage'),viewerCaption=el('p','usage-viewer-caption');viewerCaption.id=root.id+'-viewer-caption';viewer.append(close,back,stage,forward,viewerCaption);document.body.append(viewer);
 function clearStage(){stage.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();videos.delete(v);});stage.replaceChildren();for(let i=labels.length-1;i>=0;i--)if(!labels[i].node.isConnected)labels.splice(i,1);for(let i=photoLabels.length-1;i>=0;i--){const entry=photoLabels[i];if(!(entry.image||entry.video||entry.open||entry.caption).isConnected)photoLabels.splice(i,1);}}
 function show(i){if(i<0||i>=items.length)return;pauseAll();clearStage();opened=i;stage.append(media(items[i],true));viewerCaption.textContent=(i+1)+' / '+items.length;back.disabled=i===0;forward.disabled=i===items.length-1;}
 function openViewer(i,from){opener=from;pauseAll();show(i);viewer.showModal();document.documentElement.classList.add('usage-viewer-open');close.focus();}
 function closeViewer(){pauseAll();document.documentElement.classList.remove('usage-viewer-open');viewer.close();}
 viewer.addEventListener('cancel',()=>{pauseAll();document.documentElement.classList.remove('usage-viewer-open');});
 viewer.addEventListener('close',()=>{pauseAll();clearStage();opened=-1;document.documentElement.classList.remove('usage-viewer-open');opener?.focus({preventScroll:true});});
 viewer.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){if(event.target.closest('video'))return;event.preventDefault();show(opened+(event.key==='ArrowRight'?1:-1));}});
 let touch=null;stage.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!e.target.closest('video,button')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
 stage.addEventListener('touchend',e=>{if(!touch||e.touches.length||e.changedTouches.length!==1){touch=null;return;}const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;touch=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)show(opened+(dx<0?1:-1));},{passive:true});
 stage.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll();});
 function localize(){labels.forEach(entry=>entry.update());photoLabels.forEach(({image,video,open,caption,item})=>{if(image)image.alt=localized(item.alt);if(video)video.setAttribute('aria-label',localized(item.alt));if(open)open.setAttribute('aria-label',text('Відкрити фото: ','Открыть фото: ')+localized(item.alt));if(caption)caption.textContent=localized(item.description);});rows.forEach(({kind,track})=>track.setAttribute('aria-label',kind==='landscape'?text('Горизонтальні фотографії','Горизонтальные фотографии'):kind==='vertical'?text('Вертикальні фото та відео','Вертикальные фото и видео'):text('Фото та відео KLIK','Фото и видео KLIK')));if(opened>=0)viewerCaption.textContent=(opened+1)+' / '+items.length;}
 new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 if('ResizeObserver' in window){const resize=new ResizeObserver(()=>rows.forEach(row=>row.update()));resize.observe(root);}else window.addEventListener('resize',()=>rows.forEach(row=>row.update()));
 localize();

 /* Mobile comparison keeps the desktop grid and both original cards intact. */
 const comparison=root.id==='usage-gallery'?document.querySelector('.comparison-carousel'):null,comparisonTrack=comparison?.querySelector('.comparison-grid');
 if(comparisonTrack){
  const cards=[...comparisonTrack.querySelectorAll('.comparison-card')],nav=el('div','carousel-dots comparison-dots');
  const buttons=cards.map((card,i)=>{const b=button('carousel-dot',()=>comparisonTrack.scrollTo({left:comparisonTrack.scrollLeft+card.getBoundingClientRect().left-comparisonTrack.getBoundingClientRect().left,behavior:reduced()?'instant':'smooth'}));label(b,'Показати порівняння '+(i+1),'Показать сравнение '+(i+1));nav.append(b);return b;});comparison.append(nav);
  const sync=()=>{const r=comparisonTrack.getBoundingClientRect(),middle=r.left+r.width/2,i=Math.abs(cards[1].getBoundingClientRect().left+cards[1].clientWidth/2-middle)<Math.abs(cards[0].getBoundingClientRect().left+cards[0].clientWidth/2-middle)?1:0;buttons.forEach((b,k)=>b.setAttribute('aria-current',String(k===i)));comparison.dataset.current=String(i);};
  comparisonTrack.addEventListener('scroll',sync,{passive:true});buttons.forEach(b=>b.setAttribute('aria-current','false'));sync();labels.forEach(entry=>entry.update());
 }
}
for(const [galleryId,configId] of [['usage-gallery','usage-media-config'],['problem-gallery','problem-media-config']])initKlikMediaGallery(document.getElementById(galleryId),document.getElementById(configId));
