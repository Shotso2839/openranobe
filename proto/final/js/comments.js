/* OpenRanobe · final prototype — comment threads (book-level & chapter-level), read-only */
(function () {
  'use strict';
  const OR = window.OR;

  function cleanText(t) {
    return String(t == null ? '' : t)
      .replace(/\[emoji[^\]]*\]/gi, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function richHtml(text) {
    const lines = cleanText(text).split('\n');
    const parts = lines.map(function (line) {
      const t = line.trim();
      if (!t) return '';
      if (t.charAt(0) === '>') return '<span class="c-quote">' + OR.esc(t) + '</span>';
      return OR.esc(line);
    });
    return parts.join('<br>');
  }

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
    roots.forEach(function (r) {
      const t = { root: r, replies: [] };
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
      if (!seen.has(it.id)) { seen.add(it.id); threads.push({ root: it, replies: [] }); }
    });
    return threads;
  }

  function ts(it) { const t = Date.parse(it.createdAt); return isNaN(t) ? 0 : t; }

  const CLAMP_LEN = 520;
  const VISIBLE_REPLIES = 3;
  const REPLIES = ['ответ', 'ответа', 'ответов'];
  const BRANCHES = ['ветку', 'ветки', 'веток'];

  function Comments(root, opts) {
    this.root = root;
    this.listEl = root.querySelector('.cm-list');
    this.footEl = root.querySelector('.cm-foot');
    this.totalEl = root.querySelector('.cm-total');
    this.pageSize = (opts && opts.pageSize) || 15;
    this.emptyTitle = (opts && opts.emptyTitle) || 'Пока нет обсуждения';
    this.emptyText = (opts && opts.emptyText) || 'Здесь появятся комментарии читателей.';
    this.items = []; this.total = 0; this.threads = [];
    this.sort = 'new'; this.shown = this.pageSize; this.mode = 'loading';
    this.open = new Set(); this.spoilers = new Set(); this.expanded = new Set();
    const self = this;
    root.addEventListener('click', function (e) { self.onClick(e); });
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
    this.mode = 'empty';
    this.listEl.innerHTML =
      '<div class="cm-empty">' + OR.icon('inbox') + '<b>' + OR.esc(title || this.emptyTitle) + '</b><span>' + OR.esc(text || this.emptyText) + '</span></div>';
    this.footEl.innerHTML = '';
    if (this.totalEl) this.totalEl.textContent = '0 комментариев';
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

  Comments.prototype.itemHtml = function (it, depth) {
    const deleted = !!it.isDeleted;
    const name = deleted ? 'Удалённый комментарий' : (it.userName || 'Читатель');
    const av = deleted
      ? '<span class="av av-del" aria-hidden="true">' + OR.icon('x') + '</span>'
      : OR.avatarHtml(it);
    const score = Number(it.score) || 0;
    let body;
    if (deleted) {
      body = '<div class="c-text is-deleted">Комментарий удалён</div>';
    } else {
      const text = cleanText(it.text);
      const long = text.length > CLAMP_LEN;
      const isOpen = this.open.has(it.id);
      const spoilerOn = !!it.isSpoiler && !this.spoilers.has(it.id);
      if (spoilerOn) {
        body = '<div class="c-spoiler"><span class="c-spoiler-lbl">' + OR.icon('eye') + 'Спойлер</span>' +
          '<span class="c-spoiler-hint">Комментарий скрыт, чтобы не испортить впечатление</span>' +
          '<button type="button" class="c-btn c-btn-sp" data-cm-spoiler="' + it.id + '">Показать спойлер</button></div>';
      } else {
        body = '<div class="c-text' + (long && !isOpen ? ' is-clamped' : '') + '">' + richHtml(text) + '</div>';
        if (long) body += '<button type="button" class="c-btn c-more" data-cm-open="' + it.id + '">' + (isOpen ? 'Свернуть' : 'Читать полностью') + '</button>';
      }
    }
    const cls = 'c-item' + (depth > 0 ? ' is-reply' : '') + (deleted ? ' is-deleted' : '');
    const style = depth > 0 ? ' style="--d:' + depth + '"' : '';
    return '<article class="' + cls + '" data-id="' + it.id + '"' + style + '>' + av +
      '<div class="c-main"><div class="c-head"><span class="c-name">' + OR.esc(name) + '</span>' +
      '<span class="c-date">' + OR.esc(OR.dateRu(it.createdAt)) + '</span>' +
      (score !== 0 && !deleted ? '<span class="c-score' + (score < 0 ? ' is-neg' : '') + '" title="Оценка комментария">' + (score > 0 ? '+' : '') + score + '</span>' : '') +
      '</div><div class="c-body">' + body + '</div></div></article>';
  };

  Comments.prototype.render = function () {
    const self = this;
    const sorted = this.sorted();
    const visible = sorted.slice(0, this.shown);
    const totalLabel = OR.num(this.total) + '\u00A0' + OR.plural(this.total, ['комментарий', 'комментария', 'комментариев']);
    if (this.totalEl) this.totalEl.textContent = totalLabel;

    let html = '';
    visible.forEach(function (t) {
      html += '<div class="c-thread">' + self.itemHtml(t.root, 0);
      const replies = t.replies;
      if (replies.length) {
        const expanded = self.expanded.has(t.root.id);
        const limit = expanded ? replies.length : VISIBLE_REPLIES;
        replies.slice(0, limit).forEach(function (r) { html += self.itemHtml(r.it, Math.min(r.depth, 4)); });
        if (replies.length > limit) {
          const rest = replies.length - limit;
          html += '<button type="button" class="c-btn c-morereplies" data-cm-replies="' + t.root.id + '">Показать ещё ' + rest + '\u00A0' + OR.plural(rest, REPLIES) + OR.icon('chev-down') + '</button>';
        } else if (expanded && replies.length > VISIBLE_REPLIES) {
          html += '<button type="button" class="c-btn c-morereplies" data-cm-replies="' + t.root.id + '">Свернуть ответы' + OR.icon('chev-down', 'rot') + '</button>';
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

  Comments.prototype.onClick = function (e) {
    const t = e.target.closest('button');
    if (!t || !this.root.contains(t)) return;
    let changed = false;
    if (t.hasAttribute('data-cm-sort')) {
      const s = t.getAttribute('data-cm-sort');
      if (s !== this.sort) { this.sort = s; this.shown = this.pageSize; changed = true; }
    } else if (t.hasAttribute('data-cm-more')) {
      this.shown += this.pageSize; changed = true;
    } else if (t.hasAttribute('data-cm-open')) {
      toggleSet(this.open, Number(t.getAttribute('data-cm-open'))); changed = true;
    } else if (t.hasAttribute('data-cm-spoiler')) {
      this.spoilers.add(Number(t.getAttribute('data-cm-spoiler'))); changed = true;
    } else if (t.hasAttribute('data-cm-replies')) {
      toggleSet(this.expanded, Number(t.getAttribute('data-cm-replies'))); changed = true;
    }
    if (changed && this.mode === 'ready') this.render();
  };

  function toggleSet(set, v) { if (set.has(v)) set.delete(v); else set.add(v); }

  OR.Comments = Comments;
})();
