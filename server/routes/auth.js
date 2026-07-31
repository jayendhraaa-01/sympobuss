import dotenv from 'dotenv';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { User } from '../models/User.js';

dotenv.config();

const router = Router();
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET is required');
}

const userRedirects = {
  super_admin: '/super-admin/dashboard',
  college_admin: '/college-admin/dashboard',
  transport_admin: '/transport-admin/dashboard',
};

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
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

    const userObject = user.toObject();
    console.log('Auth login:', { email: userObject.email, college_id: userObject.college_id });

    const token = jwt.sign({ sub: user._id.toString(), role: user.role, email: user.email }, jwtSecret, { expiresIn: '8h' });

    return res.json({
      token,
      redirect: userRedirects[user.role] || '/admin',
      profile: {
        id: userObject._id.toString(),
        email: userObject.email,
        name: userObject.name,
        role: userObject.role,
        college_id: userObject.college_id ?? null,
        created_at: userObject.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('Login error', error);
    return res.status(500).json({ error: 'JWT Error' });
  }
});

export default router;
