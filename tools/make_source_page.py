#!/usr/bin/env python3
"""Build source/index.html, source/build-files/index.html and source/components.json
from the app's licence record.

Usage:
    python3 tools/make_source_page.py <path to lab/android-auth-lab/assets/licences/index.json> \
        [--version 1.3] [--date "31 December 2026"] [--out-dir source] \
        [--canonical /source/] [--json-href /source/components.json] \
        [--build-files-href /source/build-files/]

Lists every component whose record carries a source offer (the copyleft ones).
Keeps the main /source/ page plain and readable; puts pinned recipe manifests,
patch lists, full SHA-256 checksums, origin credits and technical notes on the
separate build-files subpage.
"""
import argparse, html, json, pathlib, re

DEFAULT_APP_VERSION = "1.3"   # the version on Google Play; its tag in the public repository is v<version>. Change it with each release.
DEFAULT_DATE = "31 December 2026"

parser = argparse.ArgumentParser()
parser.add_argument("index_json")
parser.add_argument("--version", default=DEFAULT_APP_VERSION)
parser.add_argument("--date", default=DEFAULT_DATE)
parser.add_argument("--out-dir", default="source")
parser.add_argument("--canonical", default="/source/")
parser.add_argument("--json-href", default="/source/components.json")
parser.add_argument("--build-files-href", default="/source/build-files/")
args = parser.parse_args()

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / args.out_dir
OUT_DIR.mkdir(parents=True, exist_ok=True)
BUILD_FILES_DIR = OUT_DIR / "build-files"
BUILD_FILES_DIR.mkdir(parents=True, exist_ok=True)

rec = json.loads(pathlib.Path(args.index_json).read_text(encoding="utf8"))
commit = rec["recipe_commit"]
APP_VERSION = args.version
APP_SOURCE = f"https://github.com/vokativ/sminarium/tree/v{APP_VERSION}"
KIND = {
    "termux-package": "Termux",
    "alpine-package": "Alpine",
    "python-dist": "Python",
    "python-wheel": "Python",
    "vibe-runtime": "Mistral Vibe runtime",
    "app": "app",
}
URL_RE = re.compile(r"https?://[^\s<>\"]+")
TRAILING_PUNCT = ".,;:)]}"


