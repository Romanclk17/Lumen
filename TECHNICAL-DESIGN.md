# Diseño técnico inicial — Lumen

## Principios
1. Offline-first: lectura básica disponible tras la instalación y descarga del paquete elegido.
2. Datos separados del frontend: la app no se recompila para actualizar contenidos.
3. Paquetes con licencia y procedencia explícitas.
4. Descarga progresiva: no descargar todos los módulos por defecto.
5. Ligereza: HTML/CSS/JS nativo al inicio; dependencias solo con justificación.
6. Privacidad: notas y progreso locales por defecto.

## Componentes
- App shell: HTML/CSS/JS.
- Service Worker: caché de shell, estrategia stale-while-revalidate para metadatos no críticos y cache-first para assets versionados.
- IndexedDB: libros/capítulos descargados, índice de búsqueda, notas, marcadores y progreso.
- Cache Storage: archivos estáticos y paquetes comprimidos.
- Content manifest: lista de paquetes, versiones, hashes, licencias y tamaños.
- Import pipeline: fuente USFM/USX → validación → normalización → JSON por libro/capítulo → compresión → manifiesto.

## Esquema de contenido sugerido
```json
{
  "packageId": "bible.es.rv1909",
  "version": "1.0.0",
  "language": "es",
  "translation": "RV1909",
  "license": {
    "label": "Public Domain",
    "url": "https://ebible.org/spaRV1909/copyright.htm"
  },
  "source": {
    "provider": "eBible.org",
    "url": "https://ebible.org/Bible/details.php?id=spaRV1909"
  },
  "books": ["GEN", "EXO", "LEV"]
}
```

## Modelo mínimo
- books(id, name, testament, order, chapter_count)
- chapters(book_id, chapter_number, verse_count, package_id)
- verses(book_id, chapter_number, verse_number, text, translation_id)
- summaries(book_id, overview, context, themes, outline, key_passages)
- devotionals(day_of_year, title, passage_refs, reflection, application, question, prayer)
- commentary(id, passage_start, passage_end, body, author, source, license)
- lexicon(id, language, lemma, transliteration, definition, source, license)
- concordance(term, lemma_id, book_id, chapter, verse, token_position)
- bookmarks(id, reference, created_at)
- notes(id, reference, body, updated_at)
- reading_progress(book_id, chapter, completed_at)

## Estrategia offline
- Primera visita: cachear app shell.
- Instalación/primera configuración: ofrecer paquete base de la RV1909.
- Descarga por libro/capítulo: guardar contenido y marcar estado en IndexedDB.
- Inicio offline: mostrar solo contenido descargado, con etiquetas claras.
- Actualización: comparar versión/hash del manifiesto; descargar cambios sin borrar notas.
- Gestión: mostrar almacenamiento estimado y permitir borrar paquetes, nunca notas sin confirmación.

## Decisión de almacenamiento
No meter una base SQLite monolítica dentro de la app al comienzo. Probar primero IndexedDB con índices por referencia, palabra normalizada y lema. Medir tiempos con teléfonos de gama baja; si el índice completo crece demasiado, evaluar SQLite WASM o índices por paquete.

## Riesgos y controles
- Licencias: registrar licencia y atribución por paquete, no por repositorio entero.
- Calidad del texto: validación automática de canon, capítulos, versículos y hashes.
- Audio: SpeechSynthesis depende de las voces del dispositivo; no prometer una voz concreta.
- Offline: Service Worker requiere HTTPS o localhost.
- Accesibilidad: contraste, tamaños ajustables, foco visible, navegación por teclado y etiquetas semánticas.
