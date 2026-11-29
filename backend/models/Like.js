import mongoose from 'mongoose';

const likeSchema = new mongoose.Schema({
  user_mail: { type: String, required: true },
  song_id: { type: String, required: true },
}, { timestamps: true });

likeSchema.index({ user_mail: 1, song_id: 1 }, { unique: true });

export default mongoose.model('Like', likeSchema);