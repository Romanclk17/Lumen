#!/usr/bin/env python3
"""
Importador reproducible USFM -> JSON por libro/capítulo para Lumen.
Uso:
  python tools/import_usfm.py --input ./fuente_usfm --output ./build/rv1909
  python tools/import_usfm.py --zip ./spaRV1909_usfm.zip --output ./build/rv1909
  python tools/import_usfm.py --download --output ./build/rv1909

Solo usa la biblioteca estándar de Python. No modifica el texto bíblico.
"""
from __future__ import annotations
import argparse, hashlib, json, re, sys, urllib.request, zipfile
from pathlib import Path
from collections import OrderedDict

SOURCE_URL = "https://ebible.org/Scriptures/spaRV1909_usfm.zip"
BOOKS = [
("GEN","Génesis",50),("EXO","Éxodo",40),("LEV","Levítico",27),("NUM","Números",36),("DEU","Deuteronomio",34),
("JOS","Josué",24),("JDG","Jueces",21),("RUT","Rut",4),("1SA","1 Samuel",31),("2SA","2 Samuel",24),
("1KI","1 Reyes",22),("2KI","2 Reyes",25),("1CH","1 Crónicas",29),("2CH","2 Crónicas",36),("EZR","Esdras",10),
("NEH","Nehemías",13),("EST","Ester",10),("JOB","Job",42),("PSA","Salmos",150),("PRO","Proverbios",31),
("ECC","Eclesiastés",12),("SNG","Cantares",8),("ISA","Isaías",66),("JER","Jeremías",52),("LAM","Lamentaciones",5),
("EZK","Ezequiel",48),("DAN","Daniel",12),("HOS","Oseas",14),("JOL","Joel",3),("AMO","Amós",9),
("OBA","Abdías",1),("JON","Jonás",4),("MIC","Miqueas",7),("NAM","Nahum",3),("HAB","Habacuc",3),
("ZEP","Sofonías",3),("HAG","Hageo",2),("ZEC","Zacarías",14),("MAL","Malaquías",4),
("MAT","San Mateo",28),("MRK","Marcos",16),("LUK","San Lucas",24),("JHN","Juan",21),("ACT","Hechos",28),
("ROM","Romanos",16),("1CO","1 Corintios",16),("2CO","2 Corintios",13),("GAL","Gálatas",6),("EPH","Efesios",6),
("PHP","Filipenses",4),("COL","Colosenses",4),("1TH","1 Tesalonicenses",5),("2TH","2 Tesalonicenses",3),
("1TI","1 Timoteo",6),("2TI","2 Timoteo",4),("TIT","Tito",3),("PHM","Filemón",1),("HEB","Hebreos",13),
("JAS","Santiago",5),("1PE","1 Pedro",5),("2PE","2 Pedro",3),("1JN","1 Juan",5),("2JN","2 Juan",1),
("3JN","3 Juan",1),("JUD","Judas",1),("REV","Apocalipsis",22)
]
BOOK_MAP = {x[0]: x for x in BOOKS}
# USFM note blocks and milestones are omitted; character formatting markers are removed.
NOTE_RE = re.compile(r"\\[fx]\b.*?\\[fx]\*", re.S)
MILESTONE_RE = re.compile(r"\\zaln-s\b.*?\\\*|\\zaln-e\\\*", re.S)
MARKER_RE = re.compile(r"\\[A-Za-z0-9]+\*?|\\\*")
WHITESPACE_RE = re.compile(r"\s+")

def clean_inline(text: str) -> str:
    text = NOTE_RE.sub("", text)
    text = MILESTONE_RE.sub("", text)
    text = re.sub(r"\|[a-z0-9-]+=\"[^\"]*\"", "", text)
    text = MARKER_RE.sub("", text)
    text = text.replace("~", " ").replace("//", " ")
    return WHITESPACE_RE.sub(" ", text).strip()

def parse_usfm(path: Path):
    book_id = None
    chapters = OrderedDict()
    current_chapter = None
    current_verse = None
    verse_parts = []

    def flush_verse():
        nonlocal verse_parts, current_verse, current_chapter
        if current_chapter is not None and current_verse is not None:
            text = clean_inline(" ".join(verse_parts))
            if text:
                # Preserve verse labels as provided by source; ranges are kept as strings.
                chapters[current_chapter].append({"verse": current_verse, "text": text})
        verse_parts = []

    for raw in path.read_text(encoding="utf-8-sig", errors="replace").splitlines():
        line = raw.strip()
        if not line:
            continue
        m = re.match(r"\\id\s+([A-Z0-9]{3})", line)
        if m:
            book_id = m.group(1)
            continue
        m = re.match(r"\\c\s+(\d+)", line)
        if m:
            flush_verse()
            current_chapter = int(m.group(1))
            chapters.setdefault(current_chapter, [])
            current_verse = None
            continue
        m = re.match(r"\\v\s+(\d+(?:-\d+)?[a-z]?)\s*(.*)", line)
        if m:
            flush_verse()
            current_verse = m.group(1)
            verse_parts = [m.group(2)]
            continue
        if current_verse is not None:
            # Continuation lines and paragraph markers belong to the current verse.
            verse_parts.append(line)
    flush_verse()
    return book_id, chapters

