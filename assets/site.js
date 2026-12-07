/* =========================================================
   SINGLE-PAGE SHELL — routing, in-place view switching,
   reading progress, nav state, dropdown, lightbox.
   The three case studies and the home page live in one
   document; this file owns everything the header does.
   ========================================================= */
(function () {
  'use strict';

  var body = document.body;
  var shell = document.getElementById('shell');
  var bar = document.getElementById('bar');
  var views = {};
  var links = Array.prototype.slice.call(document.querySelectorAll('#navlinks a'));
  var drop = document.getElementById('navDrop');
  var active = 'home';

  Array.prototype.forEach.call(document.querySelectorAll('.view'), function (el) {
    views[el.getAttribute('data-view')] = el;
  });

  /* ---------- routing ---------- */
  function parseHash(hash) {
    var h = (hash === undefined ? location.hash : hash).replace(/^#/, '');
    if (!h) return { view: 'home', chapter: null };
    var parts = h.split('/');
    var v = parts[0];
    if (!views[v]) v = 'home';
    return { view: v, chapter: parts[1] || null };
  }

  function headerOffset() {
    return shell ? shell.getBoundingClientRect().height : 0;
  }

  /* the stylesheet sets scroll-behavior:smooth, so an instant jump has to
     switch it off for the duration of the call */
  function jump(y, smooth) {
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    if (!smooth) root.style.scrollBehavior = 'auto';
    if (smooth && window.scrollTo) window.scrollTo({ top: y, behavior: 'smooth' });
    else window.scrollTo(0, y);
    if (!smooth) root.style.scrollBehavior = prev;
  }

  function show(route, smooth) {
    var v = route.view;
    if (!views[v]) return;

    Object.keys(views).forEach(function (k) {
      if (k === v) views[k].removeAttribute('hidden');
      else views[k].setAttribute('hidden', '');
    });

    /* the project palette lives on the body, so the chrome changes with it */
    var proj = views[v].getAttribute('data-project');
    if (proj) body.setAttribute('data-project', proj);
    else body.removeAttribute('data-project');

    active = v;
    navState();

    var target = route.chapter
      ? document.getElementById(v + '-' + route.chapter)
      : null;
    if (target) {
      var y = target.getBoundingClientRect().top + window.pageYOffset
            - headerOffset() - 12;
      jump(y, smooth);
    } else {
      jump(0, false);
    }
    update();
  }

  /* ---------- header state ---------- */
  function navState() {
    links.forEach(function (a) { a.classList.remove('on'); });
    if (drop) drop.classList.toggle('is-current', active !== 'home');
  }

  /* ---------- progress + section spy ---------- */
  function update() {
    var view = views[active];
    if (!view) return;

    if (bar) {
      var top = view.getBoundingClientRect().top + window.pageYOffset;
      var span = view.offsetHeight - window.innerHeight;
      var p = span > 0 ? ((window.pageYOffset - top) / span) * 100 : 0;
      bar.style.width = Math.min(100, Math.max(0, p)) + '%';
    }

    /* About / Contact light up when their section is the one being read;
       exactly one nav item is underlined at a time */
    links.forEach(function (a) { a.classList.remove('on'); });
    if (active === 'home') {
      var y = window.pageYOffset + headerOffset() + 120;
      var current = null;
      var last = null;
      links.forEach(function (a) {
        var m = (a.getAttribute('href') || '').match(/^#home\/(.+)$/);
        if (!m) return;
        last = a;
        var el = document.getElementById('home-' + m[1]);
        if (el && el.getBoundingClientRect().top + window.pageYOffset <= y) current = a;
      });
      /* at the very bottom of the page the last section is the one on screen */
      var atBottom = window.pageYOffset + window.innerHeight
        >= document.documentElement.scrollHeight - 2;
      if (atBottom && last) current = last;
      if (current) current.classList.add('on');
      else {
        var homeLink = links.filter(function (a) {
          return (a.getAttribute('href') || '') === '#home';
        })[0];
        if (homeLink) homeLink.classList.add('on');
      }
    }
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { update(); ticking = false; });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- hash routing ---------- */
  window.addEventListener('hashchange', function () {
    var r = parseHash();
    show(r, r.view === active);   /* smooth only inside the same view */
  });

  /* clicking the link of the current route still has to act */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href === '#') return;
    if (location.hash === href) {
      e.preventDefault();
      show(parseHash(), false);
    }
  });

  /* ---------- selected work dropdown ---------- */
  if (drop) {
    var dbtn = drop.querySelector('.nav-drop-btn');
    dbtn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var open = drop.classList.toggle('open');
      dbtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    drop.querySelectorAll('.nav-drop-menu a').forEach(function (a) {
      a.addEventListener('click', function () {
        drop.classList.remove('open');
        dbtn.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', function (e) {
      if (!drop.contains(e.target)) {
        drop.classList.remove('open');
        dbtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        drop.classList.remove('open');
        dbtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- lightbox ---------- */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  var lbLabel = document.getElementById('lbLabel');
  var lbClose = document.getElementById('lbClose');
  var lastFocus = null;
  var activeImage = null;
  var activeImageSrc = '';

  function openLb(src, alt, image) {
    lastFocus = document.activeElement;
    activeImage = image || null;
    activeImageSrc = image ? (image.currentSrc || image.src) : src;
    lbImg.src = src;
    lbImg.alt = alt || '';
    lbLabel.textContent = alt || '';
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }
  function closeLb() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    lbImg.removeAttribute('src');
    activeImage = null;
    activeImageSrc = '';
    if (lastFocus) lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('figure.shot img, .explode-img img, .silver-source-plate img');
    if (!t) return;
    if (t.closest('a')) return;          /* images inside links navigate, not zoom */
    openLb(t.currentSrc || t.src, t.alt || '', t);
  });

  lb.addEventListener('click', function (e) {
    if (e.target === lb || e.target === document.querySelector('.lb-stage')) closeLb();
  });
  lbClose.addEventListener('click', closeLb);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lb.classList.contains('open')) closeLb();
  });
  /* the lightbox is aria-modal, so keep Tab inside it while it is open */
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open') || e.key !== 'Tab') return;
    var f = lb.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
    if (!f.length) { e.preventDefault(); return; }
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  document.addEventListener('portfolio:langchange', function () {
    if (!lb.classList.contains('open')) return;
    var source = activeImage;
    if ((!source || !source.isConnected) && activeImageSrc) {
      source = Array.prototype.find.call(document.querySelectorAll('img'), function (img) {
        return (img.currentSrc || img.src) === activeImageSrc;
      }) || null;
      if (source) activeImage = source;
    }
    var alt = source ? source.alt : lbImg.alt;
    lbImg.alt = alt;
    lbLabel.textContent = alt;
    update();
  });

  /* ---------- boot ---------- */
  show(parseHash(), false);
})();
