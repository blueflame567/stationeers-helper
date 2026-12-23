"""Rebuild numeric recipe and exposure tables from the supported local game build."""
import argparse
import json
from pathlib import Path
import xml.etree.ElementTree as ET

parser = argparse.ArgumentParser()
parser.add_argument("game", type=Path)
parser.add_argument("--check", action="store_true")
args = parser.parse_args()
root = args.game / "rocketstation_Data" / "StreamingAssets"
build = "0.2.6437.27829"
if (root / "version.ini").read_text(encoding="utf-8-sig").splitlines()[0].split()[-1] != build:
    raise SystemExit("Review the new game build first")


def xml(name):
    return ET.parse(root / "Data" / (name + ".xml"))


recipes = []
for device in ("furnace", "advancedfurnace"):
    for row in xml(device).findall(".//RecipeData"):
        name = row.findtext("PrefabName")
        mix = row.find("Recipe")
        if not name.endswith("Ingot") or mix.find("Temperature") is None:
            continue
        parts = {p.tag: float(p.text) for p in mix if p.tag not in ("Temperature", "Pressure")}
        if len(parts) < 2:
            continue
        assert abs(sum(parts.values()) - 1) < 1e-6
        limits = [float(mix.findtext(f"{q}/{end}")) for q in ("Temperature", "Pressure")
                  for end in ("Start", "Stop")]
        recipes.append(dict(name=name[4:-5], advanced=device == "advancedfurnace",
                            parts=parts, scale=float(row.findtext("Output", "1")), limits=limits))

crops = {}
for row in xml("plantliferequirements").findall("LifeRequirements"):
    key = row.get("Id").removeprefix("LifeRequirements")
    if key.startswith("Item"):
        crops[key[4:].removeprefix("Plant")] = [int(row.find(k).get("Base"))
                                                for k in ("LightPerDay", "DarknessPerDay")]

worlds = {}
for path in ("Mars2/Mars2", "Europa/Europa", "Vulcan/VulcanV2", "Venus/Venus"):
    gases = ET.parse(root / "Worlds" / (path + ".xml")).findall(".//GlobalAtmosphere/Gas/Gas")
    worlds[path.split("/")[0].rstrip("2")] = {g.get("Type"): float(g.get("Quantity")) for g in gases}

out = Path(__file__).resolve().parents[1] / "src" / "calculators" / "data.json"
data = dict(build=build, recipes=recipes, crops=crops, worlds=worlds)
if args.check:
    if json.loads(out.read_text()) != data:
        raise SystemExit("Calculator tables differ from game data")
else:
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(data, indent=2) + "\n")
