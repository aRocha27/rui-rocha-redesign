# AGENTS.md — Rui Rocha website: from prototype to reliable launch

Read this file fully before acting. It overrides any default workflow.

## 0. Mission and status

Take `prototype/index.html` (v0, a single standalone file) to a production-ready, reproducibly deployable static site, **without waiting for the hero surf video**.

- **Blocked (external): final hero media.** A separate production process is generating it. Do not generate, simulate or fake it. Do not wait for it.
- **Everything else is yours:** assets, code structure, QA, SEO, accessibility, performance, CI, hosting, deployment to a preview environment, launch runbook.
- The site must be launch-ready in `photo` mode. The final hero is a drop-in replacement (section 7), not a prerequisite.

Source of truth for scope: the original brief (kept in `docs/brief.md`; copy it there if absent). Existing site: https://www.ruirocha.net/ (read-only).

## 1. Hard rules

1. **Never modify, deploy to or overwrite the production site or its DNS** without explicit owner approval recorded in `docs/13-DECISIONS-AND-ASSUMPTIONS.md`. Deploy to preview/staging URLs only.
2. **No invented facts.** Every claim on the page must trace to the original site. Unknowns go in the open-questions list (section 9), not into copy.
3. **Do not guess or scrape the email address.** It is Cloudflare-obfuscated on the original. Use it only if the owner supplies it.
4. **All visible copy: natural pt-PT.** Changes to copy are proposals needing owner approval; mark them in `docs/06-CONTENT-STRATEGY.md`.
5. **Do not claim a metric or standard is met unless you measured it.** Record command, date and result in `docs/14-QA-REPORT.md`. «Should pass» is not a result.
6. **No new dependency without a one-line justification** in `docs/09-TECHNICAL-ARCHITECTURE.md`. Default stack: plain HTML/CSS/JS plus a minimal build script. Do not introduce a framework unless a measured need exists.
7. **Progressive enhancement.** Content and navigation must work with JS disabled and with `prefers-reduced-motion: reduce`.
8. Design guardrails: blue-driven palette in `tokens.css`; no glassmorphism, neon, rounded-card grids, decorative icons or gradient washes; no ALL-CAPS labels; motion only where it has a purpose (hero scrub, one image reveal, hover on links).
9. Do not weaken a check to make it pass. If a target is unrealistic, report it with the measurement.

## 2. Target structure

```
rui-rocha-redesign/
├── AGENTS.md  README.md
├── docs/            00–14 (see section 8) + brief.md
├── prototype/       source of truth
│   ├── index.html  404.html  robots.txt  sitemap.xml  _headers  _redirects
│   ├── css/{tokens.css,main.css}
│   ├── js/{main.js,hero.js}
│   └── assets/{images,fonts,hero/manifest.json}
├── scripts/         build, asset pipeline, hero validation, link check
├── tests/           playwright specs
├── screenshots/{original,redesign}/
├── exports/standalone.html     (generated, never hand-edited)
└── .github/workflows/ci.yml
```

`index.html` currently inlines CSS and JS. Split it as above, then generate `exports/standalone.html` by inlining via script. Behaviour must be identical before and after the split (compare screenshots).

## 3. Known defects in v0 (found by code reading, not browser-verified)

Verify each in a real browser, then fix. Add any new finding to the QA report.

