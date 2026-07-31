import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { connectDb } from '../../server/lib/db.js';
import { User } from '../../server/models/User.js';

dotenv.config();

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET is required');
}

const userRedirects = {
  super_admin: '/super-admin/dashboard',
  college_admin: '/college-admin/dashboard',
  transport_admin: '/transport-admin/dashboard',
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  await connectDb();

  let body = req.body;
  if (!body || typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch {
      body = {};
    }
  }

  const { email, password } = body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    return res.status(404).json({ error: 'Invalid Email' });
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    return res.status(401).json({ error: 'Invalid Password' });
  }

  const token = jwt.sign({ sub: user._id.toString(), role: user.role, email: user.email }, jwtSecret, { expiresIn: '8h' });

  return res.status(200).json({
    token,
    redirect: userRedirects[user.role] || '/admin',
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
