/*
 * Test helper: load the Unfeed content-script modules into the jsdom global, in
 * the same order the manifest injects them. Returns the Unfeed namespace. Jest's
 * module registry is reset each call so every test starts from fresh config/state.
 */
'use strict';

module.exports = function loadUnfeed() {
  // Reset Jest's module registry so the modules re-execute (and rebuild a clean
  // config) on every call. require.cache is Jest-managed, so this is the
  // supported way to force a re-run.
  jest.resetModules();
  delete global.Unfeed;

  // Flag so linkedin.js does not auto-start; tests drive functions directly.
  global.__UNFEED_TEST__ = true;

  require('../src/config.js');
  require('../src/logger.js');
  require('../src/unfeed-core.js');
  require('../src/linkedin.js');

  // Keep test output clean: suppress informational logging by default. Tests
  // that exercise log-level behaviour set their own level.
  global.Unfeed.config.logLevel = 'error';

  return global.Unfeed;
};