1. **Header contrast:** the fixed header uses ice-coloured text; over the light `.beyond` section it is likely near-invisible. Switch header colour per section (e.g. a `data-theme` set by IntersectionObserver). Do not add a blurred or frosted backdrop.
2. **Hidden but interactive hero copy:** `.hero__copy` fades to `opacity:0` as scroll progresses, but the CTA stays focusable and clickable. Set `visibility:hidden` / `inert` past a progress threshold.
3. **Anchor jumps through the pinned hero:** with `scroll-behavior:smooth`, `#sobre` from the top scrolls through ~360vh of hero. Decide behaviour (instant jump past the hero, or accept), and document it.
4. **Sticky + overflow:** `body{overflow-x:hidden}` can break `position:sticky` in some browsers. Test Chrome, Safari (iOS), Firefox; prefer `overflow-x:clip` or fix the cause of any overflow.
5. **`aria-current` logic** in the scroll-spy is convoluted. Rewrite simply and test with a screen reader.
6. **Image dimensions are estimated (1600×1067).** Replace with real dimensions to avoid layout shift.
7. **Hotlinked images and Google Fonts.** Remove both runtime dependencies (section 4).
8. **Dead CSS:** `.scrollhint` is unused. Remove or implement.
9. **Mobile:** `Sobre mim` is hidden from the nav at ≤600px; confirm the 320px layout of header, hero text and `h1` (`17vw`) without overflow or clipping.
10. **Temporary hero note** (`.temp`) must be removed when the final hero ships and must not appear in production in photo mode unless the owner wants it. Default: hide in production builds.

## 4. Phase 1 — Assets and self-hosting

1. Download the five original images listed in `docs/10-ASSET-INVENTORY.md` into `prototype/assets/images/originals/` (keep original URL and local filename in the inventory). The build environment may lack access to the domain; if so, record the blocker and ask the owner for the files. Do not proceed with hotlinks to production.
2. Generate AVIF + WebP + JPEG fallback at several widths (e.g. 480/800/1200/1600/2400), emit `srcset`/`sizes`, set real `width`/`height`. Hero poster is `fetchpriority="high"`, everything below the fold `loading="lazy"`.
3. Self-host Fraunces and Instrument Sans as WOFF2, Latin subset including pt-PT diacritics; `font-display:swap`; preload only the one or two files used above the fold. Remove the Google Fonts links. Check each font licence (both are OFL; confirm and record).
4. Image rights: the owner's own site is the source, but record whether he holds rights (photographer, stock). Unknown ⇒ list as an open question.

## 5. Phase 2 — QA, fixes and measurement

Use Playwright (Chromium, WebKit, Firefox). Commit specs to `tests/`.

- **Viewports:** 1920, 1440, 1024, 768, 390, 320. Screenshot the full page, hero at progress 0 / .25 / .5 / .75 / 1, and each section. Save to `screenshots/redesign/`; capture the original at desktop and 390 into `screenshots/original/`.
- **Automated assertions:** no horizontal overflow at any viewport; no failed network requests; no console errors or warnings; all images loaded (`naturalWidth > 0`); every internal anchor resolves; every external link returns 2xx/3xx (retry LinkedIn: it may return 999 to bots, so mark it «not machine-verifiable», not «broken»).
- **Scroll tests:** forward and reverse scrubbing deterministic; no jank at 60 fps on a mid-range mobile profile; reduced-motion renders the static hero.
- **Accessibility:** axe-core on all viewports; manual keyboard pass (tab order, visible focus, skip link); screen-reader smoke test (VoiceOver or NVDA); contrast computed for every text/background pair, including text over the photo and the header over every section.
- **Performance:** Lighthouse CI, mobile profile, 3 runs, median. Targets (from the brief): LCP < 2.5 s, CLS < 0.1, INP < 200 ms. Lab results are not field data; say so. Set a performance budget (suggested starting point, adjust after measurement: HTML+CSS+JS < 60 KB gzip, hero poster < 200 KB on mobile, no render-blocking third-party requests).
- After fixes, re-run the whole suite. Report before/after numbers.

## 6. Phase 3 — SEO, metadata, hosting, deployment

**SEO/metadata:** unique `<title>` and description in pt-PT (the original title «RMAR Website» is not acceptable); canonical URL; Open Graph and Twitter card with a locally hosted 1200×630 image; `Person` JSON-LD limited to verified facts (name, alumniOf Universidade da Beira Interior, worksFor Bruker Portugal, sameAs LinkedIn); `robots.txt`; `sitemap.xml`; favicon set from the RR monogram (SVG + PNG + `apple-touch-icon`); `404.html` in pt-PT.

