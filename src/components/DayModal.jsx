import { useEffect } from 'react'
import BlockView from '../blocks/Blocks.jsx'
import { doorStyle } from '../lib.js'

export default function DayModal({ cal, day, onClose }) {
  const content = cal.days[day - 1]
  const s = doorStyle(day, content)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  // El color de la puerta se convierte en el color de acento del contenido del día.
  const vars = {
    ...s.vars,
    '--accent': s.color === 'crema' ? s.vars['--door-ink'] : s.vars['--door'],
    '--soft': s.vars['--door-soft'],
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={vars} onClick={(e) => e.stopPropagation()}>
        <div className={`modal-band pat-${s.pattern}`}>
          <button className="modal-close" onClick={onClose} aria-label="Cerrar">×</button>
          <span className="modal-band-emoji">{content.emoji}</span>
          <span className="modal-band-day">{day} de diciembre</span>
        </div>
        <div className="modal-content">
          {content.title && <h2 className="modal-title">{content.title}</h2>}
          {content.blocks.length ? (
            content.blocks.map((b, i) => (
              <BlockView key={i} block={b} accent={s.vars['--door']} sk={`abre-diciembre:${cal.id}:${day}:${i}`} />
            ))
          ) : (
            <p className="muted center"><em>Aquí irá tu sorpresa de este día ✨</em></p>
          )}
        </div>
      </div>
    </div>
  )
}
