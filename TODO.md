# TODO

## Blocking — needs a live browser
- [ ] **Manual smoke test in a browser.** Confirm: suggested posts grey out, 2s
      hover fades a post in, mouseleave reverses it, and scrolling greys newly
      loaded suggested posts.
      - Chrome: chrome://extensions → Developer mode → Load unpacked → this folder.
      - Firefox: about:debugging → This Firefox → Load Temporary Add-on → manifest.json.
- [ ] **Set a real `gecko.id`** in the manifest before any AMO (Firefox) submission
      (currently the placeholder `unfeed@example.com`).

## Next features / hardening
- [ ] **Settings-backed log level (TD_LOG_LEVEL_SETTING).** Wire `config.logLevel`
      to extension storage so it can change without editing the file, and add a
      popup/options UI. (Today it is a config-file edit.) Must feature-detect
      `browser` vs `chrome` to stay cross-browser (TD_CROSS_BROWSER).
- [ ] **Add an extension icon** (manifest `icons` is currently empty).
- [ ] **Verify behaviour against LinkedIn's "Promoted"/ad posts** — confirm they
      are correctly *excluded* (only "Suggested" is targeted per the README).
- [ ] Consider a second site adapter once the LinkedIn flow is validated end-to-end
      (the core is already site-agnostic — TD_REUSABLE_CORE).

## Done
- [x] Spec derived from README (`SPEC.md`, EUD_/TD_ tags).
- [x] MV3 manifest + content-script load order.
- [x] Reusable core: grey effect, 2s hover restore, reverse-on-leave, dynamic-feed
      MutationObserver, idempotent marking, config-driven injected styles.
- [x] LinkedIn adapter with "Suggested" detection + auto-start, finalized against a
      real captured feed (ARIA `role`/`data-testid` anchors; leaf-text label match).
- [x] Regression test that runs detection against the captured `Samples/` page.
- [x] Config module + leveled logger.
- [x] Removed jQuery entirely (TD_NO_JQUERY) — content scripts now use plain DOM APIs
      with no runtime dependencies; behaviour verified unchanged by the test suite.
- [x] Jest + jsdom test harness; 17 tests passing, tagged to spec items.
