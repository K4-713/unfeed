/*
 * Unfeed core — site-agnostic greying / hover-restore logic (TD_REUSABLE_CORE).
 *
 * This module knows nothing about LinkedIn. A site adapter (e.g. linkedin.js)
 * supplies the elements to grey; the core handles the visual effect, the hover
 * behaviour, and watching for newly inserted elements. New sites reuse this as-is.
 *
 * Effect mechanics:
 *   - greyed posts get the `unfeed-grey` class           (EUD_LI_GREY_SUGGESTED)
 *   - mouseenter immediately adds `unfeed-restore`        (EUD_LI_HOVER_FADEIN)
 *   - mouseleave immediately removes `unfeed-restore`     (EUD_LI_REVERSE_ON_LEAVE)
 * The grey <-> restore fade is driven by injected CSS (TD_FADE_TRANSITION).
 *
 * Uses plain DOM APIs only — no third-party libraries (TD_NO_JQUERY).
 */
(function (global) {
  'use strict';

  var Unfeed = (global.Unfeed = global.Unfeed || {});

  var CLASS = { grey: 'unfeed-grey', restore: 'unfeed-restore' };
  var MARK = 'data-unfeed';       // marks a post as already processed (TD_IDEMPOTENT_MARK)
  var STYLE_ID = 'unfeed-styles';

  function log() {
    return (Unfeed.logger) || { debug: noop, info: noop, warn: noop, error: noop };
  }
  function noop() {}

  /*
   * Inject the Unfeed stylesheet once. Values come from config so styling stays
   * in the local config (TD_CONFIG_LOCAL / TD_GREY_EFFECT / TD_FADE_TRANSITION).
   */
  function injectStyles(doc) {
    doc = doc || global.document;
    if (!doc || doc.getElementById(STYLE_ID)) {
      return false;
    }
    var cfg = Unfeed.config;
    // Fade-in and fade-out use different durations (TD_FADE_TRANSITION). A CSS
    // transition is governed by the rule for the state being transitioned *to*,
    // so the slow fade-in duration lives on the restored rule and the faster
    // reverse duration lives on the base greyed rule.
    var css =
      '.' + CLASS.grey + '{' +
        'filter:grayscale(100%) opacity(' + cfg.greyOpacity + ') blur(' + cfg.greyBlurPx + 'px);' +
        'transition:filter ' + cfg.reverseDurationMs + 'ms ease;' +   // governs fade-OUT
      '}' +
      '.' + CLASS.grey + '.' + CLASS.restore + '{' +
        'filter:grayscale(0%) opacity(1) blur(0);' +                  // TD_FULL_RESTORE
        'transition:filter ' + cfg.fadeDurationMs + 'ms ease;' +      // governs fade-IN
      '}';

    var style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    (doc.head || doc.documentElement).appendChild(style);
    log().info('injected styles');
    return true;
  }

  /*
   * Wire up hover-to-restore on a single post. There is no dwell delay
   * (TD_HOVER_IMMEDIATE): mouseenter applies the restore class at once, so the
   * slow CSS fade-in starts immediately and gives instant feedback; mouseleave
   * removes it at once, triggering the reverse (EUD_LI_REVERSE_ON_LEAVE).
   *
   * mouseenter/mouseleave are used (not mouseover/mouseout) because they do not
   * fire for movement between a post's own descendants.
   */
  function attachHover(el) {
    el.addEventListener('mouseenter', function () {
      el.classList.add(CLASS.restore);
      log().debug('pointer entered, fading post in', el);
    });

    el.addEventListener('mouseleave', function () {
      el.classList.remove(CLASS.restore);
      log().debug('pointer left, reversing fade', el);
    });
  }

  /*
   * Grey a single post if it has not been handled yet. Idempotent: a post that
   * is already marked is left untouched (TD_IDEMPOTENT_MARK). Returns true if it
   * processed the post this call, false if it was already done.
   */
  function processPost(el) {
    if (el.getAttribute(MARK)) {
      return false;
    }
    el.setAttribute(MARK, 'grey');
    el.classList.add(CLASS.grey);     // EUD_LI_GREY_SUGGESTED
    attachHover(el);
    log().debug('greyed suggested post', el);
    return true;
  }

  /*
   * Process a collection (array or NodeList) of posts. Returns the number newly
   * greyed this call.
   */
  function processAll(posts) {
    var list = posts || [];
    var greyed = 0;
    for (var i = 0; i < list.length; i++) {
      if (processPost(list[i])) {
        greyed += 1;
      }
    }
    if (greyed > 0) {
      log().info('greyed ' + greyed + ' new suggested post(s)');
    }
    return greyed;
  }

  /*
   * Watch for lazily inserted/late-rendered posts (TD_DYNAMIC_FEED) and grey any
   * new ones. `getPosts` re-queries the current target posts on each pass, so it
   * must look up its container freshly (not capture an element) — single-page
   * apps may replace the feed container after load. For that reason callers
   * should pass a *stable* root (e.g. document.body); a transient feed element
   * can be detached by a re-render, silently killing the observer.
   *
   * Mutations are coalesced over config.observeDebounceMs so a burst of feed
   * activity triggers a single re-scan. Returns the MutationObserver so callers
   * can disconnect it.
   */
  function observe(root, getPosts) {
    var target = (root && root.nodeType) ? root : global.document.body;
    var timer = null;
    function rescan() {
      timer = null;
      processAll(getPosts());
    }
    var observer = new global.MutationObserver(function () {
      if (timer === null) {
        timer = global.setTimeout(rescan, Unfeed.config.observeDebounceMs);
      }
    });
    observer.observe(target, { childList: true, subtree: true });
    log().info('observing for new suggested posts');
    return observer;
  }

  Unfeed.core = {
    CLASS: CLASS,
    MARK: MARK,
    STYLE_ID: STYLE_ID,
    injectStyles: injectStyles,
    attachHover: attachHover,
    processPost: processPost,
    processAll: processAll,
    observe: observe
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
