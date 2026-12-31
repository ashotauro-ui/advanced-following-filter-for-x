# Privacy policy for X.com Following Filter and Time Limiter

Applies to version 1.3.3 for desktop Chrome and Firefox.

## What the extension uses

The extension reads the Following feed on x.com and twitter.com to rank and filter posts. It processes website content, including post text and links, author names, account identifiers, post IDs, timestamps, reply and repost information, and engagement counts. It checks the active page, visible posts, scrolling and end-of-feed position to hide duplicates and show progress. If you enable the optional time limiter, it measures approximate time spent using the selected Home feeds, using focus, visibility and recent input activity. It does not record the contents of keystrokes or mouse movements. This processing happens in the browser.

## Network requests

The extension can open X.com when you click its icon. It filters the responses to X’s own timeline requests and can change the requested batch size. Background preloading reuses the timeline request and its existing authentication headers, session credentials and pagination information to request older results from X. Turn **Preload older batches** off to stop these extra requests. X receives those requests under [its own privacy policy](https://x.com/en/privacy).

No feed, session credentials or activity records are sent to the developer, advertising services or analytics providers. The extension does not sell user data or use it for advertising, credit decisions or purposes unrelated to filtering and limiting time on the feed.

## Storage and controls

- The extension saves filter preferences, timer settings and time-use records (daily/session totals, allowance extensions and related timestamps) in local extension storage on your device. The former optional account checklist is removed on upgrade. Uninstalling the extension removes its local extension storage.
- Feed batches and filtering results stay in page memory. Reloading the page clears that working state. The extension uses page messages to communicate filter preferences and aggregate status. Timer data is not sent to page scripts.
- Using **Continue from here** temporarily stores pagination information, post IDs, account identifiers, viewed handles and progress in the X tab’s session storage. Page scripts can access that storage. The extension removes the records when it starts again and ignores records older than 30 seconds. Close the tab to clear the session.
- The quick filter toggle stores a bypass flag and a short-lived reload marker in the current X tab’s session storage, which X page scripts can access. It does not contain timing data. The bypass ends when the tab closes or you re-enable filtering.
- To stop the extension running, disable or remove it and reload any open X tabs.

## Contact

Use the [project issue tracker](https://github.com/ashotauro-ui/advanced-following-filter-for-x/issues) for questions. Reports there are public. Please omit account credentials, private posts and personal information.
