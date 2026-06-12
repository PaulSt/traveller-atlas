#!/usr/bin/env python3
import html, json, re, shutil, sys
from pathlib import Path
import markdown, yaml

def slugify(s):
    s = re.sub(r"['’]", "", str(s).lower())
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

key = lambda *xs: slugify("_".join(str(x) for x in xs if x not in (None, "")))

def read_notes(folder):
    notes, by_key = {}, {}

    for path in Path(folder).glob("*.md"):
        raw, meta = path.read_text(), {}
        body = raw
        if raw.startswith("---\n"):
            _, fm, body = raw.split("---", 2)
            meta, body = yaml.safe_load(fm) or {}, body.lstrip()

        hx = str(meta.get("hex", "")).zfill(4) if meta.get("hex") else ""
        keys = {
            key(meta.get("sector"), hx, meta.get("world")),
            key(meta.get("sector"), hx),
            key(meta.get("world")),
            key(path.stem),
        } - {""}

        note = notes[path.name] = dict(
            file=path.name,
            keys=keys,
            meta=meta,
            html=markdown.markdown(body, extensions=["extra", "sane_lists", "toc"]),
        )

        for k in keys:
            by_key.setdefault(k, []).append(note)

    return notes, by_key

def display_path(path):
    try:
        return str(path.relative_to(Path.cwd()))
    except ValueError:
        return str(path)

def note_hint(folder, world_name):
    return f"{display_path(folder / (world_name + '.md'))}"

def match_notes(worlds, by_key, notes_folder):
    used = set()

    for w in worlds:
        hx = str(w.get("hex", "")).zfill(4) if w.get("hex") else ""
        keys = {
            key(w.get("sector"), hx, w.get("name")),
            key(w.get("sector"), hx),
            key(w.get("name")),
        } - {""}

        hits = {n["file"]: n for k in keys for n in by_key.get(k, [])}

        if len(hits) == 1:
            n = next(iter(hits.values()))
            meta = n["meta"]
            used.add(n["file"])
            w.update(
                note_file=n["file"],
                note_html=n["html"],
                note_meta=meta,
                has_note=True,
                status=meta.get("status", ""),
                tags=meta.get("tags", []),
                clocks=meta.get("clocks", {}),
            )
        else:
            hint = html.escape(note_hint(notes_folder, w.get("name", "world")))
            w.update(
                note_file=None,
                note_html=f"<p><em>No notes yet. Create <code>{hint}</code>.</em></p>",
                note_meta={},
                has_note=False,
                status="",
                tags=[],
                clocks={},
            )

        if len(hits) > 1:
            print(f"Warning: {w.get('name')} matched {len(hits)} notes: {', '.join(hits) or '-'}")

    return used

def resolve_notes_folder(config_path, cfg):
    if len(sys.argv) > 2:
        return Path(sys.argv[2])

    configured = cfg.get("notes", {}).get("folder")
    if not configured:
        return config_path.parent

    folder = Path(configured)
    return folder if folder.is_absolute() else config_path.parent / folder

config_path = Path(sys.argv[1] if len(sys.argv) > 1 else "atlas.yml")
cfg = yaml.safe_load(config_path.read_text()) or {}
docs, assets = Path("build/site"), Path("build/site/assets")
data = assets / "data"

shutil.rmtree(docs, ignore_errors=True)
data.mkdir(parents=True)

worlds = json.loads(Path("build/cache/worlds.json").read_text())
notes_folder = resolve_notes_folder(config_path, cfg)
notes, by_key = read_notes(notes_folder)
used = match_notes(worlds, by_key, notes_folder)

(data / "atlas.json").write_text(json.dumps(dict(
    title=cfg.get("title", "Traveller Atlas"),
    map=cfg.get("map", {}),
    campaign=cfg.get("campaign", {}),
    worlds=worlds,
), indent=2, ensure_ascii=False))

for name in ["index.html", "style.css", "atlas.js"]:
    (docs / name if name == "index.html" else assets / name).write_text(
        (Path("templates") / name).read_text()
    )

print(f"Built {docs}/ with {len(worlds)} worlds and {len(notes)} note files.")

for name in sorted(set(notes) - used):
    print(f"Warning: unmatched note {name}")

world_names = {w["name"].lower() for w in worlds}
for name in cfg.get("campaign", {}).get("route", []):
    if str(name).lower() not in world_names:
        print(f"Warning: route world not found: {name}")
