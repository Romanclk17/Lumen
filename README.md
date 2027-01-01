# Lumen PWA — prototipo 0.1

Lumen es una PWA experimental, abierta y modular para lectura, reflexión y estudio bíblico.

## Qué incluye esta demo

- Interfaz adaptable a móvil y escritorio.
- Navegación inferior: Inicio, Biblia, Estudio y Biblioteca.
- Selector con los 66 libros (índice de navegación).
- Reina-Valera 1909 completa (66 libros), en un JSON por libro dentro de `data/rv1909/`.
- Lectura en voz alta con SpeechSynthesis del dispositivo.
- Devocional de ejemplo.
- Búsqueda por palabra completa (sin distinguir tildes) o referencia en toda la Biblia.
- Descarga opcional de la Biblia para leer sin conexión.
- Guardado local de pasajes y progreso.
- Tema oscuro.
- Service Worker para cachear el shell y abrir la app sin conexión después de la primera visita.

## Lo que todavía NO incluye

- Los 365 devocionales definitivos.
- Comentarios, concordancia exhaustiva ni diccionario Vine.
- Sincronización entre dispositivos o cuentas.
- Paquetes de contenido descargables con gestor de almacenamiento.
- Auditoría completa de accesibilidad y pruebas en navegadores/dispositivos reales.

## Ejecutar localmente

Los Service Workers requieren `localhost` o HTTPS. No abras `index.html` directamente con `file://`.

Con Python instalado:

```bash
python -m http.server 8080
```

Luego abrí `http://localhost:8080` en el navegador.

## Estructura

```text
lumen-pwa-prototype/
├── index.html
├── styles.css
├── app.js
├── sw.js
├── manifest.webmanifest
├── assets/
│   └── icon.svg
└── data/
    └── README-data.md
```

## Arquitectura técnica acordada

- Aplicación: HTML/CSS/JavaScript modular como base liviana.
- Estrategia híbrida: añadir TypeScript o framework solo donde aporte valor.
- Offline: Service Worker + Cache Storage para el shell; IndexedDB para paquetes bíblicos, índices y datos personales.
- Datos: paquetes independientes versionados, con manifiestos y licencias.
- Búsqueda: índice local; evaluar SQLite/WASM solo si el tamaño y rendimiento lo justifican.
- Publicación: GitHub para código y datos abiertos; GitHub Pages puede alojar la PWA estática.

## Licencias y fuentes

La ficha de eBible.org identifica Reina-Valera 1909 como dominio público:
https://ebible.org/spaRV1909/copyright.htm

La ficha de descarga y formatos:
https://ebible.org/Bible/details.php?id=spaRV1909

La fuente se debe volver a verificar y documentar al preparar el paquete completo. No asumir que todos los comentarios, diccionarios, audios o traducciones de terceros son reutilizables por el solo hecho de estar disponibles gratuitamente.

## Próximos hitos

1. Resúmenes editoriales de los 66 libros.
2. Gestor de paquetes offline (descargar, actualizar, borrar y mostrar tamaño).
3. Devocionales originales, con calendario 365 días.
4. Comentarios y léxicos con licencias compatibles.
5. Índice de concordancia y referencias cruzadas.

## Portadas

Las imágenes de la pantalla principal están en `assets/portadas/` (ver su `LEEME.md`).
