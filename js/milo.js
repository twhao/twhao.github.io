'use strict';
(function(){
// 完整样式可能早于 defer 脚本到达，也可能仍在下载。
const stylesheet=document.head.querySelector('link[data-milo-css]');
if(stylesheet){
  const activate=()=>{stylesheet.media='all'};
  if(stylesheet.sheet)activate();
  else stylesheet.addEventListener('load',activate,{once:true});
}
const messages = JSON.parse(document.body.dataset.miloMessages || '{}');
const root = document.documentElement,
  system = window.matchMedia?.('(prefers-color-scheme:dark)') || { matches: false };
function readMode(fallback) {
  try {
    const stored = localStorage.getItem('milo-appearance') || localStorage.getItem('blog-appearance');
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return fallback;
  }
}
let mode = readMode('system'), unsavedMode = false;
const toggle = document.querySelector('.appearance-button'),
  menu = document.querySelector('.appearance-menu');
function apply() {
  const resolved = mode === 'system' ? (system.matches ? 'dark' : 'light') : mode;
  root.dataset.mode = resolved;
  toggle?.setAttribute(
    'aria-label',
    messages['appearance' + (mode === 'system' ? 'System' : '') + (resolved === 'dark' ? 'Dark' : 'Light')]
  );
  menu
    ?.querySelectorAll('[data-mode]')
    .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
}
function close(restore = false) {
  const open = menu && !menu.hidden;
  if (menu) menu.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
  if (open && restore) toggle?.focus();
}
apply();
addEventListener('pageshow', event => {
  if (!event.persisted) return;
  if (!unsavedMode) mode = readMode(mode);
  apply();
});
if (system.addEventListener) system.addEventListener('change', apply);
else system.addListener?.(apply);
toggle?.addEventListener('click', () => {
  closeSearch(false);
  menu.hidden = !menu.hidden;
  toggle.setAttribute('aria-expanded', String(!menu.hidden));
});
menu?.addEventListener('click', e => {
  const choice = e.target.closest('[data-mode]');
  if (!choice) return;
  mode = choice.dataset.mode;
  try {
    localStorage.setItem('milo-appearance', mode);
    unsavedMode = false;
  } catch {
    unsavedMode = true;
  }
  apply();
  close();
  toggle.focus();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.isComposing) {
    close(menu?.contains(document.activeElement));
    if (navSearch?.classList.contains('open')) {
      e.preventDefault();
      closeSearch(true);
    }
  }
});
document.querySelector('.appearance')?.addEventListener('keydown', e => {
  if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  closeSearch(false);
  const choices = [...menu.querySelectorAll('button')],
    i = choices.indexOf(document.activeElement);
  menu.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  choices[
    i < 0
      ? e.key === 'ArrowDown'
        ? 0
        : choices.length - 1
      : (i + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length
  ]?.focus();
});
document.querySelector('.appearance')?.addEventListener('focusout', e => {
  if (!e.currentTarget.contains(e.relatedTarget)) close();
});
const searchButton = document.querySelector('.search-toggle'),
  navSearch = document.querySelector('.nav-search'),
  navInput = navSearch?.querySelector('input'),
  searchControl = document.querySelector('.search-control');
function closeSearch(restore = false) {
  if (!navSearch?.classList.contains('open')) return;
  const focused = navSearch.contains(document.activeElement);
  if (restore || focused) searchButton?.focus({ preventScroll: true });
  navSearch.classList.remove('open');
  navSearch.setAttribute('aria-hidden', 'true');
  navSearch.setAttribute('inert', '');
  navInput.disabled = true;
  searchButton?.setAttribute('aria-expanded', 'false');
  searchButton?.setAttribute('aria-label', messages.searchOpen);
}
searchButton?.addEventListener('click', () => {
  if (navSearch.classList.contains('open')) return closeSearch(true);
  close();
  navSearch.removeAttribute('inert');
  navInput.disabled = false;
  navSearch.setAttribute('aria-hidden', 'false');
  navSearch.classList.add('open');
  searchButton.setAttribute('aria-expanded', 'true');
  searchButton.setAttribute('aria-label', messages.searchClose);
  navInput.focus({ preventScroll: true });
});
document.addEventListener('click', e => {
  if (!e.target.closest('.appearance')) close();
  if (!e.target.closest('.search-control')) closeSearch(false);
});
searchControl?.addEventListener('focusout', e => {
  if (e.relatedTarget && !searchControl.contains(e.relatedTarget)) closeSearch(false);
});

const stickyNav=document.querySelector('.topbar');
const tooltipTargets=document.querySelectorAll('[data-tooltip]');
if(tooltipTargets.length){
  const tip=document.createElement('div');
  tip.className='milo-tooltip';
  tip.id='milo-tooltip';
  tip.setAttribute('role','tooltip');
  document.body.append(tip);
  let active,timer;
  function hideTip(){
    clearTimeout(timer);
    active?.removeAttribute('aria-describedby');
    active=null;
    tip.classList.remove('is-visible');
  }
  function positionTip(){
    if(!active || !tip.classList.contains('is-visible'))return;
    const anchor=(active.querySelector('svg') || active).getBoundingClientRect();
    const {width,height}=tip.getBoundingClientRect();
    const gap=8,topLimit=(stickyNav?.getBoundingClientRect().bottom || 0)+gap;
    const left=anchor.left+(anchor.width-width)/2;
    const above=anchor.top-height-gap;
    const below=above<topLimit;
    if(anchor.bottom<=topLimit-gap || anchor.top>=innerHeight || (below && anchor.bottom+gap+height>innerHeight)){
      hideTip();
      return;
    }
    tip.classList.toggle('is-below',below);
    tip.style.left=Math.max(gap,Math.min(left,document.documentElement.clientWidth-width-gap))+'px';
    tip.style.top=(below?anchor.bottom+gap:above)+'px';
  }
  function showTip(target,delay){
    if(active===target && tip.classList.contains('is-visible'))return;
    hideTip();
    active=target;
    const reveal=()=>{
      tip.textContent=target.dataset.tooltip;
      if(tip.textContent!==target.getAttribute('aria-label'))target.setAttribute('aria-describedby',tip.id);
      tip.classList.add('is-visible');
      positionTip();
    };
    if(delay)timer=setTimeout(reveal,delay);
    else reveal();
  }
  for(const target of tooltipTargets){
    target.addEventListener('pointerenter',event=>{
      if(event.pointerType==='mouse')showTip(target,300);
    });
    target.addEventListener('pointerleave',event=>{
      if(active===target && !tip.contains(event.relatedTarget) && !target.matches(':focus-visible'))hideTip();
    });
    target.addEventListener('focus',()=>{if(target.matches(':focus-visible'))showTip(target,0)});
    target.addEventListener('blur',()=>{if(active===target)hideTip()});
  }
  tip.addEventListener('pointerleave',event=>{
    if(active && !active.contains(event.relatedTarget) && !active.matches(':focus-visible'))hideTip();
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape')hideTip()});
  document.addEventListener('pointerdown',hideTip);
  addEventListener('blur',hideTip);
  addEventListener('resize',positionTip);
  addEventListener('scroll',()=>{if(active?.matches(':focus-visible'))positionTip();else hideTip()},{passive:true});
}

// Keep the header in normal flow so hiding the second row never moves the article.
if(stickyNav){
  const mobile=matchMedia('(max-width:800px)');
  let lastY=0,travel=0;
  function showNav(){
    resetNav(mobile.matches?Math.max(0,scrollY):0);
  }
  function resetNav(y){
    lastY=y;
    stickyNav.classList.remove('is-collapsed');
    travel=0;
  }
  function updateNav(){
    // Ignore elastic overscroll and changes in the visual viewport.
    const y=Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));
    // A tap can leave focus on a first-row button after its panel closes.
    // Keep keyboard focus and the second-row links visible when scrolling.
    const keepFocus=stickyNav.querySelector(':focus-visible, .navlinks:focus-within');
    // 面板打开时保持原有折叠状态，避免软键盘引起的滚动展开导航。
    if(y>0 && (navSearch?.classList.contains('open') || (menu && !menu.hidden))){
      lastY=y;
      travel=0;
      return;
    }
    if(y<=0 || keepFocus){
      resetNav(y);
      return;
    }
    const delta=y-lastY;
    lastY=y;
    if(!delta)return;
    if(Math.sign(delta)!==Math.sign(travel))travel=0;
    travel+=delta;
    if(travel<=-18)resetNav(y);
    else if(y>stickyNav.offsetHeight && travel>=32)stickyNav.classList.add('is-collapsed');
  }
  function syncMobileNav(event){
    if(event)showNav();
    if(mobile.matches)addEventListener('scroll',updateNav,{passive:true});
    else removeEventListener('scroll',updateNav);
  }
  syncMobileNav();
  if(mobile.addEventListener)mobile.addEventListener('change',syncMobileNav);
  else mobile.addListener?.(syncMobileNav);
  addEventListener('pageshow',event=>{if(event.persisted || location.hash)showNav()});
  function syncStickyOffset(){
    const height=stickyNav.offsetHeight+'px';
    const previous=root.style.getPropertyValue('--milo-nav-height');
    if(previous===height)return;
    // 字体加载可能在原生锚点跳转之后改变顶栏高度。只跟随仍贴在旧位置的标题。
    let target;
    if(previous && mobile.matches && location.hash){
      // pushState 更新 hash 时不一定更新 CSS :target。
      try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch{}
    }
    const aligned=target?.matches('#post-content :is(h1,h2,h3,h4,h5,h6)') &&
      Math.abs(target.getBoundingClientRect().top-parseFloat(previous)-16)<=1;
    root.style.setProperty('--milo-nav-height',height);
    if(aligned)target.scrollIntoView({block:'start',behavior:'instant'});
    if(previous)showNav();
  }
  // 原生锚点跳转前必须确定顶栏高度。普通首页等首次布局完成后再测量。
  if(location.hash)syncStickyOffset();
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(syncStickyOffset).observe(stickyNav,{box:'border-box'});
  else {
    if(!location.hash)syncStickyOffset();
    if(mobile.matches || document.querySelector('.sidebar-sticky.is-sticky,.toc-sidebar'))addEventListener('resize',syncStickyOffset);
  }
  function revealNavOutsideTools(event){
    if(!event.target.closest('.search-control, .appearance'))showNav();
  }
  stickyNav.addEventListener('focusin',revealNavOutsideTools);
  // 目录跳转后从新位置重新累计手动滚动距离。
  document.getElementById('post-content')?.addEventListener('focusin',event=>{
    if(mobile.matches && event.target.matches('h1,h2,h3,h4,h5,h6'))showNav();
  });
  // Reveal the links before Tab moves focus into the second row.
  document.addEventListener('keydown',event=>{if(event.key==='Tab')showNav()});
  stickyNav.addEventListener('click',revealNavOutsideTools);

}
const sections = new Map();
document.querySelectorAll('.toc a').forEach(a => {
  let h;
  try {
    h = document.getElementById(decodeURIComponent(a.hash.slice(1)));
  } catch (e) {}
  if (h) {
    if (!sections.has(h)) sections.set(h, []);
    sections.get(h).push(a);
  }
});
const entries = [...sections].map(([h, links]) => ({ h, links })),
  article = document.getElementById('post-content'),
  progress = document.querySelector('.reading-progress'),
  bar = progress?.querySelector('progress'),
  percent = progress?.querySelector('span'),
  topbar = stickyNav;
let pending = false,
  currentEntry;

function track() {
  pending = false;
  const offset = (topbar?.getBoundingClientRect().bottom || 0) + 16;
  let active = entries[0];
  for (const entry of entries) {
    const top = entry.h.getBoundingClientRect().top;
    // Mobile TOC jumps reserve the full header height before the navigation collapses.
    const jumped =
      entry.h === document.activeElement &&
      topbar?.classList.contains('is-collapsed') &&
      entry.links.some(link => link.hash === location.hash);
    if (top <= (jumped ? topbar.offsetHeight + 16 : offset) + 1) active = entry;
  }
  if (entries.length && scrollY > 0) {
    const maxScroll = root.scrollHeight - innerHeight;
    if (maxScroll > 0 && maxScroll - scrollY <= 1) {
      // scrollHeight rounds to CSS pixels. Use the fractional edge to distinguish the last device pixel.
      const rect = root.getBoundingClientRect();
      const bottom = root.scrollHeight - rect.height > 0.5 ? root.scrollHeight - scrollY : rect.bottom;
      if (bottom - innerHeight <= 0.5 / devicePixelRatio + 0.01) active = entries[entries.length - 1];
    }
  }
  let value;
  if (article && bar) {
    const rect = article.getBoundingClientRect(),
      distance = rect.height - Math.max(0, innerHeight - offset);
    value =
      distance > 0
        ? Math.max(0, Math.min(100, Math.round(((offset - rect.top) / distance) * 100)))
        : rect.bottom <= innerHeight
          ? 100
          : 0;
  }
  if (article && root.style.getPropertyValue('--reading-offset') !== offset + 'px')
    root.style.setProperty('--reading-offset', offset + 'px');
  if (active !== currentEntry) {
    currentEntry?.links.forEach(link => link.removeAttribute('aria-current'));
    active?.links.forEach(link => link.setAttribute('aria-current', 'location'));
    currentEntry = active;
  }
  if (value !== undefined) {
    if (bar.value !== value) bar.value = value;
    const text = value + '%';
    if (percent.textContent !== text) percent.textContent = text;
    if (progress.hidden) progress.hidden = false;
  }
}
function scheduleTrack() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(track);
  }
}
if (entries.length || bar) {
  topbar?.addEventListener('transitionend', event => {
    if (event.target === topbar) scheduleTrack();
  });
  track();
  addEventListener('scroll', scheduleTrack, { passive: true });
  addEventListener('resize', scheduleTrack);
  addEventListener('load', scheduleTrack);
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(scheduleTrack);
    if (article) {
      observer.observe(article);
      observer.observe(article.parentElement);
    }
    if (topbar) observer.observe(topbar, { box: 'border-box' });
  }
}
document.querySelectorAll('.about-content h4').forEach(heading=>{const detail=heading.nextElementSibling;if(detail?.tagName==='P' && detail.querySelector('a')){const row=document.createElement('div');row.className='contact-line';heading.before(row);row.append(heading,detail)}});
const form=document.querySelector('.search-form');
if(form){
  const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter():null;
  function snippet(text,match){
    let start=Math.max(0,(match?.index || 0)-40);
    let end=Math.min(text.length,Math.max(start+170,match?match.index+match[0].length:0));
    if(!start && end===text.length)return text;
    if(segmenter){
      const parts=segmenter.segment(text);
      start=parts.containing(start).index;
      const last=parts.containing(end-1);
      end=last.index+last.segment.length;
    }else{
      if(/[\uDC00-\uDFFF]/.test(text.charAt(start)))start--;
      if(/[\uDC00-\uDFFF]/.test(text.charAt(end)))end++;
    }
    return (start?'…':'')+text.slice(start,end)+(end<text.length?'…':'');
  }

  function highlight(target,text,pattern){
    const fragment=document.createDocumentFragment();
    let start=0;
    for(const match of text.matchAll(pattern)){
      fragment.append(text.slice(start,match.index));
      const mark=document.createElement('mark');
      mark.className='search-highlight';
      mark.textContent=match[0];
      fragment.append(mark);
      start=match.index+match[0].length;
    }
    fragment.append(text.slice(start));
    target.replaceChildren(fragment);
  }

  const input=form.querySelector('input'),status=document.querySelector('.search-status');
  const results=document.querySelector('.search-results');
  let data,seq=0,timer,composing=false,editing=false,renderedQuery;

  function loadIndex(){
    if(!data)data=fetch(form.dataset.index).then(response=>{
      if(!response.ok)throw Error('Search index unavailable');
      return response.json();
    }).then(posts=>{
      if(!Array.isArray(posts))throw Error('Invalid search index');
      return posts;
    }).catch(error=>{
      data=null;
      throw error;
    });
    return data;
  }

  function render(posts,q){
    const escape=term=>term.replace(/[.*+?^${}()|[\]\\]/g,char=>'\\'+char);
    const terms=[...new Set(q.split(' '))].sort((a,b)=>b.length-a.length).map(escape);
    const tests=terms.map(term=>new RegExp(term,'iu'));
    const pattern=new RegExp(terms.join('|'),'giu'),phrase=new RegExp(escape(q),'iu');
    const hits=[];
    for(const post of posts){
      let titleHits=0;
      const matches=tests.every(test=>{
        if(test.test(post.title)){titleHits++;return true}
        return post.tags.some(tag=>test.test(tag)) || test.test(post.content);
      });
      if(!matches)continue;
      let url;
      try{url=new URL(post.url,location.origin)}catch{continue}
      if(url.origin!==location.origin || url.pathname.startsWith('//'))continue;
      const titlePhrase=phrase.exec(post.title);
      const bodyPhrase=phrase.exec(post.content);
      // 标题完整匹配优先，再比较标题命中词数和正文或标签中的连续短语。
      const rank=titlePhrase?(titlePhrase[0].length===post.title.length?2:1):0;
      const exact=!!bodyPhrase || post.tags.some(tag=>phrase.test(tag));
      hits.push({post,url,rank,titleHits,exact,bodyPhrase});
    }
    hits.sort((a,b)=>b.rank-a.rank || b.titleHits-a.titleHits || b.exact-a.exact);
    const fragment=document.createDocumentFragment();
    for(const {post,url,bodyPhrase} of hits){
      const article=document.createElement('article'),heading=document.createElement('h2');
      const link=document.createElement('a'),excerpt=document.createElement('p');
      article.className='search-result';
      link.href=url.pathname;
      highlight(link,post.title,pattern);
      heading.append(link);
      pattern.lastIndex=0;
      const match=bodyPhrase || pattern.exec(post.content);
      pattern.lastIndex=0;
      highlight(excerpt,snippet(post.content,match),pattern);
      article.append(heading,excerpt);
      fragment.append(article);
    }
    results.replaceChildren(fragment);
    status.textContent=hits.length?messages.searchCount.replace('%s',hits.length):messages.searchNone;
  }

  const queryFromURL=()=>new URLSearchParams(location.search).get('q') || '';
  async function search(action){
    clearTimeout(timer);
    const token=++seq;
    const q=(action==='restore'?queryFromURL():input.value).trim().replace(/\s+/g,' ');
    // 连续输入只占一条历史记录，提交后下一轮输入再新建记录。
    const url=new URL(location.href);
    if(q!==queryFromURL() || (!q && url.searchParams.has('q'))){
      if(q)url.searchParams.set('q',q);
      else url.searchParams.delete('q');
      const replace=editing || action==='restore';
      try{history[replace?'replaceState':'pushState'](history.state,'',url)}catch{}
      editing=true;
    }
    // 输入时保留末尾空格和光标，避免打断下一词。
    if(action!=='input'){input.value=q;editing=false}
    if(navInput && (action!=='input' || document.activeElement!==navInput))navInput.value=q;
    // 已完成的同词查询保留结果节点和滚动位置，失败或未完成时仍可重试。
    if(renderedQuery===q)return;
    renderedQuery=undefined;
    if(results.firstChild)results.replaceChildren();
    if(!q){status.textContent=messages.searchEmpty;return}
    status.textContent=messages.searchLoading;
    try{
      const posts=await loadIndex();
      if(token===seq){
        render(posts,q);
        renderedQuery=q;
      }
    }catch{
      if(token===seq)status.textContent=messages.searchError;
    }
  }
  function schedule(event){
    clearTimeout(timer);
    seq++;
    if(!composing && !event.isComposing)timer=setTimeout(()=>search('input'),180);
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!composing)search('submit');
  });
  input.addEventListener('compositionstart',event=>{composing=true;schedule(event)});
  input.addEventListener('compositionend',event=>{composing=false;schedule(event)});
  input.addEventListener('input',schedule);
  function restore(){
    composing=false;
    search('restore');
  }
  addEventListener('popstate',restore);
  addEventListener('pageshow',event=>{if(event.persisted)restore()});
  restore();
}
const comments=document.querySelector('.load-comments');
comments?.addEventListener('click',()=>{
  if(!/^[a-zA-Z0-9-]+$/.test(comments.dataset.shortname))return;
  const thread=document.getElementById('disqus_thread');
  if(thread){
    thread.tabIndex=-1;
    thread.setAttribute('role','region');
    thread.setAttribute('aria-label',comments.closest('.comments')?.querySelector('h2')?.textContent || comments.textContent);
    thread.setAttribute('aria-busy','true');
    if(document.activeElement===comments)thread.focus({preventScroll:true});
  }
  comments.disabled=true;
  comments.textContent=messages.commentsLoading;
  const canonical=comments.dataset.url;
  window.disqus_config=function(){
    this.page.url=canonical;
    this.page.identifier=comments.dataset.identifier || canonical;
  };
  const script=document.createElement('script');
  script.src='https://'+comments.dataset.shortname+'.disqus.com/embed.js';
  script.async=true;
  script.onerror=()=>{
    comments.disabled=false;
    comments.textContent=messages.commentsError;
    thread?.removeAttribute('aria-busy');
    if(thread && document.activeElement===thread)comments.focus({preventScroll:true});
  };
  script.onload=()=>{thread?.removeAttribute('aria-busy');comments.remove()};
  document.head.append(script);
});
})();
