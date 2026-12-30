/* OpenRanobe · final prototype — shell, skins/themes, data boot, hash router, header */
(function () {
  'use strict';
  const OR = window.OR;
  const I = OR.icon, E = OR.esc;
  const S = OR.state;
  const app = document.getElementById('app');
  const headerMount = document.getElementById('headerMount');
  const footerMount = document.getElementById('footerMount');
  let navToken = 0;
  let loadPromise = null;

  function skin() { return OR.ui.skin === 'lib' ? 'lib' : 'hub'; }
  function theme() { return OR.ui.theme === 'light' ? 'light' : 'dark'; }

  /* ---------- data ---------- */
  function loadAll() {
    if (loadPromise) return loadPromise;
    loadPromise = Promise.all([
      OR.fetchJSON(OR.DATA + 'catalog.json'),
      OR.fetchJSON(OR.DATA + 'search.json').catch(function () { return []; })
    ]).then(function (res) {
      const cat = res[0], search = res[1];
      const books = (cat && cat.books) || [];
      if (!books.length) throw new Error('Каталог пуст');
      /* normalize future multi-source fields in one place: ratings/views stay arrays in helpers */
      S.books = books;
      S.byId = new Map(books.map(function (b) { return [b.id, b]; }));
      S.search = Array.isArray(search) ? search : [];
      const g = new Map();
      let tot = 0;
      books.forEach(function (b) {
        tot += b.chapterCount || 0;
        (b.genres || []).forEach(function (n) { g.set(n, (g.get(n) || 0) + 1); });
      });
      S.genres = Array.from(g, function (kv) { return { name: kv[0], count: kv[1] }; })
        .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name, 'ru'); });
      S.totalChapters = tot;
      S.ready = true;
    });
    loadPromise.catch(function () { loadPromise = null; });
    return loadPromise;
  }

  /* ---------- UI: skin + theme ---------- */
  function applyUiDom() {
    const d = document.documentElement;
    const sk = skin(), th = theme();
    d.dataset.skin = sk; d.dataset.theme = th; d.dataset.site = th; d.style.colorScheme = th;
    const hub = document.getElementById('cssHub'), lib = document.getElementById('cssLib');
    if (hub) hub.disabled = sk !== 'hub';
    if (lib) lib.disabled = sk !== 'lib';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', sk === 'lib' ? (th === 'light' ? '#F1F2F5' : '#0A0A0A') : (th === 'light' ? '#F3F4F7' : '#0c0e11'));
  }
  function updateThemeBtn() {
    const th = theme();
    const btn = document.getElementById('themeBtn');
    if (btn) {
      btn.innerHTML = I(th === 'light' ? 'moon' : 'sun');
      btn.title = th === 'light' ? 'Тёмная тема' : 'Светлая тема';
      btn.setAttribute('aria-label', btn.title);
    }
    const libBtn = document.getElementById('siteThemeBtn');
    if (libBtn) {
      const next = th === 'dark' ? 'светлое' : 'тёмное';
      libBtn.setAttribute('aria-label', 'Переключить на ' + next + ' оформление');
      libBtn.title = next.charAt(0).toUpperCase() + next.slice(1) + ' оформление';
    }
  }
  function setTheme(next, persist) {
    OR.ui.theme = next === 'light' ? 'light' : 'dark';
    if (persist) OR.saveUI(OR.ui);
    applyUiDom();
    updateThemeBtn();
    if (OR.reader && OR.reader.onUiTheme) OR.reader.onUiTheme();
  }
  function setSkin(next) {
    next = next === 'lib' ? 'lib' : 'hub';
    if (next === skin()) return;
    OR.reader.closeAll(true);
    OR.ui.skin = next;
    OR.saveUI(OR.ui);
    /* with untouched settings the reader follows the skin default preset (Hub / Lib) */
    if (OR.reader && OR.reader.syncSkinDefault) OR.reader.syncSkinDefault(next);
    applyUiDom();
    renderShell();
    handleRoute({ keepScroll: true });
  }

  /* ---------- shell ---------- */
  function skinSwitchHtml(active) {
    return '<div class="skin-switch" role="group" aria-label="Оформление сайта">' +
      '<button type="button" class="skin-btn' + (active === 'hub' ? ' is-on' : '') + '" data-act="skin" data-skin="hub" aria-pressed="' + (active === 'hub') + '" title="Оформление «Хаб»">' + I('grid') + '<span>Хаб</span></button>' +
      '<button type="button" class="skin-btn' + (active === 'lib' ? ' is-on' : '') + '" data-act="skin" data-skin="lib" aria-pressed="' + (active === 'lib') + '" title="Оформление «Либ»">' + I('list') + '<span>Либ</span></button>' +
    '</div>';
  }
  function logoHub() {
    return '<a class="logo" href="#/" aria-label="OpenRanobe — на главную"><span class="logo-mark">' + OR.markSvg() + '</span><span class="logo-text">Open<span>Ranobe</span></span></a>';
  }
  function headerHubHtml() {
    const th = theme();
    return '<header class="hdr" id="hdr"><div class="hdr-in">' +
      logoHub() +
      '<nav class="nav" id="nav" aria-label="Основная навигация">' +
        '<a class="nav-pill" href="#/" data-nav="home">' + I('home') + '<span>Главная</span></a>' +
        '<a class="nav-pill" href="#/catalog" data-nav="catalog">' + I('grid') + '<span>Каталог</span></a>' +
        '<a class="nav-pill" href="#/catalog?sort=rating&dir=desc" data-nav="top">' + I('trend') + '<span>Топ</span></a>' +
      '</nav>' +
      '<div class="hdr-right">' +
        skinSwitchHtml('hub') +
        '<div class="hsearch" id="hsearchWrap">' +
          I('search', 'hsearch-ic') +
          '<input id="hsearch" type="search" placeholder="Поиск по каталогу" autocomplete="off" spellcheck="false" aria-label="Поиск по каталогу">' +
          '<kbd>/</kbd>' +
          '<div class="sugg" id="sugg" hidden></div>' +
        '</div>' +
        '<button class="icon-btn" id="themeBtn" data-act="ui-theme" type="button" title="' + (th === 'light' ? 'Тёмная тема' : 'Светлая тема') + '" aria-label="' + (th === 'light' ? 'Тёмная тема' : 'Светлая тема') + '">' + I(th === 'light' ? 'moon' : 'sun') + '</button>' +
      '</div>' +
    '</div></header>';
  }
  function headerLibHtml() {
    const th = theme();
    return '<header class="site-header" id="siteHeader"><div class="wrap header-inner">' +
      '<a class="brand" href="#/" aria-label="OpenRanobe — на главную"><span class="brand-mark">' + OR.markSvg() + '</span><span class="brand-text">Open<span>Ranobe</span></span></a>' +
      '<nav class="main-nav" aria-label="Основная навигация">' +
        '<a class="nav-link" id="navCatalog" href="#/catalog" data-nav="catalog">Каталог</a>' +
        '<button class="nav-link" id="navSearch" type="button" data-act="header-search">Поиск</button>' +
        '<button class="nav-link" id="navRandom" type="button" data-act="random">Случайная</button>' +
      '</nav>' +
      '<div class="header-right">' +
        skinSwitchHtml('lib') +
        '<button class="icon-btn theme-toggle" id="siteThemeBtn" data-act="ui-theme" type="button" aria-label="Переключить на ' + (th === 'dark' ? 'светлое' : 'тёмное') + ' оформление" title="' + (th === 'dark' ? 'Светлое' : 'Тёмное') + ' оформление">' +
          '<svg class="ico ico-moon" aria-hidden="true" focusable="false"><use href="#i-moon"></use></svg>' +
          '<svg class="ico ico-sun" aria-hidden="true" focusable="false"><use href="#i-sun"></use></svg>' +
        '</button>' +
      '</div>' +
    '</div></header>';
  }
  function footerHubHtml() {
    return '<footer class="ftr" id="ftr"><div class="container">' +
      '<div class="ftr-top">' +
        '<div class="ftr-brand">' + logoHub() +
          '<p>Открытая библиотека ранобэ: каталог, главы, читалка с гибкими настройками и живые обсуждения. Демо-прототип работает в режиме только чтения.</p>' +
        '</div>' +
        '<div class="ftr-cols">' +
          '<div><h4>Библиотека</h4><a href="#/">Главная</a><a href="#/catalog">Каталог</a><a href="#/catalog?sort=rating&dir=desc">Топ по рейтингу</a><a href="#/catalog?sort=views&dir=desc">Популярное</a></div>' +
          '<div><h4>Подборки</h4><a href="#/catalog?sort=chapters&dir=desc">Больше всего глав</a><a href="#/catalog?genre=%D0%A4%D1%8D%D0%BD%D1%82%D0%B5%D0%B7%D0%B8">Фэнтези</a><a href="#/catalog?genre=%D0%A0%D0%BE%D0%BC%D0%B0%D0%BD%D1%82%D0%B8%D0%BA%D0%B0">Романтика</a><a href="#/catalog?genre=%D0%9F%D1%80%D0%B8%D0%BA%D0%BB%D1%8E%D1%87%D0%B5%D0%BD%D0%B8%D0%B5">Приключение</a></div>' +
        '</div>' +
      '</div>' +
      '<div class="ftr-bottom"><span>© 2026 OpenRanobe · демо-прототип</span><span>Только чтение · без регистрации, рекламы и загрузок · прогресс и настройки хранятся в вашем браузере</span></div>' +
    '</div></footer>';
  }
  function footerLibHtml() {
    return '<footer class="site-footer" id="siteFooter"><div class="wrap footer-inner">' +
      '<div class="footer-brand"><b>OpenRanobe</b><span>библиотека ранобэ · демо-прототип</span></div>' +
      '<div class="footer-links"><a href="#/">Главная</a><a href="#/catalog">Каталог</a><span>Только чтение</span></div>' +
    '</div></footer>';
  }
  function renderShell() {
    const sk = skin();
    headerMount.innerHTML = sk === 'lib' ? headerLibHtml() : headerHubHtml();
    footerMount.innerHTML = sk === 'lib' ? footerLibHtml() : footerHubHtml();
    initHeaderSearch();
    updateThemeBtn();
  }

  /* ---------- header search (hub: live suggestions; lib: nav button) ---------- */
  let hsearch = null, sugg = null, hsearchWrap = null, sugTimer = null;
  function hideSugg() { if (sugg) { sugg.hidden = true; sugg.innerHTML = ''; } }
  function showSugg() {
    if (!hsearch || !sugg) return;
    const raw = hsearch.value.trim();
    const q = OR.norm(raw);
    if (!q || !S.ready) { hideSugg(); return; }
    const all = (S.search.length ? S.search : S.books).filter(function (b) {
      if (OR.norm(b.title).indexOf(q) >= 0 || OR.norm(b.originalTitle || '').indexOf(q) >= 0 || OR.norm(b.author || '').indexOf(q) >= 0) return true;
      return (b.teams || []).some(function (t) { return OR.norm(t).indexOf(q) >= 0; });
    });
    if (!all.length) {
      sugg.innerHTML = '<div class="sugg-empty">Ничего не найдено. Попробуйте изменить запрос.</div>';
      sugg.hidden = false;
      return;
    }
    const items = all.slice(0, 7).map(function (b) {
      return '<a class="sugg-item" href="#/book/' + b.id + '">' +
        '<img src="' + OR.DATA + 'covers/' + b.id + '.webp" alt="" loading="lazy">' +
        '<span class="sugg-txt"><b>' + E(b.title) + '</b><i>' + E(OR.shortAuthor(b.author)) + '</i></span>' +
        '<span class="sugg-go">' + I('arrow-right') + '</span></a>';
    }).join('');
    sugg.innerHTML = items + '<a class="sugg-all" href="#/catalog?q=' + encodeURIComponent(raw) + '">' +
      '<span>Показать все результаты в каталоге</span><b>' + all.length + '</b></a>';
    sugg.hidden = false;
  }
  function initHeaderSearch() {
    hsearch = document.getElementById('hsearch');
    sugg = document.getElementById('sugg');
    hsearchWrap = document.getElementById('hsearchWrap');
    if (!hsearch) return;
    const mqMobile = window.matchMedia('(max-width: 900px)');
    function syncPlaceholder() { hsearch.placeholder = mqMobile.matches ? 'Поиск книг' : 'Поиск по каталогу'; }
    syncPlaceholder();
    hsearch.addEventListener('input', function () {
      clearTimeout(sugTimer);
      sugTimer = setTimeout(showSugg, 90);
    });
    hsearch.addEventListener('focus', function () { if (hsearch.value.trim()) showSugg(); });
    hsearch.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const raw = hsearch.value.trim();
        hideSugg();
        hsearch.value = '';
        hsearch.blur();
        const q = raw ? '#/catalog?q=' + encodeURIComponent(raw) : '#/catalog';
        if (location.hash === q) handleRoute(); else location.hash = q;
      } else if (e.key === 'Escape') {
        hideSugg();
        hsearch.blur();
      }
    });
    if (sugg) {
      sugg.addEventListener('click', function (e) {
        if (e.target.closest('a')) {
          hsearch.value = '';
          hideSugg();
          hsearch.blur();
        }
      });
    }
  }
  function headerSearchLib() {
    const route = OR.parseRoute();
    if (route.name === 'home') {
      const inp = document.getElementById('homeSearchInput');
      if (inp) {
        try { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ }
        try { inp.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      } else location.hash = '#/catalog';
    } else if (route.name === 'catalog') {
      const c = document.getElementById('catSearch');
      if (c) { try { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ } c.focus(); }
    } else {
      location.hash = '#/catalog';
    }
  }
  function openRandomBook() {
    if (!S.ready || !S.books.length) return;
    const route = OR.parseRoute();
    const cur = (route.name === 'book' || route.name === 'reader') ? route.bookId : null;
    const pool = S.books.filter(function (b) { return b.id !== cur; });
    const b = pool[Math.floor(Math.random() * pool.length)] || S.books[0];
    const hash = '#/book/' + b.id;
    if (location.hash === hash) handleRoute(); else location.hash = hash;
  }

  /* ---------- nav state ---------- */
  function setActiveNav(route) {
    const sk = skin();
    if (sk === 'hub') {
      let active = '';
      if (route.name === 'home') active = 'home';
      else if (route.name === 'catalog') {
        const p = route.query;
        const isTop = (p.get('sort') === 'rating' || p.get('sort') === 'alpha') && (p.get('dir') || p.get('order') || 'desc') === 'desc' && !p.get('q') && !p.get('genre') && !p.get('year');
        active = isTop ? 'top' : 'catalog';
      }
      document.querySelectorAll('#nav [data-nav]').forEach(function (a) {
        a.classList.toggle('is-on', a.getAttribute('data-nav') === active);
      });
    } else {
      document.querySelectorAll('.main-nav [data-nav]').forEach(function (a) {
        a.classList.toggle('is-active', route.name === 'catalog' && a.getAttribute('data-nav') === 'catalog');
      });
    }
  }

  /* ---------- router ---------- */
  function renderError(msg) {
    document.title = 'Ошибка загрузки — OpenRanobe';
    app.innerHTML = '<section class="page container nf"><div class="nf-box"><div class="nf-code">!</div>' +
      '<h1>Не удалось загрузить библиотеку</h1>' +
      '<p>' + E(msg || 'Проверьте соединение с локальным сервером и попробуйте ещё раз.') + '</p>' +
      '<div class="nf-actions"><button class="btn btn-primary btn-lg" type="button" data-act="retry">' + I('reset') + 'Повторить загрузку</button></div></div></section>';
  }

  async function handleRoute(opts) {
    const token = ++navToken;
    const route = OR.parseRoute();
    const keep = !!(opts && opts.keepScroll);
    const keepY = keep ? window.scrollY : 0;
    if (OR.reader) OR.reader.closeAll(true);
    document.documentElement.classList.remove('no-scroll');
    document.documentElement.dataset.view = (route.name === 'reader' || route.name === 'home' || route.name === 'catalog' || route.name === 'book') ? route.name : 'other';
    setActiveNav(route);
    hideSugg();
    if (!keep) window.scrollTo(0, 0);

    if (!S.ready) {
      app.innerHTML = OR.views.skeleton(route);
      try {
        await loadAll();
      } catch (err) {
        if (token !== navToken) return;
        renderError(err && err.message);
        return;
      }
      if (token !== navToken) return;
    }

    if (route.name === 'home') OR.views.renderHome(app, route);
    else if (route.name === 'catalog') OR.views.renderCatalog(app, route);
    else if (route.name === 'book') OR.views.renderBook(app, route);
    else if (route.name === 'reader') {
      app.innerHTML = '';
      await OR.reader.render(app, route, function () { return token === navToken; });
    } else OR.views.notFound(app, {});

    if (token === navToken) {
      if (keepY) requestAnimationFrame(function () { window.scrollTo(0, keepY); });
      else if (route.name !== 'reader') window.scrollTo(0, 0);
    }
  }

  /* ---------- global events ---------- */
  document.addEventListener('click', function (e) {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const act = t.getAttribute('data-act');
    if (act === 'skin') { setSkin(t.getAttribute('data-skin')); return; }
    if (act === 'ui-theme') { setTheme(theme() === 'light' ? 'dark' : 'light', true); return; }
    if (act === 'random') { openRandomBook(); return; }
    if (act === 'header-search') { headerSearchLib(); return; }
    if (act === 'retry') { loadPromise = null; handleRoute(); return; }
    if (act === 'shelf-scroll') {
      const dir = Number(t.getAttribute('data-dir')) || 1;
      const shelf = t.closest('.shelf');
      const track = shelf && shelf.querySelector('.shelf-track');
      if (track) track.scrollBy({ left: dir * Math.max(280, Math.round(track.clientWidth * 0.82)), behavior: 'smooth' });
      return;
    }
    if (act === 'desc-toggle') {
      const hubDesc = t.closest('.book-main, .book-page') && t.closest('.book-page').querySelector('.book-main [data-desc]');
      if (hubDesc) {
        const open = hubDesc.classList.toggle('is-open');
        hubDesc.classList.toggle('is-clamped', !open);
        t.classList.toggle('is-open', open);
        t.setAttribute('aria-expanded', open ? 'true' : 'false');
        t.innerHTML = (open ? 'Свернуть' : 'Читать далее') + I('chev-down');
        return;
      }
      const wrap = document.getElementById('bookDescWrap');
      if (wrap) {
        const clamped = wrap.classList.toggle('is-clamped');
        t.setAttribute('aria-expanded', clamped ? 'false' : 'true');
        t.innerHTML = clamped ? 'Читать далее ' + I('chev-down') : 'Свернуть ' + I('chev-up');
      }
      return;
    }
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('#hsearchWrap')) hideSugg();
  });

  document.addEventListener('keydown', function (e) {
    if (OR.reader && OR.reader.key(e)) return;
    if (e.key === 'Escape' && hsearch && document.activeElement === hsearch) { hideSugg(); hsearch.blur(); return; }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (skin() === 'hub' && hsearch) { e.preventDefault(); hsearch.focus(); hsearch.select(); }
    }
  });

  /* ---------- boot ---------- */
  function boot() {
    OR.loadUI();
    applyUiDom();
    renderShell();
    if (OR.reader) OR.reader.initGlobals();
    if (!location.hash) history.replaceState(null, '', '#/');
    window.addEventListener('hashchange', function () { handleRoute(); });
    handleRoute();
  }

  OR.app = { setSkin: setSkin, setTheme: setTheme, handleRoute: handleRoute, skin: skin, theme: theme };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
