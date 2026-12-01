// Utilidades: modelo del calendario, codificación en la URL, fechas y almacenamiento local.

export const DAYS = 24

export const THEMES = {
  rojo: { name: 'Rojo navidad', accent: '#c0392b', soft: '#fbe9e7' },
  verde: { name: 'Verde abeto', accent: '#2e7d4f', soft: '#e6f4ec' },
  azul: { name: 'Azul noche', accent: '#2f4b8a', soft: '#e8edf8' },
  oro: { name: 'Dorado', accent: '#b07d1a', soft: '#fbf3df' },
  rosa: { name: 'Rosa', accent: '#c2406f', soft: '#fbe8ef' },
}

const EMOJIS = ['🎁', '❤️', '⭐', '🍪', '☕', '🎄', '❄️', '🕯️', '💌', '🍫', '🎶', '✨']

export const newId = () => Math.random().toString(36).slice(2, 10)

export function emptyCalendar() {
  return {
    id: newId(),
    from: '',
    to: '',
    title: 'Nuestro diciembre',
    theme: 'rojo',
    year: new Date().getFullYear(),
    days: randomizeDays(
      Array.from({ length: DAYS }, (_, i) => ({
        emoji: EMOJIS[i % EMOJIS.length],
        title: '',
        blocks: [],
      })),
    ),
  }
}

// Da un `id` estable a cada bloque y a cada elemento de sus listas (necesario para arrastrar).
function withIds(block) {
  const out = { ...block, id: block.id || newId() }
  for (const [k, v] of Object.entries(out)) {
    if (Array.isArray(v)) out[k] = v.map((it) => (it && typeof it === 'object' && !it.id ? { ...it, id: newId() } : it))
  }
  return out
}

// Convierte calendarios del formato antiguo (text/image/link por día) a bloques y asegura los ids.
export function normalizeCalendar(cal) {
  return {
    ...cal,
    id: cal.id || newId(),
    days: cal.days.map((d) => {
      let blocks = d.blocks
      if (!Array.isArray(blocks)) {
        blocks = []
        if (d.image) blocks.push({ type: 'photo', url: d.image, caption: '' })
        if (d.text) blocks.push({ type: 'text', text: d.text })
        if (d.link) blocks.push({ type: 'link', url: d.link })
        d = { emoji: d.emoji || '🎁', title: '' }
      }
      return { ...d, blocks: blocks.map(withIds) }
    }),
  }
}

/* ---------- Codificación en la URL (JSON comprimido + base64url) ---------- */

