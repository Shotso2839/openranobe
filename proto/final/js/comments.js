/* OpenRanobe · final prototype — comment threads (book-level & chapter-level) + local composer */
(function () {
  'use strict';
  const OR = window.OR;

  function cleanText(t) {
    return OR.cleanJunk(String(t == null ? '' : t))
      .replace(/\[emoji[^\]]*\]/gi, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /* Markdown [text](http…) + bare http(s) URLs become safe external links; every other character is escaped. */
  const LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"')\]]+)/gi;
  function inlineLinks(raw) {
    const s = String(raw || '');
    let out = '', last = 0, m;
    LINK_RE.lastIndex = 0;
    while ((m = LINK_RE.exec(s))) {
      out += OR.esc(s.slice(last, m.index));
      if (m[1] != null) {
        const href = m[2];
        if (!/^https?:\/\//i.test(href)) { out += OR.esc(m[0]); }
        else out += '<a class="c-link" href="' + OR.esc(href) + '" target="_blank" rel="noopener noreferrer">' + OR.esc(m[1]) + '</a>';
      } else {
        let url = m[3], trail = '';
        const tm = /[.,;:!?]+$/.exec(url);
        if (tm) { trail = tm[0]; url = url.slice(0, -trail.length); }
        if (/^https?:\/\/./i.test(url)) out += '<a class="c-link" href="' + OR.esc(url) + '" target="_blank" rel="noopener noreferrer">' + OR.esc(url) + '</a>' + OR.esc(trail);
        else out += OR.esc(m[0]);
      }
      last = m.index + m[0].length;
    }
    out += OR.esc(s.slice(last));
    return out;
  }

  function plainChunk(raw) {
    if (!raw) return '';
    return raw.split('\n').map(function (line) {
      const t = line.trim();
      if (t && t.charAt(0) === '>') return '<span class="c-quote">' + inlineLinks(t) + '</span>';
      return inlineLinks(line);
    }).join('<br>');
  }

  /* Inline spoilers: ||...|| and [spoiler]...[/spoiler] (multi-line, several per comment); unclosed stay literal. */
  const SPOILER_RE = /\[spoiler\]([\s\S]*?)\[\/spoiler\]|\|\|([\s\S]+?)\|\|/gi;
  function richHtml(text) {
    const src = cleanText(text);
    let out = '', last = 0, m;
    SPOILER_RE.lastIndex = 0;
    while ((m = SPOILER_RE.exec(src))) {
      out += plainChunk(src.slice(last, m.index));
      const inner = String((m[1] != null ? m[1] : m[2]) || '').trim();
      if (inner) {
        out += '<span class="c-isp"><button type="button" class="c-isp-btn" data-isp-toggle aria-expanded="false" title="Показать скрытый текст">' +
          OR.icon('eye') + 'Спойлер</button><span class="c-isp-txt" title="Нажмите, чтобы скрыть">' +
          OR.esc(inner).replace(/\n/g, '<br>') + '</span></span>';
      } else {
        out += plainChunk(m[0]);
      }
      last = SPOILER_RE.lastIndex;
    }
    out += plainChunk(src.slice(last));
    return out;
  }

  /* Always signed score text with a proper minus (U+2212), e.g. +4 / −10. */
  function scoreText(n) {
    const v = Math.round(Number(n) || 0);
    if (v === 0) return '0';
    return (v > 0 ? '+' : '\u2212') + Math.abs(v);
  }

  OR.composerHtml = function (key) {
    return '<div class="cm-compose" data-cm-compose="' + OR.esc(key || '') + '">' +
      '<textarea class="cm-input" rows="2" maxlength="4000" placeholder="Написать комментарий…" aria-label="Написать комментарий"></textarea>' +
      '<div class="cm-compose-foot">' +
        '<button type="button" class="cm-send" data-cm-send>' + OR.icon('arrow-right') + '<span>Отправить</span></button>' +
        '<button type="button" class="cm-sp-toggle" data-cm-spoiler-toggle aria-pressed="false" title="Выделите текст и нажмите, чтобы спрятать фрагмент под спойлер; без выделения — скрыть весь комментарий">' +
          OR.icon('eye') + '<span>Спойлер</span><i class="cm-sp-flag" data-cm-spoiler-flag hidden>весь комментарий</i></button>' +
        '<span class="cm-compose-hint">' + OR.icon('lock') + 'Хранится в этом браузере</span>' +
      '</div>' +
    '</div>';
  };

  function buildThreads(items) {
    const list = Array.isArray(items) ? items : [];
    const byId = new Map();
    list.forEach(function (it) { byId.set(it.id, it); });
    const roots = [], children = new Map();
    list.forEach(function (it) {
      if (it.parentId == null || !byId.has(it.parentId) || it.parentId === it.id) { roots.push(it); return; }
      let arr = children.get(it.parentId);
      if (!arr) { arr = []; children.set(it.parentId, arr); }
      arr.push(it);
    });
    const threads = [], seen = new Set();
    function makeNode(it) {
      return { it: it, kids: (children.get(it.id) || []).map(makeNode) };
    }
    roots.forEach(function (r) {
      const t = { root: r, replies: [], tree: (children.get(r.id) || []).map(makeNode) };
      seen.add(r.id);
      (function walk(node, depth) {
        const kids = children.get(node.id) || [];
        kids.forEach(function (k) {
          if (seen.has(k.id)) return;
          seen.add(k.id);
          t.replies.push({ it: k, depth: depth });
          walk(k, depth + 1);
        });
      })(r, 1);
      threads.push(t);
    });
    list.forEach(function (it) {
      if (!seen.has(it.id)) { seen.add(it.id); threads.push({ root: it, replies: [], tree: [] }); }
    });
    return threads;
  }

  function ts(it) { const t = Date.parse(it.createdAt); return isNaN(t) ? 0 : t; }

  const CLAMP_LEN = 520;
  const VISIBLE_REPLIES = 3;
  const REPLIES = ['ответ', 'ответа', 'ответов'];
  const BRANCHES = ['ветку', 'ветки', 'веток'];
  const CM_FORMS = ['комментарий', 'комментария', 'комментариев'];

  function Comments(root, opts) {
    this.root = root;
    this.listEl = root.querySelector('.cm-list');
    this.footEl = root.querySelector('.cm-foot');
    this.totalEl = root.querySelector('.cm-total');
    this.pageSize = (opts && opts.pageSize) || 15;
    this.emptyTitle = (opts && opts.emptyTitle) || 'Пока нет обсуждения';
    this.emptyText = (opts && opts.emptyText) || 'Здесь появятся комментарии читателей.';
    this.key = (opts && opts.composerKey) || root.getAttribute('data-cm-key') || '';
    this.items = []; this.total = 0; this.threads = [];
    this.sort = 'new'; this.shown = this.pageSize; this.mode = 'loading';
    this.open = new Set(); this.spoilers = new Set(); this.expanded = new Set(); this.collapsed = new Set(); this.preview = {};
    this.wholeSpoiler = false;
    this._delTimer = null;
    const self = this;
    root.addEventListener('click', function (e) { self.onClick(e); });
    root.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && e.target.closest && e.target.closest('.cm-input')) {
        e.preventDefault();
        self.send();
      }
    });
  }

  Comments.prototype.syncSort = function () {
    const self = this;
    this.root.querySelectorAll('[data-cm-sort]').forEach(function (b) {
      const on = b.getAttribute('data-cm-sort') === self.sort;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };

  Comments.prototype.setLoading = function () {
    this.mode = 'loading';
    this.listEl.innerHTML =
      '<div class="c-skel">' + [0, 1, 2].map(function () {
        return '<div class="c-skel-row"><span class="sk sk-av"></span><div class="c-skel-body"><span class="sk sk-line" style="width:34%"></span><span class="sk sk-line" style="width:94%"></span><span class="sk sk-line" style="width:71%"></span></div></div>';
      }).join('') + '</div>';
    this.footEl.innerHTML = '';
    if (this.totalEl && !this.totalEl.getAttribute('data-keep')) this.totalEl.textContent = '';
    this.syncSort();
  };

  Comments.prototype.setEmpty = function (title, text) {
    if (title) this.emptyTitle = title;
    if (text) this.emptyText = text;
    this.items = []; this.total = 0; this.threads = [];
    this.mode = 'empty';
    this.render();
  };

  Comments.prototype.setData = function (items, total) {
    this.items = Array.isArray(items) ? items : [];
    this.total = Number(total) || this.items.length;
    this.threads = buildThreads(this.items);
    if (!this.threads.length) { this.setEmpty(); return; }
    this.mode = 'ready';
    this.shown = Math.max(this.pageSize, Math.min(this.shown, this.threads.length));
    this.render();
  };

  Comments.prototype.sorted = function () {
    const arr = this.threads.slice();
    if (this.sort === 'top') {
      arr.sort(function (a, b) { return (b.root.score || 0) - (a.root.score || 0) || ts(b.root) - ts(a.root); });
    } else {
      arr.sort(function (a, b) { return ts(b.root) - ts(a.root); });
    }
    return arr;
  };

  Comments.prototype.itemHtml = function (it, depth, opts) {
    const deleted = !!it.isDeleted;
    const forceScore = !!(opts && opts.forceScore);
    const isLocal = !!it.local;
    const key = String(it.id);
    const name = deleted ? 'Удалённый комментарий' : (it.userName || 'Читатель');
    const av = deleted
      ? '<span class="av av-del" aria-hidden="true">' + OR.icon('x') + '</span>'
      : (isLocal ? '<span class="av av-me" aria-hidden="true">Вы</span>' : OR.avatarHtml(it));
    const score = Number(it.score) || 0;
    let body;
    if (deleted) {
      body = '<div class="c-text is-deleted">Комментарий удалён</div>';
    } else {
      const text = cleanText(it.text);
      const long = text.length > CLAMP_LEN;
      const isOpen = this.open.has(key);
      const spoilerOn = !!it.isSpoiler && !this.spoilers.has(key);
      if (spoilerOn) {
        body = '<div class="c-spoiler"><span class="c-spoiler-lbl">' + OR.icon('eye') + 'Спойлер</span>' +
          '<span class="c-spoiler-hint">Комментарий скрыт, чтобы не испортить впечатление</span>' +
          '<button type="button" class="c-btn c-btn-sp" data-cm-spoiler="' + OR.esc(key) + '">Показать спойлер</button></div>';
      } else {
        body = '<div class="c-text' + (long && !isOpen ? ' is-clamped' : '') + '">' + richHtml(text) + '</div>';
        if (long) body += '<button type="button" class="c-btn c-more" data-cm-open="' + OR.esc(key) + '">' + (isOpen ? 'Свернуть' : 'Читать полностью') + '</button>';
      }
    }
    const cls = 'c-item' + (depth > 0 ? ' is-reply' : '') + (deleted ? ' is-deleted' : '') + (isLocal ? ' is-local' : '');
    const style = depth > 0 ? ' style="--d:' + depth + '"' : '';
    const replyTo = (opts && opts.replyTo && depth > 0) ? '<span class="c-reply-ctx" title="Ответ для ' + OR.esc(opts.replyTo) + '">' + OR.icon('reply') + '<span>' + OR.esc(opts.replyTo) + '</span></span>' : '';
    return '<article class="' + cls + '" data-id="' + OR.esc(key) + '"' + (isLocal ? ' data-local="1"' : '') + style + '>' + av +
      '<div class="c-main"><div class="c-head"><span class="c-name">' + OR.esc(name) + '</span>' +
      (isLocal ? '<span class="c-badge-local" title="Хранится только в этом браузере">локально</span>' : '') +
      '<span class="c-date">' + OR.esc(OR.dateRu(it.createdAt)) + '</span>' +
      (!deleted && (score !== 0 || forceScore) ? '<span class="c-score' + (score < 0 ? ' is-neg' : (score === 0 ? ' is-zero' : '')) + '" title="Оценка комментария">' + scoreText(score) + '</span>' : '') +
      (isLocal && !deleted ? '<button type="button" class="c-del" data-cm-del="' + OR.esc(key) + '" title="Удалить комментарий" aria-label="Удалить комментарий">×</button>' : '') +
      '</div>' + replyTo + '<div class="c-body">' + body + '</div></div></article>';
  };

  function previewText(it) {
    if (!it || it.isDeleted) return 'Комментарий удалён';
    return cleanText(it.text)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
      .replace(/\|\||\[\/?spoiler\]/gi, '')
      .replace(/\s+/g, ' ').trim();
  }

  Comments.prototype.branchPreviewHtml = function (t) {
    const rootKey = String(t.root.id);
    const replies = t.replies.map(function (r) { return r.it; }).filter(function (it) { return !!it; });
    if (!replies.length) return '';
    const it = replies[0];
    const more = replies.length - 1;
    return '<button type="button" class="c-branch-preview" data-cm-branch="' + OR.esc(rootKey) + '" aria-expanded="false" title="Открыть ветку ответов">' +
      '<span class="c-branch-prev-av">' + OR.avatarHtml(it) + '</span>' +
      '<span class="c-branch-prev-body">' +
        '<span class="c-branch-prev-head"><span class="c-branch-prev-name">' + OR.esc(it.userName || 'Читатель') + '</span>' +
          (more > 0 ? '<span class="c-branch-more" title="В ветке ещё ' + more + '">Ещё ' + more + '</span>' : '') +
        '</span>' +
        '<span class="c-branch-prev-text">' + OR.esc(previewText(it)) + '</span>' +
      '</span>' +
      '<span class="c-branch-open"><span class="c-branch-n">' + replies.length + '\u00A0' + OR.plural(replies.length, REPLIES) + '</span><span class="c-branch-open-lbl">Открыть</span>' + OR.icon('chev-down') + '</span>' +
    '</button>';
  };

  /* Hub-style branch tree: dashed rail + −/+ toggle on the rail, reply items indented 32px per level,
     each with «↳ parent» reply context. Level-1 toggle collapses the whole thread (data-cm-branch),
     deeper toggles collapse their own sub-branch (data-cm-node). */
  Comments.prototype.branchTreeHtml = function (nodes, level, parentName, rootKey) {
    const self = this;
    return (nodes || []).map(function (n) {
      const key = String(n.it.id);
      const kids = n.kids || [];
      const collapsed = self.collapsed.has(key);
      const nm = n.it.isDeleted ? 'Удалённый комментарий' : (n.it.userName || 'Читатель');
      const isRootLevel = level === 1;
      let h = '<div class="c-branch' + (kids.length ? ' has-children' : '') + (collapsed ? ' is-collapsed' : '') + '" style="--lvl:' + level + '">';
      if (isRootLevel || kids.length) {
        const attr = isRootLevel ? 'data-cm-branch="' + OR.esc(rootKey) + '"' : 'data-cm-node="' + OR.esc(key) + '"';
        const cnt = isRootLevel ? '' : kids.length + '\u00A0' + OR.plural(kids.length, REPLIES);
        h += '<button type="button" class="c-branch-toggle" ' + attr + ' aria-expanded="' + (collapsed ? 'false' : 'true') + '" title="' + (collapsed ? 'Развернуть ветвь' : 'Свернуть ветвь') + '"' + (cnt ? ' aria-label="' + (collapsed ? 'Развернуть ' : 'Свернуть ') + cnt + '"' : '') + '>' + (collapsed ? '+' : '\u2212') + '</button>';
      }
      h += self.itemHtml(n.it, level, { forceScore: true, replyTo: parentName });
      if (kids.length) {
        h += '<div class="c-branch-children"' + (collapsed ? ' hidden' : '') + '>' + self.branchTreeHtml(kids, level + 1, nm, rootKey) + '</div>';
      }
      h += '</div>';
      return h;
    }).join('');
  };

  Comments.prototype.locals = function () {
    return this.key ? OR.localComments.list(this.key) : [];
  };

  Comments.prototype.localHtml = function (locals) {
    const self = this;
    return locals.slice().reverse().map(function (it) {
      return '<div class="c-thread c-thread-local">' + self.itemHtml(it, 0) + '</div>';
    }).join('');
  };

  Comments.prototype.render = function () {
    const self = this;
    const locals = this.locals();
    const localHtml = this.localHtml(locals);
    const totalAll = (this.mode === 'ready' ? this.total : 0) + locals.length;
    if (this.totalEl) this.totalEl.textContent = OR.num(totalAll) + '\u00A0' + OR.plural(totalAll, CM_FORMS);
    if (this.mode === 'empty') {
      this.listEl.innerHTML = localHtml +
        '<div class="cm-empty' + (locals.length ? ' cm-empty-sm' : '') + '">' + OR.icon('inbox') +
        '<b>' + OR.esc(this.emptyTitle) + '</b><span>' + OR.esc(this.emptyText) + '</span></div>';
      this.footEl.innerHTML = '';
      this.syncSort();
      return;
    }
    if (this.mode !== 'ready') return;
    const sorted = this.sorted();
    const visible = sorted.slice(0, this.shown);

    let html = localHtml;
    visible.forEach(function (t) {
      html += '<div class="c-thread">' + self.itemHtml(t.root, 0);
      const replies = t.replies;
      if (replies.length) {
        const rootKey = String(t.root.id);
        const expanded = self.expanded.has(rootKey);
        if (!expanded) {
          html += self.branchPreviewHtml(t);
        } else {
          const n = replies.length;
          html += '<div class="c-thread-head"><div><strong>Ответы</strong><span>' + n + '\u00A0' + OR.plural(n, REPLIES) + '</span></div></div>' +
            self.branchTreeHtml(t.tree, 1, t.root.userName || 'Читатель', rootKey);
        }
      }
      html += '</div>';
    });
    this.listEl.innerHTML = html;

    const restRoots = sorted.length - visible.length;
    this.footEl.innerHTML = restRoots > 0
      ? '<button type="button" class="btn-more" data-cm-more>' + OR.icon('chev-down') + 'Показать ещё ' + OR.num(restRoots) + '\u00A0' + OR.plural(restRoots, BRANCHES) + '</button>'
      : '';
    this.syncSort();
  };

  /* ----- composer (client-only, localStorage ranobe:local-comments) ----- */
  Comments.prototype.composerEl = function () { return this.root.querySelector('[data-cm-compose]'); };

  Comments.prototype.setWholeFlag = function (on) {
    this.wholeSpoiler = !!on;
    const comp = this.composerEl();
    if (!comp) return;
    comp.classList.toggle('is-whole-spoiler', !!on);
    const btn = comp.querySelector('[data-cm-spoiler-toggle]');
    if (btn) { btn.classList.toggle('is-on', !!on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    const flag = comp.querySelector('[data-cm-spoiler-flag]');
    if (flag) flag.hidden = !on;
  };

  Comments.prototype.toggleComposerSpoiler = function () {
    const comp = this.composerEl();
    if (!comp) return;
    const ta = comp.querySelector('.cm-input');
    if (!ta) return;
    const s = ta.selectionStart, e = ta.selectionEnd;
    if (s != null && e != null && e > s) {
      const val = ta.value;
      const sel = val.slice(s, e);
      ta.value = val.slice(0, s) + '||' + sel + '||' + val.slice(e);
      const pos = s + 2 + sel.length + 2;
      ta.focus();
      try { ta.setSelectionRange(pos, pos); } catch (err) { /* ignore */ }
    } else {
      this.setWholeFlag(!this.wholeSpoiler);
      ta.focus();
    }
  };

  Comments.prototype.send = function () {
    const comp = this.composerEl();
    if (!comp || !this.key) return;
    const ta = comp.querySelector('.cm-input');
    if (!ta) return;
    const text = ta.value.trim();
    if (!text) { ta.focus(); return; }
    const it = OR.localComments.add(this.key, { text: text, isSpoiler: this.wholeSpoiler });
    if (!it) return;
    ta.value = '';
    this.setWholeFlag(false);
    this.render();
    ta.focus();
    OR.toast('Комментарий сохранён · хранится в этом браузере');
  };

  Comments.prototype.armDelete = function (btn) {
    if (this._delTimer) clearTimeout(this._delTimer);
    btn.setAttribute('data-confirm', '1');
    btn.classList.add('is-confirm');
    btn.textContent = 'Удалить?';
    this._delTimer = setTimeout(function () {
      if (btn.isConnected) {
        btn.removeAttribute('data-confirm');
        btn.classList.remove('is-confirm');
        btn.textContent = '×';
      }
    }, 2600);
  };

  function toggleSet(set, v) { if (set.has(v)) set.delete(v); else set.add(v); }

  Comments.prototype.onClick = function (e) {
    const isp = e.target.closest('[data-isp-toggle], .c-isp.is-open .c-isp-txt');
    if (isp && this.root.contains(isp)) {
      const chip = isp.closest('.c-isp');
      if (!chip) return;
      const open = chip.classList.toggle('is-open');
      const btn = chip.querySelector('[data-isp-toggle]');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }
    const del = e.target.closest('[data-cm-del]');
    if (del && this.root.contains(del)) {
      if (del.getAttribute('data-confirm') === '1') {
        if (this._delTimer) { clearTimeout(this._delTimer); this._delTimer = null; }
        OR.localComments.remove(this.key, del.getAttribute('data-cm-del'));
        this.render();
        OR.toast('Комментарий удалён');
      } else {
        this.armDelete(del);
      }
      return;
    }
    if (e.target.closest('[data-cm-send]')) { this.send(); return; }
    if (e.target.closest('[data-cm-spoiler-toggle]')) { this.toggleComposerSpoiler(); return; }
    const t = e.target.closest('button');
    if (!t || !this.root.contains(t)) return;
    let changed = false;
    if (t.hasAttribute('data-cm-sort')) {
      const s = t.getAttribute('data-cm-sort');
      if (s !== this.sort) { this.sort = s; this.shown = this.pageSize; changed = true; }
    } else if (t.hasAttribute('data-cm-more')) {
      this.shown += this.pageSize; changed = true;
    } else if (t.hasAttribute('data-cm-open')) {
      toggleSet(this.open, String(t.getAttribute('data-cm-open'))); changed = true;
    } else if (t.hasAttribute('data-cm-spoiler')) {
      this.spoilers.add(String(t.getAttribute('data-cm-spoiler'))); changed = true;
    } else if (t.hasAttribute('data-cm-preview-more')) {
      const key = String(t.getAttribute('data-cm-preview-more'));
      const th = this.threads.find(function (x) { return String(x.root.id) === key; });
      if (th && th.replies.length > 1) {
        const cur = Math.min(Number(this.preview[key]) || 0, th.replies.length - 1);
        this.preview[key] = (cur + 1) % th.replies.length;
        changed = true;
      }
    } else if (t.hasAttribute('data-cm-branch')) {
      toggleSet(this.expanded, String(t.getAttribute('data-cm-branch'))); changed = true;
    } else if (t.hasAttribute('data-cm-node')) {
      toggleSet(this.collapsed, String(t.getAttribute('data-cm-node'))); changed = true;
    }
    if (changed && (this.mode === 'ready' || this.mode === 'empty')) this.render();
  };

  OR.Comments = Comments;
})();
