# <img src="icons/top-96.png" width="42" alt="X TOP" align="absmiddle"> X.com Following Filter and Time Limiter

I like X’s **Following** tab because I choose who I hear from. But sometimes I’d scroll past a dozen posts from one person and miss the only thing someone else had posted all week.

I didn’t want to unfollow people just because they posted a lot. I wanted to catch up on one or two good posts from each person I follow, then get on with my day without getting sucked into doomscrolling. That’s why I built this extension.

**New in v1.3.3:** Set optional daily or session time limits for Following, For You or both, with a countdown and a break screen. Temporarily disable or re-enable the Following filter using the quick toggle without resetting your time allowance.

## How it works

By default, the extension shows **one post per account from the past 24 hours** in your Following feed. You can choose up to three posts per account and set a time window of 12 hours, 24 hours, 48 hours, 7 days or 30 days. Replies and reposts are off by default.

To help you catch posts from people who rarely post, the filter can show their latest eligible older post if none qualify within your time window. Turn off **Show latest older post if none qualify** for a strict cut-off.

### Choosing and ordering posts

- **Select by** decides which posts to keep from each account. Choose engagement, engagement per hour, likes, most recent or engagement relative to views.
- **Display order** decides how to arrange the selected posts from all accounts. Choose engagement per hour, total engagement or newest first.

For example, set **Select by** to **Likes** and **Display order** to **Chronological (newest first)**. With a limit of one post per account, you’ll see each person’s most liked post, starting with the newest of those posts.

Each like earns one point. Each reply or repost earns two. **Engagement per hour** divides the total by the post’s age in hours, counting the first hour as a full hour. A two-hour-old post with 20 points scores 10 per hour, ahead of a ten-hour-old post with 50 points that scores 5 per hour.

## Download v1.3.3

| Desktop browser | Download | Installation |
| --- | --- | --- |
| Chrome, Edge or Brave | [Chrome ZIP](downloads/X.com-Following-Filter-and-Time-Limiter-Chrome-v1.3.3.zip?raw=true) | Extract and load unpacked |
| Firefox 140 or later | [Firefox test ZIP](downloads/X.com-Following-Filter-and-Time-Limiter-Firefox-v1.3.3.zip?raw=true) | Temporary, unsigned |

**Chrome, Edge or Brave** — Extract the ZIP to a folder you’ll keep. Open your browser’s extensions page, enable **Developer mode**, click **Load unpacked** and select the folder containing `manifest.json`.

**Firefox** — Extract the ZIP, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select `manifest.json`. Firefox removes the temporary extension when it restarts. This test build is unsigned.

**Upgrading from v1.0.0 on Chrome, Edge or Brave?** Extract the new ZIP over the old files in the same folder, including the new `icons` folder. Reload the extension on your browser’s extensions page and refresh X. The new menu permission lets you open filter settings from the toolbar.

## Using the toolbar

Pin **X.com Following Filter and Time Limiter** (the X TOP icon) to your browser toolbar. Click the icon to open X.com in a new tab.

To change the filter, open the **Following** tab on X, right-click the toolbar icon and choose **Filter settings**. Adjust your preferences, then click **Save and reload X**.

### Quick filter toggle (v1.3.3)

Click **Disable filter** alongside the countdown on Following to reload X's original, unfiltered feed. Click **Enable filter** to reload and restore your saved filter preferences. Both actions start again at the top of the feed. Previously removed posts are restored insofar as X serves them again; the extension cannot retrieve posts X no longer supplies.

The temporary bypass belongs to the current tab and survives a normal refresh. Closing the tab or saving options from it restores the saved filter state. The timer remains independent and its accumulated usage is not reset. You can use the toggle even with the timer switched off.

Uncheck **Show quick filter toggle** in Filter settings to hide the button. If another tab is already bypassed, it retains its Enable filter button until you re-enable it or close that tab. **Filter Following** remains the global on/off setting.

### Feed time limit

Right-click **X TOP → Filter settings**, select **Enable time limit** under **Timer settings** and choose a daily allowance. The timer starts off disabled. Try one minute to check the countdown, warning and block. The default allowance is 15 minutes across both Home feeds. For a session limit, enter a second allowance in minutes. Five minutes away from active feed use starts a fresh session.

The timer only counts the focused feed and pauses after 60 seconds without input. Daily usage is shared by tabs in the same browser profile and resets at midnight or a local time you choose. Disable **Allow five extra minutes** to hide the extra-time button on the limit screen. You can still change settings. Messages, profiles, individual posts, search and bookmarks remain accessible.

**Always open X.com on Following** is enabled by default. Switch to For You at any time. To keep X’s remembered tab, disable this option. Automatic tab selection and limiting just one feed rely on English tab labels.

The optional account checklist has been removed. Existing lists are deleted when you update the same installation.

## What to expect

The extension can only compare posts that X supplies. It loads older batches in the background. If you’d like it to compare more posts before showing the first results, enable **Wait up to 20 seconds to rank older batches**.

Later batches can’t replace posts you’ve already seen, so you may miss some accounts or a more popular post from the same person. Changes to X can also interrupt filtering.

## Privacy

The extension reads and filters feed responses on x.com and twitter.com. Settings and usage totals with timing information stay in local extension storage. Preloading makes additional requests to X. The quick toggle stores a single bypass flag and a short-lived reload marker in X’s same-tab session storage. Manual continuation briefly stores post and account identifiers and a paging cursor in the tab’s session storage. No analytics or third-party feed service is used.

[Detailed guide](GUIDE.txt) · [Build and test instructions](BUILD.md) · [Privacy policy](PRIVACY.md) · [Release notes](CHANGELOG.md)

Independent project, unaffiliated with X.

## Support the project

If this extension has made your Following feed more enjoyable, you can shout me a coffee. Thanks for supporting the time I spend keeping it working as X changes.

[![Buy me a coffee](https://img.shields.io/badge/Buy_me_a_coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/ashotauro)

