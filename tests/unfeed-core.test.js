/*
 * Tests for the reusable Unfeed core (unfeed-core.js).
 * Each test is tagged with the SPEC.md item(s) it covers.
 */
'use strict';

var loadUnfeed = require('./load-unfeed');

var Unfeed;

beforeEach(function () {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  Unfeed = loadUnfeed();
});

// Dispatch a native mouse event (mouseenter/mouseleave do not bubble, so they
// are dispatched directly on the target element).
function fire(el, type) {
  el.dispatchEvent(new window.MouseEvent(type, { bubbles: false }));
}

// Resolve after `ms` real milliseconds (for debounced MutationObserver passes).
function wait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

// Build a greyed post already wired with hover handlers, appended to the body.
function makeGreyedPost() {
  var el = document.createElement('div');
  el.className = 'post';
  document.body.appendChild(el);
  Unfeed.core.processPost(el);
  return el;
}

describe('injectStyles (TD_GREY_EFFECT, TD_FADE_TRANSITION, TD_CONFIG_LOCAL)', function () {
  test('injects a single stylesheet driven by config values', function () {
    Unfeed.core.injectStyles(document);
    var style = document.getElementById(Unfeed.core.STYLE_ID);
    expect(style).not.toBeNull();
    expect(style.textContent).toContain('opacity(' + Unfeed.config.greyOpacity + ')');
    expect(style.textContent).toContain('blur(' + Unfeed.config.greyBlurPx + 'px)');
    expect(style.textContent).toContain(Unfeed.config.fadeDurationMs + 'ms');     // fade-in
    expect(style.textContent).toContain(Unfeed.config.reverseDurationMs + 'ms');  // fade-out
    expect(style.textContent).toContain('grayscale(100%)');
  });

  test('is idempotent (does not inject twice)', function () {
    Unfeed.core.injectStyles(document);
    Unfeed.core.injectStyles(document);
    expect(document.querySelectorAll('#' + Unfeed.core.STYLE_ID).length).toBe(1);
  });
});

describe('processPost (EUD_LI_GREY_SUGGESTED, TD_IDEMPOTENT_MARK)', function () {
  test('greys an unprocessed post and marks it', function () {
    var el = document.createElement('div');
    document.body.appendChild(el);

    expect(Unfeed.core.processPost(el)).toBe(true);
    expect(el.classList.contains(Unfeed.core.CLASS.grey)).toBe(true);
    expect(el.getAttribute(Unfeed.core.MARK)).toBe('grey');
  });

  test('does not re-process an already-greyed post', function () {
    var el = document.createElement('div');
    document.body.appendChild(el);

    expect(Unfeed.core.processPost(el)).toBe(true);
    expect(Unfeed.core.processPost(el)).toBe(false);
  });
});

describe('processAll (EUD_LI_GREY_SUGGESTED)', function () {
  test('greys every post in the set and counts newly greyed', function () {
    var posts = [];
    for (var i = 0; i < 3; i++) {
      var el = document.createElement('div');
      el.className = 'post';
      document.body.appendChild(el);
      posts.push(el);
    }

    expect(Unfeed.core.processAll(document.querySelectorAll('.post'))).toBe(3);
    posts.forEach(function (el) {
      expect(el.classList.contains(Unfeed.core.CLASS.grey)).toBe(true);
    });
    // Running again greys nothing new.
    expect(Unfeed.core.processAll(document.querySelectorAll('.post'))).toBe(0);
  });
});

describe('hover fade-in (EUD_LI_HOVER_FADEIN, TD_HOVER_IMMEDIATE)', function () {
  test('begins restoring immediately on mouseenter (no dwell delay)', function () {
    var el = makeGreyedPost();

    fire(el, 'mouseenter');
    // The restore class is applied at once; the slowness is the CSS transition.
    expect(el.classList.contains(Unfeed.core.CLASS.restore)).toBe(true);
  });
});

describe('reverse on leave (EUD_LI_REVERSE_ON_LEAVE)', function () {
  test('removes the restore state as soon as the pointer leaves', function () {
    var el = makeGreyedPost();

    fire(el, 'mouseenter');
    expect(el.classList.contains(Unfeed.core.CLASS.restore)).toBe(true);

    fire(el, 'mouseleave');
    expect(el.classList.contains(Unfeed.core.CLASS.restore)).toBe(false);
    // The post remains greyed underneath (only the restore overlay is removed).
    expect(el.classList.contains(Unfeed.core.CLASS.grey)).toBe(true);
  });
});

describe('observe (TD_DYNAMIC_FEED)', function () {
  test('greys posts inserted after observation starts (debounced)', function () {
    var root = document.createElement('div');
    document.body.appendChild(root);
    var getPosts = function () { return root.querySelectorAll('.post'); };

    Unfeed.core.observe(root, getPosts);

    var post = document.createElement('div');
    post.className = 'post';
    root.appendChild(post);

    // The re-scan is coalesced over observeDebounceMs, so wait past that window.
    return wait(Unfeed.config.observeDebounceMs + 50).then(function () {
      expect(post.classList.contains(Unfeed.core.CLASS.grey)).toBe(true);
    });
  });

  test('re-scans even when the container is replaced after observation (SPA race)', function () {
    // Models LinkedIn replacing the feed container after load: the observer is
    // bound to a stable root (document.body), while getPosts looks the container
    // up fresh each pass — so posts in a brand-new container still get greyed.
    var getPosts = function () {
      var container = document.querySelector('#feed');
      return container ? container.querySelectorAll('.post') : [];
    };
    Unfeed.core.observe(document.body, getPosts);

    // A fresh container appears after observation started, with a post inside.
    var container = document.createElement('div');
    container.id = 'feed';
    var post = document.createElement('div');
    post.className = 'post';
    container.appendChild(post);
    document.body.appendChild(container);

    return wait(Unfeed.config.observeDebounceMs + 50).then(function () {
      expect(post.classList.contains(Unfeed.core.CLASS.grey)).toBe(true);
    });
  });
});

describe('logger level gating (TD_LOG_LEVEL_SETTING)', function () {
  test('suppresses messages below the configured level', function () {
    Unfeed.config.logLevel = 'warn';
    var debugSpy = jest.spyOn(console, 'debug').mockImplementation(function () {});
    var warnSpy = jest.spyOn(console, 'warn').mockImplementation(function () {});

    Unfeed.logger.debug('should be hidden');
    Unfeed.logger.warn('should show');

    expect(debugSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();

    debugSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
