import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { appleMusicEmbed, gifSrc, hostname, spotifyEmbed, tiktokId, youtubeId } from '../embeds.js'
import { load, save } from '../lib.js'
import { isLocal, useMediaUrl } from '../media.js'

const MapBlock = lazy(() => import('./MapBlock.jsx'))

const Missing = ({ children }) => <p className="b-missing">{children}</p>

const Frame = ({ src, height, ratio, className = '', title }) => (
  <div className={`b-frame ${className}`} style={ratio ? { aspectRatio: ratio } : { height }}>
    <iframe
      src={src}
      title={title}
      loading="lazy"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
    />
  </div>
)

// Imagen / vídeo / audio que puede venir de una URL o de un archivo subido (idb:…)
function Img({ src, ...props }) {
  const url = useMediaUrl(src)
  if (url === undefined) return <div className="media-missing">…</div>
  if (!url) return <div className="media-missing">📷 Foto no disponible</div>
  return <img src={url} {...props} />
}
function Vid({ src, ...props }) {
  const url = useMediaUrl(src)
  if (!url) return <div className="media-missing">🎬 Vídeo no disponible</div>
  return <video src={url} {...props} />
}
function Aud({ src, ...props }) {
  const url = useMediaUrl(src)
  if (!url) return <p className="muted small">Audio no disponible</p>
  return <audio src={url} {...props} />
}

/* ---------- Texto y carta ---------- */

function Text({ b }) {
  if (!b.text) return null
  return <p className="b-text">{b.text}</p>
}

function Letter({ b }) {
  return (
    <div className="b-letter">
      {b.greeting && <p className="b-letter-greeting">{b.greeting}</p>}
      <p className="b-letter-body">{b.text}</p>
      {b.signature && <p className="b-letter-sign">{b.signature}</p>}
    </div>
  )
}

/* ---------- Imágenes ---------- */

function Photo({ b }) {
  if (!b.url) return <Missing>Falta la URL de la foto</Missing>
  return (
    <figure className="b-photo">
      <Img src={b.url} alt={b.caption || ''} />
      {b.caption && <figcaption>{b.caption}</figcaption>}
    </figure>
  )
}

