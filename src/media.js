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
export const isCloud = (s) => typeof s === 'string' && /\.blob\.vercel-storage\.com\//.test(s)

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

/* ---------- Nube (Vercel Blob) ---------- */

const PW_KEY = 'abre-diciembre:upload-password'
const getPassword = () => {
  try {
    return localStorage.getItem(PW_KEY) || ''
  } catch {
    return ''
  }
}
const setPassword = (p) => {
  try {
    if (p) localStorage.setItem(PW_KEY, p)
    else localStorage.removeItem(PW_KEY)
  } catch {
    /* sin almacenamiento */
  }
}

export const forgetUploadPassword = () => setPassword('')

// Sube un archivo a Vercel Blob y devuelve su URL pública (https://…).
export async function uploadToCloud(blob, onProgress) {
  let pw = getPassword()
  if (!pw) {
    pw = prompt('Contraseña de subida de fotos:') || ''
    if (!pw) throw new Error('Subida cancelada')
    setPassword(pw) // para que las subidas en paralelo no la vuelvan a pedir
  }
  const ext = ((blob.type || '').split('/')[1] || 'bin').replace('jpeg', 'jpg').replace(/[^a-z0-9]/gi, '')
  const { upload } = await import('@vercel/blob/client')
  try {
    const res = await upload(`calendario/${randomId()}.${ext}`, blob, {
      access: 'public',
      handleUploadUrl: '/api/upload',
      clientPayload: pw,
      contentType: blob.type || undefined,
      multipart: blob.size > 20e6,
      onUploadProgress: onProgress ? (p) => onProgress(p.percentage) : undefined,
    })
    setPassword(pw)
    return res.url
  } catch (err) {
    // Si el servidor rechaza la contraseña, se olvida para pedirla de nuevo la próxima vez
    setPassword('')
    throw new Error(`No se pudo subir a la nube (${err.message}). Revisa la contraseña de subida.`)
  }
}

// Archivo elegido en el editor: se reduce, se sube a la nube y, si falla,
// se ofrece guardarlo solo en este navegador.
export async function saveFile(file, onProgress) {
  const blob = await shrinkImage(file)
  try {
    return await uploadToCloud(blob, onProgress)
  } catch (err) {
    if (confirm(`${err.message}\n\n¿Guardarlo solo en este navegador? (no se verá desde el enlace)`)) {
      return putBlob(blob)
    }
    throw err
  }
}

// Sube a la nube todos los archivos locales (idb:…) de un calendario.
export async function moveLocalToCloud(cal, onStep) {
  let done = 0
  return mapStrings(cal, async (s) => {
    if (!isLocal(s)) return s
    const b = await getBlob(s).catch(() => null)
    if (!b) return s
    const url = await uploadToCloud(b)
    onStep?.(++done)
    return url
  })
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

// data:… -> URL en la nube (o idb:… si la nube no está disponible)  (al importar)
export const storeEmbedded = (cal) => {
  let cloud = true // al primer fallo deja de intentarlo y guarda el resto en local
  return mapStrings(cal, async (s) => {
    if (!s.startsWith('data:')) return s
    const blob = await (await fetch(s)).blob()
    if (cloud) {
      try {
        return await uploadToCloud(blob)
      } catch {
        cloud = false
      }
    }
    return putBlob(blob)
  })
}

export const countLocalMedia = (cal) => (JSON.stringify(cal).match(/"idb:/g) || []).length
