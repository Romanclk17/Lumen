# Lumen — Importador RV1909 (fase 1)

Este paquete prepara el proceso reproducible para convertir la fuente USFM de Reina-Valera 1909 a JSON ligero por libro y capítulo.

## Fuente oficial de datos

eBible.org identifica la RV1909 como dominio público y ofrece archivos fuente USFM/USFX:
- Ficha: https://ebible.org/Bible/details.php?id=spaRV1909
- USFM ZIP: https://ebible.org/Scriptures/spaRV1909_usfm.zip
- Declaración de derechos: https://ebible.org/spaRV1909/copr.htm

La fuente no se ha incluido en este ZIP. El entorno de creación no pudo descargarla por una limitación de conexión de red. El script permite descargarla desde una máquina con conexión o importar un ZIP descargado manualmente.

## Requisitos

Python 3.9 o superior. No requiere paquetes externos.

## Uso

Descarga automática:
```bash
python tools/import_usfm.py --download --output build/rv1909
```

O descarga el ZIP desde el enlace de eBible.org y ejecutá:
```bash
python tools/import_usfm.py --zip spaRV1909_usfm.zip --output build/rv1909
```

También admite una carpeta ya descomprimida:
```bash
python tools/import_usfm.py --input ./fuente_usfm --output build/rv1909
```

La validación es estricta por defecto: comprueba los 66 libros y el número esperado de capítulos. Para inspeccionar una fuente parcial:
```bash
python tools/import_usfm.py --zip spaRV1909_usfm.zip --output build/rv1909 --allow-incomplete
```

## Salida

```text
build/rv1909/
├── manifest.json
├── ATTRIBUTION.txt
└── books/
    ├── GEN/
    │   ├── 001.json
    │   ├── 002.json
    │   └── ...
    ├── EXO/
    └── ...
```

Cada capítulo queda como JSON compacto con referencias y texto de versículos. El manifiesto registra procedencia, licencia, conteos, SHA-256 por capítulo y resultado de validación.

## Pruebas

```bash
python -m unittest discover -s tests -v
```

## Nota de calidad

El parser cubre marcadores USFM habituales, conserva los identificadores de versículo y elimina bloques de notas al pie/referencias cruzadas. Antes de publicar el paquete completo, hay que revisar los informes de validación y hacer comparación textual por muestreo contra la fuente. El importador no debe considerarse una edición crítica ni una corrección del texto.
