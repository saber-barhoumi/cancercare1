import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';

await connectDatabase();

const doctor = await User.findOne({ email: 'doctor@test.com', role: 'doctor' });

if (!doctor) {
  console.log('❌ Médecin doctor@test.com introuvable');
  process.exit(1);
}

doctor.status = 'pending_admin';
doctor.emailVerifiedAt = undefined;
if (doctor.doctorProfile) {
  doctor.doctorProfile.validatedAt = undefined;
}
await doctor.save();

console.log('✅ Médecin mis en attente de validation');
console.log(`📧 Email: ${doctor.email}`);
console.log(`📊 Statut: ${doctor.status}`);
console.log('\nVous pouvez maintenant le valider depuis le dashboard admin.');

process.exit(0);
