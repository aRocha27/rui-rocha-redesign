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

  // Scroll-spy for aria-current on the main navigation.
  var links = document.querySelectorAll('.nav a');
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      links.forEach(function (link) {
        if (link.getAttribute('href') === '#' + entry.target.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('#sobre,#alem,#contacto').forEach(function (section) { spy.observe(section); });
})();
