#!/usr/bin/env python3
"""Build source/index.html and source/components.json from the app's licence record.

Usage:
    python3 tools/make_source_page.py <path to lab/android-auth-lab/assets/licences/index.json> \
        [--version 1.3] [--date "29 December 2026"] [--out-dir source] \
        [--canonical /source/] [--json-href /source/components.json]
Lists every component whose record carries a source offer (the copyleft ones).
"""
import argparse, html, json, pathlib

DEFAULT_APP_VERSION = "1.3"   # the version on Google Play; its tag in the public repository is v<version>. Change it with each release.
DEFAULT_DATE = "29 December 2026"

parser = argparse.ArgumentParser()
parser.add_argument("index_json")
parser.add_argument("--version", default=DEFAULT_APP_VERSION)
parser.add_argument("--date", default=DEFAULT_DATE)
parser.add_argument("--out-dir", default="source")
parser.add_argument("--canonical", default="/source/")
parser.add_argument("--json-href", default="/source/components.json")
args = parser.parse_args()

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / args.out_dir
OUT_DIR.mkdir(parents=True, exist_ok=True)
rec = json.loads(pathlib.Path(args.index_json).read_text())
commit = rec["recipe_commit"]
APP_VERSION = args.version
APP_SOURCE = f"https://github.com/vokativ/sminarium/tree/v{APP_VERSION}"
comps = []
for c in rec["components"]:
    o = c.get("offer")
    if not o:
        continue
    app = c["kind"] == "app"   # Sminarium's own code: tag URL for this release version
    comps.append({"name": c["name"], "version": APP_VERSION if app else c.get("version") or "", "licence": c.get("licence") or "",
                  "kind": c["kind"], "source": APP_SOURCE if app else o.get("url"), "sha256": o.get("sha256"),
                  "patches": len(o.get("patches") or [])})
comps.sort(key=lambda x: (x["name"].lower(), x["version"]))
KIND = {"termux-package": "Termux", "alpine-package": "Alpine", "python-dist": "Python", "python-wheel": "Python", "vibe-runtime": "Mistral Vibe runtime"}

rows = []
for c in comps:
    e = html.escape
    if c["source"]:
        src = f'<a href="{e(c["source"])}" rel="noopener">{e(c["source"])}</a>'
        if c["sha256"]:
            src += f'<br><span class="fine mono">sha256 {e(c["sha256"][:16])}…</span>'
        if c["patches"]:
            src += f'<br><span class="fine">{c["patches"]} Termux patch{"es" if c["patches"] != 1 else ""} (listed in the app)</span>'
        attr = ""
    else:
        src = '<span class="nosrc">No source address recorded yet: ask us</span>'
        attr = " data-nosrc"
    rows.append(f'      <tr{attr}><td data-label="Program">{e(c["name"])} <span class="fine">· {e(KIND.get(c["kind"], c["kind"]))}</span></td>'
                f'<td data-label="Version">{e(c["version"])}</td><td data-label="Licence">{e(c["licence"])}</td><td data-label="Source">{src}</td></tr>')

t = (ROOT / "tools" / "source.template.html").read_text()
for k, v in {
    "__ROWS__": "\n".join(rows),
    "__RECIPE_COMMIT__": commit,
    "__RECIPE_SHORT__": commit[:7],
    "__TOTAL__": str(len(comps)),
    "__ALL__": str(len(rec["components"])),
    "__NOSRC__": str(sum(1 for c in comps if not c["source"])),
    "__APP_VERSION__": APP_VERSION,
    "__UPDATED_DATE__": args.date,
    "__CANONICAL__": args.canonical,
    "__JSON_HREF__": args.json_href,
}.items():
    t = t.replace(k, v)
assert "__" not in t.replace("__proto__", ""), "unfilled placeholder"
(OUT_DIR / "index.html").write_text(t)
(OUT_DIR / "components.json").write_text(json.dumps(
    {"recipe_commit": commit, "count": len(comps), "components": comps}, indent=1) + "\n")
print(f"{len(comps)} copyleft components, {sum(1 for c in comps if not c['source'])} without a source address -> {OUT_DIR}")