**Hosting (recommendation, an assumption to confirm):** static hosting with preview deploys, with **Cloudflare Pages as the default** because the original site's email protection path (`/cdn-cgi/`) suggests the domain already sits behind Cloudflare. That is an inference, not a verified fact. Alternatives that fit equally: Netlify, Vercel, GitHub Pages. Do not pick on preference; record the decision and trade-offs (cost, DNS control, rollback, build minutes) in `docs/09`. If the owner needs to edit content himself without a developer, flag that a static site removes the WordPress editor and propose an option (headless CMS or Markdown via git) as a separate decision.

**Security headers (`_headers` or host equivalent):**
- `Content-Security-Policy` with no third-party origins after self-hosting; no inline script/style in the production build unless hashed.
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal, HSTS only after HTTPS is confirmed on the final domain.
- Caching: fingerprinted assets `immutable` with 1-year max-age; HTML `no-cache`/short TTL; hero media long-cached under versioned filenames.
- Verify headers with `curl -I` against the preview URL and record the output.

**CI (`.github/workflows/ci.yml`):** on every PR: install, build, link check, Playwright, axe, Lighthouse CI against budgets; fail on regression. Preview deploy per PR. Production deploy only from a protected branch or tag, behind a manual approval. Pin dependency versions; commit the lockfile; no `latest`.

**Go-live (runbook in `docs/12-DEVELOPMENT-ROADMAP.md`):**
1. Preview deployed and QA green on the preview URL (not just locally).
2. Owner approves copy, images, contact details and the preview.
3. Lower DNS TTL ≥24 h before cutover.
4. Keep the WordPress site intact and reachable (snapshot/backup recorded) until the new site has been stable for an agreed period.
5. Cut over DNS. Verify HTTPS, redirects (`www`↔apex, one canonical), headers, 404, sitemap, social preview, mobile.
6. **Rollback:** revert DNS to the WordPress origin or promote the previous deployment. Test the rollback path on staging before go-live; write the exact steps.
7. Post-launch: uptime monitor, and privacy-friendly analytics only if the owner wants it (no cookies, so no consent banner; any tracker that sets cookies needs a lawful basis and a notice under EU rules).

## 7. Hero — pending video protocol

**Rule: ship and test everything in `mode:'photo'`. Do not wait.**

The hero is a replaceable module (`js/hero.js`, config in `window.HERO_CONFIG`, manifest in `assets/hero/manifest.json`). Your tasks now:

1. Extract the hero into `hero.js` with a clean interface (`mode`, `video`, `sequence`, `smoothing`, `scrollLength`), reading `manifest.json` when present. Missing or invalid manifest ⇒ silent fallback to the poster, no console error.
2. Write `scripts/validate-hero.mjs`. When run against `assets/hero/` it checks: manifest schema; every listed file exists; MP4 duration ≈ 15 s; frame count matches manifest; dimensions per breakpoint; file sizes against the budget; poster matches the first frame within tolerance; WebP frames numbered contiguously. It exits non-zero with a readable report. Today it must report «no hero assets present» and exit cleanly in a documented «pending» state, not fail CI.
3. Document the media contract in `docs/08-MOTION-AND-HERO.md`:
   - Expected assets: 4K master MP4 (archive only, never shipped), optimized desktop MP4, mobile MP4, ~450 WebP frames, poster, keyframes, final ocean image, `manifest.json`.
   - Narrative and timing from the brief (paddle right → wave forms → stands → travels right to left → ~3.5 m wave → aerial kick-out upper-left → exits → ocean remains and flows into the next section). Map each beat to scroll progress ranges in the manifest so that typography transitions are data-driven, not hardcoded.
   - **Delivery recommendation (hypothesis, validate with measurements):** MP4 scrubbing on mobile; MP4 or sequence on desktop. 450 full-size WebP frames can reach tens of MB, which is heavy on mobile; if a sequence is used, load progressively around the current progress window. Smooth reverse scrubbing needs a short GOP / frequent keyframes in the MP4 encode; confirm with the producer.
   - Initial left-side negative space and the final «ocean remains» frame must match the CSS gradient and the `.about` background so the handoff has no visible seam.
