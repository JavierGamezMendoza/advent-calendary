// Convierte enlaces normales de cada plataforma en URLs embebibles.

export function youtubeId(url = '') {
  return url.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([\w-]{11})/)?.[1] || null
}

export function spotifyEmbed(url = '') {
  const m = url.match(
    /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/,
  )
  if (!m) return null
  const compact = m[1] === 'track' || m[1] === 'episode'
  return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, height: compact ? 152 : 352 }
}

export function appleMusicEmbed(url = '') {
  if (!/music\.apple\.com\//.test(url)) return null
  const src = url.replace(/^https?:\/\/(?:embed\.)?music\.apple\.com/, 'https://embed.music.apple.com')
  const single = /[?&]i=|\/song\//.test(url)
  return { src, height: single ? 175 : 450 }
}

export function tiktokId(url = '') {
  return url.match(/\/video\/(\d+)/)?.[1] || null
}

// Acepta una URL directa de imagen/gif o una página de Giphy.
export function gifSrc(url = '') {
  if (/\.(gif|webp|png|jpe?g)(\?|$)/i.test(url) || /media\d*\.giphy\.com/.test(url)) return url
  const m = url.match(/giphy\.com\/(?:gifs|stickers)\/([^/?#]+)/)
  if (m) return `https://media.giphy.com/media/${m[1].split('-').pop()}/giphy.gif`
  return url
}

export function hostname(url = '') {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
