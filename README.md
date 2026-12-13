# sminarium.com

The website for **Sminarium**, the Android app that turns a spare phone or tablet into an always-on computer for your own coding agents. Served by Cloudflare (Workers static assets) at <https://sminarium.com>; every push to `main` deploys.

A static site: plain HTML, one stylesheet, one script. No build step, no cookies, no analytics, and no requests to other sites (the privacy policy at `/privacy/` says so; keep it true).

| Path | Page |
|---|---|
| `/` | Home |
| `/privacy/` | Privacy policy (the URL given to the Play Console) |
| `/source/` | Source code offer for the copyleft tools the app ships |

## Hosting

`wrangler.jsonc` deploys the repository root as static assets (Cloudflare: build command empty, deploy command `npx wrangler deploy`). `.assetsignore` keeps repository files (README, tools, config) off the site; `_headers` sets security headers, including a Content-Security-Policy that allows only this site's own files. Unknown paths get `404.html`.

Check a deploy on the live page, not on GitHub: `curl -s "https://sminarium.com/privacy/?x=$RANDOM" | grep 'Last updated'`. Cloudflare's build shows on each commit as a Workers Builds check.

Keep the privacy policy true when changing Cloudflare settings: Web Analytics, Zaraz or bot-challenge features can add scripts or cookies, and `/privacy/` would then have to say so.

## Updating the source-offer list

`source/index.html` and `source/components.json` are generated from the app's licence record. Edit `tools/source.template.html`, not the output, then run:

```sh
python3 tools/make_source_page.py <app repo>/lab/android-auth-lab/assets/licences/index.json
```

## Before the Google Play release

- Replace the two "Coming soon" Play badges in `index.html` with the store link.
- Re-check `/privacy/` against the network capture of the release build, and update its date.

## Preview locally

```sh
python3 -m http.server 8000
```

then open <http://localhost:8000>.
