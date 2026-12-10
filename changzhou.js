/* 无构建依赖；所有数据本地加载，支持直接双击HTML打开。 */
(() => {
  'use strict';
  const D = window.CHANGZHOU_DATA;
  if (!D) return;
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const external = (url, title, cls = '') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`;
  const refs = ids => ids.map(id => `<a href="#source-${id}">${esc(id)} · ${esc(D.sources[id]?.title.split(/\s+/).slice(0,1).join('') || '资料来源')}</a>`).join('');
  const names = ids => ids.map(id => id === 'zhou' ? '周恩来' : D.people.find(p => p.id === id)?.name).join('、');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollTo = el => el.scrollIntoView({behavior: reducedMotion ? 'instant' : 'smooth', block:'start'});
  const photo = name => `assets/changzhou/${name}`;
  const indices = Object.fromEntries(D.people.map(p => [p.id, 0]));
  let person = D.people[0];
  let archiveFilter = 'all';

  // E成员接入后，只需把下列两个相对地址换成真实专题锚点。
  // 当前均指向已存在的首页广东展览卡，节点史实在本页保留。
  const companionRoutes = {dongyuan:'guangdong.html#dongyuan', meian:'guangdong.html#meian'};
  function crossLink(key) {
    const place = key === 'dongyuan' ? '广州东园' : '南京梅庵';
    return `<div class="cross-museum"><p>继续沿${place}的线索，了解早期建团历史。</p><a href="${companionRoutes[key]}">查看广东建团史展览入口</a></div>`;
  }

  $('person-tabs').innerHTML = D.people.map(p => `<button class="person-tab" id="tab-${p.id}" role="tab" aria-selected="false" aria-controls="biography" tabindex="-1" data-person="${p.id}" type="button"><img src="${photo(p.image)}" width="78" height="102" alt=""><span><strong>${p.name}</strong><span>${p.years}</span><em>查看人物生平</em></span></button>`).join('');
  function syncAddress() {
    const url = new URL(window.location.href);
    url.searchParams.set('person', person.id);
    url.searchParams.set('event', indices[person.id]);
    try { window.history.replaceState(null, '', url); } catch (_) { /* 部分file协议环境不允许history写入，阅读照常。 */ }
  }
  function selectPerson(id, options = {}) {
    const next = D.people.find(p => p.id === id);
    if (!next) return;
    person = next;
    if (Number.isInteger(options.event)) indices[id] = Math.max(0, Math.min(options.event, next.events.length - 1));
    document.querySelectorAll('.person-tab').forEach(button => {
      const active = button.dataset.person === id;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    $('biography').setAttribute('aria-labelledby', `tab-${id}`);
    $('person-years').textContent = `${person.years} · ${person.origin}`;
    $('person-theme').textContent = person.theme;
    $('person-summary').textContent = person.summary;
    $('person-sources').innerHTML = refs(person.refs);
    $('person-story-link').href = `#story-${id}`;
    $('timeline-rail').innerHTML = person.events.map((event,i) => `<button class="event-node" type="button" data-index="${i}" aria-pressed="false" tabindex="-1" aria-controls="event-detail"><time>${esc(event.date)}</time><strong>${esc(event.title)}</strong></button>`).join('');
    selectEvent(indices[id], {sync: options.sync !== false, reveal:false, show: Number.isInteger(options.event)});
    if (options.focus) $(`tab-${id}`).focus({preventScroll:true});
    if (options.scroll) scrollTo($('people'));
  }
  function selectEvent(index, options = {}) {
    const i = Math.max(0, Math.min(index, person.events.length - 1));
    indices[person.id] = i;
    const event = person.events[i];
    $('timeline-rail').querySelectorAll('.event-node').forEach((node,j) => {
      node.setAttribute('aria-pressed', String(i === j)); node.tabIndex = i === j ? 0 : -1;
    });
    $('event-detail').innerHTML = `<p class="event-meta"><span>${esc(event.date)}</span><span>${esc(event.place)}</span></p><h4>${esc(event.title)}</h4><p>${esc(event.body)}</p><div class="inline-sources">${refs(event.refs)}</div>${event.cross ? crossLink(event.cross) : ''}`;
    $('event-detail').hidden = options.show === false;
    const active = $('timeline-rail').children[i];
    if (options.reveal !== false) revealNode(active);
    else $('timeline-rail').scrollLeft = Math.max(0, active.offsetLeft - 16);
    if (options.focus) active.focus({preventScroll:true});
    if (options.sync !== false) syncAddress();
  }
  function revealNode(node) {
    const rail = $('timeline-rail');
    const left = node.offsetLeft;
    rail.scrollTo({left:Math.max(0,left - (rail.clientWidth - node.clientWidth)/2),behavior:reducedMotion?'instant':'smooth'});
  }
  $('person-tabs').addEventListener('click', event => {
    const tab = event.target.closest('[data-person]');
    if (tab) selectPerson(tab.dataset.person);
  });
  $('person-tabs').addEventListener('keydown', event => {
    const idx = D.people.findIndex(p => p.id === person.id);
    let next;
    if (event.key === 'ArrowRight') next = (idx+1)%D.people.length;
    if (event.key === 'ArrowLeft') next = (idx+D.people.length-1)%D.people.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = D.people.length-1;
    if (next !== undefined) { event.preventDefault(); selectPerson(D.people[next].id, {focus:true}); }
  });
  $('timeline-rail').addEventListener('click', event => {
    const node = event.target.closest('[data-index]');
    if (node) selectEvent(Number(node.dataset.index));
  });
  $('timeline-rail').addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowLeft') next = indices[person.id]-1;
    if (event.key === 'ArrowRight') next = indices[person.id]+1;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = person.events.length-1;
    if (next !== undefined) { event.preventDefault(); selectEvent(next, {focus:true}); }
  });
  // 鼠标拖动不抢走纵向滚动；触屏沿用浏览器原生滑动。
  let drag = null, suppressClick = false;
  const rail = $('timeline-rail');
  rail.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = {x:event.clientX, left:rail.scrollLeft, id:event.pointerId, moved:false};
    suppressClick = false;
  });
  rail.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const distance = event.clientX - drag.x;
    if (Math.abs(distance) > 7 && !drag.moved) {
      drag.moved = true; suppressClick = true;
      rail.setPointerCapture(event.pointerId); rail.classList.add('dragging');
    }
    if (drag.moved) { event.preventDefault(); rail.scrollLeft = drag.left-distance; }
  });
  const endDrag = () => { drag = null; rail.classList.remove('dragging'); };
  rail.addEventListener('pointerup', endDrag); rail.addEventListener('pointercancel', endDrag);
  rail.addEventListener('lostpointercapture', endDrag);
  window.addEventListener('pointerup', endDrag);
  rail.addEventListener('click', event => { if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); suppressClick=false; } }, true);

  $('story-grid').innerHTML = D.people.map(p => `<article class="story-card" id="story-${p.id}"><p class="story-person">${p.name}</p><h3>${p.storyTitle}</h3><p>${p.story}</p><div class="inline-sources">${refs(p.storyRefs)}</div></article>`).join('');
  document.addEventListener('click', event => {
    const personLink = event.target.closest('[data-go-person]');
    if (personLink) { event.preventDefault(); selectPerson(personLink.dataset.goPerson, {event:Number(personLink.dataset.event), scroll:true}); }
    const archiveLink = event.target.closest('[data-open-archive]');
    if (archiveLink) { event.preventDefault(); openArchive(archiveLink.dataset.openArchive); }
  });

  $('relation-events').innerHTML = D.relationEvents.map(item => `<button class="filter-button" data-relation-event="${item.id}" aria-pressed="false" type="button">${item.title}</button>`).join('');
  $('relation-list').innerHTML = D.relations.map(item => `<button class="relation-choice" data-relation="${item.id}" aria-pressed="false" type="button"><strong>${esc(item.pair.replace(' ↔ ', '与'))}</strong>${esc(item.label)}</button>`).join('');
  function highlightGraph(people, relationId = null) {
    document.querySelectorAll('.graph-node').forEach(node => {
      const active=people.includes(node.dataset.node);
      node.classList.toggle('active', active); node.setAttribute('aria-pressed',String(active));
    });
    document.querySelectorAll('[data-edge]').forEach(path => {
      const relation = D.relations.find(r => r.id === path.dataset.edge);
      const active = relationId ? path.dataset.edge === relationId : relation.people.every(id => people.includes(id));
      path.classList.toggle('active',active);
    });
  }
  function setRelationState(eventId, relationId) {
    document.querySelectorAll('[data-relation-event]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.relationEvent === eventId)));
    document.querySelectorAll('[data-relation]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.relation === relationId)));
  }
  function selectRelationEvent(id) {
    const item = D.relationEvents.find(x => x.id === id);
    if (!item) return;
    setRelationState(id, null); highlightGraph(item.people);
    $('relation-detail').innerHTML = `<p class="eyebrow">${esc(item.date)} · ${esc(item.place)}</p><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p><p class="participants">相关人物：${names(item.people)}</p><div class="inline-sources">${refs(item.refs)}</div>${item.cross ? crossLink(item.cross) : ''}`;
  }
  function selectRelation(id) {
    const item = D.relations.find(x => x.id === id);
    if (!item) return;
    setRelationState(null,id); highlightGraph(item.people,id);
    $('relation-detail').innerHTML = `<p class="eyebrow">${esc(item.pair)}</p><h3>${esc(item.label)}</h3><p>${esc(item.body)}</p><div class="inline-sources">${refs(item.refs)}</div>`;
  }
  $('relation-events').addEventListener('click', e => { const b=e.target.closest('[data-relation-event]'); if(b) selectRelationEvent(b.dataset.relationEvent); });
  $('relation-list').addEventListener('click', e => { const b=e.target.closest('[data-relation]'); if(b) selectRelation(b.dataset.relation); });
  $('relation-graph').addEventListener('click', e => {
    const node = e.target.closest('[data-node]');
    if (!node) return;
    const id=node.dataset.node;
    setRelationState(null,null); highlightGraph([id]);
    if(id==='zhou') {
      $('relation-detail').innerHTML = `<p class="eyebrow">历史交集</p><h3>周恩来与三杰</h3><p>从与瞿秋白共同处理档案，到同张太雷经历的革命活动，再到与恽代英参与南昌起义前委工作，沿着下方关系卡逐一阅读他们并肩奋斗的历史。</p><div class="inline-sources">${refs(['C08','C12'])}</div>`;
    } else {
      const p=D.people.find(x=>x.id===id);
      $('relation-detail').innerHTML=`<p class="eyebrow">${p.years}</p><h3>${p.name}</h3><p>${p.summary}</p><div class="inline-sources">${refs(p.refs)}</div><p><a class="text-link" href="#people" data-go-person="${p.id}" data-event="0">阅读人物生平</a></p>`;
    }
  });

  D.archives.find(item=>item.id==='CZD1').image='CZD1_file_reference.jpg';
  D.archives.find(item=>item.id==='CZD1').imageCaption='《文件处置办法》（部分），图片见新民晚报报道；公开使用需核对授权。';
  $('archive-grid').innerHTML = D.archives.map(item => `<details class="archive-card" id="${item.id}" data-archive-person="${item.person}"><summary><span class="archive-type">${names([item.person])} · ${item.type}</span><h3>${item.title}</h3><span class="archive-summary">${item.summary}</span></summary><div class="archive-body"><p>${item.body}</p>${item.image?`<figure><img src="${photo(item.image)}" alt="${esc(item.title)}史料图" loading="lazy"></figure>`:`<p class="archive-image-ref">${external(({CZD1:'https://paper.xinmin.cn/html/xmwb/2019-09-22/17/43691.html',CZD2:'https://www.xinhuanet.com/local/20240423/c5bcf70e721e4d53850b189a6e5ed477/c.html',CZD3:'https://news.tju.edu.cn/info/1005/213859.htm',CZD4:'https://news.tju.edu.cn/info/1005/246609.htm'})[item.id],item.id==='CZD2'?'查看相关报道（提及著作）':'查看相关史料影像','text-link')}</p>`}<div class="inline-sources">${refs(item.refs)}</div>${external(item.link || D.sources[item.refs[0]].url,item.linkLabel || '前往原出处阅读','text-link')}</div></details>`).join('');
  function openArchive(id) {
    const item = D.archives.find(x=>x.id===id); if(!item)return;
    const card=$(id); card.open=true; scrollTo(card);
    card.querySelector('summary').focus({preventScroll:true});
  }
  $('source-list').innerHTML = Object.entries(D.sources).map(([id,item])=>`<li id="source-${id}"><span class="source-code">${id}</span>${external(item.url,item.title)}</li>`).join('');

  const gallery = [
    {file:'1118-33.jpg',caption:'2026年11月18日至25日校园巡展：东南大学四牌楼校区中央大道上的常州三杰专题展展线。'},
    {file:'1118-38.jpg',caption:'2026年11月校园巡展：《热血同行 时代先锋——周恩来与“常州三杰”》现场导览。'},
    {file:'1118-36.jpg',caption:'2026年11月校园巡展：周恩来与常州三杰校园巡展活动合影。'},
  ];
  let galleryIndex=0, zoom=1, galleryOpener=null;
  const dialog=$('image-dialog');
  function setZoom(value) {
    zoom=Math.max(1,Math.min(3,value));
    const stage=dialog.querySelector('.dialog-image-stage');
    stage.classList.toggle('zoomed',zoom>1);
    $('dialog-image').style.width=`${zoom*100}%`;
    $('zoom-label').textContent=`${Math.round(zoom*100)}%`;
    $('zoom-out').disabled=zoom===1;$('zoom-in').disabled=zoom===3;
    if(zoom===1){stage.scrollTop=0;stage.scrollLeft=0;}
  }
  function showPhoto(index) {
    galleryIndex=(index+gallery.length)%gallery.length;
    const item=gallery[galleryIndex];
    $('dialog-image').src=photo(item.file);$('dialog-image').alt=item.caption;
    $('image-caption').textContent=item.caption;
    $('gallery-count').textContent=`照片 ${galleryIndex+1} / ${gallery.length}`;setZoom(1);
  }
  document.querySelectorAll('[data-gallery]').forEach(button=>button.addEventListener('click',()=>{
    galleryOpener=button;showPhoto(Number(button.dataset.gallery));dialog.showModal();document.body.classList.add('modal-open');
  }));
  $('dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{document.body.classList.remove('modal-open');galleryOpener?.focus({preventScroll:true});});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  $('gallery-prev').addEventListener('click',()=>showPhoto(galleryIndex-1));$('gallery-next').addEventListener('click',()=>showPhoto(galleryIndex+1));
  $('zoom-in').addEventListener('click',()=>setZoom(zoom+.5));$('zoom-out').addEventListener('click',()=>setZoom(zoom-.5));$('zoom-reset').addEventListener('click',()=>setZoom(1));
  dialog.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'){e.preventDefault();showPhoto(galleryIndex-1);}
    if(e.key==='ArrowRight'){e.preventDefault();showPhoto(galleryIndex+1);}
  });

  const chapters=[...document.querySelectorAll('.chapter-nav a')];
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){chapters.forEach(a=>{const active=a.hash===`#${entry.target.id}`;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}});},{rootMargin:'-80px 0px -55% 0px',threshold:0});
    chapters.forEach(a=>{const el=document.querySelector(a.hash);if(el)observer.observe(el);});
  }
  function loadAddress(){
    const params=new URLSearchParams(window.location.search);
    const id=D.people.some(p=>p.id===params.get('person'))?params.get('person'):'qu';
    const index=Number.parseInt(params.get('event'),10);
    selectPerson(id,Number.isFinite(index)?{event:index,sync:false}:{sync:false});
    if(D.archives.some(item=>`#${item.id}`===window.location.hash))openArchive(window.location.hash.slice(1));
  }
  window.addEventListener('popstate',loadAddress);
  selectRelationEvent('shangda');loadAddress();
})();
