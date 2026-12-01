import mongoose from 'mongoose';

const playSchema = new mongoose.Schema({
  user_mail: { type: String, required: true },
  song_id: { type: String, required: true },
  seconds: { type: Number, required: true, min: 0 }},
{ timestamps: true });

playSchema.index({ user_mail: 1, createdAt: -1 });

export default mongoose.model('Play', playSchema);