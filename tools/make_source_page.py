#!/usr/bin/env python3
"""Build source/index.html and source/components.json from the app's licence record.

Usage: python3 tools/make_source_page.py <path to lab/android-auth-lab/assets/licences/index.json>
Lists every component whose record carries a source offer (the copyleft ones).
"""
import html, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
rec = json.loads(pathlib.Path(sys.argv[1]).read_text())
commit = rec["recipe_commit"]
APP_VERSION = "1.2"   # the version on Google Play; its tag in the public repository is v<version>. Change it with each release.
APP_SOURCE = f"https://github.com/vokativ/sminarium/tree/v{APP_VERSION}"
comps = []
for c in rec["components"]:
    o = c.get("offer")
    if not o:
        continue
    app = c["kind"] == "app"   # Sminarium's own code: the app's record names no address for it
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
for k, v in {"__ROWS__": "\n".join(rows), "__RECIPE_COMMIT__": commit, "__RECIPE_SHORT__": commit[:7],
             "__TOTAL__": str(len(comps)), "__ALL__": str(len(rec["components"])),
             "__NOSRC__": str(sum(1 for c in comps if not c["source"]))}.items():
    t = t.replace(k, v)
assert "__" not in t.replace("__proto__", ""), "unfilled placeholder"
(ROOT / "source" / "index.html").write_text(t)
(ROOT / "source" / "components.json").write_text(json.dumps(
    {"recipe_commit": commit, "count": len(comps), "components": comps}, indent=1) + "\n")
print(f"{len(comps)} copyleft components, {sum(1 for c in comps if not c['source'])} without a source address")