const toB64 = (bytes) => {
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64 = (str) =>
  Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

async function pipe(bytes, transform) {
  const stream = new Blob([bytes]).stream().pipeThrough(transform)
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

export async function encodeCalendar(cal) {
  // eslint-disable-next-line no-unused-vars
  const { updatedAt, ...shared } = cal
  const json = new TextEncoder().encode(JSON.stringify(shared))
  return 'z' + toB64(await pipe(json, new CompressionStream('deflate-raw')))
}

export async function decodeCalendar(str) {
  try {
    let bytes
    if (str.startsWith('z')) bytes = await pipe(fromB64(str.slice(1)), new DecompressionStream('deflate-raw'))
    else bytes = fromB64(str) // formato antiguo sin comprimir
    const cal = JSON.parse(new TextDecoder().decode(bytes))
    if (!Array.isArray(cal.days)) return null
    return normalizeCalendar(cal)
  } catch {
    return null
  }
}

export async function shareUrl(cal) {
  const base = window.location.href.split('#')[0]
  return `${base}#/ver/${await encodeCalendar(cal)}`
}

/* ---------- Fechas ---------- */

export function isUnlocked(day, year, now = new Date()) {
  return now >= new Date(year, 11, day) // 11 = diciembre
}

// Orden "desordenado" pero estable de las puertas, como en un calendario físico.
export function shuffledDays(seed = 7) {
  const arr = Array.from({ length: DAYS }, (_, i) => i + 1)
  let s = seed
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/* ---------- Almacenamiento local ---------- */

export function load(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* almacenamiento no disponible */
  }
}

const STORE = 'abre-diciembre:calendars'

export function listCalendars() {
  let all = load(STORE, null)
  if (!all) {
    // Migrar el borrador único de la versión anterior
    all = {}
    const draft = load('abre-diciembre:draft', null)
    if (draft) {
      const cal = normalizeCalendar(draft)
      all[cal.id] = { ...cal, updatedAt: Date.now() }
    }
    save(STORE, all)
  }
  // Quitar el calendario de prueba que usaba fotos del proyecto (public/fotos ya no existe):
  // ahora se carga con "Importar" y las fotos van en el navegador.
  if (all['noe-2026'] && JSON.stringify(all['noe-2026']).includes('"fotos/foto-')) {
    delete all['noe-2026']
    save(STORE, all)
  }
  return all
}

export function importCalendars(list) {
  const all = listCalendars()
  for (const cal of list) {
    if (!Array.isArray(cal?.days)) continue
    const c = normalizeCalendar(cal)
    all[c.id] = { ...c, updatedAt: Date.now() }
  }
  save(STORE, all)
}

/* ---------- Estilos de cada puerta ---------- */

export const DOOR_COLORS = {
  rojo: { name: 'Rojo', bg: '#c0392b', soft: '#fbe9e7' },
  verde: { name: 'Verde', bg: '#2e7d4f', soft: '#e6f4ec' },
  azul: { name: 'Azul noche', bg: '#2f4b8a', soft: '#e8edf8' },
  oro: { name: 'Dorado', bg: '#b07d1a', soft: '#fbf3df' },
  rosa: { name: 'Rosa', bg: '#c2406f', soft: '#fbe8ef' },
  granate: { name: 'Granate', bg: '#7b1e3a', soft: '#f6e6ec' },
  turquesa: { name: 'Turquesa', bg: '#1f7a7a', soft: '#e2f3f2' },
  morado: { name: 'Morado', bg: '#5b3f8c', soft: '#eee8f6' },
  crema: { name: 'Crema', bg: '#efdcb6', soft: '#fbf5e8', ink: '#6b3d1e' },
}

export const DOOR_PATTERNS = {
  liso: 'Liso con marco',
  rayas: 'Rayas',
  lunares: 'Lunares',
  cuadros: 'Cuadros',
  estrellas: 'Estrellas',
  copos: 'Copos de nieve',
  lazo: 'Lazo de regalo',
  zigzag: 'Zigzag',
}

export const NUM_STYLES = { serif: 'Clásico', badge: 'Círculo', script: 'A mano' }

// Estilo de la puerta: el elegido en el editor o uno automático distinto para cada día.
export function doorStyle(day, d = {}) {
  const colors = Object.keys(DOOR_COLORS)
  const patterns = Object.keys(DOOR_PATTERNS)
  const nums = Object.keys(NUM_STYLES)
  const color = d.color && DOOR_COLORS[d.color] ? d.color : colors[(day * 4) % colors.length]
  const pattern = d.pattern && DOOR_PATTERNS[d.pattern] ? d.pattern : patterns[(day * 3 + 1) % patterns.length]
  const num = d.num && NUM_STYLES[d.num] ? d.num : nums[day % nums.length]
  const c = DOOR_COLORS[color]
  return {
    color,
    pattern,
    num,
    vars: {
      '--door': c.bg,
      '--door-soft': c.soft,
      '--door-ink': c.ink || '#fff',
      '--door-badge': c.ink || c.bg,
    },
  }
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

// Color, estampado y número al azar, evitando repetir el del día anterior.
export function randomStyle(prev = {}) {
  const colors = Object.keys(DOOR_COLORS).filter((c) => c !== prev.color)
  const patterns = Object.keys(DOOR_PATTERNS).filter((p) => p !== prev.pattern)
  return { color: pick(colors), pattern: pick(patterns), num: pick(Object.keys(NUM_STYLES)) }
}

export function randomizeDays(days) {
  let prev = {}
  return days.map((d) => {
    prev = randomStyle(prev)
    return { ...d, ...prev }
  })
}

// Puertas más anchas para que la cuadrícula parezca un calendario de verdad.
export const WIDE_DAYS = [3, 7, 10, 13, 15, 17, 19, 21, 6]

export function getCalendar(id) {
  const cal = listCalendars()[id]
  return cal ? normalizeCalendar(cal) : null
}

export function saveCalendar(cal) {
  const all = listCalendars()
  all[cal.id] = { ...cal, updatedAt: Date.now() }
  save(STORE, all)
}

export function deleteCalendar(id) {
  const all = listCalendars()
  delete all[id]
  save(STORE, all)
}
