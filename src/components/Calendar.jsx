import { useState } from 'react'
import { WIDE_DAYS, doorStyle, isUnlocked, shuffledDays } from '../lib.js'
import DayModal from './DayModal.jsx'

export function Door({ day, data, unlocked = true, open = false, shake = false, onClick, mini = false }) {
  const s = doorStyle(day, data)
  return (
    <button
      className={[
        'door',
        `pat-${s.pattern}`,
        `num-${s.num}`,
        open && 'open',
        !unlocked && 'locked',
        shake && 'shake',
        !mini && day === 24 && 'big',
        !mini && WIDE_DAYS.includes(day) && 'wide',
        mini && 'mini',
      ]
        .filter(Boolean)
        .join(' ')}
      style={s.vars}
      onClick={onClick}
      title={unlocked ? `Abrir día ${day}` : `Se abre el ${day} de diciembre`}
    >
      <span className="door-inner">
        <span className="door-front">
          <span className="door-num">{day}</span>
          {!unlocked && <span className="door-lock">🔒</span>}
        </span>
        <span className="door-back">{data?.emoji || '🎁'}</span>
      </span>
    </button>
  )
}

// Cuadrícula de 24 puertas. `preview` permite abrir cualquier día (para el creador).
export default function Calendar({ cal, opened = [], onOpen, preview = false }) {
  const [active, setActive] = useState(null)
  const [shake, setShake] = useState(null)

  const handleClick = (day) => {
    if (!preview && !isUnlocked(day, cal.year)) {
      setShake(day)
      setTimeout(() => setShake(null), 500)
      return
    }
    onOpen?.(day)
    setActive(day)
  }

  return (
    <div className="calendar">
      <div className="doors">
        {shuffledDays().map((day) => (
          <Door
            key={day}
            day={day}
            data={cal.days[day - 1]}
            unlocked={preview || isUnlocked(day, cal.year)}
            open={opened.includes(day)}
            shake={shake === day}
            onClick={() => handleClick(day)}
          />
        ))}
      </div>

      {active && <DayModal cal={cal} day={active} onClose={() => setActive(null)} />}
    </div>
  )
}
