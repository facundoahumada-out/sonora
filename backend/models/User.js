import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  mail: { type: String, required: [true, 'El correo es obligatorio'], unique: true, trim: true, lowercase: true },
  password: { type: String, required: true, select: false },
  name: { type: String, required: [true, 'El nombre de usuario es obligatorio'], trim: true, minlength: 1, maxlength: [30, 'EL nombre de usuario no puede superar los 30 caracteres.'] },
  rol: { type: String, enum: { values: ['Oyente', 'Artista', 'Administrador'], message: 'Rol no válido' }, default: 'Oyente' },
  genres: { type: [String], default: [] },
}, { timestamps: true });

export default mongoose.model('User', userSchema);