/*
 * Tests for the LinkedIn adapter's "Suggested" detection (TD_SUGGESTED_DETECTION).
 *
 * Fixtures mirror the real markup captured in Samples/Feed _ LinkedIn.html:
 * a feed list container (`data-testid="mainFeed"`) holding `role="listitem"`
 * posts, each rendering its label as a leaf <span>. Obfuscated CSS classes are
 * intentionally omitted since detection does not rely on them.
 */
'use strict';

var loadUnfeed = require('./load-unfeed');

var Unfeed;
var feed;

beforeEach(function () {
  document.body.innerHTML = '';
  // The feed list container that the adapter scopes its search to.
  feed = document.createElement('div');
  feed.setAttribute('data-testid', 'mainFeed');
  feed.setAttribute('role', 'list');
  document.body.appendChild(feed);

  Unfeed = loadUnfeed();
});

// Build a feed post (an ARIA list item) whose header renders the given label
// (e.g. "Suggested", "Promoted", or a connection degree). The label is a leaf
// span, as LinkedIn renders it; a body line is included to guard against
// false positives from post copy.
function makePost(headerLabel) {
  var post = document.createElement('div');
  post.setAttribute('role', 'listitem');
  post.innerHTML =
    '<div><span aria-hidden="true">Feed post</span></div>' +
    '<p><span>' + headerLabel + '</span></p>' +
    '<div><span>Some post body text here.</span></div>';
  feed.appendChild(post);
  return post;
}

describe('isSuggested (TD_SUGGESTED_DETECTION)', function () {
  test('matches a post whose header reads "Suggested"', function () {
    expect(Unfeed.linkedin.isSuggested(makePost('Suggested'))).toBe(true);
  });

  test('is case- and whitespace-insensitive', function () {
    expect(Unfeed.linkedin.isSuggested(makePost('  SUGGESTED  '))).toBe(true);
  });

  test('does not match a promoted post', function () {
    expect(Unfeed.linkedin.isSuggested(makePost('Promoted'))).toBe(false);
  });

  test('does not match an ordinary connection post', function () {
    expect(Unfeed.linkedin.isSuggested(makePost('1st'))).toBe(false);
  });
});

describe('findSuggestedPosts (TD_SUGGESTED_DETECTION)', function () {
  test('returns only the suggested posts in the feed', function () {
    makePost('1st');
    var suggestedA = makePost('Suggested');
    makePost('Promoted');
    var suggestedB = makePost('Suggested');

    var found = Unfeed.linkedin.findSuggestedPosts();
    expect(found).toHaveLength(2);
    expect(found).toContain(suggestedA);
    expect(found).toContain(suggestedB);
  });

  test('returns an empty set when the feed has no suggested posts', function () {
    makePost('1st');
    makePost('Promoted');
    expect(Unfeed.linkedin.findSuggestedPosts()).toHaveLength(0);
  });

  // The script is injected across all of linkedin.com (TD_CONTENT_SCRIPT_SCOPE),
  // so it runs on non-feed pages too. With no feed container present, detection
  // must return nothing — never fall back to scanning the whole page, which could
  // grey a stray "Suggested" list item elsewhere (e.g. the connections sidebar).
  test('returns an empty set on a page with no feed container', function () {
    document.body.innerHTML = '';   // no [data-testid="mainFeed"]

    var stray = document.createElement('div');
    stray.setAttribute('role', 'listitem');
    stray.innerHTML = '<p><span>Suggested</span></p>';  // would match if scanned
    document.body.appendChild(stray);

    expect(Unfeed.linkedin.findSuggestedPosts()).toHaveLength(0);
    expect(stray.classList.contains(Unfeed.core.CLASS.grey)).toBe(false);
  });
});

// Regression guard against the real captured DOM. The sample is gitignored, so
// this group is skipped automatically when it is not present locally.
var fs = require('fs');
var path = require('path');
var SAMPLE_PATH = path.join(__dirname, '..', 'Samples', 'Feed _ LinkedIn.html');
var sampleSuite = fs.existsSync(SAMPLE_PATH) ? describe : describe.skip;

sampleSuite('against captured LinkedIn sample (TD_SUGGESTED_DETECTION)', function () {
  test('locates the feed and exactly its suggested posts', function () {
    var html = fs.readFileSync(SAMPLE_PATH, 'utf8');
    var sampleDoc = new DOMParser().parseFromString(html, 'text/html');

    var sampleFeed = sampleDoc.querySelector(Unfeed.linkedin.SELECTORS.feedRoot);
    expect(sampleFeed).not.toBeNull();

    var posts = Array.prototype.slice.call(
      sampleFeed.querySelectorAll(Unfeed.linkedin.SELECTORS.post)
    );
    expect(posts.length).toBeGreaterThanOrEqual(1);

    var suggested = posts.filter(function (p) { return Unfeed.linkedin.isSuggested(p); });
    expect(suggested).toHaveLength(1);
  });
});

describe('start wires the core to the feed (EUD_LI_GREY_SUGGESTED)', function () {
  test('greys suggested posts and injects styles on start', function () {
    makePost('1st');
    var suggested = makePost('Suggested');

    Unfeed.linkedin.start();

    expect(document.getElementById(Unfeed.core.STYLE_ID)).not.toBeNull();
    expect(suggested.classList.contains(Unfeed.core.CLASS.grey)).toBe(true);
  });
});

// These reproduce the reported "sometimes nothing fades on load" race: the feed
// renders asynchronously after start() runs (TD_DYNAMIC_FEED).
describe('asynchronous feed rendering (TD_DYNAMIC_FEED)', function () {
  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  test('greys a suggested post added to the feed after start()', function () {
    Unfeed.linkedin.start();                 // feed is empty at this point

    var suggested = makePost('Suggested');   // post arrives later
    return wait(Unfeed.config.observeDebounceMs + 50).then(function () {
      expect(suggested.classList.contains(Unfeed.core.CLASS.grey)).toBe(true);
    });
  });

  test('greys a post only once its "Suggested" label hydrates later', function () {
    Unfeed.linkedin.start();

    // A post is inserted before its header label has rendered.
    var post = document.createElement('div');
    post.setAttribute('role', 'listitem');
    post.innerHTML = '<div><span aria-hidden="true">Feed post</span></div>';
    feed.appendChild(post);

    return wait(Unfeed.config.observeDebounceMs + 50).then(function () {
      // Not yet "Suggested", so it stays untouched.
      expect(post.classList.contains(Unfeed.core.CLASS.grey)).toBe(false);

      // The label hydrates in afterwards.
      var label = document.createElement('p');
      label.innerHTML = '<span>Suggested</span>';
      post.appendChild(label);
      return wait(Unfeed.config.observeDebounceMs + 50);
    }).then(function () {
      expect(post.classList.contains(Unfeed.core.CLASS.grey)).toBe(true);
    });
  });
});
