# The Unfeed Extension
Unfeed is a browser extension for making unwanted feed-style content fade into the background

## LinkedIn
* In the user's feed, all elements in "Suggested" posts appear greyed out and blurred to the point that they cannot be read.
* As soon as the user mouses over a greyed-out Suggested post, it immediately begins to fade back in, very slowly, so the user can tell something is happening.
* The fade-in process will reverse itself as soon as the user mouses off of that post.

## Installing locally

Unfeed is unlikely to ever be published to an extension store, so load it in your browser's developer mode.

### Chrome / Chromium (also Edge, Brave)
1. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`).
2. Turn on **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select this project folder — the one containing `manifest.json`.
4. Visit `https://www.linkedin.com/feed/`; Suggested posts will grey out.

After changing the code, click the **reload** (↻) icon on the Unfeed card to pick up the changes.

### Firefox
Firefox loads unpacked extensions as *temporary* add-ons, which are removed when you restart the browser.

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select this project's `manifest.json`.
4. Visit `https://www.linkedin.com/feed/`.

After changing the code, click **Reload** on the Unfeed entry.

> **Snap / Flatpak Firefox (common on Ubuntu):** these sandboxed builds can only read files under your home directory. If the project lives elsewhere (e.g. `/srv`), every script fails to load with *"Unable to load script…"*. Work around it by packaging a single `.xpi` into your home folder and loading that in step 3 instead of `manifest.json`:
> ```
> cd /path/to/unfeed_extension && rm -f ~/unfeed.xpi && zip -r -X ~/unfeed.xpi manifest.json src
> ```
> A single archive needs only one file-access grant, so the sandbox can read it. Rebuild and reload after code changes.

## License

This work is dedicated to the public domain under [CC0 1.0 Universal](LICENSE). To the extent possible under law, the author(s) have waived all copyright and related or neighboring rights to it.
