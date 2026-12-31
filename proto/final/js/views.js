/* OpenRanobe · final prototype — shared views: home, catalog, book (two skins: hub / lib) */
(function () {
  'use strict';
  const OR = window.OR;
  const Views = OR.views = {};
  const I = OR.icon, E = OR.esc, NB = OR.NB;
  const DUMMY = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

  function skin() { return (OR.ui && OR.ui.skin === 'lib') ? 'lib' : 'hub'; }
  function coverImg(book, opts) {
    opts = opts || {};
    return '<img src="' + OR.coverUrl(book) + '" alt="' + E(book.title) + '" loading="' + (opts.eager ? 'eager' : 'lazy') + '" decoding="async">';
  }
  function chaptersWord(n) { return OR.plural(n, ['глава', 'главы', 'глав']); }
  function booksWord(n) { return OR.plural(n, ['книга', 'книги', 'книг']); }
  function volsWord(n) { return OR.plural(n, ['том', 'тома', 'томов']); }
  function teamsWord(n) { return OR.plural(n, ['команда', 'команды', 'команд']); }

  /* Search matches title, original title, author and translation teams (so team/author chips lead to results). */
  function matchesQuery(b, q) {
    if (!q) return true;
    if (OR.norm(b.title).indexOf(q) >= 0) return true;
    if (OR.norm(b.originalTitle || '').indexOf(q) >= 0) return true;
    if (OR.norm(b.author || '').indexOf(q) >= 0) return true;
    const teams = b.teams || [];
    for (let i = 0; i < teams.length; i++) if (OR.norm(teams[i]).indexOf(q) >= 0) return true;
    return false;
  }
  function catalogYears() {
    const set = {};
    OR.state.books.forEach(function (b) { if (b.year) set[String(b.year)] = true; });
    return Object.keys(set).sort(function (a, b) { return Number(b) - Number(a); });
  }

  function initCoverFallback(root) {
    if (!root) return;
    root.querySelectorAll('img').forEach(function (img) {
      img.addEventListener('error', function () {
        if (img.dataset.failed) return;
        img.dataset.failed = '1';
        img.style.background = 'linear-gradient(145deg,#252a33,#12151b)';
      });
    });
  }

  /* ============================================================ HOME · HUB */

  function homeHubHtml() {
    const S = OR.state;
    const books = S.books;
    const byViews = books.slice().sort(function (a, b) { return (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0); });
    const byRating = books.slice().sort(function (a, b) { return (OR.ratingValue(b) || 0) - (OR.ratingValue(a) || 0) || (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0); });
    const byChapters = books.slice().sort(function (a, b) { return (b.chapterCount || 0) - (a.chapterCount || 0); });
    const cont = OR.continueList();
    const top = byViews.slice(0, 5);
    const main = top[0], left = top[1], right = top[2], extL = top[3], extR = top[4];
    function fanCard(b, cls, label) {
      if (!b) return '';
      return '<a class="ha-card ' + cls + '" href="#/book/' + b.id + '" aria-label="' + E(b.title) + '"' + (label ? '' : ' tabindex="-1"') + '><img src="' + OR.coverUrl(b) + '" alt="">' + '</a>';
    }

    let html = '<div class="home">';
    html += '<section class="hero container">' +
      '<div class="hero-copy">' +
        '<div class="hero-eyebrow"><i></i>Открытая библиотека ранобэ</div>' +
        '<h1>Истории, в которых<br><em>хочется остаться</em><span class="h1-dot">.</span></h1>' +
        '<p class="hero-lead">' + OR.num(books.length) + ' ' + booksWord(books.length) + ', ' + OR.num(S.totalChapters) + ' ' + chaptersWord(S.totalChapters) +
          ' и живые обсуждения. Выбирайте перевод, настраивайте шрифт и возвращайтесь к сохранённой главе.</p>' +
        '<div class="hero-cta">' +
          '<a class="btn btn-primary btn-lg" href="#/catalog">' + I('book') + 'Открыть каталог</a>' +
          '<button class="btn btn-secondary btn-lg" type="button" data-act="random">' + I('shuffle') + 'Случайная книга</button>' +
          '<a class="hero-extra" href="#/top?sort=rating">' +
            '<span class="he-ic">' + I('star') + '</span>' +
            '<span class="he-txt"><b>Топ рейтинга</b><i>Лучшие оценки</i></span>' +
            '<span class="he-go">' + I('arrow-right') + '</span>' +
          '</a>' +
        '</div>' +
      '</div>' +
      '<div class="hero-art">' +
        '<div class="ha-panel">' +
          '<div class="ha-top">' +
            '<div class="ha-kicker"><span>Выбор сообщества</span><i>Популярные книги</i></div>' +
            '<div class="ha-pages" aria-hidden="true"><b>Топ</b><span>5</span></div>' +
          '</div>' +
          '<div class="ha-stage">' +
            fanCard(extL, 'ha-ext ha-ext-left') +
            fanCard(left, 'ha-side ha-left') +
            fanCard(right, 'ha-side ha-right') +
            fanCard(extR, 'ha-ext ha-ext-right') +
            fanCard(main, 'ha-main', true) +
            '<span class="ha-shade" aria-hidden="true"></span>' +
            '<a class="ha-caption" href="#/book/' + main.id + '">' +
              '<b>' + E(main.title) + '</b>' +
              '<span class="ha-cap-meta"><span class="ha-cap-rate">' + OR.ratingEntries(main) + '</span><i>·</i><span>' + OR.num(main.chapterCount) + NB + chaptersWord(main.chapterCount) + '</span></span>' +
            '</a>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';

    if (cont.length) {
      html += '<section class="home-sec container home-cont">' +
        '<div class="sec-head"><div><h2 class="sec-title"><span class="sec-ic">' + I('eye') + '</span>Продолжить чтение</h2>' +
        '<p class="sec-sub">Вы остановились здесь — прогресс сохраняется в вашем браузере</p></div></div>' +
        '<div class="cont-grid">' +
        cont.map(function (c) {
          return '<a class="cont-card" href="#/book/' + c.book.id + '/chapter/' + c.ch.id + '">' +
            '<img class="cont-cover" src="' + OR.coverUrl(c.book) + '" alt="" loading="lazy">' +
            '<span class="cont-main">' +
              '<b class="cont-title">' + E(c.book.title) + '</b>' +
              '<span class="cont-ch">' + I('book') + E(c.ch.title) + '</span>' +
              '<span class="cont-bar"><i style="width:' + c.pct + '%"></i></span>' +
              '<span class="cont-meta"><span>Прочитано ' + c.pct + '%</span><span>Глава ' + OR.num(c.pos + 1) + ' из ' + OR.num(c.total) + (c.chPct >= 3 ? ' · ' + c.chPct + '%' : '') + '</span></span>' +
            '</span>' +
            '<span class="cont-go">' + I('arrow-right') + '</span>' +
          '</a>';
        }).join('') +
        '</div></section>';
    }

    html += '<section class="home-sec container">' +
      '<div class="sec-head"><div><h2 class="sec-title"><span class="sec-ic">' + I('trend') + '</span>Популярное</h2>' +
      '<p class="sec-sub">Книги, которые читают чаще всего</p></div>' +
      '<a class="sec-link" href="#/top?sort=views">Смотреть топ' + I('arrow-right') + '</a></div>' +
      '<div class="row-covers">' + byViews.slice(0, 6).map(function (b, i) { return cardHub(b, { eager: i < 3 }); }).join('') + '</div>' +
    '</section>';

    html += '<section class="home-sec container">' +
      '<div class="sec-head"><div><h2 class="sec-title"><span class="sec-ic">' + I('star') + '</span>Топ рейтинга</h2>' +
      '<p class="sec-sub">Лучшие оценки читателей архива</p></div>' +
      '<a class="sec-link" href="#/top?sort=rating">Смотреть топ' + I('arrow-right') + '</a></div>' +
      '<div class="row-covers">' + byRating.slice(0, 6).map(function (b) { return cardHub(b); }).join('') + '</div>' +
    '</section>';

    html += '<section class="home-sec container">' +
      '<div class="sec-head"><div><h2 class="sec-title"><span class="sec-ic">' + I('book') + '</span>Больше всего глав</h2>' +
      '<p class="sec-sub">Марафонские истории — запасайтесь терпением и закладками</p></div>' +
      '<a class="sec-link" href="#/top?sort=chapters">Смотреть топ' + I('arrow-right') + '</a></div>' +
      '<div class="rank-grid">' +
      byChapters.slice(0, 8).map(function (b, i) {
        return '<a class="rank-item" href="#/book/' + b.id + '">' +
          '<span class="rank-n">' + (i < 9 ? '0' : '') + (i + 1) + '</span>' +
          '<img class="rank-cover" src="' + OR.coverUrl(b) + '" alt="" loading="lazy">' +
          '<span class="rank-main"><b>' + E(b.title) + '</b><span>' + E(OR.shortAuthor(b.author)) + ' · ' + OR.ratingEntries(b) + '</span></span>' +
          '<span class="rank-val"><b>' + OR.num(b.chapterCount) + '</b><span>' + chaptersWord(b.chapterCount) + '</span></span>' +
        '</a>';
      }).join('') +
      '</div></section>';

    html += '<section class="home-sec container home-genres">' +
      '<div class="sec-head"><div><h2 class="sec-title"><span class="sec-ic">' + I('grid') + '</span>Жанры</h2>' +
      '<p class="sec-sub">Быстрый переход к подборкам каталога</p></div>' +
      '<a class="sec-link" href="#/catalog">Все книги' + I('arrow-right') + '</a></div>' +
      '<div class="genre-cloud">' + S.genres.map(function (g) {
        return '<a class="gpill" href="#/catalog?genre=' + encodeURIComponent(g.name) + '">' + E(g.name) + '<span>' + g.count + '</span></a>';
      }).join('') + '</div>' +
    '</section>';

    html += '</div>';
    return html;
  }

  function cardHub(book, opts) {
    opts = opts || {};
    const prog = OR.progressPct(book.id);
    const voices = book.chapterCount || 0;
    return '<a class="bcard" href="#/book/' + book.id + '" title="' + E(book.title) + '">' +
      '<span class="bcard-cover">' +
        coverImg(book, opts) +
        (OR.ratingSources(book).length ? '<span class="bcard-rating" title="Рейтинг">' + OR.ratingEntries(book) + '</span>' : '') +
        (prog ? '<span class="bcard-prog" title="Прочитано ' + prog + '%"><i style="width:' + prog + '%"></i></span>' : '') +
      '</span>' +
      '<span class="bcard-body">' +
        '<span class="bcard-title">' + E(book.title) + '</span>' +
        '<span class="bcard-author">' + E(OR.shortAuthor(book.author)) + '</span>' +
        '<span class="bcard-meta">' +
          '<span class="bcard-ch">' + OR.num(voices) + NB + chaptersWord(voices) + '</span>' +
          '<span class="bcard-status st-' + OR.statusCls(book.status) + '"><i></i>' + E(book.status) + '</span>' +
        '</span>' +
      '</span>' +
    '</a>';
  }

  /* ============================================================ HOME · LIB */

  function shelfCardLib(book, opts) {
    opts = opts || {};
    return '<a class="s-card" href="#/book/' + book.id + '" title="' + E(book.title) + '">' +
      '<div class="s-cover">' + coverImg(book, opts) +
        '<span class="s-shade" aria-hidden="true"></span>' +
        (OR.ratingSources(book).length ? '<span class="cover-badge rating" title="Рейтинг">' + OR.ratingEntries(book) + '</span>' : '') +
        '<span class="cover-badge chapters">Глава ' + OR.num(book.chapterCount) + '</span>' +
      '</div>' +
      '<div class="s-title">' + E(book.title) + '</div>' +
      '<div class="s-sub">' + E(OR.shortAuthor(book.author)) + '</div>' +
    '</a>';
  }
  function shelfContCardLib(entry) {
    const b = entry.book;
    return '<a class="s-card" href="#/book/' + b.id + '/chapter/' + entry.ch.id + '" title="Продолжить чтение: ' + E(b.title) + '">' +
      '<div class="s-cover">' + coverImg(b) +
        (OR.ratingSources(b).length ? '<span class="cover-badge rating" title="Рейтинг">' + OR.ratingEntries(b) + '</span>' : '') +
        '<span class="cover-badge progress">Гл. ' + OR.num(entry.pos + 1) + ' · ' + entry.pct + '%</span>' +
        '<span class="s-progress" aria-hidden="true"><i style="width:' + Math.max(1.5, Math.min(100, entry.pct)).toFixed(2) + '%"></i></span>' +
      '</div>' +
      '<div class="s-title">' + E(b.title) + '</div>' +
      '<div class="s-sub">' + (entry.chPct >= 3 ? entry.chPct + '% главы · ' : '') + E(OR.shortAuthor(b.author)) + '</div>' +
    '</a>';
  }
  function shelfLib(shelf) {
    const cards = shelf.items.map(function (entry) { return shelf.continueMode ? shelfContCardLib(entry) : shelfCardLib(entry); }).join('');
    const all = shelf.allHref ? '<a class="shelf-all" href="' + shelf.allHref + '">Все тайтлы ' + I('chev-right') + '</a>' : '';
    return '<section class="shelf" data-shelf="' + shelf.id + '">' +
      '<div class="shelf-head">' +
        '<div class="shelf-heading"><h2>' + E(shelf.title) + '</h2><span>' + E(shelf.note) + '</span></div>' +
        '<div class="shelf-tools">' + all +
          '<button class="shelf-arrow" type="button" data-act="shelf-scroll" data-dir="-1" aria-label="Прокрутить «' + E(shelf.title) + '» назад">' + I('chev-left') + '</button>' +
          '<button class="shelf-arrow" type="button" data-act="shelf-scroll" data-dir="1" aria-label="Прокрутить «' + E(shelf.title) + '» вперёд">' + I('chev-right') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="shelf-track">' + cards + '</div>' +
    '</section>';
  }

  function homeLibHtml() {
    const S = OR.state;
    const books = S.books;
    const stats = books.length + ' ' + OR.plural(books.length, ['тайтл', 'тайтла', 'тайтлов']) + ' · ' + OR.num(S.totalChapters) + ' ' + chaptersWord(S.totalChapters) + ' · ' + S.genres.length + ' ' + OR.plural(S.genres.length, ['жанр', 'жанра', 'жанров']);
    const cont = OR.continueList();
    const byViews = books.slice().sort(function (a, b) { return (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0) || a.id - b.id; });
    const byRating = books.slice().sort(function (a, b) { return (OR.ratingValue(b) || 0) - (OR.ratingValue(a) || 0) || (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0) || a.id - b.id; });
    const byChapters = books.slice().sort(function (a, b) { return (b.chapterCount || 0) - (a.chapterCount || 0) || a.id - b.id; });
    const shelves = [];
    if (cont.length) shelves.push({ id: 'continue', title: 'Продолжить чтение', note: 'Вы остановились здесь', items: cont, continueMode: true, allHref: null });
    shelves.push({ id: 'popular', title: 'Популярное', note: 'По количеству прочтений', items: byViews.slice(0, 14), allHref: '#/top?sort=views' });
    shelves.push({ id: 'rating', title: 'Топ рейтинга', note: 'Самые высокие оценки', items: byRating.slice(0, 14), allHref: '#/top?sort=rating' });
    shelves.push({ id: 'chapters', title: 'Больше всего глав', note: 'Самые длинные тайтлы каталога', items: byChapters.slice(0, 14), allHref: '#/top?sort=chapters' });
    const chips = S.genres.slice(0, 10).map(function (g) {
      return '<a class="chip chip-outline" href="#/catalog?genre=' + encodeURIComponent(g.name) + '">' + E(g.name) + ' <span class="chip-count">' + OR.num(g.count) + '</span></a>';
    }).join('');
    return '<div class="wrap home-top">' +
        '<div class="home-tools">' +
          '<form class="home-search" id="homeSearchForm" role="search" autocomplete="off">' +
            '<span class="hs-ico">' + I('search') + '</span>' +
            '<input id="homeSearchInput" type="search" name="q" placeholder="Название, автор или оригинал…" aria-label="Поиск по каталогу" autocomplete="off" spellcheck="false">' +
            '<button class="btn btn-primary hs-btn" type="submit">Найти</button>' +
          '</form>' +
          '<p class="home-stats">' + E(stats) + '</p>' +
        '</div>' +
        '<div class="home-genres" aria-label="Жанры">' + chips +
          '<a class="chip chip-more" href="#/catalog">Все жанры ' + I('chev-right') + '</a>' +
        '</div>' +
      '</div>' +
      '<div class="wrap shelves">' + shelves.map(shelfLib).join('') + '</div>';
  }

  Views.renderHome = function (app) {
    document.title = skin() === 'lib' ? 'OpenRanobe — библиотека ранобэ' : 'OpenRanobe — открытая библиотека ранобэ';
    app.innerHTML = skin() === 'lib' ? homeLibHtml() : homeHubHtml();
    initCoverFallback(app);
    const form = app.querySelector('#homeSearchForm');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const inp = app.querySelector('#homeSearchInput');
        const q = inp ? inp.value.trim() : '';
        location.hash = '#/catalog' + (q ? '?q=' + encodeURIComponent(q) : '');
      });
    }
  };

  /* ============================================================ CATALOG (shared logic) */

  const SORTS = ['views', 'rating', 'chapters', 'title'];
  const SORT_LABELS = { views: 'По просмотрам', rating: 'По рейтингу', chapters: 'По главам', title: 'По алфавиту' };
  const TOP_GENRES = 10;
  const cat = { q: '', sort: 'views', dir: 'desc', genre: '', year: '', genresOpen: false };
  Views.catState = cat;

  function readCatalogQuery(query, sk) {
    let rawSort = query.get('sort');
    if (rawSort === 'alpha') rawSort = 'title';
    const defSort = sk === 'lib' ? 'rating' : 'views';
    const sort = SORTS.indexOf(rawSort) >= 0 ? rawSort : defSort;
    const rawDir = query.get('dir') || query.get('order');
    const dir = rawDir === 'asc' ? 'asc' : (rawDir === 'desc' ? 'desc' : (sort === 'title' ? 'asc' : 'desc'));
    const g = query.get('genre') || '';
    const genre = g && OR.state.genres.some(function (x) { return x.name === g; }) ? g : '';
    const rawYear = query.get('year') || '';
    const year = /^\d{4}$/.test(rawYear) && OR.state.books.some(function (b) { return String(b.year) === rawYear; }) ? rawYear : '';
    return { q: query.get('q') || '', sort: sort, dir: dir, genre: genre, year: year };
  }

  function catFiltered(state) {
    const q = OR.norm(state.q);
    const list = OR.state.books.filter(function (b) {
      if (state.genre && (b.genres || []).indexOf(state.genre) < 0) return false;
      if (state.year && String(b.year) !== state.year) return false;
      return matchesQuery(b, q);
    });
    const mul = state.dir === 'asc' ? 1 : -1;
    const cmp = {
      views: function (a, b) { return (OR.viewsValue(a) || 0) - (OR.viewsValue(b) || 0) || (OR.ratingValue(b) || 0) - (OR.ratingValue(a) || 0); },
      rating: function (a, b) { return (OR.ratingValue(a) || 0) - (OR.ratingValue(b) || 0) || (OR.viewsValue(a) || 0) - (OR.viewsValue(b) || 0); },
      chapters: function (a, b) { return (a.chapterCount || 0) - (b.chapterCount || 0) || (OR.viewsValue(a) || 0) - (OR.viewsValue(b) || 0); },
      title: function (a, b) { return a.title.localeCompare(b.title, 'ru', { sensitivity: 'base' }) || a.id - b.id; }
    }[state.sort];
    list.sort(function (a, b) { return cmp(a, b) * mul; });
    return list;
  }

  /* ---------- catalog · hub ---------- */

  function genreChipsHub() {
    const all = OR.state.genres;
    const top = all.slice(0, TOP_GENRES);
    let show = cat.genresOpen ? all : top;
    if (!cat.genresOpen && cat.genre && !top.some(function (g) { return g.name === cat.genre; })) {
      show = top.concat(all.filter(function (g) { return g.name === cat.genre; }));
    }
    let h = '<button type="button" class="chip' + (!cat.genre ? ' is-on' : '') + '" data-genre="">Все<span>' + OR.state.books.length + '</span></button>';
    show.forEach(function (g) {
      h += '<button type="button" class="chip' + (cat.genre === g.name ? ' is-on' : '') + '" data-genre="' + E(g.name) + '">' + E(g.name) + '<span>' + g.count + '</span></button>';
    });
    if (all.length > TOP_GENRES) {
      h += '<button type="button" class="chip chip-ghost" data-genres-toggle>' + (cat.genresOpen ? 'Свернуть' : 'Ещё ' + (all.length - TOP_GENRES)) + '</button>';
    }
    return h;
  }

  function emptyHubHtml() {
    const bits = [];
    if (cat.q.trim()) bits.push('по запросу «' + E(cat.q.trim()) + '»');
    if (cat.genre) bits.push('в жанре «' + E(cat.genre) + '»');
    if (cat.year) bits.push('за ' + E(cat.year) + ' год');
    return '<div class="empty">' +
      '<span class="empty-ic">' + I('search') + '</span>' +
      '<h2>Ничего не нашлось</h2>' +
      '<p>Книг ' + (bits.join(' ') || 'с выбранными фильтрами') + ' нет в архиве. Попробуйте изменить запрос или сбросить фильтры.</p>' +
      '<div class="empty-actions">' +
        '<button type="button" class="btn btn-primary" data-act="cat-reset">' + I('reset') + 'Сбросить поиск и фильтры</button>' +
        '<a class="btn btn-secondary" href="#/top?sort=rating">Топ по рейтингу</a>' +
      '</div>' +
    '</div>';
  }

  function catApplyHub(app) {
    if (!app || !app.querySelector('#catGrid')) return;
    const grid = app.querySelector('#catGrid');
    const list = catFiltered(cat);
    const total = OR.state.books.length;
    grid.className = list.length ? 'grid-cards' : 'grid-plain';
    grid.innerHTML = list.length ? list.map(function (b, i) { return cardHub(b, { eager: i < 6 }); }).join('') : emptyHubHtml();
    initCoverFallback(grid);

    const chips = app.querySelector('#genreChips');
    if (chips) chips.innerHTML = genreChipsHub();
    const sortEl = app.querySelector('#catSort');
    if (sortEl && sortEl.value !== cat.sort) sortEl.value = cat.sort;
    const yearEl = app.querySelector('#catYear');
    if (yearEl && yearEl.value !== cat.year) yearEl.value = cat.year;
    const dirBtn = app.querySelector('#catDir');
    if (dirBtn) {
      dirBtn.innerHTML = I(cat.dir === 'desc' ? 'arrow-down' : 'arrow-up');
      dirBtn.title = cat.dir === 'desc' ? 'Сортировка по убыванию' : 'Сортировка по возрастанию';
      dirBtn.setAttribute('aria-label', dirBtn.title);
    }
    const clearBtn = app.querySelector('#catClear');
    if (clearBtn) clearBtn.hidden = !cat.q;
    const meta = app.querySelector('#catMeta');
    if (meta) {
      const active = !!(cat.q.trim() || cat.genre || cat.year);
      const bits = [];
      if (cat.q.trim()) bits.push('запрос «' + E(cat.q.trim()) + '»');
      if (cat.genre) bits.push('жанр «' + E(cat.genre) + '»');
      if (cat.year) bits.push('год «' + E(cat.year) + '»');
      const sortName = { views: 'по просмотрам', rating: 'по рейтингу', chapters: 'по главам', title: 'по алфавиту' }[cat.sort];
      meta.innerHTML = '<span>Показано <b>' + list.length + '</b> из ' + total + '</span>' +
        '<span class="cat-meta-r">' + (active ? bits.join(' · ') + ' <button type="button" class="link-btn" data-act="cat-reset">Сбросить</button>' : 'Сортировка: ' + sortName + ', ' + (cat.dir === 'desc' ? 'сначала больше' : 'сначала меньше')) + '</span>';
    }
    const hash = OR.catalogHash(cat);
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }

  function renderCatalogHub(app, route) {
    const p = route.query;
    const parsed = readCatalogQuery(p, 'hub');
    cat.q = parsed.q; cat.sort = parsed.sort; cat.dir = parsed.dir; cat.genre = parsed.genre; cat.year = parsed.year;
    document.title = (cat.q ? 'Поиск: ' + cat.q + ' — ' : '') + 'Каталог — OpenRanobe';
    const total = OR.state.books.length;
    app.innerHTML = '<section class="page container catalog-page">' +
      '<div class="cat-head">' +
        '<div class="cat-head-l">' +
          '<div class="eyebrow"><i></i>Архив библиотеки · только чтение</div>' +
          '<h1 class="page-h1">Каталог <span class="count-pill">' + total + NB + booksWord(total) + '</span></h1>' +
          '<p class="page-lead">Полное собрание библиотеки: обложки, рейтинги, команды переводов и оглавления. Найдите книгу по названию, автору, оригинальному имени или команде перевода.</p>' +
        '</div>' +
        '<div class="cat-search">' +
          '<span class="cat-search-ic">' + I('search') + '</span>' +
          '<input id="catQ" type="search" placeholder="Название, автор или оригинал..." value="' + E(cat.q) + '" autocomplete="off" spellcheck="false" aria-label="Поиск по каталогу">' +
          '<button class="cat-clear" id="catClear" type="button" title="Очистить поиск" aria-label="Очистить поиск">' + I('x') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="cat-bar">' +
        '<div class="chips" id="genreChips" role="group" aria-label="Фильтр по жанру"></div>' +
        '<div class="cat-tools">' +
          '<label class="sel-wrap" title="Фильтр по году"><span class="sel-ic">' + I('clock') + '</span>' +
            '<select id="catYear" class="sel" aria-label="Год выхода">' +
              '<option value="">Все годы</option>' +
              catalogYears().map(function (y) { return '<option value="' + y + '">' + y + ' год</option>'; }).join('') +
            '</select>' + I('chev-down', 'sel-chev') +
          '</label>' +
          '<label class="sel-wrap"><span class="sel-ic">' + I('sort') + '</span>' +
            '<select id="catSort" class="sel" aria-label="Сортировка">' +
              '<option value="views">По просмотрам</option>' +
              '<option value="rating">По рейтингу</option>' +
              '<option value="chapters">По главам</option>' +
              '<option value="title">По алфавиту</option>' +
            '</select>' + I('chev-down', 'sel-chev') +
          '</label>' +
          '<button class="dir-btn" id="catDir" type="button"></button>' +
        '</div>' +
      '</div>' +
      '<div class="cat-meta" id="catMeta"></div>' +
      '<div class="grid-cards" id="catGrid"></div>' +
    '</section>';

    const qInput = app.querySelector('#catQ');
    let tmr = null;
    qInput.addEventListener('input', function () {
      cat.q = qInput.value;
      clearTimeout(tmr);
      tmr = setTimeout(function () { catApplyHub(app); }, 120);
    });
    qInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tmr); cat.q = qInput.value; catApplyHub(app); }
      if (e.key === 'Escape' && qInput.value) { e.preventDefault(); qInput.value = ''; cat.q = ''; catApplyHub(app); }
    });
    app.querySelector('#catSort').addEventListener('change', function (e) {
      cat.sort = e.target.value;
      cat.dir = cat.sort === 'title' ? 'asc' : 'desc';
      catApplyHub(app);
    });
    app.querySelector('#catYear').addEventListener('change', function (e) {
      cat.year = e.target.value;
      catApplyHub(app);
    });
    app.querySelector('#catDir').addEventListener('click', function () {
      cat.dir = cat.dir === 'desc' ? 'asc' : 'desc';
      catApplyHub(app);
    });
    app.querySelector('#catClear').addEventListener('click', function () {
      cat.q = ''; qInput.value = ''; catApplyHub(app); qInput.focus();
    });
    app.querySelector('#genreChips').addEventListener('click', function (e) {
      const g = e.target.closest('[data-genre]');
      if (g) { cat.genre = g.getAttribute('data-genre'); catApplyHub(app); return; }
      if (e.target.closest('[data-genres-toggle]')) {
        cat.genresOpen = !cat.genresOpen;
        const chips = app.querySelector('#genreChips');
        if (chips) chips.innerHTML = genreChipsHub();
      }
    });
    app.querySelector('.catalog-page').addEventListener('click', function (e) {
      if (e.target.closest('[data-act="cat-reset"]')) {
        cat.q = ''; cat.genre = ''; cat.year = '';
        qInput.value = '';
        const yEl = app.querySelector('#catYear');
        if (yEl) yEl.value = '';
        catApplyHub(app);
        qInput.focus();
      }
    });
    catApplyHub(app);
  }

  /* ---------- catalog · lib ---------- */

  function cardLibCatalog(b, eager) {
    return '<a class="cat-card" href="#/book/' + b.id + '">' +
      '<div class="cat-cover">' + coverImg(b, { eager: eager }) +
        (OR.ratingSources(b).length ? '<span class="cat-rating" title="Рейтинг">' + OR.ratingEntries(b) + '</span>' : '') +
      '</div>' +
      '<div class="cat-info">' +
        '<div class="cat-name" title="' + E(b.title) + '">' + E(b.title) + '</div>' +
        '<div class="cat-author" title="' + E(b.author) + '">' + E(OR.shortAuthor(b.author)) + '</div>' +
        '<div class="cat-meta"><span class="cat-ch" title="Количество глав">' + I('book') + OR.num(b.chapterCount) + '</span><span class="cat-year" title="Год">' + (b.year != null ? E(b.year) : '—') + '</span></div>' +
      '</div>' +
    '</a>';
  }

  function renderCatalogLib(app, route) {
    const p = route.query;
    const sk = 'lib';
    const defaultSort = 'rating';
    const ui = readCatalogQuery(p, sk);
    document.title = 'Каталог — OpenRanobe';
    const totalBooks = OR.state.books.length;
    const optionsGenre = '<option value="">Все жанры (' + totalBooks + ')</option>' + OR.state.genres.map(function (g) {
      return '<option value="' + E(g.name) + '"' + (g.name === ui.genre ? ' selected' : '') + '>' + E(g.name) + ' (' + g.count + ')</option>';
    }).join('');
    const optionsSort = SORTS.map(function (k) {
      return '<option value="' + k + '"' + (k === ui.sort ? ' selected' : '') + '>' + SORT_LABELS[k] + '</option>';
    }).join('');
    const optionsYear = '<option value="">Все годы</option>' + catalogYears().map(function (y) {
      return '<option value="' + y + '"' + (y === ui.year ? ' selected' : '') + '>' + y + ' год</option>';
    }).join('');

    app.innerHTML = '<section class="view-catalog"><div class="wrap cat-wrap">' +
      '<div class="cat-head">' +
        '<div class="cat-title-row"><h1>Каталог</h1><span class="count-pill" id="catCount"></span></div>' +
        '<p class="cat-sub">Все тайтлы библиотеки. Поиск идёт по названию, оригинальному названию, автору и команде перевода.</p>' +
      '</div>' +
      '<div class="cat-toolbar" role="search">' +
        '<label class="cat-search">' + I('search') +
          '<input id="catSearch" type="search" placeholder="Поиск по названию, автору или оригиналу…" aria-label="Поиск по каталогу" value="' + E(ui.q) + '" autocomplete="off" spellcheck="false">' +
        '</label>' +
        '<label class="cat-select cat-genre-wrap"><span class="sr-only">Жанр</span><select id="catGenre" aria-label="Фильтр по жанру">' + optionsGenre + '</select>' + I('chev-down') + '</label>' +
        '<label class="cat-select cat-year-wrap"><span class="sr-only">Год</span><select id="catYear" aria-label="Год выхода">' + optionsYear + '</select>' + I('chev-down') + '</label>' +
        '<label class="cat-select cat-sort-wrap"><span class="sr-only">Сортировка</span><select id="catSort" aria-label="Сортировка">' + optionsSort + '</select>' + I('chev-down') + '</label>' +
        '<button type="button" class="cat-order" id="catOrder" title="Направление сортировки"></button>' +
        '<button type="button" class="btn btn-ghost cat-reset" id="catReset" title="Сбросить поиск и фильтр">Сбросить</button>' +
      '</div>' +
      '<div class="cat-grid" id="catGrid"></div>' +
      '<div class="cat-empty" id="catEmpty" hidden>' +
        '<div class="cat-empty-ico">' + I('search') + '</div>' +
        '<h2>Ничего не найдено</h2>' +
        '<p id="catEmptyText">Попробуйте изменить запрос или сбросить фильтры.</p>' +
        '<button type="button" class="btn btn-primary" id="catEmptyReset">Сбросить поиск и фильтры</button>' +
      '</div>' +
    '</div></section>';

    const search = app.querySelector('#catSearch');
    const genreSel = app.querySelector('#catGenre');
    const sortSel = app.querySelector('#catSort');
    const orderBtn = app.querySelector('#catOrder');
    const resetBtn = app.querySelector('#catReset');
    const grid = app.querySelector('#catGrid');
    const emptyEl = app.querySelector('#catEmpty');
    const countEl = app.querySelector('#catCount');
    const emptyText = app.querySelector('#catEmptyText');

    function syncUrl() {
      const hash = OR.catalogHash({ q: ui.q, genre: ui.genre, year: ui.year, sort: ui.sort, dir: ui.dir });
      if (location.hash !== hash) history.replaceState(null, '', hash);
    }
    function updateOrderBtn() {
      const asc = ui.dir === 'asc';
      orderBtn.innerHTML = I(asc ? 'arrow-up' : 'arrow-down') + '<span>' + (asc ? 'Возр.' : 'Убыв.') + '</span>';
      orderBtn.setAttribute('aria-label', 'Направление сортировки: по ' + (asc ? 'возрастанию' : 'убыванию') + '. Нажмите, чтобы изменить');
      orderBtn.title = asc ? 'По возрастанию' : 'По убыванию';
    }
    function renderList() {
      const q = OR.norm(ui.q.trim());
      const list = OR.state.books.filter(function (b) {
        if (ui.genre && (b.genres || []).indexOf(ui.genre) === -1) return false;
        if (ui.year && String(b.year) !== ui.year) return false;
        return matchesQuery(b, q);
      });
      list.sort(function (a, b) {
        let r = 0;
        if (ui.sort === 'rating') r = (OR.ratingValue(a) || 0) - (OR.ratingValue(b) || 0);
        else if (ui.sort === 'views') r = (OR.viewsValue(a) || 0) - (OR.viewsValue(b) || 0);
        else if (ui.sort === 'chapters') r = (a.chapterCount || 0) - (b.chapterCount || 0);
        else r = a.title.localeCompare(b.title, 'ru', { sensitivity: 'base' });
        if (r !== 0) return ui.dir === 'asc' ? r : -r;
        if (ui.sort === 'rating') return (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0) || a.title.localeCompare(b.title, 'ru');
        return a.title.localeCompare(b.title, 'ru') || a.id - b.id;
      });
      const active = !!ui.q.trim() || !!ui.genre || !!ui.year;
      countEl.innerHTML = active ? 'Найдено: <b>' + OR.num(list.length) + '</b> из ' + OR.num(totalBooks) : OR.num(totalBooks) + ' ' + booksWord(totalBooks);
      resetBtn.hidden = !active;
      grid.innerHTML = list.map(function (b, i) { return cardLibCatalog(b, i < 8); }).join('');
      initCoverFallback(grid);
      grid.hidden = list.length === 0;
      emptyEl.hidden = list.length !== 0;
      if (!list.length) {
        const parts = [];
        if (ui.q.trim()) parts.push('по запросу «' + ui.q.trim() + '»');
        if (ui.genre) parts.push('в жанре «' + ui.genre + '»');
        if (ui.year) parts.push('за ' + ui.year + ' год');
        emptyText.textContent = 'Ничего не нашлось ' + parts.join(' и ') + '. Попробуйте изменить запрос или сбросить фильтры.';
      }
    }
    function resetCatalogLib() {
      ui.q = ''; ui.genre = ''; ui.year = ''; ui.sort = defaultSort; ui.dir = 'desc';
      search.value = ''; genreSel.value = ''; sortSel.value = defaultSort;
      const yearSelEl = app.querySelector('#catYear');
      if (yearSelEl) yearSelEl.value = '';
      updateOrderBtn(); renderList(); syncUrl();
      try { search.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }

    search.addEventListener('input', function () { ui.q = search.value; syncUrl(); renderList(); });
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && search.value) { e.preventDefault(); search.value = ''; ui.q = ''; syncUrl(); renderList(); }
    });
    genreSel.addEventListener('change', function () { ui.genre = genreSel.value; syncUrl(); renderList(); });
    app.querySelector('#catYear').addEventListener('change', function (e) { ui.year = e.target.value; syncUrl(); renderList(); });
    sortSel.addEventListener('change', function () {
      ui.sort = sortSel.value;
      ui.dir = ui.sort === 'title' ? 'asc' : 'desc';
      updateOrderBtn(); syncUrl(); renderList();
    });
    orderBtn.addEventListener('click', function () { ui.dir = ui.dir === 'desc' ? 'asc' : 'desc'; syncUrl(); updateOrderBtn(); renderList(); });
    resetBtn.addEventListener('click', resetCatalogLib);
    app.querySelector('#catEmptyReset').addEventListener('click', resetCatalogLib);

    updateOrderBtn();
    renderList();
    syncUrl();
  }

  Views.renderCatalog = function (app, route) {
    if (skin() === 'lib') renderCatalogLib(app, route);
    else renderCatalogHub(app, route);
  };

  /* ============================================================ TOP (separate ranking page) */

  const TOP_SORTS = ['views', 'rating', 'chapters'];
  const TOP_LABELS = { views: 'По прочтениям', rating: 'Лучшие оценки', chapters: 'Самые длинные' };
  const TOP_DESC = { views: 'Книги, которые читают чаще всего', rating: 'Самые высокие оценки читателей', chapters: 'Самые длинные истории по числу глав' };
  const TOP_PAGE = 50;
  const topState = { sort: 'views', shown: TOP_PAGE };
  Views.topState = topState;

  function topSorted(sort) {
    const list = OR.state.books.slice();
    if (sort === 'rating') {
      list.sort(function (a, b) { return (OR.ratingValue(b) || 0) - (OR.ratingValue(a) || 0) || (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0) || a.id - b.id; });
    } else if (sort === 'chapters') {
      list.sort(function (a, b) { return (b.chapterCount || 0) - (a.chapterCount || 0) || (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0) || a.id - b.id; });
    } else {
      list.sort(function (a, b) { return (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0) || (OR.ratingValue(b) || 0) - (OR.ratingValue(a) || 0) || a.id - b.id; });
    }
    return list;
  }
  Views.topSorted = topSorted;

  function topRowHtml(b, i) {
    const rank = i + 1;
    const topCls = rank <= 3 ? ' is-top is-top' + rank : '';
    const genres = (b.genres || []).slice(0, 3).map(function (g) {
      return '<a class="top-genre" href="#/catalog?genre=' + encodeURIComponent(g) + '">' + E(g) + '</a>';
    }).join('');
    return '<li class="top-row' + topCls + '" data-rank="' + rank + '" data-book="' + b.id + '">' +
      '<span class="top-rank" aria-label="Место ' + rank + '">' + rank + '</span>' +
      '<a class="top-cover" href="#/book/' + b.id + '" tabindex="-1" aria-hidden="true"><img src="' + OR.coverUrl(b) + '" alt="" loading="' + (i < 8 ? 'eager' : 'lazy') + '" decoding="async"></a>' +
      '<div class="top-main">' +
        '<a class="top-title" href="#/book/' + b.id + '">' + E(b.title) + '</a>' +
        (b.originalTitle ? '<div class="top-orig">' + E(b.originalTitle) + '</div>' : '') +
        '<div class="top-sub"><span class="top-author">' + E(OR.shortAuthor(b.author)) + '</span>' +
          (genres ? '<span class="top-genres">' + genres + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="top-stats">' +
        '<span class="top-stat top-stat-rate" title="Рейтинг">' + (OR.ratingSources(b).length ? OR.ratingEntries(b) : '<b>—</b>') + '</span>' +
        '<span class="top-stat top-stat-views" title="Просмотры">' + (OR.viewSources(b).length ? OR.viewEntries(b) : '<b>—</b>') + '</span>' +
        '<span class="top-stat top-stat-ch" title="Количество глав">' + I('book') + '<b>' + OR.num(b.chapterCount) + '</b><em>' + chaptersWord(b.chapterCount) + '</em></span>' +
      '</div>' +
    '</li>';
  }

  function topPageHtml(sk) {
    const sorted = topSorted(topState.sort);
    const tabs = TOP_SORTS.map(function (s) {
      return '<button type="button" class="top-tab' + (s === topState.sort ? ' is-on' : '') + '" role="tab" aria-selected="' + (s === topState.sort ? 'true' : 'false') + '" data-top-sort="' + s + '">' + TOP_LABELS[s] + '</button>';
    }).join('');
    if (sk === 'lib') {
      return '<section class="view-top"><div class="wrap top-wrap">' +
        '<div class="top-head"><div class="cat-title-row"><h1>Топ</h1><span class="count-pill">' + OR.num(sorted.length) + ' ' + booksWord(sorted.length) + '</span></div>' +
        '<p class="cat-sub">' + TOP_DESC[topState.sort] + ' · рейтинги и просмотры RanobeHub</p></div>' +
        '<div class="top-tabs" role="tablist" aria-label="Подборка топа">' + tabs + '</div>' +
        '<div class="top-meta" id="topMeta"></div>' +
        '<ol class="top-list top-list--lib" id="topList"></ol>' +
        '<div class="top-foot" id="topFoot"></div>' +
      '</div></section>';
    }
    return '<section class="page container top-page">' +
      '<div class="top-head"><div class="eyebrow"><i></i>Рейтинги библиотеки</div>' +
      '<h1 class="page-h1">Топ <span class="count-pill">' + OR.num(sorted.length) + NB + booksWord(sorted.length) + '</span></h1>' +
      '<p class="page-lead">' + TOP_DESC[topState.sort] + '. Рейтинги и просмотры — по данным RanobeHub.</p></div>' +
      '<div class="top-tabs" role="tablist" aria-label="Подборка топа">' + tabs + '</div>' +
      '<div class="top-meta" id="topMeta"></div>' +
      '<ol class="top-list" id="topList"></ol>' +
      '<div class="top-foot" id="topFoot"></div>' +
    '</section>';
  }

  function renderTopList(app) {
    const sorted = topSorted(topState.sort);
    const shown = Math.min(sorted.length, topState.shown);
    const list = app.querySelector('#topList');
    if (!list) return;
    list.innerHTML = sorted.slice(0, shown).map(topRowHtml).join('');
    initCoverFallback(list);
    const meta = app.querySelector('#topMeta');
    if (meta) {
      const sortTxt = { views: 'по прочтениям', rating: 'по оценке', chapters: 'по числу глав' }[topState.sort];
      meta.innerHTML = '<span>Показано <b>' + OR.num(shown) + '</b> из ' + OR.num(sorted.length) + '</span><span class="top-meta-r">Сортировка: ' + sortTxt + '</span>';
    }
    const foot = app.querySelector('#topFoot');
    if (foot) {
      const rest = sorted.length - shown;
      foot.innerHTML = rest > 0
        ? '<button type="button" class="btn btn-secondary top-more" data-top-more>' + I('chev-down') + 'Показать ещё ' + OR.num(Math.min(TOP_PAGE, rest)) + '<span>· осталось ' + OR.num(rest) + '</span></button>'
        : '';
    }
  }

  Views.renderTop = function (app, route) {
    const sk = skin();
    const raw = route.query.get('sort');
    topState.sort = TOP_SORTS.indexOf(raw) >= 0 ? raw : 'views';
    topState.shown = TOP_PAGE;
    document.title = 'Топ — OpenRanobe';
    app.innerHTML = topPageHtml(sk);
    const sync = function () {
      const hash = '#/top' + (topState.sort === 'views' ? '' : '?sort=' + topState.sort);
      if (location.hash !== hash) history.replaceState(null, '', hash);
    };
    sync();
    const tabsEl = app.querySelector('.top-tabs');
    if (tabsEl) {
      tabsEl.addEventListener('click', function (e) {
        const b = e.target.closest('[data-top-sort]');
        if (!b) return;
        const s = b.getAttribute('data-top-sort');
        if (TOP_SORTS.indexOf(s) < 0 || s === topState.sort) return;
        topState.sort = s; topState.shown = TOP_PAGE;
        app.querySelectorAll('[data-top-sort]').forEach(function (x) {
          const on = x.getAttribute('data-top-sort') === s;
          x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        const desc = TOP_DESC[s] + (sk === 'lib' ? ' · рейтинги и просмотры RanobeHub' : '. Рейтинги и просмотры — по данным RanobeHub.');
        const le = app.querySelector('.top-head .page-lead, .top-head .cat-sub');
        if (le) le.textContent = desc;
        sync();
        renderTopList(app);
      });
    }
    const footEl = app.querySelector('#topFoot');
    if (footEl) {
      footEl.addEventListener('click', function (e) {
        if (e.target.closest('[data-top-more]')) { topState.shown += TOP_PAGE; renderTopList(app); }
      });
    }
    renderTopList(app);
  };

  /* ============================================================ BOOK (shared parts) */

  const TABS = ['about', 'chapters', 'comments'];

  function commentsBlockHtml(title, key) {
    return '<div class="cm" data-cm-block' + (key ? ' data-cm-key="' + E(key) + '"' : '') + '>' +
      '<div class="cm-top">' +
        '<div class="cm-titlewrap"><h3 class="cm-h">' + E(title || 'Обсуждение книги') + '</h3><span class="cm-total"></span></div>' +
        '<div class="seg" role="group" aria-label="Сортировка комментариев">' +
          '<button type="button" class="seg-btn is-on" data-cm-sort="new">Новые</button>' +
          '<button type="button" class="seg-btn" data-cm-sort="top">Популярные</button>' +
        '</div>' +
      '</div>' +
      (key ? OR.composerHtml(key) : '') +
      '<div class="cm-list"></div>' +
      '<div class="cm-foot"></div>' +
      '<div class="cm-note">' + I('lock') + 'Комментарии из архива · ваши комментарии хранятся только в этом браузере</div>' +
    '</div>';
  }

  function hubTocPanelHtml(book) {
    /* RanobeHub book page: toolbar (Поиск toggle + field, Сначала старые, Развернуть показанные) + one accordion container */
    return '<div class="chapters chapters--hub">' +
      '<div class="book-contents-tools">' +
        '<button type="button" class="bc-tool bc-search-toggle" data-toc="search-toggle" aria-expanded="false" aria-controls="hubTocSearch">' + I('search') + '<span>Поиск</span></button>' +
        '<div class="bc-search" id="hubTocSearch" data-toc-search-field hidden>' +
          '<span class="bc-search-ic" aria-hidden="true">' + I('search') + '</span>' +
          '<input type="search" data-toc-search placeholder="Поиск по главам" autocomplete="off" aria-label="Поиск по главам">' +
          '<button type="button" class="bc-search-clear" data-toc-clear tabindex="-1" aria-label="Очистить">' + I('x') + '</button>' +
        '</div>' +
        '<button type="button" class="bc-tool" data-toc="order" data-toc-order title="Порядок глав">' + I('sort') + '<span data-toc-order-label>Сначала старые</span></button>' +
        '<button type="button" class="bc-tool" data-toc="expand-all" data-toc-expand aria-expanded="false" title="Развернуть все показанные тома">' + I('chev-down') + '<span data-toc-expand-label>Развернуть показанные</span></button>' +
      '</div>' +
      '<div class="toc-list toc-list--hub" data-book="' + book.id + '"></div>' +
    '</div>';
  }

  function tocPanelHtml(book, total, vols, teamsN) {
    if (skin() === 'hub') return hubTocPanelHtml(book);
    const libTeams = OR.teamsOf(book).length
      ? '<div class="toc-teams" aria-label="Команды перевода">' + teamChipsLib(book, true) + '</div>'
      : '';
    return '<div class="chapters">' + libTeams +
      '<div class="toc-bar">' +
        '<div class="toc-sum">' + OR.num(total) + NB + chaptersWord(total) + ' · ' + vols + NB + volsWord(vols) +
          (teamsN ? ' · ' + teamsN + NB + OR.plural(teamsN, ['переводчик', 'переводчика', 'переводчиков']) : '') + '</div>' +
        '<div class="toc-tools">' +
          '<div class="inp inp-sm"><span class="inp-ic">' + I('search') + '</span><input type="search" data-toc-search placeholder="Поиск по главам" autocomplete="off" aria-label="Поиск по главам"><button type="button" class="inp-clear" data-toc-clear tabindex="-1" aria-label="Очистить">' + I('x') + '</button></div>' +
          '<button type="button" class="btn btn-secondary btn-sm toc-order" data-toc="order" data-toc-order>' + I('sort') + '<span data-toc-order-label>Сначала старые</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="toc-list" data-book="' + book.id + '"></div>' +
    '</div>';
  }

  function authorChipsHub(book) {
    const parts = String(book.author || '').split(/\s*[,;]\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!parts.length) return '<span class="team-none">Не указан</span>';
    return parts.map(function (t) {
      return '<a class="team-chip person-chip" href="#/catalog?q=' + encodeURIComponent(t) + '" title="Книги автора: ' + E(t) + '">' + OR.avatar(t) + '<span class="team-name">' + E(t) + '</span></a>';
    }).join('');
  }
  function teamChipsHub(book) {
    const teams = OR.teamsOf(book);
    if (!teams.length) return '<span class="team-none">Не указаны</span>';
    return teams.map(function (t) {
      return '<a class="team-chip" href="#/catalog?q=' + encodeURIComponent(t) + '" title="Книги команды перевода: ' + E(t) + '">' + OR.avatar(t) + '<span class="team-name">' + E(t) + '</span></a>';
    }).join('');
  }
  function teamInitials(name) {
    return OR.initials(name);
  }
  function teamChipsLib(book, withBell) {
    const teams = OR.teamsOf(book);
    if (!teams.length) return '<span class="muted-text">Команды перевода не указаны</span>';
    return teams.map(function (t) {
      return '<a class="team-chip" href="#/catalog?q=' + encodeURIComponent(t) + '" title="Книги команды перевода: ' + E(t) + '"><i class="team-av av-t' + (OR.tone(t) % 6) + '" aria-hidden="true">' + E(teamInitials(t)) + '</i><b>' + E(t) + '</b>' +
        (withBell ? '<span class="team-bell" aria-hidden="true" title="Подписка на команду появится позже">' + I('bell') + '</span>' : '') +
      '</a>';
    }).join('');
  }
  function descParas(book) {
    return String(book.description || '').trim().split(/\n+/).filter(function (p) { return p.trim(); }).map(function (p) { return '<p>' + E(p.trim()) + '</p>'; }).join('');
  }

  /* ---------- local library panel (client-only: localStorage ranobe:library) ---------- */
  const LIB_STATUS_OPTS = [['', 'Не в библиотеке'], ['reading', 'Читаю'], ['planned', 'В планах'], ['done', 'Прочитано'], ['dropped', 'Брошено']];
  const RATE_CAPS = { 1: 'не зашло', 2: 'слабо', 3: 'так себе', 4: 'ниже среднего', 5: 'средне', 6: 'неплохо', 7: 'хорошо', 8: 'очень хорошо', 9: 'отлично', 10: 'шедевр' };
  const RATE_DEFAULT = '1 — не зашло … 10 — шедевр';
  function rateCapText(v) { return v ? (v + ' — ' + RATE_CAPS[v]) : RATE_DEFAULT; }

  function libraryPanelHtml(book, sk, opts) {
    opts = opts || {};
    const e = OR.library.get(book.id) || OR.library.normalize({});
    const st = e.status || '';
    const rated = e.rating != null;
    const statusOpts = LIB_STATUS_OPTS.map(function (o) {
      return '<option value="' + o[0] + '"' + (st === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join('');
    let nums = '';
    for (let i = 1; i <= 10; i++) {
      const on = rated && i <= e.rating;
      const cur = rated && i === e.rating;
      nums += '<button type="button" class="lp-rate-n' + (on ? ' is-on' : '') + (cur ? ' is-cur' : '') + '" data-lib="rate" data-v="' + i + '" aria-label="Оценка ' + i + ' из 10" aria-pressed="' + (cur ? 'true' : 'false') + '" title="' + i + ' — ' + RATE_CAPS[i] + '">' + i + '</button>';
    }
    return '<div class="user-panel user-panel--' + (sk === 'lib' ? 'lib' : 'hub') + '" data-library="' + book.id + '" role="group" aria-label="Личная библиотека">' +
      '<div class="lp-head">' +
        '<span class="lp-title">' + I('user') + 'Личная библиотека</span>' +
        '<span class="lp-hint" title="Личные действия хранятся только в этом браузере; часть функций появится позже">' + I('lock') + 'Локально в этом браузере · часть функций появится позже<b class="lp-saved" data-lib-saved aria-live="polite"></b></span>' +
      '</div>' +
      '<div class="lp-row lp-row-a">' +
        (opts.ctaHtml || '') +
        '<label class="lp-select-wrap" title="Статус книги · хранится в этом браузере"><span class="lp-ic">' + I('book') + '</span>' +
          '<select class="lp-select" data-lib="status" aria-label="Статус книги в библиотеке" title="Хранится в этом браузере">' + statusOpts + '</select>' + I('chev-down', 'lp-chev') +
        '</label>' +
        '<button type="button" class="lp-btn lp-like' + (e.liked ? ' is-on' : '') + '" data-lib="like" aria-pressed="' + (e.liked ? 'true' : 'false') + '" title="Нравится · хранится в этом браузере">' + I('heart') + '<span>Нравится</span></button>' +
      '</div>' +
      '<div class="lp-row lp-row-b">' +
        '<div class="lp-rating' + (rated ? ' is-rated' : '') + '" data-lp-rating data-rating="' + (rated ? e.rating : '') + '" role="group" aria-label="Моя оценка" title="Моя оценка · хранится в этом браузере">' +
          '<span class="lp-rate-lbl">' + I('star') + 'Моя оценка</span>' +
          '<span class="lp-rate-val" data-lib-rating-val' + (rated ? '' : ' hidden') + '>' + (rated ? e.rating + ' / 10' : '') + '</span>' +
          '<button type="button" class="lp-rate-open" data-lib="rate-open" aria-haspopup="true" aria-expanded="false">' + (rated ? 'изменить' : 'Оценить') + '</button>' +
          '<div class="lp-rate-pop" data-lp-rate-pop hidden>' +
            '<div class="lp-rate-nums" role="group" aria-label="Выберите оценку от 1 до 10">' + nums + '</div>' +
            '<div class="lp-rate-cap" data-lp-rate-cap aria-live="polite">' + rateCapText(rated ? e.rating : null) + '</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="lp-btn lp-follow is-soon" data-lib="follow-soon" aria-disabled="true" title="Появится позже: подписка на обновления книги">' + I('bell') + '<span>Следить</span><span class="lp-soon">скоро</span></button>' +
        (opts.restartHtml || '') +
      '</div>' +
      '<label class="lp-note">' +
        '<span class="lp-note-lbl">' + I('note') + 'Личная заметка</span>' +
        '<textarea class="lp-note-input" data-lib="note" rows="1" maxlength="2000" placeholder="Мысли, планы или напоминание" aria-label="Личная заметка" title="Хранится в этом браузере">' + E(e.note || '') + '</textarea>' +
      '</label>' +
    '</div>';
  }

  function bindLibraryPanel(app, book) {
    const panel = app.querySelector('.user-panel[data-library]');
    if (!panel) return;
    const ta = panel.querySelector('[data-lib="note"]');
    const savedEl = panel.querySelector('[data-lib-saved]');
    const ratingEl = panel.querySelector('[data-lp-rating]');
    const pop = panel.querySelector('[data-lp-rate-pop]');
    const openBtn = panel.querySelector('[data-lib="rate-open"]');
    const cap = panel.querySelector('[data-lp-rate-cap]');
    let noteTimer = null, savedTimer = null, popTimer = null;
    function currentRating() {
      const e = OR.library.get(book.id);
      return (e && e.rating != null) ? e.rating : null;
    }
    function flashSaved() {
      if (!savedEl) return;
      savedEl.textContent = '· сохранено';
      savedEl.classList.add('is-on');
      clearTimeout(savedTimer);
      savedTimer = setTimeout(function () { savedEl.classList.remove('is-on'); savedEl.textContent = ''; }, 1600);
    }
    function setHover(v) {
      if (!ratingEl) return;
      ratingEl.querySelectorAll('.lp-rate-n').forEach(function (n) {
        const nv = Number(n.getAttribute('data-v'));
        n.classList.toggle('is-hover', !!v && nv <= v);
      });
      if (cap) cap.textContent = rateCapText(v || currentRating());
    }
    function setOpen(open) {
      if (!ratingEl || !pop || !openBtn) return;
      clearTimeout(popTimer);
      openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        ratingEl.classList.add('is-open');
        pop.classList.remove('is-closing');
        pop.hidden = false;
        setHover(0);
        return;
      }
      const wasOpen = ratingEl.classList.contains('is-open') && !pop.hidden;
      ratingEl.classList.remove('is-open');
      setHover(0);
      if (pop.hidden || !wasOpen) { pop.hidden = true; return; }
      if (OR.reducedMotion()) { pop.hidden = true; pop.classList.remove('is-closing'); return; }
      /* real exit animation: keep the popover in the DOM until the keyframes finish */
      pop.classList.add('is-closing');
      popTimer = setTimeout(function () { pop.hidden = true; pop.classList.remove('is-closing'); }, 150);
    }
    function sync(entry) {
      const e = entry || OR.library.normalize({});
      const sel = panel.querySelector('[data-lib="status"]');
      if (sel) sel.value = e.status || '';
      const like = panel.querySelector('[data-lib="like"]');
      if (like) { like.classList.toggle('is-on', e.liked); like.setAttribute('aria-pressed', e.liked ? 'true' : 'false'); }
      const rated = e.rating != null;
      if (ratingEl) {
        ratingEl.classList.toggle('is-rated', rated);
        ratingEl.setAttribute('data-rating', rated ? String(e.rating) : '');
        ratingEl.querySelectorAll('.lp-rate-n').forEach(function (n) {
          const nv = Number(n.getAttribute('data-v'));
          n.classList.toggle('is-on', rated && nv <= e.rating);
          n.classList.toggle('is-cur', rated && nv === e.rating);
          n.setAttribute('aria-pressed', (rated && nv === e.rating) ? 'true' : 'false');
        });
      }
      const rv = panel.querySelector('[data-lib-rating-val]');
      if (rv) { rv.textContent = rated ? e.rating + ' / 10' : ''; rv.hidden = !rated; }
      if (openBtn) {
        openBtn.textContent = rated ? 'изменить' : 'Оценить';
        openBtn.title = rated ? 'Изменить оценку' : 'Поставить оценку';
      }
      if (cap) cap.textContent = rateCapText(rated ? e.rating : null);
      panel.classList.toggle('has-entry', !OR.library.isEmpty(e));
    }
    function commit(patch, toastText) {
      const entry = OR.library.save(book.id, patch);
      sync(entry);
      flashSaved();
      if (toastText) OR.toast(toastText);
      return entry;
    }
    panel.addEventListener('change', function (e) {
      const sel = e.target.closest('[data-lib="status"]');
      if (sel) commit({ status: sel.value || null }, 'Статус обновлён');
    });
    panel.addEventListener('click', function (e) {
      const b = e.target.closest('[data-lib]');
      if (!b) return;
      const act = b.getAttribute('data-lib');
      const cur = OR.library.get(book.id) || OR.library.normalize({});
      if (act === 'like') { commit({ liked: !cur.liked }, !cur.liked ? 'Добавлено в «Нравится»' : 'Убрано из «Нравится»'); return; }
      if (act === 'rate-open') {
        if (!pop) return;
        const willOpen = pop.hidden;
        setOpen(willOpen);
        if (willOpen && ratingEl) {
          const target = ratingEl.querySelector('.lp-rate-n.is-cur') || ratingEl.querySelector('.lp-rate-n');
          if (target) { try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); } }
        } else if (openBtn) openBtn.focus();
        return;
      }
      if (act === 'rate') {
        const v = Number(b.getAttribute('data-v')) || 0;
        if (!v) return;
        const unrate = cur.rating === v;
        commit({ rating: unrate ? null : v }, unrate ? 'Оценка снята' : 'Оценка ' + v + ' / 10 сохранена');
        setHover(0);
      }
    });
    if (pop) {
      pop.addEventListener('mouseover', function (e) {
        const n = e.target.closest('.lp-rate-n');
        if (n) setHover(Number(n.getAttribute('data-v')));
      });
      pop.addEventListener('mouseleave', function () { setHover(0); });
      pop.addEventListener('focusin', function (e) {
        const n = e.target.closest('.lp-rate-n');
        if (n) setHover(Number(n.getAttribute('data-v')));
      });
      pop.addEventListener('focusout', function (e) {
        if (!pop.contains(e.relatedTarget)) setHover(0);
      });
      pop.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
        const nums = Array.prototype.slice.call(pop.querySelectorAll('.lp-rate-n'));
        const idx = nums.indexOf(document.activeElement);
        if (idx < 0) return;
        e.preventDefault();
        let nx = idx;
        if (e.key === 'ArrowRight') nx = (idx + 1) % nums.length;
        else if (e.key === 'ArrowLeft') nx = (idx - 1 + nums.length) % nums.length;
        else if (e.key === 'Home') nx = 0;
        else nx = nums.length - 1;
        nums[nx].focus();
      });
    }
    function onDocClick(e) {
      if (!panel.isConnected) { document.removeEventListener('click', onDocClick, true); document.removeEventListener('keydown', onDocKey, true); return; }
      if (ratingEl && ratingEl.classList.contains('is-open') && !ratingEl.contains(e.target)) setOpen(false);
    }
    function onDocKey(e) {
      if (!panel.isConnected) { document.removeEventListener('click', onDocClick, true); document.removeEventListener('keydown', onDocKey, true); return; }
      if (e.key === 'Escape' && ratingEl && ratingEl.classList.contains('is-open')) {
        e.preventDefault();
        setOpen(false);
        if (openBtn) openBtn.focus();
      }
    }
    document.addEventListener('click', onDocClick, true);
    document.addEventListener('keydown', onDocKey, true);
    if (ta) {
      ta.addEventListener('input', function () {
        clearTimeout(noteTimer);
        const val = ta.value;
        noteTimer = setTimeout(function () { noteTimer = null; commit({ note: val }); }, 350);
      });
      ta.addEventListener('blur', function () {
        if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; }
        const cur = OR.library.get(book.id);
        if ((cur ? cur.note : '') !== ta.value) commit({ note: ta.value }, 'Заметка сохранена');
      });
    }
    sync(OR.library.get(book.id));
  }

  function bindBookTabs(app, book, state, mountComments) {
    const tabsRoot = app.querySelector('.tabs[data-tabs], .tabs-head[data-tabs]');
    const tabBtns = Array.prototype.slice.call(app.querySelectorAll('[data-tab]'));
    const tabBody = app.querySelector('#tabBody');
    const total = state.total;
    const idx = state.idx;
    const hasProg = state.hasProg;
    const pos = state.pos;
    const commentTitle = 'Обсуждение книги';

    function aboutHtml() { return state.aboutHtml(); }
    function commentsTabHtml() {
      return '<div class="book-discussion book-discussion--tab" data-book-discussion="comments">' + commentsBlockHtml(commentTitle, 'book:' + book.id) + '</div>';
    }
    function mountBlock(root, pageSize) {
      if (!root) return;
      const block = new OR.Comments(root, {
        pageSize: pageSize,
        composerKey: 'book:' + book.id,
        emptyTitle: 'Пока нет обсуждения книги',
        emptyText: 'Обсуждение появится здесь, когда читатели начнут говорить о книге.'
      });
      block.setLoading();
      OR.loadBookComments(book.id).then(function (data) {
        if (!root.isConnected) return;
        if (!data || !Array.isArray(data.items)) {
          block.setEmpty('Не удалось загрузить обсуждение', 'Попробуйте обновить страницу чуть позже.');
          return;
        }
        block.setData(data.items, data.total);
        const badge = app.querySelector('[data-cm-badge]');
        if (badge) { badge.textContent = OR.num(data.total); badge.hidden = false; }
        if (state.onComments) state.onComments(data.total);
      });
    }
    function fillTab(name) {
      if (name === 'about') {
        tabBody.innerHTML = aboutHtml();
        const root = tabBody.querySelector('[data-book-discussion="about"] [data-cm-block]');
        if (root) mountBlock(root, 12);
      } else if (name === 'chapters') {
        tabBody.innerHTML = tocPanelHtml(book, total, (book.volumes || []).length, OR.teamsOf(book).length);
        let volIndex = 0, shown = null;
        if (skin() === 'lib') {
          shown = (hasProg && pos >= 0) ? Math.max(60, Math.min(300, pos + 20)) : 60;
          OR.toc.reset(book, { lib: true, shown: shown });
        } else {
          if (hasProg && pos >= 0) {
            const item = idx.flat[pos];
            const vi = (book.volumes || []).indexOf(item.vol);
            if (vi >= 0) volIndex = vi;
            let inVol = 0;
            for (let i = 0; i < pos; i++) if (idx.flat[i].vol === item.vol) inVol++;
            shown = Math.max(60, Math.min(200, inVol + 20));
          }
          OR.toc.reset(book, { volIndex: volIndex, shown: shown });
        }
        OR.toc.refresh();
        const cur = tabBody.querySelector('.toc-row.is-current');
        if (cur) {
          const list = tabBody.querySelector('.toc-list');
          if (list && cur.offsetTop > list.clientHeight + 40) list.scrollTop = Math.max(0, cur.offsetTop - list.clientHeight / 2);
        }
      } else {
        tabBody.innerHTML = commentsTabHtml();
        const root = tabBody.querySelector('[data-cm-block]');
        mountBlock(root, 12);
      }
      tabBody.scrollTop = 0;
      /* soft content enter on tab switch */
      tabBody.classList.remove('tab-anim');
      void tabBody.offsetWidth;
      tabBody.classList.add('tab-anim');
    }

    /* sliding underline indicator under the active tab (both skins) */
    let ink = null, inkRaf = 0;
    function layoutInk() {
      if (!tabsRoot) return;
      if (!ink) {
        /* keep sticky positioning when the skin uses it; otherwise make the bar the ink's containing block */
        if (getComputedStyle(tabsRoot).position === 'static') tabsRoot.style.position = 'relative';
        ink = document.createElement('span');
        ink.className = 'tabs-ink';
        ink.setAttribute('aria-hidden', 'true');
        tabsRoot.appendChild(ink);
        tabsRoot.classList.add('has-ink');
      }
      const active = tabBtns.find(function (b) { return b.classList.contains('is-on') || b.classList.contains('is-active'); });
      if (!active) { ink.classList.remove('is-on'); return; }
      const x = active.offsetLeft, w = active.offsetWidth;
      if (!ink.classList.contains('is-on')) {
        ink.style.width = w + 'px';
        ink.style.transform = 'translateX(' + x + 'px)';
        void ink.offsetWidth;
        ink.classList.add('is-on');
      } else {
        ink.style.width = w + 'px';
        ink.style.transform = 'translateX(' + x + 'px)';
      }
    }
    function scheduleInk() {
      if (inkRaf) return;
      inkRaf = requestAnimationFrame(function () { inkRaf = 0; layoutInk(); });
    }
    window.addEventListener('resize', scheduleInk);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (tabsRoot.isConnected) layoutInk(); });
    function selectTab(name, updateUrl) {
      if (TABS.indexOf(name) < 0) name = 'about';
      tabBtns.forEach(function (b) {
        const on = b.getAttribute('data-tab') === name;
        b.classList.toggle('is-on', on);
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
      });
      if (updateUrl) {
        const hash = '#/book/' + book.id + (name === 'about' ? '' : '?tab=' + name);
        if (location.hash !== hash) history.replaceState(null, '', hash);
      }
      fillTab(name);
      requestAnimationFrame(layoutInk);
    }
    if (tabsRoot) {
      tabsRoot.addEventListener('click', function (e) {
        const b = e.target.closest('[data-tab]');
        if (b) selectTab(b.getAttribute('data-tab'), true);
      });
      tabsRoot.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
        if (e.target.tagName !== 'BUTTON') return;
        const cur = tabBtns.findIndex(function (b) { return b.classList.contains('is-on'); });
        if (cur < 0) return;
        let nx;
        if (e.key === 'Home') nx = 0;
        else if (e.key === 'End') nx = tabBtns.length - 1;
        else nx = (cur + (e.key === 'ArrowRight' ? 1 : tabBtns.length - 1)) % tabBtns.length;
        e.preventDefault();
        selectTab(tabBtns[nx].getAttribute('data-tab'), true);
        tabBtns[nx].focus();
      });
    }
    state.selectTab = selectTab;
    selectTab(state.tab, false);
  }

  /* ============================================================ BOOK · HUB */

  function bookHubHtml(book, ctx) {
    const idx = ctx.idx, total = ctx.total, vols = (book.volumes || []).length, hasProg = ctx.hasProg, pos = ctx.pos, pct = ctx.pct;
    const stCls = OR.statusCls(book.status);
    const cover = OR.coverUrl(book);
    const ratingSources = OR.ratingSources(book);
    const viewSources = OR.viewSources(book);
    const descLong = String(book.description || '').length > 430;

    const statsViews = viewSources.length ? viewSources.map(function (s) {
      return '<div><i class="stat-ic" aria-hidden="true">' + I('stat-eye') + '</i><b class="stat-v">' + OR.fmtViews(s.value) + OR.sourceIcon(s.source, 'views') + '</b><span>просмотров</span></div>';
    }).join('') : '<div><i class="stat-ic" aria-hidden="true">' + I('stat-eye') + '</i><b>—</b><span>просмотров</span></div>';
    const factLabel = function (base, list, i) {
      return list.length > 1 ? base + ' · ' + OR.sourceMeta(list[i].source).name : base;
    };
    const facts = ratingSources.map(function (s, i) {
      return '<span class="bf"><b class="bf-star">' + I('star') + OR.rating(s.value) + OR.sourceIcon(s.source, 'rating') + '</b><i>' + E(factLabel('рейтинг', ratingSources, i)) + '</i></span>';
    }).join('') + viewSources.map(function (s, i) {
      return '<span class="bf"><b>' + OR.fmtViews(s.value) + OR.sourceIcon(s.source, 'views') + '</b><i>' + E(factLabel('просмотров', viewSources, i)) + '</i></span>';
    }).join('') + '<span class="bf"><b>' + OR.num(book.chapterCount) + '</b><i>' + chaptersWord(book.chapterCount) + '</i></span>';

    return '<section class="page container book-page">' +
      '<div class="book-hero-shell">' +
      '<div class="book-hero-backdrop" aria-hidden="true"><img src="' + cover + '" alt="" decoding="async"></div>' +
      '<nav class="crumbs" aria-label="Хлебные крошки">' +
        '<a href="#/catalog">Каталог</a><i>/</i>' +
        (book.genres && book.genres[0] ? '<a href="#/catalog?genre=' + encodeURIComponent(book.genres[0]) + '">' + E(book.genres[0]) + '</a><i>/</i>' : '') +
        (book.year ? '<a href="#/catalog?year=' + encodeURIComponent(book.year) + '" title="Книги ' + book.year + ' года">' + book.year + ' год</a><i>/</i>' : '') +
        '<span class="crumbs-cur" aria-current="page">' + E(book.title) + '</span>' +
      '</nav>' +
      '<div class="book-hero">' +
        '<aside class="book-side">' +
          '<div class="book-cover">' +
            '<img src="' + cover + '" alt="Обложка книги «' + E(book.title) + '»">' +
            (ratingSources.length ? '<span class="bcard-rating book-cover-rate" title="Рейтинг">' + OR.ratingEntries(book) + '</span>' : '') +
            (hasProg ? '<span class="book-cover-prog" title="Прогресс чтения"><i style="width:' + pct + '%"></i></span>' : '') +
          '</div>' +
          '<div class="stats-card">' +
            '<div title="' + OR.num(book.chapterCount) + ' ' + chaptersWord(book.chapterCount) + '"><i class="stat-ic" aria-hidden="true">' + I('stat-book') + '</i><b>' + OR.num(book.chapterCount) + '</b><span>' + chaptersWord(book.chapterCount) + '</span></div>' +
            '<div title="' + vols + ' ' + volsWord(vols) + '"><i class="stat-ic" aria-hidden="true">' + I('stat-layers') + '</i><b>' + vols + '</b><span>' + volsWord(vols) + '</span></div>' +
            statsViews +
          '</div>' +
          (hasProg ? '<a class="side-prog" href="' + ctx.startHref + '">' + I('eye') + '<span>Вы на главе ' + OR.num(pos + 1) + ' из ' + OR.num(total) + '</span><b>' + pct + '%</b></a>' : '') +
        '</aside>' +
        '<div class="book-main">' +
          '<div class="book-chips">' +
            (book.year ? '<span class="chip chip-static">' + I('clock') + book.year + '</span>' : '') +
            '<span class="chip chip-static st-' + stCls + '"><i></i>' + E(book.status) + '</span>' +
            (vols ? '<span class="chip chip-static">' + vols + NB + volsWord(vols) + '</span>' : '') +
          '</div>' +
          '<h1 class="book-title">' + E(book.title) + '</h1>' +
          (book.originalTitle ? '<div class="book-orig">' + E(book.originalTitle) + '</div>' : '') +
          '<div class="book-people">' +
            '<div class="brow"><span class="blabel">Автор</span><div class="team-chips">' + authorChipsHub(book) + '</div></div>' +
            '<div class="brow"><span class="blabel">Перевод</span><div class="team-chips">' + teamChipsHub(book) + '</div></div>' +
          '</div>' +
          ((book.genres || []).length ? '<div class="book-genres"><span class="glabel" title="Жанры книги">' + I('grid') + 'Жанры</span>' + (book.genres || []).map(function (g) {
            return '<a class="gpill gpill-sm" href="#/catalog?genre=' + encodeURIComponent(g) + '">' + E(g) + '</a>';
          }).join('') + '</div>' : '') +
          '<div class="book-desc' + (descLong ? ' is-clamped' : '') + '" data-desc>' + descParas(book) + '</div>' +
          (descLong ? '<button type="button" class="desc-more" data-act="desc-toggle" aria-expanded="false">Читать далее' + I('chev-down') + '</button>' : '') +
          '<div class="book-cta book-cta--hub">' +
            libraryPanelHtml(book, 'hub', {
              ctaHtml: '<a class="btn btn-primary btn-lg" href="' + ctx.startHref + '" data-cta="read">' + I('stat-book') + (hasProg ? 'Продолжить чтение · ' + pct + '%' : 'Начать читать') + '</a>',
              restartHtml: hasProg && ctx.firstCh ? '<a class="lp-btn lp-restart" href="#/book/' + book.id + '/chapter/' + ctx.firstCh.id + '" title="Начать книгу с первой главы">' + I('reset') + '<span>Начать сначала</span></a>' : ''
            }) +
          '</div>' +
        '</div>' +
      '</div>' +
      '</div>' +

      '<div class="tabs-panel" id="bookTabs">' +
        '<div class="tabs-bar">' +
          '<div class="tabs" role="tablist" aria-label="Разделы книги" data-tabs>' +
            '<button type="button" class="tab" role="tab" data-tab="about">О книге</button>' +
            '<button type="button" class="tab" role="tab" data-tab="chapters">Главы<span class="tab-badge">' + OR.num(total) + '</span></button>' +
            '<button type="button" class="tab" role="tab" data-tab="comments">Комментарии<span class="tab-badge" data-cm-badge hidden></span></button>' +
          '</div>' +
          '<div class="tabs-note">' + I('lock') + 'Обсуждения из архива · личные комментарии локальны</div>' +
        '</div>' +
        '<div class="tab-body" id="tabBody" role="tabpanel" data-tab-body></div>' +
      '</div>' +
    '</section>';
  }

  function bookLibHtml(book, ctx) {
    const total = ctx.total, hasProg = ctx.hasProg, pos = ctx.pos, pct = ctx.pct;
    const cover = OR.coverUrl(book);
    const teams = OR.teamsOf(book);
    const ratingSources = OR.ratingSources(book);
    const viewSources = OR.viewSources(book);

    const rateRows = ratingSources.map(function (s) {
      const m = OR.sourceMeta(s.source);
      return '<div class="lr-line"><span class="lr-lbl">Тайтл</span><span class="lr-main lr-rate">' + I('star') + '<b>' + OR.rating(s.value) + '</b>' + OR.sourceIcon(s.source, 'rating') + '<em>' + E(m.name) + '</em></span></div>';
    }).join('') || '<div class="lr-line"><span class="lr-lbl">Тайтл</span><span class="lr-main lr-rate"><b>—</b></span></div>';
    const viewRows = viewSources.map(function (s) {
      const m = OR.sourceMeta(s.source);
      return '<div class="lr-line"><span class="lr-lbl">Просмотры</span><span class="lr-main">' + I('eye') + '<b>' + OR.fmtViews(s.value) + '</b>' + OR.sourceIcon(s.source, 'views') + '<em>' + E(m.name) + '</em></span></div>';
    }).join('');

    const fields = [
      { label: 'Тип', value: 'Ранобэ' },
      { label: 'Год', value: book.year != null ? String(book.year) : 'Не указан' },
      { label: 'Статус', value: book.status || 'Неизвестно' },
      { label: 'Глав', value: OR.num(total) },
      { label: 'Автор', value: book.author || 'Не указан', wide: true },
      { label: 'Перевод', value: teams.length ? teams.map(OR.shortAuthor).join(', ') : 'Не указаны', wide: true },
      { label: 'Жанры', value: (book.genres || []).join(', ') || 'Не указаны', wide: true },
      { label: 'Рейтинг', html: ratingSources.length ? OR.sourceLines(ratingSources, 'rating') : '—', wide: true },
      { label: 'Просмотры', html: viewSources.length ? OR.sourceLines(viewSources, 'views') : '—', wide: true }
    ];
    const infoRowsHtml = fields.map(function (f) {
      return '<div class="info-row"><span>' + E(f.label) + '</span><b>' + (f.html != null ? f.html : E(f.value)) + '</b></div>';
    }).join('');
    const ctaMain = hasProg ? 'Продолжить · глава ' + OR.num(pos + 1) : 'Начать читать';
    const ctaNum = hasProg ? '/ ' + OR.num(total) : '0 / ' + OR.num(total);

    return '<div class="book-page lib-book">' +
      '<section class="lib-banner" aria-label="О тайтле">' +
        '<div class="lib-banner-bg" style="background-image:url(\'' + E(cover) + '\')" aria-hidden="true"></div>' +
        '<div class="lib-banner-shade" aria-hidden="true"></div>' +
        '<div class="wrap lib-banner-in">' +
          '<div class="lib-banner-cover">' +
            '<div class="book-cover"><img src="' + cover + '" alt="Обложка книги «' + E(book.title) + '»"></div>' +
          '</div>' +
          '<div class="lib-banner-copy">' +
            '<nav class="book-crumbs" aria-label="Хлебные крошки"><a href="#/catalog">Каталог</a>' + I('chev-right') + (book.genres && book.genres[0] ? '<a href="#/catalog?genre=' + encodeURIComponent(book.genres[0]) + '">' + E(book.genres[0]) + '</a>' + I('chev-right') : '') + (book.year ? '<a href="#/catalog?year=' + encodeURIComponent(book.year) + '" title="Книги ' + book.year + ' года">' + book.year + ' год</a>' + I('chev-right') : '') + '<span aria-current="page">' + E(book.title) + '</span></nav>' +
            '<div class="book-title-col">' +
              '<h1>' + E(book.title) + '</h1>' +
              (book.originalTitle ? '<p class="bb-orig">' + E(book.originalTitle) + '</p>' : '') +
            '</div>' +
          '</div>' +
          '<div class="lib-banner-rate">' + rateRows + viewRows +
            '<button class="lr-rate-btn" type="button" data-lib-rate-cta>' + I('star') + '<span>Оценить тайтл</span></button>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="wrap lib-book-cols">' +
        '<aside class="book-side" aria-label="Сведения о книге">' +
          '<a class="book-cta" href="' + ctx.startHref + '">' + I('book') + '<span class="book-cta-main">' + ctaMain + '</span><span class="book-cta-num">' + ctaNum + '</span></a>' +
          '<div class="book-cta-note">' + (hasProg ? 'Прочитано ' + OR.pctStr(pct) + '% · ' + OR.num(pos + 1) + ' из ' + OR.num(total) + ' глав' : 'Прогресс 0% · начните с первой главы') + '</div>' +
          '<div class="info-card">' + infoRowsHtml + '</div>' +
        '</aside>' +
        '<div class="book-main">' +
          '<div class="tabs-card" id="bookTabs">' +
            '<div class="tabs-head" role="tablist" aria-label="Разделы книги" data-tabs>' +
              '<button class="tab-btn" type="button" role="tab" data-tab="about">О тайтле</button>' +
              '<button class="tab-btn" type="button" role="tab" data-tab="chapters">Главы</button>' +
              '<button class="tab-btn" type="button" role="tab" data-tab="comments">Комментарии</button>' +
            '</div>' +
            '<div class="tab-body" id="tabBody" role="tabpanel" data-tab-body></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  Views.renderBook = function (app, route) {
    if (!OR.state.ready) return;
    const sk = skin();
    const book = OR.getBook(route.bookId);
    if (!book) {
      Views.notFound(app, { title: 'Книга не найдена', text: 'В архиве прототипа нет книги с таким номером. Возможно, ссылка устарела.' });
      return;
    }
    document.title = book.title + ' — OpenRanobe';
    const idx = OR.flatIndex(book);
    const total = idx.flat.length;
    const rawProg = OR.progress.load()[book.id];
    const pos = rawProg !== undefined ? idx.byId.get(rawProg) : undefined;
    const hasProg = pos !== undefined;
    const pct = hasProg ? OR.pct(pos + 1, total) : 0;
    const firstCh = idx.flat.length ? idx.flat[0].ch : null;
    const startHref = hasProg ? '#/book/' + book.id + '/chapter/' + rawProg : (firstCh ? '#/book/' + book.id + '/chapter/' + firstCh.id : '#/book/' + book.id + '?tab=chapters');
    const rawTab = route.query.get('tab');
    const tab = TABS.indexOf(rawTab) >= 0 ? rawTab : 'about';
    const vols = (book.volumes || []).length;

    const ctx = { idx: idx, total: total, pos: pos, hasProg: hasProg, pct: pct, firstCh: firstCh, startHref: startHref };

    app.innerHTML = sk === 'lib' ? bookLibHtml(book, ctx) : bookHubHtml(book, ctx);
    initCoverFallback(app);

    const aboutHtml = function () {
      if (sk === 'lib') {
        const needClamp = String(book.description || '').length > 420;
        const teams = OR.teamsOf(book);
        const teamChipsHtml = teamChipsLib(book);
        const genreChipsHtml = (book.genres || []).map(function (g) {
          return '<a class="chip chip-outline" href="#/catalog?genre=' + encodeURIComponent(g) + '">' + E(g) + '</a>';
        }).join('');
        const fields = [
          { label: 'Тип', value: 'Ранобэ' },
          { label: 'Год', value: book.year != null ? String(book.year) : 'Не указан' },
          { label: 'Статус', value: book.status || 'Неизвестно' },
          { label: 'Глав', value: OR.num(total) },
          { label: 'Автор', value: book.originalTitle ? book.author + ' · ' + book.originalTitle : book.author, wide: true },
          { label: 'Перевод', value: teams.length ? teams.map(OR.shortAuthor).join(', ') : 'Не указаны', wide: true },
          { label: 'Жанры', value: (book.genres || []).join(', ') || 'Не указаны', wide: true },
          { label: 'Рейтинг', html: OR.ratingSources(book).length ? OR.sourceLines(OR.ratingSources(book), 'rating') : '—', wide: true },
          { label: 'Просмотры', html: OR.viewSources(book).length ? OR.sourceLines(OR.viewSources(book), 'views') : '—', wide: true }
        ];
        const mobileInfoHtml = fields.map(function (f) {
          return '<div class="mi-row' + (f.wide ? ' is-wide' : '') + '"><span>' + E(f.label) + '</span><b>' + (f.html != null ? f.html : E(f.value)) + '</b></div>';
        }).join('');
        return '<div class="about-pad">' +
          '<div class="about-mobile-info">' + mobileInfoHtml + '</div>' +
          '<div class="about-desc-wrap' + (needClamp ? ' is-clamped' : '') + '" id="bookDescWrap">' +
            '<div class="about-desc">' + descParas(book) + '</div>' +
          '</div>' +
          (needClamp ? '<button type="button" class="desc-toggle" data-act="desc-toggle" aria-expanded="false">Подробнее…</button>' : '') +
          '<div class="about-genres">' + genreChipsHtml + '</div>' +
          '<div class="about-divider"></div>' +
          '<div class="about-sec-head"><h3>Переводчики</h3><span>' + (teams.length ? OR.num(teams.length) + ' ' + teamsWord(teams.length) : '') + '</span></div>' +
          '<div class="team-chips">' + teamChipsHtml + '</div>' +
          '<div class="about-note">' + I('info') + '<span>Данные каталога и обсуждений взяты из архива без изменений. Комментарии можно читать и добавлять свои — они хранятся только в этом браузере.</span></div>' +
          libraryPanelHtml(book, 'lib') +
          '<div class="book-discussion" data-book-discussion="about">' + commentsBlockHtml('Обсуждение книги', 'book:' + book.id) + '</div>' +
        '</div>';
      }

      /* hub */
      const descLong = String(book.description || '').length > 430;
      const paras = String(book.description || '').trim().split(/\n+/).filter(function (p) { return p.trim(); });
      const sim = OR.state.books.filter(function (b) {
        return b.id !== book.id && (b.genres || []).some(function (g) { return (book.genres || []).indexOf(g) >= 0; });
      }).sort(function (a, b) { return (OR.ratingValue(b) || 0) - (OR.ratingValue(a) || 0) || (OR.viewsValue(b) || 0) - (OR.viewsValue(a) || 0); }).slice(0, 6);
      const ratingSources = OR.ratingSources(book), viewSources = OR.viewSources(book);
      const infoRating = ratingSources.length ? OR.sourceLines(ratingSources, 'rating') : '—';
      const infoViews = viewSources.length ? OR.sourceLines(viewSources, 'views') : '—';
      return '<div class="about">' +
        '<div class="about-grid">' +
          '<div class="about-desc">' +
            '<h3 class="h3">Описание</h3>' +
            paras.map(function (p) { return '<p>' + E(p.trim()) + '</p>'; }).join('') +
            '<div class="readonly-line">' + I('lock') + 'Текст, обложка и обсуждение взяты из архива библиотеки без изменений; личная библиотека и заметки хранятся только в вашем браузере.</div>' +
          '</div>' +
          '<div class="about-info">' +
            '<h3 class="h3">Информация</h3>' +
            '<dl class="info-grid">' +
              '<div><dt>Автор</dt><dd>' + E(book.author) + '</dd></div>' +
              '<div><dt>Оригинальное название</dt><dd>' + E(book.originalTitle || '—') + '</dd></div>' +
              '<div><dt>Год</dt><dd>' + (book.year || '—') + '</dd></div>' +
              '<div><dt>Статус</dt><dd><span class="status-txt st-' + OR.statusCls(book.status) + '"><i></i>' + E(book.status) + '</span></dd></div>' +
              '<div><dt>Томов</dt><dd>' + vols + '</dd></div>' +
              '<div><dt>Глав</dt><dd>' + OR.num(book.chapterCount) + '</dd></div>' +
              '<div><dt>Рейтинг</dt><dd><div class="src-lines">' + infoRating + '</div></dd></div>' +
              '<div><dt>Просмотры</dt><dd><div class="src-lines">' + infoViews + '</div></dd></div>' +
              '<div class="wide"><dt>Жанры</dt><dd><div class="pills">' + (book.genres || []).map(function (g) {
                return '<a class="gpill gpill-sm" href="#/catalog?genre=' + encodeURIComponent(g) + '">' + E(g) + '</a>';
              }).join('') + '</div></dd></div>' +
              '<div class="wide"><dt>Команды перевода</dt><dd><div class="team-chips">' + teamChipsHub(book) + '</div></dd></div>' +
            '</dl>' +
          '</div>' +
        '</div>' +
        (sim.length ? '<div class="about-similar">' +
          '<div class="sec-head"><div><h3 class="h3">Похожие книги</h3><p class="sec-sub">Из жанра «' + E(book.genres && book.genres[0] || '') + '» — с высоким рейтингом</p></div>' +
          (book.genres && book.genres[0] ? '<a class="sec-link" href="#/catalog?genre=' + encodeURIComponent(book.genres[0]) + '&sort=rating&dir=desc">Все книги жанра' + I('arrow-right') + '</a>' : '') + '</div>' +
          '<div class="row-covers">' + sim.map(function (b) { return cardHub(b); }).join('') + '</div>' +
        '</div>' : '') +
        '<div class="book-discussion" data-book-discussion="about">' + commentsBlockHtml('Обсуждение книги', 'book:' + book.id) + '</div>' +
      '</div>';
    };

    const state = {
      idx: idx, total: total, pos: pos, hasProg: hasProg, tab: tab, aboutHtml: aboutHtml,
      onComments: function (totalCm) {
        const badge = app.querySelector('[data-cm-badge]');
        if (badge) { badge.textContent = OR.num(totalCm); badge.hidden = false; }
      }
    };
    bindBookTabs(app, book, state, null);
    bindLibraryPanel(app, book);
    const rateCta = app.querySelector('[data-lib-rate-cta]');
    if (rateCta) {
      rateCta.addEventListener('click', function () {
        const panel = app.querySelector('.user-panel--lib');
        if (!panel) return;
        try { panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* ignore */ }
        const open = panel.querySelector('[data-lib="rate-open"]');
        if (open) setTimeout(function () { open.click(); open.focus(); }, 220);
      });
    }

    /* prefetch comment count for the tab badge even when another tab is open */
    OR.loadBookComments(book.id).then(function (data) {
      if (!data || !Array.isArray(data.items)) return;
      const badge = app.querySelector('[data-cm-badge]');
      if (badge) { badge.textContent = OR.num(Number(data.total) || data.items.length); badge.hidden = false; }
    });
  };

  /* ============================================================ NOT FOUND & SKELETONS */

  Views.notFound = function (app, opts) {
    opts = opts || {};
    document.title = (opts.title || 'Страница не найдена') + ' — OpenRanobe';
    app.innerHTML = '<section class="page container nf"><div class="nf-box">' +
      '<div class="nf-code">404</div>' +
      '<h1>' + E(opts.title || 'Такой страницы нет') + '</h1>' +
      '<p>' + E(opts.text || 'Возможно, ссылка устарела или в адресе опечатка. Попробуйте вернуться в каталог.') + '</p>' +
      '<div class="nf-actions"><a class="btn btn-primary btn-lg" href="#/catalog">' + I('grid') + 'Открыть каталог</a>' +
      '<a class="btn btn-secondary btn-lg" href="#/">На главную</a></div>' +
    '</div></section>';
  };

  function skCardHub() {
    return '<div class="bcard sk-card"><div class="sk sk-cover"></div><div class="sk-body">' +
      '<span class="sk sk-line" style="width:90%"></span><span class="sk sk-line" style="width:64%"></span>' +
      '<span class="sk sk-line sk-sm" style="width:48%"></span></div></div>';
  }
  function skCardsLib(n) {
    let out = '';
    for (let i = 0; i < n; i++) out += '<div class="sk-card"><div class="sk sk-cover"></div><div class="sk sk-line" style="width:86%;margin-top:9px"></div><div class="sk sk-line" style="width:56%;margin-top:6px"></div></div>';
    return out;
  }
  function skGridHub(n) { let s = ''; for (let i = 0; i < n; i++) s += skCardHub(); return s; }

  Views.skeleton = function (route) {
    const sk = skin();
    if (route.name === 'reader') {
      if (sk === 'lib') {
        return '<div class="reader-skeleton" aria-hidden="true"><div class="rsk-bar"><div class="sk" style="width:36px;height:36px;border-radius:4px"></div><div><div class="sk sk-line" style="width:220px;height:12px"></div><div class="sk sk-line" style="width:140px;height:10px;margin-top:6px"></div></div></div><div class="rsk-main"><div class="sk sk-line" style="width:170px;height:12px"></div><div class="sk sk-line" style="width:62%;height:30px;margin-top:12px"></div><div class="sk sk-line" style="width:100%;height:13px;margin-top:28px"></div><div class="sk sk-line" style="width:96%;height:13px;margin-top:12px"></div><div class="sk sk-line" style="width:98%;height:13px;margin-top:12px"></div><div class="sk sk-line" style="width:74%;height:13px;margin-top:12px"></div></div></div>';
      }
      return '<div class="r-skel">' +
        '<span class="sk sk-line" style="width:150px;height:12px"></span>' +
        '<span class="sk sk-line" style="width:min(480px,80%);height:40px;margin-top:22px"></span>' +
        '<span class="sk sk-line" style="width:min(360px,60%);margin-top:14px"></span>' +
        '<span class="sk sk-line" style="width:min(760px,92%);margin-top:42px"></span>' +
        '<span class="sk sk-line" style="width:min(860px,96%)"></span>' +
        '<span class="sk sk-line" style="width:min(820px,94%)"></span>' +
        '<span class="sk sk-line" style="width:min(540px,70%)"></span>' +
      '</div>';
    }
    if (route.name === 'top') {
      if (sk === 'lib') {
        return '<div class="wrap sk-cat" aria-hidden="true"><div class="sk sk-line" style="width:120px;height:28px"></div>' +
          '<div class="sk sk-line" style="width:380px;height:12px;margin-top:11px"></div>' +
          '<div class="sk sk-chips"></div>' + '<div class="sk-catgrid">' + skCardsLib(8) + '</div></div>';
      }
      return '<section class="page container top-page"><div class="top-head">' +
        '<span class="sk sk-line" style="width:150px;height:12px"></span>' +
        '<span class="sk sk-line" style="width:200px;height:44px;margin-top:18px"></span>' +
        '<span class="sk sk-line" style="width:min(460px,88%);margin-top:14px"></span></div>' +
        '<div class="sk sk-chips" style="margin:22px 0 18px"></div>' +
        '<div class="grid-cards">' + skGridHub(6) + '</div></section>';
    }
    if (route.name === 'catalog') {
      if (sk === 'lib') {
        return '<div class="wrap sk-cat" aria-hidden="true">' +
          '<div class="sk sk-line" style="width:170px;height:28px"></div>' +
          '<div class="sk sk-line" style="width:420px;height:12px;margin-top:11px"></div>' +
          '<div class="sk sk-toolbar"></div><div class="sk-catgrid">' + skCardsLib(14) + '</div></div>';
      }
      return '<section class="page container catalog-page">' +
        '<div class="cat-head"><div class="cat-head-l"><span class="sk sk-line" style="width:150px;height:12px"></span>' +
        '<span class="sk sk-line" style="width:320px;height:44px;margin-top:18px"></span>' +
        '<span class="sk sk-line" style="width:min(560px,90%);margin-top:16px"></span></div>' +
        '<span class="sk sk-search"></span></div>' +
        '<div class="sk sk-chips"></div>' +
        '<div class="grid-cards">' + skGridHub(12) + '</div></section>';
    }
    if (route.name === 'book') {
      if (sk === 'lib') {
        return '<div class="sk-book" aria-hidden="true"><div class="sk sk-banner"></div><div class="wrap sk-book-grid"><div class="sk sk-cover sk-book-cover"></div><div><div class="sk sk-line" style="width:62%;height:30px"></div><div class="sk sk-line" style="width:34%;height:14px;margin-top:13px"></div><div class="sk sk-line" style="width:48%;height:14px;margin-top:18px"></div><div class="sk sk-pill"></div></div></div><div class="wrap sk-book-cols"><div class="sk sk-info"></div><div class="sk sk-panel"></div></div></div>';
      }
      return '<section class="page container book-page"><div class="sk sk-line" style="width:220px;height:12px"></div>' +
        '<div class="book-hero" style="margin-top:22px"><aside class="book-side"><div class="sk sk-cover" style="border-radius:20px"></div>' +
        '<div class="sk sk-stats"></div></aside><div class="book-main">' +
        '<span class="sk sk-line" style="width:120px;height:28px;border-radius:999px"></span>' +
        '<span class="sk sk-line" style="width:72%;height:46px;margin-top:11px"></span>' +
        '<span class="sk sk-line" style="width:40%;margin-top:12px"></span>' +
        '<span class="sk sk-line" style="width:56%;margin-top:24px"></span>' +
        '<span class="sk sk-line" style="width:86%;margin-top:22px"></span><span class="sk sk-line" style="width:80%"></span>' +
        '<span class="sk sk-line" style="width:48%;height:48px;border-radius:13px;margin-top:26px"></span>' +
        '</div></div></section>';
    }
    if (sk === 'lib') {
      return '<div class="wrap sk-home" aria-hidden="true">' +
        '<div class="sk sk-line" style="width:280px;height:28px"></div>' +
        '<div class="sk sk-line" style="width:360px;height:12px;margin-top:11px"></div>' +
        '<div class="sk sk-search"></div>' +
        '<div class="sk-chiprow">' + '<span class="sk sk-chip"></span>'.repeat(8) + '</div>' +
        '<div class="sk-shelf"><div class="sk sk-line" style="width:180px;height:18px"></div><div class="sk-row">' + skCardsLib(8) + '</div></div>' +
        '<div class="sk-shelf"><div class="sk sk-line" style="width:150px;height:18px"></div><div class="sk-row">' + skCardsLib(8) + '</div></div>' +
      '</div>';
    }
    return '<div class="home"><section class="hero container"><div class="hero-copy">' +
      '<span class="sk sk-line" style="width:200px;height:12px"></span>' +
      '<span class="sk sk-line" style="width:92%;height:56px;margin-top:22px"></span>' +
      '<span class="sk sk-line" style="width:64%;height:56px;margin-top:10px"></span>' +
      '<span class="sk sk-line" style="width:88%;margin-top:24px"></span><span class="sk sk-line" style="width:74%"></span>' +
      '<span class="sk sk-line" style="width:320px;height:50px;border-radius:13px;margin-top:28px"></span>' +
      '</div><div class="sk sk-hero-art"></div></section>' +
      '<section class="home-sec container"><span class="sk sk-line" style="width:240px;height:26px"></span>' +
      '<div class="row-covers" style="margin-top:18px">' + skGridHub(6) + '</div></section></div>';
  };
})();
