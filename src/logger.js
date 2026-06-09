/*
 * Unfeed leveled logger.
 *
 * Wraps console with a configurable level (Unfeed.config.logLevel) so verbosity
 * is a settings change, not a code change (TD_LOG_LEVEL_SETTING). Every message
 * is prefixed with "[Unfeed]" for easy filtering in the console.
 */
(function (global) {
  'use strict';

  var Unfeed = (global.Unfeed = global.Unfeed || {});

  // Lower number = more verbose. A message is emitted when its level is at or
  // above the configured threshold.
  var LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

  function currentThreshold() {
    var configured = Unfeed.config && Unfeed.config.logLevel;
    return LEVELS[configured] || LEVELS.info;
  }

  function emit(level, args) {
    if (LEVELS[level] < currentThreshold()) {
      return;
    }
    var consoleFn = (typeof console !== 'undefined' && console[level]) || (typeof console !== 'undefined' && console.log);
    if (consoleFn) {
      consoleFn.apply(console, ['[Unfeed]'].concat(Array.prototype.slice.call(args)));
    }
  }

  Unfeed.logger = {
    debug: function () { emit('debug', arguments); },
    info: function () { emit('info', arguments); },
    warn: function () { emit('warn', arguments); },
    error: function () { emit('error', arguments); }
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
