import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import Tabs from "../components/Tabs";
import { toList, authHeaders } from "../utils";

const sections = [
    { id: 'canciones', name: 'Canciones' },
    { id: 'usuarios', name: 'Usuarios' },
]

const ROLES = ['Oyente', 'Artista', 'Administrador']

const inputClass = 'h-9 w-full rounded-md border border-neutral-200 px-3 text-sm outline-none focus:border-neutral-900'

export default function Admin({ user, isAdmin, onLoad }) {
    const [section, setSection] = useState('canciones')

    // Canciones
    const [songs, setSongs] = useState([])
    const [songsLoading, setSongsLoading] = useState(true)
    const [songsError, setSongsError] = useState('')
    const [query, setQuery] = useState('')
    const [songActionError, setSongActionError] = useState('')

    // Edición de una canción
    const [editingId, setEditingId] = useState(null)
    const [editTitle, setEditTitle] = useState('')
    const [editArtist, setEditArtist] = useState('')
    const [editAlbum, setEditAlbum] = useState('')
    const [editGenres, setEditGenres] = useState('')
    const [editError, setEditError] = useState('')

    // Usuarios
    const [users, setUsers] = useState([])
    const [usersLoading, setUsersLoading] = useState(true)
    const [usersError, setUsersError] = useState('')
    const [userActionError, setUserActionError] = useState('')

    function loadSongs() {
        fetch('http://localhost:3000/admin/songs', { headers: authHeaders() })
            .then(res => {
                if (!res.ok) throw new Error('Respuesta ' + res.status);
                return res.json();
            })
            .then(data => {
                setSongs(toList(data));
                setSongsError('');
            })
            .catch((err) => {
                console.error('Error al cargar canciones (admin)', err);
                setSongsError('No se pudieron cargar las canciones del catálogo.');
            })
            .finally(() => setSongsLoading(false));
    }

    function loadUsers() {
        fetch('http://localhost:3000/admin/users', { headers: authHeaders() })
            .then(res => {
                if (!res.ok) throw new Error('Respuesta ' + res.status);
                return res.json();
            })
            .then(data => {
                setUsers(toList(data));
                setUsersError('');
            })
            .catch((err) => {
                console.error('Error al cargar usuarios (admin)', err);
                setUsersError('No se pudieron cargar los usuarios.');
            })
            .finally(() => setUsersLoading(false));
    }

    useEffect(() => {
        if (!isAdmin) return;
        loadSongs();
        loadUsers();
    }, [isAdmin]);

    // Envía cambios de una canción al backend; devuelve el mensaje de error o '' si salió bien
    async function updateSong(changes) {
        try {
            const res = await fetch('http://localhost:3000/admin/songs/update', {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify(changes)
            });
            if (res.ok) {
                loadSongs();
                return '';
            }
            const data = await res.json();
            return data.error || 'No se pudo actualizar la canción';
        } catch (err) {
            console.error('Error al actualizar canción', err);
            return 'No se pudo conectar con el servidor. Inténtalo de nuevo.';
        }
    }

    async function toggleActive(song) {
        if (song.isActive) {
            const confirmed = confirm('¿Desactivar "' + song.title + '"? Dejará de aparecer y de poder reproducirse.');
            if (!confirmed) {
                return;
            }
        }
        setSongActionError('');
        const message = await updateSong({ song_id: song.id, isActive: !song.isActive });
        setSongActionError(message);
    }

    function startEditing(song) {
        setEditingId(song.id);
        setEditTitle(song.title);
        setEditArtist(song.artist_name);
        let album = '';
        if (song.album_name) {
            album = song.album_name;
        }
        setEditAlbum(album);
        let genres = '';
        if (song.genres) {
            genres = song.genres.join(', ');
        }
        setEditGenres(genres);
        setEditError('');
    }

    async function saveEdit() {
        const title = editTitle.trim();
        const artist = editArtist.trim();
        if (!title) {
            setEditError('El título es obligatorio');
            return;
        }
        if (!artist) {
            setEditError('El artista es obligatorio');
            return;
        }
        // "rock, indie , pop" -> ['rock', 'indie', 'pop']
        const genres = editGenres.split(',').map(g => g.trim()).filter(g => g !== '');

        setEditError('');
        const message = await updateSong({
            song_id: editingId,
            title: title,
            artist_name: artist,
            album_name: editAlbum.trim(),
            genres: genres
        });
        if (message) {
            setEditError(message);
        } else {
            setEditingId(null);
        }
    }

    async function changeRole(targetUser, rol) {
        setUserActionError('');
        try {
            const res = await fetch('http://localhost:3000/admin/users/role', {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify({ user_id: targetUser._id, rol: rol })
            });
            if (res.ok) {
                loadUsers();
            } else {
                const data = await res.json();
                setUserActionError(data.error || 'No se pudo cambiar el rol');
            }
        } catch (err) {
            console.error('Error al cambiar rol', err);
            setUserActionError('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        }
    }

    const search = query.trim().toLowerCase();
    const shownSongs = songs.filter(song => {
        const text = (song.title + ' ' + song.artist_name + ' ' + song.album_name).toLowerCase();
        return text.includes(search);
    });

    if (!isAdmin) {
        return (
            <div className="min-h-screen bg-white pb-24 text-sm text-neutral-900">
                <Navbar user={user} active="admin" onLoad={onLoad}></Navbar>
                <main className="mx-auto w-full max-w-[720px] px-6 pt-16">
                    <p className="py-10 text-center text-neutral-400">No tienes permiso para ver esta página.</p>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white pb-24 text-sm text-neutral-900">
            <Navbar user={user} active="admin" onLoad={onLoad} isAdmin={isAdmin}></Navbar>

            <main className="mx-auto w-full max-w-[720px] px-6 pt-16">
                <h1 className="mb-6 text-2xl font-semibold tracking-tight">Administración</h1>

                <Tabs sections={sections} active={section} onChange={setSection} className="mb-5"></Tabs>

                {section === 'canciones' && (
                    <div>
                        <label htmlFor="admin-search" className="text-xs font-medium text-neutral-500">Buscar en el catálogo</label>
                        <input id="admin-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Título, artista o álbum" className={inputClass + ' mb-4 mt-1.5'}></input>

                        {songsLoading && (
                            <p className="py-10 text-center text-neutral-400">Cargando canciones…</p>
                        )}
                        {songsError && (
                            <p role="alert" className="py-4 text-center text-red-500">{songsError}</p>
                        )}
                        {songActionError && (
                            <p role="alert" className="mb-3 text-xs text-red-500">{songActionError}</p>
                        )}
                        {!songsLoading && !songsError && shownSongs.length === 0 && (
                            <p className="py-10 text-center text-neutral-400">No hay canciones que coincidan.</p>
                        )}

                        <div className="flex flex-col gap-2">
                            {shownSongs.map(song => {
                                let statusText = 'Inactiva';
                                let statusClass = 'rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500';
                                let toggleText = 'Activar';
                                if (song.isActive) {
                                    statusText = 'Activa';
                                    statusClass = 'rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700';
                                    toggleText = 'Desactivar';
                                }

                                if (editingId === song.id) {
                                    return (
                                        <form key={song.id} onSubmit={(e) => { e.preventDefault(); saveEdit(); }} className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-3">
                                            <label className="text-xs font-medium text-neutral-500">Título
                                                <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className={inputClass + ' mt-1'}></input>
                                            </label>
                                            <label className="text-xs font-medium text-neutral-500">Artista
                                                <input value={editArtist} onChange={(e) => setEditArtist(e.target.value)} className={inputClass + ' mt-1'}></input>
                                            </label>
                                            <label className="text-xs font-medium text-neutral-500">Álbum
                                                <input value={editAlbum} onChange={(e) => setEditAlbum(e.target.value)} className={inputClass + ' mt-1'}></input>
                                            </label>
                                            <label className="text-xs font-medium text-neutral-500">Géneros (separados por coma)
                                                <input value={editGenres} onChange={(e) => setEditGenres(e.target.value)} className={inputClass + ' mt-1'}></input>
                                            </label>
                                            {editError && <p className="text-xs text-red-500">{editError}</p>}
                                            <div className="flex gap-2">
                                                <button type="submit" className="h-9 cursor-pointer rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-700">Guardar</button>
                                                <button type="button" onClick={() => setEditingId(null)} className="h-9 cursor-pointer rounded-md px-3 text-sm text-neutral-500 hover:text-neutral-900">Cancelar</button>
                                            </div>
                                        </form>
                                    );
                                }

                                return (
                                    <div key={song.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-100 p-3">
                                        <img src={song.cover_image} alt={song.title} className="h-10 w-10 shrink-0 rounded-md bg-neutral-100 object-cover" />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium">{song.title}</p>
                                            <p className="truncate text-xs text-neutral-400">{song.artist_name} · {song.album_name}</p>
                                        </div>
                                        <span className={statusClass}>{statusText}</span>
                                        <button onClick={() => startEditing(song)} className="h-8 cursor-pointer rounded-md border border-neutral-200 px-3 text-sm hover:border-neutral-900">Editar</button>
                                        <button onClick={() => toggleActive(song)} className="h-8 cursor-pointer rounded-md border border-neutral-200 px-3 text-sm hover:border-neutral-900">{toggleText}</button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {section === 'usuarios' && (
                    <div>
                        {usersLoading && (
                            <p className="py-10 text-center text-neutral-400">Cargando usuarios…</p>
                        )}
                        {usersError && (
                            <p role="alert" className="py-4 text-center text-red-500">{usersError}</p>
                        )}
                        {userActionError && (
                            <p role="alert" className="mb-3 text-xs text-red-500">{userActionError}</p>
                        )}
                        {!usersLoading && !usersError && users.length === 0 && (
                            <p className="py-10 text-center text-neutral-400">No hay usuarios registrados.</p>
                        )}

                        <div className="flex flex-col gap-2">
                            {users.map(tmp => (
                                <div key={tmp._id} className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-100 p-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium">{tmp.name}</p>
                                        <p className="truncate text-xs text-neutral-400">{tmp.mail}</p>
                                    </div>
                                    <label htmlFor={'rol-' + tmp._id} className="sr-only">Rol de {tmp.name}</label>
                                    <select id={'rol-' + tmp._id} value={tmp.rol} onChange={(e) => changeRole(tmp, e.target.value)} className="h-8 cursor-pointer rounded-md border border-neutral-200 bg-white px-2 text-sm outline-none focus:border-neutral-900">
                                        {ROLES.map(rol => (
                                            <option key={rol} value={rol}>{rol}</option>
                                        ))}
                                    </select>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
