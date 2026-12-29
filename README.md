# <img src="icons/top-96.png" width="42" alt="X TOP" align="absmiddle"> Advanced Following Filter for X.com

When using X.com, I like using the **Following** tab because I can control whose posts I see. Also, the posts are presented in chronological order. One limitation, however, is that you often see multiple posts in succession from the same poster, when I am only interested in their best posts, and not necessarily their reposts and replies to other posts. 

I didn’t want to unfollow people just because they posted a lot. I wanted to see 1-3 good posts from each of person I follow, so my feed is optimised to scan my favourite posters quickly. I wanted to review interesting new content from quality posters quickly then move on with my day (without being sucked into doomscrolling). That’s why I built this extension.

## How it works

The extension filters your **Following** feed before displaying it to you. I allows you to chose between 1-3 posts per author for a selected time period (default is 1 post). You can select your own time window, from 12 hours to 30 days. If someone has posted multiple times in that time window, it selects their top 1-3 posts by engagement, time of posting etc. If someone hasn’t posted in that window, it shows their latest older post instead. This feature is good for ensuring you see posts from good quality posters who do not post very often.

Filters:

**Select by** defines how the posts to display are ranked in order to present the top 1-3 results. **Display order** determines how the top post of each posters are ordered/sorted. For example, *Engagement per hour* ranks posts by engagement per unit of time so recent posts are given a better chance of being displayed, even if a post made, say, 48 hours ago, has higher levels of engagement overall.

In terms of ranking engagemenment, each like earns one point and each reply or repost earns two. The hourly score divides those points by the post’s age in hours, with a minimum of one hour.

## Download v1.1.0

| Desktop browser | Download | Installation |
| --- | --- | --- |
| Chrome, Edge or Brave | [Chrome ZIP](downloads/Advanced-Following-Filter-for-X-Chrome-v1.1.0.zip?raw=true) | Extract and load unpacked |
| Firefox 140 or later | [Firefox test ZIP](downloads/Advanced-Following-Filter-for-X-Firefox-v1.1.0.zip?raw=true) | Temporary, unsigned |

**Chrome, Edge or Brave** — Extract the ZIP to a folder you’ll keep. Open your browser’s extensions page, enable **Developer mode**, click **Load unpacked** and select the folder containing `manifest.json`.

**Firefox** — Extract the ZIP, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select `manifest.json`. Firefox removes the temporary extension when it restarts. This test build is unsigned.

**Upgrading from v1.0.0 on Chrome, Edge or Brave?** Extract the new ZIP over the old files in the same folder, including the new `icons` folder. Reload the extension on your browser’s extensions page and refresh X. The new menu permission lets you open filter settings from the toolbar.

## What to expect

- Choose a window from 12 hours to 30 days and up to three posts per account. Replies and reposts are optional.
- Older batches load in the background. An optional wait of up to 20 seconds lets the first comparison include more posts.
- The extension can only compare posts X supplies. Later batches can’t replace a post already displayed. It can miss accounts, and changes to X may interrupt filtering.

## Privacy

The extension reads and filters feed responses on x.com and twitter.com. Settings and your optional list of handles stay in local extension storage. Preloading makes additional requests to X. Manual continuation briefly stores post and account identifiers and a paging cursor in the tab’s session storage. No analytics or third-party feed service is used.

[Detailed guide](GUIDE.txt) · [Build and test instructions](BUILD.md)

Independent project, unaffiliated with X.

## Support the project

If this extension has made your Following feed more enjoyable, you can shout me a coffee. Thanks for supporting the time I spend keeping it working as X changes.

[![Buy me a coffee](https://img.shields.io/badge/Buy_me_a_coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/ashotauro)
