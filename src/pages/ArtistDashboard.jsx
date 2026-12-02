import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import SongCover from "../components/SongCover";
import { toList, authHeaders, API_URL } from "../utils";

const BIO_MAX = 1000

export default function ArtistDashboard({ user, isAdmin, isArtist, onLoad }) {
    const [artistName, setArtistName] = useState('')
    const [songs, setSongs] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Biografía
    const [bio, setBio] = useState('')
    const [saving, setSaving] = useState(false)
    const [bioError, setBioError] = useState('')
    const [bioSaved, setBioSaved] = useState(false)

    useEffect(() => {
        if (!isArtist) return;
        fetch(API_URL + '/artist/me', { headers: authHeaders() })
            .then(res => {
                if (!res.ok) throw new Error('Respuesta ' + res.status);
                return res.json();
            })
            .then(data => {
                setArtistName(data.artist_name);
                setSongs(toList(data.songs));
                let savedBio = '';
                if (data.bio) {
                    savedBio = data.bio;
                }
                setBio(savedBio);
                setError('');
            })
            .catch((err) => {
                console.error('Error al cargar el panel de artista', err);
                setError('No se pudo cargar tu información de artista.');
            })
            .finally(() => setLoading(false));
    }, [isArtist]);

    function changeBio(e) {
        setBio(e.target.value);
        setBioSaved(false);
    }

    async function saveBio(e) {
        e.preventDefault();
        const text = bio.trim();
        if (text.length > BIO_MAX) {
            setBioError('La biografía puede tener como máximo ' + BIO_MAX + ' caracteres');
            return;
        }
        setBioError('');
        setBioSaved(false);
        setSaving(true);
        try {
            const res = await fetch(API_URL + '/artist/bio', {
                method: 'PATCH',
                headers: authHeaders(),
                body: JSON.stringify({ bio: text })
            });
            if (res.ok) {
                setBio(text);
                setBioSaved(true);
            } else {
                const data = await res.json();
                setBioError(data.error || 'No se pudo guardar la biografía');
            }
        } catch (err) {
            console.error('Error al guardar biografía', err);
            setBioError('No se pudo conectar con el servidor. Inténtalo de nuevo.');
        }
        setSaving(false);
    }

    // Resumen: reproducciones totales y canción más escuchada
    let totalPlays = 0;
    let topSong = null;
    for (const song of songs) {
        let plays = 0;
        if (song.plays) {
            plays = song.plays;
        }
        totalPlays = totalPlays + plays;
        if (!topSong || plays > topSong.plays) {
            topSong = { title: song.title, plays: plays };
        }
    }
    let topText = '—';
    if (topSong) {
        topText = topSong.title;
    }

    let title = 'Mi música';
    if (artistName) {
        title = artistName;
    }

    let saveText = 'Guardar biografía';
    if (saving) {
        saveText = 'Guardando…';
    }

    if (!isArtist) {
        return (
            <div className="min-h-screen bg-white pb-24 text-sm text-neutral-900">
                <Navbar user={user} active="artistDashboard" onLoad={onLoad} isAdmin={isAdmin}></Navbar>
                <main className="mx-auto w-full max-w-[720px] px-6 pt-16">
                    <p className="py-10 text-center text-neutral-400">Esta página es solo para cuentas de artista.</p>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white pb-24 text-sm text-neutral-900">
            <Navbar user={user} active="artistDashboard" onLoad={onLoad} isAdmin={isAdmin} isArtist={isArtist}></Navbar>

            <main className="mx-auto w-full max-w-[720px] px-6 pt-16">
                <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">Panel de artista</p>
                <h1 className="mb-6 text-2xl font-semibold tracking-tight">{title}</h1>

                {loading && (
                    <p className="py-10 text-center text-neutral-400">Cargando tu información…</p>
                )}
                {error && (
                    <p role="alert" className="py-10 text-center text-red-500">{error}</p>
                )}

                {!loading && !error && (
                    <div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="rounded-lg border border-neutral-100 p-4">
                                <p className="text-xs text-neutral-500">Canciones</p>
                                <p className="mt-1 text-xl font-semibold">{songs.length}</p>
                            </div>
                            <div className="rounded-lg border border-neutral-100 p-4">
                                <p className="text-xs text-neutral-500">Reproducciones</p>
                                <p className="mt-1 text-xl font-semibold">{totalPlays}</p>
                            </div>
                            <div className="min-w-0 rounded-lg border border-neutral-100 p-4">
                                <p className="text-xs text-neutral-500">Más escuchada</p>
                                <p className="mt-1 truncate text-base font-semibold">{topText}</p>
                            </div>
                        </div>

                        <form onSubmit={saveBio} className="mt-8 flex flex-col gap-1.5">
                            <label htmlFor="artist-bio" className="text-lg font-semibold">Biografía</label>
                            <p className="text-xs text-neutral-500">Se muestra en tu perfil público de artista.</p>
                            <textarea id="artist-bio" value={bio} onChange={changeBio} rows={5} maxLength={BIO_MAX} placeholder="Cuéntale a tus oyentes quién eres" className="mt-1 w-full rounded-md border border-neutral-200 p-3 text-sm outline-none focus:border-neutral-900"></textarea>
                            <p className="text-right text-xs text-neutral-400">{bio.length} / {BIO_MAX}</p>
                            {bioError && <p role="alert" className="text-xs text-red-500">{bioError}</p>}
                            {bioSaved && <p className="text-xs text-green-700">Biografía guardada.</p>}
                            <button type="submit" disabled={saving} className="h-9 self-start cursor-pointer rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50">{saveText}</button>
                        </form>

                        <h2 className="mb-3 mt-10 text-lg font-semibold">Tus canciones</h2>
                        {songs.length === 0 && (
                            <p className="py-10 text-center text-neutral-400">Aún no tienes canciones en el catálogo.</p>
                        )}
                        <div className="flex flex-col gap-2">
                            {songs.map(song => {
                                let statusText = 'Inactiva';
                                let statusClass = 'rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500';
                                if (song.isActive) {
                                    statusText = 'Activa';
                                    statusClass = 'rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700';
                                }
                                let album = 'Sin álbum';
                                if (song.album_name) {
                                    album = song.album_name;
                                }
                                let plays = 0;
                                if (song.plays) {
                                    plays = song.plays;
                                }
                                return (
                                    <div key={song.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-100 p-3">
                                        <SongCover song={song}></SongCover>
                                        <div className="min-w-0 flex-1">
                                            <p className="wrap-break-word font-medium">{song.title}</p>
                                            <p className="wrap-break-word text-xs text-neutral-400">{album} · {song.license}</p>
                                        </div>
                                        <span className="text-xs text-neutral-500">{plays} reproducciones</span>
                                        <span className={statusClass}>{statusText}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
