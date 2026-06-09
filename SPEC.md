# Unfeed — Specification

Specifications are derived from `README.md`. Items tagged `EUD_` come directly from
the end-user documentation. Items tagged `TD_` are technical decisions made during
implementation that are not spelled out in the end-user docs.

## End-User Documentation Requirements

### General
- **EUD_BACKGROUND** — Unfeed makes unwanted feed-style content fade into the
  background (i.e. visually de-emphasized rather than removed).

### LinkedIn
- **EUD_LI_GREY_SUGGESTED** — In the user's LinkedIn feed, all elements within a
  "Suggested" post appear greyed out and blurred to the point that they cannot be read.
- **EUD_LI_HOVER_FADEIN** — As soon as the pointer enters a greyed-out Suggested post,
  that post immediately begins to fade back in toward its normal appearance, very
  slowly, so the user can tell something is happening.
- **EUD_LI_REVERSE_ON_LEAVE** — The fade-in process reverses itself (the post returns
  toward the greyed-out/blurred state) as soon as the pointer leaves that post.

## Technical Decisions

### Platform
- **TD_NO_JQUERY** — The original stack listed jQuery, and it was briefly vendored
  (bumped 3.4.1 → 3.7.1 for the CVEs). Once the code existed it was clear jQuery was
  used only for trivial class toggling, attribute get/set, event binding, and querying
  — each a one-line native DOM equivalent, with no AJAX, animation (fades are pure
  CSS), or cross-browser shim in play. It was therefore removed: the content scripts
  use plain DOM APIs and ship **no runtime dependencies**. This better satisfies the
  AGENTS.md guidelines ("avoid dependencies", "remove dependencies when no longer
  needed", "keep it simple", "minimize third-party detectability" — an 87 KB jQuery is
  an obvious fingerprint). Done as a standalone refactor, behaviour held constant by
  the existing test suite.
- **TD_MANIFEST_V3** — Built as a Manifest V3 extension (per Tech Stack). A content
  script is injected on LinkedIn feed pages; no background service worker is needed
  for the MVP.
- **TD_CONTENT_SCRIPT_SCOPE** — The content script matches **all** LinkedIn pages
  (`https://www.linkedin.com/*`). It originally matched the feed URL only
  (`/feed/*`) to limit surface area, but that meant the script was *never injected*
  on a cold load: LinkedIn lands on `https://www.linkedin.com/` (showing a spinner
  while it fetches the session + feed) and then **client-side routes** into
  `/feed/` without a real navigation. Content scripts inject based on the URL at
  navigation time, so a document that loaded at `/` never received the script even
  though the address bar later read `/feed/` — the extension simply never ran on a
  first visit, only after a manual reload (the observed bug). Matching all of
  linkedin.com makes the script present from the landing page; the surface-area
  concern is handled instead at the *detection* layer (`findSuggestedPosts` only
  ever scans inside a real `[data-testid="mainFeed"]` and returns `[]` elsewhere —
  no `document.body` fallback — so non-feed pages are untouched), and the existing
  `document.body` MutationObserver (TD_DYNAMIC_FEED), bound to a node that survives
  the in-app route change, greys the feed as soon as the SPA renders it.

### Detecting "Suggested" posts  *(finalized against `Samples/Feed _ LinkedIn.html`)*
- **TD_SUGGESTED_DETECTION** — LinkedIn's feed markup uses obfuscated CSS classes and
  `componentkey` GUIDs that rotate between builds, so detection anchors on stable
  structure instead: the feed container is `[data-testid="mainFeed"]` (also
  `role="list"`) and each post is a `[role="listitem"]` within it. A post is treated
  as "Suggested" when it contains a **leaf element whose exact text is "Suggested"**
  (the visible label LinkedIn renders). Matching a leaf with an exact, whitespace-
  normalized word avoids false positives from body copy and tolerates LinkedIn's
  screen-reader text duplication. The search is scoped to the feed root so list items
  in unrelated widgets (sidebars, messaging) are not affected.
