import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { MedicalRecord } from '../models/MedicalRecord.js';

await connectDatabase();

// Créer Admin
const existingAdmin = await User.findOne({ email: env.admin.email });
if (!existingAdmin) {
  const admin = new User({
    role: 'admin',
    status: 'active',
    email: env.admin.email,
    firstName: env.admin.firstName,
    lastName: env.admin.lastName,
    emailVerifiedAt: new Date()
  });
  await admin.setPassword(env.admin.password);
  await admin.save();
  console.log(`✅ Admin créé: ${env.admin.email} / ${env.admin.password}`);
} else {
  console.log(`ℹ️  Admin existe déjà: ${env.admin.email}`);
}

// Créer Médecin de test
const doctorEmail = 'samarhamdi844@gmail.com';
const existingDoctor = await User.findOne({ email: doctorEmail });
if (!existingDoctor) {
  const doctor = new User({
    role: 'doctor',
    status: 'active',
    email: doctorEmail,
    firstName: 'Dr. Samar',
    lastName: 'Hamdi',
    phone: '25392134',
    emailVerifiedAt: new Date(),
    doctorProfile: {
      specialty: 'Oncologie',
      rppsNumber: '12345678901',
      hospital: 'Hôpital Saint-Louis',
      availability: [
        { dayOfWeek: 1, start: '09:00', end: '17:00' },
        { dayOfWeek: 2, start: '09:00', end: '17:00' },
        { dayOfWeek: 3, start: '09:00', end: '17:00' },
        { dayOfWeek: 4, start: '09:00', end: '17:00' },
        { dayOfWeek: 5, start: '09:00', end: '12:00' }
      ]
    }
  });
  await doctor.setPassword('Doctor@123');
  await doctor.save();
  console.log(`✅ Médecin créé: ${doctorEmail} / Doctor@123`);
} else {
  console.log(`ℹ️  Médecin existe déjà: ${doctorEmail}`);
}

// Créer Patient de test
const patientEmail = 'patient@test.com';
const existingPatient = await User.findOne({ email: patientEmail });
if (!existingPatient) {
  const patient = new User({
    role: 'patient',
    status: 'active',
    email: patientEmail,
    firstName: 'Marie',
    lastName: 'Martin',
    phone: '+33 6 98 76 54 32',
    address: '123 Rue de la Santé, 75013 Paris',
    emailVerifiedAt: new Date(),
    patientProfile: {
      birthDate: new Date('1985-05-15'),
      cancerType: 'Sein',
      diagnosisDate: new Date('2023-01-10'),
      allergies: ['Pénicilline', 'Arachides']
    }
  });
  await patient.setPassword('Patient@123');
  await patient.save();

  // Créer dossier médical pour le patient
  await MedicalRecord.create({
    patient: patient._id,
    diagnosis: 'Cancer du sein stade II',
    cancerType: 'Sein',
    status: 'active',
    timeline: [
      {
        date: new Date('2023-01-10'),
        type: 'diagnosis',
        title: 'Diagnostic initial',
        description: 'Cancer du sein stade II détecté lors d\'une mammographie de routine'
      },
      {
        date: new Date('2023-02-01'),
        type: 'treatment',
        title: 'Début chimiothérapie',
        description: 'Protocole AC-T (Adriamycine, Cyclophosphamide, Taxol)'
      },
      {
        date: new Date(),
        type: 'account',
        title: 'Compte patient créé',
        description: 'Inscription sur la plateforme CancerCare'
      }
    ],
    analyses: [
      {
        title: 'Bilan sanguin complet',
        result: 'Globules blancs: 6500/mm³ (normal), Hémoglobine: 12.5 g/dL (légèrement bas)',
        date: new Date('2024-01-15')
      },
      {
        title: 'Marqueurs tumoraux',
        result: 'CA 15-3: 28 U/mL (normal < 30), CEA: 2.1 ng/mL (normal)',
        date: new Date('2024-01-20')
      }
    ]
  });

  console.log(`✅ Patient créé: ${patientEmail} / Patient@123`);
  console.log(`✅ Dossier médical créé pour le patient`);
} else {
  console.log(`ℹ️  Patient existe déjà: ${patientEmail}`);
}

console.log('\n📋 COMPTES DE TEST DISPONIBLES:');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('👑 ADMIN:');
console.log(`   Email: ${env.admin.email}`);
console.log(`   Mot de passe: ${env.admin.password}`);
console.log('');
console.log('👨⚕️  MÉDECIN:');
console.log('   Email: doctor@test.com');
console.log('   Mot de passe: Doctor@123');
console.log('');
console.log('👤 PATIENT:');
console.log('   Email: patient@test.com');
console.log('   Mot de passe: Patient@123');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

process.exit(0);

