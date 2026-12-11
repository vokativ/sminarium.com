# sminarium.com

The website for **Sminarium**, the Android app that turns a spare phone or tablet into an always-on computer for your own coding agents. Served by GitHub Pages at <https://sminarium.com>.

A static site: plain HTML, one stylesheet, one script. No build step, no cookies, no analytics, and no requests to other sites (the privacy policy at `/privacy/` says so; keep it true).

| Path | Page |
|---|---|
| `/` | Home |
| `/privacy/` | Privacy policy (the URL given to the Play Console) |
| `/source/` | Source code offer for the copyleft tools the app ships |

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
