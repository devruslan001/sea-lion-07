/* SEA LION 07 — concept
   Each feature is a small function; init() wires them up. */

(function () {
  'use strict';

  /* ---------- Header: solid background after 40px ---------- */
  function initHeader() {
    const header = document.querySelector('[data-header]');
    if (!header) return;

    const THRESHOLD = 40;
    const update = () => {
      header.classList.toggle('is-scrolled', window.scrollY > THRESHOLD);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  /* ---------- Burger: full-screen mobile menu ---------- */
  function initBurger() {
    const burger = document.querySelector('[data-burger]');
    const nav = document.getElementById('site-nav');
    const label = document.querySelector('[data-burger-label]');
    if (!burger || !nav) return;

    const setOpen = (open) => {
      burger.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('is-locked', open);
      // keep Tab inside the open menu: page behind it becomes inert
      document.querySelectorAll('main, footer').forEach((el) => { el.inert = open; });
      if (label) label.textContent = open ? 'Close menu' : 'Open menu';
    };

    burger.addEventListener('click', () => {
      setOpen(burger.getAttribute('aria-expanded') !== 'true');
    });

    // close after choosing a link
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });

    // close with Escape and return focus to the button
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        burger.focus();
      }
    });

    // if the window grows past the mobile breakpoint, reset the menu
    window.matchMedia('(min-width: 961px)').addEventListener('change', (mq) => {
      if (mq.matches) setOpen(false);
    });
  }

  /* ---------- Gallery: one component for Hero and Interior ----------
     Markup contract (all inside [data-gallery]):
       [data-gallery-slide]   — slides; optional data-caption="..."
       [data-gallery-prev] / [data-gallery-next] — arrow buttons
       [data-gallery-dots]    — empty container, dots are generated
       [data-gallery-caption] — optional, shows current slide caption
       [data-gallery-stage]   — area that listens for swipes
     data-gallery-keys="global" → arrow keys work while the gallery is on
     screen; otherwise only when focus is inside the gallery. */
  function initGallery(root) {
    const slides = Array.from(root.querySelectorAll('[data-gallery-slide]'));
    if (slides.length < 2) return;

    const prevBtn = root.querySelector('[data-gallery-prev]');
    const nextBtn = root.querySelector('[data-gallery-next]');
    const dotsBox = root.querySelector('[data-gallery-dots]');
    const caption = root.querySelector('[data-gallery-caption]');
    const stage = root.querySelector('[data-gallery-stage]') || root;
    const total = slides.length;
    let current = 0;

    // dots
    const dots = slides.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'gallery__dot';
      dot.setAttribute('aria-label', `Show image ${i + 1} of ${total}`);
      dot.addEventListener('click', () => go(i));
      if (dotsBox) dotsBox.appendChild(dot);
      return dot;
    });

    // accessible slide labels
    slides.forEach((slide, i) => {
      slide.setAttribute('role', 'group');
      slide.setAttribute('aria-roledescription', 'slide');
      slide.setAttribute('aria-label', `${i + 1} of ${total}`);
    });

    function go(index) {
      current = (index + total) % total;          // loops both ways
      slides.forEach((slide, i) => {
        const active = i === current;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
      });
      dots.forEach((dot, i) => {
        dot.setAttribute('aria-current', String(i === current));
      });
      if (caption) caption.textContent = slides[current].dataset.caption || '';
    }

    const prev = () => go(current - 1);
    const next = () => go(current + 1);

    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);

    // keyboard
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') { prev(); e.preventDefault(); }
      if (e.key === 'ArrowRight') { next(); e.preventDefault(); }
    };

    if (root.dataset.galleryKeys === 'global') {
      let onScreen = false;
      new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; },
        { threshold: 0.5 }).observe(root);

      document.addEventListener('keydown', (e) => {
        const typing = e.target.closest('input, textarea, select, [contenteditable]');
        const otherGallery = e.target.closest('[data-gallery]');
        if (onScreen && !typing && (!otherGallery || otherGallery === root)) onKey(e);
      });
    } else {
      root.addEventListener('keydown', onKey);
    }

    // swipe (pointer events cover touch, pen and mouse drag)
    const SWIPE = 40;
    let startX = null;
    let startY = 0;

    stage.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
      startY = e.clientY;
    });
    stage.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      startX = null;
      if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) {
        dx < 0 ? next() : prev();
      }
    });
    stage.addEventListener('pointercancel', () => { startX = null; });
    // stop the browser's native image drag from hijacking a mouse swipe
    stage.addEventListener('dragstart', (e) => e.preventDefault());

    go(0);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canObserve = 'IntersectionObserver' in window;

  /* ---------- Key figures: count up once when visible ---------- */
  function initCounters() {
    const items = document.querySelectorAll('[data-count]');
    if (!items.length || reducedMotion || !canObserve) return; // final values are already in HTML

    const DURATION = 1000;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const format = (el, value) => value.toFixed(Number(el.dataset.decimals || 0));

    const run = (el) => {
      const target = parseFloat(el.dataset.count);
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min((now - start) / DURATION, 1);
        el.textContent = format(el, target * easeOut(t));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        run(entry.target);
      });
    }, { threshold: 0.6 });

    items.forEach((el) => {
      el.textContent = format(el, 0);
      observer.observe(el);
    });
  }

  /* ---------- Section reveal: one fade per block, once ---------- */
  function initReveal() {
    const blocks = document.querySelectorAll('[data-reveal]');
    if (!blocks.length || reducedMotion || !canObserve) return; // content just stays visible

    document.documentElement.classList.add('js-reveal');

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });

    blocks.forEach((el) => observer.observe(el));
  }

  /* ---------- Order form: client-side checks, nothing is sent ---------- */
  function initOrderForm() {
    const form = document.querySelector('[data-order-form]');
    if (!form) return;

    const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    // one rule per field: returns an error message or ''
    const rules = {
      name:    (v) => (v ? '' : 'Please enter your name.'),
      email:   (v) => (!v ? 'Please enter your email.'
                     : EMAIL.test(v) ? '' : 'This email doesn’t look right — check for typos.'),
      country: (v) => (v ? '' : 'Please choose a country.'),
      trim:    (v) => (v ? '' : 'Please choose a trim.'),
    };

    const fields = Object.keys(rules).map((name) => form.elements[name]);

    function check(field) {
      const message = rules[field.name](field.value.trim());
      const error = document.getElementById(field.getAttribute('aria-describedby'));
      field.setAttribute('aria-invalid', String(Boolean(message)));
      if (error) error.textContent = message;
      return !message;
    }

    fields.forEach((field) => {
      // after a field was marked invalid, re-check it live so the error clears while typing
      const recheck = () => {
        if (field.getAttribute('aria-invalid') === 'true') check(field);
      };
      field.addEventListener('input', recheck);
      field.addEventListener('change', recheck);
      // a field the user filled and left is checked right away
      field.addEventListener('blur', () => {
        if (field.value.trim()) check(field);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();                                  // concept: never send
      const invalid = fields.filter((field) => !check(field));

      if (invalid.length) {
        invalid[0].focus();
        return;
      }

      const message = document.createElement('p');
      message.className = 'order__success';
      message.setAttribute('role', 'status');
      message.tabIndex = -1;
      message.textContent = 'Thank you. This is a concept site, no data was sent.';
      form.replaceWith(message);
      message.focus();
    });
  }

  function init() {
    initOrderForm();
    initReveal();
    initCounters();
    initHeader();
    initBurger();
    document.querySelectorAll('[data-gallery]').forEach(initGallery);
  }

  init();
})();
