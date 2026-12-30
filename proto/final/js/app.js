/* OpenRanobe · final prototype — shell, skins/themes, settings panel, first-visit modal, data boot, hash router, header */
(function () {
  'use strict';
  const OR = window.OR;
  const I = OR.icon, E = OR.esc;
  const S = OR.state;
  const app = document.getElementById('app');
  const headerMount = document.getElementById('headerMount');
  const footerMount = document.getElementById('footerMount');
  const siteOverlays = document.getElementById('siteOverlays');
  let navToken = 0;
  let loadPromise = null;
  let settingsOpen = false;
  let settingsClosing = false;
  let onboardOpen = false;
  let lastFocus = null;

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
    const prev = theme();
    const nx = next === 'light' ? 'light' : 'dark';
    if (nx === prev) return;
    OR.ui.theme = nx;
    if (persist) OR.saveUI(OR.ui);
    OR.themePulse(function () { applyUiDom(); });
    updateThemeBtn();
    syncSiteSettings();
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
    handleRoute({ keepScroll: true, noVT: true });
  }
  /* Apply + persist both fields at once (settings cards / onboarding). */
  function setUi(next) {
    next = { skin: next && next.skin === 'lib' ? 'lib' : 'hub', theme: next && next.theme === 'light' ? 'light' : 'dark' };
    const skinChanged = next.skin !== skin();
    const themeChanged = next.theme !== theme();
    OR.ui = next;
    OR.saveUI(OR.ui);
    if (skinChanged) {
      OR.reader.closeAll(true);
      if (OR.reader && OR.reader.syncSkinDefault) OR.reader.syncSkinDefault(next.skin);
      applyUiDom();
      renderShell();
      /* keep the settings drawer in place across skin switches: re-render the route without a page transition */
      handleRoute({ keepScroll: true, noVT: true });
    } else if (themeChanged) {
      OR.themePulse(function () { applyUiDom(); });
      updateThemeBtn();
      if (OR.reader && OR.reader.onUiTheme) OR.reader.onUiTheme();
    } else {
      applyUiDom();
      updateThemeBtn();
      if (OR.reader && OR.reader.onUiTheme) OR.reader.onUiTheme();
    }
    syncSiteSettings();
  }

  /* ---------- header / footer ---------- */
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
        '<a class="nav-pill" href="#/top" data-nav="top">' + I('trend') + '<span>Топ</span></a>' +
      '</nav>' +
      '<div class="hdr-right">' +
        '<div class="hsearch" id="hsearchWrap">' +
          I('search', 'hsearch-ic') +
          '<input id="hsearch" type="search" placeholder="Поиск по каталогу" autocomplete="off" spellcheck="false" aria-label="Поиск по каталогу">' +
          '<kbd>/</kbd>' +
          '<div class="sugg" id="sugg" hidden></div>' +
        '</div>' +
        '<button class="icon-btn" id="themeBtn" data-act="ui-theme" type="button" title="' + (th === 'light' ? 'Тёмная тема' : 'Светлая тема') + '" aria-label="' + (th === 'light' ? 'Тёмная тема' : 'Светлая тема') + '">' + I(th === 'light' ? 'moon' : 'sun') + '</button>' +
        '<button class="icon-btn" id="siteSettingsBtn" data-act="site-settings" type="button" title="Настройки оформления" aria-label="Настройки оформления">' + I('gear') + '</button>' +
      '</div>' +
    '</div></header>';
  }
  function headerLibHtml() {
    const th = theme();
    return '<header class="site-header" id="siteHeader"><div class="wrap header-inner">' +
      '<a class="brand" href="#/" aria-label="OpenRanobe — на главную"><span class="brand-mark">' + OR.markSvg() + '</span><span class="brand-text">Open<span>Ranobe</span></span></a>' +
      '<nav class="main-nav" aria-label="Основная навигация">' +
        '<a class="nav-link" id="navCatalog" href="#/catalog" data-nav="catalog">' + I('grid') + '<span>Каталог</span></a>' +
        '<a class="nav-link" id="navTop" href="#/top" data-nav="top">' + I('trend') + '<span>Топ</span></a>' +
        '<button class="nav-link" id="navSearch" type="button" data-act="header-search">' + I('search') + '<span>Поиск</span></button>' +
        '<button class="nav-link" id="navRandom" type="button" data-act="random">' + I('shuffle') + '<span>Случайная</span></button>' +
      '</nav>' +
      '<div class="header-right">' +
        '<button class="icon-btn theme-toggle" id="siteThemeBtn" data-act="ui-theme" type="button" aria-label="Переключить на ' + (th === 'dark' ? 'светлое' : 'тёмное') + ' оформление" title="' + (th === 'dark' ? 'Светлое' : 'Тёмное') + ' оформление">' +
          '<svg class="ico ico-moon" aria-hidden="true" focusable="false"><use href="#i-moon"></use></svg>' +
          '<svg class="ico ico-sun" aria-hidden="true" focusable="false"><use href="#i-sun"></use></svg>' +
        '</button>' +
        '<button class="icon-btn theme-toggle site-settings-btn" id="siteSettingsBtn" data-act="site-settings" type="button" aria-label="Настройки оформления" title="Настройки оформления">' + I('gear') + '</button>' +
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
          '<div><h4>Библиотека</h4><a href="#/">Главная</a><a href="#/catalog">Каталог</a><a href="#/top?sort=rating">Топ по рейтингу</a><a href="#/top?sort=views">Популярное</a></div>' +
          '<div><h4>Подборки</h4><a href="#/top?sort=chapters">Больше всего глав</a><a href="#/catalog?genre=%D0%A4%D1%8D%D0%BD%D1%82%D0%B5%D0%B7%D0%B8">Фэнтези</a><a href="#/catalog?genre=%D0%A0%D0%BE%D0%BC%D0%B0%D0%BD%D1%82%D0%B8%D0%BA%D0%B0">Романтика</a><a href="#/catalog?genre=%D0%9F%D1%80%D0%B8%D0%BA%D0%BB%D1%8E%D1%87%D0%B5%D0%BD%D0%B8%D0%B5">Приключение</a></div>' +
        '</div>' +
      '</div>' +
      '<div class="ftr-bottom"><span>© 2026 OpenRanobe · демо-прототип</span><span>Только чтение · без регистрации, рекламы и загрузок · прогресс и настройки хранятся в вашем браузере</span></div>' +
    '</div></footer>';
  }
  function footerLibHtml() {
    return '<footer class="site-footer" id="siteFooter"><div class="wrap footer-inner">' +
      '<div class="footer-brand"><b>OpenRanobe</b><span>библиотека ранобэ · демо-прототип</span></div>' +
      '<div class="footer-links"><a href="#/">Главная</a><a href="#/catalog">Каталог</a><a href="#/top">Топ</a><span>Только чтение</span></div>' +
    '</div></footer>' +
    '<nav class="lib-mobile-nav" id="libMobileNav" aria-label="Мобильная навигация">' +
      '<a class="lmn-item" href="#/catalog" data-nav="catalog">' + I('grid') + '<span>Каталог</span></a>' +
      '<a class="lmn-item" href="#/top" data-nav="top">' + I('trend') + '<span>Топ</span></a>' +
      '<button class="lmn-item" type="button" data-act="header-search">' + I('search') + '<span>Поиск</span></button>' +
      '<button class="lmn-item" type="button" data-act="site-settings" aria-label="Меню и настройки">' + I('gear') + '<span>Меню</span></button>' +
    '</nav>';
  }
  function renderShell() {
    const sk = skin();
    headerMount.innerHTML = sk === 'lib' ? headerLibHtml() : headerHubHtml();
    footerMount.innerHTML = sk === 'lib' ? footerLibHtml() : footerHubHtml();
    initHeaderSearch();
    updateThemeBtn();
  }

  /* ---------- site settings panel (skin-native: Hub drawer / Lib modal) + onboarding ---------- */
  function designPreview(kind) {
    if (kind === 'hub') {
      return '<span class="dp dp-hub" aria-hidden="true">' +
        '<span class="dp-top"><i class="dp-dot"></i><i class="dp-dot"></i><i class="dp-dot"></i><b class="dp-pill dp-on"></b><b class="dp-pill"></b></span>' +
        '<span class="dp-covers"><span class="dp-cover"></span><span class="dp-cover"></span><span class="dp-cover"></span><span class="dp-cover"></span></span>' +
        '<span class="dp-bars"><i></i><i></i></span>' +
      '</span>';
    }
    return '<span class="dp dp-lib" aria-hidden="true">' +
      '<span class="dp-top"><b class="dp-logo"></b><i class="dp-nav"></i><i class="dp-nav"></i><i class="dp-nav"></i></span>' +
      '<span class="dp-banner"><span class="dp-bcover"></span><span class="dp-btxt"><i></i><i></i><i></i></span></span>' +
      '<span class="dp-rows"><i></i><i></i><i></i></span>' +
    '</span>';
  }
  function designCardHtml(kind, active) {
    const isHub = kind === 'hub';
    const title = isHub ? 'Хаб' : 'Либ';
    const desc = isHub ? 'Тёмный, в духе RanobeHub: оранжевый акцент, плотные карточки' : 'В духе RanobeLib: тёмно-синий, баннер-обложка, компактные списки';
    return '<button type="button" class="ss-card ss-card-' + kind + (active ? ' is-on' : '') + '" data-ui-skin="' + kind + '" role="radio" aria-checked="' + (active ? 'true' : 'false') + '">' +
      '<span class="ss-prev">' + designPreview(kind) + '</span>' +
      '<span class="ss-card-txt"><b>' + title + '</b><span>' + desc + '</span></span>' +
      '<span class="ss-card-check" aria-hidden="true">' + I('check') + '</span>' +
    '</button>';
  }
  function siteSettingsBodyHtml() {
    const sk = skin(), th = theme();
    return '<div class="ss-wrap">' +
      '<div class="ss-field">' +
        '<div class="ss-label">Дизайн</div>' +
        '<div class="ss-cards" role="radiogroup" aria-label="Дизайн">' +
          designCardHtml('hub', sk === 'hub') + designCardHtml('lib', sk === 'lib') +
        '</div>' +
      '</div>' +
      '<div class="ss-field">' +
        '<div class="ss-label">Тема</div>' +
        '<div class="ss-themes" role="radiogroup" aria-label="Тема">' +
          '<button type="button" class="ss-theme ss-theme-dark' + (th === 'dark' ? ' is-on' : '') + '" data-ui-theme="dark" role="radio" aria-checked="' + (th === 'dark' ? 'true' : 'false') + '"><span class="ss-theme-dot"></span><b>Тёмная</b></button>' +
          '<button type="button" class="ss-theme ss-theme-light' + (th === 'light' ? ' is-on' : '') + '" data-ui-theme="light" role="radio" aria-checked="' + (th === 'light' ? 'true' : 'false') + '"><span class="ss-theme-dot"></span><b>Светлая</b></button>' +
        '</div>' +
      '</div>' +
      '<div class="ss-hint">' + I('check') + 'Применяется сразу и хранится в этом браузере</div>' +
    '</div>';
  }
  function syncSiteSettings() {
    if (!settingsOpen || !siteOverlays) return;
    siteOverlays.querySelectorAll('[data-ui-skin]').forEach(function (b) {
      const on = b.getAttribute('data-ui-skin') === skin();
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    siteOverlays.querySelectorAll('[data-ui-theme]').forEach(function (b) {
      const on = b.getAttribute('data-ui-theme') === theme();
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  function openSiteSettings() {
    if (onboardOpen) return;
    lastFocus = document.activeElement;
    settingsOpen = true;
    settingsClosing = false;
    let html;
    if (skin() === 'lib') {
      html = '<div class="overlay ov-site-settings" id="ovSiteSettings"><div class="overlay-backdrop" data-act="close-site-settings"></div>' +
        '<div class="site-settings-modal" role="dialog" aria-modal="true" aria-labelledby="siteSetTitle" tabindex="-1">' +
          '<div class="site-set-head"><div><div class="site-set-eyebrow">Настройки</div><h2 id="siteSetTitle">Оформление</h2></div>' +
          '<button class="icon-btn set-close" type="button" data-act="close-site-settings" aria-label="Закрыть настройки" title="Закрыть">' + I('x') + '</button></div>' +
          '<div class="site-set-body">' + siteSettingsBodyHtml() + '</div>' +
        '</div></div>';
    } else {
      html = '<div class="drawer-wrap site-set-wrap"><div class="drawer-bg" data-act="close-site-settings"></div>' +
        '<aside class="drawer drawer-right site-set-drawer" role="dialog" aria-modal="true" aria-labelledby="siteSetTitle" tabindex="-1">' +
          '<div class="drawer-head"><div class="drawer-head-txt"><div class="drawer-eyebrow">Настройки</div><h2 class="drawer-title" id="siteSetTitle">Оформление</h2></div>' +
          '<button class="icon-btn" type="button" data-act="close-site-settings" aria-label="Закрыть настройки" title="Закрыть">' + I('x') + '</button></div>' +
          '<div class="drawer-body site-set-body">' + siteSettingsBodyHtml() + '</div>' +
        '</aside></div>';
    }
    siteOverlays.innerHTML = html;
    document.documentElement.classList.add('no-scroll');
    const dlg = siteOverlays.querySelector('[role="dialog"]');
    if (dlg) { try { dlg.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
  }
  function closeSiteSettings(immediate) {
    if (!settingsOpen) return;
    settingsOpen = false;
    const root = siteOverlays && siteOverlays.firstElementChild;
    const fin = function () {
      if (settingsOpen || onboardOpen) return;
      if (siteOverlays) siteOverlays.innerHTML = '';
      document.documentElement.classList.remove('no-scroll');
    };
    if (root && !immediate && !OR.reducedMotion()) {
      settingsClosing = true;
      OR.animateOut(root, function () { settingsClosing = false; fin(); }, 250);
    } else fin();
    if (lastFocus && lastFocus.isConnected && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
    lastFocus = null;
  }
  /* ---------- first-visit onboarding: selectable previews + one «Подтвердить» button ---------- */
  let onboardSel = 'hub', onboardClosing = false;
  function onboardingHtml(sel) {
    function card(kind, title, desc) {
      const on = kind === sel;
      return '<button type="button" class="onboard-card onboard-card-' + kind + (on ? ' is-sel' : '') + '" data-onboard-skin="' + kind + '" role="radio" aria-checked="' + (on ? 'true' : 'false') + '" tabindex="' + (on ? '0' : '-1') + '">' +
        '<span class="onboard-prev">' + designPreview(kind) + '</span>' +
        '<span class="onboard-txt"><b>' + title + '</b><span>' + desc + '</span></span>' +
        '<span class="onboard-check" aria-hidden="true">' + I('check') + '</span>' +
        '<span class="sr-only onboard-sr">' + (on ? 'выбрано' : 'не выбрано') + '</span>' +
      '</button>';
    }
    return '<div class="onboard" id="onboard">' +
      '<div class="onboard-backdrop" aria-hidden="true"></div>' +
      '<div class="onboard-dialog" role="dialog" aria-modal="true" aria-labelledby="onboardTitle" aria-describedby="onboardSub" tabindex="-1">' +
        '<div class="onboard-head"><div class="onboard-eyebrow">OpenRanobe</div>' +
          '<h2 id="onboardTitle">Выберите оформление</h2>' +
          '<p id="onboardSub">Нажмите на карточку, чтобы примерить оформление · позже можно поменять в настройках</p></div>' +
        '<div class="onboard-cards" role="radiogroup" aria-label="Оформление">' +
          card('hub', 'Хаб', 'Тёмный, в духе RanobeHub: оранжевый акцент, плотные карточки') +
          card('lib', 'Либ', 'В духе RanobeLib: тёмно-синий, баннер-обложка, компактные списки') +
        '</div>' +
        '<div class="onboard-foot">' +
          '<button type="button" class="btn btn-primary btn-lg onboard-confirm" id="onboardConfirm" data-act="onboard-confirm"' + (sel ? '' : ' disabled') + '>' + I('check') + 'Подтвердить</button>' +
          '<span class="onboard-foot-note">' + I('info') + '<span>Стрелки ← → переключают оформление, Enter подтверждает</span></span>' +
        '</div>' +
      '</div></div>';
  }
  /* Live preview behind the modal: temporarily apply the selected skin (not persisted until «Подтвердить»). */
  function previewOnboardingSkin(kind) {
    kind = kind === 'lib' ? 'lib' : 'hub';
    if (OR.ui.skin !== kind) {
      OR.ui.skin = kind;
      if (OR.reader && OR.reader.syncSkinDefault) OR.reader.syncSkinDefault(kind);
      applyUiDom();
      renderShell();
      handleRoute({ keepScroll: true, noVT: true });
    }
  }
  function selectOnboarding(kind, focusCard) {
    if (onboardClosing) return;
    kind = kind === 'lib' ? 'lib' : 'hub';
    onboardSel = kind;
    const dial = siteOverlays && siteOverlays.querySelector('.onboard-dialog');
    if (!dial) return;
    dial.querySelectorAll('.onboard-card').forEach(function (b) {
      const on = b.getAttribute('data-onboard-skin') === kind;
      b.classList.toggle('is-sel', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      const sr = b.querySelector('.onboard-sr');
      if (sr) sr.textContent = on ? 'выбрано' : 'не выбрано';
      if (on && focusCard) { try { b.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
    });
    const btn = dial.querySelector('#onboardConfirm');
    if (btn) btn.disabled = false;
    previewOnboardingSkin(kind);
  }
  function openOnboarding() {
    if (onboardOpen || !siteOverlays) return;
    onboardOpen = true; onboardClosing = false;
    onboardSel = 'hub';
    siteOverlays.innerHTML = onboardingHtml(onboardSel);
    document.documentElement.classList.add('no-scroll', 'onboarding-live');
    const first = siteOverlays.querySelector('.onboard-card.is-sel');
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
  }
  function finishOnboarding(nextSkin) {
    if (!onboardOpen || onboardClosing) return;
    const sk = (nextSkin || onboardSel) === 'lib' ? 'lib' : 'hub';
    onboardClosing = true;
    const root = siteOverlays && siteOverlays.querySelector('.onboard');
    const done = function () {
      if (!onboardOpen) return;
      onboardOpen = false; onboardClosing = false;
      if (siteOverlays) siteOverlays.innerHTML = '';
      document.documentElement.classList.remove('no-scroll', 'onboarding-live');
      /* preview already applied the skin; setUi persists it (and re-renders if it was not previewed) */
      setUi({ skin: sk, theme: 'dark' });
      OR.toast('Оформление «' + (sk === 'lib' ? 'Либ' : 'Хаб') + '» выбрано');
      try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
    };
    if (root && !OR.reducedMotion()) {
      const btns = siteOverlays.querySelectorAll('.onboard button');
      btns.forEach(function (b) { b.disabled = true; });
      OR.animateOut(root, done, 280);
    } else done();
  }
  function trapFocus(e) {
    const root = onboardOpen ? siteOverlays.querySelector('.onboard-dialog') : (settingsOpen ? siteOverlays.querySelector('[role="dialog"]') : null);
    if (!root || e.key !== 'Tab') return false;
    const f = Array.prototype.slice.call(root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!f.length) return false;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); return true; }
    if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) { e.preventDefault(); first.focus(); return true; }
    return false;
  }

  /* ---------- chapter-title shared element (View Transitions) ---------- */
  function markChapterLink(link) {
    if (!link) return;
    const m = /\/chapter\/(\d+)/.exec(link.getAttribute('href') || '');
    if (!m) return;
    const title = link.querySelector('.chapter-row-title, .toc-title, .toc-name, .r-pager-t, .pager-card b, .chapter-title, .toc-main');
    if (!title) return;
    title.style.viewTransitionName = 'chapter-title-' + m[1];
    title.style.viewTransitionClass = 'chapter-title-transition';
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
      else if (route.name === 'catalog') active = 'catalog';
      else if (route.name === 'top') active = 'top';
      document.querySelectorAll('#nav [data-nav]').forEach(function (a) {
        a.classList.toggle('is-on', a.getAttribute('data-nav') === active);
      });
    } else {
      const active = (route.name === 'catalog' || route.name === 'top') ? route.name : '';
      document.querySelectorAll('.main-nav [data-nav], .lib-mobile-nav [data-nav]').forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('data-nav') === active);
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

  /* Route entry: cross-fade pages through the View Transitions API when available (falls back to a direct render). */
  async function handleRoute(opts) {
    opts = opts || {};
    if (!opts.initial && !opts.noVT && OR.supportsVT()) {
      return OR.withViewTransition(function () { return renderRoute(opts); });
    }
    return renderRoute(opts);
  }
  async function renderRoute(opts) {
    const token = ++navToken;
    const route = OR.parseRoute();
    const keep = !!(opts && opts.keepScroll);
    const keepY = keep ? window.scrollY : 0;
    if (settingsOpen) closeSiteSettings(true);
    if (OR.reader) OR.reader.closeAll(true);
    document.documentElement.classList.remove('no-scroll');
    document.documentElement.dataset.view = (route.name === 'reader' || route.name === 'home' || route.name === 'catalog' || route.name === 'book' || route.name === 'top') ? route.name : 'other';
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
    else if (route.name === 'top') OR.views.renderTop(app, route);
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
    const ob = e.target.closest('[data-onboard-skin]');
    if (ob && onboardOpen) { selectOnboarding(ob.getAttribute('data-onboard-skin')); return; }
    if (onboardOpen) {
      const oc = e.target.closest('[data-act="onboard-confirm"]');
      if (oc) { finishOnboarding(); return; }
      return; /* modal: nothing behind it reacts while onboarding is open */
    }
    /* shared-element morph for chapter links (named only when the link is actually followed) */
    if (!e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      const chLink = e.target.closest('a[href*="/chapter/"]');
      if (chLink) markChapterLink(chLink);
    }
    const uiSkin = e.target.closest('[data-ui-skin]');
    if (uiSkin && settingsOpen) {
      const next = uiSkin.getAttribute('data-ui-skin');
      setUi({ skin: next, theme: theme() });
      if (!settingsOpen) openSiteSettings(); else syncSiteSettings();
      return;
    }
    const uiTheme = e.target.closest('[data-ui-theme]');
    if (uiTheme && settingsOpen) {
      setUi({ skin: skin(), theme: uiTheme.getAttribute('data-ui-theme') });
      syncSiteSettings();
      return;
    }
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const act = t.getAttribute('data-act');
    if (act === 'site-settings') { if (settingsOpen) closeSiteSettings(); else openSiteSettings(); return; }
    if (act === 'close-site-settings') { closeSiteSettings(); return; }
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
        t.innerHTML = clamped ? 'Подробнее…' : 'Свернуть';
      }
      return;
    }
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('#hsearchWrap')) hideSugg();
  });

  document.addEventListener('keydown', function (e) {
    if (onboardOpen) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        selectOnboarding(onboardSel === 'hub' ? 'lib' : 'hub', true);
        return;
      }
      if (e.key === 'Enter') {
        const ae = document.activeElement;
        if (ae && ae.id === 'onboardConfirm') return; /* native click confirms */
        e.preventDefault();
        finishOnboarding();
        return;
      }
      if (e.key === 'Tab') { trapFocus(e); return; }
      if (e.key === 'Escape') { e.preventDefault(); return; }
      return;
    }
    if (settingsOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeSiteSettings(); return; }
      if (trapFocus(e)) return;
    }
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
    handleRoute({ initial: true });
    if (!OR.uiStored()) openOnboarding();
  }

  OR.app = { setUi: setUi, setSkin: setSkin, setTheme: setTheme, handleRoute: handleRoute, skin: skin, theme: theme, openSiteSettings: openSiteSettings, closeSiteSettings: closeSiteSettings, openOnboarding: openOnboarding, finishOnboarding: finishOnboarding };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
