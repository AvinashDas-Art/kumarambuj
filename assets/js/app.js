/* कुमार अंबुज — site interactions (vanilla JS, no dependencies) */
(() => {
  'use strict';
  const D = window.KA_DATA;
  if (!D) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v = '') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clean = (s = '') => s.replace(/[\u200b-\u200f\u2060\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  const norm = (s = '') => clean(s).toLowerCase().replace(/[.,;:'"!?।–—\-()]/g, '');
  const HI_MONTHS = ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
  const dateLabel = (v = '') => String(v || '').split(';').map(part => {
    const t = part.trim(); if (!t) return '';
    let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) return (+m[3]) + ' ' + HI_MONTHS[+m[2]-1] + ' ' + m[1];
    m = t.match(/^(\d{4})-(\d{2})$/); if (m) return HI_MONTHS[+m[2]-1] + ' ' + m[1];
    if (/^\d{4}$/.test(t)) return t;
    const d = new Date(t); if (!Number.isNaN(d.getTime())) return d.getDate() + ' ' + HI_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    return t.replace(/[–—−‒]/g, ' से ').replace(/-/g, ' ');
  }).filter(Boolean).join(' · ');
  const pretty = (v = '') => String(v || '').replace(/[—–−‒]/g, ' · ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const noDash = (v = '') => String(v || '').replace(/(\d)\s*[–—−‒]\s*(?=\d)/g, '$1 से ').replace(/[—–−‒]/g, ' · ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;

  const ALL = [
    ...D.poems.map(x => ({...x, kind: x.audioOnly ? 'कविता · ऑडियो' : 'कविता', group:'कविता', href:'kavita.html?work=' + x.id})),
    ...D.stories.map(x => ({...x, kind:'कहानी', group:'कथा', href:'katha.html?work=' + x.id})),
    ...D.prose.map(x => ({...x, kind:x.genre, group:'गद्य', href:'gadya.html?work=' + x.id})),
    ...D.blogs.map(x => ({...x, kind:'ब्लॉग', group:'गद्य', href:'gadya.html?work=' + x.id}))
  ];
  const BYID = Object.fromEntries(ALL.map(x => [x.id, x]));

  /* ---------- header / mobile navigation ---------- */
  const menuToggle = $('.hamburger');
  const nav = $('#primaryNav');
  const closeNav = () => { body.classList.remove('nav-open'); if (menuToggle) menuToggle.setAttribute('aria-expanded','false'); };
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = body.classList.toggle('nav-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    $$('a', nav).forEach(a => a.addEventListener('click', closeNav));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && body.classList.contains('nav-open')) closeNav(); });
    window.addEventListener('resize', () => { if (window.innerWidth > 960) closeNav(); });
  }

  /* ---------- reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !REDUCED) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, {rootMargin:'0px 0px -8% 0px', threshold:.05});
    $$('.reveal').forEach(el => io.observe(el));
  } else { $$('.reveal').forEach(el => el.classList.add('is-visible')); }
  if (new URLSearchParams(location.search).get('flat') === '1') { $$('.reveal').forEach(el => el.classList.add('is-visible')); const qaStyle = document.createElement('style'); qaStyle.textContent = '.home-hero .wrap{min-height:0!important}'; document.head.appendChild(qaStyle); }

  /* ---------- helper: opening works ---------- */
  const reader = $('#readerDialog');
  const readerEls = {
    kind:$('#readerKind'), meta:$('#readerMeta'), title:$('#readerTitle'), alt:$('#readerAlt'), text:$('#readerText'),
    note:$('#readerNote'), pdf:$('#readerPdf'), sources:$('#readerSources'), copy:$('#readerCopy')
  };
  let readerCurrent = null;
  function setQueryForWork(id, open) {
    try {
      const u = new URL(location.href);
      if (open) u.searchParams.set('work', id); else u.searchParams.delete('work');
      history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + u.hash);
    } catch (e) {}
  }
  function openReader(id, push = true) {
    const item = BYID[id];
    if (!item || !reader) { if (!reader) location.href = (BYID[id]?.href || 'index.html'); return; }
    readerCurrent = id;
    const isPoem = item.id.startsWith('KV');
    readerEls.kind.textContent = pretty(item.kind || item.genre || 'रचना');
    readerEls.meta.textContent = [pretty(item.collection || item.genre), dateLabel(item.date)].filter(Boolean).join(' · ');
    readerEls.title.textContent = item.title;
    readerEls.alt.textContent = item.alt && item.alt.length ? 'अन्य शीर्षक: ' + item.alt.join(' · ') : '';
    const displayText = (item.text || '').trim();
    readerEls.text.textContent = displayText;
    readerEls.text.classList.toggle('reader__text--nodrop', !isPoem);
    readerEls.note.hidden = !(item.note || item.audioOnly);
    readerEls.note.textContent = noDash(item.note || '');
    if (item.pdf) {
      readerEls.pdf.hidden = false;
      readerEls.pdf.innerHTML = '<a class="btn btn--ghost btn--small" href="' + esc(item.pdf) + '" target="_blank" rel="noopener">पूरी कहानी PDF में पढ़िए ↗</a>';
    } else { readerEls.pdf.hidden = true; readerEls.pdf.innerHTML = ''; }
    if (!displayText && !item.note && !item.audioOnly) {
      readerEls.note.hidden = false; readerEls.note.textContent = 'इस रचना का पूर्ण लिखित पाठ इस समय उपलब्ध नहीं है। नीचे मूल स्रोत देखें।';
    }
    const srcs = (item.sources || []).filter(s => s.url);
    readerEls.sources.innerHTML = srcs.length ? '<strong>मूल स्रोत</strong>' + srcs.map(s => '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name || s.url) + ' ↗</a>').join('') : '';
    readerEls.copy.textContent = 'कड़ी कॉपी करें';
    if (push) setQueryForWork(id, true);
    if (!reader.open) reader.showModal();
    reader.querySelector('.reader__panel').scrollTop = 0;
  }
  if (reader) {
    reader.addEventListener('close', () => {
      if (readerCurrent) setQueryForWork(readerCurrent, false);
      readerCurrent = null;
    });
    reader.addEventListener('click', e => { if (e.target === reader) reader.close(); });
    $('.reader__close', reader)?.addEventListener('click', () => reader.close());
    readerEls.copy?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(location.href); readerEls.copy.textContent = 'कड़ी कॉपी हो गई ✓'; setTimeout(()=>{readerEls.copy.textContent='कड़ी कॉपी करें'},2200); }
      catch (e) { readerEls.copy.textContent = 'कॉपी नहीं हो सकी'; setTimeout(()=>{readerEls.copy.textContent='कड़ी कॉपी करें'},2200); }
    });
  }

  /* ---------- homepage featured poem ---------- */
  function initFeatured() {
    const tabs = $('#poemTabs'), stage = $('#poemStage');
    if (!tabs || !stage) return;
    const ids = D.featuredPoems || [];
    const items = ids.map(id => BYID[id]).filter(x => x && x.text);
    if (!items.length) return;
    tabs.innerHTML = items.map((x,i) => `<button class="poem-tab${i===0?' is-active':''}" type="button" role="tab" aria-selected="${i===0}" data-poem="${esc(x.id)}"><span class="no">0${i+1}</span><span class="tt">${esc(x.title)}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4M6 4h10v10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`).join('');
    const pTitle = $('.poem-stage__title', stage), pText = $('.poem-stage__text', stage), pKicker = $('.poem-stage__kicker', stage), pLink = $('.poem-stage__link', stage);
    const show = id => {
      const x = BYID[id]; if (!x) return;
      $$('.poem-tab', tabs).forEach(b => { const on = b.dataset.poem === id; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
      pKicker.textContent = ((x.collection && x.collection !== 'अन्य / असंकलित') ? pretty(x.collection) + ' · ' : '') + 'कविता';
      pTitle.textContent = x.title;
      pText.textContent = x.text.trim();
      pLink.href = 'kavita.html?work=' + encodeURIComponent(x.id);
      stage.classList.remove('poem-fade'); void stage.offsetWidth; stage.classList.add('poem-fade');
    };
    tabs.addEventListener('click', e => { const b = e.target.closest('.poem-tab'); if (b) show(b.dataset.poem); });
    tabs.addEventListener('keydown', e => {
      if (!['ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(e.key)) return;
      e.preventDefault(); const all = $$('.poem-tab', tabs); const i = all.findIndex(b => b.classList.contains('is-active'));
      const n = (i + (['ArrowDown','ArrowRight'].includes(e.key) ? 1 : all.length-1)) % all.length; all[n].focus(); show(all[n].dataset.poem);
    });
    show(items[0].id);
  }
  initFeatured();

  /* ---------- reading libraries ---------- */
  function clip(text, n) {
    const s = clean(text); if (s.length <= n) return s;
    let c = s.slice(0, n); const k = c.lastIndexOf(' '); if (k > 0) c = c.slice(0, k);
    return c.replace(/[\s,;:।?]+$/,'') + '…';
  }
  function excerpt(text) { return clip(text.replace(/\n+/g, ' · '), 185); }
  function libraryItem(item) {
    if (item.id.startsWith('KV')) return {...item, filter: item.collection || 'अन्य / असंकलित'};
    if (item.id.startsWith('KS')) return {...item, filter: item.collection || 'कहानी'};
    return {...item, filter: item.genre || 'आलेख'};
  }
  function initLibrary() {
    const host = $('[data-library]');
    if (!host) return;
    const kind = host.dataset.library;
    let source;
    if (kind === 'poem') source = D.poems.map(libraryItem);
    else if (kind === 'story') source = D.stories.map(libraryItem);
    else source = [...D.prose.map(libraryItem), ...D.blogs.map(x => libraryItem({...x, genre:'ब्लॉग'}))];
    // sort: poems by id, stories by id, gadya by date latest first
    if (kind === 'gadya') source.sort((a,b) => (b.date || '').localeCompare(a.date || ''));

    const search = $('#librarySearch'), countEl = $('#libraryCount'), grid = $('#libraryGrid'), more = $('#libraryMore'), chips = $('#libraryChips'), empty = $('#libraryEmpty');
    const state = {q:'', filter:'', limit: kind === 'story' ? 12 : 18};
    const counts = {};
    source.forEach(x => { counts[x.filter] = (counts[x.filter] || 0) + 1; });
    let filters = Object.keys(counts);
    if (kind === 'poem') {
      const ord = ['किवाड़','क्रूरता','अनंतिम','अतिक्रमण','अमीरी रेखा','अन्य / असंकलित'];
      filters = ord.filter(x => counts[x]);
    } else if (kind === 'gadya') {
      const ord = ['फ़िल्म-आलेख','आलेख','साहित्य-आलेख','संस्मरण','अनुवाद एवं आलेख','ब्लॉग'];
      filters = [...ord.filter(x => counts[x]), ...Object.keys(counts).filter(x => !ord.includes(x))];
    } else if (kind === 'story') {
      filters = Object.keys(counts).filter(Boolean);
    }
    if (kind !== 'story' && chips) {
      chips.innerHTML = '<button class="chip is-active" data-filter="" type="button">सभी <span>' + source.length + '</span></button>' +
        filters.map(f => '<button class="chip" data-filter="' + esc(f) + '" type="button">' + esc(pretty(f)) + ' <span>' + counts[f] + '</span></button>').join('');
    }
    function getFiltered() {
      const tokens = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      const q = state.q.toLowerCase();
      return source.filter(x => {
        if (state.filter && x.filter !== state.filter) return false;
        if (!tokens.length) return true;
        const hay = (x.title + ' ' + x.text + ' ' + (x.collection || '') + ' ' + (x.genre || '') + ' ' + x.date).toLowerCase();
        return tokens.every(t => hay.includes(t));
      });
    }
    function render() {
      const rows = getFiltered(), shown = rows.slice(0,state.limit);
      if (countEl) countEl.textContent = rows.length === source.length ? 'कुल ' + source.length + ' रचनाएँ' : rows.length + ' परिणाम मिले · कुल ' + source.length;
      if (empty) empty.style.display = rows.length ? 'none' : 'block';
      if (!grid) return;
      grid.innerHTML = shown.map((x,i) => {
        const num = x.id.replace('KV-','').replace('KS-','').replace('KG-','').replace('KB-','');
        let first = clip(x.text, 90);
        if (!x.text) first = x.audioOnly ? 'केवल ऑडियो में उपलब्ध · सुनने के लिए खोलें।' : 'पूर्ण कहानी PDF में उपलब्ध है।';
        // excerpt at sentence-ish boundary for non poetry
        let ex = (kind === 'poem') ? first + (clean(x.text).length > 90 ? '…' : '') : excerpt(x.text || first);
        return `<button class="poem-card${x.audioOnly?' poem-card--audio':''}" type="button" data-work="${esc(x.id)}" aria-label="${esc(x.title)} पढ़ें">
          <span class="poem-card__no">${esc(num)}</span>
          <span class="poem-card__title">${esc(x.title)}</span>
          <span class="poem-card__excerpt">${esc(ex)}</span>
          <span class="poem-card__meta">${esc(pretty(x.collection || x.genre || ''))}${x.date ? '<i></i>' + esc(dateLabel(x.date)) : ''}${x.audioOnly?'<i></i>ऑडियो':''}</span>
          <svg class="poem-card__arrow" viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><path d="M4 16 16 4M6 4h10v10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>`;
      }).join('');
      if (more) {
        more.hidden = shown.length >= rows.length;
        const bt = more.querySelector('button'); if (bt) bt.disabled = shown.length >= rows.length;
      }
    }
    if (search) {
      let t;
      search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { state.q = search.value.trim(); state.limit = kind === 'story' ? 12 : 18; if (state.q && state.filter) { state.filter = ''; if (chips) $$('.chip', chips).forEach(c => c.classList.toggle('is-active', (c.dataset.filter || '') === '')); } render(); }, 100); });
    }
    if (chips) chips.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; state.filter = b.dataset.filter || ''; state.limit = kind === 'story' ? 12 : 18; $$('.chip', chips).forEach(c => c.classList.toggle('is-active', c === b)); render(); });
    if (grid) grid.addEventListener('click', e => { const b = e.target.closest('[data-work]'); if (b) openReader(b.dataset.work); });
    if (more) more.addEventListener('click', () => { state.limit += kind === 'story' ? 12 : 18; render(); });
    render();
  }
  initLibrary();

  /* ---------- global search ---------- */
  const searchDialog = $('#searchDialog'), searchInput = $('#globalSearchInput'), searchResults = $('#globalSearchResults'), searchCount = $('#globalSearchCount');
  function resultHit(item, q) {
    if (!q) return '';
    const txt = clean(item.text);
    const i = txt.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return '';
    const start = Math.max(0, i - 30), end = Math.min(txt.length, i + q.length + 85);
    let snip = txt.slice(start, end);
    if (start > 0) { const sp = snip.indexOf(' '); if (sp >= 0) snip = snip.slice(sp + 1); }
    if (end < txt.length) { const sp = snip.lastIndexOf(' '); if (sp > snip.length * .55) snip = snip.slice(0, sp); }
    return (start > 0 ? '… ' : '') + snip + (end < txt.length ? ' …' : '');
  }
  function renderSearch() {
    if (!searchResults) return;
    const q = clean(searchInput.value || ''), tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    let rows;
    if (!q) {
      rows = [...D.featuredPoems.map(id => BYID[id]), ...D.prose.slice(0,2), ...D.stories.slice(0,2)].filter(Boolean);
    } else {
      rows = ALL.filter(x => {
        const hay = (x.title + ' ' + x.text + ' ' + (x.collection || '') + ' ' + (x.kind || '')).toLowerCase();
        return tokens.every(t => hay.includes(t));
      });
      rows.sort((a,b) => (norm(b.title).startsWith(norm(q)) ? 1 : 0) - (norm(a.title).startsWith(norm(q)) ? 1 : 0));
    }
    if (searchCount) searchCount.textContent = q ? rows.length + ' परिणाम मिले' : 'इन्हीं से शुरुआत कीजिए';
    searchResults.innerHTML = rows.length ? rows.slice(0,40).map(x => {
      const hit = q ? resultHit(x, q) : clip(x.text, 135) + '…';
      return `<a class="search-result" href="${esc(x.href)}">
        <span><span class="search-result__title">${esc(x.title)}</span><div class="search-result__sub">${esc(pretty(x.collection || x.kind || ''))}${x.date ? ' · ' + esc(dateLabel(x.date)) : ''}</div></span>
        <span class="search-result__type">${esc(pretty(x.kind || 'रचना'))}</span>
        ${hit ? '<span class="search-result__hit">' + esc(hit) + '</span>' : ''}
      </a>`;
    }).join('') : '<p class="search-empty">इस शब्द से कुछ नहीं मिला। कोई दूसरा शब्द या पंक्ति आज़माइए।</p>';
  }
  let searchLastFocus = null;
  function openSearch(prefill='') {
    if (!searchDialog) return;
    searchLastFocus = document.activeElement;
    if (!searchDialog.open) searchDialog.showModal();
    if (prefill) searchInput.value = prefill;
    renderSearch(); setTimeout(() => searchInput.focus(), 30);
  }
  if (searchDialog) {
    $$('[data-search-open]').forEach(b => b.addEventListener('click', () => openSearch()));
    $('.search-dialog__close', searchDialog)?.addEventListener('click', () => searchDialog.close());
    searchDialog.addEventListener('click', e => { if (e.target === searchDialog) searchDialog.close(); });
    searchDialog.addEventListener('close', () => { if (searchLastFocus && document.contains(searchLastFocus)) searchLastFocus.focus(); });
    searchInput?.addEventListener('input', renderSearch);
    searchInput?.addEventListener('keydown', e => { if (e.key === 'Enter') { const first = searchResults?.querySelector('a'); if (first) { e.preventDefault(); first.click(); searchDialog.close(); } } });
    document.addEventListener('keydown', e => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (e.key === '/' && !['input','textarea','select'].includes(tag) && !searchDialog.open) { e.preventDefault(); openSearch(); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    });
  }

  /* ---------- open deep-linked work (all pages) ---------- */
  const urlWork = new URLSearchParams(location.search).get('work');
  if (urlWork && BYID[urlWork]) setTimeout(() => openReader(urlWork, false), 50);
  // expose for links generated in static pages
  window.KAOpenReader = openReader;

  /* ---------- year in footer ---------- */
  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
})();
