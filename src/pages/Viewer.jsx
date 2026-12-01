import { useEffect, useState } from 'react'
import Calendar from '../components/Calendar.jsx'
import { THEMES, decodeCalendar, load, save } from '../lib.js'

export default function Viewer({ data }) {
  const [cal, setCal] = useState(undefined) // undefined = cargando, null = inválido
  const [opened, setOpened] = useState([])

  useEffect(() => {
    decodeCalendar(data).then((c) => {
      setCal(c)
      if (c) setOpened(load(`abre-diciembre:opened:${c.id}`, []))
    })
  }, [data])

  if (cal === undefined) return <p className="muted center">Cargando…</p>

  if (!cal) {
    return (
      <div className="card center narrow">
        <h1>Enlace no válido</h1>
        <p className="muted">Parece que el enlace está incompleto. Pide que te lo vuelvan a enviar.</p>
      </div>
    )
  }

  const theme = THEMES[cal.theme] || THEMES.rojo
  const onOpen = (day) => {
    if (opened.includes(day)) return
    const next = [...opened, day]
    setOpened(next)
    save(`abre-diciembre:opened:${cal.id}`, next)
  }

  return (
    <div className="viewer" style={{ '--accent': theme.accent, '--soft': theme.soft }}>
      <div className="viewer-head">
        {cal.to && <p className="eyebrow">Para {cal.to}</p>}
        <h1 className="cal-title">{cal.title || 'Nuestro diciembre'}</h1>
        {cal.from && <p className="muted">Con amor, {cal.from}</p>}
        <p className="muted small">Cada día de diciembre se abre una puerta nueva.</p>
      </div>
      <div className="card">
        <Calendar cal={cal} opened={opened} onOpen={onOpen} />
      </div>
    </div>
  )
}
