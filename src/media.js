// Fotos, vídeos y audios elegidos desde el ordenador.
// Se guardan en IndexedDB del navegador y el calendario solo guarda una referencia "idb:<id>".
import { useEffect, useState } from 'react'

const DB = 'abre-diciembre-media'
const STORE = 'files'
let dbPromise

function db() {
  return (dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}

async function run(mode, fn) {
  const d = await db()
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(req?.result)
    t.onerror = () => reject(t.error)
  })
}

const randomId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)

export const isLocal = (s) => typeof s === 'string' && s.startsWith('idb:')

export async function putBlob(blob) {
  const id = randomId()
  await run('readwrite', (s) => s.put(blob, id))
  return `idb:${id}`
}

export const getBlob = (ref) => run('readonly', (s) => s.get(ref.slice(4)))

// Reduce las fotos grandes (máx. 1600 px, JPEG) para no llenar el navegador.
async function shrinkImage(file, max = 1600, quality = 0.85) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file // gif, vídeo, audio: tal cual
  const bmp = await createImageBitmap(file)
  const r = Math.min(1, max / Math.max(bmp.width, bmp.height))
  if (r === 1 && file.size < 1.5e6) return file
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * r)
  canvas.height = Math.round(bmp.height * r)
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close?.()
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
}

export async function saveFile(file) {
  return putBlob(await shrinkImage(file))
}

/* ---------- Mostrar ---------- */

const urlCache = new Map()

export async function resolveUrl(ref) {
  if (!isLocal(ref)) return ref || null
  if (urlCache.has(ref)) return urlCache.get(ref)
  const blob = await getBlob(ref).catch(() => null)
  const url = blob ? URL.createObjectURL(blob) : null
  urlCache.set(ref, url)
  return url
}

// Devuelve una URL mostrable: la propia URL externa, o un blob: para los archivos locales.
// `undefined` = cargando, `null` = no disponible.
export function useMediaUrl(ref) {
  const [url, setUrl] = useState(() => (isLocal(ref) ? urlCache.get(ref) : ref || null))
  useEffect(() => {
    let alive = true
    resolveUrl(ref).then((u) => alive && setUrl(u))
    return () => {
      alive = false
    }
  }, [ref])
  return url
}

/* ---------- Copias de seguridad (fotos incrustadas como data: URL) ---------- */

const blobToDataUrl = (b) =>
  new Promise((resolve) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.readAsDataURL(b)
  })

async function mapStrings(value, fn) {
  if (typeof value === 'string') return fn(value)
  if (Array.isArray(value)) return Promise.all(value.map((v) => mapStrings(v, fn)))
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = await mapStrings(v, fn)
    return out
  }
  return value
}

// idb:… -> data:…  (para exportar)
export const embedMedia = (cal) =>
  mapStrings(cal, async (s) => {
    if (!isLocal(s)) return s
    const b = await getBlob(s).catch(() => null)
    return b ? blobToDataUrl(b) : ''
  })

// data:… -> idb:…  (al importar)
export const storeEmbedded = (cal) =>
  mapStrings(cal, async (s) => (s.startsWith('data:') ? putBlob(await (await fetch(s)).blob()) : s))

export const countLocalMedia = (cal) => (JSON.stringify(cal).match(/"idb:/g) || []).length
