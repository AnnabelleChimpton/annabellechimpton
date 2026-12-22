/*
  annabellechimpton.com — site configuration.

  This file is the single source of truth for the page. Edit, commit, push.
  There is no build step. app.js reads window.SITE and draws the page.

  Rules of thumb:
  - Leave a value as '' (empty string) and that link or section stays hidden.
  - Nothing here is secret. Never put a Twitch client secret in this file;
    that lives in the Cloudflare Worker (see README, "Twitch live status").
  - To see the hidden sections with sample data, open the page with
    ?preview=all (or ?preview=live, ?preview=video, ?preview=schedule).
*/
window.SITE = {
  name: 'Annabelle Chimpton',
  url: 'https://annabellechimpton.com/',

  /* ---------- Words on the page ---------- */
  copy: {
    greeting: "Hi, welcome in! I'm",
    tagline: 'Fortnite player. Cat mommy. Actual clown teacher. Sometimes a rapper.',

    // The three big buttons. `sub` is the small line under the label.
    twitch: {
      label: 'Come hang out on Twitch',
      sub: 'One sub = one improvised rap.',
      liveLabel: "I'm live! Come hang out.",
      liveSub: 'Streaming right now', // used when Twitch gives no title
    },
    youtube: { label: 'Watch me on YouTube', sub: 'Past streams and clips' },
    discord: { label: 'Join the Discord', sub: 'Where the running jokes live' },

    videoHeading: 'So what exactly happens on this stream?',
    scheduleHeading: "When I'm live",
    elsewhereHeading: 'Find me elsewhere',
    loreHeading: 'Other things I do',
    loreIntro: 'Additional Annabelle lore.',

    footerNote: 'Just a little trick of the trade.',
  },

  /* ---------- Twitch ---------- */
  twitch: {
    username: 'annabellechimpton',

    // URL of the deployed live-status Worker (worker/twitch-live.js).
    // Example: 'https://annabelle-live.YOUR-SUBDOMAIN.workers.dev'
    // While this is empty the page simply shows the normal Twitch button.
    liveStatusUrl: '',

    // How often an open page re-checks, in seconds. The Worker caches for
    // 60 seconds, so going lower than that gains nothing.
    pollSeconds: 90,
  },

  /* ---------- Links ---------- */
  links: {
    youtube: 'https://www.youtube.com/@annabellechimpton',
    discord: 'https://discord.gg/s7NaBM4Qu4',

    // "Find me elsewhere". Shown in this order; empty ones are hidden.
    tiktok: 'https://www.tiktok.com/@annabellechimpton',
    instagram: 'https://www.instagram.com/annabellechimpton/',
    bluesky: 'https://bsky.app/profile/annabelle.homepageagain.com',
  },

  /* ---------- Other things I do ---------- */
  // style: 'pink' is the loud card, 'dark' is the quiet one.
  // icon: any key from ICONS in app.js ('gamepad', 'clown', ...).
  lore: [
    {
      id: 'gamelog',
      title: 'My retro game collection',
      blurb: 'The huge backlog, catalogued.',
      url: 'https://annabellechimpton.github.io/GameLog/',
      urlLabel: 'GameLog',
      icon: 'gamepad',
      style: 'dark',
    },
    {
      id: 'learnabelle',
      title: 'Want to learn from me?',
      blurb: 'Yes, I really do teach clown.',
      url: 'https://learnabelle.com',
      urlLabel: 'learnabelle.com',
      icon: 'clown',
      style: 'pink',
    },
  ],

  /* ---------- Featured video ---------- */
  // Paste a URL and the section appears. Supported:
  //   YouTube / Shorts   https://www.youtube.com/shorts/VIDEO_ID
  //   Twitch clip        https://clips.twitch.tv/ClipSlug
  //   A file in this repo  'media/trailer.mp4'
  // Nothing loads from YouTube or Twitch until the visitor presses play.
  featuredVideo: {
    url: 'media/trailer.mp4',
    title: 'Meet Annabelle Chimpton, a 37-second Twitch trailer',
    caption: '',      // optional line under the heading
    poster: 'media/trailer-poster.jpg', // optional still image.
                      // Recommended for Shorts and required-ish for Twitch clips.
    captions: 'media/trailer.vtt', // optional .vtt text track (video files only).
                      // Off by default: the trailer has captions burned in.
    aspect: '9:16',   // '9:16' (vertical) or '16:9'
  },

  /* ---------- Stream schedule ---------- */
  // Hidden until `streams` has at least one entry.
  // Write times as YOU see them on your own clock, 24-hour, and set
  // `timezone` to your own IANA zone. Visitors see them converted to theirs.
  //
  //   timezone: 'America/Los_Angeles',
  //   streams: [
  //     { day: 'Monday', start: '19:00', title: 'Fortnite Mommy Mondays', note: '' },
  //   ],
  schedule: {
    timezone: '',
    streams: [],
  },

  /* ---------- Analytics ---------- */
  // provider: 'none' | 'umami' | 'plausible'
  // Both are cookieless and store no personal data. See README, "Analytics".
  analytics: {
    provider: 'none',
    umami: {
      websiteId: '', // from Umami: Settings > Websites > Edit
      scriptUrl: 'https://cloud.umami.is/script.js',
    },
    plausible: {
      scriptUrl: '', // the script src from your Plausible install snippet
    },
    respectDoNotTrack: true,
    debug: false, // true = log every event to the browser console
  },
};
