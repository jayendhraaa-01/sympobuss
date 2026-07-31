import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import dotenv from 'dotenv';

dotenv.config();

const configuredMongoUrl = process.env.MONGODB_URI;

export async function connectDb() {
  if (configuredMongoUrl) {
    await mongoose.connect(configuredMongoUrl);
    console.log('MongoDB Connected to', configuredMongoUrl);
    return;
  }

  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI is required in production');
  }

  console.log('Falling back to in-memory MongoDB');
  const mongod = await MongoMemoryServer.create();
  const memoryUrl = mongod.getUri();
  await mongoose.connect(memoryUrl);
  console.log('MongoDB Connected to in-memory server');
}
