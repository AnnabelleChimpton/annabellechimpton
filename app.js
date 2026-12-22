/*
  annabellechimpton.com — page logic. No dependencies, no build step.

  Reads window.SITE from config.js and:
    1. draws the page
    2. checks Twitch live status (if a Worker URL is configured)
    3. converts the schedule to the visitor's timezone
    4. sets up the click-to-play featured video
    5. sends privacy-friendly analytics events (if a provider is configured)

  You should rarely need to edit this file. Change config.js instead.
*/
(function () {
  'use strict';

  const C = window.SITE;
  const root = document.getElementById('app');
  if (!C || !root) return;

  const copy = C.copy || {};
  const links = C.links || {};
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Preview mode (?preview=all | live | video | schedule) ---------- */

  const params = new URLSearchParams(location.search);
  const previewList = (params.get('preview') || '').toLowerCase().split(',').filter(Boolean);
  const preview = (name) => previewList.includes('all') || previewList.includes(name);
  const isPreview = previewList.length > 0;
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';

  const SAMPLE = {
    live: { live: true, title: 'Sample title: one sub = one rap, no refunds', game: 'Fortnite' },
    video: {
      url: 'https://www.youtube.com/shorts/-IixIdQkLzg',
      title: 'Sample clip',
      caption: 'This is a sample from your Shorts. The real one is set in config.js.',
      poster: '',
      aspect: '9:16',
    },
    schedule: {
      timezone: 'America/Los_Angeles',
      streams: [
        { day: 'Monday', start: '19:00', title: 'Fortnite Mommy Mondays', note: 'Sample time' },
        { day: 'Thursday', start: '18:30', title: 'Retro night', note: 'Sample time' },
      ],
    },
  };

  /* ---------- Icons (inner SVG markup, 24x24 viewBox) ---------- */

  const ICONS = {
    twitch: '<path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0 1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z"/>',
    youtube: '<path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>',
    discord: '<path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>',
    bluesky: '<path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8z"/>',
    tiktok: '<path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>',
    instagram: '<g fill="none" stroke="currentColor" stroke-width="2.1"><rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4"/><circle cx="12" cy="12" r="4.4"/></g><circle cx="17.5" cy="6.5" r="1.35"/>',
    gamepad: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 11h4M8 9v4"/><path d="M17.32 5H6.68a4 4 0 0 0-3.98 3.59l-.65 6.5A3 3 0 0 0 5.04 18.4c.94 0 1.8-.52 2.24-1.36L8 16h8l.72 1.04a2.5 2.5 0 0 0 2.24 1.36 3 3 0 0 0 2.99-3.31l-.65-6.5A4 4 0 0 0 17.32 5z"/></g><circle cx="15.5" cy="10" r="1"/><circle cx="17.5" cy="13" r="1"/>',
    clown: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7.2"/><circle cx="3.9" cy="9.6" r="2"/><circle cx="20.1" cy="9.6" r="2"/><path d="M8.9 16.4c1.9 1.5 4.3 1.5 6.2 0"/><path d="M12 5.8V3.2"/></g><circle cx="12" cy="13.4" r="1.9"/><circle cx="9.3" cy="10.6" r="1"/><circle cx="14.7" cy="10.6" r="1"/><circle cx="12" cy="2.4" r="1.3"/>',
    link: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></g>',
  };

  // 7x6 pixel heart, the same one that floats around the avatar.
  const HEART_PATH = 'M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z';

  /* ---------- Tiny DOM helpers ---------- */

  function el(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value == null || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      node.append(kid);
    }
    return node;
  }

  function svg(inner, viewBox, cls) {
    const t = document.createElement('template');
    t.innerHTML = `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false"${cls ? ` class="${cls}"` : ''}>${inner}</svg>`;
    return t.content.firstChild;
  }
  const icon = (name, cls) => svg(ICONS[name] || ICONS.link, '0 0 24 24', cls || 'icon');
  const heart = (cls) => svg(`<path d="${HEART_PATH}"/>`, '0 0 7 6', cls || 'heart');
  const arrow = () => el('span', { class: 'arrow', 'aria-hidden': 'true' });

  /* ---------- Analytics ---------- */

  // Where did this visitor come from? utm_source wins; otherwise the
  // referring site's hostname. Only the hostname is used, never a full URL.
  const REFERRERS = [
    [/tiktok\./, 'tiktok'], [/instagram\./, 'instagram'], [/youtube\.|youtu\.be/, 'youtube'],
    [/bsky\./, 'bluesky'], [/twitch\./, 'twitch'], [/discord/, 'discord'],
    [/(^|\.)t\.co$|twitter\.|(^|\.)x\.com$/, 'x'], [/facebook\.|fb\./, 'facebook'],
    [/reddit\./, 'reddit'], [/google\./, 'google'], [/bing\./, 'bing'], [/duckduckgo\./, 'duckduckgo'],
  ];
  function trafficSource() {
    const clean = (v) => (v || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40);
    const utm = {
      source: clean(params.get('utm_source')),
      medium: clean(params.get('utm_medium')),
      campaign: clean(params.get('utm_campaign')),
    };
    if (utm.source) return utm;
    let host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (e) { /* ignore */ }
    if (!host || host === location.hostname) return { source: 'direct', medium: '', campaign: '' };
    const known = REFERRERS.find(([re]) => re.test(host));
    return { source: known ? known[1] : host.replace(/^www\./, ''), medium: 'referral', campaign: '' };
  }
  const traffic = trafficSource();

  const A = C.analytics || {};
  const dnt = A.respectDoNotTrack !== false &&
    (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true);
  // Never send real events from localhost or from preview mode.
  const analyticsOn = A.provider && A.provider !== 'none' && !isLocal && !isPreview && !dnt;

  function loadScript(src, attrs) {
    const s = el('script', Object.assign({ src, defer: true }, attrs || {}));
    document.head.append(s);
  }

  const pending = [];
  if (analyticsOn && A.provider === 'umami' && A.umami && A.umami.websiteId) {
    // Umami records the page view, referrer and UTM parameters by itself.
    loadScript(A.umami.scriptUrl || 'https://cloud.umami.is/script.js', {
      'data-website-id': A.umami.websiteId,
      'data-do-not-track': A.respectDoNotTrack !== false ? 'true' : null,
    });
  } else if (analyticsOn && A.provider === 'plausible' && A.plausible && A.plausible.scriptUrl) {
    window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
    window.plausible.init = window.plausible.init || function (o) { window.plausible.o = o || {}; };
    window.plausible.init();
    loadScript(A.plausible.scriptUrl);
  }

  let liveState = 'unknown'; // 'yes' | 'no' | 'unknown' (no Worker, or it failed)

  function send(name, props) {
    if (A.provider === 'umami') {
      if (window.umami && window.umami.track) window.umami.track(name, props);
      else return false; // script not loaded yet; keep it queued
    } else if (A.provider === 'plausible') {
      window.plausible(name, { props });
    }
    return true;
  }
  function flush() {
    while (pending.length && send(pending[0][0], pending[0][1])) pending.shift();
  }
  function track(name, extra) {
    const props = Object.assign({
      source: traffic.source,
      medium: traffic.medium || '(none)',
      campaign: traffic.campaign || '(none)',
      live: liveState,
    }, extra || {});
    if (A.debug || isLocal) console.debug('[analytics]', analyticsOn ? 'send' : 'skip', name, props);
    if (!analyticsOn) return;
    pending.push([name, props]);
    flush();
  }
  window.addEventListener('load', flush);

  // One listener for every tracked link: <a data-track="twitch" data-placement="primary">
  function onLinkClick(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const a = event.target.closest && event.target.closest('a[data-track]');
    if (!a) return;
    const target = a.dataset.track;
    const main = ['twitch', 'youtube', 'discord'].includes(target);
    track(main ? `click_${target}` : 'click_outbound', { target, placement: a.dataset.placement || '' });
  }
  document.addEventListener('click', onLinkClick);
  document.addEventListener('auxclick', onLinkClick);

  /* ---------- Schedule maths (no library) ---------- */

  const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  function zoneParts(tz, ms) {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', weekday: 'short',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    });
    const out = {};
    for (const p of fmt.formatToParts(new Date(ms))) if (p.type !== 'literal') out[p.type] = p.value;
    return out;
  }
  // How far ahead of UTC the zone is at a given instant, in ms.
  function zoneOffset(tz, ms) {
    const p = zoneParts(tz, ms);
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
  }
  // A wall-clock time in `tz` -> the real instant (ms since epoch). DST-safe.
  function zonedToUtc(y, m, d, hh, mm, tz) {
    const wall = Date.UTC(y, m, d, hh, mm);
    const guess = wall - zoneOffset(tz, wall);
    return wall - zoneOffset(tz, guess);
  }
  // Next time a weekly stream starts, as a Date.
  function nextOccurrence(stream, tz, now) {
    const dow = DAYS.indexOf(String(stream.day || '').slice(0, 3).toLowerCase());
    const time = /^(\d{1,2}):(\d{2})$/.exec(String(stream.start || '').trim());
    if (dow < 0 || !time) return null;
    const p = zoneParts(tz, now);
    const todayDow = DAYS.indexOf(p.weekday.toLowerCase());
    let ahead = (dow - todayDow + 7) % 7;
    let at = zonedToUtc(+p.year, +p.month - 1, +p.day + ahead, +time[1], +time[2], tz);
    if (at <= now) at = zonedToUtc(+p.year, +p.month - 1, +p.day + ahead + 7, +time[1], +time[2], tz);
    return new Date(at);
  }

  function buildSchedule() {
    const cfg = preview('schedule') ? SAMPLE.schedule : (C.schedule || {});
    const streams = (cfg.streams || []).filter(Boolean);
    if (!streams.length) return null;
    const now = Date.now();
    let rows;
    try {
      rows = streams
        .map((s) => ({ s, when: nextOccurrence(s, cfg.timezone, now) }))
        .filter((r) => r.when)
        .sort((a, b) => a.when - b.when);
    } catch (err) {
      console.warn('Schedule hidden: check schedule.timezone in config.js.', err);
      return null;
    }
    if (!rows.length) {
      console.warn('Schedule hidden: no stream has a valid day ("Monday") and start ("19:00").');
      return null;
    }
    const day = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
    const dayShort = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
    const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
    let zone = '';
    try {
      zone = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
        .formatToParts(rows[0].when).find((p) => p.type === 'timeZoneName').value;
    } catch (e) { /* older browsers: skip the label */ }
    return rows.map((r, i) => ({
      title: r.s.title || 'Stream',
      note: r.s.note || '',
      when: r.when,
      day: day.format(r.when),
      dayShort: dayShort.format(r.when),
      time: time.format(r.when),
      zone,
      next: i === 0,
    }));
  }

  /* ---------- Featured video ---------- */

  function parseVideo(cfg) {
    const url = String((cfg && cfg.url) || '').trim();
    if (!url) return null;
    const base = { title: cfg.title || 'Featured clip', caption: cfg.caption || '', poster: cfg.poster || '', captions: cfg.captions || '', wide: cfg.aspect === '16:9' };
    if (/\.(mp4|webm|mov)(\?|#|$)/i.test(url)) return Object.assign(base, { kind: 'file', src: url });
    let u;
    try { u = new URL(url); } catch (e) { console.warn('featuredVideo.url is not a valid URL:', url); return null; }
    const host = u.hostname.replace(/^www\.|^m\./, '');
    const path = u.pathname.split('/').filter(Boolean);
    if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const id = host === 'youtu.be' ? path[0]
        : u.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(path[0]) ? path[1] : '');
      if (!/^[\w-]{11}$/.test(id || '')) { console.warn('Could not find a YouTube video ID in', url); return null; }
      return Object.assign(base, {
        kind: 'youtube',
        src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
        poster: base.poster || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      });
    }
    if (host === 'clips.twitch.tv' || (host === 'twitch.tv' && path[1] === 'clip')) {
      const slug = host === 'clips.twitch.tv' ? path[0] : path[2];
      if (!slug || slug === 'embed') { console.warn('Could not find a Twitch clip slug in', url); return null; }
      return Object.assign(base, {
        kind: 'twitch',
        src: `https://clips.twitch.tv/embed?clip=${encodeURIComponent(slug)}&parent=${encodeURIComponent(location.hostname)}&autoplay=true`,
      });
    }
    console.warn('featuredVideo.url is not a YouTube link, Twitch clip or video file:', url);
    return null;
  }

  function buildVideoSection() {
    // The sample only stands in when no real video is configured.
    const v = parseVideo(C.featuredVideo) || (preview('video') ? parseVideo(SAMPLE.video) : null);
    if (!v) return null;
    const frame = el('div', { class: 'video-frame' + (v.wide ? ' wide' : '') });
    const play = el('button', { class: 'video-play', type: 'button', 'aria-label': `Play video: ${v.title}` },
      v.poster
        ? el('img', { class: 'video-poster', src: v.poster, alt: '', loading: 'lazy', decoding: 'async' })
        : el('img', { class: 'video-poster placeholder', src: 'avatar.png', alt: '', loading: 'lazy' }),
      el('span', { class: 'play-badge', 'aria-hidden': 'true' }, el('span', { class: 'play-tri' })),
      el('span', { class: 'video-hint', 'aria-hidden': 'true', text: 'Press play' }));
    play.addEventListener('click', () => {
      let player;
      if (v.kind === 'file') {
        player = el('video', {
          src: v.src, controls: true, autoplay: true, playsinline: true,
          poster: v.poster || null, 'aria-label': v.title,
        }, v.captions ? el('track', { kind: 'captions', src: v.captions, srclang: 'en', label: 'English' }) : null);
      } else {
        player = el('iframe', {
          src: v.src, title: v.title, allowfullscreen: true,
          allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
          referrerpolicy: 'strict-origin-when-cross-origin',
        });
      }
      player.className = 'video-player';
      frame.replaceChildren(player);
      player.setAttribute('tabindex', '-1');
      player.focus({ preventScroll: true });
      track('video_play', { target: v.kind });
    });
    frame.append(play);
    return el('section', { class: 'section video', 'aria-labelledby': 'video-h' },
      el('h2', { id: 'video-h', text: copy.videoHeading || 'Featured clip' }),
      v.caption ? el('p', { class: 'section-intro', text: v.caption }) : null,
      frame);
  }

  /* ---------- Draw the page ---------- */

  const twitchUrl = `https://www.twitch.tv/${C.twitch.username}`;
  const schedule = buildSchedule();
  const nextStream = schedule && schedule[0];

  const twitchLabel = el('span', { class: 'btn-label' });
  const twitchSub = el('span', { class: 'btn-sub' });
  const livePill = el('span', { class: 'live-pill', hidden: true }, el('i', { 'aria-hidden': 'true' }), 'Live');
  const liveFlag = el('span', { class: 'live-flag', hidden: true }, el('i', { 'aria-hidden': 'true' }), 'Live now');
  const statusLine = el('p', { class: 'sr-only', role: 'status' });

  const offlineSub = () => nextStream
    ? `Next stream: ${nextStream.day}, ${nextStream.time}`
    : (copy.twitch.sub || `twitch.tv/${C.twitch.username}`);

  function setLive(data) {
    const live = !!(data && data.live);
    document.documentElement.classList.toggle('is-live', live);
    livePill.hidden = liveFlag.hidden = !live;
    if (live) {
      const detail = [data.title, data.game].filter(Boolean).join(' · ');
      twitchLabel.textContent = copy.twitch.liveLabel || "I'm live!";
      twitchSub.textContent = detail || copy.twitch.liveSub || '';
      if (liveState !== 'yes') statusLine.textContent = `${C.name} is live on Twitch right now.`;
    } else {
      twitchLabel.textContent = copy.twitch.label;
      twitchSub.textContent = offlineSub();
      statusLine.textContent = '';
    }
  }

  // Hero: avatar, greeting, name, tagline, floating hearts.
  const avatarWrap = el('div', { class: 'avatar-wrap' },
    el('img', {
      class: 'avatar', src: 'avatar.png', width: 512, height: 512, decoding: 'async',
      alt: `Pixel-art portrait of ${C.name} surrounded by hearts`,
    }),
    liveFlag);
  const hero = el('header', { class: 'hero' },
    el('div', { class: 'hero-hearts', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((n) => heart(`heart h${n}`))),
    el('div', { class: 'hero-inner' },
      avatarWrap,
      el('div', { class: 'hero-text' },
        el('p', { class: 'greeting', text: copy.greeting }),
        el('h1', { text: C.name })),
      el('p', { class: 'tagline', text: copy.tagline })));

  // Tapping the portrait releases a heart. Purely decorative.
  if (!reduceMotion) {
    avatarWrap.addEventListener('click', () => {
      const pop = heart('heart pop');
      pop.style.setProperty('--x', `${Math.round(Math.random() * 70 + 15)}%`);
      pop.style.setProperty('--drift', `${Math.round(Math.random() * 40 - 20)}px`);
      pop.addEventListener('animationend', () => pop.remove());
      avatarWrap.append(pop);
    });
  }

  function bigButton(id, url, text, extraClass, labelNode, subNode) {
    return el('a', {
      class: `btn ${extraClass}`, href: url, rel: id === 'discord' ? 'noopener' : 'me noopener',
      'data-track': id, 'data-placement': 'primary',
    },
      el('span', { class: 'btn-icon' }, icon(id)),
      el('span', { class: 'btn-text' },
        labelNode || el('span', { class: 'btn-label', text: text.label }),
        subNode || (text.sub ? el('span', { class: 'btn-sub', text: text.sub }) : null)),
      arrow());
  }

  const twitchBtn = bigButton('twitch', twitchUrl, copy.twitch, 'btn-primary twitch',
    el('span', { class: 'btn-label-row' }, livePill, twitchLabel), twitchSub);

  const cta = el('nav', { class: 'cta', 'aria-label': 'Main links' },
    twitchBtn,
    links.youtube ? bigButton('youtube', links.youtube, copy.youtube, 'btn-secondary youtube') : null,
    links.discord ? bigButton('discord', links.discord, copy.discord, 'btn-secondary discord') : null);

  const scheduleSection = schedule ? el('section', { class: 'section schedule', 'aria-labelledby': 'schedule-h' },
    el('h2', { id: 'schedule-h', text: copy.scheduleHeading || 'Schedule' }),
    el('ul', { class: 'schedule-list' }, schedule.map((row) =>
      el('li', { class: 'slot' + (row.next ? ' next' : '') },
        el('span', { class: 'slot-day', 'aria-hidden': 'true', text: row.dayShort }),
        el('span', { class: 'slot-body' },
          el('span', { class: 'slot-title', text: row.title }),
          el('span', { class: 'slot-meta' },
            el('span', { class: 'sr-only', text: `${row.day}s at ` }),
            el('time', { datetime: row.when.toISOString(), text: row.time }),
            row.note ? ` · ${row.note}` : '')),
        row.next ? el('span', { class: 'slot-next', text: 'Next' }) : null))),
    el('p', { class: 'fine', text: `Every week, shown in your time zone${schedule[0].zone ? ` (${schedule[0].zone})` : ''}.` })) : null;

  const SOCIALS = [['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['bluesky', 'Bluesky']];
  const socials = SOCIALS.filter(([id]) => links[id]);
  const elsewhere = socials.length ? el('section', { class: 'section elsewhere', 'aria-labelledby': 'elsewhere-h' },
    el('h2', { id: 'elsewhere-h', text: copy.elsewhereHeading || 'Elsewhere' }),
    el('ul', { class: 'socials' }, socials.map(([id, label]) =>
      el('li', null, el('a', {
        class: `social ${id}`, href: links[id], rel: 'me noopener',
        'data-track': id, 'data-placement': 'elsewhere',
      }, icon(id), el('span', { text: label })))))) : null;

  const loreItems = (C.lore || []).filter((item) => item && item.url);
  const lore = loreItems.length ? el('section', { class: 'section lore', 'aria-labelledby': 'lore-h' },
    el('h2', { id: 'lore-h', text: copy.loreHeading || 'Other things' }),
    copy.loreIntro ? el('p', { class: 'section-intro', text: copy.loreIntro }) : null,
    el('ul', { class: 'lore-list' }, loreItems.map((item) =>
      el('li', null, el('a', {
        class: `lore-card ${item.style === 'pink' ? 'pink' : 'dark'}`, href: item.url,
        'data-track': item.id || 'lore', 'data-placement': 'lore',
      },
        el('span', { class: 'lore-icon' }, icon(item.icon)),
        el('span', { class: 'lore-title', text: item.title }),
        item.blurb ? el('span', { class: 'lore-blurb', text: item.blurb }) : null,
        el('span', { class: 'lore-url' }, item.urlLabel || item.url.replace(/^https?:\/\//, ''), arrow())))))) : null;

  const PRIDE = ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'];
  const footer = el('footer', { class: 'footer' },
    el('span', { class: 'footer-hearts', 'aria-hidden': 'true' }, PRIDE.map((color) => {
      const h = heart('heart');
      h.style.fill = color;
      return h;
    })),
    el('p', null, `© ${new Date().getFullYear()} ${C.name}`),
    copy.footerNote ? el('p', { class: 'footer-note', text: copy.footerNote }) : null);

  root.append(
    hero,
    el('div', { class: 'content' },
      el('main', null, statusLine, cta, buildVideoSection(), scheduleSection, elsewhere, lore),
      footer));

  if (isPreview) {
    root.append(el('p', { class: 'preview-bar', text: 'Preview mode: sample data. Visitors never see this.' }));
  }

  setLive(null);

  /* ---------- Structured data (built from config so it never drifts) ---------- */

  const person = {
    '@type': 'Person',
    '@id': `${C.url}#annabelle`,
    name: C.name,
    url: C.url,
    image: new URL('avatar.png', C.url).href,
    description: copy.tagline,
    jobTitle: 'Variety streamer and comedian',
    sameAs: [twitchUrl, links.youtube, links.tiktok, links.instagram, links.bluesky].filter(Boolean),
  };
  document.head.append(el('script', {
    type: 'application/ld+json',
    text: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: C.url,
      name: C.name,
      mainEntity: person,
    }),
  }));

  /* ---------- Twitch live status ---------- */

  const liveUrl = C.twitch.liveStatusUrl;

  async function checkLive() {
    if (document.hidden) return;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 6000);
    try {
      const res = await fetch(liveUrl, { signal: abort.signal, credentials: 'omit' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setLive(data);
      liveState = data.live ? 'yes' : 'no';
    } catch (err) {
      // Worker down, blocked or misconfigured: fall back to the normal button.
      setLive(null);
      liveState = 'unknown';
    } finally {
      clearTimeout(timer);
    }
  }

  if (preview('live')) {
    setLive(SAMPLE.live);
    liveState = 'yes';
  } else if (liveUrl) {
    checkLive();
    setInterval(checkLive, Math.max(60, C.twitch.pollSeconds || 90) * 1000);
    document.addEventListener('visibilitychange', checkLive);
  }
})();
