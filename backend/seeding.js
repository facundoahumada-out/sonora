import dotenv from 'dotenv';
import Song from './models/Song.js';
import bcrypt from 'bcrypt';
import User from './models/User.js';
import Play from './models/Play.js';
import { GENRES, GENRE_TAGS } from './genres.js';

dotenv.config();
const JAMENDO_CLIENT_ID=process.env.JAMENDO_CLIENT_ID;
const seeds=[{offset: 200, limit: 100},{offset: 300, limit: 100},{offset: 400, limit: 100},{offset: 500, limit: 100},{offset: 600, limit:100}];
export async function loadSongs(){
    try {
        const count=await Song.countDocuments();
        if (count>0){
            console.log(`La base de datos ya contiene ${count} canciones. Se omite el seeding.`);
            return;
        }
    let addedSongs=[];
    
    for (const adding of seeds){
        const url=`https://api.jamendo.com/v3.0/tracks/?client_id=${JAMENDO_CLIENT_ID}&format=json&limit=${adding.limit}&offset=${adding.offset}&audioformat=mp32&order=popularity_week&include=musicinfo+stats`;
        const response=await fetch(url);
        const data=await response.json();
        if(data.results){
        addedSongs=addedSongs.concat(data.results);}
    }
    console.log(`Se obtuvieron ${addedSongs.length} canciones de Jamendo`);

        for(const track of addedSongs){
        let genres = undefined;
        if (track.musicinfo && track.musicinfo.tags) {
            genres = track.musicinfo.tags.genres;
        }
        let plays = 0;
        if (track.stats && track.stats.rate_listened_total) {
            plays = track.stats.rate_listened_total;
        }
        await Song.updateOne(
            { id: track.id },
            { $set: {id: track.id, title: track.name, artist_name: track.artist_name, album_name: track.album_name, duration: track.duration, cover_image: track.image, audio_url: track.audio, genres: genres, isActive: true, plays: plays, release_date: track.releasedate||null} },
            { upsert: true }
        );
    }
        console.log('Base de datos rellenada');

    }
    catch(error){
        console.error('Error al cargar canciones', error);
    }
}

const random = (list) => list[Math.floor(Math.random() * list.length)];

export async function loadUsers() {
  if (await User.exists({ mail: /@sonora\.test$/ })) {
    console.log('Ya existen usuarios de prueba. Se omite su creación.');
    return;
  }
  const songs = await Song.find({ isActive: true });
  const password = await bcrypt.hash('sonora123', 10);
  const users = [];
  const plays = [];

  for (let i = 1; i <= 500; i++) {
    const mail = `oyente${i}@sonora.test`;
    const genres = [...GENRES].sort(() => Math.random() - 0.5).slice(0, 3);
    users.push({ mail, password, name: `Oyente ${i}`, genres });

    for (let j = 0; j < 15; j++) {
      const tags = GENRE_TAGS[random(genres)];
      const options = songs.filter(s => (s.genres || []).some(t => tags.includes(t)));
      // Si no hay canciones de sus géneros, se elige cualquiera del catálogo
      let pool = songs;
      if (options.length > 0) {
        pool = options;
      }
      const song = random(pool);
      const daysAgo = Math.random() * 14;
      plays.push({
        user_mail: mail,
        song_id: song.id,
        seconds: song.duration,
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
      });
    }
  }
  users.push({ mail: 'admin@sonora.test', password, name: 'Admin', rol: 'Administrador', genres: [] });

  const songsPerArtist = {};
  for (const song of songs) {
    songsPerArtist[song.artist_name] = (songsPerArtist[song.artist_name] || 0) + 1;
  }
  const topArtist = Object.keys(songsPerArtist).sort((a, b) => songsPerArtist[b] - songsPerArtist[a])[0];
  users.push({ mail: 'artista@sonora.test', password, name: 'Artista', rol: 'Artista', artist_name: topArtist, genres: [] });

  await User.insertMany(users);
  await Play.insertMany(plays);
  console.log(`Se crearon ${users.length} usuarios y ${plays.length} reproducciones de prueba.`);
}