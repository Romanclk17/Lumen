# Paquetes de datos de Lumen

Los datos se distribuyen separados del código de interfaz. Cada paquete debe incluir:

- `manifest.json`: identificador, versión, idioma, tamaño estimado y licencia.
- `source.json`: procedencia, autor/editor, URL y fecha de descarga.
- `license.txt`: texto de licencia o declaración de dominio público.
- Datos estructurados en JSON, USFM, USX o SQLite según el módulo.

## RV1909

Fuente inicial sugerida: eBible.org, ficha `spaRV1909`.
La ficha identifica la traducción como dominio público y ofrece fuentes USFM/USFX, HTML, EPUB y texto por capítulos:
https://ebible.org/Bible/details.php?id=spaRV1909

Antes de publicar el paquete:
1. Descargar el archivo fuente desde el proveedor.
2. Conservar la atribución y metadatos de origen.
3. Validar que estén presentes los 66 libros y el total esperado de capítulos/versículos.
4. Comparar una muestra contra la fuente original.
5. Registrar hash SHA-256 y fecha de importación.
6. Mantener el texto fuente y el proceso de conversión reproducibles.

La demo incluye únicamente unos pocos versículos de muestra; no contiene la Biblia completa.
