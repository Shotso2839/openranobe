/* OpenRanobe prototype — lazy table of contents.
   Hub: RanobeHub-style volume accordion (single bordered container, animated expand/collapse, chapter rows).
   Lib: own flat compact list (kept as is). */
(function () {
  'use strict';
  const OR = window.OR;
  const NB = '\u00A0';

  const PAGE = 60;        /* rows per volume page */
  const RES_PAGE = 80;    /* rows per search page */

  const state = {
    bookId: null, open: {}, shown: {}, q: '', order: 'asc', resShown: RES_PAGE, searchOpen: false
  };

  function isHub() { return !OR.ui || OR.ui.skin !== 'lib'; }

  /* Volume title tail without the leading "Том N:" prefix; empty when the title carries no extra info. */
  function volSubtitle(vol) {
    let t = String(vol && vol.title || '').trim();
    if (!t) return '';
    const num = String(vol && vol.number != null ? vol.number : '');
    let tail = t;
    try {
      tail = t.replace(new RegExp('^(том|vol\\.?|volume)\\s*' + num.replace('.', '\\.') + '\\s*[:.\\-–—]?\\s*', 'i'), '').trim();
    } catch (e) { tail = t; }
    tail = tail.replace(/^[:.\-–—]\s*/, '').trim();
    return tail;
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
    state.searchOpen = false;
    if (opts.lib) {
      state.shown.flat = opts.shown || PAGE;
      return;
    }
    const vi = opts.volIndex != null ? opts.volIndex : 0;
    state.open[vi] = true;
    if (opts.shown) state.shown[vi] = opts.shown;
  }

  /* ---------- rows (Lib: flat "Том N Глава M - title" rows; Hub: RanobeHub chapter rows) ---------- */

  function rowHtmlLib(book, ch, curId, vol) {
    const cur = curId != null && ch.id === curId;
    const clean = OR.cleanChapterTitle(ch);
    const num = OR.chapNum(ch);
    const volTxt = vol && vol.number != null ? '<span class="toc-tom">Том ' + OR.esc(vol.number) + '</span> ' : '';
    return '<a class="toc-row' + (cur ? ' is-current' : '') + '" href="#/book/' + book.id + '/chapter/' + ch.id + '"' + (cur ? ' aria-current="page"' : '') + '>' +
      '<span class="toc-eye" title="' + (ch.hasImages ? 'Есть иллюстрации' : 'Глава') + '">' + OR.icon(ch.hasImages ? 'image' : 'book') + '</span>' +
      '<span class="toc-main">' + volTxt +
        '<span class="toc-ch">Глава ' + OR.esc(num) + '</span>' +
        '<span class="toc-dash"> - </span>' +
        '<span class="toc-name">' + OR.esc(clean) + '</span>' +
        (cur ? ' <em class="toc-here">Вы здесь</em>' : '') +
      '</span>' +
      '<span class="toc-comments" title="Комментарии">' + (ch.commentsCount > 0 ? OR.icon('msg') + OR.num(ch.commentsCount) : '') + '</span>' +
      (cur ? '<span class="toc-go toc-go-here" aria-hidden="true">' + OR.icon('arrow-right') + '</span>' : '<span class="toc-go">Читать' + OR.icon('arrow-right') + '</span>') +
    '</a>';
  }

  function volStatusCls(status) {
    const s = String(status || '').toLowerCase();
    if (/заверш|complete|done|законч/.test(s)) return ' is-done';
    if (/замороз|приостан|frozen|paused|брош/.test(s)) return ' is-paused';
    return '';
  }

  function translatorsHubHtml(ch) {
    const names = Array.isArray(ch.translators) ? ch.translators.map(function (x) { return String(x || '').trim(); }).filter(Boolean) : [];
    if (!names.length) return '';
    const label = 'Перевод: ' + names.join(', ');
    const avs = names.slice(0, 4).map(function (name) {
      return '<span class="av t' + OR.tone(name) + ' tr-av" title="' + OR.esc(name) + '" aria-hidden="true">' + OR.esc(OR.initials(name)) + '</span>';
    }).join('');
    const more = names.length > 4 ? '<small>+' + (names.length - 4) + '</small>' : '';
    return '<span class="chapter-row-translators" title="' + OR.esc(label) + '" aria-label="' + OR.esc(label) + '">' + avs + more + '</span>';
  }

  function rowHtmlHub(book, ch, curId) {
    const cur = curId != null && ch.id === curId;
    const num = OR.titleNum(ch) || OR.chapNum(ch) || '—';
    const cc = Number(ch.commentsCount) || 0;
    const date = ch.date ? OR.dateShortRu(ch.date) : '';
    const tr = translatorsHubHtml(ch);
    return '<a class="chapter-row' + (cur ? ' is-current' : '') + '" href="#/book/' + book.id + '/chapter/' + ch.id + '"' + (cur ? ' aria-current="page"' : '') + ' data-chapter-id="' + ch.id + '">' +
      '<small>' + OR.esc(num) + '</small>' +
      '<span class="chapter-row-title" data-chapter-title>' + OR.esc(ch.title) + '</span>' +
      '<span class="chapter-row-meta">' +
        (ch.hasImages ? '<em class="crm-ill" title="Есть иллюстрации" aria-label="Есть иллюстрации">' + OR.icon('image') + '</em>' : '') +
        tr +
        (cc > 0 ? '<em class="crm-cm" title="Комментарии: ' + cc + '">' + OR.icon('msg') + OR.num(cc) + '</em>' : '') +
        (date ? '<time class="crm-date" datetime="' + OR.esc(ch.date) + '">' + OR.icon('cal') + OR.esc(date) + '</time>' : '') +
        (cur ? '<b class="crm-here" title="Вы читаете эту главу">' + OR.icon('check') + 'Вы здесь</b>' : '<b class="crm-go">Читать</b>') +
      '</span>' +
    '</a>';
  }

  function rowHtml(book, ch, curId, vol) {
    return isHub() ? rowHtmlHub(book, ch, curId, vol) : rowHtmlLib(book, ch, curId, vol);
  }

  /* ---------- Hub search ---------- */

  function searchHubHtml(book) {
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
    if (!matches.length) {
      return html + '<div class="toc-empty">' + OR.icon('search') + '<b>Ничего не нашлось</b><span>Попробуйте изменить запрос: например, «Глава 10» или номер главы.</span></div>';
    }
    html += '<div class="book-volume-list book-search-list"><div class="book-search-body"><div class="book-chapter-grid">';
    html += matches.slice(0, shown).map(function (item) { return rowHtmlHub(book, item.ch, curId); }).join('');
    html += '</div>';
    if (shown < matches.length) {
      const rest = matches.length - shown;
      html += '<button type="button" class="toc-more" data-toc="resmore">' + OR.icon('chev-down') + 'Показать ещё ' + OR.num(Math.min(RES_PAGE, rest)) + NB + OR.plural(Math.min(RES_PAGE, rest), ['главу', 'главы', 'глав']) + '<span>· осталось ' + OR.num(rest) + '</span></button>';
    }
    html += '</div></div>';
    return html;
  }

  function searchHtml(book) {
    if (isHub()) return searchHubHtml(book);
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

  /* ---------- Hub volume accordion ---------- */

  function hubVolumeBodyHtml(book, vol, vi, curId) {
    const chs = vol.chapters || [];
    const order = state.order === 'new' ? chs.slice().reverse() : chs;
    const shown = Math.min(order.length, state.shown[vi] || PAGE);
    let html = '<div class="book-volume-panel-in"><div class="book-chapter-viewport"><div class="book-chapter-grid">';
    html += order.slice(0, shown).map(function (c) { return rowHtmlHub(book, c, curId); }).join('');
    html += '</div>';
    if (shown < order.length) {
      const rest = order.length - shown;
      const step = Math.min(PAGE, rest);
      html += '<button type="button" class="toc-more" data-toc="more" data-vi="' + vi + '">' + OR.icon('chev-down') +
        'Показать ещё ' + OR.num(step) + NB + OR.plural(step, ['главу', 'главы', 'глав']) +
        '<span>· осталось ' + OR.num(rest) + '</span></button>';
    }
    if (!order.length) html += '<div class="toc-empty">' + OR.icon('book') + '<b>В томе пока нет глав</b></div>';
    html += '</div></div>';
    return html;
  }

  function hubListHtml(book) {
    const curId = OR.progress.load()[book.id];
    const volumes = book.volumes || [];
    if (!volumes.length) return '<div class="toc-empty">' + OR.icon('book') + '<b>Глав пока нет</b><span>Оглавление появится, когда в книге будут главы.</span></div>';
    let html = '<div class="book-volume-list" data-book="' + book.id + '">';
    volumes.forEach(function (vol, vi) {
      const chs = vol.chapters || [];
      const isOpen = !!state.open[vi];
      const sub = volSubtitle(vol);
      const btnId = 'hubVolBtn-' + book.id + '-' + vi;
      const panelId = 'hubVolPanel-' + book.id + '-' + vi;
      html += '<section class="book-volume-item' + (isOpen ? ' is-open' : '') + '" data-vi="' + vi + '">' +
        '<h3 class="book-volume-h">' +
          '<button type="button" class="book-volume-trigger" id="' + btnId + '" data-toc="vol" data-vi="' + vi + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="' + panelId + '">' +
            '<span class="book-volume-head">' +
              '<span class="book-volume-title-line"><strong>Том ' + OR.esc(vol.number) + '</strong>' +
                (vol.status ? '<em class="book-volume-status' + volStatusCls(vol.status) + '">' + OR.esc(vol.status) + '</em>' : '') +
              '</span>' +
              (sub ? '<small class="book-volume-sub" title="' + OR.esc(volFullTitle(vol)) + '">' + OR.esc(sub) + '</small>' : '') +
            '</span>' +
            '<span class="book-volume-chapter-count" title="Глав в томе: ' + OR.num(chs.length) + '">' + OR.num(chs.length) + NB + 'глав</span>' +
            OR.icon('chev-down', 'book-volume-chev') +
          '</button>' +
        '</h3>' +
        '<div class="book-volume-panel" id="' + panelId + '" role="region" aria-labelledby="' + btnId + '"' + (isOpen ? '' : ' inert') + '>' +
          (isOpen ? hubVolumeBodyHtml(book, vol, vi, curId) : '') +
        '</div>' +
      '</section>';
    });
    html += '</div>';
    return html;
  }

  /* ---------- Lib flat list (unchanged) ---------- */

  function libListHtml(book) {
    const curId = OR.progress.load()[book.id];
    const volumes = book.volumes || [];
    const flat = [];
    volumes.forEach(function (vol) {
      (vol.chapters || []).forEach(function (ch) { flat.push({ ch: ch, vol: vol }); });
    });
    const order = state.order === 'new' ? flat.slice().reverse() : flat;
    const shown = Math.min(order.length, state.shown.flat || PAGE);
    let html = '';
    const ill = flat.filter(function (x) { return x.ch.hasImages; });
    if (ill.length) {
      html += '<div class="toc-ill"><span class="toc-ill-lbl">' + OR.icon('image') + 'С иллюстрациями</span>' +
        ill.slice(0, 6).map(function (x) {
          const c = x.ch;
          const n = OR.titleNum(c);
          const t = String(c.title || '').trim();
          const lbl = n ? 'Гл. ' + n : (/иллюстрац/i.test(t) ? 'Иллюстрации' : (t.length > 20 ? t.slice(0, 18).trim() + '…' : t) || 'Без названия');
          return '<a class="toc-illchip" href="#/book/' + book.id + '/chapter/' + c.id + '">' + OR.esc(lbl) + '</a>';
        }).join('') +
        (ill.length > 6 ? '<span class="toc-illmore">+' + (ill.length - 6) + '</span>' : '') +
      '</div>';
    }
    if (order.length) {
      const from = state.order === 'new' ? order.length - shown + 1 : 1;
      const to = state.order === 'new' ? order.length : shown;
      html += '<div class="toc-cap"><span>Главы ' + OR.num(from) + '–' + OR.num(to) + '</span>' +
        '<span>Показано ' + OR.num(shown) + ' из ' + OR.num(order.length) + '</span></div>';
    }
    html += order.slice(0, shown).map(function (item) { return rowHtmlLib(book, item.ch, curId, item.vol); }).join('');
    if (shown < order.length) {
      const rest = order.length - shown;
      const step = Math.min(PAGE, rest);
      html += '<button type="button" class="toc-more" data-toc="more" data-vi="flat">' + OR.icon('chev-down') +
        'Показать ещё ' + OR.num(step) + ' ' + OR.plural(step, ['главу', 'главы', 'глав']) +
        '<span>· осталось ' + OR.num(rest) + '</span></button>';
    }
    return html;
  }

  function listHtml(book) {
    if (OR.norm(state.q)) return searchHtml(book);
    return isHub() ? hubListHtml(book) : libListHtml(book);
  }

  function allOpen(book) {
    const volumes = book.volumes || [];
    return volumes.length > 0 && volumes.every(function (v, vi) { return !!state.open[vi]; });
  }

  function syncControls() {
    const book = OR.getBook(state.bookId);
    const searching = !!OR.norm(state.q);
    document.querySelectorAll('[data-toc-order-label]').forEach(function (el) {
      el.textContent = state.order === 'asc' ? 'Сначала старые' : 'Сначала новые';
    });
    document.querySelectorAll('[data-toc-order]').forEach(function (btn) {
      btn.classList.toggle('is-alt', state.order === 'new');
      btn.title = state.order === 'asc' ? 'Сейчас: сначала старые. Нажмите, чтобы показать новые' : 'Сейчас: сначала новые. Нажмите, чтобы показать старые';
    });
    document.querySelectorAll('[data-toc-search-field]').forEach(function (field) {
      field.hidden = !state.searchOpen;
    });
    document.querySelectorAll('[data-toc="search-toggle"]').forEach(function (btn) {
      btn.classList.toggle('is-alt', state.searchOpen);
      btn.setAttribute('aria-expanded', state.searchOpen ? 'true' : 'false');
    });
    document.querySelectorAll('[data-toc-expand]').forEach(function (btn) {
      /* expand-only action (like RanobeHub): unavailable while searching or when every shown volume is already open */
      const all = !!(book && allOpen(book));
      btn.disabled = searching || !book || !(book.volumes || []).length || all;
      btn.title = all ? 'Все показанные тома уже развёрнуты' : 'Развернуть все показанные тома';
      const lbl = btn.querySelector('[data-toc-expand-label]');
      if (lbl) lbl.textContent = 'Развернуть показанные';
    });
    document.querySelectorAll('.inp, [data-toc-search-field]').forEach(function (wrap) {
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

  /* Smooth open/close of one volume without re-rendering the whole list (CSS grid-rows transition). */
  function toggleVol(btn) {
    const vi = btn.getAttribute('data-vi');
    const sec = btn.closest('.book-volume-item');
    const book = OR.getBook(state.bookId);
    const willOpen = !state.open[vi];
    state.open[vi] = willOpen;
    if (!sec || !book) { refresh(); return; }
    const panel = sec.querySelector('.book-volume-panel');
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (willOpen) {
      if (panel && !panel.firstElementChild) {
        const vol = (book.volumes || [])[Number(vi)];
        if (vol) panel.innerHTML = hubVolumeBodyHtml(book, vol, Number(vi), OR.progress.load()[book.id]);
      }
      if (panel) panel.removeAttribute('inert');
      void sec.offsetWidth;
      sec.classList.add('is-open');
    } else {
      sec.classList.remove('is-open');
      if (panel) { panel.setAttribute('inert', ''); }
    }
    syncControls();
  }

  function toggleSearch() {
    state.searchOpen = !state.searchOpen;
    if (!state.searchOpen) {
      state.q = '';
      state.resShown = RES_PAGE;
      document.querySelectorAll('[data-toc-search]').forEach(function (inp) { inp.value = ''; });
    }
    refresh();
    if (state.searchOpen) {
      const inp = document.querySelector('[data-toc-search-field]:not([hidden]) [data-toc-search]');
      if (inp) { try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); } }
    } else {
      const btn = document.querySelector('[data-toc="search-toggle"]');
      if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
    }
  }

  function toggleExpandAll() {
    const book = OR.getBook(state.bookId);
    if (!book) return;
    (book.volumes || []).forEach(function (v, vi) { state.open[vi] = true; });
    refresh();
  }

  /* delegated events */
  document.addEventListener('click', function (e) {
    const t = e.target.closest('[data-toc]');
    if (t) {
      const act = t.getAttribute('data-toc');
      if (act === 'vol') {
        toggleVol(t);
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
      } else if (act === 'search-toggle') {
        toggleSearch();
      } else if (act === 'expand-all') {
        toggleExpandAll();
      }
      return;
    }
    const clr = e.target.closest('[data-toc-clear]');
    if (clr) {
      const wrap = clr.closest('.inp, [data-toc-search-field]');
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

  OR.toc = { reset: reset, refresh: refresh, state: state, listHtml: listHtml, volFullTitle: volFullTitle, volSubtitle: volSubtitle };
})();