4. Build a **test harness page** (`prototype/hero-test.html`, not linked from the site) that drives `hero.js` with synthetic frames (e.g. generated gradients) to prove video and sequence modes work end-to-end, scrub both ways and handle missing files. Label them clearly as synthetic. Never present them as the surfing animation.
5. When the real assets arrive: copy into `assets/hero/`, run the validator, switch `mode`, re-run the full QA suite (section 5) including scroll tests, update the QA report, and open a PR. If the validator or the budgets fail, report the numbers to the owner; do not lower the thresholds.

## 8. Documentation to complete

Create each file in `docs/` with project-specific content, grounded in the real site. Mark verified facts versus interpretations. Files: `00-EXECUTIVE-SUMMARY`, `01-WEBSITE-AUDIT`, `02-PERSONALITY-AND-BRAND`, `03-CREATIVE-DIRECTIONS` (three genuinely distinct directions, evaluated; the selected one is «Atlântico editorial», justify or replace), `04-DESIGN-SYSTEM`, `05-INFORMATION-ARCHITECTURE`, `06-CONTENT-STRATEGY` (original vs. proposed copy, approval flags), `07-UX-UI-SPECIFICATION`, `08-MOTION-AND-HERO`, `09-TECHNICAL-ARCHITECTURE` (WordPress vs static vs Astro vs Next.js vs headless; trade-offs on cost, maintainability, SEO, hosting), `10-ASSET-INVENTORY`, `11-SEO-ACCESSIBILITY-PERFORMANCE`, `12-DEVELOPMENT-ROADMAP`, `13-DECISIONS-AND-ASSUMPTIONS`, `14-QA-REPORT`. Audit the other public pages and the WordPress REST API only where publicly accessible; never bypass authentication.

Keep `13` and `14` updated as you work, not at the end.

## 9. Open questions for the owner (do not guess)

1. Ownership of the hosting account, domain registrar and DNS; who approves cutover.
2. Email address to publish (and whether to publish one at all).
3. Year he assumed the direction of Bruker Portugal. The original says «desde 2012 ligado à Bruker Portugal… assumi a direção… em 2012», which is probably a typo.
4. Image rights and whether better photos exist (the prototype's «Beyond Work» images are generic).
5. Approval of the rewritten pt-PT copy.
6. Whether he wants to edit content himself (decides static vs CMS).
7. Analytics: yes or no.
8. English version: wanted or not (optional, future).
9. Hero video: delivery date and the format contract above.

## 10. Working rules

- Small commits, one concern each; messages in English, imperative mood. PR per phase.
- Keep scripts runnable from a clean checkout: `npm ci`, then `npm run build`, `npm test`, `npm run lighthouse`, `npm run validate:hero`, `npm run deploy:preview`. Document them in `README.md`.
- When blocked, record the blocker, take the best documented fallback and continue; do not stop to ask unless the decision is in section 9.
- Final report: what was completed, what was measured (with numbers), what remains, what needs owner approval, and the state of the hero (`pending` / `integrated`).

## 11. Definition of done

**Launch-ready without video** requires all of: assets local and optimized; no third-party runtime requests; section 3 defects fixed or explicitly deferred with reason; QA suite green on the preview URL; axe with no serious/critical issues; Lighthouse results recorded against the budgets; headers verified; rollback tested; docs 00–14 complete; owner approvals in section 9 either obtained or listed as outstanding.

**Hero final** additionally requires: validator passes; scroll scrubbing verified forward and reverse on desktop and a real or emulated mid-range phone; reduced-motion fallback verified; poster equals first frame; QA report updated.
