import mongoose from 'mongoose';

const artistSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  bio: { type: String, default: '', trim: true, maxlength: [1000, 'La biografía no puede superar los 1000 caracteres'] },
}, { timestamps: true });

export default mongoose.model('Artist', artistSchema);
