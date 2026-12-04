/* ==========================================================================
   Only Founders — Interactive & Procedural Graphics
   ========================================================================== */

import { initMeshTextAll } from './mesh-text.js?v=2';
import { initGlimmerValeFooter } from './glimmer-vale.js?v=3';
import { initCurvedLensGallery } from './curved-lens.js?v=3';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    el.setAttribute(key, String(val));
  }
  return el;
}

/* 1. Hero Halftone Sphere */
function renderHalftoneSphere() {
  const svg = document.getElementById('halftone-svg');
  if (!svg) return;

  const size = 500;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 236;
  const step = 15.5;

  const frag = document.createDocumentFragment();
  for (let y = step / 2; y < size; y += step) {
    for (let x = step / 2; x < size; x += step) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > outerR) continue;

      // Taper radius from left/outer-left to right-center for 3D halftone shading
      const normX = (x - (cx - outerR)) / (2 * outerR); // 0 on left, 1 on right
      const radialFactor = 1 - Math.pow(dist / outerR, 2.2) * 0.25;
      const r = Math.max(1.2, (7.4 * (1 - normX * 0.72) * radialFactor));

      frag.appendChild(createSvgEl('circle', {
        cx: x.toFixed(1),
        cy: y.toFixed(1),
        r: r.toFixed(2),
        fill: '#F7B638',
      }));
    }
  }
  svg.appendChild(frag);
}

/* 2. AI Track Dot Matrix + Overlapping Circle */
function renderAiTrackGraphic() {
  const svg = document.getElementById('ai-dots-svg');
  if (!svg) return;

  const frag = document.createDocumentFragment();
  const cols = 12;
  const rows = 12;
  const start = 26;
  const gap = 28;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      frag.appendChild(createSvgEl('circle', {
        cx: start + col * gap,
        cy: start + row * gap,
        r: 5.5,
        fill: '#780115',
      }));
    }
  }

  // Offset shadow circle + main burgundy circle
  frag.appendChild(createSvgEl('circle', {
    cx: 248,
    cy: 224,
    r: 92,
    fill: '#42010B',
  }));
  frag.appendChild(createSvgEl('circle', {
    cx: 242,
    cy: 218,
    r: 92,
    fill: '#780115',
  }));

  svg.appendChild(frag);
}

/* 3. Timeline Dot Visualizations */
function renderTimelineDots() {
  document.querySelectorAll('.tl-visual[data-dots]').forEach((container) => {
    const mode = container.dataset.dots;

    if (mode === '150') {
      const svg = createSvgEl('svg', {
        viewBox: '0 0 700 48',
        class: 'tl-dots-svg',
      });
      const cols = 50;
      const gapX = 13.8;
      const startX = 10;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < cols; c++) {
          svg.appendChild(createSvgEl('circle', {
            cx: (startX + c * gapX).toFixed(1),
            cy: 9 + r * 15,
            r: 4.6,
            fill: '#F7B638',
          }));
        }
      }
      container.appendChild(svg);
    } else if (mode === '50') {
      const svg = createSvgEl('svg', {
        viewBox: '0 0 700 48',
        class: 'tl-dots-svg',
      });
      const gapX = 13.8;
      const startX = 10;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 50; c++) {
          const isYellow = r === 0;
          svg.appendChild(createSvgEl('circle', {
            cx: (startX + c * gapX).toFixed(1),
            cy: 9 + r * 15,
            r: 4.6,
            fill: isYellow ? '#F7B638' : 'rgba(38, 1, 8, 0.72)',
            stroke: isYellow ? 'none' : 'rgba(247, 182, 56, 0.32)',
            'stroke-width': isYellow ? 0 : 1.1,
          }));
        }
      }
      container.appendChild(svg);
    } else if (mode === '5-clusters') {
      const svg = createSvgEl('svg', {
        viewBox: '0 0 700 34',
        class: 'tl-dots-svg',
      });
      const clusterStarts = [12, 165, 318, 471, 624];
      for (const sx of clusterStarts) {
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 5; c++) {
            svg.appendChild(createSvgEl('circle', {
              cx: sx + c * 14.5,
              cy: 9 + r * 15,
              r: 4.8,
              fill: '#F7B638',
            }));
          }
        }
      }
      container.appendChild(svg);
    }
  });
}

