# annabellechimpton.com

My permanent home on the internet: one page that sends people from TikTok, Reels and Shorts to Twitch, YouTube and the Discord. Served by GitHub Pages.

No build step. Edit a file, commit, push.

| File | What it is |
|------|------------|
| `config.js` | **Everything you'll normally edit**: links, copy, featured video, schedule, Twitch, analytics |
| `index.html` | Page shell, SEO and link-preview tags, no-JavaScript fallback |
| `app.js` | Draws the page from `config.js`; live status, schedule, video, analytics |
| `style.css` | The pixel-art theme |
| `avatar.png`, `favicon.svg`, `favicon-32.png` | Portrait and tab icons |
| `og-image.png` | 1200×630 image shown when the link is shared |
| `worker/` | Optional Cloudflare Worker for the Twitch live indicator |

## Preview locally

```
python -m http.server 8000
```

Then open <http://localhost:8000>. (Opening `index.html` straight from disk also works, apart from the live check.)

Sections with nothing configured are hidden. To see them with sample data, add `?preview=all` (or `?preview=live`, `?preview=video`, `?preview=schedule`, comma-separated). Preview mode and localhost never send analytics.

## Everyday edits (all in `config.js`)

- **A link or username**: `links` and `twitch.username`. An empty `''` hides that link.
- **Words on the page**: `copy`.
- **Featured video**: paste a URL into `featuredVideo.url`. YouTube/Shorts links, Twitch clip links and video files in this repo all work. Nothing loads from YouTube or Twitch until someone presses play. The current one is the channel trailer in `media/` (720p web version, poster, and an optional captions track). Add a `poster` image for a nicer still (YouTube's automatic one is low-resolution and cropped for vertical video; Twitch clips have none).
- **Schedule**: set `schedule.timezone` to your own zone and add `streams`, with times as they appear on your clock. Visitors see them in their own time zone, and the Twitch button shows the next one while you're offline.

  ```js
  schedule: {
    timezone: 'America/Los_Angeles',
    streams: [
      { day: 'Monday', start: '19:00', title: 'Fortnite Mommy Mondays', note: '' },
    ],
  },
  ```
- **"Other things I do" cards**: the `lore` list.

If you change a main link, also update the matching line in the `<noscript>` block of `index.html`. The title, description and link-preview text live in `index.html` too, because preview crawlers don't run JavaScript.

## Twitch live status

GitHub Pages can't keep a secret, and the official Twitch API needs one. So the live check runs through a small Cloudflare Worker (free plan is plenty) that holds the secret and caches Twitch's answer for 60 seconds. Until it's set up, the page shows the normal Twitch button. If the Worker ever fails, the page falls back to the same thing.

One-time setup:

1. **Register a Twitch app** at <https://dev.twitch.tv/console/apps> (needs two-factor auth on your Twitch account). Name: anything. OAuth Redirect URL: `http://localhost`. Category: Website Integration. Client type: Confidential. Copy the **Client ID**, then click **New Secret** and copy the **Client Secret**.
2. **Deploy the Worker** (needs a free Cloudflare account):
   ```
   cd worker
   npx wrangler login
   npx wrangler secret put TWITCH_CLIENT_ID
   npx wrangler secret put TWITCH_CLIENT_SECRET
   npx wrangler deploy
   ```
   Wrangler prints the Worker's URL, e.g. `https://annabelle-live.<you>.workers.dev`. Opening it should show `{"live":false,...}`.
3. **Tell the page**: put that URL in `twitch.liveStatusUrl` in `config.js`, commit, push.

Settings, for reference:

| Name | Where | Value |
|------|-------|-------|
| `TWITCH_CLIENT_ID` | Worker secret | from the Twitch app |
| `TWITCH_CLIENT_SECRET` | Worker secret | from the Twitch app. Never commit it |
| `TWITCH_LOGIN` | `worker/wrangler.toml` | `annabellechimpton` |
| `ALLOWED_ORIGINS` | `worker/wrangler.toml` | sites allowed to read the status |
| `twitch.liveStatusUrl` | `config.js` | the deployed Worker URL |

When live, the page shows a LIVE flag on the portrait and the Twitch button becomes "I'm live! Come hang out." with the stream title and category. Open pages re-check every 90 seconds.

## Analytics

Nothing is tracked until you pick a provider in `config.js` → `analytics`. Two cookieless, no-consent-banner options are wired in:

- **Umami** (recommended; open source, has a free cloud plan at the time of writing): create a site at <https://cloud.umami.is>, then set `provider: 'umami'` and paste the Website ID into `umami.websiteId`.
- **Plausible** (paid): set `provider: 'plausible'` and paste the script URL from your install snippet into `plausible.scriptUrl`.

What gets recorded:

| Event | When | Properties |
|-------|------|------------|
| page view | automatically, with referrer and UTM parameters | |
| `click_twitch`, `click_youtube`, `click_discord` | a main button is clicked | `source`, `medium`, `campaign`, `live`, `placement` |
| `click_outbound` | any other link | same, plus `target` (`bluesky`, `tiktok`, `gamelog`, …) |
| `video_play` | featured video started | same, plus `target` (`youtube`, `twitch`, `file`) |

- `source` is `utm_source` if present, otherwise the referring site (`tiktok`, `instagram`, `google`, …) or `direct`.
- `live` is `yes`, `no`, or `unknown` (Worker not set up or unreachable).
- **Click-through rate by source** = `click_twitch` events with `source = tiktok` ÷ page views with UTM source `tiktok`. Both dashboards can filter by either.
- No cookies, no IDs, no personal data. Do Not Track / Global Privacy Control are respected (`respectDoNotTrack`).

**Clicks are not follows.** This measures people leaving for Twitch, not what they do there. Confirm follows and subs in Twitch's Creator Dashboard (Analytics → Channel Analytics shows views arriving from `annabellechimpton.com`); for Discord, use a dedicated invite link and check its use count.

### Profile links

Use these as the bio link on each platform so visits are attributed even when the app hides the referrer:

| Platform | Bio link |
|----------|----------|
| TikTok | `https://annabellechimpton.com/?utm_source=tiktok&utm_medium=social&utm_campaign=profile` |
| Instagram | `https://annabellechimpton.com/?utm_source=instagram&utm_medium=social&utm_campaign=profile` |
| YouTube | `https://annabellechimpton.com/?utm_source=youtube&utm_medium=social&utm_campaign=profile` |
| Bluesky | `https://annabellechimpton.com/?utm_source=bluesky&utm_medium=social&utm_campaign=profile` |

For a one-off (a pinned video, a QR code on a flyer), keep the source and change the campaign: `...&utm_campaign=pinned-video`.

## Link previews and SEO

- Title, description, canonical URL and Open Graph / Twitter tags are in the `<head>` of `index.html`.
- `og-image.png` is the share image. If you change the avatar or tagline, remake it at 1200×630.
- Structured data (schema.org `ProfilePage` + `Person`) is generated from `config.js`, so `sameAs` always matches your links.
- After deploying, platforms cache old previews for a while. Discord and Bluesky refresh on their own; for others, add `?v=2` to the URL once to force a re-fetch.

## Deploying to GitHub Pages

Pushing to `main` deploys. Settings, if this ever needs redoing:

1. **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, Branch `main`, folder `/ (root)`.
2. **Custom domain** should show `annabellechimpton.com` (from the `CNAME` file). Tick **Enforce HTTPS**.

DNS records for `annabellechimpton.com`:

| Type  | Host  | Value                    |
|-------|-------|--------------------------|
| A     | `@`   | `185.199.108.153`        |
| A     | `@`   | `185.199.109.153`        |
| A     | `@`   | `185.199.110.153`        |
| A     | `@`   | `185.199.111.153`        |
| AAAA  | `@`   | `2606:50c0:8000::153`    |
| AAAA  | `@`   | `2606:50c0:8001::153`    |
| AAAA  | `@`   | `2606:50c0:8002::153`    |
| AAAA  | `@`   | `2606:50c0:8003::153`    |
| CNAME | `www` | `annabellechimpton.github.io` |

## QR code

Point QR codes at `https://annabellechimpton.com/?utm_source=qr&utm_medium=print&utm_campaign=<where-it-is>`. The page can change any time without reprinting.
