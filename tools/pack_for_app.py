#!/usr/bin/env python3
"""Empaqueta la salida del importador en un JSON por libro para la app.

Uso: python tools/pack_for_app.py build/rv1909 ../lumen-pwa-prototype/data/rv1909
"""
import json, sys
from pathlib import Path

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
dst.mkdir(parents=True, exist_ok=True)
manifest = json.loads((src / "manifest.json").read_text(encoding="utf-8"))
if not manifest["validation"]["passed"]:
    raise SystemExit("El paquete no pasó la validación.")

def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

index = []
for book in manifest["books"]:
    chapters = []
    for row in book["chapters"]:
        data = json.loads((src / row["file"]).read_text(encoding="utf-8"))
        chapters.append([[int(v["verse"]), v["text"]] for v in data["verses"]])
    dump(dst / f'{book["id"]}.json', chapters)
    index.append([book["id"], book["name"], len(chapters)])
dump(dst / "index.json", index)
(dst / "ATTRIBUTION.txt").write_text((src / "ATTRIBUTION.txt").read_text(encoding="utf-8"), encoding="utf-8")
print(f"{len(index)} libros -> {dst}")
