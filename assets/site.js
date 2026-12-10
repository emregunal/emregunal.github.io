(function () {
  'use strict';

  var root = document.documentElement;
  var titles = {
    tr: 'Emre Can Gunal · Yazılım mühendisi ve iOS uygulamaları',
    en: 'Emre Can Gunal · Software engineer and iOS apps'
  };

  /* ---------- Language ---------- */
  function setLang(lang, save) {
    root.setAttribute('data-lang', lang);
    root.lang = lang;
    document.title = titles[lang];
    document.querySelectorAll('[data-set-lang]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set-lang') === lang));
    });
    // Links into emregunal.com go to the Turkish version when the page is Turkish.
    document.querySelectorAll('a[data-site-path]').forEach(function (a) {
      var path = a.getAttribute('data-site-path');
      a.href = 'https://emregunal.com' + (lang === 'tr' ? (path === '/' ? '/tr' : '/tr' + path) : path);
    });
    if (save) {
      try { localStorage.setItem('lang', lang); } catch (e) {}
    }
  }
  setLang(root.getAttribute('data-lang') === 'tr' ? 'tr' : 'en', false);
  document.querySelectorAll('[data-set-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-set-lang'), true); });
  });

  /* ---------- Top bar border after scrolling ---------- */
  var bar = document.getElementById('top-bar');
  function onScroll() { bar.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Draggable icons on the mat ---------- */
  var mat = document.getElementById('mat');
  var zTop = 10;
  var tiles = Array.prototype.slice.call(mat.querySelectorAll('.tile'));

  tiles.forEach(function (t) {
    var rot = getComputedStyle(t).getPropertyValue('--r').trim() || '0deg';
    var dx = 0, dy = 0, ox = 0, oy = 0, sx = 0, sy = 0;
    var bounds = null, pid = null, dragging = false;

    function place(lift) {
      t.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + ')' + (lift ? ' scale(1.06)' : '');
    }

    t.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY; ox = dx; oy = dy; dragging = false;
      var m = mat.getBoundingClientRect(), r = t.getBoundingClientRect();
      bounds = {
        minX: ox + (m.left + 4 - r.left), maxX: ox + (m.right - 4 - r.right),
        minY: oy + (m.top + 4 - r.top), maxY: oy + (m.bottom - 4 - r.bottom)
      };
      t.setPointerCapture(pid);
    });

    t.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pid) return;
      var mx = e.clientX - sx, my = e.clientY - sy;
      if (!dragging) {
        if (Math.abs(mx) + Math.abs(my) < 6) return;
        dragging = true;
        t.classList.add('is-dragging');
        t.style.zIndex = String(++zTop);
      }
      dx = Math.min(bounds.maxX, Math.max(bounds.minX, ox + mx));
      dy = Math.min(bounds.maxY, Math.max(bounds.minY, oy + my));
      place(true);
    });

    function end(e) {
      if (e.pointerId !== pid) return;
      pid = null;
      if (dragging) {
        t.classList.remove('is-dragging');
        place(false);
        t._dragEnd = Date.now();
      }
    }
    t.addEventListener('pointerup', end);
    t.addEventListener('pointercancel', end);

    // A drag should not also count as a click on the link.
    t.addEventListener('click', function (e) {
      if (t._dragEnd && Date.now() - t._dragEnd < 400) e.preventDefault();
    });

    t._reset = function () { dx = dy = 0; t.style.transform = ''; };
  });

  // Pixel offsets stop fitting when the mat changes size, so put the icons back.
  var lastWidth = mat.clientWidth;
  window.addEventListener('resize', function () {
    if (Math.abs(mat.clientWidth - lastWidth) < 2) return;
    lastWidth = mat.clientWidth;
    tiles.forEach(function (t) { t._reset(); });
  });

  /* ---------- Live App Store status ---------- */
  // Apps marked "in review" are checked against the public App Store lookup.
  // Once Apple publishes one, its card switches to "On the App Store" by itself.
  function updateCounts() {
    var live = document.querySelectorAll('.app[data-status="live"]').length;
    var review = document.querySelectorAll('.app[data-status="review"]').length;
    document.querySelectorAll('[data-count="live"]').forEach(function (el) { el.textContent = live; });
    document.querySelectorAll('[data-count="review"]').forEach(function (el) { el.textContent = review; });
    var reviewLine = document.querySelector('[data-line="review"]');
    if (reviewLine) reviewLine.hidden = review === 0;
  }

  // JSONP, because Apple does not send CORS headers on every lookup response.
  // If the request fails, the static status in the HTML stays.
  var pending = Array.prototype.slice.call(document.querySelectorAll('.app[data-status="review"]'));
  if (pending.length) {
    var ids = pending.map(function (el) { return el.getAttribute('data-appid'); }).join(',');
    var script = document.createElement('script');
    window.__egLookup = function (data) {
      delete window.__egLookup;
      script.remove();
      if (!data || !data.results) return;
      data.results.forEach(function (app) {
        var card = document.querySelector('.app[data-appid="' + Number(app.trackId) + '"]');
        if (!card) return;
        card.setAttribute('data-status', 'live');
        var link = card.querySelector('.store-link');
        if (link) link.hidden = false;
      });
      updateCounts();
    };
    script.src = 'https://itunes.apple.com/lookup?country=tr&id=' + ids + '&callback=__egLookup';
    script.async = true;
    script.onerror = function () { delete window.__egLookup; script.remove(); };
    document.head.appendChild(script);
  }
})();
