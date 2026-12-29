# <img src="icons/top-96.png" width="42" alt="X TOP" align="absmiddle"> Advanced Following Filter for X.com

I like X’s **Following** tab because I choose who I hear from. But sometimes I’d scroll past a dozen posts from one person and miss the only thing someone else had posted all week.

I didn’t want to unfollow people just because they posted a lot. I wanted to catch up on one or two good posts from each person I follow, then get on with my day without getting sucked into doomscrolling. That’s why I built this extension.

## How it works

By default, the extension shows **one post per account from the past 24 hours** in your Following feed. You can choose up to three posts per account and set a time window of 12 hours, 24 hours, 48 hours, 7 days or 30 days. Replies and reposts are off by default.

To help you catch posts from people who rarely post, the filter can show their latest eligible older post if none qualify within your time window. Turn off **Show latest older post if none qualify** for a strict cut-off.

### Choosing and ordering posts

- **Select by** decides which posts to keep from each account. Choose engagement, engagement per hour, likes, most recent or engagement relative to views.
- **Display order** decides how to arrange the selected posts from all accounts. Choose engagement per hour, total engagement or newest first.

For example, set **Select by** to **Likes** and **Display order** to **Chronological (newest first)**. With a limit of one post per account, you’ll see each person’s most liked post, starting with the newest of those posts.

Each like earns one point. Each reply or repost earns two. **Engagement per hour** divides the total by the post’s age in hours, counting the first hour as a full hour. A two-hour-old post with 20 points scores 10 per hour, ahead of a ten-hour-old post with 50 points that scores 5 per hour.

## Download v1.1.0

| Desktop browser | Download | Installation |
| --- | --- | --- |
| Chrome, Edge or Brave | [Chrome ZIP](downloads/Advanced-Following-Filter-for-X-Chrome-v1.1.0.zip?raw=true) | Extract and load unpacked |
| Firefox 140 or later | [Firefox test ZIP](downloads/Advanced-Following-Filter-for-X-Firefox-v1.1.0.zip?raw=true) | Temporary, unsigned |

**Chrome, Edge or Brave** — Extract the ZIP to a folder you’ll keep. Open your browser’s extensions page, enable **Developer mode**, click **Load unpacked** and select the folder containing `manifest.json`.

**Firefox** — Extract the ZIP, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select `manifest.json`. Firefox removes the temporary extension when it restarts. This test build is unsigned.

**Upgrading from v1.0.0 on Chrome, Edge or Brave?** Extract the new ZIP over the old files in the same folder, including the new `icons` folder. Reload the extension on your browser’s extensions page and refresh X. The new menu permission lets you open filter settings from the toolbar.

## Using the toolbar

Pin **X TOP** to your browser toolbar. Click the icon to open X.com in a new tab.

To change the filter, open the **Following** tab on X, right-click the toolbar icon and choose **Filter settings**. Adjust your preferences, then click **Save and reload X**.

### Preview for v1.2.0

The v1.2.0 development build adds **Always open X.com on Following**. This option is on by default and selects Following once when you visit Home with English tab labels. You can still switch to **For You** at any time. Turn the option off in **Filter settings** to keep X’s remembered tab.

The v1.1.0 downloads above don’t include this option.

## What to expect

The extension can only compare posts that X supplies. It loads older batches in the background. If you’d like it to compare more posts before showing the first results, enable **Wait up to 20 seconds to rank older batches**.

Later batches can’t replace posts you’ve already seen, so you may miss some accounts or a more popular post from the same person. Changes to X can also interrupt filtering.

## Privacy

The extension reads and filters feed responses on x.com and twitter.com. Settings and your optional list of handles stay in local extension storage. Preloading makes additional requests to X. Manual continuation briefly stores post and account identifiers and a paging cursor in the tab’s session storage. No analytics or third-party feed service is used.

[Detailed guide](GUIDE.txt) · [Build and test instructions](BUILD.md)

Independent project, unaffiliated with X.

## Support the project

If this extension has made your Following feed more enjoyable, you can shout me a coffee. Thanks for supporting the time I spend keeping it working as X changes.

[![Buy me a coffee](https://img.shields.io/badge/Buy_me_a_coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/ashotauro)
