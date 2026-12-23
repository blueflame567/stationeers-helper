"""Export joined region and deep-miner lookups from an installed Stationeers build."""

import argparse
import json
import re
from itertools import groupby
from pathlib import Path
from xml.etree import ElementTree as ET

from PIL import Image


WORLDS = {
    "mars": "Mars2/Mars2",
    "moon": "Lunar/Lunar",
    "europa": "Europa/Europa",
    "mimas": "Mimas/MimasHerschel",
    "venus": "Venus/Venus",
    "vulcan": "Vulcan/VulcanV2",
}
SIDE = 512
OUTPUT = Path(__file__).resolve().parents[1] / "src/map/atlas.json"


def grid(root, definitions, suffix, resolve):
    layer, = (r for r in definitions.iter("RegionSet")
              if r.get("Id").endswith(suffix) and r.find("Texture") is not None)
    keys = {tuple(int(r.get(c)) for c in "RGB"): resolve(r) for r in layer.findall("Region")}
    with Image.open(root / layer.find("Texture").get("Path")) as source:
        if source.size != (SIDE, SIDE):
            raise ValueError(f"Unexpected grid size for {layer.get('Id')}")
        return [keys.get(color) for color in source.convert("RGB").get_flattened_data()]


def export_world(root, key, names, profiles):
    world = ET.parse(root / "Worlds" / (WORLDS[key] + ".xml"))
    # Vulcan2 uses the shared definitions in the original world file.
    definitions = ET.parse(root / "Worlds/Vulcan/Vulcan.xml") if key == "vulcan" else world
    title = names[world.find(".//World/Name").get("Key")]
    bindings = {r.find("Region").get("Id"): r.get("Id")
                for r in world.iter("DeepMinables") if r.find("Region") is not None}
    regions = grid(root, definitions, "NamedRegions", lambda r: names.get(r.find("Name").get("Key")))
    mining = grid(root, definitions, "DeepMiningRegions", lambda r: bindings[r.get("Id")])
    if not all(regions):
        raise ValueError(f"Missing region name on {key}")
    missing = [(i % SIDE, i // SIDE) for i, zone in enumerate(mining) if zone is None]
    if missing != ([(132, 469)] if key == "moon" else []):
        raise ValueError(f"Check the mining definitions for {key}: {missing[:10]}")

    labels = sorted(set(regions))
    zones = sorted(set(mining) - {None})
    region_ids = {name: i for i, name in enumerate(labels)}
    zone_ids = {name: i for i, name in enumerate(zones)}
    # Each row stores triples of exclusive end column, region ID and mining ID.
    rows = []
    for start in range(0, len(regions), SIDE):
        row, end = [], 0
        pairs = zip(regions[start:start + SIDE], mining[start:start + SIDE])
        for (region, zone), cells in groupby(pairs):
            end += sum(1 for _ in cells)
            row.extend((end, region_ids[region], zone_ids.get(zone, -1)))
        rows.append(row)
    print(f"{title}: {len(labels)} regions, {len(zones)} profiles, {len(missing)} unmapped cells")
    return dict(title=title, names=labels, ores=[profiles[z] for z in zones], rows=rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("game", type=Path, help="Stationeers installation directory")
    parser.add_argument("--check", action="store_true", help="Compare without writing")
    args = parser.parse_args()
    root = args.game / "rocketstation_Data/StreamingAssets"
    version = (root / "version.ini").read_text(encoding="utf-8-sig").splitlines()[0]
    build = re.search(r"\d+(?:\.\d+){3}", version).group()
    names = {r.findtext("Key"): r.findtext("Value")
             for r in ET.parse(root / "Language/english.xml").iter("Record")}
    profiles = {}
    for record in ET.parse(root / "Data/mineables.xml").iter("DeepMinables"):
        mix = record.find("ReagentMix")
        if mix is not None:
            profiles[record.get("Id")] = ["Coal" if k == "Hydrocarbon" else k
                                         for k, v in mix.attrib.items() if float(v) > 0]
    worlds = {k: export_world(root, k, names, profiles) for k in WORLDS}
    atlas = dict(build=build, size=SIDE, worlds=worlds)
    if args.check:
        if json.loads(OUTPUT.read_text(encoding="utf-8")) != atlas:
            raise SystemExit("Installed data differs from the checked-in atlas")
    else:
        OUTPUT.parent.mkdir(exist_ok=True)
        OUTPUT.write_text(json.dumps(atlas, separators=(",", ":")).replace("],[", "],\n[") + "\n",
                          encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
