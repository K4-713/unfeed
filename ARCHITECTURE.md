# Unfeed — Architecture

Keep this document in sync when structure changes (see AGENTS.md).

## High-level

Unfeed is a Manifest V3 browser extension. It injects a small set of content
scripts into supported feed pages, finds "unwanted" posts, and visually pushes
them into the background. A reusable, site-agnostic **core** does the visual work;
thin **site adapters** supply the site-specific knowledge of *which* posts to
target. Today the only adapter is LinkedIn.

```
manifest.json
  └─ content_scripts (injected in order on linkedin.com/*):
       src/config.js                Unfeed.config   — all tunables (TD_CONFIG_LOCAL)
       src/logger.js                Unfeed.logger   — leveled logging
       src/unfeed-core.js           Unfeed.core     — reusable effect + hover + observe
       src/linkedin.js              Unfeed.linkedin — LinkedIn "Suggested" detection + bootstrap
```

No third-party runtime libraries are used — the scripts rely on plain DOM APIs
(TD_NO_JQUERY), keeping the injected footprint small and hard to fingerprint.

All modules attach to a single `Unfeed` namespace on the page's isolated-world
global, so later scripts can use earlier ones without a build step or bundler.

## Modules

- **config.js** — A plain object of tunables (hover delay, fade duration, grey
  opacity, log level). The single source of truth for configuration; nothing else
  hardcodes these values.
- **logger.js** — `debug/info/warn/error` wrappers over `console`, gated by
  `config.logLevel` so verbosity is a settings change, not a code change. All
  messages are prefixed `[Unfeed]`.
- **unfeed-core.js** — Site-agnostic. Responsibilities:
  - `injectStyles()` — injects one `<style>` built from config (grey + restore
    rules and the transition).
  - `processPost()` / `processAll()` — grey posts idempotently (a `data-unfeed`
    mark prevents reprocessing).
  - `attachHover()` — immediate restore on mouseenter (no dwell) and immediate
    reverse on mouseleave; the slowness is the CSS transition, not a timer.
  - `observe()` — a debounced `MutationObserver` (bound to a stable root, e.g.
    `document.body`) that greys posts rendered after load: lazy/scroll inserts,
    late-hydrated labels, and re-renders that replace the feed container.
- **linkedin.js** — The only place with LinkedIn-specific selectors. Detects
  "Suggested" posts by header text, then drives the core (`injectStyles` →
  `processAll(findSuggestedPosts())` → `observe`). Auto-starts on a real page;
  stays inert under tests (`__UNFEED_TEST__`). Injected across all of
  linkedin.com so it is present before LinkedIn's cold-load SPA route from `/`
  into `/feed/` (TD_CONTENT_SCRIPT_SCOPE); `findSuggestedPosts` scans only inside a
  real `mainFeed` and returns `[]` elsewhere, so non-feed pages are untouched and
  the body observer greys the feed once the route renders it.

## The grey / restore effect

Implemented purely with CSS classes toggled by JS, so markup stays clean and the
effect is hard for third parties to fingerprint:

- `.unfeed-grey` — `grayscale(100%)` + low `opacity` + `blur` (text unreadable). Its
  `transition` governs the (faster) fade-**out**.
- `.unfeed-grey.unfeed-restore` — returns to normal (`grayscale(0%) opacity(1)
  blur(0)`). Its `transition` governs the (slower) fade-**in**.

Adding `unfeed-restore` (immediately on mouseenter) animates the post in slowly;
removing it (on mouseleave) animates it back out faster. Opacity, blur, and both
transition durations come from config.

## Detecting "Suggested" posts

LinkedIn's CSS classes and `componentkey` GUIDs are obfuscated and rotate between
builds, so detection anchors on stable structure (verified against the capture in
`Samples/`): the feed is `[data-testid="mainFeed"]` and each post is a
`[role="listitem"]` inside it. A post is "Suggested" when it contains a leaf
element whose exact, whitespace-normalized text is "Suggested" — the visible label
LinkedIn renders. Matching a leaf (not substring) avoids false positives from body
copy and tolerates LinkedIn's duplicated screen-reader text. The search is scoped to
the feed root so list items in other widgets are untouched.

## Testing

Jest + jsdom (dev-only; no production npm dependencies). `tests/load-unfeed.js`
loads the modules into jsdom in manifest order, resetting
Jest's module registry each call for a clean per-test state. Tests are tagged with
the `SPEC.md` items they cover.

## Adding another site

Create `src/<site>.js` exposing a `findTargets()` and a `start()` that calls the
core, add it to the manifest's `content_scripts` for that site's URLs, and write a
`tests/<site>.test.js`. No core changes should be required.
