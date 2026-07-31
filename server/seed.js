import bcrypt from 'bcrypt';
import { User } from './models/User.js';

const demoUsers = [
  { email: 'superadmin@symobus.in', password: 'SuperAdmin@123', role: 'super_admin', name: 'Super Admin', college_id: null },
  { email: 'psgadmin@symobus.in', password: 'CollegeAdmin@123', role: 'college_admin', name: 'College Admin', college_id: '11111111-1111-1111-1111-111111111101' },
  { email: 'transportadmin@symobus.in', password: 'TransportAdmin@123', role: 'transport_admin', name: 'Transport Admin', college_id: null },
];

export async function seedAdminUsers() {
  for (const user of demoUsers) {
    const existing = await User.findOne({ email: user.email.toLowerCase() });
    if (!existing) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      await User.create({ email: user.email.toLowerCase(), passwordHash, role: user.role, name: user.name, college_id: user.college_id });
      console.log(`Seeded user: ${user.email}`);
      continue;
    }

    const updates = {};
    if (existing.role !== user.role) updates.role = user.role;
    if (existing.name !== user.name) updates.name = user.name;
    if (existing.college_id !== user.college_id) updates.college_id = user.college_id;

    if (Object.keys(updates).length > 0) {
      await User.updateOne({ _id: existing._id }, { $set: updates });
      console.log(`Updated user: ${user.email}`);
    }
  }
}
