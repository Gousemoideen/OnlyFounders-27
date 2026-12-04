/* ==========================================================================
   Only Founders · Edition 2 — Mobile behaviour (no framework, no modules)
   Phase 1: header state, hero parallax, "D2 liquid glass" menu, dialogs.
   Rules: one shared rAF loop, passive listeners, reads before writes,
   only transform/opacity animate.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var body = doc.body;

  var reducedQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function isReduced() { return !!(reducedQuery && reducedQuery.matches); }
  var isLite = root.classList.contains('lite');

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ------------------------------------------------------------------
     Shared frame loop: tasks read in one pass, then write in another.
     ------------------------------------------------------------------ */
  var tasks = [];
  var tweens = [];
  var frameQueued = false;
  var scrollLocked = false;

  function runFrame(now) {
    frameQueued = false;
    var i;
    var state = { y: window.pageYOffset || root.scrollTop || 0, vh: window.innerHeight || 1, now: now || Date.now() };
    for (i = 0; i < tasks.length; i++) if (tasks[i].read) tasks[i].read(state);
    for (i = 0; i < tasks.length; i++) if (tasks[i].write) tasks[i].write(state);
    if (tweens.length) {
      tweens = tweens.filter(function (t) { return t.step(state.now) !== false; });
      if (tweens.length) { frameQueued = true; window.requestAnimationFrame(runFrame); }
    }
  }
  function requestFrame() {
    if (frameQueued || (scrollLocked && !tweens.length)) return;
    frameQueued = true;
    window.requestAnimationFrame(runFrame);
  }
  function addTask(t) { tasks.push(t); }

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame, { passive: true });

  /* ------------------------------------------------------------------
     Header: transparent over the hero, dark bar after scrolling,
     button colour follows the section theme under the bar.
     ------------------------------------------------------------------ */
  var header = $('#m-header');
  (function initHeader() {
    if (!header) return;
    var scrolled = null;
    addTask({
      read: function (s) { this.next = s.y > 24; },
      write: function () {
        if (this.next !== scrolled) {
          scrolled = this.next;
          header.classList.toggle('is-scrolled', scrolled);
        }
      }
    });

    if (!('IntersectionObserver' in window)) return;
    var bands = $$('[data-header-theme]');
    if (!bands.length) return;
    var visible = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) visible.set(e.target, e.target.getAttribute('data-header-theme'));
        else visible.delete(e.target);
      });
      var theme = 'burgundy';
      visible.forEach(function (v) { theme = v; });
      header.setAttribute('data-theme', theme);
    }, { rootMargin: '-36px 0px -' + Math.max(0, (window.innerHeight || 700) - 37) + 'px 0px', threshold: 0 });
    bands.forEach(function (b) { io.observe(b); });
  })();

  /* ------------------------------------------------------------------
     Current section (for the gold menu card)
     ------------------------------------------------------------------ */
  var currentId = 'home';
  (function initCurrentSection() {
    var sections = $$('main .section[id]');
    if (!sections.length || !('IntersectionObserver' in window)) return;
    var menuIds = {};
    $$('#m-menu .m-card').forEach(function (a) { menuIds[(a.getAttribute('href') || '').slice(1)] = true; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting && menuIds[e.target.id]) currentId = e.target.id; });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    sections.forEach(function (s) { io.observe(s); });
  })();

  /* ------------------------------------------------------------------
     Hero parallax (scroll-driven, light). Off in lite / reduced motion.
     ------------------------------------------------------------------ */
  (function initHeroParallax() {
    var stage = $('.m-hero-stage');
    if (!stage) return;
    var bg = $('.m-hero-bg img', stage);
    var fg = $('.m-hero-fg img', stage);
    var mark = $('.m-hero-wordmark', stage);
    var active = false;
    var heroH = 0;
    var last = -1;

    function measure() { heroH = stage.offsetHeight || 1; }
    measure();
    window.addEventListener('resize', measure, { passive: true });

    function setWill(on) {
      var v = on ? 'transform' : '';
      if (bg) bg.style.willChange = v;
      if (fg) fg.style.willChange = v;
      if (mark) mark.style.willChange = v;
    }

    addTask({
      read: function (s) { this.y = Math.min(Math.max(s.y, 0), heroH); },
      write: function () {
        var on = !isLite && !isReduced();
        if (!on) {
          if (active) {
            active = false;
            setWill(false);
            if (bg) bg.style.transform = '';
            if (fg) fg.style.transform = '';
            if (mark) mark.style.transform = '';
          }
          return;
        }
        var y = this.y;
        if (y >= heroH) { if (active) { active = false; setWill(false); } return; }
        if (!active) { active = true; setWill(true); }
        if (y === last) return;
        last = y;
        if (bg) bg.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0) scale(1.04)';
        if (mark) mark.style.transform = 'translate3d(0,' + (y * 0.13).toFixed(1) + 'px,0)';
        if (fg) fg.style.transform = 'translate3d(0,' + (y * 0.06).toFixed(1) + 'px,0) scale(1.04)';
      }
    });
  })();

  /* ------------------------------------------------------------------
     Scroll lock (iOS-safe)
     ------------------------------------------------------------------ */
  var lockCount = 0;
  var lockY = 0;
  function lockScroll() {
    if (lockCount++ > 0) return;
    lockY = window.pageYOffset || root.scrollTop || 0;
    scrollLocked = true;
    root.classList.add('m-locked');
    body.style.position = 'fixed';
    body.style.top = -lockY + 'px';
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
  }
  function unlockScroll() {
    if (lockCount === 0 || --lockCount > 0) return;
    root.classList.remove('m-locked');
    body.style.position = '';
    body.style.top = '';
    body.style.left = '';
    body.style.right = '';
    body.style.width = '';
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, lockY);
    root.style.scrollBehavior = prev;
    scrollLocked = false;
    requestFrame();
    // Tell paused renderers (footer landscape) they may resume
    var ev;
    try { ev = new Event('m-unlock'); } catch (err) { ev = doc.createEvent('Event'); ev.initEvent('m-unlock', false, false); }
    window.dispatchEvent(ev);
  }

  /* ------------------------------------------------------------------
     Focus trap helper (used when showModal() is unavailable)
     ------------------------------------------------------------------ */
  var FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';
  function trapTab(container, e) {
    if (e.key !== 'Tab') return;
    var items = $$(FOCUSABLE, container).filter(function (el) { return el.offsetParent !== null || el === doc.activeElement; });
    if (!items.length) return;
    var first = items[0];
    var lastEl = items[items.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && doc.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  }

  function supportsModal(d) { return typeof d.showModal === 'function'; }

  function afterTransition(el, ms, cb) {
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      el.removeEventListener('transitionend', onEnd);
      cb();
    }
    function onEnd(e) { if (e.target === el) finish(); }
    if (isReduced()) { cb(); return; }
    el.addEventListener('transitionend', onEnd);
    setTimeout(finish, ms);
  }

  /* ------------------------------------------------------------------
     Dialogs (popups)
     ------------------------------------------------------------------ */
  var openDialogEl = null;
  var dialogOpener = null;
  var fallbackBackdrop = null;

  function openDialog(id, opener) {
    var d = doc.getElementById(id);
    if (!d || d.hasAttribute('open')) return;
    dialogOpener = opener || doc.activeElement;
    openDialogEl = d;
    lockScroll();
    if (supportsModal(d)) {
      d.showModal();
    } else {
      fallbackBackdrop = doc.createElement('div');
      fallbackBackdrop.className = 'm-fallback-backdrop';
      fallbackBackdrop.addEventListener('click', function () { closeDialog(d); });
      body.appendChild(fallbackBackdrop);
      d.setAttribute('open', '');
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-modal', 'true');
      var af = $('[autofocus]', d) || $(FOCUSABLE, d);
      if (af) af.focus();
    }
    d.scrollTop = 0;
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { d.classList.add('is-open'); });
    });
  }

  function closeDialog(d) {
    if (!d || !d.hasAttribute('open') || d.classList.contains('is-closing')) return;
    d.classList.add('is-closing');
    d.classList.remove('is-open');
    afterTransition(d, 280, function () {
      d.classList.remove('is-closing');
      if (supportsModal(d) && d.open) d.close();
      else d.removeAttribute('open');
      if (fallbackBackdrop) { fallbackBackdrop.remove(); fallbackBackdrop = null; }
      openDialogEl = null;
      unlockScroll();
      if (dialogOpener && dialogOpener.focus) {
        try { dialogOpener.focus({ preventScroll: true }); } catch (err) { dialogOpener.focus(); }
      }
      dialogOpener = null;
    });
  }

  $$('dialog.of-dialog').forEach(function (d) {
    d.addEventListener('cancel', function (e) { e.preventDefault(); closeDialog(d); });
    $$('[data-close-dialog]', d).forEach(function (b) {
      b.addEventListener('click', function () { closeDialog(d); });
    });
    $$('form[method="dialog"]', d).forEach(function (f) {
      f.addEventListener('submit', function (e) { e.preventDefault(); closeDialog(d); });
    });
    // Light dismiss: press and release outside the dialog box
    var downOutside = false;
    function outside(e) {
      var r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    }
    d.addEventListener('pointerdown', function (e) { downOutside = e.target === d && outside(e); });
    d.addEventListener('pointerup', function (e) {
      if (downOutside && e.target === d && outside(e)) closeDialog(d);
      downOutside = false;
    });
    d.addEventListener('keydown', function (e) {
      if (!supportsModal(d)) {
        if (e.key === 'Escape') closeDialog(d);
        else trapTab(d, e);
      }
    });
  });

  /* ------------------------------------------------------------------
     Menu — "D2 liquid glass"
     ------------------------------------------------------------------ */
  var menu = $('#m-menu');
  var menuBtn = $('.m-menu-btn');
  var menuOpen = false;
  var historyPushed = false;
  var pendingAfter = null;

  var SRC_W = 1376;
  var SRC_H = 768;

  function layoutGlass() {
    if (!menu || !menuOpen) return;
    var scroller = $('.m-menu-scroll', menu);
    var vw = menu.clientWidth;
    var vh = menu.clientHeight;
    // Same object-fit: cover maths as the sharp background
    var s = Math.max(vw / SRC_W, vh / SRC_H);
    var w = SRC_W * s;
    var h = SRC_H * s;
    var ox = (vw - w) / 2;
    var oy = (vh - h) / 2;
    var st = scroller ? scroller.scrollTop : 0;
    var cards = $$('.m-card', menu);
    // Layout offsets relative to the scroller (transformed ancestors become
    // offsetParents during the stagger animation, so walk the chain).
    var geo = cards.map(function (c) {
      var x = c.clientLeft;
      var y = c.clientTop;
      var el = c;
      while (el && el !== scroller && el !== menu) {
        x += el.offsetLeft;
        y += el.offsetTop;
        el = el.offsetParent;
      }
      return { el: c, img: c.querySelector('.m-glass'), x: x, y: y - st };
    });
    geo.forEach(function (g) {
      if (!g.img) return;
      g.img.style.width = w.toFixed(1) + 'px';
      g.img.style.height = h.toFixed(1) + 'px';
      g.img.style.transform = 'translate3d(' + (ox - g.x).toFixed(1) + 'px,' + (oy - g.y).toFixed(1) + 'px,0)';
    });
  }

  function loadGlass() {
    if (!menu) return;
    $$('.m-glass[data-src]', menu).forEach(function (img) {
      img.src = img.getAttribute('data-src');
      img.removeAttribute('data-src');
    });
  }

  function markCurrent() {
    var cards = $$('.m-card', menu);
    var found = false;
    cards.forEach(function (c) {
      var on = c.getAttribute('href') === '#' + currentId;
      if (on) found = true;
      c.classList.toggle('is-current', on);
      if (on) c.setAttribute('aria-current', 'true');
      else c.removeAttribute('aria-current');
    });
    if (!found && cards[0]) {
      cards[0].classList.add('is-current');
      cards[0].setAttribute('aria-current', 'true');
    }
  }

  function openMenu() {
    if (!menu || menuOpen) return;
    menuOpen = true;
    loadGlass();
    markCurrent();
    lockScroll();
    if (supportsModal(menu)) menu.showModal();
    else { menu.setAttribute('open', ''); menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true'); }
    menu.classList.remove('is-closing');
    var sc = $('.m-menu-scroll', menu);
    if (sc) sc.scrollTop = 0;
    layoutGlass();
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    var closeBtn = $('.m-menu-close', menu);
    if (closeBtn) closeBtn.focus();
    try {
      // Going "back" to close the menu must not restore an old scroll position
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      history.pushState({ mMenu: true }, '');
      historyPushed = true;
    } catch (err) { historyPushed = false; }
    window.requestAnimationFrame(function () {
      layoutGlass(); // layout is reliable one frame after showModal()
      window.requestAnimationFrame(function () { menu.classList.add('is-open'); });
    });
  }

  function runPending() {
    var f = pendingAfter;
    pendingAfter = null;
    // let the history step settle, then act (and give scroll restoration back)
    setTimeout(function () {
      if (f) f();
      setTimeout(function () {
        try { if ('scrollRestoration' in history) history.scrollRestoration = 'auto'; } catch (err) { /* ignore */ }
      }, 1200);
    }, 30);
  }

  function closeMenu(opts) {
    opts = opts || {};
    if (!menu || !menuOpen) return;
    menuOpen = false;
    menu.classList.add('is-closing');
    menu.classList.remove('is-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    afterTransition(menu, 300, function () {
      menu.classList.remove('is-closing');
      if (supportsModal(menu) && menu.open) menu.close();
      else menu.removeAttribute('open');
      unlockScroll();
      if (!opts.keepFocus && menuBtn) {
        try { menuBtn.focus({ preventScroll: true }); } catch (err) { menuBtn.focus(); }
      }
      pendingAfter = opts.after || null;
      if (opts.fromPop || !historyPushed) {
        historyPushed = false;
        runPending();
      } else {
        historyPushed = false;
        history.back(); // popstate runs the pending action
        setTimeout(runPending, 450);
      }
    });
  }

  // A reload can leave us on a stale "menu open" history entry: neutralise it
  try { if (history.state && history.state.mMenu) history.replaceState(null, ''); } catch (err) { /* ignore */ }

  window.addEventListener('popstate', function () {
    if (menuOpen) { historyPushed = false; closeMenu({ fromPop: true }); }
    else if (pendingAfter) runPending();
  });

  function scrollToHash(hash) {
    var id = hash.replace(/^#/, '');
    var target = id ? doc.getElementById(id) : null;
    if (!target) return;
    target.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' });
    try { history.replaceState(null, '', '#' + id); } catch (err) { /* ignore */ }
    try { target.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
  }

  if (menu && menuBtn) {
    menuBtn.addEventListener('pointerdown', loadGlass, { passive: true });
    menuBtn.addEventListener('click', function () { if (menuOpen) closeMenu(); else openMenu(); });

    var closeBtn = $('.m-menu-close', menu);
    if (closeBtn) closeBtn.addEventListener('click', function () { closeMenu(); });

    menu.addEventListener('cancel', function (e) { e.preventDefault(); closeMenu(); });
    menu.addEventListener('keydown', function (e) {
      if (!supportsModal(menu)) {
        if (e.key === 'Escape') closeMenu();
        else trapTab(menu, e);
      }
    });

    $$('.m-card', menu).forEach(function (a) {
      a.addEventListener('click', function (e) {
        var href = a.getAttribute('href') || '';
        if (href.charAt(0) !== '#') return;
        e.preventDefault();
        closeMenu({ keepFocus: true, after: function () { scrollToHash(href); } });
      });
    });

    var menuCta = $('.m-menu-cta', menu);
    if (menuCta) {
      menuCta.addEventListener('click', function () {
        var id = menuCta.getAttribute('data-open-dialog');
        closeMenu({ keepFocus: true, after: function () { openDialog(id, $('.m-cta')); } });
      });
    }

    var scroller = $('.m-menu-scroll', menu);
    var glassQueued = false;
    function queueGlass() {
      if (glassQueued) return;
      glassQueued = true;
      window.requestAnimationFrame(function () { glassQueued = false; layoutGlass(); });
    }
    if (scroller) scroller.addEventListener('scroll', queueGlass, { passive: true });
    window.addEventListener('resize', queueGlass, { passive: true });
    window.addEventListener('orientationchange', function () { setTimeout(queueGlass, 250); }, { passive: true });
  }

  /* Buttons that open a popup (outside the menu) */
  $$('[data-open-dialog]').forEach(function (b) {
    if (menu && menu.contains(b)) return;
    b.addEventListener('click', function () { openDialog(b.getAttribute('data-open-dialog'), b); });
  });


  /* ==================================================================
     Phase 2 — sections: reveals, count-ups, ribbon, timeline, stacking
     cards, gallery and footer (lazy, with fallbacks).
     ================================================================== */
  var hasIO = 'IntersectionObserver' in window;
  var motionOK = !isReduced();
  var dynImport = null;
  try { dynImport = new Function('u', 'return import(u)'); } catch (err) { dynImport = null; }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function onceVisible(el, margin, cb) {
    if (!el) return;
    if (!hasIO) { cb(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); cb(); }
    }, { rootMargin: margin || '0px', threshold: 0 });
    io.observe(el);
  }
  function watchVisible(el, margin, cb) {
    if (!el || !hasIO) { if (el) cb(true); return; }
    var io = new IntersectionObserver(function (entries) {
      cb(entries[0].isIntersecting);
    }, { rootMargin: margin || '0px', threshold: 0 });
    io.observe(el);
  }

  /* ---------- Number count-ups (once, ~1.4s ease-out, width reserved) ---------- */
  function parseCount(str) {
    var m = /^([^0-9]*)([0-9][0-9,]*)(.*)$/.exec(str);
    if (!m) return null;
    return { pre: m[1], num: parseInt(m[2].replace(/,/g, ''), 10), comma: m[2].indexOf(',') !== -1, post: m[3] };
  }
  function fmt(c, v) {
    var s = String(v);
    if (c.comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return c.pre + s + c.post;
  }
  var counters = $$('[data-count]').map(function (el) {
    return { el: el, final: el.getAttribute('data-count'), c: parseCount(el.getAttribute('data-count')), done: false };
  }).filter(function (k) { return k.c && k.el.textContent.trim() === k.final; });

  function prepCounters() {
    if (!motionOK) return;
    // read all widths first, then write (no layout thrash)
    var widths = counters.map(function (k) { return k.el.getBoundingClientRect().width; });
    counters.forEach(function (k, i) {
      k.el.style.minWidth = Math.ceil(widths[i]) + 'px';
      k.el.textContent = fmt(k.c, 0);
    });
  }
  function runCount(k) {
    if (!k || k.done) return;
    k.done = true;
    if (!motionOK) { k.el.textContent = k.final; return; }
    var start = -1;
    tweens.push({
      step: function (now) {
        if (start < 0) start = now;
        var t = Math.min(1, (now - start) / 1400);
        if (t >= 1) { k.el.textContent = k.final; return false; }
        k.el.textContent = fmt(k.c, Math.round(k.c.num * easeOut(t)));
      }
    });
    requestFrame();
  }
  function counterFor(el) {
    for (var i = 0; i < counters.length; i++) if (counters[i].el === el) return counters[i];
    return null;
  }

  /* ---------- Reveals ---------- */
  var REVEAL = [
    ['.about-title, .about-desc, .about-24-wrap', ''],
    ['.pillar-card', 'rv-up'],
    ['.tracks-showcase-head > *', ''],
    ['.track-photo-card', 'rv-up'],
    ['.timeline-header > *', ''],
    ['.timeline-row', ''],
    ['.collab-head > div', ''],
    ['.collab-card', 'rv-up'],
    ['.collab-feature-grid', ''],
    ['.organizers-heading', ''],
    ['.org-card', 'rv-up'],
    ['.tss-head', ''],
    ['.partner-title, .partner-copy, .logo-cloud-eyebrow, .logo-cloud', ''],
    ['.footer-wordmark, .footer-links-grid, .footer-bottom', '']
  ];
  function initReveals() {
    if (!motionOK || !hasIO) return;
    var items = [];
    REVEAL.forEach(function (g) {
      $$(g[0]).forEach(function (el) {
        el.classList.add('rv');
        if (g[1]) el.classList.add(g[1]);
        items.push(el);
      });
    });
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--rv-d', (n++ * 110) + 'ms');
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px', threshold: 0.1 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- "36" count-up when visible ---------- */
  $$('.giant-24[data-count]').forEach(function (el) {
    onceVisible(el, '0px 0px -15% 0px', function () { runCount(counterFor(el)); });
  });

  /* ---------- Gold ribbon draws on scroll ---------- */
  (function initRibbon() {
    var path = $('#about-snake-path');
    var sec = $('#about');
    if (!path || !sec || !motionOK) return;
    path.style.strokeDasharray = '1';
    path.style.strokeDashoffset = '1';
    var visible = false;
    var last = -1;
    watchVisible(sec, '100px', function (v) { visible = v; if (v) requestFrame(); });
    addTask({
      read: function (st) {
        if (!visible) { this.p = -1; return; }
        var r = sec.getBoundingClientRect();
        this.p = clamp01((st.vh - r.top) / (st.vh * 0.95));
      },
      write: function () {
        if (this.p < 0 || Math.abs(this.p - last) < 0.001) return;
        last = this.p;
        path.style.strokeDashoffset = (1 - this.p).toFixed(4);
      }
    });
  })();

  /* ---------- Timeline: gold line fills, dots light in order ---------- */
  (function initTimeline() {
    var list = $('.timeline-list');
    var fill = $('.tl-line-fill');
    var rows = $$('.timeline-row');
    if (!list || !fill || !rows.length || !motionOK) return;
    var visible = false;
    var lastP = -1;
    var lit = rows.map(function () { return false; });
    watchVisible(list, '80px', function (v) { visible = v; if (v) requestFrame(); });
    addTask({
      read: function (st) {
        if (!visible) { this.skip = true; return; }
        this.skip = false;
        var line = st.vh * 0.6;
        var r = list.getBoundingClientRect();
        this.p = clamp01((line - r.top) / Math.max(1, r.height));
        this.lit = rows.map(function (row) {
          var b = row.getBoundingClientRect();
          return b.top + b.height / 2 < line;
        });
      },
      write: function () {
        if (this.skip) return;
        if (Math.abs(this.p - lastP) > 0.0005) {
          lastP = this.p;
          fill.style.transform = 'scaleY(' + this.p.toFixed(4) + ')';
        }
        for (var i = 0; i < rows.length; i++) {
          if (this.lit[i] !== lit[i]) { lit[i] = this.lit[i]; rows[i].classList.toggle('lit', lit[i]); }
        }
      }
    });
  })();

  /* ---------- Track record: sticky stacking cards ---------- */
  (function initStack() {
    var track = $('.tss-track');
    var cards = track ? $$('.tss-card', track) : [];
    var cur = track ? $('.tss-cur', track) : null;
    if (!cards.length) return;
    var visible = false;
    var tops = [];
    var lastActive = -1;
    var applied = cards.map(function () { return -1; });

    function measureTops() {
      tops = cards.map(function (c) { return parseFloat(window.getComputedStyle(c).top) || 0; });
    }
    measureTops();
    window.addEventListener('resize', measureTops, { passive: true });

    watchVisible(track, '0px', function (v) {
      visible = v;
      cards.forEach(function (c) { c.style.willChange = v && motionOK ? 'transform' : ''; });
      if (v) requestFrame();
    });

    addTask({
      read: function (st) {
        if (!visible) { this.skip = true; return; }
        this.skip = false;
        var rects = cards.map(function (c) { return c.getBoundingClientRect(); });
        this.p = rects.map(function (r, i) {
          var next = rects[i + 1];
          if (!next) return 0;
          return clamp01((tops[i] + r.height - next.top) / r.height);
        });
        var active = 0;
        for (var i = 1; i < rects.length; i++) if (rects[i].top < st.vh * 0.55) active = i;
        this.active = active;
        this.firstIn = rects[0].top < st.vh * 0.8;
      },
      write: function () {
        if (this.skip) return;
        for (var i = 0; i < cards.length; i++) {
          var p = motionOK ? Math.round(this.p[i] * 1000) / 1000 : 0;
          if (p === applied[i]) continue;
          applied[i] = p;
          cards[i].style.transform = p ? 'scale(' + (1 - p * 0.06).toFixed(4) + ')' : '';
          var shade = cards[i].querySelector('.tss-shade');
          if (shade) shade.style.opacity = (p * 0.55).toFixed(3);
        }
        if (this.active !== lastActive) {
          lastActive = this.active;
          if (cur) cur.textContent = pad2(this.active + 1);
        }
        if (this.firstIn) {
          for (var k = 0; k <= this.active; k++) runCount(counterFor(cards[k].querySelector('.tss-price')));
        }
      }
    });
  })();

  /* ---------- Start heavy work when idle after load, or when near (first wins) ---------- */
  var loaded = doc.readyState === 'complete';
  var onLoaded = [];
  if (!loaded) window.addEventListener('load', function () { loaded = true; onLoaded.forEach(function (f) { f(); }); });
  function idleOrNear(el, margin, delay, fn) {
    var done = false;
    function go() { if (!done) { done = true; fn(); } }
    onceVisible(el, margin, go);
    function schedule() {
      setTimeout(function () {
        if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 4000 });
        else go();
      }, delay);
    }
    if (loaded) schedule(); else onLoaded.push(schedule);
  }

  /* ---------- Gallery: WebGL curved lens (lazy) or native swipe strip ---------- */
  (function initGallery() {
    var sec = $('#gallery');
    var gRoot = sec ? $('.clc-root', sec) : null;
    if (!gRoot) return;
    var strip = $('.clc-strip', gRoot);
    var count = $('.clc-count', gRoot);
    var bar = $('.clc-bar > span', gRoot);
    var total = strip ? strip.children.length : 8;

    function setStripIndex(i) {
      if (count) count.innerHTML = pad2(i + 1) + ' <i>/ ' + pad2(total) + '</i>';
      if (bar) bar.style.transform = 'scaleX(' + ((i + 1) / total).toFixed(4) + ')';
    }
    function stripMode() {
      gRoot.classList.add('clc-fallback');
      if (!strip || strip.getAttribute('data-ready')) return;
      strip.setAttribute('data-ready', '1');
      var idx = 0;
      function step() {
        var a = strip.children[0], b = strip.children[1];
        return b ? (b.offsetLeft - a.offsetLeft) : strip.clientWidth;
      }
      var q = false;
      strip.addEventListener('scroll', function () {
        if (q) return;
        q = true;
        window.requestAnimationFrame(function () {
          q = false;
          var i = Math.max(0, Math.min(total - 1, Math.round(strip.scrollLeft / Math.max(1, step()))));
          if (i !== idx) { idx = i; setStripIndex(i); }
        });
      }, { passive: true });
      function go(d) {
        var i = Math.max(0, Math.min(total - 1, idx + d));
        var target = strip.children[i];
        if (!target) return;
        var left = target.offsetLeft - (strip.clientWidth - target.offsetWidth) / 2;
        try { strip.scrollTo({ left: left, behavior: isReduced() ? 'auto' : 'smooth' }); }
        catch (err) { strip.scrollLeft = left; }
        idx = i;
        setStripIndex(i);
      }
      var prev = $('[data-clc-prev]', gRoot), next = $('[data-clc-next]', gRoot);
      if (prev) prev.addEventListener('click', function () { go(-1); });
      if (next) next.addEventListener('click', function () { go(1); });
      gRoot.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
        else if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
      });
      setStripIndex(0);
    }

    if (isLite || !dynImport) { stripMode(); return; }
    idleOrNear(gRoot, '400px 0px', 600, function () {
      dynImport('/m/curved-lens.js?v=2').then(function (mod) {
        var ok = false;
        try { ok = mod.initCurvedLensGallery('#gallery'); } catch (err) { ok = false; }
        if (!ok) stripMode();
      }).catch(stripMode);
    });
  })();

  /* ---------- Footer landscape: light WebGL copy (lazy) or static ---------- */
  (function initFooter() {
    var foot = $('#contact');
    if (!foot || isLite || !dynImport) return;
    idleOrNear(foot, '300px 0px', 2200, function () {
      dynImport('/m/glimmer-vale.js?v=2').then(function (mod) {
        var ok = false;
        try { ok = mod.initGlimmerValeFooter('#contact'); } catch (err) { ok = false; }
        if (ok) foot.classList.add('is-live');
      }).catch(function () { /* static backdrop stays */ });
    });
  })();

  /* Turn on the hidden-until-revealed states last, so a failure above
     can never leave content invisible. */
  prepCounters();
  initReveals();
  if (motionOK && hasIO) root.classList.add('m-motion');

  /* ------------------------------------------------------------------
     Viewport height fallback for browsers without svh
     ------------------------------------------------------------------ */
  if (!(window.CSS && CSS.supports && CSS.supports('height', '100svh'))) {
    var setVh = function () { root.style.setProperty('--vh100', (window.innerHeight || 0) + 'px'); };
    setVh();
    window.addEventListener('orientationchange', function () { setTimeout(setVh, 250); }, { passive: true });
  }

  if (reducedQuery && reducedQuery.addEventListener) reducedQuery.addEventListener('change', requestFrame);

  requestFrame();
})();
