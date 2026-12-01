import { useEffect, useState } from 'react'
import Calendar, { Door } from '../components/Calendar.jsx'
import DayModal from '../components/DayModal.jsx'
import { countLocalMedia, isCloud, isLocal, moveLocalToCloud, saveFile, useMediaUrl } from '../media.js'
import { SortableItem, SortableList } from '../components/Sortable.jsx'
import { BLOCKS, newBlock } from '../blocks/registry.js'
import {
  DAYS,
  DOOR_COLORS,
  DOOR_PATTERNS,
  NUM_STYLES,
  THEMES,
  doorStyle,
  getCalendar,
  newId,
  randomStyle,
  randomizeDays,
  saveCalendar,
  shareUrl,
} from '../lib.js'

async function geocode(q) {
  const r = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
    { headers: { 'Accept-Language': 'es' } },
  )
  const j = await r.json()
  return j[0] ? { lat: (+j[0].lat).toFixed(5), lng: (+j[0].lon).toFixed(5) } : null
}

/* ---------- Campos genéricos según el registro de bloques ---------- */

function Field({ f, value, onChange }) {
  let input
  if (f.t === 'textarea') {
    input = <textarea rows={f.rows || 4} value={value || ''} placeholder={f.ph} onChange={(e) => onChange(e.target.value)} />
  } else if (f.t === 'select') {
    input = (
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    )
  } else if (f.t === 'list') {
    return <ListField f={f} value={value} onChange={onChange} />
  } else if (f.m) {
    return <MediaField f={f} value={value} onChange={onChange} />
  } else {
    input = (
      <input
        type={f.t === 'url' ? 'url' : f.t}
        value={value || ''}
        placeholder={f.ph || (f.t === 'url' ? 'https://…' : undefined)}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }
  return (
    <label>
      {f.l}
      {input}
      {f.help && <span className="help">{f.help}</span>}
    </label>
  )
}

const ACCEPT = { img: 'image/*', video: 'video/*', audio: 'audio/*' }

function MediaThumb({ kind, value }) {
  const url = useMediaUrl(value)
  if (!value) return <div className="media-thumb empty">{kind === 'video' ? '🎬' : kind === 'audio' ? '🎧' : '📷'}</div>
  if (!url) return <div className="media-thumb empty">⚠️</div>
  if (kind === 'video') return <video className="media-thumb" src={url} muted preload="metadata" />
  if (kind === 'audio') return <div className="media-thumb empty">🎧</div>
  return <img className="media-thumb" src={url} alt="" />
}

// Campo de imagen/vídeo/audio: elegir archivo del ordenador (o pegar una URL externa).
function MediaField({ f, value, onChange }) {
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showUrl, setShowUrl] = useState(() => !!value && !isLocal(value) && !isCloud(value))

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 150e6 && !confirm('El archivo pesa mucho (más de 150 MB). ¿Seguro?')) return
    setBusy(true)
    setProgress(0)
    try {
      onChange(await saveFile(file, setProgress))
      setShowUrl(false)
    } catch (err) {
      if (err.message !== 'Subida cancelada') alert(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="media-field">
      <span className="list-field-label">{f.l}</span>
      <div className="media-row">
        <MediaThumb kind={f.m} value={value} />
        <div className="media-inputs">
          <div className="media-buttons">
            <label className="btn btn-small btn-ghost file-btn">
              {busy ? `Subiendo… ${Math.round(progress)}%` : value ? '📁 Cambiar archivo' : '📁 Elegir archivo'}
              <input type="file" accept={ACCEPT[f.m]} onChange={pick} hidden disabled={busy} />
            </label>
            {value && (
              <button type="button" className="link-btn" onClick={() => onChange('')}>Quitar</button>
            )}
            {!showUrl && (
              <button type="button" className="link-btn" onClick={() => setShowUrl(true)}>Usar una URL</button>
            )}
          </div>
          {showUrl && (
            <input
              type="text"
              value={isLocal(value) ? '' : value || ''}
              placeholder="https://…"
              onChange={(e) => onChange(e.target.value)}
            />
          )}
        </div>
      </div>
      {f.help && <span className="help">{f.help}</span>}
    </div>
  )
}