def discover_files(folder: Path):
    candidates = list(folder.rglob("*.usfm")) + list(folder.rglob("*.USFM"))
    return sorted(set(candidates))

def extract_zip(zip_path: Path, target: Path):
    target.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path) as z:
        z.extractall(target)

def main():
    ap = argparse.ArgumentParser()
    source = ap.add_mutually_exclusive_group(required=True)
    source.add_argument("--input", type=Path, help="Carpeta con archivos .usfm")
    source.add_argument("--zip", type=Path, help="ZIP de USFM ya descargado")
    source.add_argument("--download", action="store_true", help="Descarga USFM desde eBible.org")
    ap.add_argument("--output", type=Path, required=True)
    ap.add_argument("--allow-incomplete", action="store_true", help="Genera salida aunque falten libros/capítulos")
    args = ap.parse_args()

    work = args.output.parent / "_usfm_source"
    if args.download:
        work.mkdir(parents=True, exist_ok=True)
        archive = work / "spaRV1909_usfm.zip"
        print(f"Descargando {SOURCE_URL}")
        urllib.request.urlretrieve(SOURCE_URL, archive)
        extract_zip(archive, work / "extracted")
        input_dir = work / "extracted"
    elif args.zip:
        extract_zip(args.zip, work / "extracted")
        input_dir = work / "extracted"
    else:
        input_dir = args.input

    paths = discover_files(input_dir)
    if not paths:
        raise SystemExit("No se encontraron archivos .usfm. Revisá el ZIP o la carpeta de entrada.")

    parsed = {}
    for path in paths:
        bid, chapters = parse_usfm(path)
        if bid in BOOK_MAP:
            if bid in parsed:
                raise SystemExit(f"Libro duplicado en la fuente: {bid}")
            parsed[bid] = chapters

    errors = []
    for bid, name, expected_chapters in BOOKS:
        if bid not in parsed:
            errors.append(f"Falta libro {bid} ({name})")
            continue
        got = sorted(parsed[bid])
        if len(got) != expected_chapters:
            errors.append(f"{bid}: se esperaban {expected_chapters} capítulos, se encontraron {len(got)}")
        for n in range(1, expected_chapters + 1):
            if n not in parsed[bid]:
                errors.append(f"{bid}: falta capítulo {n}")
        for chapter, verses in parsed[bid].items():
            if not verses:
                errors.append(f"{bid} {chapter}: capítulo sin versículos")

    if errors and not args.allow_incomplete:
        print("VALIDACIÓN FALLIDA:")
        print("\n".join(" - " + e for e in errors))
        raise SystemExit(2)

    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "books").mkdir(exist_ok=True)
    total_verses = 0
    book_manifest = []
    for order, (bid, name, expected_chapters) in enumerate(BOOKS, 1):
        chapters = parsed.get(bid, {})
        book_dir = args.output / "books" / bid
        book_dir.mkdir(parents=True, exist_ok=True)
        chapter_rows = []
        for chapter_num, verses in sorted(chapters.items()):
            payload = {
                "translation": "RV1909",
                "bookId": bid,
                "bookName": name,
                "chapter": chapter_num,
                "verses": verses
            }
            out = book_dir / f"{chapter_num:03d}.json"
            out.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            digest = hashlib.sha256(out.read_bytes()).hexdigest()
            chapter_rows.append({"chapter": chapter_num, "verses": len(verses), "file": f"books/{bid}/{chapter_num:03d}.json", "sha256": digest})
            total_verses += len(verses)
        book_manifest.append({
            "id": bid, "name": name, "order": order,
            "testament": "OT" if order <= 39 else "NT",
            "expectedChapters": expected_chapters,
            "availableChapters": len(chapters),
            "chapters": chapter_rows
        })

    manifest = {
        "packageId": "bible.es.rv1909",
        "version": "1.0.0",
        "language": "es",
        "translation": "Reina-Valera 1909",
        "abbreviation": "RV1909",
        "license": {"label": "Public Domain", "url": "https://ebible.org/spaRV1909/copr.htm"},
        "source": {"provider": "eBible.org", "url": SOURCE_URL, "sourceFormat": "USFM"},
        "counts": {"books": len(parsed), "chapters": sum(len(x) for x in parsed.values()), "verses": total_verses},
        "validation": {"passed": not errors, "errors": errors},
        "books": book_manifest
    }
    (args.output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    (args.output / "ATTRIBUTION.txt").write_text(
        "Santa Biblia — Reina Valera 1909 (RV1909)\\n"
        "Fuente: eBible.org — https://ebible.org/Bible/details.php?id=spaRV1909\\n"
        "Declaración de derechos: Dominio Público — https://ebible.org/spaRV1909/copr.htm\\n"
        "Importación: USFM convertido a JSON por Lumen. El texto no se ha modernizado ni corregido.\\n",
        encoding="utf-8"
    )
    print(json.dumps({"output": str(args.output), "books": len(parsed), "chapters": manifest["counts"]["chapters"], "verses": total_verses, "validationErrors": len(errors)}, ensure_ascii=False, indent=2))
    if errors:
        print("Advertencia: salida incompleta; revisar manifest.json")

if __name__ == "__main__":
    main()
