# Build and test

Run each script under `tests/` with Node.js 20 or later. The fixtures simulate requests and browser events. They cannot verify X’s current response format or browser injection timing.

Run `python build.py` with Python 3.9 or later to generate both ZIP files in `downloads/`. No third-party packages are required. Chromium uses the root manifest. Firefox adds the Gecko settings from `firefox.json` and uses the same JavaScript via the browser API.

For a manual check, install each build using the README, open Following, change display order, save and refresh. Verify that the settings page reports recognised posts, the same author does not appear twice at the default limit and For You remains unaffected. Test both initial wait settings and turn filtering off before comparing the unfiltered feed.

The Firefox ZIP is an unsigned submission package. A normal persistent installation requires Mozilla signing. Keep the same Gecko ID for subsequent versions.