- **TD_DYNAMIC_FEED** — LinkedIn is a single-page app: the feed renders asynchronously
  after the content script runs, posts (and even a post's "Suggested" label) can appear
  later, infinite scroll adds more, and the feed *container element itself can be
  replaced* by a re-render. Newly rendered posts are caught with a `MutationObserver`,
  plus an initial pass on load. The observer is bound to a **stable node**
  (`document.body`), not the feed element — binding it to the feed element meant a
  re-render detached the observer and nothing greyed until a manual reload (the
  observed bug). The detection callback re-queries the current feed root on every pass,
  and mutation bursts are coalesced over `observeDebounceMs` to bound the rescan cost.
- **TD_IDEMPOTENT_MARK** — Each processed post is marked (via a data attribute) so it
  is not re-processed on subsequent mutations. Marking is kept low-visibility to
  minimize third-party detectability of the extension.

### The "greyed out" effect
- **TD_GREY_EFFECT** — "Greyed out and blurred to the point they can't be read" is
  implemented with a CSS filter combining full desaturation, reduced opacity, and a
  blur (`filter: grayscale(100%) opacity(~0.1) blur(~3px)`). Opacity alone left small
  text readable, so the blur guarantees unreadability while the post still occupies its
  layout space. Applied via a single injected stylesheet + a state class, not inline
  styles, to keep markup clean and detection low. Opacity and blur are config values.
- **TD_FADE_TRANSITION** — The fade is a CSS `transition` on the filter, with
  **different durations each way**: the fade-in is deliberately slow (`fadeDurationMs`,
  ~4s) so it is immediately perceptible on hover, while the reverse fade-out is ~3x
  faster (`reverseDurationMs`) for a snappier hide. Because a CSS transition is governed
  by the rule for the state being transitioned *to*, the slow duration is declared on
  the restored rule and the fast duration on the base greyed rule. Both are config
  values.
- **TD_FULL_RESTORE** — A fully hovered (restored) post returns to normal, unmodified
  appearance (`grayscale(0) opacity(1) blur(0)`).

### Hover behaviour
- **TD_HOVER_IMMEDIATE** — Per user feedback, there is **no dwell delay**. `mouseenter`
  applies the restore class immediately, so the slow fade-in starts at once and gives
  instant feedback; `mouseleave` removes it immediately, triggering the reverse. (This
  replaces the original 2-second dwell timer, which left the first 2 seconds of a hover
  with no visible response.)

### Cross-browser support
- **TD_CROSS_BROWSER** — Targets Chromium browsers and Firefox. The content scripts
  use only standard web APIs (no `chrome.*`/`browser.*`), so they run unchanged in
  both. The manifest adds `browser_specific_settings.gecko` (id +
  `strict_min_version: 109.0`, the first Firefox with MV3); Chromium ignores this key.
  The `gecko.id` is currently a placeholder (`unfeed@example.com`) and should be set
  to a real id before submitting to AMO.
  - *Future caveat:* the planned settings-backed log level (see TODO) is the first
    place that will touch an extension API (`storage`). To stay cross-browser it must
    feature-detect the `browser` (Promise-based, Firefox) vs `chrome` (callback,
    Chromium) namespace, or use a small polyfill — without adding a production
    dependency where avoidable.

### Cross-cutting (per AGENTS.md)
- **TD_CONFIG_LOCAL** — Tunable values (hover delay, fade duration, grey opacity, log
  level) live only in a local config module, not scattered through the code.
- **TD_LOG_LEVEL_SETTING** — Log level is changeable via config, not a code change.
  Logging is added throughout result processing to ease diagnosis.
- **TD_REUSABLE_CORE** — The grey/restore/hover logic is written generically so
  additional sites (beyond LinkedIn) can reuse it; LinkedIn-specific bits are limited to
  the post-detection selectors.