function ListField({ f, value = [], onChange }) {
  const [busy, setBusy] = useState(null)
  const update = (i, k, v) => onChange(value.map((it, j) => (j === i ? { ...it, [k]: v } : it)))
  const remove = (i) => onChange(value.filter((_, j) => j !== i))
  const move = (i, d) => {
    const next = [...value]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  const locate = async (i) => {
    const name = value[i]?.name
    if (!name) return alert('Escribe primero el nombre del lugar')
    setBusy(i)
    try {
      const res = await geocode(name)
      if (res) onChange(value.map((it, j) => (j === i ? { ...it, ...res } : it)))
      else alert('No he encontrado ese lugar. Prueba con más detalle (ciudad, país).')
    } catch {
      alert('No se pudo buscar el lugar. Revisa tu conexión.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="list-field">
      <span className="list-field-label">{f.l}</span>
      <SortableList items={value} onReorder={onChange}>
      {value.map((it, i) => (
        <SortableItem key={it.id || i} id={it.id} className="list-item">
          {(handle) => (
          <>
          <div className="list-item-head">
            <span className="list-item-title">{handle}<span className="muted small">#{i + 1}</span></span>
            <div className="icon-btns">
              {f.geocode && (
                <button onClick={() => locate(i)} disabled={busy === i} title="Buscar coordenadas">
                  {busy === i ? '…' : '📍 Buscar'}
                </button>
              )}
              <button onClick={() => move(i, -1)} disabled={i === 0} title="Subir">↑</button>
              <button onClick={() => move(i, 1)} disabled={i === value.length - 1} title="Bajar">↓</button>
              <button onClick={() => remove(i)} title="Quitar">✕</button>
            </div>
          </div>
          <div className={f.item.length > 2 ? 'grid-2' : ''}>
            {f.item.map((sub) => (
              <Field key={sub.k} f={sub} value={it[sub.k]} onChange={(v) => update(i, sub.k, v)} />
            ))}
          </div>
          </>
          )}
        </SortableItem>
      ))}
      </SortableList>
      <button className="btn btn-small btn-ghost" onClick={() => onChange([...value, { id: newId() }])}>
        + {f.add || 'Añadir'}
      </button>
    </div>
  )
}

function BlockEditor({ block, index, total, handle, onChange, onMove, onRemove }) {
  const def = BLOCKS[block.type]
  const [open, setOpen] = useState(true)
  return (
    <>
      <div className="block-editor-head">
        {handle}
        <button className="block-editor-title" onClick={() => setOpen(!open)}>
          <span>{def.icon}</span> {def.label} <span className="muted small">{open ? '▾' : '▸'}</span>
        </button>
        <div className="icon-btns">
          <button onClick={() => onMove(-1)} disabled={index === 0} title="Subir">↑</button>
          <button onClick={() => onMove(1)} disabled={index === total - 1} title="Bajar">↓</button>
          <button onClick={onRemove} title="Eliminar bloque">✕</button>
        </div>
      </div>
      {open && (
        <div className="block-editor-body">
          {def.fields.map((f) => (
            <Field key={f.k} f={f} value={block[f.k]} onChange={(v) => onChange({ ...block, [f.k]: v })} />
          ))}
        </div>
      )}
    </>
  )
}

/* ---------- Página del editor ---------- */

export default function Editor({ id }) {
  const [cal, setCal] = useState(() => getCalendar(id))
  const [day, setDay] = useState(1)
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [picker, setPicker] = useState(false)
  const [previewDay, setPreviewDay] = useState(null)
  const [moving, setMoving] = useState('')

  useEffect(() => {
    if (cal) saveCalendar(cal)
    setLink('')
  }, [cal])

  if (!cal) {
    return (
      <div className="card center narrow">
        <h1>Calendario no encontrado</h1>
        <a href="#/" className="btn">Volver a mis calendarios</a>
      </div>
    )
  }

  const theme = THEMES[cal.theme] || THEMES.rojo
  const current = cal.days[day - 1]
  const filled = cal.days.filter((d) => d.blocks.length).length

  const set = (field, value) => setCal((c) => ({ ...c, [field]: value }))
  const setDay_ = (fn) =>
    setCal((c) => ({ ...c, days: c.days.map((d, i) => (i === day - 1 ? fn(d) : d)) }))
  const setBlocks = (fn) => setDay_((d) => ({ ...d, blocks: fn(d.blocks) }))

  const addBlock = (type) => {
    setBlocks((bs) => [...bs, newBlock(type)])
    setPicker(false)
  }
  const moveBlock = (i, d) =>
    setBlocks((bs) => {
      const next = [...bs]
      ;[next[i], next[i + d]] = [next[i + d], next[i]]
      return next
    })

  const generate = async () => setLink(await shareUrl(cal))

  const toCloud = async () => {
    const total = countLocalMedia(cal)
    setMoving(`Subiendo 0/${total}…`)
    try {
      const next = await moveLocalToCloud(cal, (n) => setMoving(`Subiendo ${n}/${total}…`))
      setCal(next)
    } catch (err) {
      if (err.message !== 'Subida cancelada') alert(err.message)
    } finally {
      setMoving('')
    }
  }
  const copy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="editor" style={{ '--accent': theme.accent, '--soft': theme.soft }}>
      <section className="card editor-form">
        <a href="#/" className="back">← Mis calendarios</a>
        <h1>{cal.title || 'Calendario'}</h1>

        <details className="settings" open={!cal.to}>
          <summary>Ajustes del calendario</summary>
          <div className="grid-2">
            <label>
              De parte de
              <input value={cal.from} onChange={(e) => set('from', e.target.value)} placeholder="Tu nombre" />
            </label>
            <label>
              Para
              <input value={cal.to} onChange={(e) => set('to', e.target.value)} placeholder="Su nombre" />
            </label>
          </div>
          <label>
            Título
            <input value={cal.title} onChange={(e) => set('title', e.target.value)} />
          </label>
          <div className="grid-2">
            <label>
              Color
              <select value={cal.theme} onChange={(e) => set('theme', e.target.value)}>
                {Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.name}</option>)}
              </select>
            </label>
            <label>
              Año
              <input
                type="number"
                value={cal.year}
                onChange={(e) => set('year', Number(e.target.value) || new Date().getFullYear())}
              />
            </label>
          </div>
          <div className="settings-actions">
            <button
              type="button"
              className="btn btn-small btn-ghost"
              onClick={() => setCal((c) => ({ ...c, days: randomizeDays(c.days) }))}
            >
              🎲 Colores y estilos aleatorios
            </button>
          </div>
        </details>

        <div className="day-picker">
          <div className="day-picker-head">
            <strong>Días</strong>
            <span className="muted small">{filled}/{DAYS} con contenido</span>
          </div>
          <div className="day-chips">
            {cal.days.map((d, i) => (
              <button
                key={i}
                className={`chip ${day === i + 1 ? 'active' : ''} ${d.blocks.length ? 'done' : ''}`}
                onClick={() => { setDay(i + 1); setPicker(false) }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="day-edit">
          <div className="day-edit-head">
            <h3>Día {day}</h3>
            <button className="btn btn-small btn-ghost" onClick={() => setPreviewDay(day)}>👁 Previsualizar</button>
          </div>
          <div className="grid-emoji">
            <label>
              Emoji
              <input
                className="emoji-input"
                value={current.emoji}
                maxLength={4}
                onChange={(e) => setDay_((d) => ({ ...d, emoji: e.target.value }))}
              />
            </label>
            <label>
              Título del día (opcional)
              <input
                value={current.title}
                placeholder="Hoy toca…"
                onChange={(e) => setDay_((d) => ({ ...d, title: e.target.value }))}
              />
            </label>
          </div>

          <div className="door-style">
            <Door day={day} data={current} mini />
            <label>
              Color de la puerta
              <select
                value={current.color || ''}
                onChange={(e) => setDay_((d) => ({ ...d, color: e.target.value }))}
              >
                <option value="">Automático ({DOOR_COLORS[doorStyle(day).color].name})</option>
                {Object.entries(DOOR_COLORS).map(([k, c]) => <option key={k} value={k}>{c.name}</option>)}
              </select>
            </label>
            <label>
              Estampado
              <select
                value={current.pattern || ''}
                onChange={(e) => setDay_((d) => ({ ...d, pattern: e.target.value }))}
              >
                <option value="">Automático ({DOOR_PATTERNS[doorStyle(day).pattern]})</option>
                {Object.entries(DOOR_PATTERNS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </label>
            <label>
              Número
              <select value={current.num || ''} onChange={(e) => setDay_((d) => ({ ...d, num: e.target.value }))}>
                <option value="">Automático ({NUM_STYLES[doorStyle(day).num]})</option>
                {Object.entries(NUM_STYLES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </label>
            <button
              type="button"
              className="btn btn-ghost dice"
              title="Estilo aleatorio para este día"
              onClick={() => setDay_((d) => ({ ...d, ...randomStyle(cal.days[day - 2] || {}) }))}
            >
              🎲
            </button>
          </div>

          <SortableList key={day} items={current.blocks} onReorder={(bs) => setBlocks(() => bs)}>
            {current.blocks.map((b, i) => (
              <SortableItem key={b.id} id={b.id} className="block-editor">
                {(handle) => (
                  <BlockEditor
                    block={b}
                    index={i}
                    total={current.blocks.length}
                    handle={handle}
                    onChange={(nb) => setBlocks((bs) => bs.map((x, j) => (j === i ? nb : x)))}
                    onMove={(d) => moveBlock(i, d)}
                    onRemove={() => setBlocks((bs) => bs.filter((_, j) => j !== i))}
                  />
                )}
              </SortableItem>
            ))}
          </SortableList>
          {current.blocks.length > 1 && <p className="help">Arrastra ⠿ para cambiar el orden.</p>}

          {picker ? (
            <div className="block-picker">
              <div className="block-picker-head">
                <strong>¿Qué quieres añadir?</strong>
                <button className="link-btn" onClick={() => setPicker(false)}>Cancelar</button>
              </div>
              <div className="block-picker-grid">
                {Object.entries(BLOCKS).map(([type, def]) => (
                  <button key={type} onClick={() => addBlock(type)}>
                    <span>{def.icon}</span>
                    {def.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button className="add-block" onClick={() => setPicker(true)}>+ Añadir contenido</button>
          )}

          <div className="row">
            <button className="btn btn-ghost btn-small" disabled={day === 1} onClick={() => { setDay(day - 1); setPicker(false) }}>
              ← Día {day - 1}
            </button>
            <button className="btn btn-ghost btn-small" disabled={day === DAYS} onClick={() => { setDay(day + 1); setPicker(false) }}>
              Día {day + 1} →
            </button>
          </div>
        </div>

        <div className="share">
          <button className="btn" onClick={generate}>Generar enlace para compartir</button>
          {link && (
            <>
              <div className="share-box">
                <input readOnly value={link} onFocus={(e) => e.target.select()} />
                <button className="btn btn-small" onClick={copy}>{copied ? '¡Copiado!' : 'Copiar'}</button>
                <a className="btn btn-small btn-ghost" href={link} target="_blank" rel="noreferrer">Ver</a>
              </div>
              <span className="help">
                El contenido va dentro del enlace ({(link.length / 1024).toFixed(1)} KB). Si cambias algo, genera
                el enlace de nuevo.
              </span>
            </>
          )}
          {countLocalMedia(cal) > 0 && (
            <div className="warn">
              ⚠️ {countLocalMedia(cal)} archivo(s) están guardados solo en este navegador y no se verán desde el
              enlace.{' '}
              <button className="btn btn-small" onClick={toCloud} disabled={!!moving}>
                {moving || '☁️ Subirlos a la nube'}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="editor-preview">
        <div className="card">
          <p className="eyebrow">Vista previa</p>
          <h2 className="cal-title">{cal.title || 'Nuestro diciembre'}</h2>
          {(cal.from || cal.to) && (
            <p className="muted center">
              {cal.to && <>Para {cal.to}</>} {cal.from && <>· de {cal.from}</>}
            </p>
          )}
          <Calendar cal={cal} preview />
          <p className="hint">En la vista previa puedes abrir todas las puertas.</p>
        </div>
      </section>

      {previewDay && (
        <DayModal cal={{ ...cal, id: 'preview' }} day={previewDay} onClose={() => setPreviewDay(null)} />
      )}
    </div>
  )
}
