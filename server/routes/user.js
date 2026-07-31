import dotenv from 'dotenv';
dotenv.config();
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const router = Router();
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET is required');
}

router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing authorization token' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, jwtSecret);
    const userId = typeof decoded === 'object' && decoded !== null && 'sub' in decoded ? decoded.sub : null;
    if (!userId || typeof userId !== 'string') {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const user = await User.findById(userId).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User Not Found' });
    }

    const userObject = user.toObject();
    const profile = {
      id: userObject._id.toString(),
      email: userObject.email,
      name: userObject.name,
      role: userObject.role,
      college_id: userObject.college_id ?? null,
      created_at: userObject.createdAt.toISOString(),
    };

    return res.json({ profile });
  } catch (error) {
    console.error('Me error', error);
    return res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;
