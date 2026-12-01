import { useEffect, useMemo } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

function FitBounds({ pts }) {
  const map = useMap()
  useEffect(() => {
    const t = setTimeout(() => {
      map.invalidateSize()
      if (pts.length === 1) map.setView(pts[0], 12)
      else map.fitBounds(pts, { padding: [30, 30] })
    }, 250)
    return () => clearTimeout(t)
  }, [map, pts])
  return null
}

export default function MapBlock({ b, accent = '#c0392b' }) {
  const places = useMemo(
    () =>
      (b.places || [])
        .map((p) => ({ ...p, lat: parseFloat(p.lat), lng: parseFloat(p.lng) }))
        .filter((p) => !isNaN(p.lat) && !isNaN(p.lng)),
    [b.places],
  )
  const pts = useMemo(() => places.map((p) => [p.lat, p.lng]), [places])

  if (!places.length) return <p className="b-missing">Añade lugares con coordenadas</p>

  return (
    <div className="b-map">
      {b.title && <h4>{b.title}</h4>}
      <MapContainer center={pts[0]} zoom={5} scrollWheelZoom={false} className="b-map-canvas">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds pts={pts} />
        {places.map((p, i) => (
          <CircleMarker
            key={i}
            center={[p.lat, p.lng]}
            radius={9}
            pathOptions={{ color: '#fff', weight: 2, fillColor: accent, fillOpacity: 1 }}
          >
            <Popup>
              <strong>{p.name}</strong>
              {p.date && <div>{p.date}</div>}
              {p.note && <div>{p.note}</div>}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      <ol className="b-map-list">
        {places.map((p, i) => (
          <li key={i}>
            <strong>{p.name}</strong>
            {p.date && <span className="muted"> · {p.date}</span>}
            {p.note && <div className="muted small">{p.note}</div>}
          </li>
        ))}
      </ol>
    </div>
  )
}
