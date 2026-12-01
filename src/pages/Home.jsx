import { useState, useEffect } from "react";
import { Search, Heart, ListPlus, X } from "lucide-react";
import Navbar from "../components/Navbar"
import Tabs from "../components/Tabs";
import SongRow from "../components/SongRow";
import { songCountText, authHeaders } from "../utils";

const sections = [
    { id: 'busqueda', name: 'Búsqueda'},
    { id: 'tendencias', name: 'Tendencias' },
    { id: 'novedades', name: 'Novedades'},
    { id: 'reciente', name: 'Recientes'},
]

export default function Home ({ user, isAdmin, onLoad, currentSong, onPlaySong, history, likes, onToggleLike, playlists, reloadPlaylists }) {
    const [section, setSection] = useState('busqueda')
    const [menuSong, setMenuSong] = useState(null);
    const [menuError, setMenuError] = useState('');
    const [songs, setSongs]= useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const [trending, setTrending] = useState([]);
    const [trendingLoading, setTrendingLoading] = useState(true);
    const [trendingError, setTrendingError] = useState('');

    // Tendencias calculadas por el backend con las reproducciones de los últimos 7 días
    useEffect(() => {
        fetch('http://localhost:3000/songs/trending')
        .then(res => {
            if (!res.ok) throw new Error('Respuesta ' + res.status);
            return res.json();
        })
        .then(data => setTrending(data))
        .catch((err) => {
            console.error('Error al cargar tendencias', err);
            setTrendingError('No se pudieron cargar las tendencias. Recarga la página para intentarlo de nuevo.');
        })
        .finally(() => setTrendingLoading(false));
    }, []);

    useEffect(()=>{
        fetch('http://localhost:3000/songs')
        .then(res=> {
            if (!res.ok) throw new Error('Respuesta ' + res.status);
            return res.json();
        })
        .then(data=>setSongs(data))
        .catch((err)=> {
            console.error('Error al cargar canciones', err);
            setError('No se pudieron cargar las canciones. Recarga la página para intentarlo de nuevo.');
        })
        .finally(()=>setLoading(false));
    }, []);
    
    const newest = songs.filter((tmp) => tmp.release_date).sort((a, b) => b.release_date.localeCompare(a.release_date)).slice(0, 20);

    const search = query.trim().toLowerCase();
    const results = songs.filter((tmp) => {
        let genres = '';
        if (tmp.genres) {
            genres = tmp.genres.join(' ');
        }
        const text = (tmp.title + ' ' + tmp.artist_name + ' ' + tmp.album_name + ' ' + genres).toLowerCase();
        return text.includes(search);
    });

    function changeQuery(e) {
        setQuery(e.target.value);
        setSection('busqueda');
    }

    const recent = [];
    for (const item of history) {
        if (!recent.some((tmp) => tmp.id === item.song.id)) {
            recent.push(item.song);
        }
        if (recent.length === 10) {
            break;
        }
    }

    function play(song, list) {
        onPlaySong(song, list);
    }

    // Abre el popup de playlists para una canción
    function openMenu(e, song) {
        e.stopPropagation();
        setMenuError('');
        setMenuSong(song);
    }

    function closeMenu() {
        setMenuSong(null);
    }

    // Cierra el popup con la tecla Escape
    useEffect(() => {
        if (!menuSong) return;
        function handleEscape(e) {
            if (e.key === 'Escape') {
                closeMenu();
            }
        }
        window.addEventListener('keydown', handleEscape);
        return () => window.removeEventListener('keydown', handleEscape);
    }, [menuSong]);

    // Botón que se repite en cada canción de las cuatro pestañas
    function playlistButton(song) {
        return (
            <button onClick={(e) => openMenu(e, song)} aria-label={'Agregar ' + song.title + ' a una playlist'} className="cursor-pointer rounded-md p-1.5 hover:text-neutral-900"><ListPlus size={16}></ListPlus></button>
        );
    }

    async function addToPlaylist(playlistId, song) {
        setMenuError('');
        try {
            const res = await fetch('http://localhost:3000/user/playlists/add-song', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ playlist_id: playlistId, song_id: song.id })
            });
            if (res.ok) {
                reloadPlaylists();
                closeMenu();
            } else {
                const data = await res.json();
                setMenuError(data.error || 'No se pudo agregar la canción');
            }
        } catch (err) {
            console.error('Error al agregar a playlist', err);
            setMenuError('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        }
    }

    function isCurrent(song) {
        if (currentSong) {
            return currentSong.id === song.id;
        }
        return false;
    }

    function playsText(plays) {
        if (plays === 1) {
            return '1 reproducción esta semana';
        }
        return plays.toLocaleString('es-CL') + ' reproducciones esta semana';
    }

    return (
        <div className="min-h-screen bg-white pb-24 text-sm text-neutral-900">
            <Navbar user={user} active="home" onLoad={onLoad}></Navbar>

            <main className="mx-auto w-full max-w-[720px] px-6 pt-16">
                <h1 className="mb-4 text-2xl font-semibold tracking-tight">Hola, {user}</h1>

                <label className="flex h-11 items-center gap-3 rounded-lg border border-neutral-200 px-3 focus-within:border-neutral-900">
                    <Search size={16} className="text-neutral-400"></Search>
                    <input aria-label="Buscar canciones, álbumes, artistas o géneros" value={query} onChange={changeQuery} placeholder="Canciones, álbumes, artistas o géneros" className="flex-1 bg-transparent outline-none placeholder:text-neutral-400"></input>
                </label>

                <Tabs sections={sections} active={section} onChange={setSection} className="mt-7 mb-2"></Tabs>

                {loading && (
                    <p className="py-10 text-center text-neutral-400">Cargando canciones…</p>
                )}
                {error && (
                    <p role="alert" className="py-10 text-center text-red-500">{error}</p>
                )}
                {!loading && !error && songs.length === 0 && (
                    <p className="py-10 text-center text-neutral-400">No hay canciones disponibles por ahora.</p>
                )}

                {section === 'busqueda' && songs.length > 0 && results.length === 0 && (
                    <p className="py-10 text-center text-neutral-400">No hay canciones que coincidan con "{query.trim()}".</p>
                )}
                {section === 'busqueda' && results.map((tmp) => {
                    const isLiked = likes.includes(String(tmp.id));
                    let likeLabel = 'Agregar ' + tmp.title + ' a favoritos';
                    let likeClass = 'cursor-pointer rounded-md p-1.5 hover:text-red-500';
                    let likeFill = 'none';
                    if (isLiked) {
                        likeLabel = 'Quitar ' + tmp.title + ' de favoritos';
                        likeClass = 'cursor-pointer rounded-md p-1.5 text-red-500';
                        likeFill = 'currentColor';
                    }
                    return (
                        <SongRow key={tmp.id} song={tmp} subtitle={tmp.artist_name + ' · ' + tmp.album_name} active={isCurrent(tmp)} onPlay={() => play(tmp, results)}>
                        <button onClick={(e) => { e.stopPropagation(); onToggleLike(tmp.id) }} aria-label={likeLabel} aria-pressed={isLiked} className={likeClass}><Heart size={16} fill={likeFill}></Heart></button>
                        {playlistButton(tmp)}
                        </SongRow>);
                })}
                {section === 'tendencias' && trendingLoading && (
                    <p className="py-10 text-center text-neutral-400">Cargando tendencias…</p>
                )}
                {section === 'tendencias' && trendingError && (
                    <p role="alert" className="py-10 text-center text-red-500">{trendingError}</p>
                )}
                {section === 'tendencias' && !trendingLoading && !trendingError && trending.length === 0 && (
                    <p className="py-10 text-center text-neutral-400">Aún no hay reproducciones esta semana.</p>
                )}
                {section === 'tendencias' && trending.map((tmp) => (
                    <SongRow key={tmp.id} song={tmp} active={isCurrent(tmp)} onPlay={() => play(tmp, trending)}>
                        <div>{playsText(tmp.weekPlays)}</div>
                        {playlistButton(tmp)}
                    </SongRow>
                ))}
                {section === 'novedades' && newest.map((tmp) => (
                    <SongRow key={tmp.id} song={tmp} active={isCurrent(tmp)} onPlay={() => play(tmp, newest)}>
                        <div>{new Date(tmp.release_date + 'T00:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                        {playlistButton(tmp)}
                    </SongRow>
                ))}
                {section === 'reciente' && recent.length === 0 && (
                    <p className="py-10 text-center text-neutral-400">Aún no has escuchado canciones.</p>
                )}
                {section === 'reciente' && recent.map((tmp) => (
                    <SongRow key={tmp.id} song={tmp} active={isCurrent(tmp)} onPlay={() => play(tmp, recent)}>
                        {playlistButton(tmp)}
                    </SongRow>
                ))}
            </main>

            {menuSong && (
                <div>
                    <div onClick={closeMenu} className="fixed inset-0 z-40 bg-black/20"></div>
                    <div role="dialog" aria-modal="true" aria-label="Agregar a playlist" className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-neutral-100 bg-white p-2 shadow-xl">
                        <div className="flex items-start justify-between px-2 py-1.5">
                            <div className="min-w-0">
                                <p className="font-medium">Agregar a playlist</p>
                                <p className="truncate text-xs text-neutral-400">{menuSong.title} · {menuSong.artist_name}</p>
                            </div>
                            <button onClick={closeMenu} aria-label="Cerrar" className="cursor-pointer rounded-md p-1 text-neutral-400 hover:text-neutral-900"><X size={16}></X></button>
                        </div>
                        {menuError && (
                            <p className="px-2 py-1 text-xs text-red-500">{menuError}</p>
                        )}
                        {playlists.length === 0 && (
                            <p className="px-2 py-6 text-center text-neutral-400">Aún no tienes playlists. Crea una en tu Biblioteca.</p>
                        )}
                        {playlists.length > 0 && (
                            <div className="mt-1 flex max-h-64 flex-col gap-1 overflow-y-auto">
                                {playlists.map(pl => (
                                    <button key={pl._id} onClick={() => addToPlaylist(pl._id, menuSong)} className="cursor-pointer flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left hover:bg-neutral-50">
                                        <span className="font-medium">{pl.name}</span>
                                        <span className="text-xs text-neutral-400">{songCountText(pl)}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}