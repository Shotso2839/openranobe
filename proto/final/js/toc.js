/* OpenRanobe prototype — lazy table of contents (Hub: flat list with volume headers; Lib: own compact accordion) */
(function () {
  'use strict';
  const OR = window.OR;

  const PAGE = 60;        /* rows per volume page */
  const RES_PAGE = 80;    /* rows per search page */

  const state = {
    bookId: null, open: {}, shown: {}, q: '', order: 'asc', resShown: RES_PAGE
  };

  function isHub() { return !OR.ui || OR.ui.skin !== 'lib'; }

  function volSub(title, number) {
    let t = String(title || '').trim();
    try {
      t = t.replace(new RegExp('^(том|vol\\.?|volume)\\s*' + String(number).replace('.', '\\.') + '\\s*[:.\\-–—]?\\s*', 'i'), '');
    } catch (e) { /* ignore */ }
    return t.trim();
  }

  /* Full volume title for the Hub header link: "Том 2: Детство — ..." (data title as-is if it already names the volume). */
  function volFullTitle(vol) {
    const raw = String(vol && vol.title || '').trim();
    const n = String(vol && vol.number != null ? vol.number : '');
    if (!raw) return 'Том ' + n;
    let hasNum = false;
    try { hasNum = new RegExp('(^|[^0-9a-zа-яё])том\\s*' + n.replace('.', '\\.') + '(?![0-9])', 'i').test(raw); } catch (e) { hasNum = false; }
    if (hasNum) return raw;
    return 'Том ' + n + ': ' + raw;
  }

  function reset(book, opts) {
    opts = opts || {};
    state.bookId = book.id;
    state.open = {};
    state.shown = {};
    state.q = '';
    state.order = 'asc';
    state.resShown = RES_PAGE;
    const vi = opts.volIndex != null ? opts.volIndex : 0;
    state.open[vi] = true;
    if (opts.shown) state.shown[vi] = opts.shown;
  }

  /* ---------- rows (Lib keeps its original markup; Hub gets the new flat-list row) ---------- */

  function rowHtmlLib(book, ch, curId, vol) {
    const cur = curId != null && ch.id === curId;
    return '<a class="toc-row' + (cur ? ' is-current' : '') + '" href="#/book/' + book.id + '/chapter/' + ch.id + '">' +
      '<span class="toc-num">' + OR.esc(OR.titleNum(ch) || '—') + '</span>' +
      '<span class="toc-title">' + OR.esc(ch.title) +
        (cur ? '<em class="toc-here">вы здесь</em>' : '') +
        (vol ? '<span class="toc-vtag">Т. ' + OR.esc(vol.number) + '</span>' : '') +
      '</span>' +
      '<span class="toc-flags">' +
        (ch.hasImages ? '<span class="toc-flag" title="Есть иллюстрации">' + OR.icon('image') + '</span>' : '') +
        (ch.commentsCount > 0 ? '<span class="toc-flag toc-cc" title="Комментарии">' + OR.icon('msg') + OR.num(ch.commentsCount) + '</span>' : '') +
      '</span>' +
      '<span class="toc-go">Читать' + OR.icon('arrow-right') + '</span>' +
    '</a>';
  }

  function rowHtmlHub(book, ch, curId, vol) {
    const cur = curId != null && ch.id === curId;
    return '<a class="toc-row' + (cur ? ' is-current' : '') + '" href="#/book/' + book.id + '/chapter/' + ch.id + '"' + (cur ? ' aria-current="page"' : '') + '>' +
      '<span class="toc-num">' + OR.esc(OR.titleNum(ch) || '—') + '</span>' +
      '<span class="toc-title">' + OR.esc(ch.title) +
        (vol ? '<span class="toc-vtag">Т. ' + OR.esc(vol.number) + '</span>' : '') +
      '</span>' +
      '<span class="toc-flags">' +
        (ch.hasImages ? '<span class="toc-flag toc-img" title="Есть иллюстрации">' + OR.icon('image') + '</span>' : '') +
        (ch.commentsCount > 0 ? '<span class="toc-flag toc-cc" title="Комментарии">' + OR.icon('msg') + OR.num(ch.commentsCount) + '</span>' : '') +
      '</span>' +
      (cur ? '<span class="toc-go toc-here">Вы здесь</span>' : '<span class="toc-go">Читать' + OR.icon('arrow-right') + '</span>') +
    '</a>';
  }

  function rowHtml(book, ch, curId, vol) {
    return isHub() ? rowHtmlHub(book, ch, curId, vol) : rowHtmlLib(book, ch, curId, vol);
  }

  function searchHtml(book) {
    const curId = OR.progress.load()[book.id];
    const q = OR.norm(state.q);
    const flat = OR.flatIndex(book).flat;
    let matches = flat.filter(function (item) {
      const ch = item.ch;
      return OR.norm(ch.title).indexOf(q) >= 0 || OR.norm('глава ' + OR.chapNum(ch)).indexOf(q) >= 0 || OR.chapNum(ch) === q || String(ch.number) === q;
    });
    if (state.order === 'new') matches = matches.slice().reverse();
    const shown = Math.min(matches.length, state.resShown);
    let html = '<div class="toc-found">' + (matches.length
      ? 'Найдено <b>' + OR.num(matches.length) + '</b> ' + OR.plural(matches.length, ['глава', 'главы', 'глав']) + ' по запросу «' + OR.esc(state.q.trim()) + '»'
      : 'По запросу «' + OR.esc(state.q.trim()) + '» глав не найдено') + '</div>';
    if (matches.length) {
      html += '<div class="toc-vol is-open toc-search-res"><div class="toc-volbody toc-volbody--flat">';
      html += matches.slice(0, shown).map(function (item) { return rowHtml(book, item.ch, curId, item.vol); }).join('');
      if (shown < matches.length) {
        const rest = matches.length - shown;
        html += '<button type="button" class="toc-more" data-toc="resmore">' + OR.icon('chev-down') + 'Показать ещё ' + OR.num(Math.min(RES_PAGE, rest)) + ' ' + OR.plural(Math.min(RES_PAGE, rest), ['главу', 'главы', 'глав']) + '<span>· осталось ' + OR.num(rest) + '</span></button>';
      }
      html += '</div></div>';
    } else {
      html += '<div class="toc-empty">' + OR.icon('search') + '<b>Ничего не нашлось</b><span>Попробуйте изменить запрос: например, «Глава 10» или номер главы.</span></div>';
    }
    return html;
  }

  function hubListHtml(book) {
    const curId = OR.progress.load()[book.id];
    const volumes = book.volumes || [];
    let html = '';
    volumes.forEach(function (vol, vi) {
      const chs = vol.chapters || [];
      const isOpen = !!state.open[vi];
      const first = chs.length ? chs[0] : null;
      const fullTitle = volFullTitle(vol);
      const titleHtml = first
        ? '<a class="toc-voltitle" href="#/book/' + book.id + '/chapter/' + first.id + '" title="Открыть первую главу тома">' + OR.esc(fullTitle) + '</a>'
        : '<span class="toc-voltitle">' + OR.esc(fullTitle) + '</span>';
      html += '<section class="toc-vol' + (isOpen ? ' is-open' : '') + '">' +
        '<div class="toc-volhead">' +
          '<button type="button" class="toc-volbtn" data-toc="vol" data-vi="' + vi + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
            '<span class="toc-volname">Том ' + OR.esc(vol.number) + '</span>' +
            '<span class="toc-volright"><span class="toc-volcount">' + OR.num(chs.length) + '\u00A0' + OR.plural(chs.length, ['глава', 'главы', 'глав']) + '</span>' + OR.icon('chev-down', 'toc-chev') + '</span>' +
          '</button>' +
          titleHtml +
        '</div>';
      if (isOpen) {
        const order = state.order === 'new' ? chs.slice().reverse() : chs;
        const shown = Math.min(order.length, state.shown[vi] || PAGE);
        html += '<div class="toc-volbody">';
        html += order.slice(0, shown).map(function (c) { return rowHtml(book, c, curId, null); }).join('');
        if (shown < order.length) {
          const rest = order.length - shown;
          const step = Math.min(PAGE, rest);
          html += '<button type="button" class="toc-more" data-toc="more" data-vi="' + vi + '">' + OR.icon('chev-down') +
            'Показать ещё ' + OR.num(step) + ' ' + OR.plural(step, ['главу', 'главы', 'глав']) +
            '<span>· осталось ' + OR.num(rest) + '</span></button>';
        }
        html += '</div>';
      }
      html += '</section>';
    });
    return html;
  }

  function libListHtml(book) {
    const curId = OR.progress.load()[book.id];
    const volumes = book.volumes || [];
    let html = '';
    volumes.forEach(function (vol, vi) {
      const chs = vol.chapters || [];
      const isOpen = !!state.open[vi];
      html += '<section class="toc-vol' + (isOpen ? ' is-open' : '') + '">' +
        '<button type="button" class="toc-volhead" data-toc="vol" data-vi="' + vi + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
          OR.icon('chev-down', 'toc-chev') +
          '<span class="toc-volname">Том ' + OR.esc(vol.number) + '</span>' +
          '<span class="toc-voltitle">' + OR.esc(volSub(vol.title, vol.number)) + '</span>' +
          '<span class="toc-volcount">' + OR.num(chs.length) + '\u00A0' + OR.plural(chs.length, ['глава', 'главы', 'глав']) + '</span>' +
        '</button>';
      if (isOpen) {
        const order = state.order === 'new' ? chs.slice().reverse() : chs;
        const shown = Math.min(order.length, state.shown[vi] || PAGE);
        const ill = chs.filter(function (c) { return c.hasImages; });
        html += '<div class="toc-volbody">';
        if (ill.length) {
          html += '<div class="toc-ill"><span class="toc-ill-lbl">' + OR.icon('image') + 'С иллюстрациями</span>' +
            ill.slice(0, 6).map(function (c) {
              const n = OR.titleNum(c);
              const t = String(c.title || '').trim();
              const lbl = n ? 'Гл. ' + n : (/иллюстрац/i.test(t) ? 'Иллюстрации' : (t.length > 20 ? t.slice(0, 18).trim() + '…' : t) || 'Без названия');
              return '<a class="toc-illchip" href="#/book/' + book.id + '/chapter/' + c.id + '">' + OR.esc(lbl) + '</a>';
            }).join('') +
            (ill.length > 6 ? '<span class="toc-illmore">+' + (ill.length - 6) + '</span>' : '') +
          '</div>';
        }
        const from = state.order === 'new' ? order.length - shown + 1 : 1;
        const to = state.order === 'new' ? order.length : shown;
        html += '<div class="toc-cap"><span>' + (order.length ? 'Главы ' + OR.num(from) + '–' + OR.num(to) : '') + '</span>' +
          '<span>Показано ' + OR.num(shown) + ' из ' + OR.num(order.length) + '</span></div>';
        html += order.slice(0, shown).map(function (c) { return rowHtmlLib(book, c, curId, null); }).join('');
        if (shown < order.length) {
          const rest = order.length - shown;
          const step = Math.min(PAGE, rest);
          html += '<button type="button" class="toc-more" data-toc="more" data-vi="' + vi + '">' + OR.icon('chev-down') +
            'Показать ещё ' + OR.num(step) + ' ' + OR.plural(step, ['главу', 'главы', 'глав']) +
            '<span>· осталось ' + OR.num(rest) + '</span></button>';
        }
        html += '</div>';
      }
      html += '</section>';
    });
    return html;
  }

  function listHtml(book) {
    if (OR.norm(state.q)) return searchHtml(book);
    return isHub() ? hubListHtml(book) : libListHtml(book);
  }

  function syncControls() {
    document.querySelectorAll('[data-toc-order-label]').forEach(function (el) {
      el.textContent = state.order === 'asc' ? 'Сначала старые' : 'Сначала новые';
    });
    document.querySelectorAll('[data-toc-order]').forEach(function (btn) {
      btn.classList.toggle('is-alt', state.order === 'new');
      btn.title = state.order === 'asc' ? 'Сейчас: сначала старые. Нажмите, чтобы показать новые' : 'Сейчас: сначала новые. Нажмите, чтобы показать старые';
    });
    document.querySelectorAll('.inp').forEach(function (wrap) {
      const inp = wrap.querySelector('[data-toc-search]');
      const clr = wrap.querySelector('[data-toc-clear]');
      if (inp && clr) clr.hidden = !inp.value;
    });
  }

  function refresh() {
    const book = OR.getBook(state.bookId);
    if (!book) return;
    const html = listHtml(book);
    document.querySelectorAll('.toc-list').forEach(function (el) { el.innerHTML = html; });
    syncControls();
  }

  /* delegated events */
  document.addEventListener('click', function (e) {
    const t = e.target.closest('[data-toc]');
    if (t) {
      const act = t.getAttribute('data-toc');
      if (act === 'vol') {
        const vi = t.getAttribute('data-vi');
        state.open[vi] = !state.open[vi];
        refresh();
      } else if (act === 'more') {
        const vi = t.getAttribute('data-vi');
        state.shown[vi] = (state.shown[vi] || PAGE) + PAGE;
        refresh();
      } else if (act === 'resmore') {
        state.resShown += RES_PAGE;
        refresh();
      } else if (act === 'order') {
        state.order = state.order === 'asc' ? 'new' : 'asc';
        refresh();
      }
      return;
    }
    const clr = e.target.closest('[data-toc-clear]');
    if (clr) {
      const wrap = clr.closest('.inp');
      const inp = wrap && wrap.querySelector('[data-toc-search]');
      if (inp) {
        inp.value = '';
        state.q = '';
        state.resShown = RES_PAGE;
        refresh();
        inp.focus();
      }
    }
  });

  document.addEventListener('input', function (e) {
    const inp = e.target.closest && e.target.closest('[data-toc-search]');
    if (!inp) return;
    state.q = inp.value;
    state.resShown = RES_PAGE;
    refresh();
  });

  OR.toc = { reset: reset, refresh: refresh, state: state, listHtml: listHtml, volFullTitle: volFullTitle };
})();
