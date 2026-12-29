# <img src="icons/top-96.png" width="42" alt="X TOP" align="absmiddle"> Advanced Following Filter for X.com

I like the **Following** tab because I get to choose who I hear from. What frustrated me was how often I’d open X, scroll through half a dozen posts from the same person and miss the one post someone else had made that day.

I didn’t want to unfollow people just because they posted a lot. I wanted to see one good post from each of them, then decide whose profile to dive into. That’s why I built this extension.

## New in v1.1.0

Pin **X TOP** to your browser toolbar. **Click** to open X.com in a new tab. **Right-click → Filter settings** to adjust the filter. Open settings from an X tab to see feed statistics and use **Save and reload X**.

[Latest release](https://github.com/ashotauro-ui/advanced-following-filter-for-x/releases/latest) · [Download for your browser](#download-v110)

## How it works

The extension filters batches of posts before X displays them in the usual Following tab. By default, it picks one post per author from the past 24 hours. If someone hasn’t posted in that window, it can show their latest older post instead.

**Select by** chooses each author’s best post. **Display order** sorts the winners across authors. Try *Engagement per hour* for both to give a promising new post a chance against one that’s had all day to collect likes.

Each like earns one point and each reply or repost earns two. The hourly score divides those points by the post’s age in hours, with a minimum of one hour.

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
