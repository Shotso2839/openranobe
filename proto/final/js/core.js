/* OpenRanobe · final prototype — core helpers, UI state, data sources, settings & presets */
(function () {
  'use strict';
  const OR = window.OR = window.OR || {};

  OR.DATA = '../data/';
  OR.TOP12 = new Set([168, 98, 510, 448, 442, 345, 81, 711, 209, 34, 206, 78]);

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  OR.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };

  OR.icon = function (name, cls) {
    /* `ic` is sized by the Hub stylesheet, `ico` by the Lib stylesheet; both are always emitted */
    return '<svg class="ic ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>';
  };

  const NB = '\u00A0';
  OR.NB = NB;

  OR.plural = function (n, forms) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  };
  OR.num = function (n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, NB); };
  OR.rating = function (r) { return r == null ? '—' : Number(r).toFixed(1).replace('.', ','); };
  OR.fmtViews = function (n) {
    if (n == null) return '—';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + NB + 'млн';
    if (n >= 1e4) return Math.round(n / 1e3) + NB + 'тыс.';
    return OR.num(n);
  };
  OR.fmtCompact = OR.fmtViews;
  OR.fmtInt = function (n) { return n == null || !isFinite(Number(n)) ? '—' : OR.num(n); };
  OR.pct = function (part, total) {
    if (!total || part <= 0) return 1;
    return Math.min(100, Math.max(1, Math.ceil(part / total * 100)));
  };
  OR.pctStr = function (p) {
    if (!isFinite(p) || p <= 0) return '0';
    if (p < 0.1) return p.toFixed(2).replace('.', ',');
    if (p < 10) return p.toFixed(1).replace('.', ',');
    return String(Math.round(p));
  };
  OR.norm = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(); };
  /* Strip invisible / junk characters (zero-width, BOM, soft hyphen, private-use area) at render time. */
  OR.cleanJunk = function (s) {
    return String(s == null ? '' : s).replace(/[\u200B-\u200D\uFEFF\u00AD\uE000-\uF8FF]/g, '');
  };

  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  OR.dateRu = function (iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  };
  const MONTHS_SHORT = ['янв.', 'февр.', 'мар.', 'апр.', 'мая', 'июн.', 'июл.', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.'];
  OR.dateShortRu = function (iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear() + ' г.';
  };

  /* ---------- own brand mark: an open ring + dot (no book, no RanobeHub gradients) ---------- */
  OR.markSvg = function (cls) {
    return '<svg class="mark-svg' + (cls ? ' ' + cls : '') + '" viewBox="0 0 36 36" aria-hidden="true" focusable="false">' +
      '<rect width="36" height="36" rx="11" fill="currentColor"/>' +
      '<path d="M21.77 12.72A8.2 8.2 0 1 0 24.66 18.14" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="26.74" cy="13.55" r="2.3" fill="#fff"/>' +
    '</svg>';
  };

  /* ---------- avatars (initials + real image when the file exists) ---------- */
  OR.initials = function (name) {
    const s = String(name || '').trim();
    if (!s) return '?';
    const words = s.split(/\s+/).map(function (w) { return w.replace(/[^\p{L}\p{N}]+/gu, ''); }).filter(Boolean);
    const stop = { 'и': 1, 'в': 1, 'на': 1, 'the': 1, 'of': 1, 'and': 1 };
    let use = words.filter(function (w) { return !stop[w.toLowerCase()]; });
    if (!use.length) use = words;
    let out = '';
    use.slice(0, 2).forEach(function (w) { out += Array.from(w)[0] || ''; });
    return (out.toUpperCase().slice(0, 2)) || '?';
  };
  OR.tone = function (str) {
    let h = 5381;
    const s = String(str || 'x');
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h % 8;
  };
  OR.avatar = function (name, cls) {
    return '<span class="av t' + OR.tone(name) + (cls ? ' ' + cls : '') + '" aria-hidden="true"><span class="av-init">' + OR.esc(OR.initials(name)) + '</span></span>';
  };
  OR.avatarId = function (url) {
    const m = /\/api\/media\/(\d+)/.exec(String(url || ''));
    return m ? m[1] : null;
  };
  OR.avatarFileUrl = function (url) {
    const id = OR.avatarId(url);
    return id ? OR.DATA + 'avatars/' + id + '.webp' : null;
  };
  OR.avatarHasFile = function (url) {
    const id = OR.avatarId(url);
    if (!id) return false;
    const set = window.OR_AVATARS;
    if (!set) return false;
    if (typeof set.has === 'function') return set.has(id);
    return Object.prototype.hasOwnProperty.call(set, id);
  };
  /* Avatar for a comment-like object {userName, avatarUrl}. Falls back to initials when the file is absent. */
  OR.avatarHtml = function (it, cls) {
    const name = (it && it.userName) || 'Читатель';
    if (it && it.avatarUrl && OR.avatarHasFile(it.avatarUrl)) {
      const src = OR.avatarFileUrl(it.avatarUrl);
      return '<span class="av t' + OR.tone(name) + ' has-img' + (cls ? ' ' + cls : '') + '">' +
        '<span class="av-init" aria-hidden="true">' + OR.esc(OR.initials(name)) + '</span>' +
        '<img src="' + OR.esc(src) + '" alt="" loading="lazy" decoding="async" onerror="var p=this.parentNode;this.remove();if(p){p.classList.remove(\'has-img\');var i=p.querySelector(\'.av-init\');if(i)i.removeAttribute(\'aria-hidden\');}">' +
      '</span>';
    }
    return OR.avatar(name, cls);
  };

  OR.statusCls = function (status) {
    if (status === 'Завершено') return 'done';
    if (status === 'В процессе') return 'ongoing';
    if (status === 'Заморожено') return 'frozen';
    return 'unknown';
  };
  OR.coverUrl = function (book) { return OR.DATA + (book.cover || ('covers/' + book.id + '.webp')); };
  const NUM_RE = /^(?:глава|гл\.?|chapter)\s*([0-9]+(?:[.,][0-9]+)?)/i;
  OR.titleNum = function (ch) {
    const m = NUM_RE.exec(String(ch.title || '').trim());
    return m ? m[1].replace(',', '.') : null;
  };
  OR.chapNum = function (ch) {
    const t = OR.titleNum(ch);
    if (t) return t;
    const n = Number(ch.number);
    return Number.isFinite(n) ? String(Math.round(n * 100) / 100).replace('.', ',') : String(ch.number);
  };
  OR.shortAuthor = function (author) {
    const parts = String(author || '').split(',');
    return parts[0].trim() || String(author || '');
  };
  OR.teamsOf = function (book) {
    return (book && book.teams || []).filter(function (t) { return t && String(t).trim() && String(t).trim().toLowerCase() !== 'неизвестно'; });
  };
  OR.cleanChapterTitle = function (ch) {
    const t = String(ch && ch.title || '').trim();
    if (!t) return 'Без названия';
    const stripped = t.replace(/^Глава\s+\d+(?:[.,]\d+)?\s*[.:\-–—]?\s*/i, '').trim();
    return stripped || t;
  };

  /* ---------- rating & views sources (data-driven, multi-source ready) ---------- */
  const SOURCE_META = {
    ranobehub: { id: 'ranobehub', name: 'RanobeHub', ratingTitle: 'Оценка RanobeHub', viewsTitle: 'Просмотры RanobeHub' }
  };
  const SOURCE_ICON = '<svg class="src-svg" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
    '<rect x="1.2" y="1.2" width="13.6" height="13.6" rx="4" fill="none" stroke="currentColor" stroke-width="1.35"/>' +
    '<path d="M4.1 5.1c1.4-.2 2.5.1 3.4.9v4.6c-.9-.8-2-1.1-3.4-.9V5.1Zm7.8 0c-1.4-.2-2.5.1-3.4.9v4.6c.9-.8 2-1.1 3.4-.9V5.1Z" fill="currentColor"/>' +
  '</svg>';
  OR.SOURCE_META = SOURCE_META;
  OR.sourceMeta = function (id) {
    const key = String(id || 'ranobehub');
    if (SOURCE_META[key]) return SOURCE_META[key];
    const nm = key ? key.charAt(0).toUpperCase() + key.slice(1) : 'Источник';
    return { id: key, name: nm, ratingTitle: 'Оценка ' + nm, viewsTitle: 'Просмотры ' + nm };
  };
  /* One <img> per known source from data/source-<id>.svg: adding LitRes/Shikimori later is data-only. */
  OR.sourceIcon = function (source, kind) {
    const m = OR.sourceMeta(source);
    const label = kind === 'views' ? m.viewsTitle : m.ratingTitle;
    const img = '<img class="src-svg" src="' + OR.DATA + 'source-' + encodeURIComponent(m.id) + '.svg" alt="" width="14" height="14" loading="eager" decoding="async">';
    return '<span class="src-ic" role="img" aria-label="' + OR.esc(label) + '" title="' + OR.esc(label) + '" data-source="' + OR.esc(m.id) + '">' + img + '</span>';
  };
  /*
   * Current catalog stores rating as a float and views as an int. To add a source later it is enough
   * to turn the field into an array: rating: [{source:'ranobehub', value:8.7}, {source:'litres', value:8.4}].
   * All screens render a chip/row per source; no UI changes are needed.
   */
  OR.normSources = function (val) {
    const out = [];
    if (Array.isArray(val)) {
      val.forEach(function (x) {
        if (!x) return;
        const src = typeof x === 'string' ? 'ranobehub' : String(x.source || 'ranobehub');
        const num = typeof x === 'object' ? Number(x.value) : Number(x);
        if (x != null && isFinite(num)) out.push({ source: src, value: num });
      });
    } else if (val != null && val !== '' && isFinite(Number(val))) {
      out.push({ source: 'ranobehub', value: Number(val) });
    }
    return out;
  };
  OR.ratingSources = function (book) { return OR.normSources(book && book.rating); };
  OR.viewSources = function (book) { return OR.normSources(book && book.views); };
  OR.ratingValue = function (book) {
    const list = OR.ratingSources(book);
    if (!list.length) return null;
    const rh = list.find(function (s) { return s.source === 'ranobehub'; });
    return (rh || list[0]).value;
  };
  OR.viewsValue = function (book) {
    const list = OR.viewSources(book);
    if (!list.length) return null;
    const rh = list.find(function (s) { return s.source === 'ranobehub'; });
    return (rh || list[0]).value;
  };
  /* Inner HTML for a cover rating badge: one entry per source. */
  OR.ratingEntries = function (book, fmt) {
    const list = OR.ratingSources(book);
    if (!list.length) return '';
    const f = fmt || OR.rating;
    return list.map(function (s) {
      return '<span class="src-entry">' + OR.icon('star') + '<b>' + f(s.value) + '</b>' + OR.sourceIcon(s.source, 'rating') + '</span>';
    }).join('<span class="src-sep" aria-hidden="true"></span>');
  };
  /* Inner HTML for a views value: number + one source icon per source. */
  OR.viewEntries = function (book, fmt) {
    const list = OR.viewSources(book);
    if (!list.length) return '—';
    const f = fmt || OR.fmtViews;
    return list.map(function (s) {
      return '<span class="src-entry">' + f(s.value) + OR.sourceIcon(s.source, 'views') + '</span>';
    }).join('<span class="src-sep" aria-hidden="true"></span>');
  };
  /* Rows for info cards: value + muted source icon + source name. */
  OR.sourceLines = function (list, kind, fmt) {
    const f = fmt || (kind === 'views' ? OR.fmtViews : OR.rating);
    return list.map(function (s) {
      const m = OR.sourceMeta(s.source);
      return '<span class="src-line"><b>' + f(s.value) + '</b>' + OR.sourceIcon(s.source, kind) + '<em>' + OR.esc(m.name) + '</em></span>';
    }).join('');
  };

  /* ---------- fetch cache ---------- */
  const fetchCache = new Map();
  OR.fetchJSON = function (url) {
    if (fetchCache.has(url)) return fetchCache.get(url);
    const p = fetch(url, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.json();
    });
    p.catch(function () { fetchCache.delete(url); });
    fetchCache.set(url, p);
    return p;
  };

  const chunkMem = new Map();
  OR.chunkAvailable = function (bookId, chunk) {
    if (chunk === 0) return true;
    return OR.TOP12.has(Number(bookId)) && chunk >= 0 && chunk <= 3;
  };
  OR.chunkLimit = function (bookId) { return OR.TOP12.has(Number(bookId)) ? 100 : 25; };
  OR.loadChunk = function (bookId, n) {
    const key = bookId + ':' + n;
    if (chunkMem.has(key)) return chunkMem.get(key);
    const url = OR.DATA + 'books/' + bookId + '/chunks/' + String(n).padStart(3, '0') + '.json';
    const p = OR.fetchJSON(url).catch(function () { return null; });
    chunkMem.set(key, p);
    if (chunkMem.size > 4) chunkMem.delete(chunkMem.keys().next().value);
    return p;
  };
  OR.loadBookComments = function (bookId) {
    return OR.fetchJSON(OR.DATA + 'book_comments/' + bookId + '.json').catch(function () { return null; });
  };
  OR.hasChapterCommentsFile = function (bookId, chapterId) {
    const map = window.OR_COMMENT_IDS;
    const arr = map && map[String(bookId)];
    if (!Array.isArray(arr)) return false;
    return arr.indexOf(Number(chapterId)) >= 0;
  };
  OR.loadChapterComments = function (bookId, chapterId) {
    if (!OR.hasChapterCommentsFile(bookId, chapterId)) return Promise.resolve(null);
    return OR.fetchJSON(OR.DATA + 'comments/' + bookId + '/' + chapterId + '.json').catch(function () { return null; });
  };

  /* ---------- storage: UI {skin, theme} ---------- */
  const UI_KEY = 'ranobe:ui';
  OR.ui = { skin: 'hub', theme: 'dark' };
  OR.loadUI = function () {
    const out = { skin: 'hub', theme: 'dark' };
    try {
      const raw = JSON.parse(localStorage.getItem(UI_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (raw.skin === 'hub' || raw.skin === 'lib') out.skin = raw.skin;
        if (raw.theme === 'dark' || raw.theme === 'light') out.theme = raw.theme;
      }
    } catch (e) { /* ignore */ }
    OR.ui = out;
    return out;
  };
  OR.saveUI = function (ui) {
    OR.ui = { skin: ui.skin === 'lib' ? 'lib' : 'hub', theme: ui.theme === 'light' ? 'light' : 'dark' };
    try { localStorage.setItem(UI_KEY, JSON.stringify(OR.ui)); } catch (e) { /* ignore */ }
    return OR.ui;
  };
  OR.uiStored = function () {
    try { return localStorage.getItem(UI_KEY) != null; } catch (e) { return true; }
  };

  /* ---------- storage: progress + reading position ----------
   * ranobe:progress = { "<bookId>": <chapterId> }  — the chapter where the reader stopped
   * ranobe:pos      = { "<bookId>": { ch:<chapterId>, p:0..1, at:<ms> } } — scroll inside that chapter
   *                   (p = share of the chapter text scrolled past, at = last read time for recency)
   * Both keys are client-only. */
  const PROGRESS_KEY = 'ranobe:progress';
  const POS_KEY = 'ranobe:pos';
  function readObj(key) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function clamp01(v) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; }
  OR.progress = {
    load: function () {
      const raw = readObj(PROGRESS_KEY), out = {};
      Object.keys(raw).forEach(function (k) {
        const bid = Number(k), cid = Number(raw[k]);
        if (Number.isInteger(bid) && Number.isInteger(cid) && bid > 0 && cid > 0) out[bid] = cid;
      });
      return out;
    },
    pos: function () {
      const raw = readObj(POS_KEY), out = {};
      Object.keys(raw).forEach(function (k) {
        const e = raw[k], bid = Number(k), cid = Number(e && e.ch);
        if (!Number.isInteger(bid) || bid <= 0 || !Number.isInteger(cid) || cid <= 0) return;
        out[bid] = { ch: cid, p: clamp01(e.p), at: Number(e.at) || 0 };
      });
      return out;
    },
    /* Position for a book only when it belongs to the saved chapter; otherwise { ch, p: 0, at: 0 }. */
    entry: function (bookId) {
      const cid = OR.progress.load()[bookId];
      if (!cid) return null;
      const e = OR.progress.pos()[bookId];
      return (e && e.ch === cid) ? e : { ch: cid, p: 0, at: 0 };
    },
    set: function (bookId, chapterId) {
      try {
        chapterId = Number(chapterId);
        const prev = readObj(PROGRESS_KEY);
        prev[String(bookId)] = chapterId;
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(prev));
        const pos = readObj(POS_KEY), old = pos[String(bookId)];
        const same = old && Number(old.ch) === chapterId;
        pos[String(bookId)] = { ch: chapterId, p: same ? clamp01(old.p) : 0, at: Date.now() };
        localStorage.setItem(POS_KEY, JSON.stringify(pos));
      } catch (e) { /* ignore */ }
    },
    setPos: function (bookId, chapterId, p) {
      try {
        const pos = readObj(POS_KEY);
        pos[String(bookId)] = { ch: Number(chapterId), p: clamp01(p), at: Date.now() };
        localStorage.setItem(POS_KEY, JSON.stringify(pos));
      } catch (e) { /* ignore */ }
    }
  };

  /* ---------- storage: local library (client-only "account" actions on the book page) ----------
   * ranobe:library = { "<bookId>": { status:'reading'|'planned'|'done'|'dropped'|null, liked:boolean,
   *                                  rating:1..10|null, note:string, at:number } }
   * No server, no fake counters: everything lives in this browser only. Empty entries are removed.
   * «Следить» is a not-yet-implemented ("скоро") control and is NOT stored here. */
  const LIBRARY_KEY = 'ranobe:library';
  const LIB_STATUSES = ['reading', 'planned', 'done', 'dropped'];
  const LIB_NOTE_MAX = 2000;
  OR.LIBRARY_KEY = LIBRARY_KEY;
  OR.library = {
    normalize: function (r) {
      r = r && typeof r === 'object' ? r : {};
      const rating = Number(r.rating);
      return {
        status: LIB_STATUSES.indexOf(r.status) >= 0 ? r.status : null,
        liked: !!r.liked,
        rating: (Number.isInteger(rating) && rating >= 1 && rating <= 10) ? rating : null,
        note: typeof r.note === 'string' ? r.note.slice(0, LIB_NOTE_MAX) : '',
        at: Number(r.at) || 0
      };
    },
    load: function () {
      const out = {};
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(LIBRARY_KEY) || 'null'); } catch (e) { raw = null; }
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        Object.keys(raw).forEach(function (k) {
          const bid = Number(k), r = raw[k];
          if (!Number.isInteger(bid) || bid <= 0 || !r || typeof r !== 'object') return;
          out[bid] = OR.library.normalize(r);
        });
      }
      return out;
    },
    get: function (bookId) {
      const all = OR.library.load();
      return all[Number(bookId)] || null;
    },
    isEmpty: function (e) {
      return !e || (!e.status && !e.liked && e.rating == null && !String(e.note || '').trim());
    },
    save: function (bookId, patch) {
      const id = Number(bookId);
      if (!Number.isInteger(id) || id <= 0) return null;
      const all = OR.library.load();
      const cur = all[id] || OR.library.normalize({});
      const next = OR.library.normalize(Object.assign({}, cur, patch || {}));
      if (OR.library.isEmpty(next)) {
        delete all[id];
        try { localStorage.setItem(LIBRARY_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
        return null;
      }
      next.at = Date.now();
      all[id] = next;
      try { localStorage.setItem(LIBRARY_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
      return next;
    }
  };

  /* ---------- storage: local comments (client-only composer on book / chapter comments) ----------
   * ranobe:local-comments = { "book:81": [ {id, userName:'Вы', text, isSpoiler, createdAt, score:0, local:true} ],
   *                            "chapter:8732": [ ... ] } */
  const LOCAL_COMMENTS_KEY = 'ranobe:local-comments';
  OR.LOCAL_COMMENTS_KEY = LOCAL_COMMENTS_KEY;
  OR.localComments = {
    loadAll: function () {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(LOCAL_COMMENTS_KEY) || 'null'); } catch (e) { raw = null; }
      return (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    },
    list: function (key) {
      if (!key) return [];
      const arr = OR.localComments.loadAll()[key];
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (it) {
        return it && typeof it === 'object' && typeof it.text === 'string' && it.text.trim() && it.id != null;
      });
    },
    add: function (key, data) {
      if (!key || !data || !String(data.text || '').trim()) return null;
      const all = OR.localComments.loadAll();
      const arr = Array.isArray(all[key]) ? all[key].slice() : [];
      const item = {
        id: 'loc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
        userName: 'Вы',
        text: String(data.text).slice(0, 4000),
        isSpoiler: !!data.isSpoiler,
        createdAt: new Date().toISOString(),
        score: 0,
        local: true
      };
      arr.push(item);
      all[key] = arr;
      try { localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
      return item;
    },
    remove: function (key, id) {
      if (!key || id == null) return false;
      const all = OR.localComments.loadAll();
      const arr = Array.isArray(all[key]) ? all[key] : [];
      const next = arr.filter(function (it) { return String(it && it.id) !== String(id); });
      if (next.length === arr.length) return false;
      if (next.length) all[key] = next; else delete all[key];
      try { localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
      return true;
    }
  };

  /* ---------- reader settings, presets & validation ---------- */
  const SETTINGS_KEY = 'ranobe:settings';
  const FONT_STACKS = {
    system: 'system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif',
    opensans: '"Open Sans Variable",Tahoma,sans-serif',
    literata: '"Literata",Georgia,"Times New Roman",serif',
    ptserif: '"PT Serif",Georgia,"Times New Roman",serif',
    alegreya: '"Alegreya",Georgia,"Times New Roman",serif',
    ibmplex: '"IBM Plex Sans",-apple-system,"Segoe UI",Arial,sans-serif',
    ptsansnarrow: '"PT Sans Narrow",Arial,sans-serif',
    oranienbaum: '"Oranienbaum",Georgia,"Times New Roman",serif'
  };
  OR.FONT_STACKS = FONT_STACKS;
  OR.READER_FONTS = [
    { id: 'system', label: 'Системный', short: 'System', css: FONT_STACKS.system },
    { id: 'opensans', label: 'Open Sans', short: 'Open Sans', css: FONT_STACKS.opensans },
    { id: 'literata', label: 'Literata', short: 'Literata', css: FONT_STACKS.literata },
    { id: 'ptserif', label: 'PT Serif', short: 'PT Serif', css: FONT_STACKS.ptserif },
    { id: 'alegreya', label: 'Alegreya', short: 'Alegreya', css: FONT_STACKS.alegreya },
    { id: 'ibmplex', label: 'IBM Plex Sans', short: 'IBM Plex', css: FONT_STACKS.ibmplex },
    { id: 'ptsansnarrow', label: 'PT Sans Narrow', short: 'PT Sans Narrow', css: FONT_STACKS.ptsansnarrow },
    { id: 'oranienbaum', label: 'Oranienbaum', short: 'Oranienbaum', css: FONT_STACKS.oranienbaum }
  ];
  OR.READER_THEMES = ['light', 'sepia', 'dark', 'black'];
  OR.READER_THEME_LABELS = { light: 'Светлая', sepia: 'Сепия', dark: 'Тёмная', black: 'Чёрная', custom: 'Свои цвета' };
  OR.ALIGN_LABELS = { left: 'По левому краю', justify: 'По ширине' };

  OR.PRESETS = {
    hub: {
      id: 'hub', label: 'Как в Хабе', desc: 'Open Sans · 17 px · 1,55 · 920 px · абзац 1,0 em · трекинг −0,006 em · без красной строки',
      settings: { theme: 'dark', font: 'opensans', fontSize: 17, lineHeight: 1.55, width: 920, align: 'left', indent: false, indentSize: 1.5, paraSpacing: 1.0, letterSpacing: -0.006, weight: 400, hyphens: false, dropcap: false, customBg: '#151719', customText: '#D9D8D2' }
    },
    lib: {
      id: 'lib', label: 'Как в Либе', desc: 'Системный шрифт · 17 px · 1,6 · 880 px · красная строка · по левому краю',
      settings: { theme: 'dark', font: 'system', fontSize: 17, lineHeight: 1.6, width: 880, align: 'left', indent: true, indentSize: 1.6, paraSpacing: 0.85, letterSpacing: 0, weight: 400, hyphens: false, dropcap: false, customBg: '#141414', customText: '#DDDDDD' }
    },
    book: {
      id: 'book', label: 'Книга', desc: 'Literata · 19 px · 1,75 · 740 px · по ширине · сепия · буквица',
      settings: { theme: 'sepia', font: 'literata', fontSize: 19, lineHeight: 1.75, width: 740, align: 'justify', indent: true, indentSize: 1.6, paraSpacing: 0.55, letterSpacing: 0, weight: 400, hyphens: true, dropcap: true, customBg: '#F3E7D3', customText: '#3A2D1E' }
    },
    night: {
      id: 'night', label: 'Ночь', desc: 'Чёрная тема · системный шрифт · 18 px · 1,7 · 820 px · без красной строки',
      settings: { theme: 'black', font: 'system', fontSize: 18, lineHeight: 1.7, width: 820, align: 'left', indent: false, indentSize: 1.5, paraSpacing: 1.0, letterSpacing: 0, weight: 400, hyphens: false, dropcap: false, customBg: '#000000', customText: '#C9CCD1' }
    }
  };
  const PRESET_IDS = ['hub', 'lib', 'book', 'night'];
  const FONT_IDS = OR.READER_FONTS.map(function (f) { return f.id; });
  const BASE_KEYS = ['theme', 'font', 'fontSize', 'lineHeight', 'width', 'align', 'indent', 'indentSize', 'paraSpacing', 'letterSpacing', 'weight', 'hyphens', 'dropcap', 'customBg', 'customText'];
  const HEX_RE = /^#[0-9a-fA-F]{6}$/;

  function clampNum(v, lo, hi, fallback) {
    const n = Number(v);
    if (!isFinite(n)) return fallback;
    return Math.min(hi, Math.max(lo, n));
  }
  function roundTo(v, step) { return Math.round(v / step) * step; }
  function normHex(v, fallback) { return HEX_RE.test(String(v || '')) ? String(v).toUpperCase() : fallback; }

  OR.settings = {
    normalize: function (raw) {
      raw = raw && typeof raw === 'object' ? raw : {};
      const base = OR.PRESETS.hub.settings;
      const s = {};
      s.theme = (OR.READER_THEMES.indexOf(raw.theme) >= 0 || raw.theme === 'custom') ? raw.theme : base.theme;
      s.font = FONT_IDS.indexOf(raw.font) >= 0 ? raw.font : base.font;
      s.fontSize = Math.round(clampNum(raw.fontSize, 14, 28, base.fontSize));
      s.lineHeight = Math.round(clampNum(raw.lineHeight, 1.3, 2.3, base.lineHeight) * 100) / 100;
      s.width = Math.round(roundTo(clampNum(raw.width, 560, 1200, base.width), 10));
      s.align = raw.align === 'justify' ? 'justify' : 'left';
      s.indent = typeof raw.indent === 'boolean' ? raw.indent : base.indent;
      s.indentSize = Math.round(clampNum(raw.indentSize, 0.8, 3, base.indentSize) * 10) / 10;
      s.paraSpacing = Math.round(clampNum(raw.paraSpacing, 0, 2, base.paraSpacing) * 20) / 20;
      s.letterSpacing = Math.round(clampNum(raw.letterSpacing, -0.02, 0.05, base.letterSpacing) * 1000) / 1000;
      const w = Number(raw.weight);
      s.weight = (w === 400 || w === 500 || w === 600) ? w : 400;
      s.hyphens = !!raw.hyphens;
      s.dropcap = !!raw.dropcap;
      s.customBg = normHex(raw.customBg, base.customBg);
      s.customText = normHex(raw.customText, base.customText);
      return s;
    },
    matchPreset: function (s) {
      for (let i = 0; i < PRESET_IDS.length; i++) {
        const id = PRESET_IDS[i];
        const p = OR.PRESETS[id].settings;
        const ok = BASE_KEYS.every(function (k) {
          if (typeof p[k] === 'number') return Math.abs(Number(s[k]) - p[k]) < 1e-9;
          return s[k] === p[k];
        });
        if (ok) return id;
      }
      return null;
    },
    presetState: function (id) {
      const key = PRESETS_ORDER(id);
      return Object.assign({}, OR.PRESETS[key].settings, { preset: key, basePreset: key });
    },
    hasSaved: function () {
      try { return localStorage.getItem(SETTINGS_KEY) != null; } catch (e) { return false; }
    },
    load: function (skin) {
      const fallback = skin === 'lib' ? OR.settings.presetState('lib') : OR.settings.presetState('hub');
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'); } catch (e) { raw = null; }
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;
      const s = OR.settings.normalize(raw);
      const derived = OR.settings.matchPreset(s);
      s.preset = (PRESET_IDS.indexOf(raw.preset) >= 0) ? raw.preset : (raw.preset === 'custom' ? (derived || 'custom') : (derived || 'custom'));
      if (s.preset !== derived) s.preset = derived || 'custom';
      const skinDefault = skin === 'lib' ? 'lib' : 'hub';
      s.basePreset = PRESET_IDS.indexOf(raw.basePreset) >= 0 ? raw.basePreset : (s.preset !== 'custom' ? s.preset : skinDefault);
      return s;
    },
    save: function (s) {
      try {
        const out = {};
        BASE_KEYS.forEach(function (k) { out[k] = s[k]; });
        out.preset = s.preset || 'custom';
        out.basePreset = PRESET_IDS.indexOf(s.basePreset) >= 0 ? s.basePreset : (out.preset !== 'custom' ? out.preset : 'hub');
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(out));
      } catch (e) { /* storage unavailable */ }
    },
    fontById: function (id) {
      return OR.READER_FONTS.find(function (f) { return f.id === id; }) || OR.READER_FONTS[0];
    }
  };
  function PRESETS_ORDER(id) { return PRESET_IDS.indexOf(id) >= 0 ? id : 'hub'; }

  /* ---------- routing ---------- */
  OR.parseRoute = function (hash) {
    const h = (hash == null ? location.hash : hash).replace(/^#/, '') || '/';
    const qi = h.indexOf('?');
    const path = qi >= 0 ? h.slice(0, qi) : h;
    const query = new URLSearchParams(qi >= 0 ? h.slice(qi + 1) : '');
    let m;
    if (path === '/' || path === '') return { name: 'home', query: query };
    if (path === '/catalog') return { name: 'catalog', query: query };
    if (path === '/top') return { name: 'top', query: query };
    m = path.match(/^\/book\/(\d+)\/chapter\/(\d+)\/?$/);
    if (m) return { name: 'reader', bookId: Number(m[1]), chapterId: Number(m[2]), query: query };
    m = path.match(/^\/book\/(\d+)\/?$/);
    if (m) return { name: 'book', bookId: Number(m[1]), tab: null, query: query };
    return { name: 'notfound', query: query };
  };

  OR.catalogHash = function (st) {
    const p = new URLSearchParams();
    if (st.q) p.set('q', st.q);
    if (st.genre) p.set('genre', st.genre);
    if (st.year) p.set('year', st.year);
    if (st.sort && st.sort !== 'views') p.set('sort', st.sort);
    if (st.dir && st.dir !== 'desc') p.set('dir', st.dir);
    const qs = p.toString();
    return '#/catalog' + (qs ? '?' + qs : '');
  };

  /* ---------- data state ---------- */
  const S = OR.state = {
    ready: false, books: [], byId: new Map(), search: [], genres: [], totalChapters: 0
  };
  OR.getBook = function (id) { return S.byId.get(Number(id)) || null; };

  const idxCache = new Map();
  OR.flatIndex = function (book) {
    let idx = idxCache.get(book.id);
    if (idx) return idx;
    const flat = [], byId = new Map();
    (book.volumes || []).forEach(function (v) {
      (v.chapters || []).forEach(function (ch) {
        const item = { ch: ch, vol: v, idx: flat.length };
        byId.set(ch.id, flat.length);
        flat.push(item);
      });
    });
    idx = { flat: flat, byId: byId };
    if (idxCache.size > 16) idxCache.delete(idxCache.keys().next().value);
    idxCache.set(book.id, idx);
    return idx;
  };

  OR.chapterPos = function (book, chapterId) {
    const idx = OR.flatIndex(book);
    const p = idx.byId.get(Number(chapterId));
    return p === undefined ? -1 : p;
  };

  OR.progressPct = function (bookId) {
    const raw = OR.progress.load();
    const cid = raw[bookId];
    if (!cid) return 0;
    const book = OR.getBook(bookId);
    if (!book) return 0;
    const pos = OR.chapterPos(book, cid);
    if (pos < 0) return 0;
    return OR.pct(pos + 1, OR.flatIndex(book).flat.length);
  };

  OR.continueList = function () {
    const raw = OR.progress.load();
    const posMap = OR.progress.pos();
    const out = [];
    Object.keys(raw).forEach(function (k) {
      const book = OR.getBook(k);
      if (!book) return;
      const idx = OR.flatIndex(book);
      const cid = Number(raw[k]);
      const pos = idx.byId.get(cid);
      if (pos === undefined) return;
      const e = posMap[book.id] && posMap[book.id].ch === cid ? posMap[book.id] : null;
      out.push({ book: book, ch: idx.flat[pos].ch, vol: idx.flat[pos].vol, pos: pos, total: idx.flat.length, pct: OR.pct(pos + 1, idx.flat.length), chPct: e ? Math.round(e.p * 100) : 0, at: e ? e.at : 0 });
    });
    /* Most recently read book first; legacy entries without a timestamp keep their old order. */
    out.sort(function (a, b) { return b.at - a.at; });
    return out;
  };

  OR.counts = function (n, forms) { return OR.num(n) + NB + OR.plural(n, forms); };

  /* ---------- motion, view transitions, toasts (batch 4) ---------- */
  OR.reducedMotion = function () {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  };
  /* Exit animation: mark the overlay root as closing, run cb() when the CSS out-animation ends (or after a safety timeout). */
  OR.animateOut = function (root, cb, ms) {
    if (!root || !root.isConnected || OR.reducedMotion()) { if (cb) cb(); return; }
    /* the .is-closing class starts CSS exit animations on the overlay parts; wait for the longest one */
    root.classList.add('is-closing');
    setTimeout(function () { if (cb) cb(); }, Math.max(120, Number(ms) || 300));
  };
  /* Route/page transitions through the View Transitions API (graceful fallback: run update() directly). */
  OR.supportsVT = function () { return typeof document.startViewTransition === 'function' && !OR.reducedMotion(); };
  OR.withViewTransition = function (update) {
    if (!OR.supportsVT() || document.visibilityState === 'hidden') return Promise.resolve().then(update);
    let t;
    try { t = document.startViewTransition(function () { return update(); }); }
    catch (e) { return Promise.resolve().then(update); }
    if (t && t.finished && t.finished.catch) t.finished.catch(function () {});
    if (t && t.ready && t.ready.catch) t.ready.catch(function () {});
    if (t && t.updateCallbackDone && t.updateCallbackDone.catch) t.updateCallbackDone.catch(function () {});
    return Promise.resolve(t && t.updateCallbackDone).catch(function () {});
  };
  /* Brief colour transition around a theme switch. */
  OR.themePulse = function (fn) {
    const d = document.documentElement;
    if (OR.reducedMotion()) { fn(); return; }
    d.classList.add('theme-anim');
    try { fn(); } finally {
      clearTimeout(OR.themePulse._t);
      OR.themePulse._t = setTimeout(function () { d.classList.remove('theme-anim'); }, 260);
    }
  };
  /* Small bottom toast for local actions. */
  OR.toast = function (text, opts) {
    if (!text) return;
    opts = opts || {};
    let host = document.getElementById('toasts');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toasts';
      host.className = 'toasts';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = 'toast' + (opts.kind === 'error' ? ' is-error' : '');
    el.innerHTML = OR.icon(opts.icon || 'check') + '<span>' + OR.esc(text) + '</span>';
    host.appendChild(el);
    while (host.children.length > 3) host.removeChild(host.firstElementChild);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-on'); }); });
    const ttl = Number(opts.ms) > 0 ? Number(opts.ms) : 2200;
    setTimeout(function () {
      el.classList.remove('is-on');
      el.classList.add('is-off');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, ttl);
  };
})();
