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
    scrollLength: 160, // vh of scroll after the first viewport (short scrub)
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

  var hero = null, media = null, poster = null, copy = null, stage = null;
  var target = 0, cur = 0, driver = null, mounted = false, copyHidden = false;
  var raf = 0, active = false, manifestBase = '';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Paths inside a manifest are relative to the manifest itself; page-level
  // defaults (assets/hero/… or absolute URLs) are already resolved.
  function asset(path) {
    return /^(?:[a-z]+:|\/|\.{1,2}\/|assets\/)/i.test(path) ? path : manifestBase + path;
  }

  function mountVideo() {
    var v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', '');
    v.src = asset(matchMedia('(max-width:600px)').matches ? cfg.video.mobile : cfg.video.desktop);
    v.addEventListener('loadedmetadata', function () {
      var last = -1;
      media.appendChild(v);
      driver = function (p) {
        var t = p * v.duration;
        // Repeated seeks on the same frame stall mobile decoders.
        if (Math.abs(t - last) > 1 / 60) { last = t; v.currentTime = t; }
      };
      driver(cur);
    });
    v.addEventListener('error', function () { /* asset absent: keep the poster */ });
  }

  function mountSequence() {
    var c = document.createElement('canvas');
    var ctx = c.getContext('2d');
    var n = cfg.sequence.frames ? cfg.sequence.frames.length : cfg.sequence.count;
    var imgs = [], first = new Image(), lastIndex = -1;
    function src(i) {
      return asset(cfg.sequence.frames ? cfg.sequence.frames[i] : cfg.sequence.pattern.replace('%04d', String(i).padStart(4, '0')));
    }
    first.onload = function () {
      c.width = first.naturalWidth; c.height = first.naturalHeight;
      media.appendChild(c);
      ctx.drawImage(first, 0, 0);
      imgs[0] = first;
      driver = function (p) {
        var i = Math.min(n - 1, Math.round(p * (n - 1)));
        if (i === lastIndex) return;
        lastIndex = i;
        var im = imgs[i];
        if (!im) {
          im = imgs[i] = new Image();
          im.onload = function () { if (i === lastIndex && im.complete) ctx.drawImage(im, 0, 0); };
          im.src = src(i);
        }
        if (im.complete) ctx.drawImage(im, 0, 0);
      };
      driver(cur);
    };
    first.onerror = function () { /* no frames: keep the poster */ };
    first.src = src(0);
  }

  function measure() {
    var r = hero.getBoundingClientRect();
    // The stage is pinned at 100svh while the track is sized in vh; on iOS the
    // URL bar makes innerHeight differ from both. The unpin distance is exact.
    var max = hero.offsetHeight - (stage ? stage.offsetHeight : innerHeight);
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

  function render() {
    hero.style.setProperty('--p', cur.toFixed(4));
    setCopyHidden(cur > 0.35);
    // Photo mode: slow push-in and drift, so the still reads as movement without
    // pretending to be the final animation.
    if (cfg.mode === 'photo' && media) {
      media.style.transform = 'translate3d(' + (cur * -4) + '%,' + (cur * 1.5) + '%,0) scale(' + (1.04 + cur * 0.22) + ')';
    }
    if (driver) driver(cur);
  }

  function frame() {
    raf = 0;
    cur += (target - cur) * cfg.smoothing;
    if (Math.abs(target - cur) < 0.0005) cur = target;
    render();
    if (active && cur !== target) raf = requestAnimationFrame(frame);
  }

  function kick() {
    if (active && !raf) raf = requestAnimationFrame(frame);
  }

  function sync() {
    measure();
    kick();
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    if (cfg.scrollLength) hero.style.setProperty('--hero-scroll', cfg.scrollLength + 'vh');
    stage = document.querySelector('.stage');
    if (reduce) return;
    if (cfg.mode === 'video') mountVideo();
    if (cfg.mode === 'sequence') mountSequence();
    addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    measure(); cur = target; render();
    active = true;
    if ('IntersectionObserver' in window) {
      // No frames are drawn while the hero is off-screen; re-entering snaps to
      // the correct state instead of easing from a stale one.
      new IntersectionObserver(function (entries) {
        active = entries[0].isIntersecting;
        if (active) { measure(); cur = target; render(); kick(); }
        else if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }, { rootMargin: '100px 0px' }).observe(hero);
    }
    kick();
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
      manifestBase = cfg.manifest.slice(0, cfg.manifest.lastIndexOf('/') + 1);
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
