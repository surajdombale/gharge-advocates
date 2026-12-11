/* Gharge Advocates and Associates — site behaviour (no dependencies). */
(function () {
  'use strict';

  /* Where the appointment form sends inquiries. Leave both empty until the chambers confirm.
     whatsapp: digits with country code, e.g. "919800000000". email: e.g. "chambers@example.in".
     If both are set, WhatsApp is used. */
  var CONFIG = {
    whatsapp: '',
    email: ''
  };

  var root = document.documentElement;
  var STORE_KEY = 'gaa-disclaimer-accepted';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function store(value) {
    try {
      if (value) sessionStorage.setItem(STORE_KEY, value);
      else sessionStorage.removeItem(STORE_KEY);
    } catch (e) { /* storage unavailable: acceptance lasts for this page view only */ }
  }

  function scrollToEl(el) {
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------------- Scroll reveal ---------------- */
  var revealStarted = false;
  function startReveal() {
    if (revealStarted) return;
    revealStarted = true;
    var items = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Bar Council disclaimer ---------------- */
  var modal = document.getElementById('disclaimer');
  var views = modal ? modal.querySelectorAll('[data-view]') : [];
  var background = ['.skip-link', '.preview-strip', '.site-header', 'main', '.site-footer', '.to-top']
    .map(function (s) { return document.querySelector(s); })
    .filter(Boolean);
  var lastFocus = null;

  function setInert(on) {
    background.forEach(function (el) {
      if (on) { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
      else { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
    });
  }

  function showView(name) {
    Array.prototype.forEach.call(views, function (v) { v.hidden = v.getAttribute('data-view') !== name; });
    var current = modal.querySelector('[data-view="' + name + '"]');
    var target = name === 'declined'
      ? current.querySelector('.disclaimer__title')
      : current.querySelector('[data-disclaimer="agree"]');
    if (target) target.focus({ preventScroll: true });
    modal.querySelector('.disclaimer__panel').scrollTop = 0;
  }

  function openDisclaimer() {
    lastFocus = document.activeElement;
    root.classList.add('modal-open');
    if (root.classList.contains('disclaimer-ok')) root.classList.add('disclaimer-reopen');
    setInert(true);
    showView('notice');
  }

  function acceptDisclaimer() {
    store('yes');
    root.classList.add('disclaimer-ok');
    root.classList.remove('disclaimer-reopen', 'modal-open');
    setInert(false);
    startReveal();
    if (lastFocus && lastFocus !== document.body && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  function declineDisclaimer() {
    store(null);
    root.classList.remove('disclaimer-ok', 'disclaimer-reopen');
    root.classList.add('modal-open');
    setInert(true);
    showView('declined');
  }

  if (modal) {
    modal.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-disclaimer]');
      if (!btn) return;
      var action = btn.getAttribute('data-disclaimer');
      if (action === 'agree') acceptDisclaimer();
      else if (action === 'decline') declineDisclaimer();
      else if (action === 'review') showView('notice');
    });

    // Keep keyboard focus inside the dialog while it is open; Escape does not dismiss it.
    modal.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var view = modal.querySelector('[data-view]:not([hidden])');
      var focusables = view.querySelectorAll('button');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !view.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    });

    document.querySelectorAll('[data-disclaimer="open"]').forEach(function (btn) {
      btn.addEventListener('click', openDisclaimer);
    });

    if (!root.classList.contains('disclaimer-ok')) {
      root.classList.add('modal-open');
      setInert(true);
      showView('notice');
    } else {
      startReveal();
    }
  } else {
    startReveal();
  }

  /* ---------------- Header: drawer menu, scrolled state, current section ---------------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  var toTop = document.querySelector('.to-top');

  function setNav(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    root.classList.toggle('nav-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () { setNav(toggle.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
    document.querySelectorAll('[data-nav-close]').forEach(function (el) { el.addEventListener('click', function () { setNav(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setNav(false); toggle.focus(); } });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (mq) { if (mq.matches) setNav(false); });
  }

  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 8);
    if (toTop) toTop.classList.toggle('is-visible', y > 700);
    // Above the first section nothing is "current"
    var first = document.getElementById('about');
    if (first && nav && y < first.offsetTop - window.innerHeight / 2) {
      nav.querySelectorAll('a.is-current').forEach(function (a) { a.classList.remove('is-current'); });
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if ('IntersectionObserver' in window && nav) {
    var links = {};
    nav.querySelectorAll('a[href^="#"]:not(.btn)').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        Object.keys(links).forEach(function (id) { links[id].classList.toggle('is-current', id === entry.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  /* ---------------- Advocate profile pop-ups (<dialog>) ---------------- */
  document.querySelectorAll('[data-open-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var dlg = document.getElementById(btn.getAttribute('data-open-dialog'));
      if (!dlg) return;
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
      root.classList.add('modal-open');
    });
  });

  document.querySelectorAll('dialog.profile').forEach(function (dlg) {
    dlg.addEventListener('close', function () { root.classList.remove('modal-open'); });
    // Click on the dimmed backdrop closes the pop-up
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) {
        var r = dlg.getBoundingClientRect();
        var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) dlg.close();
      }
    });
    dlg.querySelectorAll('[data-close-dialog]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        var href = el.getAttribute('href');
        if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
        root.classList.remove('modal-open');
        if (href && href.charAt(0) === '#') {
          e.preventDefault();
          var target = document.querySelector(href);
          if (target) { scrollToEl(target); highlightForm(); }
        }
      });
    });
  });

  /* ---------------- Practice areas ---------------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.practice__index [role="tab"]'));
  var areas = Array.prototype.slice.call(document.querySelectorAll('.area'));
  var desktop = window.matchMedia('(min-width: 901px)');

  function selectArea(key, focus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-area') === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    areas.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-area-panel') === key); });
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectArea(tab.getAttribute('data-area'), false); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectArea(next.getAttribute('data-area'), true); }
    });
  });

  areas.forEach(function (area) {
    var btn = area.querySelector('.area__toggle');
    btn.addEventListener('click', function () {
      if (desktop.matches) return;
      var open = !area.classList.contains('is-open');
      area.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  // ARIA roles differ by layout: tabs + tabpanels on desktop, plain accordion on small screens.
  function applyLayout() {
    areas.forEach(function (area) {
      var btn = area.querySelector('.area__toggle');
      if (desktop.matches) {
        area.setAttribute('role', 'tabpanel');
        btn.tabIndex = -1;
      } else {
        area.removeAttribute('role');
        btn.removeAttribute('tabindex');
        btn.setAttribute('aria-expanded', String(area.classList.contains('is-open')));
      }
    });
  }
  if (desktop.addEventListener) desktop.addEventListener('change', applyLayout);
  else if (desktop.addListener) desktop.addListener(applyLayout);
  applyLayout();

  /* ---------------- Appointment form ---------------- */
  var form = document.getElementById('inquiry');
  var status = document.getElementById('inquiry-status');
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function highlightForm() {
    if (!form) return;
    form.classList.remove('is-highlight');
    void form.offsetWidth; // restart the animation
    form.classList.add('is-highlight');
  }

  function showToast(text) {
    if (!toast) return;
    toast.querySelector('.toast__text').textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 6000);
  }
  if (toast) toast.querySelector('.toast__close').addEventListener('click', function () { toast.hidden = true; });

  // "Request Appointment" buttons in each practice area pre-select the category
  document.querySelectorAll('[data-enquire]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var select = document.getElementById('f-category');
      if (select) select.value = btn.getAttribute('data-enquire');
      var target = document.getElementById('appointment');
      if (target) scrollToEl(target);
      highlightForm();
      setTimeout(function () { var n = document.getElementById('f-name'); if (n) n.focus({ preventScroll: true }); }, reduceMotion ? 0 : 700);
    });
  });

  // Header / hero links to #appointment also get the highlight
  document.querySelectorAll('a[href="#appointment"]:not([data-close-dialog])').forEach(function (a) {
    a.addEventListener('click', function () { setTimeout(highlightForm, 300); });
  });

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.classList.remove('is-error');
      status.textContent = '';

      var firstInvalid = null;
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.willValidate) return;
        var bad = !el.checkValidity() || (el.type !== 'checkbox' && el.required && el.value.trim() === '');
        if (el.type !== 'checkbox') el.setAttribute('aria-invalid', String(bad));
        if (bad && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) {
        status.classList.add('is-error');
        status.textContent = firstInvalid.type === 'checkbox'
          ? 'Please confirm that you have read the disclaimer and the note above.'
          : 'Please complete all fields before submitting.';
        firstInvalid.focus();
        return;
      }

      var data = new FormData(form);
      var text = [
        'Chamber appointment request',
        'Name: ' + data.get('name').trim(),
        'Phone / Email: ' + data.get('contact').trim(),
        'Category: ' + data.get('category'),
        'Summary: ' + data.get('summary').trim()
      ].join('\n');

      if (CONFIG.whatsapp) {
        window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
        showToast('Your request has been prepared in WhatsApp. Please send it from there.');
      } else if (CONFIG.email) {
        window.location.href = 'mailto:' + CONFIG.email +
          '?subject=' + encodeURIComponent('Chamber appointment request: ' + data.get('category')) +
          '&body=' + encodeURIComponent(text);
        showToast('Your request has been prepared in your email application. Please send it from there.');
      } else {
        showToast('This form is a preview and is not yet connected. Inquiries will be accepted once the chambers confirm their contact details.');
      }
    });

    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim() !== '') {
        e.target.setAttribute('aria-invalid', 'false');
      }
    });
  }

  /* ---------------- Footer year ---------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
