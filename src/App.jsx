import { useState, useEffect } from "react";
import Auth from "./pages/Auth";
import Landing from "./pages/Landing";
import Welcome from "./pages/Welcome";
import Home from "./pages/Home";
import Collection from "./pages/Collection"
import Reproductor from "./components/Reproductor";
import Profile from "./pages/Profile";
import Terms from "./pages/Terms";
import { toList, authHeaders } from "./utils";

export default function App() {
  const [page, setPage] = useState('landing')
  const [user, setUser] = useState('')
  const [isNew, setIsNew] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [currentSong, setCurrentSong]=useState(null);
  const [playing, setPlaying]=useState(false);
  const [termsFrom, setTermsFrom] = useState('landing')
  const [likes, setLikes] = useState([])
  const [playlists, setPlaylists] = useState([])
  const [history, setHistory] = useState([])
  const [playList, setPlayList] = useState([])
  const [position, setPosition] = useState(0)
  const [checking, setChecking] = useState(true)
  const queue = playList.slice(position + 1)

  function startSong(song) {
    setCurrentSong(song)
    setPlaying(true)
  }

  function playSong(song, list) {
    startSong(song)
    setPlayList(list)
    setPosition(list.findIndex(tmp => tmp.id === song.id))
  }

  function playNext() {
    if (position + 1 < playList.length) {
      startSong(playList[position + 1])
      setPosition(position + 1)
    } else {
      setPlaying(false)
    }
  }

  function playPrevious() {
    if (position > 0) {
      startSong(playList[position - 1])
      setPosition(position - 1)
    }
  }

  useEffect(() => {
    if (!user) {
      setLikes([])
      return
    }
    fetch(`http://localhost:3000/user/likes`, {headers:authHeaders()})
      .then(res => {
        if (!res.ok) throw new Error('Respuesta ' + res.status);
        return res.json();
      })
      .then(data => setLikes(toList(data).map(item => String(item.song_id))))
      .catch((err) => {
        console.error('Error al cargar favoritos', err);
        setLikes([]);
      })
  }, [user])

  async function toggleLike(songId) {
    if (!user) return
    const id = String(songId)
    const isLiked = likes.includes(id)
    let method = 'POST'
    if (isLiked) {
      method = 'DELETE'
      setLikes(prev => prev.filter(tmp => tmp !== id))
    } else {
      setLikes(prev => [...prev, id])
    }
    let saved = false
    try {
      const res = await fetch('http://localhost:3000/user/likes', {
        method: method,
        headers: authHeaders(),
        body: JSON.stringify({ song_id: String(songId) })
      })
      saved = res.ok
    } catch (err) {
      console.error('Error al guardar favorito', err)
    }

    // Si el servidor no lo guardó, se devuelve el corazón a como estaba
    if (!saved) {
      if (isLiked) {
        setLikes(prev => [...prev, id])
      } else {
        setLikes(prev => prev.filter(tmp => tmp !== id))
      }
      alert('No se pudo guardar el cambio en favoritos. Inténtalo de nuevo.')
    }
  }

  function goToStart() {
    if (user) {
      setPage('home')
    } else {
      setPage('landing')
    }
  }

  function openTerms() {
    setTermsFrom(page)
    setPage('terms')
  }

  function enter(name, New) {
    setUser(name)
    setIsNew(New)
    setPage('welcome')
  }

  function logout() {
    localStorage.removeItem('token')
    setUser('')
    setIsNew(false)
    setIsAdmin(false)
    setCurrentSong(null)
    setPlaying(false)
    setHistory([])
    setPlayList([])
    setPosition(0)
    setPage('landing')
  }

function loadPlaylists() {
  fetch(`http://localhost:3000/user/playlists`, { headers: authHeaders() })
    .then(res => {
      if (!res.ok) throw new Error('Respuesta ' + res.status);
      return res.json();
    })
    .then(data => setPlaylists(toList(data)))
    .catch((err) => {
      console.error('Error al cargar playlists', err);
    })
}

useEffect(() => { if (user) loadPlaylists(); else setPlaylists([]) }, [user])

  // Carga el historial guardado en el servidor
  function loadHistory() {
    fetch('http://localhost:3000/user/history', { headers: authHeaders() })
      .then(res => {
        if (!res.ok) throw new Error('Respuesta ' + res.status);
        return res.json();
      })
      .then(data => {
        const list = []
        for (const item of toList(data)) {
          // Si la canción ya no existe en el catálogo, se salta
          if (item.song) {
            list.push({ song: item.song, playedAt: new Date(item.playedAt) })
          }
        }
        setHistory(list)
      })
      .catch((err) => {
        console.error('Error al cargar historial', err)
      })
  }

  useEffect(() => { if (user) loadHistory(); else setHistory([]) }, [user])

  // El reproductor avisa cuando una canción alcanzó el umbral de escucha
  async function registerPlay(song, seconds) {
    try {
      const res = await fetch('http://localhost:3000/user/history', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ song_id: song.id, seconds: seconds })
      })
      if (res.ok) {
        loadHistory()
      } else {
        const data = await res.json()
        console.error('No se registró la reproducción:', data.error)
      }
    } catch (err) {
      console.error('Error al registrar reproducción', err)
    }
  }

  // Al abrir o recargar la página, recupera la sesión si hay un token guardado
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setChecking(false)
      return
    }
    fetch('http://localhost:3000/protected', { headers: authHeaders() })
      .then(res => {
        if (!res.ok) throw new Error('Respuesta ' + res.status);
        return res.json();
      })
      .then(data => {
        setUser(data.user.name)
        setPage('home')
      })
      .catch((err) => {
        console.error('No se pudo recuperar la sesión', err)
        localStorage.removeItem('token')
      })
      .finally(() => setChecking(false))
  }, [])

  if (checking) {
    return <p className="py-10 text-center text-sm text-neutral-400">Cargando…</p>
  }

  if (page === 'welcome') {
    return (
      <Welcome user={user} isNew={isNew} onContinue={(genre) => {setIsNew(false); setPage('home')}}></Welcome>
    )
  }

  if (page === 'login') {
    return (
      <Auth startingMode="login" onReturn={() => setPage('landing')} onEnter={enter} onTerms={openTerms}></Auth>
    )
  }

  if (page === 'terms') {
    return (
      <Terms onReturn={() => setPage(termsFrom)} onLogo={goToStart}></Terms>
    )
  }

  if (page === 'register') {
    return (
      <Auth startingMode="register" onReturn={() => setPage('landing')} onEnter={enter} onTerms={openTerms}></Auth>
    )
  }

  const pagesWithPlayer = ['home', 'collection', 'profile']

  let content
  if (page === 'home') {
    content = <Home user={user} isAdmin={isAdmin} onLoad={(p) => setPage(p)} currentSong={currentSong} onPlaySong={playSong} history={history} likes={likes} onToggleLike={toggleLike} playlists={playlists} reloadPlaylists={loadPlaylists}></Home>
  } else if (page === 'collection') {
    content = <Collection user={user} isAdmin={isAdmin} playlists={playlists} reloadPlaylists={loadPlaylists} onLoad={(p) => setPage(p)} currentSong={currentSong} onPlaySong={playSong} history={history} likes={likes}></Collection>
  } else if (page === 'profile') {
    content = <Profile user={user} isAdmin={isAdmin} onLoad={(p) => setPage(p)} onLogout={logout}></Profile>
  }

  if (pagesWithPlayer.includes(page)) {
    return (
      <div>
        {content}
        <Reproductor currentSong={currentSong} playing={playing} setPlaying={setPlaying} user={user} likes={likes} onToggleLike={toggleLike} queueSongs={queue} onPlaySong={playSong} onNext={playNext} onPrevious={playPrevious} hasPrevious={position > 0} playlists={playlists} reloadPlaylists={loadPlaylists} onPlayRegistered={registerPlay}></Reproductor>
      </div>
    )
  }

  return <Landing onLogin={() => setPage('login')} onRegister={() => setPage('register')} onTerms={openTerms} />
}


