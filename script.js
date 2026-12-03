document.documentElement.classList.remove('no-js');
document.documentElement.classList.add('js');

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { setMenu(false); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); toggle.focus(); } });
    document.addEventListener('click', function (e) { if (!e.target.closest('.site-header')) { setMenu(false); } });
  }

  // Header shadow once the page is scrolled
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Scroll reveal with a small stagger between siblings
  var revealSel = '.sec-head, .offers-head, .why-head, .team-head, .gallery-item, .area-card, .svc-card, .price-card, .price-note, .offer, ' +
    '.how-panel, .step, .review, .grev-sum, .form-card, .faq-item, .locate-info, .paybar-text, .paybar-cta, .chips li';
  var targets = document.querySelectorAll(revealSel);
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (el) {
      var sibs = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) { return c.matches(revealSel); }) : [];
      el.style.transitionDelay = (Math.min(sibs.indexOf(el), 5) * 90) + 'ms';
      el.classList.add('js-reveal');
      io.observe(el);
    });
  }

  // Highlight the nav link of the section in view (home page)
  var navLinks = document.querySelectorAll('.nav a[href*="#"]');
  if ('IntersectionObserver' in window && navLinks.length) {
    var map = {};
    navLinks.forEach(function (a) { map[a.getAttribute('href').split('#')[1]] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var a = map[e.target.id];
        if (a && e.isIntersecting) {
          navLinks.forEach(function (l) { l.classList.remove('is-active'); });
          a.classList.add('is-active');
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) { spy.observe(s); } });
  }

  // FAQ accordion: collapse after load; answers stay in the DOM
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var btn = item.querySelector('.faq-trigger');
    if (!btn) { return; }
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      if (open) {
        // accordion: opening one answer closes the others in the same list
        var list = item.closest('.faq-list') || document;
        list.querySelectorAll('.faq-item.is-open').forEach(function (other) {
          if (other === item) { return; }
          other.classList.remove('is-open');
          var ob = other.querySelector('.faq-trigger');
          if (ob) { ob.setAttribute('aria-expanded', 'false'); }
        });
      }
    });
  });

  // Team carousel arrows (home page only)
  var track = document.getElementById('team-track');
  document.querySelectorAll('[data-team-scroll]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!track) { return; }
      var dir = Number(b.getAttribute('data-team-scroll'));
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  // Reviews carousel arrows (home page only)
  var revTrack = document.getElementById('reviews-track');
  document.querySelectorAll('[data-rev-scroll]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!revTrack) { return; }
      var dir = Number(b.getAttribute('data-rev-scroll'));
      revTrack.scrollBy({ left: dir * revTrack.clientWidth * 0.9 });
    });
  });

  // Reviews: custom horizontal scrollbar (same look on desktop and mobile)
  if (revTrack) {
    var bar = document.createElement('div');
    bar.className = 'rev-bar';
    bar.setAttribute('aria-hidden', 'true');
    var thumb = document.createElement('div');
    thumb.className = 'rev-thumb';
    bar.appendChild(thumb);
    revTrack.parentNode.appendChild(bar);

    var syncBar = function () {
      var max = revTrack.scrollWidth - revTrack.clientWidth;
      bar.hidden = max <= 1;
      if (bar.hidden) { return; }
      var inner = bar.clientWidth;
      var w = Math.max(48, inner * revTrack.clientWidth / revTrack.scrollWidth);
      thumb.style.width = w + 'px';
      thumb.style.left = ((inner - w) * revTrack.scrollLeft / max) + 'px';
    };
    var setFromX = function (x, grab) {
      var rect = bar.getBoundingClientRect();
      var w = thumb.offsetWidth;
      var pos = Math.min(Math.max(x - rect.left - grab, 0), rect.width - w);
      var max = revTrack.scrollWidth - revTrack.clientWidth;
      var prev = revTrack.style.scrollBehavior;
      revTrack.style.scrollBehavior = 'auto';
      revTrack.style.scrollSnapType = 'none';
      revTrack.scrollLeft = (rect.width - w) ? max * pos / (rect.width - w) : 0;
      revTrack.style.scrollBehavior = prev;
    };
    var grabX = 0;
    bar.addEventListener('pointerdown', function (e) {
      var t = thumb.getBoundingClientRect();
      grabX = (e.target === thumb) ? e.clientX - t.left : t.width / 2;
      bar.classList.add('is-drag');
      bar.setPointerCapture(e.pointerId);
      setFromX(e.clientX, grabX);
      e.preventDefault();
    });
    bar.addEventListener('pointermove', function (e) {
      if (bar.classList.contains('is-drag')) { setFromX(e.clientX, grabX); }
    });
    var endDrag = function () {
      bar.classList.remove('is-drag');
      revTrack.style.scrollSnapType = '';
    };
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);

    revTrack.addEventListener('scroll', syncBar, { passive: true });
    window.addEventListener('resize', syncBar);
    window.addEventListener('load', syncBar);
    syncBar();
  }

  // Reviews: clamp long text and add a "Read more" toggle
  function setupReadMore() {
    document.querySelectorAll('.rev-text').forEach(function (p) {
      var btn = p.parentNode.querySelector('.rev-more');
      if (p.dataset.expanded === '1') { return; }
      p.classList.add('is-clamped');
      var overflows = p.scrollHeight > p.clientHeight + 1;
      if (!overflows) {
        p.classList.remove('is-clamped');
        if (btn) { btn.remove(); }
        return;
      }
      if (btn) { return; }
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rev-more';
      btn.textContent = 'Read more';
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', function () {
        var open = p.dataset.expanded === '1';
        p.dataset.expanded = open ? '0' : '1';
        p.classList.toggle('is-clamped', open);
        btn.textContent = open ? 'Read more' : 'Show less';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
      p.parentNode.appendChild(btn);
    });
  }
  setupReadMore();
  window.addEventListener('load', setupReadMore);
  var rmTimer;
  window.addEventListener('resize', function () {
    clearTimeout(rmTimer);
    rmTimer = setTimeout(setupReadMore, 150);
  });

  // Print a single offer card (home page only)
  function clearPrint() {
    document.querySelectorAll('.offer.printing').forEach(function (el) { el.classList.remove('printing'); });
  }
  window.addEventListener('afterprint', clearPrint);
  document.querySelectorAll('[data-print]').forEach(function (b) {
    b.addEventListener('click', function () {
      var card = b.closest('.offer');
      if (!card) { return; }
      card.classList.add('printing');
      window.print();
      clearPrint();
    });
  });

  // Styled dropdown: replaces the look of <select>, keeps it as the source of truth
  document.querySelectorAll('.field select').forEach(function (sel) {
    var wrap = document.createElement('div');
    wrap.className = 'select';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('select-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');

    var label = document.querySelector('label[for="' + sel.id + '"]');
    if (label && !label.id) { label.id = sel.id + '-label'; }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'select-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', sel.id + '-list');
    if (label) { btn.setAttribute('aria-labelledby', label.id + ' ' + sel.id + '-value'); }
    var value = document.createElement('span');
    value.className = 'select-value';
    value.id = sel.id + '-value';
    btn.appendChild(value);

    var list = document.createElement('ul');
    list.className = 'select-list';
    list.id = sel.id + '-list';
    list.setAttribute('role', 'listbox');
    if (label) { list.setAttribute('aria-labelledby', label.id); }

    var items = Array.prototype.map.call(sel.options, function (opt, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.id = sel.id + '-opt-' + i;
      li.textContent = opt.text;
      if (opt.value === '') { li.className = 'is-placeholder'; }
      li.addEventListener('mousedown', function (e) { e.preventDefault(); });
      li.addEventListener('click', function () { choose(i); });
      li.addEventListener('mousemove', function () { setActive(i); });
      list.appendChild(li);
      return li;
    });
    wrap.appendChild(btn);
    wrap.appendChild(list);

    var active = 0;
    function render() {
      var o = sel.options[sel.selectedIndex];
      value.textContent = o ? o.text : '';
      btn.classList.toggle('is-placeholder', !o || o.value === '');
      items.forEach(function (li, i) { li.setAttribute('aria-selected', String(i === sel.selectedIndex)); });
    }
    function setActive(i) {
      active = Math.max(0, Math.min(items.length - 1, i));
      items.forEach(function (li, j) { li.classList.toggle('is-active', j === active); });
      btn.setAttribute('aria-activedescendant', items[active].id);
      var el = items[active];
      if (el.offsetTop < list.scrollTop) { list.scrollTop = el.offsetTop - 6; }
      else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) { list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight + 6; }
    }
    function isOpen() { return wrap.classList.contains('is-open'); }
    function open() {
      wrap.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      setActive(sel.selectedIndex < 0 ? 0 : sel.selectedIndex);
      // Keep the whole list above the sticky mobile call bar / bottom of the screen
      var bar = document.querySelector('.mobile-bar');
      var barH = bar && getComputedStyle(bar).display !== 'none' ? bar.offsetHeight : 0;
      var overflow = list.getBoundingClientRect().bottom - (window.innerHeight - barH - 12);
      if (overflow > 0) { window.scrollBy({ top: overflow, behavior: reduceMotion ? 'auto' : 'smooth' }); }
    }
    function close() {
      wrap.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      btn.removeAttribute('aria-activedescendant');
    }
    function choose(i) {
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      render();
      close();
      btn.focus();
    }

    btn.addEventListener('click', function () { if (isOpen()) { close(); } else { open(); } });
    btn.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        if (!isOpen()) { open(); } else { setActive(active + (k === 'ArrowDown' ? 1 : -1)); }
      } else if (k === 'Home' && isOpen()) { e.preventDefault(); setActive(0); }
      else if (k === 'End' && isOpen()) { e.preventDefault(); setActive(items.length - 1); }
      else if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        if (isOpen()) { choose(active); } else { open(); }
      } else if (k === 'Escape' && isOpen()) { e.preventDefault(); close(); }
      else if (k === 'Tab') { close(); }
      else if (k.length === 1 && /\S/.test(k)) {
        var start = isOpen() ? active + 1 : sel.selectedIndex + 1;
        for (var n = 0; n < items.length; n++) {
          var idx = (start + n) % items.length;
          if (items[idx].textContent.charAt(0).toLowerCase() === k.toLowerCase()) {
            if (isOpen()) { setActive(idx); } else { choose(idx); }
            break;
          }
        }
      }
    });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) { close(); } });
    if (label) { label.addEventListener('click', function (e) { e.preventDefault(); btn.focus(); }); }
    if (sel.form) { sel.form.addEventListener('reset', function () { setTimeout(render, 0); }); }
    render();
  });

  // Contact form
  var form = document.getElementById('lead-form');
  if (form) {
    var status = document.getElementById('form-status');
    var btn = form.querySelector('button[type="submit"]');

    var CONFIG = {
      ENDPOINT_URL: '/api/send-email', // served by server.js (same domain)
      MOCK_MODE: false
    };

    function sendRequest(payload) {
      if (CONFIG.MOCK_MODE) {
        return new Promise(function (resolve) {
          setTimeout(function () { console.log('Form payload ready for Brevo:', payload); resolve(); }, 800);
        });
      }
      return fetch(CONFIG.ENDPOINT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) { throw new Error('Server responded with status ' + res.status); }
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      if (fd.get('_gotcha')) { return; } // bot caught by honeypot
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var payload = {
        name: String(fd.get('name') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        service: fd.get('service') || 'General Inquiry',
        message: String(fd.get('message') || '').trim() || 'No additional details provided.',
        pageUrl: window.location.href,
        submittedAt: new Date().toISOString()
      };
      if (!payload.name || !payload.phone || !payload.email) {
        status.className = 'form-status err';
        status.textContent = 'Please fill in all required fields (Name, Phone, Email).';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Sending…';
      status.className = 'form-status';
      status.textContent = '';
      sendRequest(payload).then(function () {
        form.reset();
        status.className = 'form-status ok';
        status.textContent = 'Got it! We’ve received your request and will be in touch shortly.';
      }).catch(function (err) {
        console.error('Submission error:', err);
        status.className = 'form-status err';
        status.textContent = 'Something went wrong. Please try again or call us.';
      }).then(function () {
        btn.disabled = false;
        btn.textContent = 'Send request';
      });
    });
  }
  // Photo gallery lightbox (gallery page only): opens in the same tab, arrows / swipe / keyboard to browse
  var galLinks = Array.prototype.slice.call(document.querySelectorAll('.gallery-masonry a'));
  if (galLinks.length && typeof HTMLDialogElement === 'function') {
    var lb = document.createElement('dialog');
    lb.className = 'lightbox';
    lb.setAttribute('aria-label', 'Photo viewer');
    lb.innerHTML =
      '<div class="lb-stage">' +
      '<button type="button" class="lb-btn lb-close" aria-label="Close photo viewer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<button type="button" class="lb-btn lb-next" aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<figure class="lb-fig"><img class="lb-img" alt=""><figcaption class="lb-cap"></figcaption></figure>' +
      '</div>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector('.lb-img');
    var lbCap = lb.querySelector('.lb-cap');
    var lbIndex = 0, lastFocus = null;

    function lbShow(i) {
      lbIndex = (i + galLinks.length) % galLinks.length;
      var a = galLinks[lbIndex];
      var thumb = a.querySelector('img');
      var cap = a.querySelector('figcaption');
      lbImg.src = a.getAttribute('href');
      lbImg.alt = thumb ? thumb.alt : '';
      lbCap.textContent = (cap ? cap.textContent : '') + '  ·  ' + (lbIndex + 1) + ' / ' + galLinks.length;
      [lbIndex + 1, lbIndex - 1].forEach(function (n) {
        var pre = new Image();
        pre.src = galLinks[(n + galLinks.length) % galLinks.length].getAttribute('href');
      });
    }
    galLinks.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) { return; }
        e.preventDefault();
        lastFocus = a;
        lbShow(i);
        lb.showModal();
        document.documentElement.classList.add('lb-open');
      });
    });
    lb.querySelector('.lb-close').addEventListener('click', function () { lb.close(); });
    lb.querySelector('.lb-prev').addEventListener('click', function () { lbShow(lbIndex - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { lbShow(lbIndex + 1); });
    lb.addEventListener('click', function (e) {
      // click on the dark area (not the image or a button) closes
      if (e.target === lb || e.target.classList.contains('lb-stage') || e.target.classList.contains('lb-fig')) { lb.close(); }
    });
    lb.addEventListener('close', function () {
      document.documentElement.classList.remove('lb-open');
      lbImg.removeAttribute('src');
      if (lastFocus) { lastFocus.focus(); }
    });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); lbShow(lbIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); lbShow(lbIndex + 1); }
    });
    var tx = null;
    lb.addEventListener('touchstart', function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (tx === null) { return; }
      var dx = e.changedTouches[0].clientX - tx;
      tx = null;
      if (Math.abs(dx) > 50) { lbShow(lbIndex + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
  }
  // Map location tabs (Mississauga / Etobicoke)
  var mapTabs = document.querySelectorAll('.map-tab');
  if (mapTabs.length) {
    var mapFrames = document.querySelectorAll('.locate-map iframe');
    var locRows = document.querySelectorAll('.locate-list [data-loc]');
    // Show the map and the phone / address / hours of the chosen city only
    var showLocation = function (i) {
      mapFrames.forEach(function (f, k) { f.hidden = k !== i; });
      locRows.forEach(function (r) { r.hidden = Number(r.getAttribute('data-loc')) !== i; });
    };
    mapTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var i = Number(tab.getAttribute('data-map'));
        mapTabs.forEach(function (t, k) {
          t.classList.toggle('is-active', k === i);
          t.setAttribute('aria-pressed', k === i ? 'true' : 'false');
        });
        showLocation(i);
      });
    });
    showLocation(0);
  }
})();
