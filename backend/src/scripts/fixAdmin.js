import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

await connectDatabase();

const admin = await User.findOne({ email: env.admin.email });

if (!admin) {
  console.log('❌ Admin introuvable');
  process.exit(1);
}

admin.status = 'active';
admin.emailVerifiedAt = new Date();
admin.lockedUntil = undefined;
admin.failedLoginAttempts = 0;
await admin.save();

console.log('✅ Compte admin réactivé avec succès');
console.log(`📧 Email: ${admin.email}`);
console.log(`📊 Statut: ${admin.status}`);

process.exit(0);
