import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import JWTService from './jwt.js';
import { db, connectDB } from './db.js';
import { loadSongs } from './seeding.js'
const app = express();
const saltRounds = 10;

app.use(cors()); 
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
    const checkMail=await db.collection('users').findOne({mail: mail});
    if (checkMail){
      return res.status(409).json({ error: 'El correo ya está registrado' });
    }
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    await db.collection('users').insertOne({ mail: mail, password: passwordHash, rol: 'Oyente', name:name, genres: []});
    const newUser={mail:mail, rol:'Oyente', name:name};
    const jwtService = new JWTService();
    const generatedToken = jwtService.generateJWT(newUser);
    res.status(201).json({ mensaje: 'Usuario registrado con éxito', token: generatedToken});
  } catch (error) {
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
    const searchUser = await db.collection('users').findOne({ mail });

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
 
const checkToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(403).json({ error: 'Falta token' });
  
  const token = authHeader.split(' ')[1]; 
  const jwtService = new JWTService();
  
  try {
    const user = jwtService.decodeJWT(token);
    res.locals.user = user; 
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

app.get('/protected', checkToken, (req, res) => { 
  const user = res.locals.user;
  res.json({ mensaje: "Usuario confirmado", user: user });
});

app.patch('/user/preferences', checkToken, async (req,res)=> {
  const {genres}=req.body;
  const user=res.locals.user;
  try{
    await db.collection('users').updateOne({mail: user.mail}, {$set: {genres: genres}});
    res.json({mensaje: 'Géneros guardados'});
  }catch(error){
    console.error(error);
    res.status(500).json({error: 'Error al guardar los géneros'})
  }
});

app.get('/songs', async(req,res)=>{
  try{
    const songs=await db.collection('songs').find({isActive:true}).toArray();
    res.json(songs);
  }catch(error){
    res.status(500).json({error: "No se pudieron obtener las canciones"});
  }
});
app.post('/user/likes', async (req, res) => {
  try{
    await db.collection('likes').updateOne(req.body, { $set: req.body }, { upsert: true });
    res.json('ok');
  }catch(error){
    res.status(500).json({error: "Error al asignar like"})
  }
});

app.delete('/user/likes', async (req, res) => {
  try{
    await db.collection('likes').deleteOne(req.body);
    res.json('ok');
  }catch(error){
    res.status(500).json({error: "No se pudo eliminar like"})
  }
});

app.get('/user/likes/:mail', async (req, res) => {
  try{
    const likes = await db.collection('likes').find({ user_mail: req.params.mail }).toArray();
    res.json(likes);
  }catch(error){
    res.status(500).json({error: "No se pudo importar los likes"})
  }
});

app.post('/user/playlists', async (req, res) => {
  try{
    const playlistId = Date.now().toString();
    await db.collection('playlists').insertOne({ _id: playlistId, name: req.body.name, user_mail: req.body.user_mail, songs: [] });
    res.json({ id: playlistId });
  }catch(error){
    res.status(500).json({error: "No se pudo crear la playlist"})
  }
});

app.get('/user/playlists/:mail', async (req, res) => {
  try{
    const playlists = await db.collection('playlists').find({ user_mail: req.params.mail }).toArray();
    res.json(playlists);
  }catch(error){
    res.status(500).json({error: "No se pudo importar la playlist"})
  }
});

app.post('/user/playlists/add-song', async (req, res) => {
  try{
    await db.collection('playlists').updateOne({ _id: req.body.playlist_id }, { $addToSet: { songs: req.body.song_id } });
    res.json('ok');
  }catch(error){
    res.status(500).json({error: "No se pudo añadir a playlist"})
  }
});

app.post('/user/playlists/remove-song', async (req, res) => {
  try{
    await db.collection('playlists').updateOne({ _id: req.body.playlist_id }, { $pull: { songs: req.body.song_id } });
    res.json('ok');
  }catch(error){
    res.status(500).json({error: "No se pudo eliminar de playlist"})
  }
});

const PORT = process.env.PORT;

await connectDB();
await db.collection('users').createIndex({ mail: 1 }, { unique: true });
await db.collection('songs').createIndex({ id: 1 }, { unique: true });
await loadSongs();
app.listen(PORT, () => {
  console.log("Vicente observando en el puerto " + PORT);
});