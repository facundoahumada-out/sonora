import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import JWTService from './jwt.js';
import { loadSongs, loadUsers } from './seeding.js'
import { connectDB } from './db.js';
import User from './models/User.js';
import Song from './models/Song.js';
import { GENRES, GENRE_TAGS } from './genres.js';
import Playlist from './models/Playlist.js';
import Like from './models/Like.js';
import Play from './models/Play.js';
import Artist from './models/Artist.js';
const app = express();
const saltRounds = 10;

app.use(cors({ origin: process.env.FRONTEND_ORIGIN })); 
app.use(express.json()); 

app.post('/register', async(req, res)=>{
  const {password} = req.body;

  try {
    let mail;
if (typeof req.body.mail === 'string') {
  mail = req.body.mail.trim().toLowerCase();
} else {
  mail = '';
}
let name;
if (typeof req.body.name === 'string') {
  name = req.body.name.trim();
} else {
  name = '';
}
if (name === '') {
  return res.status(400).json({ error: 'El nombre de usuario no puede estar vacío' });
}
if (mail === '') {
  return res.status(400).json({ error: 'El correo es obligatorio' });
}
if (typeof password !== 'string' || password === '') {
  return res.status(400).json({ error: 'La contraseña es obligatoria' });
}
if (password.length<8){
  return res.status(400).json({error: 'La contraseña debe tener al menos 8 caracteres'});
}
    const checkMail=await User.findOne({mail});
    if (checkMail){
      return res.status(409).json({ error: 'El correo ya está registrado' });
    }
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    await User.create({ mail: mail, password: passwordHash, rol: 'Oyente', name:name, genres: []});
    const newUser={mail:mail, rol:'Oyente', name:name};
    const jwtService = new JWTService();
    const generatedToken = jwtService.generateJWT(newUser);
    res.status(201).json({ mensaje: 'Usuario registrado con éxito', token: generatedToken, name});
  } catch (error) {
    if (error.name==='ValidationError'){
      return res.status(400).json({error: Object.values(error.errors)[0].message});
    }
    console.error('Error en /register:', error);
    res.status(500).json({ error: 'Error al registrar el usuario' });
  }});
  


app.post('/login', async(req,res)=>{

  const{ password } = req.body;

  try{
    let mail;
if (typeof req.body.mail === 'string') {
  mail = req.body.mail.trim().toLowerCase();
} else {
  mail = '';
}
if (typeof password !== 'string' || password === '') {
  return res.status(400).json({ error: 'La contraseña es obligatoria' });
}
    const searchUser = await User.findOne({mail}).select('+password');

    if (!searchUser){
      return res.status(401).json({ error: 'No existe el usuario' });
    }

    const checkPassword = await bcrypt.compare(password, searchUser.password);

    if (!checkPassword){
      return res.status(401).json({error: 'Contraseña incorrecta'})
    }

    const jwtService = new JWTService();
    const generatedToken = jwtService.generateJWT(searchUser);
    res.json({ mensaje: 'Login correcto', token: generatedToken, name:searchUser.name });
  }

  catch (error){
    console.error(error);
    res.status(500).json({error: 'Error en el servidor'})
  }

});
 
const closedTokens = new Set();

const checkToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Falta token' });
  
  const token = authHeader.split(' ')[1]; 
  if (closedTokens.has(token)) return res.status(401).json({ error: 'La sesión fue cerrada' });
  const jwtService = new JWTService();
  
  try {
    const user = jwtService.decodeJWT(token);
    res.locals.user = user; 
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

const checkRole = (rol) => (req, res, next) => {
  if (res.locals.user.rol !== rol) {
    return res.status(403).json({ error: 'No tienes permiso para esta acción' });
  }
  next();
};

app.get('/protected', checkToken, (req, res) => { 
  const user = res.locals.user;
  res.json({ mensaje: "Usuario confirmado", user: user });
});

app.post('/logout', checkToken, (req, res) => {
  closedTokens.add(req.headers.authorization.split(' ')[1]);
  res.status(204).end();
});

app.patch('/user/preferences', checkToken, async (req,res)=> {
  const {genres}=req.body;
  const user=res.locals.user;
   if (!Array.isArray(genres)) {
    return res.status(400).json({ error: 'Los géneros deben enviarse como una lista' });
  }
  if (genres.length < 3) {
    return res.status(400).json({ error: 'Elige al menos 3 géneros' });
  }
  if (!genres.every(g => GENRES.includes(g))) {
    return res.status(400).json({ error: 'Hay géneros que no son válidos' });
  }
  if (new Set(genres).size !== genres.length) {
    return res.status(400).json({ error: 'Hay géneros repetidos' });
  }
  try{
    await User.updateOne({mail: user.mail}, {$set: {genres: genres}});
    res.json({mensaje: 'Géneros guardados'});
  }catch(error){
    console.error(error);
    res.status(500).json({error: 'Error al guardar los géneros'})
  }
});

app.get('/songs', async(req,res)=>{
  try{
    const songs=await Song.find({isActive: true});
    res.json(songs);
  }catch(error){
    res.status(500).json({error: "No se pudieron obtener las canciones"});
  }
});
app.post('/user/likes', checkToken, async (req, res) => {
  const mail=res.locals.user.mail;
  const{song_id}=req.body;
  if(typeof song_id!=='string' || song_id===''){
    return res.status(400).json({error: "Falta la canción"})
  }
  try{
    const song=await Song.findOne({id: song_id, isActive: true});
    if (!song){
      return res.status(404).json({error: 'La canción no existe'})
    }
    await Like.updateOne({ user_mail: mail, song_id }, { user_mail: mail, song_id }, { upsert: true });
    res.status(201).json({mensaje: "Like Guardado"});
  }catch(error){
    res.status(500).json({error: "Error al asignar like"})
  }
});

app.delete('/user/likes', checkToken, async (req, res) => {
  try{
    await Like.deleteOne({user_mail:res.locals.user.mail, song_id:req.body.song_id});
    res.status(204).end();
  }catch(error){
    res.status(500).json({error: "No se pudo eliminar like"})
  }
});

app.get('/user/likes',checkToken, async (req, res) => {
  try{
    const likes = await Like.find({ user_mail: res.locals.user.mail });
    res.json(likes);
  }catch(error){
    res.status(500).json({error: "No se pudo importar los likes"})
  }
});

async function findOwnPlaylist(req, res) {
  const playlist = await Playlist.findById(req.body.playlist_id);
  if (!playlist) {
    res.status(404).json({ error: 'La playlist no existe' });
    return null;
  }
  if (playlist.user_mail !== res.locals.user.mail) {
    res.status(403).json({ error: 'No se puede modificar la playlist'});
    return null
  }
  return playlist;
}

app.post('/user/playlists', checkToken, async (req, res) => {
  try{
    const playlist=await Playlist.create({name: req.body.name, user_mail: res.locals.user.mail});
    res.status(201).json({ id: playlist._id });
  }catch(error){
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({error: "No se pudo crear la playlist"})
  }
});


app.get('/user/playlists', checkToken, async (req, res) => {
  try{
    const playlists = await Playlist.find({ user_mail: res.locals.user.mail });
    res.json(playlists);
  }catch(error){
    res.status(500).json({error: "No se pudo importar la playlist"})
  }
});

app.post('/user/playlists/add-song', checkToken, async (req, res) => {
  try{
    const playlist=await findOwnPlaylist(req,res);
    if (!playlist){
      return;
    }
    await Playlist.updateOne({ _id: playlist._id }, { $addToSet: { songs: req.body.song_id } });
    res.json({mensaje: 'Canción agregada'});
    }catch(error){
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Playlist inválida' });
    }
    res.status(500).json({error: "No se pudo añadir a playlist"})
  }
});