function Gallery({ b }) {
  const imgs = (b.images || []).filter((i) => i.url)
  const [i, setI] = useState(0)
  const startX = useRef(null)
  if (!imgs.length) return <Missing>Añade fotos a la galería</Missing>
  const go = (d) => setI((x) => (x + d + imgs.length) % imgs.length)

  return (
    <div className="b-gallery">
      <div
        className="b-gallery-stage"
        onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - startX.current
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
        }}
      >
        <div className="b-gallery-track" style={{ transform: `translateX(-${i * 100}%)` }}>
          {imgs.map((im, k) => (
            <figure key={k}>
              <Img src={im.url} alt={im.caption || ''} />
              {im.caption && <figcaption>{im.caption}</figcaption>}
            </figure>
          ))}
        </div>
        {imgs.length > 1 && (
          <>
            <button className="b-nav prev" onClick={() => go(-1)} aria-label="Anterior">‹</button>
            <button className="b-nav next" onClick={() => go(1)} aria-label="Siguiente">›</button>
          </>
        )}
      </div>
      {imgs.length > 1 && (
        <div className="b-dots">
          {imgs.map((_, k) => (
            <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`} />
          ))}
        </div>
      )}
    </div>
  )
}

function BeforeAfter({ b }) {
  const [pos, setPos] = useState(50)
  if (!b.before || !b.after) return <Missing>Faltan las dos fotos</Missing>
  return (
    <div className="b-ba">
      <div className="b-ba-stage">
        <Img src={b.after} alt="Después" />
        <Img src={b.before} alt="Antes" className="b-ba-top" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
        <div className="b-ba-line" style={{ left: `${pos}%` }} />
        <span className="b-ba-tag left">Antes</span>
        <span className="b-ba-tag right">Después</span>
        <input
          type="range"
          min="0"
          max="100"
          value={pos}
          onChange={(e) => setPos(+e.target.value)}
          aria-label="Comparar antes y después"
        />
      </div>
      {(b.beforeCaption || b.afterCaption) && (
        <div className="b-ba-captions">
          <p><strong>Antes:</strong> {b.beforeCaption}</p>
          <p><strong>Después:</strong> {b.afterCaption}</p>
        </div>
      )}
    </div>
  )
}

function Gif({ b }) {
  if (!b.url) return <Missing>Falta el GIF</Missing>
  return (
    <figure className="b-photo">
      <Img src={isLocal(b.url) ? b.url : gifSrc(b.url)} alt={b.caption || 'GIF'} />
      {b.caption && <figcaption>{b.caption}</figcaption>}
    </figure>
  )
}

/* ---------- Multimedia ---------- */

function Video({ b }) {
  if (!b.url) return <Missing>Falta la URL del vídeo</Missing>
  return (
    <figure className="b-photo">
      <Vid src={b.url} controls playsInline />
      {b.caption && <figcaption>{b.caption}</figcaption>}
    </figure>
  )
}

function Audio({ b }) {
  if (!b.url) return <Missing>Falta la URL del audio</Missing>
  return (
    <div className="b-audio">
      <span className="b-audio-icon">🎧</span>
      <div>
        {b.title && <strong>{b.title}</strong>}
        <Aud src={b.url} controls />
      </div>
    </div>
  )
}

function YouTube({ b }) {
  const id = youtubeId(b.url)
  if (!id) return <Missing>Enlace de YouTube no válido</Missing>
  const vertical = /shorts\//.test(b.url)
  return (
    <Frame
      src={`https://www.youtube-nocookie.com/embed/${id}`}
      ratio={vertical ? '9 / 16' : '16 / 9'}
      className={vertical ? 'vertical' : ''}
      title="YouTube"
    />
  )
}

function TikTok({ b }) {
  const id = tiktokId(b.url)
  if (!id) return <Missing>Enlace de TikTok no válido (usa el enlace completo con /video/)</Missing>
  return <Frame src={`https://www.tiktok.com/player/v1/${id}`} ratio="9 / 16" className="vertical" title="TikTok" />
}

function Spotify({ b }) {
  const e = spotifyEmbed(b.url)
  if (!e) return <Missing>Enlace de Spotify no válido</Missing>
  return <Frame src={e.src} height={e.height} className="rounded" title="Spotify" />
}

function AppleMusic({ b }) {
  const e = appleMusicEmbed(b.url)
  if (!e) return <Missing>Enlace de Apple Music no válido</Missing>
  return <Frame src={e.src} height={e.height} className="rounded" title="Apple Music" />
}

/* ---------- Interactivos ---------- */

function Coupon({ b, sk }) {
  const key = `${sk}:coupon`
  const [used, setUsed] = useState(() => load(key, false))
  const redeem = () => {
    if (!confirm('¿Canjear este vale ahora?')) return
    setUsed(true)
    save(key, true)
    const phone = (b.whatsapp || '').replace(/\D/g, '')
    if (phone) {
      const text = `¡Quiero canjear mi vale: ${b.title || 'sorpresa'}! 🎟️`
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank')
    }
  }
  return (
    <div className={`b-coupon ${used ? 'used' : ''}`}>
      <div className="b-coupon-side">VALE</div>
      <div className="b-coupon-body">
        <small>Vale por</small>
        <h4>{b.title || '…'}</h4>
        {b.description && <p>{b.description}</p>}
        {b.expires && <small>Válido hasta el {new Date(b.expires).toLocaleDateString('es-ES')}</small>}
        <button className="btn btn-small" disabled={used} onClick={redeem}>
          {used ? 'Canjeado ✓' : 'Canjear'}
        </button>
      </div>
    </div>
  )
}

function parseQuestions(b) {
  return (b.questions || [])
    .filter((q) => q.q)
    .map((q) => {
      const lines = (q.options || '').split('\n').map((s) => s.trim()).filter(Boolean)
      return {
        q: q.q,
        note: q.note,
        options: lines.map((l) => l.replace(/^\*\s*/, '')),
        correct: lines.findIndex((l) => l.startsWith('*')),
      }
    })
}

function Quiz({ b }) {
  const qs = useMemo(() => parseQuestions(b), [b])
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState(null)
  const [score, setScore] = useState(0)
  if (!qs.length) return <Missing>Añade preguntas al quiz</Missing>

  if (idx >= qs.length) {
    return (
      <div className="b-quiz done">
        <div className="b-quiz-score">{score}/{qs.length}</div>
        <p>{score === qs.length ? '¡Perfecto! Me conoces de maravilla 😍' : '¡Nada mal! 😄'}</p>
        {b.final && <p className="b-text">{b.final}</p>}
        <button className="btn btn-small btn-ghost" onClick={() => { setIdx(0); setScore(0); setPicked(null) }}>
          Repetir
        </button>
      </div>
    )
  }

  const q = qs[idx]
  const pick = (k) => {
    if (picked !== null) return
    setPicked(k)
    if (k === q.correct || q.correct < 0) setScore((s) => s + 1)
  }

  return (
    <div className="b-quiz">
      {b.title && <h4>{b.title}</h4>}
      <small className="muted">Pregunta {idx + 1} de {qs.length}</small>
      <p className="b-quiz-q">{q.q}</p>
      <div className="b-quiz-options">
        {q.options.map((o, k) => {
          let cls = ''
          if (picked !== null) {
            if (k === q.correct || q.correct < 0) cls = 'right'
            else if (k === picked) cls = 'wrong'
          }
          return (
            <button key={k} className={cls} onClick={() => pick(k)}>
              {o}
            </button>
          )
        })}
      </div>
      {picked !== null && (
        <>
          {q.note && <p className="muted">{q.note}</p>}
          <button className="btn btn-small" onClick={() => { setIdx(idx + 1); setPicked(null) }}>
            {idx + 1 < qs.length ? 'Siguiente' : 'Ver resultado'}
          </button>
        </>
      )}
    </div>
  )
}

function shuffled(n) {
  const arr = [...Array(n).keys()]
  do {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
  } while (arr.every((v, i) => v === i))
  return arr
}

function Puzzle({ b }) {
  const n = Number(b.size) || 3
  const [order, setOrder] = useState(() => shuffled(n * n))
  const [sel, setSel] = useState(null)
  const [moves, setMoves] = useState(0)
  const src = useMediaUrl(b.url)

  useEffect(() => {
    setOrder(shuffled(n * n))
    setSel(null)
    setMoves(0)
  }, [n, b.url])

  if (!b.url) return <Missing>Falta la foto del puzle</Missing>
  const solved = order.length === n * n && order.every((v, i) => v === i)

  const click = (i) => {
    if (solved) return
    if (sel === null) return setSel(i)
    if (sel !== i) {
      const next = [...order]
      ;[next[sel], next[i]] = [next[i], next[sel]]
      setOrder(next)
      setMoves((m) => m + 1)
    }
    setSel(null)
  }

  return (
    <div className="b-puzzle">
      <p className="muted small">{solved ? `¡Completado en ${moves} movimientos!` : 'Toca dos piezas para intercambiarlas'}</p>
      <div className={`b-puzzle-grid ${solved ? 'solved' : ''}`} style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
        {order.map((piece, i) => (
          <button
            key={i}
            className={sel === i ? 'sel' : ''}
            onClick={() => click(i)}
            style={{
              backgroundImage: src ? `url("${src}")` : undefined,
              backgroundSize: `${n * 100}% ${n * 100}%`,
              backgroundPosition: `${((piece % n) / (n - 1)) * 100}% ${(Math.floor(piece / n) / (n - 1)) * 100}%`,
            }}
            aria-label={`Pieza ${i + 1}`}
          />
        ))}
      </div>
      {solved && b.message && <p className="b-text center">{b.message}</p>}
      {!solved && (
        <button className="link-btn" onClick={() => setOrder([...Array(n * n).keys()])}>
          Me rindo, resolver
        </button>
      )}
    </div>
  )
}

function Reasons({ b }) {
  const items = (b.items || '').split('\n').map((s) => s.trim()).filter(Boolean)
  const [shown, setShown] = useState(1)
  const [all, setAll] = useState(false)
  if (!items.length) return <Missing>Añade motivos</Missing>

  return (
    <div className="b-reasons">
      <h4>{b.title || 'Motivos por los que te quiero'}</h4>
      {all ? (
        <ol>{items.map((r, i) => <li key={i}>{r}</li>)}</ol>
      ) : (
        <>
          <div className="b-reason-card" key={shown}>
            <span className="b-reason-n">#{shown}</span>
            <p>{items[shown - 1]}</p>
          </div>
          <div className="row center-row">
            {shown < items.length ? (
              <button className="btn btn-small" onClick={() => setShown(shown + 1)}>Otro motivo ❤️</button>
            ) : (
              <span className="muted small">Y muchos más…</span>
            )}
            <button className="link-btn" onClick={() => setAll(true)}>Ver los {items.length}</button>
          </div>
        </>
      )}
    </div>
  )
}

function Envelopes({ b }) {
  const items = (b.items || []).filter((e) => e.when || e.message)
  const [open, setOpen] = useState(null)
  if (!items.length) return <Missing>Añade sobres</Missing>
  return (
    <div className="b-envelopes">
      {items.map((e, i) =>
        open === i ? (
          <div key={i} className="b-envelope-open">
            <small>Ábrelo cuando… {e.when}</small>
            <p>{e.message}</p>
            <button className="link-btn" onClick={() => setOpen(null)}>Volver a cerrar</button>
          </div>
        ) : (
          <button key={i} className="b-envelope" onClick={() => setOpen(i)}>
            <span className="b-envelope-flap" />
            <span className="b-envelope-label">
              <small>Ábrelo cuando…</small>
              {e.when}
            </span>
          </button>
        ),
      )}
    </div>
  )
}

function Countdown({ b }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (!b.target) return <Missing>Falta la fecha de la cuenta atrás</Missing>
  const diff = new Date(b.target).getTime() - now

  if (diff <= 0) {
    return (
      <div className="b-countdown">
        {b.title && <h4>{b.title}</h4>}
        <p className="b-countdown-done">¡Ha llegado el momento! 🎉</p>
        {b.done && <p className="b-text">{b.done}</p>}
      </div>
    )
  }
  const s = Math.floor(diff / 1000)
  const parts = [
    [Math.floor(s / 86400), 'días'],
    [Math.floor((s % 86400) / 3600), 'horas'],
    [Math.floor((s % 3600) / 60), 'min'],
    [s % 60, 'seg'],
  ]
  return (
    <div className="b-countdown">
      {b.title && <h4>{b.title}</h4>}
      <div className="b-countdown-grid">
        {parts.map(([v, l]) => (
          <div key={l}>
            <strong>{String(v).padStart(2, '0')}</strong>
            <small>{l}</small>
          </div>
        ))}
      </div>
      <small className="muted">
        {new Date(b.target).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' })}
      </small>
    </div>
  )
}

function LinkCard({ b }) {
  if (!b.url) return <Missing>Falta la URL</Missing>
  return (
    <a className="b-link" href={b.url} target="_blank" rel="noreferrer">
      {b.image && <Img src={b.image} alt="" />}
      <div>
        <strong>{b.title || hostname(b.url)}</strong>
        {b.description && <p>{b.description}</p>}
        <small>🔗 {hostname(b.url)}</small>
      </div>
    </a>
  )
}

const RENDERERS = {
  text: Text,
  letter: Letter,
  photo: Photo,
  gallery: Gallery,
  beforeafter: BeforeAfter,
  gif: Gif,
  video: Video,
  audio: Audio,
  youtube: YouTube,
  tiktok: TikTok,
  spotify: Spotify,
  applemusic: AppleMusic,
  coupon: Coupon,
  quiz: Quiz,
  puzzle: Puzzle,
  reasons: Reasons,
  envelopes: Envelopes,
  countdown: Countdown,
  link: LinkCard,
  map: MapBlock,
}

export default function BlockView({ block, sk, accent }) {
  const C = RENDERERS[block.type]
  if (!C) return null
  return (
    <div className={`block block-${block.type}`}>
      <Suspense fallback={<p className="muted center">Cargando…</p>}>
        <C b={block} sk={sk} accent={accent} />
      </Suspense>
    </div>
  )
}
