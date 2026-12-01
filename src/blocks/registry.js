import { newId } from '../lib.js'

// Definición de todos los tipos de bloque: nombre, icono y campos del editor.
// Tipos de campo: text, textarea, url, date, datetime-local, select, list (con `item`).

export const BLOCKS = {
  text: {
    label: 'Texto',
    icon: '📝',
    fields: [{ k: 'text', t: 'textarea', l: 'Mensaje' }],
  },
  letter: {
    label: 'Carta',
    icon: '💌',
    fields: [
      { k: 'greeting', t: 'text', l: 'Encabezado', ph: 'Querida Laura,' },
      { k: 'text', t: 'textarea', l: 'Carta', rows: 8 },
      { k: 'signature', t: 'text', l: 'Firma', ph: 'Te quiere, Javi' },
    ],
  },
  photo: {
    label: 'Foto con pie',
    icon: '🖼️',
    fields: [
      { k: 'url', t: 'url', l: 'Imagen', m: 'img' },
      { k: 'caption', t: 'text', l: 'Pie de foto' },
    ],
  },
  gallery: {
    label: 'Galería carrusel',
    icon: '🎞️',
    fields: [
      {
        k: 'images',
        t: 'list',
        l: 'Fotos',
        add: 'Añadir foto',
        item: [
          { k: 'url', t: 'url', l: 'Imagen', m: 'img' },
          { k: 'caption', t: 'text', l: 'Pie' },
        ],
      },
    ],
  },
  beforeafter: {
    label: 'Antes y después',
    icon: '↔️',
    fields: [
      { k: 'before', t: 'url', l: 'Foto "antes"', m: 'img' },
      { k: 'beforeCaption', t: 'text', l: 'Pie "antes"' },
      { k: 'after', t: 'url', l: 'Foto "después"', m: 'img' },
      { k: 'afterCaption', t: 'text', l: 'Pie "después"' },
    ],
  },
  gif: {
    label: 'GIF',
    icon: '🌀',
    fields: [
      { k: 'url', t: 'url', l: 'URL del GIF o página de Giphy', m: 'img' },
      { k: 'caption', t: 'text', l: 'Pie (opcional)' },
    ],
  },
  video: {
    label: 'Vídeo',
    icon: '🎬',
    fields: [
      { k: 'url', t: 'url', l: 'Vídeo', m: 'video' },
      { k: 'caption', t: 'text', l: 'Pie (opcional)' },
    ],
  },
  audio: {
    label: 'Audio',
    icon: '🎙️',
    fields: [
      { k: 'url', t: 'url', l: 'Audio', m: 'audio' },
      { k: 'title', t: 'text', l: 'Título' },
    ],
  },
  youtube: {
    label: 'YouTube',
    icon: '▶️',
    fields: [{ k: 'url', t: 'url', l: 'Enlace de YouTube', help: 'Vale vídeo normal, youtu.be o Shorts' }],
  },
  tiktok: {
    label: 'TikTok',
    icon: '🎵',
    fields: [
      {
        k: 'url',
        t: 'url',
        l: 'Enlace de TikTok',
        help: 'Usa el enlace completo (tiktok.com/@usuario/video/123…), no el corto vm.tiktok.com',
      },
    ],
  },
  spotify: {
    label: 'Spotify',
    icon: '🟢',
    fields: [{ k: 'url', t: 'url', l: 'Enlace de Spotify', help: 'Canción, álbum, lista o podcast' }],
  },
  applemusic: {
    label: 'Apple Music',
    icon: '🍎',
    fields: [{ k: 'url', t: 'url', l: 'Enlace de Apple Music', help: 'Canción, álbum o playlist' }],
  },
  coupon: {
    label: 'Vale canjeable',
    icon: '🎟️',
    fields: [
      { k: 'title', t: 'text', l: 'Vale por…', ph: 'Una cena romántica' },
      { k: 'description', t: 'textarea', l: 'Condiciones / detalles', rows: 2 },
      { k: 'expires', t: 'date', l: 'Válido hasta (opcional)' },
      {
        k: 'whatsapp',
        t: 'text',
        l: 'Tu WhatsApp (opcional)',
        ph: '34600111222',
        help: 'Si lo pones, al canjear se te enviará un WhatsApp',
      },
    ],
  },
  quiz: {
    label: 'Quiz de pareja',
    icon: '❓',
    fields: [
      { k: 'title', t: 'text', l: 'Título', ph: '¿Cuánto me conoces?' },
      {
        k: 'questions',
        t: 'list',
        l: 'Preguntas',
        add: 'Añadir pregunta',
        item: [
          { k: 'q', t: 'text', l: 'Pregunta' },
          {
            k: 'options',
            t: 'textarea',
            l: 'Respuestas (una por línea, marca la correcta con *)',
            rows: 4,
            ph: 'París\n*Roma\nLisboa',
          },
          { k: 'note', t: 'text', l: 'Comentario tras responder (opcional)' },
        ],
      },
      { k: 'final', t: 'textarea', l: 'Mensaje final', rows: 2 },
    ],
  },
  puzzle: {
    label: 'Puzle con foto',
    icon: '🧩',
    fields: [
      { k: 'url', t: 'url', l: 'Foto', m: 'img', help: 'Mejor una foto cuadrada' },
      {
        k: 'size',
        t: 'select',
        l: 'Dificultad',
        options: [
          ['3', 'Fácil (3×3)'],
          ['4', 'Media (4×4)'],
          ['5', 'Difícil (5×5)'],
        ],
      },
      { k: 'message', t: 'textarea', l: 'Mensaje al completarlo', rows: 2 },
    ],
  },
  map: {
    label: 'Mapa de lugares',
    icon: '🗺️',
    fields: [
      { k: 'title', t: 'text', l: 'Título', ph: 'Nuestros sitios' },
      {
        k: 'places',
        t: 'list',
        l: 'Lugares',
        add: 'Añadir lugar',
        geocode: true,
        item: [
          { k: 'name', t: 'text', l: 'Lugar' },
          { k: 'lat', t: 'text', l: 'Latitud' },
          { k: 'lng', t: 'text', l: 'Longitud' },
          { k: 'date', t: 'text', l: 'Cuándo', ph: 'Verano 2023' },
          { k: 'note', t: 'text', l: 'Recuerdo' },
        ],
      },
    ],
  },
  reasons: {
    label: 'Motivos por los que te quiero',
    icon: '💕',
    fields: [
      { k: 'title', t: 'text', l: 'Título', ph: 'Motivos por los que te quiero' },
      { k: 'items', t: 'textarea', l: 'Motivos (uno por línea)', rows: 8 },
    ],
  },
  envelopes: {
    label: 'Sobres "Ábrelo cuando…"',
    icon: '✉️',
    fields: [
      {
        k: 'items',
        t: 'list',
        l: 'Sobres',
        add: 'Añadir sobre',
        item: [
          { k: 'when', t: 'text', l: 'Ábrelo cuando…', ph: 'te sientas triste' },
          { k: 'message', t: 'textarea', l: 'Mensaje', rows: 3 },
        ],
      },
    ],
  },
  countdown: {
    label: 'Cuenta atrás',
    icon: '⏳',
    fields: [
      { k: 'title', t: 'text', l: 'Título', ph: 'Para nuestro viaje' },
      { k: 'target', t: 'datetime-local', l: 'Fecha y hora' },
      { k: 'done', t: 'textarea', l: 'Mensaje cuando llegue', rows: 2 },
    ],
  },
  link: {
    label: 'Enlace con tarjeta',
    icon: '🔗',
    fields: [
      { k: 'url', t: 'url', l: 'URL' },
      { k: 'title', t: 'text', l: 'Título' },
      { k: 'description', t: 'text', l: 'Descripción' },
      { k: 'image', t: 'url', l: 'Imagen (opcional)', m: 'img' },
    ],
  },
}

export function newBlock(type) {
  const b = { type, id: newId() }
  for (const f of BLOCKS[type].fields) {
    if (f.t === 'list') b[f.k] = [{ id: newId() }]
    else if (f.t === 'select') b[f.k] = f.options[0][0]
    else b[f.k] = ''
  }
  return b
}