app.delete('/user/playlists/delete-playlist', checkToken, async (req, res) => {
  try{
    const playlist=await findOwnPlaylist(req,res);
    if (!playlist){
      return;
    }
     await Playlist.deleteOne({ _id: playlist._id});
    res.status(204).end();
  }catch(error){
    if (error.name === 'CastError') {
      return res.status(400).json({ error:'Playlist inválida' });
    }
    res.status(500).json({error: "No se pudo eliminar la playlist"})
  }
});

app.patch('/user/playlists/rename-playlist', checkToken, async (req, res) => {
  try{
    const playlist=await findOwnPlaylist(req,res);
    if (!playlist){
      return;
    }
    await Playlist.updateOne({ _id: playlist._id }, { $set: { name: req.body.name }}, { runValidators: true });
    res.status(200).json({mensaje: 'Playlist renombrada'});
  }catch(error){
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: Object.values(error.errors)[0].message});
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Playlist inválida' });
    }
    res.status(500).json({error: "No se pudo renombrar la playlist"})
  }
});

app.post('/user/playlists/remove-song', checkToken, async (req, res) => {
  try{
    const playlist=await findOwnPlaylist(req,res);
    if (!playlist){
      return;
    }
    await Playlist.updateOne({ _id: playlist._id }, { $pull: { songs: req.body.song_id } });
    res.json({mensaje: 'Canción eliminada'});
    }catch(error){
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Playlist inválida' });
    }
    res.status(500).json({error: "No se pudo eliminar de playlist"})
  }
});

app.patch('/user/playlists/reorder', checkToken, async (req, res) => {
  const { songs } = req.body;
  if (!Array.isArray(songs)) {
    return res.status(400).json({ error: 'El orden debe enviarse como una lista' });
  }
  try{
    const playlist = await findOwnPlaylist(req, res);
    if (!playlist){
      return;
    }
    const sameSongs = songs.length === playlist.songs.length
      && new Set(songs).size === songs.length && songs.every(id => playlist.songs.includes(id));
    if (!sameSongs) {
      return res.status(400).json({ error: 'La lista debe tener exactamente las mismas canciones de la playlist' });
    }
    await Playlist.updateOne({ _id: playlist._id }, { $set: { songs } });
    res.json({ mensaje: 'Orden actualizado' });
  }catch(error){
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Playlist inválida' });
    }
    res.status(500).json({ error: 'No se pudo cambiar el orden' });
  }
});

app.post('/user/history', checkToken, async (req, res) => {
  const { song_id, seconds } = req.body;
  if (typeof song_id !== 'string' || song_id === '') {
    return res.status(400).json({ error: 'Falta la canción' });
  }
  if (typeof seconds !== 'number' || seconds < 0) {
    return res.status(400).json({ error: 'Los segundos escuchados no son válidos' });
  }
  try{
    const song = await Song.findOne({ id: song_id, isActive: true });
    if (!song) {
      return res.status(404).json({ error: 'La canción no existe o no está disponible' });
    }
    const threshold = Math.min(30, song.duration/2);
    if (seconds < threshold) {
      return res.status(400).json({ error: `La reproducción no alcanzó el mínimo de ${threshold} segundos` });
    }
    if (seconds > song.duration+3) {
  return res.status(400).json({ error: 'Los segundos escuchados superan la duración de la canción' });
}
    await Play.create({ user_mail: res.locals.user.mail, song_id, seconds });
    res.status(201).json({ mensaje: 'Reproducción registrada' });
  }catch(error){
    res.status(500).json({ error: 'No se pudo registrar la reproducción' });
  }
});

