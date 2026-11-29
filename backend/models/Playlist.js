import mongoose from 'mongoose';

const playlistSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'El nombre es obligatorio'], trim: true, maxlength: 50 },
  user_mail: { type: String, required: true },
  songs: { type: [String], default: [] },
}, { timestamps: true });

export default mongoose.model('Playlist', playlistSchema);