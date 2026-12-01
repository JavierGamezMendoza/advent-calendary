# Abre Diciembre · Calendario de adviento

App en React + Vite para configurar calendarios de adviento digitales para tu pareja.

## Funciones

- Lista de calendarios: crear, editar, duplicar, borrar, exportar e importar copias (con las fotos incluidas).
- 24 puertas con colores, estampados y números distintos (aleatorios o elegidos a mano). Cada puerta se abre a partir de su día de diciembre.
- Cada día admite varios bloques, que se pueden reordenar arrastrando:
  texto, carta, foto con pie, galería carrusel, antes/después, GIF, vídeo, audio, YouTube, TikTok,
  Spotify, Apple Music, vale canjeable, quiz de pareja, puzle con foto, mapa de lugares,
  motivos por los que te quiero, sobres «Ábrelo cuando…», cuenta atrás y enlace con tarjeta.
- Las fotos y vídeos se eligen desde el ordenador y se guardan en el navegador (IndexedDB).
- El calendario se comparte con un enlace que lleva el contenido comprimido dentro.

> Los archivos subidos desde el ordenador no viajan dentro del enlace: solo se ven en el navegador donde se crearon.

## Uso

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # genera dist/
```
