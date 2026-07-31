import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { connectDb } from '../../server/lib/db.js';
import { User } from '../../server/models/User.js';

dotenv.config();

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET is required');
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  await connectDb();

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const userId = typeof decoded === 'object' && decoded !== null && 'sub' in decoded ? decoded.sub : null;
  if (!userId || typeof userId !== 'string') {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    return res.status(404).json({ error: 'User Not Found' });
  }

  return res.status(200).json({
    profile: {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      college_id: user.college_id ?? null,
      created_at: user.createdAt.toISOString(),
    },
  });
}
