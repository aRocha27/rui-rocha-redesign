/* Page behaviour — everything that is not the hero. */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  if (window.RuiHero) window.RuiHero.init();

  // One image reveal, once.
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('.row').forEach(function (row) { io.observe(row); });

  // Header colour and aria-current are both derived from whichever section sits
  // under a reading line. One rAF-throttled scroll handler, no hidden state.
  var header = document.querySelector('.hdr');
  var themed = Array.prototype.slice.call(document.querySelectorAll('[data-header-theme]'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var queued = false;

  function sync() {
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
    }
    var line = innerHeight * 0.4, active = null;
    sections.forEach(function (section) {
      var r = section.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) active = section.id;
    });
    links.forEach(function (link) {
      if (active && link.getAttribute('href') === '#' + active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; sync(); });
  }

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('load', schedule);
  schedule();
})();
