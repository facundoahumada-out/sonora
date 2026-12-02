import { useState, useEffect } from "react";
import { ListEnd } from "lucide-react";
import Navbar from "../components/Navbar";
import SongRow from "../components/SongRow";
import { toList, API_URL } from "../utils";
import { GENRE_TAGS, GENRES } from "../genres";

export default function Artist({ user, artistName, onLoad, onReturn, currentSong, onPlaySong, onAddToQueue }) {
    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [bio, setBio] = useState('');

    useEffect(() => {
        fetch(API_URL + '/songs')
            .then(res => {
                if (!res.ok) throw new Error('Respuesta ' + res.status);
                return res.json();
            })
            .then(data => setSongs(toList(data)))
            .catch((err) => {
                console.error('Error al cargar canciones', err);
                setError('No se pudo cargar el perfil del artista. Recarga la página para intentarlo de nuevo.');
            })
            .finally(() => setLoading(false));
    }, []);

    // Biografía del artista (si no tiene o falla, simplemente no se muestra)
    useEffect(() => {
        fetch(API_URL + '/artists/' + encodeURIComponent(artistName))
            .then(res => {
                if (!res.ok) throw new Error('Respuesta ' + res.status);
                return res.json();
            })
            .then(data => {
                if (data.bio) {
                    setBio(data.bio);
                }
            })
            .catch((err) => {
                console.error('No se pudo cargar la biografía', err);
            });
    }, [artistName]);

    // Canciones de este artista
    const artistSongs = songs.filter(song => song.artist_name === artistName);

    // Agrupa las canciones por álbum
    const albums = [];
    for (const song of artistSongs) {
        let name = 'Sin álbum';
        if (song.album_name) {
            name = song.album_name;
        }
        let album = albums.find(a => a.name === name);
        if (!album) {
            let year = '';
            if (song.release_date) {
                year = song.release_date.slice(0, 4);
            }
            album = { name: name, cover: song.cover_image, year: year, count: 0 };
            albums.push(album);
        }
        album.count = album.count + 1;
    }

    // Géneros de Sonora a los que pertenecen sus canciones
    const artistGenres = [];
    for (const genre of GENRES) {
        const tags = GENRE_TAGS[genre];
        const hasGenre = artistSongs.some(song => {
            let songTags = [];
            if (song.genres) {
                songTags = song.genres;
            }
            return songTags.some(tag => tags.includes(tag));
        });
        if (hasGenre) {
            artistGenres.push(genre);
        }
    }

    function isCurrent(song) {
        if (currentSong) {
            return currentSong.id === song.id;
        }
        return false;
    }

    let songsText = artistSongs.length + ' canciones';
    if (artistSongs.length === 1) {
        songsText = '1 canción';
    }
    let albumsText = albums.length + ' álbumes';
    if (albums.length === 1) {
        albumsText = '1 álbum';
    }

    return (
        <div className="min-h-screen bg-white pb-24 text-sm text-neutral-900">
            <Navbar user={user} active="artist" onLoad={onLoad}></Navbar>

            <main className="mx-auto w-full max-w-[720px] px-6 pt-16">
                <button onClick={onReturn} className="cursor-pointer mb-4 text-neutral-500 hover:text-neutral-900">← Volver</button>

                <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">Artista</p>
                <h1 className="mb-1 text-2xl font-semibold tracking-tight">{artistName}</h1>
                {bio && (
                    <p className="mb-3 mt-2 whitespace-pre-line text-neutral-600">{bio}</p>
                )}

                {loading && (
                    <p className="py-10 text-center text-neutral-400">Cargando artista…</p>
                )}
                {error && (
                    <p role="alert" className="py-10 text-center text-red-500">{error}</p>
                )}
                {!loading && !error && artistSongs.length === 0 && (
                    <p className="py-10 text-center text-neutral-400">No hay canciones disponibles de este artista.</p>
                )}

                {artistSongs.length > 0 && (
                    <div>
                        <p className="text-neutral-500">{songsText} · {albumsText}</p>
                        {artistGenres.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                                {artistGenres.map(genre => (
                                    <span key={genre} className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-600">{genre}</span>
                                ))}
                            </div>
                        )}

                        <h2 className="mb-3 mt-8 text-lg font-semibold">Álbumes</h2>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {albums.map(album => (
                                <div key={album.name} className="rounded-lg border border-neutral-100 p-3">
                                    <img src={album.cover} alt={'Portada de ' + album.name} className="mb-2 aspect-square w-full rounded-md bg-neutral-100 object-cover" />
                                    <p className="truncate font-medium">{album.name}</p>
                                    <p className="text-xs text-neutral-400">
                                        {album.year && <span>{album.year} · </span>}
                                        {album.count} {album.count === 1 && 'canción'}{album.count !== 1 && 'canciones'}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <h2 className="mb-2 mt-8 text-lg font-semibold">Canciones</h2>
                        {artistSongs.map(song => (
                            <SongRow key={song.id} song={song} subtitle={song.album_name} active={isCurrent(song)} onPlay={() => onPlaySong(song, artistSongs)}>
                                <button onClick={(e) => { e.stopPropagation(); onAddToQueue(song) }} aria-label={'Agregar ' + song.title + ' a la cola'} className="cursor-pointer rounded-md p-1.5 hover:text-neutral-900"><ListEnd size={16}></ListEnd></button>
                            </SongRow>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
