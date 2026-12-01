// Función de Vercel: firma las subidas directas del navegador a Vercel Blob.
// Solo firma si el cliente envía la contraseña correcta (variable UPLOAD_PASSWORD).
import { handleUpload } from '@vercel/blob/client'
import { createHash, timingSafeEqual } from 'node:crypto'

const digest = (s) => createHash('sha256').update(String(s ?? '')).digest()

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Petición no válida' }, { status: 400 })
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const expected = process.env.UPLOAD_PASSWORD
        if (!expected || !timingSafeEqual(digest(clientPayload), digest(expected))) {
          throw new Error('Contraseña de subida incorrecta')
        }
        if (!pathname.startsWith('calendario/')) throw new Error('Ruta no permitida')
        return {
          allowedContentTypes: ['image/*', 'video/*', 'audio/*'],
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true,
        }
      },
    })
    return Response.json(result)
  } catch (err) {
    const status = /Contraseña/.test(err.message) ? 401 : 400
    return Response.json({ error: err.message }, { status })
  }
}
