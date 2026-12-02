import { useState, useEffect } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import Navbar from "../components/Navbar"
import Tabs from "../components/Tabs";
import SongRow from "../components/SongRow";
import { authHeaders } from "../utils";
import { toList, songCountText } from "../utils";

const sections = [
    { id: 'playlists', name: 'Playlists'},
    { id: 'favoritos', name: 'Favoritos' },
    { id: 'historial', name: 'Historial'},
]

export default function Collection ({ user, isAdmin, onLoad, currentSong, onPlaySong, history, likes, playlists, reloadPlaylists, onOpenArtist }) {
    const [section, setSection] = useState('playlists')
    const [newName, setNewName] = useState('')
    const [nameError, setNameError] = useState('')
    const [allSongs, setAllSongs] = useState([])
    const [openId, setOpenId] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [actionError, setActionError] = useState('')
    const [renaming, setRenaming] = useState(false)
    const [renameValue, setRenameValue] = useState('')
    const [renameError, setRenameError] = useState('')
    const openPlaylist=playlists.find(pl => pl._id === openId)
    useEffect(() => {
        if (!user) return;
        fetch('http://localhost:3000/songs')
            .then(res => {
                if (!res.ok) throw new Error('Respuesta ' + res.status);
                return res.json();
            })
            .then(data => setAllSongs(toList(data)))
            .catch((err) => {
                console.error('Error al cargar canciones', err);
                setError('No se pudieron cargar las canciones. Recarga la página para intentarlo de nuevo.');
            })
            .finally(() => setLoading(false));
    }, [user]);

    const createPlaylist = async () => {
        const name =newName.trim();
        if (!name) {
            setNameError('El nombre de la playlist es requerido');
            return;
        }
        if(name.length>40){
            setNameError('El nombre de la playlist no puede superar los 40 caracteres');
            return;
        }
        setNameError('');

        try {
            const res = await fetch('http://localhost:3000/user/playlists', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ name })
            });
            if (res.ok) {
                setNewName('');
                reloadPlaylists();
            } else {
                const data = await res.json();
                setNameError(data.error || 'No se pudo crear la playlist');
            }
        } catch (err) {
            console.error('Error al crear playlist', err);
            setNameError('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        }
    };

    const removeFromPlaylist = async (e, song) => {
        e.stopPropagation();
        setActionError('');
        try {
            const res = await fetch('http://localhost:3000/user/playlists/remove-song', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify({ playlist_id: openPlaylist._id, song_id: song.id })
            });
            if (res.ok) {
                reloadPlaylists();
            } else {
                const data = await res.json();
                setActionError(data.error || 'No se pudo quitar la canción');
            }
        } catch (err) {
            console.error('Error al quitar canción', err);
            setActionError('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        }
    };

    // Abre una playlist y limpia lo que haya quedado de la anterior
    function openOnePlaylist(id) {
        setOpenId(id);
        setRenaming(false);
        setRenameError('');
        setActionError('');
    }

    function startRenaming() {
        setRenameValue(openPlaylist.name);
        setRenameError('');
        setRenaming(true);
    }

    const renamePlaylist = async () => {
        const name = renameValue.trim();
        if (!name) {
            setRenameError('El nombre de la playlist es requerido');
            return;
        }
        if (name.length > 40) {
            setRenameError('El nombre de la playlist no puede superar los 40 caracteres');
            return;
        }
        setRenameError('');

        try {
            const res = await fetch('http://localhost:3000/user/playlists/rename-playlist', {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify({ playlist_id: openPlaylist._id, name })
            });
            if (res.ok) {
                setRenaming(false);
                reloadPlaylists();
            } else {
                const data = await res.json();
                setRenameError(data.error || 'No se pudo renombrar la playlist');
            }
        } catch (err) {
            console.error('Error al renombrar playlist', err);
            setRenameError('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        }
    };

    const deletePlaylist = async () => {
        const confirmed = confirm('¿Eliminar la playlist "' + openPlaylist.name + '"? Esta acción no se puede deshacer.');
        if (!confirmed) {
            return;
        }
        setActionError('');

        try {
            const res = await fetch('http://localhost:3000/user/playlists/delete-playlist', {
                method: 'DELETE',
                headers: authHeaders(),
                body: JSON.stringify({ playlist_id: openPlaylist._id })
            });
            if (res.ok) {
                openOnePlaylist(null);
                reloadPlaylists();
            } else {
                const data = await res.json();
                setActionError(data.error || 'No se pudo eliminar la playlist');
            }
        } catch (err) {
            console.error('Error al eliminar playlist', err);
            setActionError('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        }
    };

   const favoriteSongs = allSongs.filter(song => likes.includes(String(song.id)))

    // Canciones de la playlist abierta, en el orden guardado en la playlist
    let openSongs = []
    if (openPlaylist) {
        for (const songId of openPlaylist.songs) {
            const song = allSongs.find(s => s.id === songId)
            if (song) {
                openSongs.push(song)
            }
        }
    }

    // Mueve una canción una posición hacia arriba (-1) o hacia abajo (+1)
    const moveSong = async (e, song, direction) => {
        e.stopPropagation();
        setActionError('');

        const order = [...openPlaylist.songs];
        const from = order.indexOf(song.id);
        const to = from + direction;
        if (to < 0 || to >= order.length) {
            return;
        }
        // Intercambia la canción con su vecina
        const neighbor = order[to];
        order[to] = order[from];
        order[from] = neighbor;

        try {
            const res = await fetch('http://localhost:3000/user/playlists/reorder', {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify({ playlist_id: openPlaylist._id, songs: order })
            });
            if (res.ok) {
                reloadPlaylists();
            } else {
                const data = await res.json();
                setActionError(data.error || 'No se pudo cambiar el orden');
            }
        } catch (err) {
            console.error('Error al reordenar playlist', err);
            setActionError('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        }
    };

    function isCurrent(song) {
        if (currentSong) {
            return currentSong.id === song.id;
        }
        return false;
    }

    function playedTime(date) {
        return date.toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    }

    return (
        <div className="min-h-screen bg-white pb-24 text-sm text-neutral-900">
            <Navbar user={user} active="collection" onLoad={onLoad} isAdmin={isAdmin}></Navbar>

            <main className="mx-auto w-full max-w-[720px] px-6 pt-16">
                <h1 className="mb-6 text-2xl font-semibold tracking-tight">Tu biblioteca</h1>

                <Tabs sections={sections} active={section} onChange={setSection} className="mb-5"></Tabs>

                {loading && (
                    <p className="py-4 text-center text-neutral-400">Cargando canciones…</p>
                )}
                {error && (
                    <p className="py-4 text-center text-red-500">{error}</p>
                )}

                {section === 'playlists' && openPlaylist && (
                    <div>
                        <button onClick={() => openOnePlaylist(null)} className="cursor-pointer mb-4 text-neutral-500 hover:text-neutral-900">← Volver</button>

                        {!renaming && (
                            <div className="mb-3 flex flex-wrap items-center gap-2">
                                <h2 className="mr-auto text-lg font-semibold">{openPlaylist.name}</h2>
                                <button onClick={startRenaming} className="h-8 cursor-pointer rounded-md border border-neutral-200 px-3 text-sm hover:border-neutral-900">Renombrar</button>
                                <button onClick={deletePlaylist} className="h-8 cursor-pointer rounded-md border border-neutral-200 px-3 text-sm text-red-500 hover:border-red-500">Eliminar</button>
                            </div>
                        )}

                        {renaming && (
                            <form onSubmit={(e) => { e.preventDefault(); renamePlaylist(); }} className="mb-3 flex flex-col gap-1.5">
                                <label htmlFor="playlist-rename" className="text-xs font-medium text-neutral-500">Nuevo nombre</label>
                                <div className="flex gap-2">
                                    <input id="playlist-rename" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} className="h-9 min-w-0 flex-1 rounded-md border border-neutral-200 px-3 text-sm outline-none focus:border-neutral-900"></input>
                                    <button type="submit" className="h-9 shrink-0 cursor-pointer rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-700">Guardar</button>
                                    <button type="button" onClick={() => setRenaming(false)} className="h-9 shrink-0 cursor-pointer rounded-md px-3 text-sm text-neutral-500 hover:text-neutral-900">Cancelar</button>
                                </div>
                                {renameError && <p className="text-xs text-red-500">{renameError}</p>}
                            </form>
                        )}
                        {actionError && (
                            <p className="mb-3 text-xs text-red-500">{actionError}</p>
                        )}
                        {openSongs.map((song, index) => (
                            <SongRow key={song.id} song={song} onArtistClick={onOpenArtist} active={isCurrent(song)} onPlay={() => onPlaySong(song, openSongs)}>
                                <button onClick={(e) => moveSong(e, song, -1)} disabled={index === 0} aria-label={'Subir ' + song.title} className="cursor-pointer rounded-md p-1.5 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-30"><ChevronUp size={16}></ChevronUp></button>
                                <button onClick={(e) => moveSong(e, song, 1)} disabled={index === openSongs.length - 1} aria-label={'Bajar ' + song.title} className="cursor-pointer rounded-md p-1.5 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-30"><ChevronDown size={16}></ChevronDown></button>
                                <button onClick={(e) => removeFromPlaylist(e, song)} className="cursor-pointer rounded-md p-1.5 hover:text-red-500">
                                    Quitar
                                </button>
                            </SongRow>
                        ))}
                    </div>
                )}

                {section === 'playlists' && !openPlaylist && (
                    <div>
                        <form onSubmit={(e) => { e.preventDefault(); createPlaylist(); }} className="mb-5 flex flex-col gap-1.5">
                            <label htmlFor="playlist-name" className="text-xs font-medium text-neutral-500">Nombre de la playlist</label>
                            <div className="flex gap-2">
                                <input id="playlist-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nueva playlist" className="h-9 min-w-0 flex-1 rounded-md border border-neutral-200 px-3 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-900"></input>
                                <button type="submit" className="h-9 shrink-0 cursor-pointer rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-700">Crear playlist</button>
                            </div>
                            {nameError && <p className="text-xs text-red-500">{nameError}</p>}
                        </form>

                        {playlists.length === 0 && (
                            <p className="py-10 text-center text-neutral-400">Aún no tienes playlists.</p>
                        )}
                        {playlists.length > 0 && (
                            <div className="grid gap-3 sm:grid-cols-2">
                                {playlists.map((pl) => (
                                    <button key={pl._id} onClick={() => openOnePlaylist(pl._id)} className="cursor-pointer text-left rounded-lg border border-neutral-100 p-4 shadow-sm hover:border-neutral-200">
                                        <p className="font-medium">{pl.name}</p>
                                        <p className="text-xs text-neutral-400">{songCountText(pl)}</p>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {section === 'favoritos' && (
                    <div>
                        {!loading && !error && favoriteSongs.length === 0 && (
                            <p className="py-10 text-center text-neutral-400">Aún no tienes canciones favoritas.</p>
                        )}
                        {favoriteSongs.length > 0 && (
                            <div className="flex flex-col gap-1">
                                {favoriteSongs.map((song) => (
                                    <SongRow key={song.id} song={song} onArtistClick={onOpenArtist} active={isCurrent(song)} onPlay={() => onPlaySong(song, favoriteSongs)}></SongRow>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {section === 'historial' && history.length === 0 && (
                    <p className="py-10 text-center text-neutral-400">Aún no has escuchado canciones.</p>
                )}
                {section === 'historial' && history.map((item) => (
                    <SongRow key={item.playedAt.getTime() + '-' + item.song.id} song={item.song} onArtistClick={onOpenArtist} active={isCurrent(item.song)} onPlay={() => onPlaySong(item.song, [item.song])}>
                        <div>{playedTime(item.playedAt)}</div>
                    </SongRow>
                ))}
            </main>
        </div>
    )
}