/* 4. Contact Wave Contours */
function renderContactWaves() {
  const group = document.getElementById('wave-lines-group');
  if (!group) return;

  const frag = document.createDocumentFragment();
  const lines = 16;
  for (let i = 0; i < lines; i++) {
    const baseY = 95 + i * 21;
    const hill = Math.max(0, 145 - i * 8);
    const d = `M -20 ${baseY + 40} C 320 ${baseY + 75}, 560 ${baseY + 10}, 780 ${baseY - hill * 0.35} C 960 ${baseY - hill}, 1110 ${baseY - hill * 0.9}, 1260 ${baseY + 15} C 1340 ${baseY + 55}, 1410 ${baseY + 40}, 1460 ${baseY + 25}`;
    frag.appendChild(createSvgEl('path', { d }));
  }
  group.appendChild(frag);
}

/* 5. Responsive Navbar (Modern Web Guidance) */
function initResponsiveNavbar() {
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
  }

  const header = document.getElementById('site-header');
  const inner = header?.querySelector('.header-inner');
  const menu = document.getElementById('site-menu');
  if (!header || !inner || !menu) return;

  let lastCollapsedWidth = 0;

  const measure = () => {
    let wasOpen = false;
    try {
      wasOpen = menu.matches(':popover-open');
    } catch {
      wasOpen = menu.classList.contains(':popover-open');
    }
    header.classList.add('is-measuring');
    header.classList.add('is-wide');
    menu.removeAttribute('popover');

    const fits = inner.scrollWidth <= inner.clientWidth;

    if (fits) {
      header.classList.add('is-wide');
      menu.removeAttribute('popover');
    } else {
      header.classList.remove('is-wide');
      menu.setAttribute('popover', 'auto');
      lastCollapsedWidth = header.clientWidth;
      if (wasOpen && typeof menu.showPopover === 'function') {
        try {
          menu.showPopover();
        } catch {
          // ignore if already open
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  };

  // Close mobile popover when a nav link is clicked
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a') && !header.classList.contains('is-wide') && typeof menu.hidePopover === 'function') {
      try {
        menu.hidePopover();
      } catch {
        // ignore
      }
    }
  });

  const ro = new ResizeObserver(() => {
    if (header.classList.contains('is-wide') || header.clientWidth > lastCollapsedWidth) {
      measure();
    }
  });

  ro.observe(header);
  ro.observe(menu);
  measure();
}

/* 6. Scrollspy, ARIA Current & Dynamic Header Theme */
function initScrollspyAndTheme() {
  const header = document.getElementById('site-header');
  const dotRail = document.getElementById('dot-rail');
  const sections = [...document.querySelectorAll('main .section[id]')];
  const navLinks = [...document.querySelectorAll('#site-menu a, #dot-rail a')];

  const supportsScrollTargetGroup = CSS.supports('scroll-target-group: auto');

  const syncTopBarTheme = () => {
    const probeY = 36;
    const subBands = document.querySelectorAll('.about-upper, .about-lower, .organizers-upper, .tss-track, .partner-lower');
    let activeTheme = null;

    for (const el of subBands) {
      const r = el.getBoundingClientRect();
      if (r.top <= probeY && r.bottom >= probeY) {
        if (el.classList.contains('organizers-upper') || el.classList.contains('about-lower')) {
          activeTheme = 'gold';
        } else {
          activeTheme = el.dataset.theme || 'burgundy';
        }
        break;
      }
    }

    if (!activeTheme) {
      for (const el of sections) {
        const r = el.getBoundingClientRect();
        if (r.top <= probeY && r.bottom >= probeY) {
          activeTheme = el.dataset.theme || 'burgundy';
          break;
        }
      }
    }

    activeTheme = activeTheme || 'burgundy';
    header?.setAttribute('data-theme', activeTheme);
    dotRail?.setAttribute('data-theme', activeTheme);
    document.querySelectorAll('.hero-notch').forEach((n) => n.setAttribute('data-theme', activeTheme));
  };

  window.addEventListener('scroll', syncTopBarTheme, { passive: true });
  syncTopBarTheme();

  const updateTheme = () => syncTopBarTheme();

  const syncAriaCurrent = () => {
    if (!supportsScrollTargetGroup) return;
    const currentMenuLink = document.querySelector('#site-menu a:target-current');
    document.querySelectorAll('#site-menu a').forEach((link) => {
      link.setAttribute('aria-current', link === currentMenuLink ? 'true' : 'false');
    });
    const currentDotLink = document.querySelector('#dot-rail a:target-current');
    document.querySelectorAll('#dot-rail a').forEach((link) => {
      link.setAttribute('aria-current', link === currentDotLink ? 'true' : 'false');
    });
  };

  if (supportsScrollTargetGroup) {
    syncAriaCurrent();
    document.addEventListener('scrollend', syncAriaCurrent, { passive: true });
  }

  // IntersectionObserver for theme switching + fallback scrollspy for browsers without :target-current
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = entry.target.getAttribute('id');
        updateTheme(entry.target);

        if (!supportsScrollTargetGroup) {
          navLinks.forEach((link) => {
            const isActive = link.getAttribute('href') === `#${id}`;
            link.classList.toggle('target-current', isActive);
            link.setAttribute('aria-current', isActive ? 'true' : 'false');
          });
        }
      }
    },
    { rootMargin: '-42% 0px -48% 0px', threshold: 0 }
  );

  sections.forEach((sec) => observer.observe(sec));
}

