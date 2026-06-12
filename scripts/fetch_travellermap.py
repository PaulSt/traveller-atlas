#!/usr/bin/env python3
import csv
import io
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import yaml


def subsector_for_hex(hex_code: str) -> str:
    hx = int(hex_code[:2])
    hy = int(hex_code[2:])
    col = (hx - 1) // 8
    row = (hy - 1) // 10
    return "ABCDEFGHIJKLMNOP"[row * 4 + col]


def fetch_sector_tab(sector: str) -> list[dict]:
    quoted = urllib.parse.quote(sector)
    url = f"https://travellermap.com/data/{quoted}/tab"
    with urllib.request.urlopen(url, timeout=30) as response:
        text = response.read().decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(text), delimiter="\t")
    worlds = []
    for row in reader:
        name = row.get("Name", "").strip()
        hex_code = row.get("Hex", "").strip()
        if not name or not hex_code:
            continue
        worlds.append({
            "name": name,
            "sector": sector,
            "hex": hex_code,
            "uwp": row.get("UWP", "").strip(),
            "remarks": row.get("Remarks", "").strip(),
            "zone": row.get("Zone", "").strip(),
            "allegiance": row.get("Allegiance", row.get("Alleg", "")).strip(),
            "bases": row.get("Bases", "").strip(),
            "stellar": row.get("Stellar", "").strip(),
            "subsector": subsector_for_hex(hex_code),
        })
    return worlds


def fetch_sector_coordinates(sector: str) -> dict:
    quoted = urllib.parse.quote(sector)
    url = f"https://travellermap.com/data/{quoted}/coordinates"
    with urllib.request.urlopen(url, timeout=30) as response:
        return json.loads(response.read().decode("utf-8-sig"))


config_path = Path(sys.argv[1] if len(sys.argv) > 1 else "atlas.yml")
config = yaml.safe_load(config_path.read_text())
wanted = config["source"]["sectors"]

all_worlds = []
for entry in wanted:
    sector = entry["name"]
    subsectors = set(entry.get("subsectors", list("ABCDEFGHIJKLMNOP")))
    print(f"Fetching {sector} subsectors {sorted(subsectors)}")
    coords = fetch_sector_coordinates(sector)
    sector_worlds = fetch_sector_tab(sector)
    for world in sector_worlds:
        world["sector_x"] = coords["sx"]
        world["sector_y"] = coords["sy"]
    all_worlds.extend([w for w in sector_worlds if w["subsector"] in subsectors])

out = Path("build/cache/worlds.json")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(all_worlds, indent=2, ensure_ascii=False))
print(f"Wrote {len(all_worlds)} worlds to {out}")


