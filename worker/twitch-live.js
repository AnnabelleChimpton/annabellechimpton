/*
  Twitch live-status proxy for annabellechimpton.com (Cloudflare Worker).

  Why this exists: the official Twitch API needs a client secret, and a
  secret can never live in a static page. This Worker keeps the secret,
  asks Twitch "is the channel live?", and hands the page a tiny JSON answer:

    { "live": true, "title": "...", "game": "Fortnite", "startedAt": "...", "checkedAt": "..." }
    { "live": false, "checkedAt": "..." }

  Answers are cached for 60 seconds, so Twitch is asked at most about once a
  minute no matter how many people open the page.

  Setup is in the README ("Twitch live status"). Settings:
    TWITCH_CLIENT_ID      secret   (wrangler secret put TWITCH_CLIENT_ID)
    TWITCH_CLIENT_SECRET  secret   (wrangler secret put TWITCH_CLIENT_SECRET)
    TWITCH_LOGIN          var      channel name, in wrangler.toml
    ALLOWED_ORIGINS       var      comma-separated sites allowed to read this
*/

const CACHE_SECONDS = 60;

// Kept in memory while this Worker instance stays warm.
let token = null;      // { value, expiresAt }
let lastAnswer = null; // { body, at }

async function getToken(env, forceNew) {
  if (!forceNew && token && token.expiresAt > Date.now() + 60_000) return token.value;
  const res = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.TWITCH_CLIENT_ID,
      client_secret: env.TWITCH_CLIENT_SECRET,
      grant_type: 'client_credentials',
    }),
  });
  if (!res.ok) throw new Error(`Twitch token request failed: ${res.status}`);
  const data = await res.json();
  token = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return token.value;
}

async function askTwitch(env, retried) {
  const res = await fetch(
    `https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(env.TWITCH_LOGIN)}`,
    { headers: { 'Client-Id': env.TWITCH_CLIENT_ID, Authorization: `Bearer ${await getToken(env, retried)}` } },
  );
  if (res.status === 401 && !retried) return askTwitch(env, true); // token expired early
  if (!res.ok) throw new Error(`Twitch streams request failed: ${res.status}`);
  const stream = ((await res.json()).data || [])[0];
  const checkedAt = new Date().toISOString();
  return stream && stream.type === 'live'
    ? { live: true, title: stream.title || '', game: stream.game_name || '', startedAt: stream.started_at, checkedAt }
    : { live: false, checkedAt };
}

function corsHeaders(request, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = request.headers.get('Origin') || '';
  const headers = { Vary: 'Origin' };
  if (allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
    }
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: cors });

    const json = (body, status, cacheControl) => new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cacheControl },
    });

    if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET || !env.TWITCH_LOGIN) {
      return json({ error: 'Worker is missing TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET or TWITCH_LOGIN.' }, 500, 'no-store');
    }

    if (lastAnswer && Date.now() - lastAnswer.at < CACHE_SECONDS * 1000) {
      return json(lastAnswer.body, 200, `public, max-age=${CACHE_SECONDS}`);
    }
    try {
      lastAnswer = { body: await askTwitch(env, false), at: Date.now() };
      return json(lastAnswer.body, 200, `public, max-age=${CACHE_SECONDS}`);
    } catch (err) {
      console.error(err);
      // The page treats any error as "status unknown" and shows the normal button.
      return json({ error: 'Could not reach Twitch.' }, 502, 'no-store');
    }
  },
};
