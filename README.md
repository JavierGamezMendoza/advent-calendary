# Abre Diciembre · Calendario de adviento

App en React + Vite para configurar calendarios de adviento digitales para tu pareja.

## Funciones

- Lista de calendarios: crear, editar, duplicar, borrar, exportar e importar copias (con las fotos incluidas).
- 24 puertas con colores, estampados y números distintos (aleatorios o elegidos a mano). Cada puerta se abre a partir de su día de diciembre.
- Cada día admite varios bloques, que se pueden reordenar arrastrando:
  texto, carta, foto con pie, galería carrusel, antes/después, GIF, vídeo, audio, YouTube, TikTok,
  Spotify, Apple Music, vale canjeable, quiz de pareja, puzle con foto, mapa de lugares,
  motivos por los que te quiero, sobres «Ábrelo cuando…», cuenta atrás y enlace con tarjeta.
- Las fotos, vídeos y audios se eligen desde el ordenador y se suben a **Vercel Blob**
  (si la nube falla, se guardan en el navegador y se pueden subir después).
- El calendario se comparte con un enlace que lleva el contenido comprimido dentro; las fotos van como URLs públicas.

## Despliegue

Producción: https://advent-calendary.vercel.app. Cada push a `main` se despliega automáticamente en Vercel.

- `api/upload.js`: función que firma las subidas directas a Blob. Solo lo hace con la contraseña correcta.
- Variables de entorno en Vercel: `BLOB_READ_WRITE_TOKEN` (la crea el Blob store) y `UPLOAD_PASSWORD`.

## Uso en local

```bash
npm install
npm run dev     # http://localhost:5173  (/api se redirige a producción)
npm run build   # genera dist/
```