app.get('/user/history', checkToken, async (req, res) => {
  try{
    const plays = await Play.find({ user_mail: res.locals.user.mail })
      .sort({ createdAt: -1 })
      .limit(50);
    const songs = await Song.find({ id: { $in: plays.map(p => p.song_id) } });
    const history = plays.map(p => ({ playedAt: p.createdAt, song: songs.find(s => s.id === p.song_id) || null,}));
    res.json(history);
  }catch(error){
    res.status(500).json({ error: 'No se pudo obtener el historial' });
  }
});

app.get('/songs/trending', async (req, res) => {
  try{
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const top = await Play.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: '$song_id', plays: { $sum: 1 } } },
      { $sort: { plays: -1 } },
      { $limit: 20 },
    ]);
    const songs = await Song.find({ id: { $in: top.map(t => t._id) }, isActive: true });
    const trending = top
      .map(t => {
        const song = songs.find(s => s.id === t._id);
        if (!song) return null;
        return { ...song.toObject(), weekPlays: t.plays };
      })
      .filter(Boolean);
    res.json(trending);
  }catch(error){
    res.status(500).json({ error: 'No se pudieron obtener las tendencias' });
  }
});

app.get('/user/recommendations', checkToken, async (req, res) => {
  try{
    const mail = res.locals.user.mail;
    const user = await User.findOne({ mail });
    if (!user) {
     return res.status(404).json({ error: 'El usuario no existe' });
}
    const tags = user.genres.flatMap(g => GENRE_TAGS[g] || []);
    const listened = await Play.distinct('song_id', { user_mail: mail });

    const top = await Play.aggregate([
      { $group: { _id: '$song_id', plays: { $sum: 1 } } },
      { $sort: { plays: -1 } },
    ]);
    const songs = await Song.find({ isActive: true, genres: { $in: tags }, id: { $nin: listened } });

    const recommendations = top
      .map(t => songs.find(s => s.id === t._id))
      .filter(Boolean)
      .slice(0, 15)
      .map(song => ({ ...song.toObject(), reason: `Lo más popular en Sonora según tus preferencias: ${user.genres.join(', ')}` }));
    res.json(recommendations);
  }catch(error){
    res.status(500).json({ error: 'No se pudieron obtener las recomendaciones' });
  }
});

app.get('/admin/songs', checkToken, checkRole('Administrador'), async (req, res) => {
  try{
    const songs = await Song.find().sort({ title: 1 });
    res.json(songs);
  }catch(error){
    res.status(500).json({ error: 'No se pudieron obtener las canciones' });
  }
});

app.patch('/admin/songs/update', checkToken, checkRole('Administrador'), async (req, res) => {
  const { song_id, isActive, title, artist_name, album_name, genres } = req.body;
  if (typeof song_id !== 'string' || song_id === '') {
    return res.status(400).json({ error: 'Falta la canción' });
  }
  const changes = {};
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive debe ser verdadero o falso' });
    }
    changes.isActive = isActive;
  }
  for (const [field, value] of Object.entries({ title, artist_name, album_name })) {
    if (value !== undefined) {
      if (typeof value !== 'string') {
        return res.status(400).json({ error: `El campo ${field} debe ser texto` });
      }
      changes[field] = value;
    }
  }
  if (genres !== undefined) {
    if (!Array.isArray(genres) || !genres.every(g => typeof g === 'string')) {
      return res.status(400).json({ error: 'Los géneros deben ser una lista de textos' });
    }
    changes.genres = genres;
  }
  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ error: 'No se envió ningún cambio' });
  }
  try{
    const song = await Song.findOneAndUpdate({ id: song_id }, { $set: changes }, { new: true, runValidators: true });
    if (!song) {
      return res.status(404).json({ error: 'La canción no existe' });
    }
    res.json(song);
  }catch(error){
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: Object.values(error.errors)[0].message });
    }
    res.status(500).json({ error: 'No se pudo actualizar la canción' });
  }
});

