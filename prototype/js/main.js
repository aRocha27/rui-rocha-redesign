/* Page behaviour — everything that is not the hero. */
(function () {
  'use strict';

  document.documentElement.classList.add('js');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (window.RuiHero) window.RuiHero.init();

  // Reveal once. Rows, the About quote rule, the contact close and the footer.
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('.row, .about .txt em, .contact, footer').forEach(function (el) { io.observe(el); });

  // Header colour, header depth/auto-hide and the nav indicator all derive from
  // one rAF-throttled scroll handler.
  var header = document.querySelector('.hdr');
  var nav = document.querySelector('.hdr nav');
  var themed = Array.prototype.slice.call(document.querySelectorAll('[data-header-theme]'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var queued = false;
  var lastY = scrollY;

  function showHeader() {
    if (!header) return;
    header.classList.remove('is-hidden');
  }

  function hideHeader() {
    if (!header || reduce) return;
    header.classList.add('is-hidden');
  }

  if (header) header.addEventListener('focusin', showHeader);

  function sync() {
    var y = scrollY;
    if (header && themed.length) {
      var edge = header.getBoundingClientRect().height;
      var current = null;
      themed.forEach(function (section) {
        var r = section.getBoundingClientRect();
        if (r.top <= edge && r.bottom > edge) current = section;
      });
      var theme = current ? current.getAttribute('data-header-theme') : 'dark';
      if (header.getAttribute('data-theme') !== theme) header.setAttribute('data-theme', theme);
      // The header can straddle two backgrounds while a section edge crosses it, and
      // no single text colour reads on both. A flat background copied from the
      // section under the header keeps the text on one known colour; over the photo
      // the scrim already does that job, so there the header stays transparent.
      header.style.backgroundColor = theme === 'media'
        ? 'transparent'
        : (current ? getComputedStyle(current).backgroundColor : 'var(--midnight)');

      header.classList.toggle('is-scrolled', y > 24);
      var delta = y - lastY;
      if (y <= 80 || delta < -4) showHeader();
      else if (delta > 4 && y > 120 && !header.contains(document.activeElement)) hideHeader();
      lastY = y;
    }

    var line = innerHeight * 0.4, active = null;
    sections.forEach(function (section) {
      var r = section.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) active = section.id;
    });

    var activeLink = null;
    links.forEach(function (link) {
      if (active && link.getAttribute('href') === '#' + active) {
        link.setAttribute('aria-current', 'true');
        activeLink = link;
      } else link.removeAttribute('aria-current');
    });

    // One shared indicator instead of a per-link underline: it slides between
    // sections and disappears over the hero.
    if (nav) {
      if (activeLink) {
        var nr = nav.getBoundingClientRect();
        var lr = activeLink.getBoundingClientRect();
        nav.style.setProperty('--nav-x', (lr.left - nr.left).toFixed(1) + 'px');
        nav.style.setProperty('--nav-w', lr.width.toFixed(1) + 'px');
        nav.classList.add('has-current');
      } else nav.classList.remove('has-current');
    }
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; sync(); });
  }

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', function () { showHeader(); schedule(); });
  addEventListener('load', schedule);
  // Let the first paint (and LCP) happen before layout reads; initial theme is in the HTML.
  requestAnimationFrame(schedule);
})();
