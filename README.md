# annabellechimpton.com

A single-page "link in bio" site, served by GitHub Pages. People land here from a QR code and tap through to my socials.

No build step: it's just `index.html`, `style.css` and `avatar.png`.

## Editing links

Open `index.html` and find the `<ul class="links">` list. Each `<li>` is one button:

- change the `href` to your profile URL
- delete the whole `<li>…</li>` for platforms you don't use
- reorder them to change the order on the page

To change the profile picture, replace `avatar.png` (square works best). It is also used as the link-preview image and home-screen icon. The browser-tab icon is a separate 32×32 pixel redraw (`favicon.svg` and `favicon-32.png`).

To preview locally, just open `index.html` in a browser.

## Deploying to GitHub Pages

1. Create a **public** repo on GitHub (e.g. `annabellechimpton`) and push this folder to it.
2. In the repo: **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: `main`, folder `/ (root)`
3. Still on that page, **Custom domain** should already show `annabellechimpton.com` (from the `CNAME` file). Save it.

## DNS (at your domain registrar)

Add these records for `annabellechimpton.com`:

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
| CNAME | `www` | `<your-github-username>.github.io` |

Remove any existing "parking" A/CNAME records the registrar added. DNS can take up to a day to propagate. Once GitHub shows the DNS check passing, tick **Enforce HTTPS**.

Recommended: also verify the domain under your GitHub account (**Settings → Pages → Add a domain**) so nobody else can point a repo at it.

## QR code

Point the QR code at `https://annabellechimpton.com`. Because the URL never changes, you can update links here any time without reprinting the code.