def slugify(cid: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", cid.lower()).strip("-")


def linkify(text: str) -> str:
    """Escape text first, then turn http(s) URLs into safe anchor tags."""
    out = []
    pos = 0
    for m in URL_RE.finditer(text):
        out.append(html.escape(text[pos:m.start()]))
        raw = m.group(0)
        trimmed = raw.rstrip(TRAILING_PUNCT)
        suffix = raw[len(trimmed):]
        esc = html.escape(trimmed, quote=True)
        out.append(f'<a href="{esc}" rel="noopener">{esc}</a>{html.escape(suffix)}')
        pos = m.end()
    out.append(html.escape(text[pos:]))
    return "".join(out)


def fill_template(template: str, mapping: dict) -> str:
    for k, v in mapping.items():
        template = template.replace(k, v)
    assert "__" not in template.replace("__proto__", ""), "unfilled placeholder"
    return template


comps = []
seen_slugs = set()
for c in rec["components"]:
    o = c.get("offer")
    if not o:
        continue
    cid = c["id"]
    slug = slugify(cid)
    assert slug not in seen_slugs, f"duplicate slug {slug!r} for {cid!r}"
    seen_slugs.add(slug)
    app = c["kind"] == "app"   # Sminarium's own code: tag URL for this release version
    patches = [
        {"file": p["file"], "kind": p["kind"], "url": p["url"], "sha256": p["sha256"]}
        for p in (o.get("patches") or [])
    ]
    entry = {
        "id": cid,
        "slug": slug,
        "name": c["name"],
        "version": APP_VERSION if app else c.get("version") or "",
        "licence": c.get("licence") or "",
        "kind": c["kind"],
        "inferred": bool(c.get("inferred")),
        "source": APP_SOURCE if app else o.get("url"),
        "sha256": o.get("sha256"),
        "recipe": o.get("recipe"),
        "binary_url": (c.get("source") or {}).get("binary_url"),
        "patch_count": len(patches),
        "patches": patches,
        "notes": list(c.get("notes") or []),
    }
    comps.append(entry)

comps.sort(key=lambda x: (x["name"].lower(), x["version"], x["id"]))
e = html.escape

# --- Main /source/ table rows (plain, readable, zero jargon walls) ---
rows = []
for c in comps:
    origin = KIND.get(c["kind"], c["kind"])
    search_text = " ".join(
        part for part in (c["name"], c["version"], c["licence"], origin, c["source"] or "") if part
    ).lower()
    if c["source"]:
        src = f'<a href="{e(c["source"])}" rel="noopener">{e(c["source"])}</a>'
        if c["sha256"]:
            src += f'<br><span class="fine mono">sha256 {e(c["sha256"][:16])}…</span>'
        if c["patches"]:
            n_files = len(c["patches"])
            has_patch_diff = any(p["kind"] != "recipe" for p in c["patches"])
            label = "Build files &amp; patches" if has_patch_diff else "Build files"
            noun = "file" if n_files == 1 else "files"
            src += f'<br><a class="fine" href="{e(args.build_files_href)}#{e(c["slug"])}">{label} ({n_files} {noun}) →</a>'
        elif c["recipe"]:
            src += f'<br><a class="fine" href="{e(c["recipe"])}" rel="noopener">Pinned build recipe</a>'
        attr = ""
    else:
        src = '<span class="nosrc">No source address recorded yet: ask us</span>'
        attr = " data-nosrc"
    rows.append(
        f'      <tr{attr} data-search="{e(search_text)}">'
        f'<td data-label="Program">{e(c["name"])} <span class="fine">· {e(origin)}</span></td>'
        f'<td data-label="Version">{e(c["version"])}</td>'
        f'<td data-label="Licence">{e(c["licence"])}</td>'
        f'<td data-label="Source">{src}</td></tr>'
    )

nosrc_count = sum(1 for c in comps if not c["source"])
nosrc_filter = (
    '<label><input type="checkbox" id="nosrc"> Only those without a source address</label>'
    if nosrc_count > 0
    else ""
)

source_html = fill_template(
    (ROOT / "tools" / "source.template.html").read_text(encoding="utf8"),
    {
        "__ROWS__": "\n".join(rows),
        "__RECIPE_COMMIT__": commit,
        "__RECIPE_SHORT__": commit[:7],
        "__TOTAL__": str(len(comps)),
        "__ALL__": str(len(rec["components"])),
        "__NOSRC__": str(nosrc_count),
        "__NOSRC_FILTER__": nosrc_filter,
        "__APP_VERSION__": APP_VERSION,
        "__UPDATED_DATE__": args.date,
        "__CANONICAL__": args.canonical,
        "__JSON_HREF__": args.json_href,
        "__BUILD_FILES_HREF__": args.build_files_href,
    },
)
(OUT_DIR / "index.html").write_text(source_html, encoding="utf8")

# --- Separate /source/build-files/ technical page ---
patched_comps = [c for c in comps if c["patches"]]
recipe_only_comps = [c for c in comps if c["recipe"] and not c["patches"]]

patched_sections = []
for c in patched_comps:
    origin = KIND.get(c["kind"], c["kind"])
    lic_label = c["licence"] + (" (inferred)" if c["inferred"] else "")
    patch_names = " ".join(p["file"] for p in c["patches"])
    note_text = " ".join(c["notes"])
    search_text = " ".join(
        part for part in (c["name"], c["id"], c["version"], lic_label, origin, c["source"] or "", c["recipe"] or "", patch_names, note_text) if part
    ).lower()

    meta_rows = []
    if c["source"]:
        val = f'<a href="{e(c["source"])}" rel="noopener">{e(c["source"])}</a>'
        if c["sha256"]:
            val += f'<br><span class="fine mono bf-hash">sha256 {e(c["sha256"])}</span>'
        meta_rows.append(f'<dt>Upstream source</dt><dd>{val}</dd>')
    if c["recipe"]:
        meta_rows.append(f'<dt>Pinned recipe</dt><dd><a href="{e(c["recipe"])}" rel="noopener">{e(c["recipe"])}</a></dd>')
    if c["binary_url"]:
        meta_rows.append(f'<dt>Shipped artifact</dt><dd><a href="{e(c["binary_url"])}" rel="noopener">{e(c["binary_url"])}</a></dd>')
    if c["notes"]:
        items = "".join(f"<li>{linkify(n)}</li>" for n in c["notes"])
        meta_rows.append(f'<dt>Notes</dt><dd><ul class="bf-notes">{items}</ul></dd>')

    n_files = len(c["patches"])
    noun = "file" if n_files == 1 else "files"
    open_attr = " open" if n_files <= 10 else ""
    counts = {}
    for p in c["patches"]:
        counts[p["kind"]] = counts.get(p["kind"], 0) + 1
    breakdown = ", ".join(f"{counts[k]} {k}" for k in ("recipe", "patch", "cross-build") if k in counts)
    for k in sorted(counts):
        if k not in ("recipe", "patch", "cross-build"):
            breakdown += f", {counts[k]} {k}"

    file_rows = []
    for p in c["patches"]:
        kind_val = p["kind"]
        kind_cls = f"kind-pill kind-{re.sub(r'[^a-z0-9-]+', '-', kind_val.lower())}"
        file_rows.append(
            f'          <tr>'
            f'<td data-label="Kind"><span class="{kind_cls}">{e(kind_val)}</span></td>'
            f'<td data-label="File"><a href="{e(p["url"])}" rel="noopener">{e(p["file"])}</a></td>'
            f'<td data-label="SHA-256" class="mono bf-hash">{e(p["sha256"])}</td>'
            f'</tr>'
        )

    patched_sections.append(
        f'  <article class="bf-card" id="{e(c["slug"])}" data-search="{e(search_text)}">\n'
        f'    <div class="bf-head">\n'
        f'      <h3>{e(c["name"])} <span class="fine">· {e(c["version"])} · {e(origin)}</span></h3>\n'
        f'      <span class="bf-lic">{e(lic_label)}</span>\n'
        f'    </div>\n'
        f'    <dl class="bf-meta">\n      ' + "\n      ".join(meta_rows) + '\n    </dl>\n'
        f'    <details class="bf-details"{open_attr}>\n'
        f'      <summary>Pinned files ({n_files} {noun}: {e(breakdown)})</summary>\n'
        f'      <div class="bf-list-wrap">\n'
        f'        <table class="stack-sm bf-list">\n'
        f'          <thead><tr><th>Kind</th><th>File</th><th>SHA-256</th></tr></thead>\n'
        f'          <tbody>\n' + "\n".join(file_rows) + '\n          </tbody>\n'
        f'        </table>\n'
        f'      </div>\n'
        f'    </details>\n'
        f'  </article>'
    )

recipe_rows = []
for c in recipe_only_comps:
    origin = KIND.get(c["kind"], c["kind"])
    lic_label = c["licence"] + (" (inferred)" if c["inferred"] else "")
    note_text = " ".join(c["notes"])
    search_text = " ".join(
        part for part in (c["name"], c["id"], c["version"], lic_label, origin, c["recipe"], note_text) if part
    ).lower()
    recipe_cell = f'<a href="{e(c["recipe"])}" rel="noopener">{e(c["recipe"])}</a>'
    if c["notes"]:
        note_items = "".join(f"<li>{linkify(n)}</li>" for n in c["notes"])
        recipe_cell += f'<ul class="bf-notes bf-notes-inline">{note_items}</ul>'
    recipe_rows.append(
        f'      <tr data-search="{e(search_text)}">'
        f'<td data-label="Program">{e(c["name"])} <span class="fine">· {e(origin)}</span></td>'
        f'<td data-label="Version">{e(c["version"])}</td>'
        f'<td data-label="Licence">{e(lic_label)}</td>'
        f'<td data-label="Pinned recipe">{recipe_cell}</td></tr>'
    )

agpl_blocks = []
for c in comps:
    if c["id"] not in ("deb:ghostscript", "deb:jbig2dec"):
        continue
    agpl_notes = [n for n in c["notes"] if "AGPL-3.0 section 13" in n]
    if not agpl_notes:
        continue
    items = "".join(f"<p>{linkify(n)}</p>" for n in agpl_notes)
    agpl_blocks.append(
        f'  <div class="callout">\n'
        f'    <p><strong>{e(c["name"])} {e(c["version"])}</strong> ({e(c["licence"])}) · <a href="#{e(c["slug"])}">pinned recipe &amp; patches ↑</a></p>\n'
        f'    {items}\n'
        f'  </div>'
    )

notice_comps = sum(1 for c in rec["components"] if c.get("notice"))
notice_files = len({c["notice"] for c in rec["components"] if c.get("notice")})
notice_reason_comps = sum(1 for c in rec["components"] if c.get("notice_reason"))

build_files_html = fill_template(
    (ROOT / "tools" / "build_files.template.html").read_text(encoding="utf8"),
    {
        "__PATCHED_SECTIONS__": "\n".join(patched_sections),
        "__PATCHED_COUNT__": str(len(patched_comps)),
        "__RECIPE_ROWS__": "\n".join(recipe_rows),
        "__RECIPE_ONLY_COUNT__": str(len(recipe_only_comps)),
        "__AGPL_NOTES__": "\n".join(agpl_blocks),
        "__NOTICE_COMPS__": str(notice_comps),
        "__NOTICE_FILES__": str(notice_files),
        "__NOTICE_REASON_COMPS__": str(notice_reason_comps),
        "__ALL__": str(len(rec["components"])),
        "__RECIPE_COMMIT__": commit,
        "__RECIPE_SHORT__": commit[:7],
        "__APP_VERSION__": APP_VERSION,
        "__UPDATED_DATE__": args.date,
        "__SOURCE_HREF__": args.canonical,
        "__JSON_HREF__": args.json_href,
        "__BUILD_FILES_CANONICAL__": args.build_files_href,
    },
)
(BUILD_FILES_DIR / "index.html").write_text(build_files_html, encoding="utf8")

# --- JSON export ---
json_comps = []
for c in comps:
    item = {
        "id": c["id"],
        "name": c["name"],
        "version": c["version"],
        "licence": c["licence"],
        "kind": c["kind"],
        "source": c["source"],
        "sha256": c["sha256"],
        "recipe": c["recipe"],
        "patch_count": c["patch_count"],
        "patches": c["patches"],
    }
    if c["binary_url"]:
        item["binary_url"] = c["binary_url"]
    if c["notes"]:
        item["notes"] = c["notes"]
    json_comps.append(item)

(OUT_DIR / "components.json").write_text(
    json.dumps(
        {
            "recipe_commit": commit,
            "version": APP_VERSION,
            "updated": args.date,
            "count": len(json_comps),
            "components": json_comps,
        },
        indent=1,
    )
    + "\n",
    encoding="utf8",
)

print(
    f"{len(comps)} copyleft components, {nosrc_count} without a source address, "
    f"{len(patched_comps)} with pinned file lists ({sum(c['patch_count'] for c in patched_comps)} files), "
    f"{len(recipe_only_comps)} recipe-only -> {OUT_DIR}"
)
