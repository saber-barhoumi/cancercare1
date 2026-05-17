import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { Treatment } from '../models/Treatment.js';
import { Appointment } from '../models/Appointment.js';
import { Message } from '../models/Message.js';
import { MedicalDocument } from '../models/MedicalDocument.js';

async function clearDatabase() {
  try {
    await mongoose.connect(env.mongoUri);
    console.log('✅ Connecté à MongoDB');

    // Supprimer tous les utilisateurs sauf admin
    const result = await User.deleteMany({ role: { $ne: 'admin' } });
    console.log(`🗑️  ${result.deletedCount} utilisateurs supprimés`);

    // Supprimer toutes les données associées
    await MedicalRecord.deleteMany({});
    console.log('🗑️  Dossiers médicaux supprimés');

    await Treatment.deleteMany({});
    console.log('🗑️  Traitements supprimés');

    await Appointment.deleteMany({});
    console.log('🗑️  Rendez-vous supprimés');

    await Message.deleteMany({});
    console.log('🗑️  Messages supprimés');

    await MedicalDocument.deleteMany({});
    console.log('🗑️  Documents médicaux supprimés');

    console.log('\n✅ Base de données nettoyée avec succès !');
    console.log('Vous pouvez maintenant créer de nouveaux comptes.\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

clearDatabase();
