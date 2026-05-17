import express from 'express';
import XLSX from 'xlsx';
import { z } from 'zod';
import { authorize, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { Appointment } from '../models/Appointment.js';
import { AuditLog } from '../models/AuditLog.js';
import { Message } from '../models/Message.js';
import { MedicalDocument } from '../models/MedicalDocument.js';
import { Resource } from '../models/Resource.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendEmail } from '../config/mailer.js';

const router = express.Router();
router.use(protect, authorize('admin'));

router.get('/dashboard', asyncHandler(async (req, res) => {
  const [users, patients, doctors, activeDoctors, appointments, messages, pendingDoctors, documents, mri, scans, prescriptions, ocrFailures, resources] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'patient' }),
    User.countDocuments({ role: 'doctor' }),
    User.countDocuments({ role: 'doctor', status: 'active' }),
    Appointment.countDocuments(),
    Message.countDocuments(),
    User.countDocuments({ role: 'doctor', status: 'pending_admin' }),
    MedicalDocument.countDocuments(),
    MedicalDocument.countDocuments({ documentType: 'mri' }),
    MedicalDocument.countDocuments({ documentType: 'ct_scan' }),
    MedicalDocument.countDocuments({ documentType: 'prescription' }),
    MedicalDocument.countDocuments({ status: 'failed' }),
    Resource.countDocuments()
  ]);
  res.json({
    stats: {
      users,
      patients,
      doctors,
      activeDoctors,
      appointments,
      messages,
      pendingDoctors,
      documents,
      mri,
      scans,
      prescriptions,
      ocrFailures,
      resources
    }
  });
}));

router.get('/documents/stats', asyncHandler(async (req, res) => {
  const byType = await MedicalDocument.aggregate([{ $group: { _id: '$documentType', count: { $sum: 1 } } }]);
  const byStatus = await MedicalDocument.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const latestFailures = await MedicalDocument.find({ status: 'failed' }).sort({ updatedAt: -1 }).limit(20).select('originalName documentType error updatedAt');
  res.json({ byType, byStatus, latestFailures });
}));

router.post('/users',
  validate(z.object({
    body: z.object({
      firstName: z.string().min(2),
      lastName: z.string().min(2),
      email: z.string().email(),
      role: z.enum(['patient', 'doctor', 'admin'])
    })
  })),
  asyncHandler(async (req, res) => {
    const exists = await User.findOne({ email: req.validated.body.email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: 'Un utilisateur avec cet email existe déjà' });
    }

    const user = new User({
      ...req.validated.body,
      status: req.validated.body.role === 'doctor' ? 'pending_admin' : 'active',
      emailVerifiedAt: new Date()
    });
    await user.setPassword('CancerCare@2026');
    await user.save();

    res.status(201).json({ message: 'Utilisateur créé', user });
  })
);

router.patch('/users/:id',
  validate(z.object({
    body: z.object({
      firstName: z.string().min(2).optional(),
      lastName: z.string().min(2).optional(),
      email: z.string().email().optional(),
      role: z.enum(['patient', 'doctor', 'admin']).optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable' });
    }

    Object.assign(user, req.validated.body);
    await user.save();

    res.json({ message: 'Utilisateur mis à jour', user });
  })
);

router.patch('/doctors/:id/validate', asyncHandler(async (req, res) => {
  const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' });
  if (!doctor) {
    return res.status(404).json({ message: 'Médecin introuvable' });
  }

  doctor.status = 'active';
  if (!doctor.emailVerifiedAt) doctor.emailVerifiedAt = new Date();
  if (doctor.doctorProfile) {
    doctor.doctorProfile.validatedAt = new Date();
  }
  await doctor.save();

  await sendEmail({
    to: doctor.email,
    subject: 'Votre compte médecin a été validé - CancerCare',
    html: `
      <h2>Félicitations Dr. ${doctor.lastName} !</h2>
      <p>Votre compte médecin sur CancerCare a été validé par l'administration.</p>
      <p>Vous pouvez maintenant accéder à toutes les fonctionnalités de la plateforme.</p>
      <p><a href="${process.env.FRONTEND_URL || 'http://localhost:4200'}/login">Se connecter</a></p>
    `
  });

  res.json({ message: 'Médecin validé avec succès', doctor });
}));

router.patch('/users/:id/status', 
  validate(z.object({ body: z.object({ status: z.enum(['active', 'suspended']) }) })), 
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable' });
    }

    user.status = req.validated.body.status;
    await user.save();

    res.json({ message: `Utilisateur ${req.validated.body.status === 'active' ? 'activé' : 'suspendu'}`, user });
  })
);

router.get('/logs', asyncHandler(async (req, res) => {
  const logs = await AuditLog.find().populate('actor', 'firstName lastName email role').sort({ createdAt: -1 }).limit(200);
  res.json({ logs });
}));

router.get('/exports/users.xlsx', asyncHandler(async (req, res) => {
  const users = await User.find().lean();
  const rows = users.map((user) => ({
    email: user.email,
    role: user.role,
    status: user.status,
    firstName: user.firstName,
    lastName: user.lastName,
    createdAt: user.createdAt
  }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Utilisateurs');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="cancercare-users.xlsx"');
  res.send(buffer);
}));

export default router;
