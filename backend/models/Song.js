import mongoose from 'mongoose';

const songSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: [true, 'El título es obligatorio'], trim: true },
  artist_name: { type: String, required: [true, 'El artista es obligatorio'], trim: true },
  album_name: String,
  duration: { type: Number, min: 0 },
  cover_image: String,
  audio_url: { type: String, required: true },
  genres: [String],
  isActive: { type: Boolean, default: true },
  plays: { type: Number, default: 0 },
  release_date: String,
  license: { type: String, default: 'Jamendo (Creative Commons)' },
});

export default mongoose.model('Song', songSchema);