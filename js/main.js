/* ==========================================================================
   Genuine Global Services | Template 4: "Global Vision"
   Plain vanilla JavaScript: no libraries, no modules, works from file://
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var page = body.getAttribute('data-page') || '';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktopMQ = window.matchMedia('(min-width: 1024px)');
  var hoverMQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  var forEach = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  var header = document.querySelector('[data-header]');
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('site-nav');
  var navLinks = nav ? nav.querySelectorAll('a[data-nav]') : [];
  var progressBar = document.querySelector('[data-progress]');

  // Scroll reveals are armed only once this file runs, so content never depends on JS to appear
  if (!reduceMotion && 'IntersectionObserver' in window) { root.classList.add('reveal-armed'); }

  function headerHeight() {
    return header ? header.getBoundingClientRect().height : 0;
  }

  function atPageBottom() {
    return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  }

  /* ------------------------------------------------------------------------
     1. Navigation state: exactly one link is active at a time
     ------------------------------------------------------------------------ */
  function setActiveNav(key) {
    forEach(navLinks, function (link) {
      if (link.getAttribute('data-nav') === key) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', (key === 'home' || key === page) ? 'page' : 'true');
      } else {
        link.classList.remove('is-active');
        link.removeAttribute('aria-current');
      }
    });
  }

  // Home-page sections, in document order, mapped to the nav link they light up
  var SECTION_MAP = [
    ['about', 'about'],
    ['process', 'services'],
    ['technology', 'services'],
    ['api-solutions', 'services'],
    ['advisory', 'advisory'],
    ['faq', 'contact'],
    ['contact', 'contact']
  ];
  var spySections = [];
  if (page === 'home') {
    SECTION_MAP.forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) { spySections.push({ el: el, key: pair[1] }); }
    });
  }

  // Legal-page contents list (single-active highlight)
  var tocLinks = document.querySelectorAll('.toc a[href*="#"]');
  var tocTargets = [];
  forEach(tocLinks, function (link) {
    var target = document.getElementById(link.hash.slice(1));
    if (target) { tocTargets.push({ el: target, link: link }); }
  });

  function currentIndex(items) {
    var line = headerHeight() + window.innerHeight * 0.3;
    var index = -1;
    for (var i = 0; i < items.length; i++) {
      if (items[i].el.getBoundingClientRect().top <= line) { index = i; } else { break; }
    }
    if (items.length && atPageBottom() && window.scrollY > 0) { index = items.length - 1; }
    return index;
  }

  var spyLocked = false; // paused while a clicked link scrolls into place
  var tocPinned = null;  // a clicked contents entry stays highlighted until the next manual scroll
  var pinnedY = null;

  function updateSpy() {
    if (spySections.length && !spyLocked) {
      var i = currentIndex(spySections);
      setActiveNav(i === -1 ? 'home' : spySections[i].key);
    }
    if (tocTargets.length) {
      if (tocPinned && pinnedY !== null && Math.abs(window.scrollY - pinnedY) > 4) { tocPinned = null; pinnedY = null; }
      var t = Math.max(0, currentIndex(tocTargets));
      if (tocPinned) {
        tocTargets.forEach(function (item, n) { if (item.link === tocPinned) { t = n; } });
      }
      tocTargets.forEach(function (item, n) {
        item.link.classList.toggle('is-active', n === t);
        if (n === t) { item.link.setAttribute('aria-current', 'true'); } else { item.link.removeAttribute('aria-current'); }
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Header shadow and reading-progress bar
     ------------------------------------------------------------------------ */
  function updateHeader() {
    if (!header) { return; }
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
  }

  var ticking = false;
  function onScroll() {
    if (ticking) { return; }
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      updateHeader();
      updateSpy();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  updateHeader();
  updateSpy();

  /* ------------------------------------------------------------------------
     3. Mobile navigation
     ------------------------------------------------------------------------ */
  function isOpen() {
    return !!toggle && toggle.getAttribute('aria-expanded') === 'true';
  }

  function setNav(open, returnFocus) {
    if (!toggle || !nav || !header) { return; }
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    header.classList.toggle('nav-open', open);
    root.classList.toggle('nav-locked', open);
    if (open) {
      var firstLink = nav.querySelector('a');
      if (firstLink) { firstLink.focus(); }
    } else if (returnFocus) {
      toggle.focus();
    }
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () { setNav(!isOpen(), false); });

    forEach(nav.querySelectorAll('a'), function (link) {
      link.addEventListener('click', function () { if (isOpen()) { setNav(false, false); } });
    });

    // Close on a click outside the menu panel (the panel's own padding counts as inside)
    document.addEventListener('click', function (event) {
      if (isOpen() && !nav.contains(event.target) && !toggle.contains(event.target)) { setNav(false, false); }
    });

    document.addEventListener('keydown', function (event) {
      if ((event.key === 'Escape' || event.key === 'Esc') && isOpen()) { setNav(false, true); }
    });

    window.addEventListener('resize', function () {
      if (desktopMQ.matches && isOpen()) { setNav(false, false); }
    });
  }

  /* ------------------------------------------------------------------------
     4. In-page links: smooth scroll (instant with reduced motion), land the
        heading below the header (CSS scroll-margin-top), update the hash
        and move focus to the target.
     ------------------------------------------------------------------------ */
  function samePage(link) {
    return link.protocol === window.location.protocol &&
      link.host === window.location.host &&
      link.pathname.replace(/index\.html$/, '') === window.location.pathname.replace(/index\.html$/, '');
  }

  function waitForScrollEnd(done) {
    var last = -1, still = 0, start = Date.now();
    (function check() {
      var y = window.scrollY;
      still = (y === last) ? still + 1 : 0;
      last = y;
      if (still >= 6 || Date.now() - start > 2000) { done(); return; }
      window.requestAnimationFrame(check);
    })();
  }

  function keyForSection(id) {
    for (var i = 0; i < SECTION_MAP.length; i++) { if (SECTION_MAP[i][0] === id) { return SECTION_MAP[i][1]; } }
    return null;
  }

  function goTo(target, hash, navKey, link) {
    var isToc = !!(link && link.closest('.toc'));
    tocPinned = isToc ? link : null;
    pinnedY = null;
    if (!navKey && target && spySections.length) { navKey = keyForSection(target.id); }
    if (!navKey && target === null) { navKey = 'home'; }
    if (navKey && spySections.length) {
      setActiveNav(navKey);
      spyLocked = true;
    }
    if (target === null) {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', hash ? '#' + hash : window.location.pathname + window.location.search);
    }
    var focusEl = target || document.getElementById('top') || document.getElementById('main');
    if (focusEl) {
      if (!focusEl.hasAttribute('tabindex')) { focusEl.setAttribute('tabindex', '-1'); }
      focusEl.focus({ preventScroll: true });
    }
    if (isToc) { updateSpy(); }
    waitForScrollEnd(function () {
      spyLocked = false;
      if (isToc) { pinnedY = window.scrollY; }
      updateSpy();
    });
  }

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) { return; }
    var link = event.target.closest ? event.target.closest('a[href]') : null;
    if (!link || !samePage(link)) { return; }

    var hash = link.hash ? decodeURIComponent(link.hash.slice(1)) : '';
    var navKey = link.getAttribute('data-nav');
    var target = null;

    if (hash) {
      target = document.getElementById(hash);
      if (!target) { return; }
    } else if (page !== 'home') {
      return; // a plain link to this sub-page: let it behave normally
    }

    event.preventDefault();
    if (isOpen()) { setNav(false, false); } // unlock scrolling before moving
    goTo(target, hash, navKey, link);
  });

  // Arriving with a hash (e.g. index.html#advisory from another page):
  // re-align once web fonts have loaded, since they can shift the layout.
  if (window.location.hash) {
    var arrival = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (arrival) {
      var realign = function () { arrival.scrollIntoView({ block: 'start' }); updateHeader(); updateSpy(); };
      if (document.fonts && document.fonts.ready) { document.fonts.ready.then(realign); }
      window.addEventListener('load', realign);
    }
  }

  /* ------------------------------------------------------------------------
     5. Process orbit: ARIA tabs (arrow keys, Home/End), hover preview on
        desktop pointers, and a progress arc along the orbit path.
     ------------------------------------------------------------------------ */
  forEach(document.querySelectorAll('[data-orbit]'), function (wrap) {
    var tabs = Array.prototype.slice.call(wrap.querySelectorAll('[role="tab"]'));
    var arc = wrap.querySelector('[data-orbit-progress]');
    var stage = wrap.querySelector('.orbit__stage');
    var circumference = arc ? 2 * Math.PI * parseFloat(arc.getAttribute('r')) : 0;
    if (arc) {
      arc.style.strokeDasharray = circumference.toFixed(2);
    }

    function select(tab, focus) {
      var index = tabs.indexOf(tab);
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) { panel.hidden = !on; }
      });
      if (focus) { tab.focus(); }
      if (arc) {
        var frac = index / tabs.length;
        arc.style.strokeDashoffset = (circumference * (1 - frac)).toFixed(2);
      }
      if (stage) { stage.setAttribute('data-active', String(index + 1)); }
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('mouseenter', function () {
        if (hoverMQ.matches && tab.getAttribute('aria-selected') !== 'true') { select(tab, false); }
      });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { next = tabs[(i + 1) % tabs.length]; }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { next = tabs[(i - 1 + tabs.length) % tabs.length]; }
        else if (e.key === 'Home') { next = tabs[0]; }
        else if (e.key === 'End') { next = tabs[tabs.length - 1]; }
        if (next) { e.preventDefault(); select(next, true); }
      });
    });

    var initial = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    if (initial) { select(initial, false); }
  });

  /* ------------------------------------------------------------------------
     6. FAQ accordion: buttons with aria-expanded controlling regions
     ------------------------------------------------------------------------ */
  forEach(document.querySelectorAll('[data-accordion]'), function (acc) {
    var buttons = Array.prototype.slice.call(acc.querySelectorAll('.accordion__btn'));
    buttons.forEach(function (btn, i) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      var item = btn.closest('.accordion__item');
      function sync() {
        var open = btn.getAttribute('aria-expanded') === 'true';
        if (panel) { panel.hidden = !open; }
        if (item) { item.classList.toggle('is-open', open); }
      }
      sync();
      btn.addEventListener('click', function () {
        btn.setAttribute('aria-expanded', btn.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
        sync();
      });
      btn.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowDown') { next = buttons[(i + 1) % buttons.length]; }
        else if (e.key === 'ArrowUp') { next = buttons[(i - 1 + buttons.length) % buttons.length]; }
        else if (e.key === 'Home') { next = buttons[0]; }
        else if (e.key === 'End') { next = buttons[buttons.length - 1]; }
        if (next) { e.preventDefault(); next.focus(); }
      });
    });
  });

  /* ------------------------------------------------------------------------
     7. Gentle reveal of cards below the hero (never used on the hero itself)
     ------------------------------------------------------------------------ */
  var revealItems = document.querySelectorAll('[data-reveal]');
  if (!root.classList.contains('reveal-armed')) {
    forEach(revealItems, function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    forEach(revealItems, function (el) { revealObserver.observe(el); });
  }

  /* ------------------------------------------------------------------------
     8. Dotted globe (canvas). Orthographic projection of a procedurally
        generated, dotted sphere: no real geography and no location pins.
        Rotates slowly, pauses off-screen / in hidden tabs, static under
        reduced motion, devicePixelRatio capped at 2.
     ------------------------------------------------------------------------ */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Shared point set: [x, y, z, isLand] on the unit sphere, roughly evenly spaced
  var GLOBE_POINTS = {};
  function globePoints(step) {
    if (GLOBE_POINTS[step]) { return GLOBE_POINTS[step]; }
    var rand = mulberry32(20260);
    var blobs = [];
    function addBlob(minR, maxR) {
      var lat = (rand() * 130 - 58) * Math.PI / 180;
      var lon = rand() * Math.PI * 2;
      blobs.push({ x: Math.cos(lat) * Math.cos(lon), y: Math.sin(lat), z: Math.cos(lat) * Math.sin(lon), r: (minR + rand() * (maxR - minR)) * Math.PI / 180 });
    }
    var i;
    for (i = 0; i < 11; i++) { addBlob(15, 33); }
    for (i = 0; i < 14; i++) { addBlob(4, 10); }
    function wobble(x, y, z) {
      return Math.sin(x * 4.1 + y * 2.3) * 0.5 + Math.sin(y * 5.3 - z * 3.7 + 1.3) * 0.3 + Math.sin(z * 7.1 + x * 5.9 + 2.1) * 0.2;
    }
    var pts = [];
    for (var lat = -84; lat <= 84; lat += step) {
      var la = lat * Math.PI / 180;
      var ring = Math.max(1, Math.round(360 * Math.cos(la) / step));
      for (var k = 0; k < ring; k++) {
        var lo = (k / ring) * Math.PI * 2 + (lat % 2) * 0.02;
        var x = Math.cos(la) * Math.cos(lo), y = Math.sin(la), z = Math.cos(la) * Math.sin(lo);
        var land = false;
        var w = wobble(x, y, z);
        for (var b = 0; b < blobs.length && !land; b++) {
          var d = Math.acos(Math.max(-1, Math.min(1, x * blobs[b].x + y * blobs[b].y + z * blobs[b].z)));
          if (d < blobs[b].r * (1 + 0.42 * w)) { land = true; }
        }
        pts.push(x, y, z, land ? 1 : 0);
      }
    }
    GLOBE_POINTS[step] = new Float32Array(pts);
    return GLOBE_POINTS[step];
  }

  var THEMES = {
    blue: {
      sphere: ['#3E9CC3', '#1E7CA4', '#155F80'], land: '255,255,255', landAlpha: 1, sea: 'rgba(255,255,255,0.13)',
      grid: 'rgba(255,255,255,0.16)', rim: 'rgba(255,255,255,0.35)', glow: 'rgba(23,106,141,0.16)', shade: 'rgba(10,52,72,0.32)'
    },
    light: {
      sphere: ['#FFFFFF', '#F3F9FB', '#DDEDF3'], land: '23,106,141', landAlpha: 0.9, sea: 'rgba(23,106,141,0.07)',
      grid: 'rgba(23,106,141,0.12)', rim: 'rgba(23,106,141,0.22)', glow: 'rgba(23,106,141,0.10)', shade: 'rgba(23,106,141,0.06)'
    }
  };

  function Globe(el) {
    this.el = el;
    this.canvas = el.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.mode = el.getAttribute('data-globe-mode') || 'full';
    this.theme = THEMES[el.getAttribute('data-globe-theme') || 'blue'] || THEMES.blue;
    this.orbit = el.getAttribute('data-globe-orbit') === 'true';
    this.size = parseFloat(el.getAttribute('data-globe-size')) || 0.72;
    this.speed = parseFloat(el.getAttribute('data-globe-speed')) || 1;
    this.points = globePoints(this.mode === 'horizon' ? 2.1 : 3.2);
    this.visible = false;
    this.running = false;
    this.start = performance.now();
    this.resize();
  }

  Globe.prototype.resize = function () {
    var r = this.el.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.mode === 'horizon') {
      this.R = Math.min(560, Math.max(this.w * 0.36, 240));
      this.cx = this.w / 2;
      this.cy = this.R + 24;
    } else {
      this.R = this.size * Math.min(this.w, this.h) / 2;
      this.cx = this.w / 2;
      this.cy = this.h / 2;
    }
  };

  // Ring point in screen space: tilted circle that does not spin with the globe
  Globe.prototype.ringPoint = function (t, Ro) {
    var x = Math.cos(t) * Ro, y = 0, z = Math.sin(t) * Ro;
    var a = 0.3, b = -0.38; // tilt toward the viewer, then roll in the screen plane
    var y1 = y * Math.cos(a) - z * Math.sin(a);
    var z1 = y * Math.sin(a) + z * Math.cos(a);
    var x2 = x * Math.cos(b) - y1 * Math.sin(b);
    var y2 = x * Math.sin(b) + y1 * Math.cos(b);
    return { x: this.cx + x2, y: this.cy - y2, z: z1 };
  };

  Globe.prototype.drawRing = function (front, time) {
    var ctx = this.ctx, Ro = this.R * 1.3, n = 160, i, p, started = false;
    ctx.save();
    ctx.lineWidth = Math.max(2, this.R * 0.02);
    ctx.lineCap = 'round';
    ctx.strokeStyle = front ? 'rgba(57,120,63,0.95)' : 'rgba(57,120,63,0.35)';
    ctx.beginPath();
    for (i = 0; i <= n; i++) {
      p = this.ringPoint(i / n * Math.PI * 2, Ro);
      var isFront = p.z >= 0;
      if (isFront === front) {
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else { ctx.lineTo(p.x, p.y); }
      } else { started = false; }
    }
    ctx.stroke();
    // Faint second ring for depth
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 6]);
    ctx.strokeStyle = front ? 'rgba(23,106,141,0.35)' : 'rgba(23,106,141,0.15)';
    ctx.beginPath(); started = false;
    for (i = 0; i <= n; i++) {
      p = this.ringPoint(i / n * Math.PI * 2 + 0.3, Ro * 1.12);
      if ((p.z >= 0) === front) {
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else { ctx.lineTo(p.x, p.y); }
      } else { started = false; }
    }
    ctx.stroke();
    ctx.restore();

    // Satellite travelling along the ring
    var s = this.ringPoint(time * 0.45 * this.speed + 2.2, Ro);
    if ((s.z >= 0) === front) {
      var sr = Math.max(5, this.R * 0.04);
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, sr * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(229,161,43,0.18)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s.x, s.y, sr, 0, Math.PI * 2);
      ctx.fillStyle = '#E5A12B';
      ctx.fill();
      ctx.lineWidth = Math.max(2, sr * 0.45);
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    }
  };

  Globe.prototype.draw = function (time) {
    var ctx = this.ctx, R = this.R, cx = this.cx, cy = this.cy, th = this.theme;
    ctx.clearRect(0, 0, this.w, this.h);
    if (R < 8) { return; } // hidden or collapsed container: nothing to draw

    var spin = time * 0.16 * this.speed + 0.6;
    var tilt = this.mode === 'horizon' ? -0.42 : 0.32;
    var roll = this.mode === 'horizon' ? 0 : -0.18;
    var cs = Math.cos(spin), ss = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);

    // Soft halo
    var halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.22);
    halo.addColorStop(0, th.glow);
    halo.addColorStop(1, 'rgba(23,106,141,0)');
    if (this.mode !== 'horizon') {
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.fill();
    }

    if (this.orbit) { this.drawRing(false, time); }

    // Sphere body
    var g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    g.addColorStop(0, th.sphere[0]);
    g.addColorStop(0.55, th.sphere[1]);
    g.addColorStop(1, th.sphere[2]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    function project(x, y, z, out) {
      var x1 = x * cs + z * ss;
      var z1 = -x * ss + z * cs;
      var y2 = y * ct - z1 * st;
      var z2 = y * st + z1 * ct;
      out.x = cx + (x1 * cr - y2 * sr) * R;
      out.y = cy - (x1 * sr + y2 * cr) * R;
      out.z = z2;
      return out;
    }
    var p = { x: 0, y: 0, z: 0 };

    // Graticule
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = th.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    var lat, lon, la, lo, on;
    for (lon = 0; lon < 360; lon += 30) {
      on = false; lo = lon * Math.PI / 180;
      for (lat = -90; lat <= 90; lat += 4) {
        la = lat * Math.PI / 180;
        project(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo), p);
        if (p.z > 0) { if (on) { ctx.lineTo(p.x, p.y); } else { ctx.moveTo(p.x, p.y); on = true; } } else { on = false; }
      }
    }
    for (lat = -60; lat <= 60; lat += 30) {
      on = false; la = lat * Math.PI / 180;
      for (lon = 0; lon <= 360; lon += 4) {
        lo = lon * Math.PI / 180;
        project(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo), p);
        if (p.z > 0) { if (on) { ctx.lineTo(p.x, p.y); } else { ctx.moveTo(p.x, p.y); on = true; } } else { on = false; }
      }
    }
    ctx.stroke();

    // Dots: land in four depth buckets, sea as a faint texture
    var pts = this.points, n = pts.length, base = Math.max(1.1, R * (this.mode === 'horizon' ? 0.0068 : 0.0112));
    var buckets = [[], [], [], []], sea = [];
    for (var i = 0; i < n; i += 4) {
      project(pts[i], pts[i + 1], pts[i + 2], p);
      if (p.z <= 0.02) { continue; }
      if (pts[i + 3]) {
        buckets[Math.min(3, Math.floor(p.z * 4))].push(p.x, p.y, base * (0.5 + 0.5 * p.z));
      } else if (i % 8 === 0) {
        sea.push(p.x, p.y, base * 0.55 * (0.5 + 0.5 * p.z));
      }
    }
    var k, arr;
    ctx.fillStyle = th.sea;
    ctx.beginPath();
    for (k = 0; k < sea.length; k += 3) { ctx.moveTo(sea[k] + sea[k + 2], sea[k + 1]); ctx.arc(sea[k], sea[k + 1], sea[k + 2], 0, 6.2832); }
    ctx.fill();
    for (var b = 0; b < 4; b++) {
      arr = buckets[b];
      ctx.fillStyle = 'rgba(' + th.land + ',' + (th.landAlpha * (0.3 + b * 0.23)).toFixed(2) + ')';
      ctx.beginPath();
      for (k = 0; k < arr.length; k += 3) { ctx.moveTo(arr[k] + arr[k + 2], arr[k + 1]); ctx.arc(arr[k], arr[k + 1], arr[k + 2], 0, 6.2832); }
      ctx.fill();
    }
    ctx.restore();

    // Edge shading and rim light
    var shade = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.55, cx, cy, R * 1.02);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, th.shade);
    ctx.fillStyle = shade;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = th.rim;
    ctx.beginPath(); ctx.arc(cx, cy, R - 0.75, 0, Math.PI * 2); ctx.stroke();

    if (this.orbit) { this.drawRing(true, time); }
  };

  Globe.prototype.frame = function () {
    if (!this.running) { return; }
    var self = this;
    this.draw((performance.now() - this.start) / 1000);
    this.raf = window.requestAnimationFrame(function () { self.frame(); });
  };

  Globe.prototype.update = function () {
    var shouldRun = !reduceMotion && this.visible && !document.hidden;
    if (shouldRun && !this.running) {
      this.running = true;
      this.frame();
    } else if (!shouldRun && this.running) {
      this.running = false;
      window.cancelAnimationFrame(this.raf);
    }
  };

  var globes = [];
  forEach(document.querySelectorAll('[data-globe]'), function (el) {
    var canvas = el.querySelector('canvas');
    if (!canvas || !canvas.getContext) { return; }
    var globe = new Globe(el);
    globe.draw(reduceMotion ? 1.6 : 0);
    el.classList.add('is-ready');
    globes.push(globe);
  });

  if (globes.length) {
    if ('IntersectionObserver' in window) {
      var globeObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          globes.forEach(function (g) {
            if (g.el === entry.target) { g.visible = entry.isIntersecting; g.update(); }
          });
        });
      }, { threshold: 0 });
      globes.forEach(function (g) { globeObserver.observe(g.el); });
    } else {
      globes.forEach(function (g) { g.visible = true; g.update(); });
    }
    document.addEventListener('visibilitychange', function () {
      globes.forEach(function (g) { g.update(); });
    });
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        globes.forEach(function (g) {
          g.resize();
          if (!g.running) { g.draw(reduceMotion ? 1.6 : (performance.now() - g.start) / 1000); }
        });
      }, 120);
    });
  }

  /* ------------------------------------------------------------------------
     9. Contact form: client-side validation and success state
        Used by both the home-page contact section and contact.html.
     ------------------------------------------------------------------------ */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_CHARS_RE = /^[0-9+()\-.\s]+$/;

  var validators = {
    name: function (value) {
      if (!value.trim()) { return 'Please enter your full name.'; }
      if (value.trim().length < 2) { return 'Please enter your full name (at least 2 characters).'; }
      return '';
    },
    email: function (value) {
      if (!value.trim()) { return 'Please enter your email address so we can reply.'; }
      if (!EMAIL_RE.test(value.trim())) { return 'That email address doesn’t look quite right. Please check it (for example, name@company.com).'; }
      return '';
    },
    phone: function (value) {
      var v = value.trim();
      if (!v) { return ''; } // optional
      var digits = v.replace(/\D/g, '');
      if (!PHONE_CHARS_RE.test(v) || digits.length < 7 || digits.length > 15) {
        return 'Please enter a valid phone number, or leave this field blank.';
      }
      return '';
    },
    message: function (value) {
      if (!value.trim()) { return 'Please tell us a little about your project.'; }
      if (value.trim().length < 10) { return 'Could you add a little more detail? A sentence or two is plenty.'; }
      return '';
    },
    consent: function (value, el) {
      return el.checked ? '' : 'Please confirm you agree to the Privacy Policy so we can respond.';
    }
  };

  function initContactForm(form) {
    var wrapper = form.parentNode;
    var success = wrapper.querySelector('[data-form-success]');
    var status = form.querySelector('[data-form-status]');
    var resetBtn = wrapper.querySelector('[data-form-reset]');
    var attempted = false;

    function fieldFor(name) { return form.elements[name]; }

    function setError(el, message) {
      var errorEl = document.getElementById(el.id + '-error');
      var group = el.closest('.field');
      if (errorEl) { errorEl.textContent = message; }
      if (group) { group.classList.toggle('has-error', !!message); }
      if (message) { el.setAttribute('aria-invalid', 'true'); } else { el.removeAttribute('aria-invalid'); }
    }

    function validateField(name) {
      var el = fieldFor(name);
      if (!el) { return ''; }
      var message = validators[name](el.value || '', el);
      setError(el, message);
      return message;
    }

    // Re-validate live once the visitor has tried to submit, or after leaving a field
    Object.keys(validators).forEach(function (name) {
      var el = fieldFor(name);
      if (!el) { return; }
      var evt = el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, function () {
        if (attempted || el.getAttribute('aria-invalid') === 'true') { validateField(name); }
      });
      el.addEventListener('blur', function () {
        if (attempted || (el.value && el.type !== 'checkbox')) { validateField(name); }
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      attempted = true;

      var firstInvalid = null;
      var errorCount = 0;
      Object.keys(validators).forEach(function (name) {
        if (validateField(name)) {
          errorCount += 1;
          if (!firstInvalid) { firstInvalid = fieldFor(name); }
        }
      });

      if (firstInvalid) {
        if (status) {
          status.textContent = errorCount === 1
            ? 'Please check the highlighted field and try again.'
            : 'Please check the ' + errorCount + ' highlighted fields and try again.';
        }
        firstInvalid.focus();
        return;
      }

      if (status) { status.textContent = ''; }

      // TODO: connect Formspree / EmailJS / backend here
      // The form data is valid at this point. Replace showSuccess() below with a
      // real submission, then call showSuccess() when the request succeeds.
      // Example (Formspree): set the form's action to your Formspree endpoint,
      // send new FormData(form) to it with an "Accept: application/json" header,
      // and show an error message in the status element if the request fails.
      showSuccess();
    });

    function showSuccess() {
      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.focus();
      }
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        attempted = false;
        Object.keys(validators).forEach(function (name) {
          var el = fieldFor(name);
          if (el) { setError(el, ''); }
        });
        if (success) { success.hidden = true; }
        form.hidden = false;
        var first = fieldFor('name');
        if (first) { first.focus(); }
      });
    }
  }

  forEach(document.querySelectorAll('[data-contact-form]'), initContactForm);
})();
