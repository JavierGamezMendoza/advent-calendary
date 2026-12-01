import { useEffect, useState } from 'react'
import CalendarList from './pages/CalendarList.jsx'
import Editor from './pages/Editor.jsx'
import Viewer from './pages/Viewer.jsx'
import Snow from './components/Snow.jsx'

// Router mínimo basado en el hash: #/  ·  #/editar/<id>  ·  #/ver/<datos>
function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return hash.replace(/^#/, '') || '/'
}

export default function App() {
  const route = useHashRoute()
  const isViewer = route.startsWith('/ver/')

  let page
  if (isViewer) page = <Viewer data={route.slice(5)} />
  else if (route.startsWith('/editar/')) page = <Editor key={route} id={route.slice(8)} />
  else page = <CalendarList />

  return (
    <>
      <Snow />
      {!isViewer && (
        <header className="topbar">
          <a href="#/" className="brand">
            <span className="brand-mark">✦</span> Abre Diciembre
          </a>
        </header>
      )}
      <main className={isViewer ? 'main-viewer' : ''}>{page}</main>
    </>
  )
}
