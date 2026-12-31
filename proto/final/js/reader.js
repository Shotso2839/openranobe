/* OpenRanobe · final prototype — reader (Hub/Lib), chapter text, comments, TOC, presets & full customization */
(function () {
  'use strict';
  const OR = window.OR;
  const I = OR.icon, E = OR.esc, NB = OR.NB;
  const Reader = OR.reader = {};

  const THEME_ORDER = ['light', 'sepia', 'dark', 'black'];
  const THEME_LABELS = { light: 'Светлая', sepia: 'Сепия', dark: 'Тёмная', black: 'Чёрная' };
  const PRESET_ORDER = ['hub', 'lib', 'book', 'night'];
  const SAMPLE_1 = 'Причудливый сон, наполненный шёпотом, быстро развеялся. Спящий Чжоу Минжуй почувствовал сильную головную боль, как будто его ударили палкой по голове.';
  const SAMPLE_2 = 'Опомнившись, Чжоу Минжуй попытался встать. Он хотел потереть голову и сесть, но не смог пошевелить ни руками, ни ногами.';

  const PALETTES = {
    hub: {
      /* Live RanobeHub reader palettes (measured on ranobehub.org, batch 4): night #151719/#d9d8d2, light #fbfaf7/#24211f, sepia #efe5cf/#433927, contrast #000/#fff */
      dark: { bg: '#151719', text: '#D9D8D2', head: '#D9D8D2', strong: '#EAE9E4', muted: '#8A8A88', faint: '#6B6B69', line: '#2E2F30', surface: '#1B1D1F', surface2: '#232526', accent: '#FF714C', accentSoft: 'rgba(255,113,76,.15)', star: '#F6C05C', shadow: '0 18px 54px rgba(0,0,0,.5)', badge: 'rgba(28,30,32,.86)' },
      light: { bg: '#FBFAF7', text: '#24211F', head: '#24211F', strong: '#1B1917', muted: '#8B8986', faint: '#A3A19E', line: '#E1E0DD', surface: '#F5F3F1', surface2: '#ECEBE8', accent: '#D4491F', accentSoft: 'rgba(217,73,31,.10)', star: '#C48412', shadow: '0 18px 44px rgba(20,28,45,.14)', badge: 'rgba(36,33,31,.08)' },
      sepia: { bg: '#EFE5CF', text: '#433927', head: '#433927', strong: '#322B1D', muted: '#9A907D', faint: '#B0A692', line: '#DAD0BB', surface: '#EAE0CA', surface2: '#E3D9C3', accent: '#B4491F', accentSoft: 'rgba(180,73,31,.11)', star: '#B07A12', shadow: '0 18px 44px rgba(74,52,24,.18)', badge: 'rgba(67,57,39,.1)' },
      black: { bg: '#000000', text: '#FFFFFF', head: '#FFFFFF', strong: '#FFFFFF', muted: '#999999', faint: '#6E6E6E', line: '#1F1F1F', surface: '#0A0A0A', surface2: '#141414', accent: '#FF805C', accentSoft: 'rgba(255,113,76,.14)', star: '#E2AE4E', shadow: '0 18px 48px rgba(0,0,0,.7)', badge: 'rgba(255,255,255,.12)' }
    },
    lib: {
      dark: { bg: '#141414', text: '#DDDDDD', head: '#FFFFFF', muted: '#8F8F94', faint: '#747479', line: '#2B2E33', surface: '#1B1B1D', surface2: '#232326', accent: '#42A5F5', accentSoft: 'rgba(66,165,245,.14)', star: '#F6C05C', shadow: '0 18px 48px rgba(0,0,0,.45)', badge: 'rgba(0,0,0,.72)' },
      light: { bg: '#F7F6F2', text: '#25282D', head: '#111418', muted: '#6C727B', faint: '#8C8F96', line: '#DDDBD4', surface: '#FFFFFF', surface2: '#EFEEE9', accent: '#1565C0', accentSoft: 'rgba(21,101,192,.12)', star: '#C58A12', shadow: '0 18px 44px rgba(20,30,45,.18)', badge: 'rgba(11,13,16,.62)' },
      sepia: { bg: '#F4E8D0', text: '#3B2F21', head: '#2A2116', muted: '#7A6954', faint: '#93836E', line: '#D9C9A9', surface: '#FBF3E2', surface2: '#EADCC2', accent: '#1565C0', accentSoft: 'rgba(21,101,192,.12)', star: '#B07A12', shadow: '0 18px 44px rgba(74,52,24,.2)', badge: 'rgba(46,34,20,.6)' },
      black: { bg: '#000000', text: '#C9C9C9', head: '#FFFFFF', muted: '#7E7E82', faint: '#626267', line: '#202023', surface: '#0E0E0F', surface2: '#171719', accent: '#42A5F5', accentSoft: 'rgba(66,165,245,.14)', star: '#E2AE4E', shadow: '0 18px 48px rgba(0,0,0,.7)', badge: 'rgba(0,0,0,.7)' }
    }
  };

  let readerEl = null;
  let cur = null;
  let settings = null;
  let overlays = null;
  let overlayMode = null;

  function currentSkin() { return (OR.ui && OR.ui.skin === 'lib') ? 'lib' : 'hub'; }
  function chaptersWord(n) { return OR.plural(n, ['глава', 'главы', 'глав']); }

  /* ============================================================ palettes & CSS variables */

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ''));
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [21, 23, 27];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join('').toUpperCase();
  }
  function mixHex(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }
  function luminance(hex) { const c = hexToRgb(hex); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
  function rgba(hex, alpha) { const c = hexToRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')'; }

  function customPalette(bg, fg, sk) {
    bg = /^#[0-9a-f]{6}$/i.test(bg || '') ? bg : '#15171B';
    fg = /^#[0-9a-f]{6}$/i.test(fg || '') ? fg : '#E6E8EC';
    const light = luminance(bg) > 0.46;
    const head = mixHex(fg, light ? '#000000' : '#FFFFFF', light ? 0.48 : 0.55);
    const accent = sk === 'lib' ? (light ? '#1565C0' : '#42A5F5') : (light ? '#C2410C' : '#FF805C');
    return {
      bg: bg, text: fg, head: head, muted: mixHex(fg, bg, 0.42), faint: mixHex(fg, bg, 0.58),
      line: mixHex(fg, bg, 0.82), surface: mixHex(fg, bg, 0.93), surface2: mixHex(fg, bg, 0.87),
      accent: accent, accentSoft: rgba(accent, 0.15), star: light ? '#B37A12' : '#F6C05C',
      shadow: light ? '0 18px 44px rgba(20,30,45,.16)' : '0 18px 48px rgba(0,0,0,.5)',
      badge: light ? 'rgba(11,13,16,.62)' : 'rgba(0,0,0,.72)'
    };
  }

  function computeVars(s, sk) {
    const p = s.theme === 'custom' ? customPalette(s.customBg, s.customText, sk) : ((PALETTES[sk] && PALETTES[sk][s.theme]) || PALETTES[sk].dark);
    const font = OR.settings.fontById(s.font);
    return {
      '--r-bg': p.bg, '--r-text': p.text, '--r-head': p.head, '--r-strong': p.strong || p.head,
      '--r-muted': p.muted, '--r-faint': p.faint, '--r-line': p.line, '--r-border': p.line,
      '--r-surface': p.surface, '--r-surface-2': p.surface2, '--r-accent': p.accent,
      '--r-accent-soft': p.accentSoft, '--r-star': p.star, '--r-shadow': p.shadow, '--r-badge': p.badge,
      '--r-fs': s.fontSize + 'px', '--r-lh': String(s.lineHeight), '--r-w': s.width + 'px',
      '--r-align': s.align, '--r-indent': s.indent ? (s.indentSize + 'em') : '0em',
      '--r-indent-size': s.indentSize + 'em', '--r-para': s.paraSpacing + 'em',
      '--r-ls': s.letterSpacing + 'em', '--r-weight': String(s.weight),
      '--r-hyphens': s.hyphens ? 'auto' : 'manual', '--r-font-family': font.css, '--r-font-id': font.id
    };
  }

  function applySettingsToDom(s) {
    if (!s) return;
    const sk = currentSkin();
    const vars = computeVars(s, sk);
    const root = document.documentElement;
    [root, readerEl].forEach(function (el) {
      if (!el) return;
      Object.keys(vars).forEach(function (k) { el.style.setProperty(k, vars[k]); });
    });
    root.setAttribute('data-reader-theme', s.theme);
    root.setAttribute('data-rtheme', s.theme);
    if (readerEl) {
      readerEl.setAttribute('data-rtheme', s.theme);
      readerEl.setAttribute('data-rfont', s.font);
      readerEl.setAttribute('data-ralign', s.align);
      readerEl.setAttribute('data-rindent', s.indent ? 'on' : 'off');
      readerEl.setAttribute('data-dropcap', s.dropcap ? 'on' : 'off');
    }
  }
  Reader.getSettings = function () { return settings ? Object.assign({}, settings) : null; };

  Reader.syncSkinDefault = function (newSkin) {
    if (OR.settings.hasSaved()) return;
    settings = OR.settings.load(newSkin === 'lib' ? 'lib' : 'hub');
    applySettingsToDom(settings);
  };

  /* ============================================================ overlays */

  let closingOverlay = false;
  function setOverlay(html, mode) {
    if (!overlays) overlays = document.getElementById('overlays');
    if (overlayMode || closingOverlay) closeOverlay(true);
    overlays.innerHTML = html;
    overlayMode = mode;
    closingOverlay = false;
    document.documentElement.classList.add('no-scroll');
    const dlg = overlays.querySelector('[role="dialog"]');
    if (dlg) { try { dlg.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
  }
  /* immediate=true: clear right away (route change / replacing); otherwise play the exit animation first. */
  function closeOverlay(immediate) {
    if (!overlays) return;
    const root = overlays.firstElementChild;
    if (!root || !overlayMode) {
      if (immediate) { overlays.innerHTML = ''; overlayMode = null; closingOverlay = false; document.documentElement.classList.remove('no-scroll'); }
      return;
    }
    overlayMode = null;
    if (immediate || OR.reducedMotion()) {
      overlays.innerHTML = ''; closingOverlay = false;
      document.documentElement.classList.remove('no-scroll');
      return;
    }
    closingOverlay = true;
    OR.animateOut(root, function () {
      overlays.innerHTML = '';
      closingOverlay = false;
      document.documentElement.classList.remove('no-scroll');
    }, 250);
  }
  function closeHubDrawer() { closeOverlay(); }

  function openLightbox(src, alt) {
    if (!src) return;
    setOverlay('<div class="lb" role="dialog" aria-modal="true" aria-label="Просмотр иллюстрации" tabindex="-1">' +
      '<button class="lb-x" type="button" data-act="close-overlay" aria-label="Закрыть">' + I('x') + '</button>' +
      '<img src="' + E(src) + '" alt="' + E(alt || 'Иллюстрация из главы') + '"></div>', 'lightbox');
  }

  /* ============================================================ TOC overlays */

  function tocPositionOpts() {
    const book = cur.book, pos = cur.pos, item = cur.item;
    let inVol = 0;
    for (let i = 0; i < pos; i++) if (cur.idx.flat[i].vol === item.vol) inVol++;
    const vi = Math.max(0, (book.volumes || []).indexOf(item.vol));
    return { volIndex: vi, shown: Math.max(60, Math.min(200, inVol + 24)) };
  }
  function scrollTocToCurrent() {
    if (!overlays) return;
    const list = overlays.querySelector('.toc-list');
    const row = list && list.querySelector('.toc-row.is-current');
    if (list && row) list.scrollTop = Math.max(0, row.offsetTop - list.clientHeight / 2 + row.offsetHeight / 2);
  }

  function openHubToc() {
    if (!cur) return;
    const book = cur.book, total = cur.total, pos = cur.pos;
    OR.toc.reset(book, tocPositionOpts());
    const html = '<div class="drawer-wrap"><div class="drawer-bg" data-act="close-overlay"></div>' +
      '<aside class="drawer drawer-left toc-drawer" role="dialog" aria-modal="true" aria-label="Оглавление" tabindex="-1">' +
        '<div class="drawer-head"><div class="drawer-head-txt"><div class="drawer-eyebrow">Оглавление</div><h2 class="drawer-title drawer-title-sm">' + E(book.title) + '</h2></div>' +
          '<button class="icon-btn" type="button" data-act="close-overlay" aria-label="Закрыть оглавление">' + I('x') + '</button></div>' +
        '<div class="toc-drawer-bar">' +
          '<div class="inp"><span class="inp-ic">' + I('search') + '</span><input type="search" data-toc-search placeholder="Поиск по ' + OR.num(total) + ' главам" autocomplete="off" aria-label="Поиск по главам"><button type="button" class="inp-clear" data-toc-clear tabindex="-1" aria-label="Очистить">' + I('x') + '</button></div>' +
          '<button type="button" class="btn btn-secondary btn-sm toc-order" data-toc="order" data-toc-order title="Порядок глав">' + I('sort') + '<span data-toc-order-label>Сначала старые</span></button>' +
        '</div>' +
        '<div class="toc-cur">' + I('book') + '<span>Сейчас открыта <b>глава ' + OR.num(pos + 1) + '</b> из ' + OR.num(total) + '</span></div>' +
        '<div class="drawer-body toc-list toc--compact" data-book="' + book.id + '"></div>' +
      '</aside></div>';
    setOverlay(html, 'drawer');
    OR.toc.refresh();
    scrollTocToCurrent();
  }

  function openLibToc() {
    if (!cur) return;
    const book = cur.book, total = cur.total, item = cur.item;
    OR.toc.reset(book, tocPositionOpts());
    const html = '<div class="overlay" id="ovToc"><div class="overlay-backdrop" data-act="close-overlay"></div>' +
      '<div class="toc-modal" role="dialog" aria-modal="true" aria-labelledby="tocModalTitle" tabindex="-1">' +
        '<header class="toc-modal-head"><div><h2 id="tocModalTitle">Оглавление</h2><p>' + E(book.title) + ' · ' + OR.num(total) + ' ' + chaptersWord(total) + '</p></div>' +
          '<button class="icon-btn" type="button" data-act="close-overlay" aria-label="Закрыть оглавление">' + I('x') + '</button></header>' +
        '<div class="toc-modal-tools">' +
          '<div class="inp"><span class="inp-ic">' + I('search') + '</span><input type="search" data-toc-search placeholder="Поиск по главам или номеру…" autocomplete="off" aria-label="Поиск по главам"><button type="button" class="inp-clear" data-toc-clear tabindex="-1" aria-label="Очистить">' + I('x') + '</button></div>' +
          '<span class="toc-pos">Сейчас: Том ' + E(item.vol.number) + ' · Глава ' + E(OR.chapNum(cur.ch)) + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm toc-order" data-toc="order" data-toc-order title="Порядок глав">' + I('sort') + '<span data-toc-order-label>Сначала старые</span></button>' +
        '</div>' +
        '<div class="toc-scroll toc-list toc--compact" data-book="' + book.id + '"></div>' +
      '</div></div>';
    setOverlay(html, 'overlay');
    OR.toc.refresh();
    scrollTocToCurrent();
  }

  /* ============================================================ settings UI */

  function trimNum(v, max) {
    let s = Number(v).toFixed(max);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s.replace('.', ',');
  }
  function fmtOut(key, v) {
    if (key === 'fontSize') return v + ' px';
    if (key === 'lineHeight') return trimNum(v, 2);
    if (key === 'width') return v + ' px';
    if (key === 'paraSpacing') return trimNum(v, 2) + ' em';
    if (key === 'indentSize') return trimNum(v, 1) + ' em';
    if (key === 'letterSpacing') return trimNum(v, 3) + ' em';
    return String(v);
  }
  function rangePct(input) { return ((Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min))) * 100; }
  function fillRange(input) { input.style.setProperty('--p', Math.max(0, Math.min(100, rangePct(input))).toFixed(1) + '%'); }

  function stepperBtn(key, dir) {
    return '<button type="button" class="s-step" data-step="' + key + '" data-dir="' + dir + '" aria-label="' + (dir < 0 ? 'Уменьшить' : 'Увеличить') + '">' + (dir < 0 ? '−' : '+') + '</button>';
  }
  function rangeField(key, label, min, max, step, opts) {
    opts = opts || {};
    const v = settings[key];
    const pct = ((v - min) / (max - min)) * 100;
    return '<div class="s-field">' +
      '<div class="s-line"><label class="s-label" for="s-rng-' + key + '">' + E(label) + '</label><output class="s-out" data-out="' + key + '" for="s-rng-' + key + '">' + fmtOut(key, v) + '</output></div>' +
      '<div class="s-range-row">' + (opts.stepper ? stepperBtn(key, -1) : '') +
        '<input class="s-range" id="s-rng-' + key + '" type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '" data-rng="' + key + '" aria-label="' + E(label) + '" style="--p:' + pct.toFixed(1) + '%">' +
        (opts.stepper ? stepperBtn(key, 1) : '') + '</div>' +
      (opts.scale ? '<div class="s-range-scale"><span>' + E(opts.scale[0]) + '</span><span>' + E(opts.scale[1]) + '</span></div>' : '') +
    '</div>';
  }
  function toggleButton(key, on) {
    return '<button type="button" class="s-switch' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-toggle="' + key + '"><i></i></button>';
  }
  function toggleRow(key, label, hint) {
    return '<div class="s-toggle-row"><div class="s-toggle-txt"><div class="s-sublabel">' + E(label) + '</div><div class="s-hint">' + E(hint) + '</div></div>' + toggleButton(key, !!settings[key]) + '</div>';
  }

  function presetsHtml() {
    return '<div class="s-presets">' +
      '<div class="s-line"><span class="s-label">Пресеты</span><span class="s-preset-note">применяются сразу</span></div>' +
      '<div class="preset-chips" role="group" aria-label="Пресеты чтения">' +
        PRESET_ORDER.map(function (id) {
          const p = OR.PRESETS[id];
          return '<button type="button" class="preset-chip' + (settings.preset === id ? ' is-on' : '') + '" data-preset="' + id + '" aria-pressed="' + (settings.preset === id) + '" title="' + E(p.desc) + '">' + E(p.label) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="preset-desc" data-preset-desc></div>' +
    '</div>';
  }

  function previewHtml(layout) {
    const wpc = Math.round(58 + ((settings.width - 560) / (1200 - 560)) * 42);
    return '<div class="s-preview-wrap">' +
      '<div class="s-preview s-preview--' + layout + '">' +
        '<div class="sp-inner" data-preview-inner data-dropcap="' + (settings.dropcap ? 'on' : 'off') + '" style="width:' + wpc + '%">' +
          '<div class="sp-meta">Предпросмотр · фрагмент главы</div>' +
          '<p>' + SAMPLE_1 + '</p><p>' + SAMPLE_2 + '</p>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function textSectionHtml() {
    const sk = currentSkin();
    const fontBtns = OR.READER_FONTS.map(function (f) {
      return '<button type="button" class="f-opt' + (settings.font === f.id ? ' is-on' : '') + '" data-set-font="' + f.id + '" style="font-family:' + f.css.replace(/"/g, '&quot;') + '" aria-pressed="' + (settings.font === f.id) + '">' +
        '<span class="f-aa">Aa</span><span class="f-name">' + E(f.label) + '</span></button>';
    }).join('');
    return '<div class="s-group-title">Шрифт и текст</div>' +
      '<div class="s-field">' +
        '<div class="s-line"><span class="s-label">Шрифт</span><span class="s-out" data-out="font">' + E(OR.settings.fontById(settings.font).label) + '</span></div>' +
        '<div class="font-grid" role="group" aria-label="Шрифт">' + fontBtns + '</div>' +
      '</div>' +
      rangeField('fontSize', 'Размер текста', 14, 28, 1, { stepper: true }) +
      rangeField('lineHeight', 'Межстрочный интервал', 1.3, 2.3, 0.05) +
      rangeField('paraSpacing', 'Отступ между абзацами', 0, 2, 0.05) +
      toggleRow('indent', 'Красная строка', 'Отступ в начале каждого абзаца') +
      rangeField('indentSize', 'Размер красной строки', 0.8, 3, 0.1) +
      '<div class="s-field">' +
        '<div class="s-line"><span class="s-label">Выравнивание</span></div>' +
        '<div class="s-seg" role="group" aria-label="Выравнивание текста">' +
          '<button type="button" class="s-seg-btn' + (settings.align === 'left' ? ' is-on' : '') + '" data-set-align="left" aria-pressed="' + (settings.align === 'left') + '">По левому краю</button>' +
          '<button type="button" class="s-seg-btn' + (settings.align === 'justify' ? ' is-on' : '') + '" data-set-align="justify" aria-pressed="' + (settings.align === 'justify') + '">По ширине</button>' +
        '</div>' +
      '</div>' +
      rangeField('letterSpacing', 'Межбуквенный интервал', -0.02, 0.05, 0.001) +
      '<div class="s-field">' +
        '<div class="s-line"><span class="s-label">Насыщенность шрифта</span><span class="s-preset-note">вес</span></div>' +
        '<div class="s-seg s-seg-3" role="group" aria-label="Насыщенность шрифта">' +
          [400, 500, 600].map(function (w) {
            return '<button type="button" class="s-seg-btn' + (Number(settings.weight) === w ? ' is-on' : '') + '" data-set-weight="' + w + '" aria-pressed="' + (Number(settings.weight) === w) + '" style="font-weight:' + w + '">' + w + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      toggleRow('hyphens', 'Переносы слов', 'Автоматическая расстановка переносов (hyphens)') +
      toggleRow('dropcap', 'Буквица', 'Увеличенная первая буква первого абзаца') +
      (sk === 'lib' ? '' : '');
  }

  function pageSectionHtml() {
    const sk = currentSkin();
    const themeBtns = THEME_ORDER.map(function (id) {
      const pv = PALETTES[sk][id];
      return '<button type="button" class="s-theme' + (settings.theme === id ? ' is-on' : '') + '" data-set-theme="' + id + '" aria-pressed="' + (settings.theme === id) + '">' +
        '<span class="s-theme-prev" style="background:' + pv.bg + ';color:' + pv.text + ';border-color:' + pv.line + '">Aa</span>' +
        '<span class="s-theme-name">' + THEME_LABELS[id] + '</span>' +
      '</button>';
    }).join('');
    return '<div class="s-group-title">Тема и страница</div>' +
      '<div class="s-field">' +
        '<div class="s-line"><span class="s-label">Тема читалки</span><span class="s-out" data-out="theme">' + E(OR.READER_THEME_LABELS[settings.theme] || '') + '</span></div>' +
        '<div class="s-themes" role="group" aria-label="Тема читалки">' + themeBtns + '</div>' +
        '<div class="s-colors' + (settings.theme === 'custom' ? ' is-on' : '') + '">' +
          '<label class="s-color"><span class="s-color-lbl">Свой фон</span><span class="s-color-ctl"><input type="color" data-color="customBg" value="' + E(settings.customBg.toLowerCase()) + '" aria-label="Свой цвет фона"><i data-color-out="customBg">' + E(settings.customBg) + '</i></span></label>' +
          '<label class="s-color"><span class="s-color-lbl">Свой текст</span><span class="s-color-ctl"><input type="color" data-color="customText" value="' + E(settings.customText.toLowerCase()) + '" aria-label="Свой цвет текста"><i data-color-out="customText">' + E(settings.customText) + '</i></span></label>' +
        '</div>' +
        '<div class="s-hint">Выберите один из четырёх цветовых пресетов или поменяйте свои цвета — тема переключится на «Свои цвета».</div>' +
      '</div>' +
      rangeField('width', 'Ширина колонки текста', 560, 1200, 10, { scale: ['560 px', '1200 px'] }) +
      '<div class="s-hint s-hint-soft">' + I('info') + '<span>Ширина применяется к колонке читалки на широких экранах; на узких экранах текст занимает доступную ширину. Прогресс и настройки хранятся только в этом браузере.</span></div>';
  }

  function settingsPanelHtml(layout) {
    return '<div class="s-panel">' +
      presetsHtml() +
      previewHtml(layout) +
      '<div class="s-sec" data-sec="text">' + textSectionHtml() + '</div>' +
      '<div class="s-sec" data-sec="page">' + pageSectionHtml() + '</div>' +
      (layout === 'hub'
        ? '<div class="s-foot"><button type="button" class="btn btn-secondary btn-sm" data-act="reset-preset">' + I('reset') + 'Сбросить к пресету</button><span class="s-saved">' + I('check') + 'Сохраняется в браузере</span></div>'
        : '') +
    '</div>';
  }

  function openHubSettings() {
    const html = '<div class="drawer-wrap"><div class="drawer-bg" data-act="close-overlay"></div>' +
      '<aside class="drawer drawer-right set-drawer" role="dialog" aria-modal="true" aria-label="Настройки чтения" tabindex="-1">' +
        '<div class="drawer-head">' +
          '<div class="drawer-head-txt"><div class="drawer-eyebrow">Читалка</div><h2 class="drawer-title">Настройки чтения</h2></div>' +
          '<button class="icon-btn" type="button" data-act="close-overlay" aria-label="Закрыть настройки">' + I('x') + '</button>' +
        '</div>' +
        '<div class="drawer-body set-body">' + settingsPanelHtml('hub') + '</div>' +
      '</aside></div>';
    setOverlay(html, 'drawer');
    refreshSettingsUI();
  }

  function openLibSettings() {
    const html = '<div class="overlay ov-settings" id="ovSettings"><div class="overlay-backdrop" data-act="close-overlay"></div>' +
      '<div class="settings-modal" id="settingsModal" role="dialog" aria-modal="true" aria-labelledby="setTitle" tabindex="-1">' +
        '<div class="set-side">' +
          '<h2 id="setTitle">Настройки чтения</h2>' +
          '<div class="set-nav" role="tablist" aria-label="Разделы настроек">' +
            '<button type="button" class="set-nav-btn is-active" role="tab" data-settings-section="text" aria-selected="true">' + I('text') + '<span>Текст</span></button>' +
            '<button type="button" class="set-nav-btn" role="tab" data-settings-section="page" aria-selected="false" tabindex="-1">' + I('page') + '<span>Тема и страница</span></button>' +
          '</div>' +
          '<p class="set-side-note">Изменения применяются сразу и сохраняются в этом браузере. Клавиша Esc закрывает окно.</p>' +
        '</div>' +
        '<div class="set-main">' +
          '<div class="set-main-head"><h3 id="setSectionTitle">Текст</h3><button class="icon-btn set-close" type="button" data-act="close-overlay" aria-label="Закрыть настройки" title="Закрыть">' + I('x') + '</button></div>' +
          settingsPanelHtml('lib') +
          '<div class="set-foot">' +
            '<button type="button" class="btn btn-ghost" data-act="reset-preset">' + I('reset') + 'Сбросить к пресету</button>' +
            '<span class="set-saved">' + I('check') + 'Сохраняется в браузере</span>' +
            '<button type="button" class="btn btn-primary" data-act="close-overlay">Готово</button>' +
          '</div>' +
        '</div>' +
      '</div></div>';
    setOverlay(html, 'overlay');
    refreshSettingsUI();
    setLibSection('text');
  }

  function setLibSection(section) {
    if (!overlays) return;
    const modal = overlays.querySelector('.settings-modal');
    if (!modal) return;
    if (section !== 'page') section = 'text';
    modal.querySelectorAll('[data-settings-section]').forEach(function (b) {
      const on = b.getAttribute('data-settings-section') === section;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    modal.querySelectorAll('.s-sec[data-sec]').forEach(function (sec) { sec.hidden = sec.getAttribute('data-sec') !== section; });
    const t = modal.querySelector('#setSectionTitle');
    if (t) t.textContent = section === 'page' ? 'Тема и страница' : 'Текст';
    const main = modal.querySelector('.set-main');
    if (main) main.scrollTop = 0;
  }

  function refreshSettingsUI() {
    if (!overlays) return;
    const scope = overlays.querySelector('.set-drawer, .settings-modal');
    if (!scope) return;
    const s = settings;

    scope.querySelectorAll('[data-preset]').forEach(function (b) {
      const on = b.getAttribute('data-preset') === s.preset;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const desc = scope.querySelector('[data-preset-desc]');
    if (desc) {
      if (s.preset !== 'custom' && OR.PRESETS[s.preset]) desc.textContent = OR.PRESETS[s.preset].desc;
      else desc.textContent = 'Свои настройки · сброс вернёт пресет «' + OR.PRESETS[s.basePreset || 'hub'].label + '»';
    }
    scope.querySelectorAll('[data-set-theme]').forEach(function (b) {
      const on = b.getAttribute('data-set-theme') === s.theme;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const outTheme = scope.querySelector('[data-out="theme"]');
    if (outTheme) outTheme.textContent = OR.READER_THEME_LABELS[s.theme] || '';
    const colors = scope.querySelector('.s-colors');
    if (colors) colors.classList.toggle('is-on', s.theme === 'custom');
    scope.querySelectorAll('[data-color]').forEach(function (inp) {
      const k = inp.getAttribute('data-color');
      inp.value = String(s[k]).toLowerCase();
      const o = scope.querySelector('[data-color-out="' + k + '"]');
      if (o) o.textContent = s[k];
    });
    scope.querySelectorAll('[data-set-font]').forEach(function (b) {
      const on = b.getAttribute('data-set-font') === s.font;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const outFont = scope.querySelector('[data-out="font"]');
    if (outFont) outFont.textContent = OR.settings.fontById(s.font).label;
    scope.querySelectorAll('[data-set-align]').forEach(function (b) {
      const on = b.getAttribute('data-set-align') === s.align;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    scope.querySelectorAll('[data-set-weight]').forEach(function (b) {
      const on = Number(b.getAttribute('data-set-weight')) === Number(s.weight);
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    scope.querySelectorAll('[data-toggle]').forEach(function (b) {
      const k = b.getAttribute('data-toggle');
      const on = !!s[k];
      b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    scope.querySelectorAll('[data-rng]').forEach(function (inp) {
      const k = inp.getAttribute('data-rng');
      if (document.activeElement !== inp || Number(inp.value) !== Number(s[k])) inp.value = s[k];
      inp.style.setProperty('--p', (((Number(s[k]) - Number(inp.min)) / (Number(inp.max) - Number(inp.min))) * 100).toFixed(1) + '%');
      const out = scope.querySelector('[data-out="' + k + '"]');
      if (out) out.textContent = fmtOut(k, s[k]);
    });
    const prev = scope.querySelector('[data-preview-inner]');
    if (prev) {
      const wpc = Math.round(58 + ((s.width - 560) / (1200 - 560)) * 42);
      prev.style.width = wpc + '%';
      prev.setAttribute('data-dropcap', s.dropcap ? 'on' : 'off');
    }
    const target = OR.PRESETS[s.basePreset] ? s.basePreset : (currentSkin() === 'lib' ? 'lib' : 'hub');
    scope.querySelectorAll('[data-act="reset-preset"]').forEach(function (b) {
      b.title = 'Вернуть пресет «' + OR.PRESETS[target].label + '»';
    });
  }

  function saveCurrent() { OR.settings.save(settings); }

  function commit(patch, opts) {
    opts = opts || {};
    Object.assign(settings, patch);
    const norm = OR.settings.normalize(settings);
    Object.keys(norm).forEach(function (k) { settings[k] = norm[k]; });
    const m = OR.settings.matchPreset(settings);
    settings.preset = m || 'custom';
    if (PRESET_ORDER.indexOf(settings.basePreset) < 0) settings.basePreset = currentSkin() === 'lib' ? 'lib' : 'hub';
    saveCurrent();
    applySettingsToDom(settings);
    refreshSettingsUI();
  }

  function applyPreset(id) {
    if (PRESET_ORDER.indexOf(id) < 0) id = currentSkin() === 'lib' ? 'lib' : 'hub';
    settings = OR.settings.presetState(id);
    saveCurrent();
    applySettingsToDom(settings);
    refreshSettingsUI();
  }
  function resetToPreset() {
    let target = PRESET_ORDER.indexOf(settings.basePreset) >= 0 ? settings.basePreset : (currentSkin() === 'lib' ? 'lib' : 'hub');
    applyPreset(target);
  }

  function onOverlayClick(e) {
    if (!overlays || !overlays.contains(e.target)) return;
    if (e.target.closest('[data-act="close-overlay"]')) { closeOverlay(); return; }
    if (e.target.closest('.lb')) { closeOverlay(); return; }
    const chip = e.target.closest('[data-preset]');
    if (chip) { applyPreset(chip.getAttribute('data-preset')); return; }
    const th = e.target.closest('[data-set-theme]');
    if (th) { commit({ theme: th.getAttribute('data-set-theme') }); return; }
    const ft = e.target.closest('[data-set-font]');
    if (ft) { commit({ font: ft.getAttribute('data-set-font') }); return; }
    const al = e.target.closest('[data-set-align]');
    if (al) { commit({ align: al.getAttribute('data-set-align') }); return; }
    const wt = e.target.closest('[data-set-weight]');
    if (wt) { commit({ weight: Number(wt.getAttribute('data-set-weight')) }); return; }
    const tg = e.target.closest('[data-toggle]');
    if (tg) { const k = tg.getAttribute('data-toggle'); commit((function () { const o = {}; o[k] = !settings[k]; return o; })()); return; }
    const st = e.target.closest('[data-step]');
    if (st) { const k = st.getAttribute('data-step'), d = Number(st.getAttribute('data-dir')) || 1; const o = {}; o[k] = Number(settings[k]) + d; commit(o); return; }
    if (e.target.closest('[data-act="reset-preset"]')) { resetToPreset(); return; }
    const sec = e.target.closest('[data-settings-section]');
    if (sec) { setLibSection(sec.getAttribute('data-settings-section')); return; }
  }
  function onOverlayInput(e) {
    if (!overlays || !overlays.contains(e.target)) return;
    const r = e.target.closest('[data-rng]');
    if (r) {
      const k = r.getAttribute('data-rng');
      const o = {}; o[k] = Number(r.value);
      commit(o);
      return;
    }
    const cl = e.target.closest('[data-color]');
    if (cl) {
      const k = cl.getAttribute('data-color');
      const o = { theme: 'custom' }; o[k] = cl.value;
      commit(o);
    }
  }
  function onOverlayKeydown(e) {
    const nav = e.target.closest && e.target.closest('.set-nav-btn');
    if (!nav) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const btns = Array.prototype.slice.call(overlays.querySelectorAll('.set-nav-btn'));
    const i = btns.indexOf(nav);
    const nx = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? (i + 1) % btns.length : (i - 1 + btns.length) % btns.length;
    btns[nx].focus();
    setLibSection(btns[nx].getAttribute('data-settings-section'));
  }

  /* ============================================================ chapter comments */

  function chapterCommentsBlockHtml(sortEnabled, key) {
    return '<div class="cm-top">' +
        '<div class="cm-titlewrap"><h2 class="cm-h">Комментарии к главе</h2><span class="cm-total"></span></div>' +
        '<div class="seg" role="group" aria-label="Сортировка комментариев"' + (sortEnabled ? '' : ' hidden') + '>' +
          '<button type="button" class="seg-btn is-on" data-cm-sort="new">Новые</button>' +
          '<button type="button" class="seg-btn" data-cm-sort="top">Популярные</button>' +
        '</div>' +
      '</div>' +
      (key ? OR.composerHtml(key) : '') +
      '<div class="cm-list"></div>' +
      '<div class="cm-foot"></div>' +
      '<div class="cm-note">' + I('lock') + 'Комментарии из архива · ваши комментарии хранятся только в этом браузере</div>';
  }

  function fillChapterComments(root, pageSize) {
    if (!root || !cur) return null;
    const key = 'chapter:' + cur.ch.id;
    root.setAttribute('data-cm-key', key);
    const block = new OR.Comments(root, {
      pageSize: pageSize,
      composerKey: key,
      emptyTitle: 'Пока нет обсуждения',
      emptyText: 'К этой главе ещё никто не оставил комментариев. Ваш комментарий станет первым — он сохранится в этом браузере.'
    });
    if (!cur.hasCmFile) { block.setEmpty(); return block; }
    block.setLoading();
    OR.loadChapterComments(cur.book.id, cur.ch.id).then(function (data) {
      if (!root.isConnected) return;
      if (!data || !Array.isArray(data.items)) { block.setEmpty(); return; }
      block.setData(data.items, data.total);
    });
    return block;
  }

  function openLibCommentsDrawer() {
    if (!cur) return;
    const html = '<div class="overlay ov-drawer" id="ovComments"><div class="overlay-backdrop" data-act="close-overlay"></div>' +
      '<aside class="comments-drawer" role="dialog" aria-modal="true" aria-labelledby="drawerTitle" tabindex="-1">' +
        '<header class="drawer-head">' +
          '<button class="icon-btn" type="button" data-act="close-overlay" aria-label="Вернуться к тексту" title="Вернуться к тексту">' + I('arrow-left') + '</button>' +
          '<div class="drawer-title"><h2 id="drawerTitle">Комментарии к главе</h2><p>' + E(libSubTitle()) + '</p></div>' +
          '<button class="icon-btn" type="button" data-act="close-overlay" aria-label="Закрыть панель комментариев" title="Закрыть">' + I('x') + '</button>' +
        '</header>' +
        '<div class="drawer-body" id="drawerBody"><div class="cm cm--drawer" data-cm-block data-cm-key="chapter:' + cur.ch.id + '">' + chapterCommentsBlockHtml(cur.cmCount > 0, 'chapter:' + cur.ch.id) + '</div></div>' +
      '</aside></div>';
    setOverlay(html, 'overlay');
    const root = overlays.querySelector('.cm--drawer');
    fillChapterComments(root, 15);
  }

  /* ============================================================ chapter helpers */

  function prepareHtml(raw) {
    let h = OR.cleanJunk(String(raw || ''));
    h = h.replace(/(src|href)=["']\/data\//g, '$1="../data/');
    h = h.replace(/<img\s/gi, '<img loading="lazy" decoding="async" ');
    h = h.replace(/<script[\s\S]*?<\/script>/gi, '');
    /* Scene-break paragraphs (***, ---, ———): centre them like RanobeHub. */
    h = h.replace(/<p(\s[^>]*)?>([\s\S]*?)<\/p>/gi, function (m, attrs, inner) {
      const txt = String(inner).replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;/gi, ' ').trim();
      if (txt.length < 3 || !/^[\s*—–-]{3,}$/.test(txt)) return m;
      if (/\sclass\s*=/i.test(attrs || '')) return '<p' + attrs.replace(/(\sclass\s*=\s*["'])([^"']*)/i, '$1$2 r-sep') + '>' + inner + '</p>';
      return '<p class="r-sep"' + (attrs || '') + '>' + inner + '</p>';
    });
    return h;
  }

  /* Auto-hide of the floating reader bar: down past 64px hides, scrolling up shows, near top always visible. */
  let autoHideCleanup = null;
  function setupAutoHide(root) {
    if (autoHideCleanup) { autoHideCleanup(); autoHideCleanup = null; }
    const bar = root && root.querySelector('[data-rtop]');
    if (!bar) return;
    let lastY = window.scrollY || window.pageYOffset || 0;
    let ticking = false, hidden = false;
    function setHidden(h) {
      if (hidden === h) return;
      hidden = h;
      bar.classList.toggle('is-hidden', h);
    }
    function update() {
      ticking = false;
      const y = window.scrollY || window.pageYOffset || 0;
      if (y < 40) setHidden(false);
      else {
        const dy = y - lastY;
        if (dy > 4) setHidden(true);
        else if (dy < -4) setHidden(false);
      }
      lastY = y;
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }
    setHidden(false);
    window.addEventListener('scroll', onScroll, { passive: true });
    autoHideCleanup = function () {
      window.removeEventListener('scroll', onScroll);
      bar.classList.remove('is-hidden');
    };
  }

  /* Mobile Lib bottom panel: live scroll progress ("N% главы") inside .rb-scrub. */
  let mobileProgCleanup = null;
  function setupMobileProgress(root) {
    if (mobileProgCleanup) { mobileProgCleanup(); mobileProgCleanup = null; }
    const bar = root && root.querySelector('.reader-bottom');
    if (!bar) return;
    const fill = bar.querySelector('[data-rb-fill]');
    const thumb = bar.querySelector('[data-rb-thumb]');
    const pct = bar.querySelector('[data-rb-pct]');
    let ticking = false;
    function update() {
      ticking = false;
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const v = max > 0 ? Math.min(100, Math.max(0, (window.scrollY || 0) / max * 100)) : 100;
      if (fill) fill.style.width = v.toFixed(1) + '%';
      if (thumb) thumb.style.left = v.toFixed(1) + '%';
      if (pct) pct.textContent = Math.round(v) + '% главы';
    }
    function onScroll() { if (ticking) return; ticking = true; window.requestAnimationFrame(update); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    mobileProgCleanup = function () {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }

  /* Reading position inside the chapter: remember the scroll fraction (throttled) and restore it on return. */
  let progressCleanup = null;
  function setupProgress(root, bookId, chapterId, restoreP) {
    if (progressCleanup) { progressCleanup(); progressCleanup = null; }
    const el = root && root.querySelector('.r-content[data-content]');
    if (!el) return;
    let timer = 0, lastP = restoreP > 0 ? restoreP : -1, userMoved = false, disposed = false;
    function scrollY() { return window.scrollY || window.pageYOffset || 0; }
    function frac() {
      const r = el.getBoundingClientRect();
      const top = r.top + scrollY();
      const max = r.height - window.innerHeight;
      if (max <= 0) return 0;
      return Math.max(0, Math.min(1, (scrollY() - top) / max));
    }
    function save() {
      if (timer) { clearTimeout(timer); timer = 0; }
      if (disposed) return;
      const p = Math.round(frac() * 1000) / 1000;
      if (p === lastP) return;
      lastP = p;
      OR.progress.setPos(bookId, chapterId, p);
    }
    function onScroll() {
      if (timer) return;
      timer = setTimeout(save, 260);
    }
    function onInput() { userMoved = true; }
    function onHide() { if (document.visibilityState === 'hidden') save(); }
    function applyRestore() {
      if (disposed || userMoved || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      const top = r.top + scrollY();
      const max = r.height - window.innerHeight;
      if (max <= 0) return;
      window.scrollTo(0, Math.round(top + restoreP * max));
    }
    if (restoreP > 0) {
      applyRestore();
      requestAnimationFrame(applyRestore);
      /* Images above the target may load late and shift the text — re-apply until the user scrolls. */
      Array.prototype.forEach.call(el.querySelectorAll('img'), function (img) {
        if (img.complete) return;
        img.addEventListener('load', applyRestore);
        img.addEventListener('error', applyRestore);
      });
      setTimeout(applyRestore, 350);
      setTimeout(applyRestore, 1200);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onInput, { passive: true });
    window.addEventListener('touchstart', onInput, { passive: true });
    window.addEventListener('keydown', onInput);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onHide);
    progressCleanup = function () {
      if (disposed) return;
      save();
      disposed = true;
      if (timer) { clearTimeout(timer); timer = 0; }
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onInput);
      window.removeEventListener('touchstart', onInput);
      window.removeEventListener('keydown', onInput);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHide);
    };
  }

  function libSubTitle() {
    if (!cur) return '';
    const base = 'Том ' + cur.item.vol.number + ' Глава ' + OR.chapNum(cur.ch);
    const clean = OR.cleanChapterTitle(cur.ch);
    if (clean && !/^Глава\s+\d/i.test(clean)) return base + ' · ' + clean;
    return base;
  }

  function missingHubHtml(book, limit) {
    return '<div class="r-unavail">' +
      '<div class="r-unavail-ic">' + I('book') + '</div>' +
      '<h2>В прототипе доступны первые ' + limit + ' глав этой книги</h2>' +
      '<p>Это демонстрационный набор данных: полные тексты загружены для первых ' + limit + ' глав книги. Выберите доступную главу в оглавлении — предыдущая и следующая главы тоже работают.</p>' +
      '<div class="r-unavail-actions">' +
        '<button type="button" class="btn btn-primary" data-act="toc">' + I('list') + 'Открыть оглавление</button>' +
        '<a class="btn btn-secondary" href="#/book/' + book.id + '">' + I('arrow-left') + 'К книге</a>' +
      '</div></div>';
  }
  function missingLibHtml(book, limit) {
    return '<div class="reader-state reader-state--missing">' + I('book') +
      '<b>В прототипе доступны первые ' + limit + ' ' + chaptersWord(limit) + ' этой книги</b>' +
      '<p>Эта глава есть в оглавлении, но её текст не входит в демо-набор. Это не ошибка: предыдущая и следующая главы по оглавлению открываются, а текст доступных глав загружается из архива.</p>' +
      '<div class="reader-state-actions"><button type="button" class="btn btn-primary" data-act="toc">' + I('list') + 'Открыть оглавление</button><a class="btn btn-ghost" href="#/book/' + book.id + '">' + I('arrow-left') + 'К книге</a></div>' +
    '</div>';
  }

  /* ============================================================ reader markup · HUB */

  function hubReaderHtml(book, ctx) {
    const item = ctx.item, ch = ctx.ch, bookId = book.id, total = ctx.total, pos = ctx.pos;
    const cover = OR.coverUrl(book);
    const cc = ctx.cmCount, ccLabel = OR.num(cc) + NB + OR.plural(cc, ['комментарий', 'комментария', 'комментариев']);
    const prevTop = ctx.prevItem
      ? '<a class="rt-nav-btn" data-nav-prev href="#/book/' + bookId + '/chapter/' + ctx.prevItem.ch.id + '" title="Предыдущая глава" aria-label="Предыдущая глава">' + I('chev-left') + '</a>'
      : '<button class="rt-nav-btn" type="button" disabled title="Это первая глава" aria-label="Это первая глава">' + I('chev-left') + '</button>';
    const nextTop = ctx.nextItem
      ? '<a class="rt-nav-btn" data-nav-next href="#/book/' + bookId + '/chapter/' + ctx.nextItem.ch.id + '" title="Следующая глава" aria-label="Следующая глава">' + I('chev-right') + '</a>'
      : '<button class="rt-nav-btn" type="button" disabled title="Это последняя глава" aria-label="Это последняя глава">' + I('chev-right') + '</button>';

    let contentHtml;
    if (!ctx.available) contentHtml = missingHubHtml(book, OR.chunkLimit(bookId));
    else if (!ctx.hasText) {
      contentHtml = '<div class="r-content"><div class="r-empty-note">' + I('inbox') +
        '<b>Текст этой главы отсутствует в архиве</b><span>Исходная глава пустая, но её можно пролистать дальше — соседние главы доступны.</span></div></div>';
    } else contentHtml = '<article class="r-content" data-content>' + ctx.html + '</article>';

    function pagerCard(it, kind) {
      const isPrev = kind === 'prev';
      if (!it) {
        return '<div class="r-pager-card is-disabled"><span class="r-pager-lbl">' + (isPrev ? I('arrow-left') + 'Предыдущая глава' : 'Следующая глава' + I('arrow-right')) + '</span>' +
          '<span class="r-pager-t">' + (isPrev ? 'Это первая глава книги' : 'Это последняя глава книги') + '</span></div>';
      }
      return '<a class="r-pager-card r-pager-' + kind + '" ' + (isPrev ? 'data-nav-prev' : 'data-nav-next') + ' href="#/book/' + bookId + '/chapter/' + it.ch.id + '">' +
        '<span class="r-pager-lbl">' + (isPrev ? I('arrow-left') + 'Предыдущая глава' : 'Следующая глава' + I('arrow-right')) + '</span>' +
        '<span class="r-pager-t">' + E(it.ch.title) + '</span>' +
        '<span class="r-pager-sub">' + I('book') + 'Том ' + E(it.vol.number) + ' · Гл. ' + E(OR.chapNum(it.ch)) + '</span>' +
      '</a>';
    }

    const commentsHtml = ctx.available
      ? '<section class="r-comments cm" id="r-comments" data-cm-block>' + chapterCommentsBlockHtml(ctx.hasCmFile, 'chapter:' + ch.id) + '</section>'
      : '';
    const pct = Math.round((pos + 1) / total * 100);
    const pctTitle = 'Прочитано ' + Math.max(1, pct) + '% · глава ' + OR.num(pos + 1) + ' из ' + OR.num(total);

    /* RanobeHub reader chrome (measured live): floating pill (top 7px, 1020px, radius 15), cover-as-back, identity,
       chapter nav + tools, viewport progress bar. */
    return '<div class="reader hub-reader" data-rtheme="dark" data-rfont="opensans" data-ralign="left" data-rindent="off" data-dropcap="off">' +
      '<div class="reader-progress is-viewport" role="progressbar" aria-label="Прогресс по книге" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" title="' + pctTitle + '"><i style="width:' + ctx.progW.toFixed(2) + '%"></i></div>' +
      '<header class="reader-top" data-rtop>' +
        '<div class="reader-top-primary">' +
          '<a class="rt-cover" href="#/book/' + bookId + '" title="К книге" aria-label="К книге"><img src="' + cover + '" alt=""><span class="rt-cover-ic" aria-hidden="true">' + I('menu') + '</span></a>' +
          '<div class="reader-identity">' +
            '<a class="rt-id-title" href="#/book/' + bookId + '" data-id-book="' + bookId + '">' + E(book.title) + '</a>' +
            '<div class="rt-id-meta"><span class="rt-id-meta-txt">Том ' + E(item.vol.number) + ' · Глава ' + E(OR.chapNum(ch)) + '</span>' + (cc > 0 ? '<span class="rt-id-dot" aria-hidden="true">·</span><span class="rt-id-cm">' + ccLabel + '</span>' : '') + '<span class="rt-online" title="Читают эту главу сейчас" aria-label="Сейчас читают"><i></i>1</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="reader-top-actions">' +
          '<nav class="rt-chapter-nav" aria-label="Соседние главы">' + prevTop + nextTop + '</nav>' +
          '<span class="rt-sep" aria-hidden="true"></span>' +
          '<button class="rt-tool" type="button" data-act="toc" title="Оглавление" aria-label="Оглавление">' + I('list') + '</button>' +
          '<button class="rt-tool rt-cm-btn" type="button" data-act="comments" title="Комментарии к главе" aria-label="Комментарии к главе">' + I('msg') + (cc > 0 ? '<b class="rt-badge">' + OR.num(cc) + '</b>' : '') + '</button>' +
          '<button class="rt-tool" type="button" data-act="settings" title="Настройки чтения" aria-label="Настройки чтения">' + I('settings') + '</button>' +
        '</div>' +
      '</header>' +
      '<main class="r-main">' +
        '<div class="r-head">' +
          '<div class="rt-context">Том ' + E(item.vol.number) + '</div>' +
          '<h1 class="r-title chapter-title-transition" id="chapterTitle" style="view-transition-name:chapter-title-' + ch.id + ';view-transition-class:chapter-title-transition">' + E(ch.title) + '</h1>' +
        '</div>' +
        contentHtml +
        '<nav class="r-pager" aria-label="Соседние главы">' + pagerCard(ctx.prevItem, 'prev') + pagerCard(ctx.nextItem, 'next') + '</nav>' +
        '<div class="r-quick">' +
          '<a class="r-quick-btn" href="#/book/' + bookId + '">' + I('arrow-left') + 'К книге</a>' +
          '<button class="r-quick-btn" type="button" data-act="toc">' + I('list') + 'Оглавление</button>' +
          '<button class="r-quick-btn" type="button" data-act="settings">' + I('settings') + 'Настройки чтения</button>' +
        '</div>' +
        commentsHtml +
        '<footer class="r-foot"><span>OpenRanobe · демо-прототип</span><span>Только чтение · прогресс сохраняется в браузере</span></footer>' +
      '</main>' +
    '</div>';
  }

  /* ============================================================ reader markup · LIB */

  function libReaderHtml(book, ctx) {
    const item = ctx.item, ch = ctx.ch, bookId = book.id, total = ctx.total, pos = ctx.pos;
    const pctText = OR.pctStr((pos + 1) / total * 100);
    const prev = ctx.prevItem, next = ctx.nextItem;
    const cc = ctx.cmCount, badge = cc > 0 ? '<span class="rt-badge">' + OR.num(cc) + '</span>' : '';
    const volCh = 'Том ' + E(item.vol.number) + ' Глава ' + E(OR.chapNum(ch));

    function pagerCard(entry, dir) {
      const isPrev = dir === 'prev';
      if (!entry) {
        return '<span class="pager-card is-disabled ' + (isPrev ? 'is-prev' : 'is-next') + '"><span class="pager-label">' + I(isPrev ? 'arrow-left' : 'arrow-right') + (isPrev ? 'Предыдущая глава' : 'Следующая глава') + '</span><b>' + (isPrev ? 'Это первая глава книги' : 'Это последняя глава книги') + '</b></span>';
      }
      const c = entry.ch;
      return '<a class="pager-card ' + (isPrev ? 'is-prev' : 'is-next') + '" ' + (isPrev ? 'data-nav-prev' : 'data-nav-next') + ' href="#/book/' + bookId + '/chapter/' + c.id + '">' +
        '<span class="pager-label">' + I(isPrev ? 'arrow-left' : 'arrow-right') + (isPrev ? 'Предыдущая глава' : 'Следующая глава') + '</span>' +
        '<b>Том ' + E(entry.vol.number) + ' · Глава ' + E(OR.chapNum(c)) + (OR.cleanChapterTitle(c) && !/^Глава\s+\d/i.test(OR.cleanChapterTitle(c)) ? ' — ' + E(OR.cleanChapterTitle(c)) : '') + '</b>' +
      '</a>';
    }

    let contentHtml;
    if (!ctx.available) contentHtml = missingLibHtml(book, OR.chunkLimit(bookId));
    else if (!ctx.hasText) {
      contentHtml = '<div class="reader-state">' + I('book') + '<b>Текст этой главы отсутствует в архиве</b><p>В источнике у этой главы нет текста, но предыдущая и следующая главы остаются доступными.</p></div>';
    } else contentHtml = '<article class="r-content chapter-body" id="content" data-content>' + ctx.html + '</article>';

    const commentsHtml = ctx.available
      ? '<section class="reader-comments r-comments cm" id="r-comments" data-cm-block>' + chapterCommentsBlockHtml(ctx.hasCmFile, 'chapter:' + ch.id) + '</section>'
      : '';

    const prevArrow = prev
      ? '<a class="rt-icon" data-nav-prev href="#/book/' + bookId + '/chapter/' + prev.ch.id + '" aria-label="Предыдущая глава" title="Предыдущая глава">' + I('chev-left') + '</a>'
      : '<span class="rt-icon is-disabled" aria-hidden="true" title="Это первая глава">' + I('chev-left') + '</span>';
    const nextArrow = next
      ? '<a class="rt-icon" data-nav-next href="#/book/' + bookId + '/chapter/' + next.ch.id + '" aria-label="Следующая глава" title="Следующая глава">' + I('chev-right') + '</a>'
      : '<span class="rt-icon is-disabled" aria-hidden="true" title="Это последняя глава">' + I('chev-right') + '</span>';

    return '<div class="reader lib-reader" data-rtheme="dark" data-rfont="system" data-ralign="left" data-rindent="on" data-dropcap="off">' +
      '<header class="reader-bar" data-rtop>' +
        '<div class="rt-inner">' +
          '<div class="rt-left">' +
            '<a class="rt-icon" href="#/book/' + bookId + '" aria-label="К книге" title="К книге">' + I('arrow-left') + '</a>' +
            '<div class="rt-book"><b>' + E(book.title) + '</b><span>' + E(libSubTitle()) + '</span></div>' +
          '</div>' +
          '<div class="rt-center">' +
            prevArrow +
            '<button class="rt-toc-btn" type="button" data-act="toc"><span class="rt-toc-lbl">Оглавление</span><span class="rt-toc-cur">' + volCh + '</span></button>' +
            nextArrow +
          '</div>' +
          '<div class="rt-right">' +
            '<button class="rt-icon rt-soon" type="button" aria-disabled="true" aria-label="Закладки появятся позже" title="Закладки появятся позже">' + I('bookmark') + '</button>' +
            '<button class="rt-icon rt-comments-btn" type="button" data-act="comments" aria-label="Комментарии к главе" title="Комментарии к главе">' + I('comment') + badge + '</button>' +
            '<button class="rt-icon" type="button" data-act="settings" aria-label="Настройки читалки" title="Настройки читалки">' + I('gear') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="rt-progress" role="progressbar" aria-label="Прогресс по книге" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round((pos + 1) / total * 100) + '"><i style="width:' + Math.max(0.6, Math.min(100, (pos + 1) / total * 100)).toFixed(2) + '%"></i></div>' +
      '</header>' +
      '<main class="reader-main">' +
        '<header class="chapter-head">' +
          '<div class="chapter-meta"><span>Том ' + E(item.vol.number) + ' · Глава ' + E(OR.chapNum(ch)) + '</span><span class="sep">·</span><span>' + OR.num(pos + 1) + ' из ' + OR.num(total) + '</span><span class="sep">·</span><span>' + pctText + '%</span></div>' +
          '<h1 class="chapter-title">' + E(OR.cleanChapterTitle(ch)) + '</h1>' +
        '</header>' +
        contentHtml +
        '<nav class="reader-pager" aria-label="Переход между главами">' + pagerCard(prev, 'prev') + pagerCard(next, 'next') + '</nav>' +
        commentsHtml +
      '</main>' +
      '<nav class="reader-bottom" aria-label="Навигация по главе">' +
        '<div class="rb-scrub">' +
          (prev ? '<a class="rb-arrow" data-nav-prev href="#/book/' + bookId + '/chapter/' + prev.ch.id + '" aria-label="Предыдущая глава">' + I('chev-left') + '</a>' : '<span class="rb-arrow is-disabled" aria-hidden="true">' + I('chev-left') + '</span>') +
          '<div class="rb-progress"><div class="rb-progress-cap"><span>Глава ' + E(OR.chapNum(ch)) + '</span><span data-rb-pct>0% главы</span></div>' +
            '<div class="rb-track" aria-hidden="true"><i data-rb-fill style="width:0%"></i><b data-rb-thumb style="left:0%"></b></div></div>' +
          (next ? '<a class="rb-arrow" data-nav-next href="#/book/' + bookId + '/chapter/' + next.ch.id + '" aria-label="Следующая глава">' + I('chev-right') + '</a>' : '<span class="rb-arrow is-disabled" aria-hidden="true">' + I('chev-right') + '</span>') +
        '</div>' +
        '<div class="rb-tabs">' +
          '<button class="rb-btn" type="button" data-act="toc">' + I('list') + '<span>Оглавление</span></button>' +
          '<button class="rb-btn" type="button" data-act="comments">' + I('comment') + '<span>Комментарии</span></button>' +
          '<button class="rb-btn rb-soon" type="button" aria-disabled="true" title="Закладки появятся позже">' + I('bookmark') + '<span>Закладка</span></button>' +
          '<button class="rb-btn" type="button" data-act="settings">' + I('gear') + '<span>Настройки</span></button>' +
        '</div>' +
      '</nav>' +
    '</div>';
  }

  /* ============================================================ render */

  Reader.render = async function (app, route, isCurrent) {
    overlays = document.getElementById('overlays');
    closeOverlay(true);
    document.documentElement.setAttribute('data-view', 'reader');
    const book = OR.getBook(route.bookId);
    if (!book) {
      document.documentElement.dataset.view = 'other';
      OR.views.notFound(app, { title: 'Книга не найдена', text: 'В архиве прототипа нет книги с таким номером. Возможно, ссылка устарела.' });
      return;
    }
    const idx = OR.flatIndex(book);
    const total = idx.flat.length;
    const pos = idx.byId.get(route.chapterId);
    if (pos === undefined) {
      document.documentElement.dataset.view = 'other';
      OR.views.notFound(app, { title: 'Глава не найдена', text: 'В этой книге нет главы с таким номером. Откройте книгу и выберите главу в оглавлении.' });
      return;
    }
    const item = idx.flat[pos];
    const chMeta = item.ch;
    const prevItem = pos > 0 ? idx.flat[pos - 1] : null;
    const nextItem = pos < total - 1 ? idx.flat[pos + 1] : null;
    const prevEntry = OR.progress.entry(book.id);
    OR.progress.set(book.id, chMeta.id);
    const restoreP = prevEntry && prevEntry.ch === chMeta.id ? prevEntry.p : 0;
    document.title = OR.cleanChapterTitle(chMeta) + ' — ' + book.title + ' — OpenRanobe';

    app.innerHTML = OR.views.skeleton({ name: 'reader' });

    let chapter = null;
    if (OR.chunkAvailable(book.id, chMeta.chunk)) {
      const chunk = await OR.loadChunk(book.id, chMeta.chunk);
      if (isCurrent && !isCurrent()) return;
      if (chunk && Array.isArray(chunk.chapters)) {
        chapter = chunk.chapters.find(function (c) { return String(c.id) === String(chMeta.id); }) || null;
      }
    }
    if (!document.getElementById('app') || (isCurrent && !isCurrent())) return;
    document.documentElement.dataset.view = 'reader';

    const sk = currentSkin();
    settings = OR.settings.load(sk);
    const hasCmFile = OR.hasChapterCommentsFile(book.id, chMeta.id);
    const cmCount = hasCmFile ? (Number(chMeta.commentsCount) || 0) : 0;
    const available = !!chapter;
    const hasText = available && !chapter.empty && String(chapter.html || '').trim().length > 0;
    const symbols = available ? (Number(chapter.symbols) || 0) : 0;
    const progW = Math.max(0.9, Math.min(100, (pos + 1) / total * 100));

    const ctx = {
      item: item, ch: chMeta, total: total, pos: pos, prevItem: prevItem, nextItem: nextItem,
      available: available, hasText: hasText, html: hasText ? prepareHtml(chapter.html) : '', symbols: symbols, progW: progW, hasCmFile: hasCmFile, cmCount: cmCount
    };

    cur = { book: book, ch: chMeta, item: item, vol: item.vol, pos: pos, total: total, idx: idx, prev: prevItem, next: nextItem, available: available, hasCmFile: hasCmFile, cmCount: cmCount };

    app.innerHTML = sk === 'lib' ? libReaderHtml(book, ctx) : hubReaderHtml(book, ctx);
    readerEl = app.querySelector('.reader');
    applySettingsToDom(settings);
    setupAutoHide(readerEl);
    if (sk === 'lib') setupMobileProgress(readerEl);
    else if (mobileProgCleanup) { mobileProgCleanup(); mobileProgCleanup = null; }
    setupProgress(readerEl, book.id, chMeta.id, hasText ? restoreP : 0);

    /* inline chapter comments */
    if (available && cur.hasCmFile !== undefined) {
      const cmEl = app.querySelector('#r-comments');
      if (cmEl) fillChapterComments(cmEl, sk === 'lib' ? 6 : 15);
    }

    readerEl.addEventListener('click', function (e) {
      const actEl = e.target.closest('[data-act]');
      if (actEl && readerEl.contains(actEl)) {
        const act = actEl.getAttribute('data-act');
        if (act === 'toc') { if (sk === 'lib') openLibToc(); else openHubToc(); return; }
        if (act === 'settings') { if (sk === 'lib') openLibSettings(); else openHubSettings(); return; }
        if (act === 'comments') {
          e.preventDefault();
          if (sk === 'lib') { openLibCommentsDrawer(); return; }
          closeHubDrawer();
          const c = readerEl.querySelector('#r-comments');
          if (c) { try { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { c.scrollIntoView(); } }
          return;
        }
      }
      const img = e.target.closest('.r-content img');
      if (img && readerEl.contains(img)) {
        e.preventDefault();
        openLightbox(img.currentSrc || img.src, img.getAttribute('alt') || 'Иллюстрация из главы');
        return;
      }
      const a = e.target.closest('.r-content a');
      if (a && readerEl.contains(a)) {
        const href = a.getAttribute('href') || '';
        if (href.charAt(0) === '#') {
          /* hash-router safety: footnote anchors must not change location.hash */
          e.preventDefault();
          if (href.length > 1) {
            let id = href.slice(1);
            try { id = decodeURIComponent(id); } catch (err) { /* keep raw */ }
            const t = document.getElementById(id);
            if (t) {
              try { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) { t.scrollIntoView(); }
              t.classList.remove('r-flash');
              void t.offsetWidth;
              t.classList.add('r-flash');
              clearTimeout(t.__rFlashTimer);
              t.__rFlashTimer = setTimeout(function () { t.classList.remove('r-flash'); }, 1300);
            }
          }
          return;
        }
      }
    });
  };

  /* ============================================================ global keys & init */

  Reader.key = function (e) {
    if (e.key === 'Escape') {
      if (overlayMode) { closeOverlay(); return true; }
      return false;
    }
    if (!readerEl || !readerEl.isConnected || document.documentElement.dataset.view !== 'reader') return false;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return false;
    if (overlayMode) return false;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return false;
    if (e.altKey || e.ctrlKey || e.metaKey) return false;
    const link = readerEl.querySelector(e.key === 'ArrowLeft' ? 'a[data-nav-prev]' : 'a[data-nav-next]');
    if (link) { e.preventDefault(); location.hash = link.getAttribute('href'); return true; }
    return false;
  };

  Reader.closeAll = function (resetRoot) {
    closeOverlay(!!resetRoot);
    if (resetRoot) {
      if (autoHideCleanup) { autoHideCleanup(); autoHideCleanup = null; }
      if (mobileProgCleanup) { mobileProgCleanup(); mobileProgCleanup = null; }
      if (progressCleanup) { progressCleanup(); progressCleanup = null; }
      readerEl = null; cur = null;
      document.documentElement.classList.remove('no-scroll');
    }
  };

  Reader.initGlobals = function () {
    overlays = document.getElementById('overlays');
    settings = OR.settings.load(currentSkin());
    applySettingsToDom(settings);
    overlays.addEventListener('click', onOverlayClick);
    overlays.addEventListener('input', onOverlayInput);
    overlays.addEventListener('change', onOverlayInput);
    overlays.addEventListener('keydown', onOverlayKeydown);
  };

  Reader.applySettings = applySettingsToDom;
  Reader.openSettings = function () { if (currentSkin() === 'lib') openLibSettings(); else openHubSettings(); };
  Reader.openToc = function () { if (currentSkin() === 'lib') openLibToc(); else openHubToc(); };
})();
