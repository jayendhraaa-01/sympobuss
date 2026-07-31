import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, required: true, enum: ['super_admin', 'college_admin', 'transport_admin'] },
  name: { type: String, default: '' },
  college_id: { type: String, default: null },
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
