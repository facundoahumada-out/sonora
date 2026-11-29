import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

export const connectDB = () => 
    mongoose.connect(MONGODB_URI, { dbName: 'sonora', maxPoolSize: 10});
