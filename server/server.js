import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import { seedAdminUsers } from './seed.js';
import { connectDb } from './lib/db.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/auth', userRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

connectDb()
  .then(async () => {
    await seedAdminUsers();
    app.listen(port, () => {
      console.log(`Backend Running on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB startup failed', err);
    process.exit(1);
  });
  .catch((err) => {
    console.error('MongoDB startup failed', err);
    process.exit(1);
  });