/* 7. Marquee Pause/Play Control (WCAG 2.2.2) */
function initMarqueeToggle() {
  const toggle = document.getElementById('marquee-toggle');
  const track = document.getElementById('marquee-track');
  if (!toggle || !track) return;

  const pauseIcon = toggle.querySelector('.icon-pause');
  const playIcon = toggle.querySelector('.icon-play');

  toggle.addEventListener('click', () => {
    const paused = track.classList.toggle('is-paused');
    toggle.setAttribute('aria-label', paused ? 'Play scrolling ticker' : 'Pause scrolling ticker');
    toggle.setAttribute('title', paused ? 'Play scrolling ticker' : 'Pause scrolling ticker');
    if (pauseIcon && playIcon) {
      pauseIcon.hidden = paused;
      playIcon.hidden = !paused;
    }
  });
}

/* 8. Native Dialog Progressive Enhancement Fallbacks */
function initDialogs() {
  // Fallback for browsers without Invoker Commands (command="show-modal" / "close")
  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dialog = document.getElementById(btn.dataset.openDialog);
        if (dialog && !dialog.open) dialog.showModal();
      });
    });

    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dialog = btn.closest('dialog');
        dialog?.close();
      });
    });
  }

  // Fallback for closedby="any" (light dismiss on backdrop click)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    });
  }

  // Clear returnValue on close
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });
  });
}

