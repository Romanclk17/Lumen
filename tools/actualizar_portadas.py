#!/usr/bin/env python3
"""Actualiza portadas.json con las imágenes de assets/portadas/."""
import json
from pathlib import Path

folder = Path(__file__).resolve().parents[1] / "assets" / "portadas"
listing = folder / "portadas.json"
old = {p["archivo"]: p for p in json.loads(listing.read_text(encoding="utf-8"))} if listing.exists() else {}
names = sorted(f.name for f in folder.iterdir() if f.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".svg"})
items = [old.get(n, {"archivo": n, "descripcion": Path(n).stem.replace("-", " ").capitalize()}) for n in names]
listing.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"{len(items)} portadas en {listing}")
