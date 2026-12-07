/* Hero module — replaceable without touching the rest of the page.
 * mode: 'photo' (poster + slow drift) | 'video' (MP4 scrubbed by currentTime) |
 *       'sequence' (WebP frames drawn on a canvas).
 * Configure through window.HERO_CONFIG. Set `manifest` to load
 * assets/hero/manifest.json before mounting; a missing or invalid manifest falls
 * back to the poster silently, by design.
 */
(function () {
  'use strict';

  var defaults = {
    mode: 'photo',
    manifest: null,
    scrollLength: 260, // vh of scroll after the first viewport
    smoothing: 0.12,
    video: { desktop: 'assets/hero/hero-desktop.mp4', mobile: 'assets/hero/hero-mobile.mp4' },
    sequence: { count: 450, pattern: 'assets/hero/frames/f_%04d.webp' }
  };
  function merge(base, extra) {
    for (var k in extra) {
      if (!Object.prototype.hasOwnProperty.call(extra, k)) continue;
      if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], extra[k]);
      else base[k] = extra[k];
    }
    return base;
  }
  var cfg = merge(defaults, window.HERO_CONFIG || {});
  window.HERO_CONFIG = cfg;

  var hero = null, media = null, poster = null, copy = null;
  var target = 0, cur = 0, driver = null, mounted = false, copyHidden = false;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mountVideo() {
    var v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', '');
    v.src = matchMedia('(max-width:600px)').matches ? cfg.video.mobile : cfg.video.desktop;
    v.addEventListener('loadedmetadata', function () {
      media.appendChild(v);
      driver = function (p) { v.currentTime = p * v.duration; };
    });
    v.addEventListener('error', function () { /* asset absent: keep the poster */ });
  }

  function mountSequence() {
    var c = document.createElement('canvas');
    var ctx = c.getContext('2d');
    var n = cfg.sequence.frames ? cfg.sequence.frames.length : cfg.sequence.count;
    var imgs = [], first = new Image();
    function src(i) {
      return cfg.sequence.frames ? cfg.sequence.frames[i] : cfg.sequence.pattern.replace('%04d', String(i).padStart(4, '0'));
    }
    first.onload = function () {
      c.width = first.naturalWidth; c.height = first.naturalHeight;
      media.appendChild(c);
      ctx.drawImage(first, 0, 0);
      imgs[0] = first;
      driver = function (p) {
        var i = Math.min(n - 1, Math.round(p * (n - 1))), im = imgs[i];
        if (!im) { im = imgs[i] = new Image(); im.src = src(i); }
        if (im.complete) ctx.drawImage(im, 0, 0);
      };
    };
    first.onerror = function () { /* no frames: keep the poster */ };
    first.src = src(0);
  }

  function measure() {
    var r = hero.getBoundingClientRect(), max = hero.offsetHeight - innerHeight;
    target = max > 0 ? Math.min(1, Math.max(0, -r.top / max)) : 0;
  }

  // The hero copy fades out; past this point it must also stop being focusable
  // and clickable (inert + visibility:hidden), not just transparent.
  function setCopyHidden(hidden) {
    if (hidden === copyHidden || !copy) return;
    copyHidden = hidden;
    if (hidden) { copy.setAttribute('inert', ''); copy.style.visibility = 'hidden'; }
    else { copy.removeAttribute('inert'); copy.style.visibility = ''; }
  }

  function frame() {
    cur += (target - cur) * cfg.smoothing;
    if (Math.abs(target - cur) < 0.0005) cur = target;
    hero.style.setProperty('--p', cur.toFixed(4));
    setCopyHidden(cur > 0.35);
    // Photo mode: slow push-in and drift, so the still reads as movement without
    // pretending to be the final animation.
    if (cfg.mode === 'photo' && media) {
      media.style.transform = 'translate3d(' + (cur * -4) + '%,0,0) scale(' + (1.04 + cur * 0.22) + ')';
    }
    if (driver) driver(cur);
    requestAnimationFrame(frame);
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    if (cfg.scrollLength) hero.style.setProperty('--hero-scroll', cfg.scrollLength + 'vh');
    if (!reduce) {
      if (cfg.mode === 'video') mountVideo();
      if (cfg.mode === 'sequence') mountSequence();
      addEventListener('scroll', measure, { passive: true });
      addEventListener('resize', measure);
      measure();
      requestAnimationFrame(frame);
    }
  }

  function init() {
    hero = document.getElementById('hero');
    media = document.getElementById('media');
    poster = document.getElementById('poster');
    copy = document.querySelector('.hero__copy');
    if (!hero || !media) return;
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (poster) {
      // Broken poster: keep the blue stage instead of a broken-image icon.
      poster.addEventListener('error', function () { poster.style.visibility = 'hidden'; });
    }
    if (cfg.manifest && !reduce) {
      fetch(cfg.manifest, { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('manifest'); return r.json(); })
        .then(function (json) { if (json && typeof json === 'object' && !Array.isArray(json)) merge(cfg, json); })
        .catch(function () { /* silent: poster is a valid hero */ })
        .then(mount);
    } else {
      mount();
    }
  }

  window.RuiHero = { init: init, config: cfg };
})();