/* 9. Scroll-Driven Snake Ribbon (#home -> #about) */
function initScrollSnake() {
  const path = document.getElementById('about-snake-path');
  const section = document.getElementById('about');
  if (!path || !section) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const totalLen = path.getTotalLength();
  path.style.strokeDasharray = `${totalLen}`;
  path.style.strokeDashoffset = `${totalLen}`;

  let rafPending = false;
  const update = () => {
    rafPending = false;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    // Start drawing as #about enters from the bottom, finish as it settles
    const raw = (vh - rect.top) / (vh * 0.95);
    const progress = Math.max(0, Math.min(1, raw));
    path.style.strokeDashoffset = `${totalLen * (1 - progress)}`;
  };

  const onScroll = () => {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

/* 10. Heavy Damped Smooth Scroll (Lusion-style slow, deliberate scroll) */
function initSmoothScroll() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Only enhance fine-pointer (mouse/trackpad) wheel scrolling; keep native touch smooth
  if (!window.matchMedia('(pointer: fine)').matches) return;

  let currentY = window.scrollY;
  let targetY = window.scrollY;
  let animating = false;
  const WHEEL_MULTIPLIER = 0.52; // Requires more scroll input -> slower, deliberate travel
  const LERP = 0.065;            // Heavy damped easing

  const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const step = () => {
    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.4) {
      currentY = targetY;
      window.scrollTo({ top: currentY, behavior: 'instant' });
      animating = false;
      return;
    }
    currentY += diff * LERP;
    window.scrollTo({ top: currentY, behavior: 'instant' });
    requestAnimationFrame(step);
  };

  window.addEventListener(
    'wheel',
    (e) => {
      // Allow native scroll inside open modals or scrollable popovers
      if (e.target.closest('dialog[open], [popover]:popover-open')) return;
      e.preventDefault();

      // Normalize deltaY across line/page/pixel modes and clamp extreme bursts
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= window.innerHeight;
      dy = Math.max(-180, Math.min(180, dy));

      if (!animating) {
        currentY = window.scrollY;
        targetY = currentY;
      }
      targetY = Math.max(0, Math.min(maxScroll(), targetY + dy * WHEEL_MULTIPLIER));

      if (!animating) {
        animating = true;
        requestAnimationFrame(step);
      }
    },
    { passive: false }
  );

  // Sync if user drags the scrollbar or clicks an anchor link
  window.addEventListener(
    'scroll',
    () => {
      if (!animating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    },
    { passive: true }
  );
}

/* 11. Slow Staggered Fade-In Reveals for All Sections */
function initScrollReveals() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.documentElement.classList.add('has-scroll-reveal');

  const groups = [
    { selector: '.about-title, .about-desc, .about-24-wrap', stagger: 160 },
    { selector: '.pillar-card', stagger: 160 },
    { selector: '.tracks-pill, .track-pane', stagger: 180 },
    { selector: '.timeline-title, .timeline-subtitle', stagger: 140 },
    { selector: '.timeline-row', stagger: 130 },
    { selector: '.organizers-heading, .organizer-row', stagger: 160 },
    { selector: '.partner-title, .partner-copy', stagger: 160 },
    { selector: '.contact-headline, .ready-card, .contact-info-card', stagger: 160 },
  ];

  const allItems = [];
  groups.forEach(({ selector, stagger }) => {
    document.querySelectorAll(selector).forEach((el, idx) => {
      el.classList.add('reveal-item');
      el.style.setProperty('--reveal-delay', `${idx * stagger}ms`);
      allItems.push(el);
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-revealed', entry.isIntersecting);
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
  );

  allItems.forEach((el) => observer.observe(el));
}

/* 12. 3D POV Parallax on Hero Layers (#home) */
function initHero3DParallax() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  const stage = document.querySelector('.hero-stage');
  const bgImg = document.getElementById('hero-bg-img');
  const wordmark = document.querySelector('.hero-center-wordmark');
  const fgImg = document.querySelector('.hero-subject-fg');
  if (!stage || !bgImg || !fgImg) return;

  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let rafId = 0;

  const tick = () => {
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;

    bgImg.style.transform = `translate3d(${(curX * 58.5).toFixed(2)}px, ${(curY * 22.5).toFixed(2)}px, 0) scale(1.14)`;
    if (wordmark) {
      wordmark.style.transform = `translate3d(${(curX * 27).toFixed(2)}px, calc(-50% + ${(curY * 11.25).toFixed(2)}px), 0)`;
    }
    fgImg.style.transform = `translate3d(${(-curX * 18).toFixed(2)}px, ${(-curY * 9).toFixed(2)}px, 0) scale(1.14)`;

    if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  const kick = () => {
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  stage.addEventListener('pointermove', (e) => {
    const rect = stage.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetX = Math.max(-1, Math.min(1, nx));
    targetY = Math.max(-1, Math.min(1, ny));
    kick();
  }, { passive: true });

  stage.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
    kick();
  });
}

/* 13. TiltStackScroll (.tss-track) */
function initTracksScrollDeck() {
  const section = document.querySelector('.tss-track');
  const cards = section ? [...section.querySelectorAll('.tss-card')] : [];
  const curEl = section ? section.querySelector('.tss-cur') : null;
  const railBar = section ? section.querySelector('.tss-rail i') : null;
  if (!section || !cards.length) return;

  const n = cards.length;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const pad2 = (num) => (num < 10 ? '0' : '') + num;

  const pose = (p, i, reduced) => {
    const enter = i === 0 ? 1 : clamp(p - (i - 1), 0, 1);
    const depth = clamp(p - i, 0, 3);
    if (reduced) {
      return {
        y: 0,
        scale: 1,
        rx: 0,
        rz: 0,
        shade: Math.min(depth, 1) * 0.5,
        opacity: enter >= 1 ? 1 : enter,
      };
    }
    const e = easeOut(enter);
    return {
      y: (1 - e) * 130 - depth * 3.2,
      scale: (1 - depth * 0.07) * (0.9 + 0.1 * e),
      rx: (1 - e) * 22 - depth * 9,
      rz: (1 - e) * (i % 2 ? 5 : -5),
      shade: Math.min(depth, 2) * 0.34,
      opacity: depth > 2.6 ? clamp((3 - depth) / 0.4, 0, 1) : 1,
    };
  };

  const toTransform = (q) =>
    `translate3d(0,${q.y.toFixed(3)}%,0) perspective(1400px) rotateX(${q.rx.toFixed(3)}deg) rotateZ(${q.rz.toFixed(3)}deg) scale(${q.scale.toFixed(4)})`;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let rafPending = false;
  let lastShown = -1;

  const apply = (progress) => {
    const p = clamp(progress, 0, 1) * Math.max(0, n - 1);
    const reduced = motionQuery.matches;

    cards.forEach((card, i) => {
      const q = pose(p, i, reduced);
      card.style.transform = toTransform(q);
      card.style.opacity = String(q.opacity);
      card.style.pointerEvents = q.y < 25 && q.opacity > 0.25 ? 'auto' : 'none';
      const shadeEl = card.querySelector('.tss-shade');
      if (shadeEl) shadeEl.style.opacity = String(q.shade);
    });

    const activeIdx = Math.min(n - 1, Math.round(p));
    if (activeIdx !== lastShown && curEl) {
      lastShown = activeIdx;
      curEl.textContent = pad2(activeIdx + 1);
    }
    if (railBar) {
      railBar.style.transform = `scaleX(${clamp(progress, 0, 1).toFixed(4)})`;
    }
  };

  const update = () => {
    rafPending = false;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const totalTravel = Math.max(1, section.offsetHeight - vh);
    const progress = clamp(-rect.top / totalTravel, 0, 1);
    apply(progress);
  };

  const onScroll = () => {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  motionQuery.addEventListener('change', onScroll);
  update();
}

/* 14. WebGL CurvedLensCarousel (#gallery) */
function initGalleryRoundCarousel() {
  initCurvedLensGallery('#gallery');
}

/* 15. Footer Email Form Feedback */
function initFooterForm() {
  const form = document.getElementById('footer-email-form');
  const status = document.getElementById('footer-form-status');
  if (!form || !status) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input[name="email"]');
    if (!input || !input.value.trim()) return;
    status.textContent = `Thanks! We’ll send Only Founders updates to ${input.value.trim()}.`;
    form.reset();
  });
}

/* 16. Spotlight Card Hover (.org-surface, .track-photo-card) */
function initOrganizerSpotlights() {
  const surfaces = document.querySelectorAll('.org-surface, .track-photo-card');
  if (!surfaces.length) return;
  surfaces.forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--spot-x', `${(e.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--spot-y', `${(e.clientY - rect.top).toFixed(1)}px`);
    });
  });
}

/* Initialize */
renderHalftoneSphere();
renderAiTrackGraphic();
renderTimelineDots();
renderContactWaves();
initResponsiveNavbar();
initScrollspyAndTheme();
initMarqueeToggle();
initDialogs();
initScrollSnake();
initSmoothScroll();
initScrollReveals();
initHero3DParallax();
initTracksScrollDeck();
initGalleryRoundCarousel();
initGlimmerValeFooter('#contact');
initFooterForm();
initOrganizerSpotlights();
initMeshTextAll(
  '.hero-center-wordmark, .hero-title, .about-title, .giant-24, .tss-h, .gallery-title, .timeline-title, .collab-title, .organizers-heading, .partner-title, .footer-wordmark'
);

