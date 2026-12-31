# Build and test

The optional browser-test.cjs requires Playwright and its Chromium binary.
Run each script under `tests/` with Node.js 20 or later. The fixtures simulate requests and browser events. They cannot verify X’s current response format or browser injection timing.

Run `python build.py` with Python 3.9 or later to generate both ZIP files in `downloads/`. No third-party packages are required. Chromium uses the root manifest. Firefox adds the Gecko settings from `firefox.json` and uses the same JavaScript via the browser API.

For a manual check, install each build using the README, open Following, change display order, save and refresh. Verify that the settings page reports recognised posts, the same author does not appear twice at the default limit and For You remains unaffected. Test both initial wait settings and turn filtering off before comparing the unfiltered feed.

The Firefox ZIP is an unsigned submission package. A normal persistent installation requires Mozilla signing. Keep the same Gecko ID for subsequent versions.

For a timing check run node tests/clock.js. The test simulates the content script,
background worker, two tab IDs, navigation and storage with a controlled clock.
For a live check set Daily minutes to 1, switch tabs, resume and wait for the
block. Confirm Messages is available. Return to Home, reload, grant five more
minutes and restore your preferred daily allowance. Test only one installed
copy of the extension at a time.

For v1.3.3 run `node tests/toggle.js` for the simulated toggle lifecycle.
The optional `node tests/toggle-browser.cjs /path/to/unpacked/chrome` tests
real Chromium injection against a synthetic X feed using Playwright; specify
CHROMIUM_PATH if needed. No live X connection is required.
Manually test Disable filter / Enable filter beside the countdown on both
browsers, including timer off, hidden countdown, global filtering off,
the Show quick filter toggle setting, and an expired daily allowance.
