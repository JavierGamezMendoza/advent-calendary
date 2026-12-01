import { useState } from 'react'
import {
  DAYS,
  THEMES,
  deleteCalendar,
  emptyCalendar,
  importCalendars,
  listCalendars,
  newId,
  saveCalendar,
  shareUrl,
} from '../lib.js'
import { embedMedia, storeEmbedded } from '../media.js'

export default function CalendarList() {
  const [cals, setCals] = useState(() => listCalendars())
  const [copied, setCopied] = useState(null)
  const [busy, setBusy] = useState('')
  const refresh = () => setCals(listCalendars())

  const create = () => {
    const cal = emptyCalendar()
    saveCalendar(cal)
    window.location.hash = `#/editar/${cal.id}`
  }
  const duplicate = (cal) => {
    saveCalendar({ ...structuredClone(cal), id: newId(), title: `${cal.title} (copia)` })
    refresh()
  }
  const remove = (cal) => {
    if (!confirm(`¿Borrar "${cal.title}"? No se puede deshacer.`)) return
    deleteCalendar(cal.id)
    refresh()
  }
  const copyLink = async (cal) => {
    await navigator.clipboard.writeText(await shareUrl(cal))
    setCopied(cal.id)
    setTimeout(() => setCopied(null), 2000)
  }

  const list = Object.values(cals).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))

  // La copia incluye las fotos subidas, incrustadas en el propio archivo.
  const exportAll = async () => {
    setBusy('Exportando…')
    try {
      const data = await Promise.all(list.map(embedMedia))
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `calendarios-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(a.href)
    } finally {
      setBusy('')
    }
  }
  const importFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy('Importando…')
    try {
      const data = JSON.parse(await file.text())
      const items = Array.isArray(data) ? data : [data]
      importCalendars(await Promise.all(items.map(storeEmbedded)))
      refresh()
    } catch {
      alert('Ese archivo no es una copia válida.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="list-page">
      <div className="list-head">
        <h1>Mis calendarios</h1>
        <div className="list-head-actions">
          {busy && <span className="muted small">{busy}</span>}
          <button className="btn btn-small btn-ghost" onClick={exportAll} disabled={!list.length || !!busy}>
            Exportar copia
          </button>
          <label className="btn btn-small btn-ghost import-btn">
            Importar
            <input type="file" accept="application/json,.json" onChange={importFile} hidden disabled={!!busy} />
          </label>
          <button className="btn" onClick={create}>+ Nuevo calendario</button>
        </div>
      </div>

      {!list.length && (
        <div className="card center empty">
          <p className="empty-emoji">🎄</p>
          <p>Aún no tienes calendarios.</p>
          <button className="btn" onClick={create}>Crear el primero</button>
        </div>
      )}

      <div className="cal-cards">
        {list.map((cal) => {
          const theme = THEMES[cal.theme] || THEMES.rojo
          const filled = cal.days.filter((d) => d.blocks?.length).length
          return (
            <div key={cal.id} className="card cal-card" style={{ '--accent': theme.accent, '--soft': theme.soft }}>
              <div className="cal-card-top">
                <h3>{cal.title || 'Sin título'}</h3>
                <p className="muted small">
                  {cal.to ? `Para ${cal.to}` : 'Sin destinatario'} · {cal.year}
                </p>
              </div>
              <div className="progress">
                <div style={{ width: `${(filled / DAYS) * 100}%` }} />
              </div>
              <p className="muted small">{filled}/{DAYS} días con contenido</p>
              <div className="cal-card-actions">
                <a className="btn btn-small" href={`#/editar/${cal.id}`}>Editar</a>
                <button className="btn btn-small btn-ghost" onClick={() => copyLink(cal)}>
                  {copied === cal.id ? '¡Copiado!' : 'Copiar enlace'}
                </button>
                <button className="btn btn-small btn-ghost" onClick={() => duplicate(cal)}>Duplicar</button>
                <button className="btn btn-small btn-ghost danger" onClick={() => remove(cal)}>Borrar</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
