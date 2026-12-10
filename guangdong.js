/* 普通脚本与相对资源路径；无需构建、联网底图、API密钥或后端。 */
(() => {
  'use strict';
  const D = window.GUANGDONG_DATA;
  if (!D) return;
  D.events = D.events.filter(e => e.id !== 'GDE12');
  D.places.forEach(p => { p.events = p.events.filter(id => id !== 'GDE12'); });
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const eventById = id => D.events.find(e => e.id === id);
  const placeById = id => D.places.find(p => p.id === id);
  const imagePath = id => `assets/guangdong/${D.images[id].file}`;
  const external = (url, label, cls = '') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  const refs = ids => `<div class="source-links">${ids.map(id => `<a href="#source-${id}">${esc(id)} · ${esc(D.sources[id].org)}</a>`).join('')}</div>`;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollToExplore = () => $('explore').scrollIntoView({behavior:reduced ? 'instant' : 'smooth',block:'start'});
  const photoButton = (id, cls='image-button') => `<button class="${cls}" type="button" data-photo="${id}" aria-label="放大${esc(D.images[id].alt)}"><img src="${imagePath(id)}" alt="${esc(D.images[id].alt)}" loading="lazy"><span class="image-hint">查看全幅</span></button>`;
  const S = {period:'all',event:'GDE07',place:'GDP01',city:'guangzhou'};

  function visibleEvents() { return D.events.filter(e => S.period === 'all' || e.period === S.period); }
  function syncAddress() {
    const url = new URL(window.location.href);
    if (S.event) url.searchParams.set('event',S.event); else url.searchParams.delete('event');
    if (S.place) url.searchParams.set('place',S.place); else url.searchParams.delete('place');
    url.hash = 'explore';
    try { history.replaceState(null,'',url); } catch (_) { /* file协议限制不影响阅读 */ }
  }
  function renderPeriods() {
    $('period-filters').innerHTML = D.periods.map(p => `<button type="button" class="filter-button" data-period="${p.id}" aria-pressed="${S.period === p.id}">${p.label}<small>${D.events.filter(e => p.id === 'all' || e.period === p.id).length}</small></button>`).join('');
  }
  function renderTimeline() {
    $('timeline-rail').innerHTML = visibleEvents().map(e => `<button class="event-node" type="button" id="${e.id}" data-event="${e.id}" aria-pressed="false" aria-controls="event-detail" tabindex="-1"><time>${e.shortDate}</time><strong>${e.title}</strong></button>`).join('');
  }
  function syncTimeline(reveal=false) {
    const list = visibleEvents();
    const index = list.findIndex(e => e.id === S.event);
    $('timeline-rail').querySelectorAll('.event-node').forEach((button,i) => {
      button.setAttribute('aria-pressed',String(button.dataset.event === S.event));
      button.tabIndex = button.dataset.event === S.event || (index === -1 && i === 0) ? 0 : -1;
    });
    $('event-count').textContent = index < 0 ? '延伸旧址' : `${index+1} / ${list.length}`;
    $('event-prev').disabled = index <= 0;
    $('event-next').disabled = index < 0 || index === list.length-1;
    if (reveal && index >= 0) {
      const rail = $('timeline-rail');
      const node = $(S.event);
      const start = node.offsetLeft - rail.offsetLeft;
      if (start < rail.scrollLeft || start + node.offsetWidth > rail.scrollLeft + rail.clientWidth) {
        rail.scrollTo({left:Math.max(0,start - (rail.clientWidth-node.offsetWidth)/2),behavior:reduced ? 'instant':'smooth'});
      }
    }
  }
  function renderEvent() {
    const e = eventById(S.event);
    if (!e) {
      const p = placeById(S.place);
      $('event-detail').innerHTML = `<div><p class="event-meta">延伸旧址 · 广州 · 1925年</p><h3>同在东园，不同的历史现场</h3><p>${esc(p.text)}</p>${refs(p.refs)}</div><div class="event-actions"><button class="small-button" type="button" data-select-event="GDE07">回看1922年团一大</button></div>`;
      return;
    }
    const actions = [];
    if (e.image) actions.push(`<button class="small-button" type="button" data-photo="${e.image}">查看相关图像</button>`);
    if (e.archive) actions.push(`<a class="text-link" href="#archive-${e.archive}">阅读相关文献</a>`);
    if (e.person) actions.push(`<a class="text-link" href="${esc(e.person.url)}">读${e.person.name}的人物档案</a>`);
    if (e.id === 'GDE08') actions.push('<a class="text-link" href="#meian-views">对照梅庵旧影与近照</a>');
    if (e.campus) actions.push('<a class="text-link" href="#campus">回看校园展览</a>');
    const places = false && e.places.length ? `<div class="related-place-links"><span>${e.places.length > 1 ? '关联旧址：' : '关联地点：'}</span>${e.places.map(id => `<button class="inline-place" type="button" data-place="${id}">${esc(placeById(id).name)}${S.place === id ? ' · 已选' : ''}</button>`).join('')}</div>` : ''; 
    $('event-detail').innerHTML = `<div><p class="event-meta"><span>${e.date}</span><span>${e.location}</span></p><h3>${e.title}</h3><p>${e.text}</p>${places}${e.refs.length ? refs(e.refs) : '<div class="source-links"><a href="#image-CAMPUS04">展期依据：现场海报</a></div>'}</div><div class="event-actions">${actions.join('')}</div>`;
  }

  // 地点与历史线索示意图，不表示实际地理位置。
  function mapArtwork(city) {
    const frame='<path class="outline" d="M25 25H575V325H25Z"/>';
    if (city === 'guangzhou') return `<svg class="map-art" viewBox="0 0 600 350" preserveAspectRatio="none" aria-hidden="true">${frame}<path class="block" d="M35 35H260V135H35Z M340 35H565V135H340Z M35 195H260V310H35Z M340 195H565V310H340Z"/><path class="garden" d="M310 182H562V310H310Z"/><path class="thread" d="M160 84 Q300 75 396 102 L396 228 Q300 240 162 252"/><path class="outline" d="M44 160H558 M300 34V310"/></svg>`;
    if (city === 'nanjing') return `<svg class="map-art" viewBox="0 0 600 350" preserveAspectRatio="none" aria-hidden="true">${frame}<path class="garden" d="M40 40H375V262H40Z"/><path class="block" d="M395 40H555V120H395Z M395 145H555V235H395Z M180 280H555V310H180Z"/><path class="outline" d="M64 220 Q256 235 350 60 M80 258H375V62"/><circle class="outline" cx="258" cy="147" r="68"/><circle class="outline" cx="258" cy="147" r="83"/><path class="thread" d="M258 147 Q330 200 455 274"/></svg>`;
    return `<svg class="map-art" viewBox="0 0 600 350" preserveAspectRatio="none" aria-hidden="true">${frame}<path class="block" d="M40 40H240V95H40Z M360 40H560V95H360Z M40 255H240V310H40Z M360 255H560V310H360Z"/><path class="outline" d="M60 125H540 M60 222H540 M240 40V310 M360 40V310"/><path class="thread" d="M300 48V280"/><path class="block" d="M263 118H338V230H263Z"/></svg>`;
  }
  function renderMap() {
    const city = D.cities.find(c => c.id === S.city);
    const points = D.places.filter(p => p.city === S.city);
    $('map-title').textContent = `${city.name} · ${city.subtitle}`;
    $('map-canvas').setAttribute('aria-labelledby',`city-${S.city}`);
    $('city-tabs').querySelectorAll('button').forEach(button => {
      const active = button.dataset.city === S.city;
      button.setAttribute('aria-selected',String(active)); button.tabIndex = active ? 0 : -1;
    });
    const sublabels = {GDP01:'1922 · 团一大',GDP02:'早期活动据点',GDP03:'1920 · 成立会场',GDP04:'1923 · 团二大',GDP05:'1920 · 早期组团',GDP06:'1925 · 工运延伸'};
    $('map-canvas').innerHTML = mapArtwork(S.city) + points.map(p => `<button class="map-pin" type="button" data-pin="${p.id}" style="left:${p.x}%;top:${p.y}%" aria-label="${p.name}，${p.type}" aria-pressed="${S.place === p.id}" aria-controls="place-detail"><strong>${p.short}</strong><span>${sublabels[p.id]}</span></button>`).join('');
    const e = eventById(S.event);
    $('map-context').textContent = S.place ? city.note : `${e?.mapNote || ''} 可从下方旧址列表另选一个地点。`;
    $('place-list').innerHTML = points.map(p => `<button type="button" class="place-choice" data-place="${p.id}" aria-pressed="${S.place === p.id}" aria-controls="place-detail">${p.name}</button>`).join('');
    renderPlace();
  }
  function renderPlace() {
    const p = placeById(S.place);
    if (!p) {
      const e = eventById(S.event);
      $('place-detail').innerHTML = `<p class="eyebrow">史事的空间范围</p><h3>${esc(e.location)}</h3><p>${esc(e.mapNote)}</p><p>事件时间轴保留这条历史线索。若要继续探索具体会址，可选择广州东园、南京梅庵或上海新渔阳里。</p><div class="related-events"><button class="small-button" data-select-event="GDE07" type="button">广州东园 · 团一大</button><button class="small-button" data-select-event="GDE08" type="button">南京梅庵 · 团二大</button></div>${refs(e.refs)}`;
      return;
    }
    let reading = '';
    if (p.id === 'GDP04') reading = '<a class="text-link" href="#meian-views">阅读梅庵两时期对照</a>';
    const placePhotoLinks = {GDP03:['https://www.youtube.com/watch?v=_E9i08BqQoc','查看旧址影像']};
    const placePhotoLink = placePhotoLinks[p.id] ? external(placePhotoLinks[p.id][0],placePhotoLinks[p.id][1],'text-link') : '';
    const related = false && p.events.length ? `<div class="related-events"><span class="helper">关联事件</span>${p.events.map(id => {const e = eventById(id);return `<button class="small-button" type="button" data-select-event="${id}" data-keep-place="${p.id}" aria-pressed="${S.event === id}">${e.shortDate} · ${e.title}${S.event === id ? ' · 已选' : ''}</button>`;}).join('')}</div>` : ''; 
    $('place-detail').innerHTML = `<p class="eyebrow">${D.cities.find(c => c.id === p.city).name} · 历史旧址</p><h3>${p.name}</h3><p class="place-type">${p.type}</p><p>${p.text}</p>${p.image ? `<figure class="place-photo">${photoButton(p.image)}</figure>` : ''}${reading}${placePhotoLink}<p class="place-address"><strong>现址／定位</strong>${p.address}</p>${refs(p.refs)}${related}`;
  }
  function selectEvent(id,options={}) {
    const e=eventById(id); if(!e)return;
    S.event=e.id; syncTimeline(options.reveal !== false); renderEvent();
    $('event-detail').hidden = options.show === false;
    if(options.sync !== false)syncAddress();
  }
  function selectPlace(id,options={}) {
    const p=placeById(id); if(!p)return;
    S.city=p.city; S.place=p.id; renderMap();
  }

  renderPeriods(); renderTimeline();
  $('city-tabs').innerHTML = D.cities.map(c => `<button class="city-tab" type="button" id="city-${c.id}" data-city="${c.id}" role="tab" aria-selected="false" aria-controls="map-canvas" tabindex="-1">${c.name}</button>`).join('');
  $('period-filters').addEventListener('click',e => {
    const b=e.target.closest('[data-period]');if (!b) return;
    S.period=b.dataset.period;
    const list=visibleEvents();
    renderPeriods();renderTimeline();
    selectEvent(list.some(e=>e.id===S.event) ? S.event : list[0].id);
    $('period-filters').querySelector(`[data-period="${S.period}"]`).focus({preventScroll:true});
  });
  $('timeline-rail').addEventListener('click',e => {const b=e.target.closest('[data-event]');if(b)selectEvent(b.dataset.event);});
  $('timeline-rail').addEventListener('keydown',e => {
    if (!e.target.closest('[data-event]')) return;
    const list=visibleEvents();let index=list.findIndex(x=>x.id===e.target.dataset.event);
    if (e.key==='ArrowRight') index=Math.min(list.length-1,index+1);
    else if(e.key==='ArrowLeft')index=Math.max(0,index-1);
    else if(e.key==='Home')index=0;
    else if(e.key==='End')index=list.length-1;
    else return;
    e.preventDefault();selectEvent(list[index].id);$(list[index].id).focus({preventScroll:true});
  });
  $('event-prev').addEventListener('click',()=>stepEvent(-1));
  $('event-next').addEventListener('click',()=>stepEvent(1));
  function stepEvent(delta){const list=visibleEvents();const i=list.findIndex(e=>e.id===S.event);if(i>=0&&list[i+delta])selectEvent(list[i+delta].id);}
  $('city-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-city]');if(b)selectPlace(D.cities.find(c=>c.id===b.dataset.city).defaultPlace);});
  $('city-tabs').addEventListener('keydown',e=>{
    const b=e.target.closest('[data-city]');if(!b)return;
    let i=D.cities.findIndex(c=>c.id===b.dataset.city);
    if(e.key==='ArrowRight')i=(i+1)%D.cities.length;
    else if(e.key==='ArrowLeft')i=(i+D.cities.length-1)%D.cities.length;
    else if(e.key==='Home')i=0;
    else if(e.key==='End')i=D.cities.length-1;
    else return;
    e.preventDefault();selectPlace(D.cities[i].defaultPlace);$(`city-${D.cities[i].id}`).focus({preventScroll:true});
  });
  $('explore').addEventListener('click',e=>{
    const pin=e.target.closest('[data-pin]');
    if(pin){selectPlace(pin.dataset.pin);$('map-canvas').querySelector(`[data-pin="${S.place}"]`).focus({preventScroll:true});return;}
    const p=e.target.closest('[data-place]');
    if(p){const inList=Boolean(p.closest('#place-list'));selectPlace(p.dataset.place);if(inList)$('place-list').querySelector(`[data-place="${S.place}"]`).focus({preventScroll:true});return;}
    const event=e.target.closest('[data-select-event]');if(event)selectEvent(event.dataset.selectEvent,{place:event.dataset.keepPlace});
  });

  // 仅鼠标拖动；触屏保留原生滚动，按钮／方向键提供同等功能。
  const rail=$('timeline-rail');let drag=null;let suppressClickUntil=0;
  rail.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)drag={id:e.pointerId,x:e.clientX,left:rail.scrollLeft,moved:false};});
  rail.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>6){drag.moved=true;rail.classList.add('dragging');if(!rail.hasPointerCapture(e.pointerId))rail.setPointerCapture(e.pointerId);}
    if(drag.moved){e.preventDefault();rail.scrollLeft=drag.left-dx;}
  });
  const endDrag=e=>{if(!drag)return;if(drag.moved)suppressClickUntil=Date.now()+250;if(rail.hasPointerCapture(drag.id))rail.releasePointerCapture(drag.id);drag=null;rail.classList.remove('dragging');};
  rail.addEventListener('pointerup',endDrag);rail.addEventListener('pointercancel',endDrag);
  rail.addEventListener('pointerleave',e=>{if(drag&&!drag.moved)endDrag(e);});
  rail.addEventListener('click',e=>{if(Date.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation();}},true);

  // 文献筛选与原生details：可用键盘展开，深链接会自动显示目标档案。
  const archiveCategories=[['all','全部文献'],['periodical','团刊'],['document','书信与档案'],['rules','会议文件']];
  let archiveCategory='all';
  $('archive-filters').innerHTML=archiveCategories.map(([id,label])=>`<button class="filter-button" type="button" data-category="${id}" aria-pressed="${id==='all'}">${label}</button>`).join('');
  $('archive-grid').innerHTML=D.archives.map(a=>`<details class="archive-card" id="archive-${a.id}" data-category="${a.category}"><summary><span class="archive-type">${a.tag}</span><h3>${a.title}</h3><p>${a.summary}</p></summary><div class="archive-body"><p>${a.text}</p>${a.image ? `<figure><img src="${imagePath(a.image)}" alt="${esc(D.images[a.image].alt)}" loading="lazy"></figure>` : ''}<div class="archive-actions">${external(a.id==='GD05'?'https://youth.fudan.edu.cn/c1/be/c36930a442814/page.htm':a.id==='GD06'?'https://huacheng.gz-cmc.com/pages/2021/06/22/e46cd525109b4d54aef958808fe24ef3.html':D.sources[a.refs[0]].url,'查看原出处','text-link')}</div></div></details>`).join('');
  function filterArchives(category){
    archiveCategory=category;let count=0;
    $('archive-grid').querySelectorAll('details').forEach(el=>{el.hidden=category!=='all'&&el.dataset.category!==category;if(!el.hidden)count++;});
    $('archive-filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
    $('archive-count').textContent=`当前显示 ${count} 份文献。`;
  }
  filterArchives('all');
  $('archive-filters').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(b)filterArchives(b.dataset.category);});
  function openAncestors(el){let parent=el;while(parent){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement;}}

  document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{
    $('compare-grid').dataset.view=button.dataset.view;
    document.querySelectorAll('[data-view].filter-button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  }));
  $('source-list').innerHTML=Object.entries(D.sources).map(([id,s])=>`<li id="source-${id}"><span class="source-code">${id}</span><div>${external(s.url,s.title)}<small>${s.org}</small></div></li>`).join('');
  if ($('image-source-list')) $('image-source-list').innerHTML=Object.entries(D.images).map(([id,img])=>`<article class="image-source-item" id="image-${id}"><h3>${img.caption}</h3><p>${img.credit}</p>${img.url||img.source ? external(img.url||D.sources[img.source].url,'原图／报道出处'):''}${img.license?external(img.license,'CC BY-SA 4.0 许可'):''}</article>`).join('');

  // 一个共享阅读器承载照片与真实文献细节；不把缺失图像制作成仿造原件。
  const dialog=$('image-dialog');
  const groups=[['CAMPUS01','CAMPUS03','CAMPUS04'],['GD02','GD03'],['GD04','GD07'],['GD21','GD01','GD22','GD23']];
  let gallery=[],photoIndex=0,zoom=1,baseWidth=0,hotspot=-1,invoker=null,renderToken=0;
  function currentPhoto(){return D.images[gallery[photoIndex]];}
  function currentHotspots(){return D.archives.find(a=>a.image===gallery[photoIndex])?.hotspots || [];}
  function updateZoom(center=false){
    const img=$('viewer-image'),stage=$('viewer-stage');if(!img.naturalWidth)return;
    const pad=window.innerWidth<=760?20:32;
    baseWidth=Math.max(1,Math.min(stage.clientWidth-pad,(stage.clientHeight-pad)*img.naturalWidth/img.naturalHeight));
    $('viewer-canvas').style.width=`${baseWidth*zoom}px`;
    $('zoom-label').textContent=`${Math.round(zoom*100)}%`;
    $('zoom-out').disabled=zoom<=.5;$('zoom-in').disabled=zoom>=3;
    if(center){
      const h=currentHotspots()[hotspot];
      if(h){stage.scrollLeft=baseWidth*zoom*h.x/100-stage.clientWidth/2;stage.scrollTop=baseWidth*zoom*img.naturalHeight/img.naturalWidth*h.y/100-stage.clientHeight/2;}
      else {stage.scrollLeft=Math.max(0,(stage.scrollWidth-stage.clientWidth)/2);stage.scrollTop=Math.max(0,(stage.scrollHeight-stage.clientHeight)/2);}
    }
  }
  function selectHotspot(index,center=true){
    const points=currentHotspots();hotspot=index>=0&&index<points.length?index:-1;
    $('hotspot-buttons').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.detail)===hotspot)));
    const marker=$('viewer-marker');marker.hidden=hotspot<0;
    if(hotspot>=0){const h=points[hotspot];marker.style.left=`${h.x}%`;marker.style.top=`${h.y}%`;marker.textContent=hotspot+1;$('hotspot-note').textContent=h.text;if(center)updateZoom(true);}
    else $('hotspot-note').textContent='选择一处细节，在图上定位并阅读说明。';
  }
  async function renderPhoto(wantedHotspot=-1){
    const token=++renderToken,id=gallery[photoIndex],img=D.images[id];zoom=1;hotspot=-1;
    $('viewer-title').textContent=img.alt;$('viewer-count').textContent=`${photoIndex+1} / ${gallery.length}`;
    $('photo-prev').disabled=photoIndex===0;$('photo-next').disabled=photoIndex===gallery.length-1;
    $('viewer-caption').innerHTML=`${esc(img.caption)} <a href="guangdong-image-credits.html#image-${id}" target="_blank" rel="noopener noreferrer">图片来源</a>`;
    const points=currentHotspots();$('hotspot-tools').hidden=!points.length;
    $('hotspot-buttons').innerHTML=points.map((h,i)=>`<button type="button" data-detail="${i}" aria-pressed="false">${i+1} · ${h.label}</button>`).join('');
    selectHotspot(-1,false);
    $('viewer-image').alt=img.alt;$('viewer-image').src=imagePath(id);
    try{await $('viewer-image').decode();}catch(_){$('viewer-caption').textContent='图像未能载入，请检查素材目录是否完整。';}
    if(token!==renderToken||!dialog.open)return;
    updateZoom(true);if(wantedHotspot>=0)selectHotspot(wantedHotspot);
  }
  function openPhoto(id,detail=-1,button=null){
    if(!D.images[id])return;
    invoker=button||document.activeElement;gallery=groups.find(g=>g.includes(id))||[id];photoIndex=gallery.indexOf(id);
    if(!dialog.open)dialog.showModal();document.body.classList.add('modal-open');renderPhoto(detail);
  }
  document.addEventListener('click',e=>{const b=e.target.closest('button[data-photo]');if(b)openPhoto(b.dataset.photo,b.dataset.hotspot===undefined?-1:Number(b.dataset.hotspot),b);});
  $('viewer-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{++renderToken;document.body.classList.remove('modal-open');if(invoker?.isConnected&&!invoker.closest('[hidden]'))invoker.focus({preventScroll:true});});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  $('photo-prev').addEventListener('click',()=>changePhoto(-1));$('photo-next').addEventListener('click',()=>changePhoto(1));
  function changePhoto(delta){if(gallery[photoIndex+delta]){photoIndex+=delta;renderPhoto();}}
  function changeZoom(delta){zoom=Math.max(.5,Math.min(3,Math.round((zoom+delta)*100)/100));updateZoom(true);}
  $('zoom-in').addEventListener('click',()=>changeZoom(.25));$('zoom-out').addEventListener('click',()=>changeZoom(-.25));
  $('zoom-reset').addEventListener('click',()=>{zoom=1;updateZoom(true);});
  $('hotspot-buttons').addEventListener('click',e=>{const b=e.target.closest('[data-detail]');if(b)selectHotspot(Number(b.dataset.detail));});
  dialog.addEventListener('keydown',e=>{if(e.target===$('viewer-stage')&&['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))return;if(e.key==='ArrowRight'){e.preventDefault();changePhoto(1);}else if(e.key==='ArrowLeft'){e.preventDefault();changePhoto(-1);}else if(e.key==='+'||e.key==='='){e.preventDefault();changeZoom(.25);}else if(e.key==='-'){e.preventDefault();changeZoom(-.25);}});
  window.addEventListener('resize',()=>{if(dialog.open)updateZoom();});

  // URL入口可直达人物关联的会址；档案与出处的深链接会展开折叠内容。
  function revealHash(hash,scroll=false){
    let id;try{id=decodeURIComponent(hash.replace(/^#/,''));}catch(_){return false;}
    if(id==='dongyuan'||id==='meian'){
      const p=D.places.find(p=>p.alias===id);selectEvent(p.primary,{place:p.id,sync:false});if(scroll)scrollToExplore();return true;
    }
    if(eventById(id)){selectEvent(id,{sync:false});if(scroll)scrollToExplore();return true;}
    const el=$(id);if(!el)return false;
    if(id.startsWith('archive-')){filterArchives('all');el.open=true;}
    openAncestors(el);
    if(scroll)requestAnimationFrame(()=>el.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'}));
    return false;
  }
  function restoreLocation(scroll=false){
    const url=new URL(location.href),p=placeById(url.searchParams.get('place')),e=eventById(url.searchParams.get('event'));
    const special=/^#(?:dongyuan|meian|GDE\d{2})$/.test(url.hash);
    if(special){renderMap();revealHash(url.hash,scroll);return;}
    if(e)selectEvent(e.id,{place:p?.id,sync:false});
    else if(p)selectPlace(p.id,{sync:false});
    else selectEvent('GDE07',{sync:false,show:false});
    renderMap();
    if(url.hash)revealHash(url.hash,scroll);
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');if(!a)return;
    const hash=a.getAttribute('href');
    if(/^#(?:dongyuan|meian|GDE\d{2})$/.test(hash)){
      e.preventDefault();try{history.pushState(null,'',hash);}catch(_){location.hash=hash;}
      revealHash(hash,true);
    }else revealHash(hash,false);
  });
  window.addEventListener('hashchange',()=>revealHash(location.hash,true));
  window.addEventListener('popstate',()=>restoreLocation(true));
  restoreLocation(false);
  if(location.hash)requestAnimationFrame(()=>revealHash(location.hash,true));

  const navLinks=[...document.querySelectorAll('.chapter-nav a')];
  let navFrame=false;
  function updateChapter(){
    navFrame=false;let current='';
    for(const a of navLinks){const el=$(a.hash.slice(1));if(el&&el.getBoundingClientRect().top<=145)current=a.hash;}
    navLinks.forEach(a=>{const active=a.hash===current;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  }
  window.addEventListener('scroll',()=>{if(!navFrame){navFrame=true;requestAnimationFrame(updateChapter);}},{passive:true});
  updateChapter();
})();
