/*
 * Unfeed LinkedIn adapter.
 *
 * The only LinkedIn-specific knowledge in the extension lives here: how to find
 * "Suggested" posts in the feed (TD_SUGGESTED_DETECTION). Everything else is
 * handled by the reusable core (unfeed-core.js).
 *
 * Selectors are anchored on LinkedIn's stable ARIA roles and `data-testid`
 * rather than its CSS classes / componentkeys, which are obfuscated and rotate
 * between builds (confirmed against Samples/Feed _ LinkedIn.html). A post is
 * identified as "Suggested" by the visible "Suggested" label text it renders,
 * which survives class-name churn.
 *
 * Uses plain DOM APIs only — no third-party libraries (TD_NO_JQUERY).
 */
(function (global) {
  'use strict';

  var Unfeed = (global.Unfeed = global.Unfeed || {});
  var log = Unfeed.logger || { debug: function () {}, info: function () {}, warn: function () {} };

  var SELECTORS = {
    // The feed list container. `data-testid="mainFeed"` is stable across builds.
    feedRoot: '[data-testid="mainFeed"]',
    // A single feed update. Each post is an ARIA list item within the feed.
    post: '[role="listitem"]'
  };
  // The visible label LinkedIn shows on suggested posts (compared normalized).
  var SUGGESTED_LABEL = 'suggested';

  // A post is "Suggested" when it contains a leaf element whose own text is
  // exactly the "Suggested" label. Matching a *leaf* (no child elements) with an
  // exact word avoids false positives from body copy that merely mentions the
  // word, and tolerates LinkedIn's screen-reader text duplication.
  function isSuggested(post) {
    var leaves = post.getElementsByTagName('*');
    for (var i = 0; i < leaves.length; i++) {
      var el = leaves[i];
      if (el.children.length === 0 &&
          (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase() === SUGGESTED_LABEL) {
        return true;
      }
    }
    return false;
  }

  function feedRoot() {
    return global.document.querySelector(SELECTORS.feedRoot) || global.document.body;
  }

  // Returns the current set of "Suggested" posts in the feed (as an array).
  // Scoped to the feed root so list items in unrelated widgets (sidebars,
  // messaging) are ignored.
  function findSuggestedPosts() {
    var candidates = feedRoot().querySelectorAll(SELECTORS.post);
    return Array.prototype.filter.call(candidates, isSuggested);
  }

  var activeObserver = null;

  // Apply Unfeed to the LinkedIn feed: style, grey current Suggested posts, then
  // watch for more as the feed renders/loads (TD_DYNAMIC_FEED).
  function start() {
    Unfeed.core.injectStyles(global.document);
    var greyed = Unfeed.core.processAll(findSuggestedPosts());
    log.info('LinkedIn adapter started; greyed ' + greyed + ' suggested post(s) on load');

    // Observe document.body (a stable node), NOT the feed element: LinkedIn is a
    // SPA that renders the feed asynchronously and can replace the feed container
    // after load. Binding the observer to the feed element meant a re-render
    // detached it and nothing greyed until a reload. findSuggestedPosts re-queries
    // the current feed root on every pass, so a stable root still finds new posts.
    if (activeObserver) {
      activeObserver.disconnect();
    }
    activeObserver = Unfeed.core.observe(global.document.body, findSuggestedPosts);
  }

  Unfeed.linkedin = {
    SELECTORS: SELECTORS,
    isSuggested: isSuggested,
    findSuggestedPosts: findSuggestedPosts,
    start: start
  };

  // Auto-start when injected into a real page (skipped under tests, which drive
  // the functions directly).
  if (global.document && !global.__UNFEED_TEST__) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
