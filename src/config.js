/*
 * Unfeed configuration (TD_CONFIG_LOCAL).
 *
 * All tunable values live here and nowhere else, so behaviour can be adjusted
 * without hunting through the logic. Loaded as the first Unfeed file in the
 * content-script list, so later files can read `Unfeed.config`.
 */
(function (global) {
  'use strict';

  var Unfeed = (global.Unfeed = global.Unfeed || {});

  Unfeed.config = {
    // How long (ms) the fade-IN takes on hover. Deliberately slow so it is
    // immediately perceptible; larger = slower. TD_FADE_TRANSITION
    fadeDurationMs: 4000,

    // How long (ms) the fade-OUT (reverse, on mouse-off) takes. Faster than the
    // fade-in for a snappier hide (~1/3 here). TD_FADE_TRANSITION
    reverseDurationMs: 1333,

    // Opacity of a greyed-out post (0 = invisible, 1 = normal). TD_GREY_EFFECT
    greyOpacity: 0.1,

    // Blur (px) on a greyed-out post; ensures text is unreadable. TD_GREY_EFFECT
    greyBlurPx: 3,

    // How long (ms) to coalesce bursts of feed DOM mutations before re-scanning
    // for newly rendered suggested posts. TD_DYNAMIC_FEED
    observeDebounceMs: 200,

    // Logging verbosity: 'debug' | 'info' | 'warn' | 'error'.
    // Changeable here without a code change. TD_LOG_LEVEL_SETTING
    logLevel: 'info'
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