app.get('/admin/users', checkToken, checkRole('Administrador'), async (req, res) => {
  try{
    const users = await User.find({}, { mail: 1, name: 1, rol: 1, artist_name: 1 }).sort({ createdAt: -1 });
    res.json(users);
  }catch(error){
    res.status(500).json({ error: 'No se pudieron obtener los usuarios' });
  }
});

app.patch('/admin/users/role', checkToken, checkRole('Administrador'), async (req, res) => {
  const { user_id, rol } = req.body;
  if (!['Oyente', 'Artista', 'Administrador'].includes(rol)) {
    return res.status(400).json({ error: 'Rol no válido' });
  }
  try{
    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({ error: 'El usuario no existe' });
    }
    if (user.mail === res.locals.user.mail && rol !== 'Administrador') {
      return res.status(400).json({ error: 'No puedes quitarte el rol de administrador a ti mismo' });
    }
    if (rol === 'Artista') {
      let artistName = user.name;
      if (typeof req.body.artist_name === 'string' && req.body.artist_name.trim() !== '') {
        artistName = req.body.artist_name.trim();
      }
      if (!(await Song.exists({ artist_name: artistName }))) {
        return res.status(400).json({ error: `No hay canciones del artista "${artistName}"` });
      }
      user.artist_name = artistName;
    } else {
      user.artist_name = undefined;
    }
    user.rol = rol;
    await user.save();
    res.json({ mensaje: 'Rol actualizado' });
  }catch(error){
    if (error.name === 'CastError') {
      return res.status(400).json({ error: 'Usuario inválido' });
    }
    res.status(500).json({ error: 'No se pudo cambiar el rol' });
  }
});

app.get('/artists/:name', async (req, res) => {
  try{
    const artist = await Artist.findOne({ name: req.params.name });
    res.json({ name: req.params.name, bio: artist ? artist.bio : '' });
  }catch(error){
    res.status(500).json({ error: 'No se pudo obtener el artista' });
  }
});

app.get('/artist/me', checkToken, checkRole('Artista'), async (req, res) => {
  try{
    const user = await User.findOne({ mail: res.locals.user.mail });
    if (!user || !user.artist_name) {
      return res.status(404).json({ error: 'Tu cuenta no está vinculada a un artista' });
    }
    const songs = await Song.find({ artist_name: user.artist_name }).sort({ title: 1 });
    const counts = await Play.aggregate([
      { $match: { song_id: { $in: songs.map(s => s.id) } } },
      { $group: { _id: '$song_id', plays: { $sum: 1 } } },
    ]);
    const artist = await Artist.findOne({ name: user.artist_name });
    res.json({
      artist_name: user.artist_name,
      bio: artist ? artist.bio : '',
      songs: songs.map(s => {
        const count = counts.find(c => c._id === s.id);
        return { ...s.toObject(), plays: count ? count.plays : 0 };
      }),
    });
  }catch(error){
    res.status(500).json({ error: 'No se pudo obtener tu perfil de artista' });
  }
});

app.patch('/artist/bio', checkToken, checkRole('Artista'), async (req, res) => {
  const { bio } = req.body;
  if (typeof bio !== 'string') {
    return res.status(400).json({ error: 'La biografía debe ser texto' });
  }
  try{
    const user = await User.findOne({ mail: res.locals.user.mail });
    if (!user || !user.artist_name) {
      return res.status(404).json({ error: 'Tu cuenta no está vinculada a un artista' });
    }
    await Artist.findOneAndUpdate(
      { name: user.artist_name },
      { $set: { bio } },
      { upsert: true, runValidators: true }
    );
    res.json({ mensaje: 'Biografía guardada' });
  }catch(error){
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: Object.values(error.errors)[0].message });
    }
    res.status(500).json({ error: 'No se pudo guardar la biografía' });
  }
});

const PORT = process.env.PORT;

await connectDB();
await loadSongs();
await loadUsers()
app.listen(PORT, () => {
  console.log("Vicente observando en el puerto " + PORT);
});