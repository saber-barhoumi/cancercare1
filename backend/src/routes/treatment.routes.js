import express from 'express';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import { authorize, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { Treatment } from '../models/Treatment.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';

const router = express.Router();

// ── List treatments ───────────────────────────────────────
router.get('/', protect, asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'doctor' && req.query.patientId
      ? { patient: req.query.patientId, doctor: req.user._id }
      : { patient: req.user._id };

  const treatments = await Treatment.find(filter)
    .populate('doctor patient', 'firstName lastName email')
    .sort({ createdAt: -1 });

  res.json({ treatments });
}));

// ── Create treatment (prescribe) ──────────────────────────
router.post('/',
  protect,
  authorize('doctor'),
  validate(z.object({
    body: z.object({
      patientId:     z.string(),
      name:          z.string().min(2),
      dosage:        z.string().optional(),
      frequency:     z.string().optional(),
      duration:      z.string().optional(),
      reminderHours: z.array(z.string()).optional(),
      instructions:  z.string().optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const body = req.validated.body;

    // Verify patient is assigned to this doctor
    const record = await MedicalRecord.findOne({ patient: body.patientId, doctor: req.user._id });
    if (!record) throw new ApiError(404, 'Patient introuvable ou non assigné à ce médecin');

    const treatment = await Treatment.create({
      patient:       body.patientId,
      doctor:        req.user._id,
      name:          body.name,
      dosage:        body.dosage,
      frequency:     body.frequency,
      startsAt:      body.startsAt ? new Date(body.startsAt) : undefined,
      endsAt:        body.endsAt   ? new Date(body.endsAt)   : undefined,
      duration:      body.duration,
      instructions:  body.instructions,
      reminderHours: body.reminderHours || []
    });

    // Add to medical record timeline
    await MedicalRecord.findOneAndUpdate(
      { patient: body.patientId, doctor: req.user._id },
      {
        $push: {
          timeline: {
            date:        new Date(),
            type:        'treatment',
            title:       `Nouveau traitement prescrit : ${body.name}`,
            description: `Par Dr. ${req.user.firstName} ${req.user.lastName}`
          }
        }
      }
    );

    // Notify patient
    await createNotification({
      user:  body.patientId,
      title: 'Nouveau traitement prescrit',
      body:  `Dr. ${req.user.firstName} ${req.user.lastName} vous a prescrit : ${body.name}.`,
      channels: ['in_app', 'email'],
      data:  { treatmentId: String(treatment._id) }
    });

    res.status(201).json({ treatment });
  })
);

// ── Update treatment ──────────────────────────────────────
router.patch('/:id',
  protect,
  authorize('doctor'),
  validate(z.object({
    body: z.object({
      name:          z.string().min(2).optional(),
      dosage:        z.string().optional(),
      frequency:     z.string().optional(),
      startsAt:      z.string().optional(),
      endsAt:        z.string().optional(),
      reminderHours: z.array(z.string()).optional(),
      status:        z.enum(['active', 'stopped', 'completed']).optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const treatment = await Treatment.findOne({ _id: req.params.id, doctor: req.user._id });
    if (!treatment) throw new ApiError(404, 'Traitement introuvable');

    const { name, dosage, frequency, startsAt, endsAt, reminderHours, status } = req.validated.body;
    if (name          !== undefined) treatment.name          = name;
    if (dosage        !== undefined) treatment.dosage        = dosage;
    if (frequency     !== undefined) treatment.frequency     = frequency;
    if (startsAt      !== undefined) treatment.startsAt      = startsAt ? new Date(startsAt) : undefined;
    if (endsAt        !== undefined) treatment.endsAt        = new Date(endsAt);
    if (reminderHours !== undefined) treatment.reminderHours = reminderHours;
    if (status        !== undefined) treatment.status        = status;

    await treatment.save();

    // If stopped, add to timeline
    if (status === 'stopped') {
      await MedicalRecord.findOneAndUpdate(
        { patient: treatment.patient, doctor: req.user._id },
        {
          $push: {
            timeline: {
              date:        new Date(),
              type:        'treatment',
              title:       `Traitement arrêté : ${treatment.name}`,
              description: `Par Dr. ${req.user.firstName} ${req.user.lastName}`
            }
          }
        }
      );
    }

    res.json({ treatment });
  })
);

// ── Stop treatment (quick route) ──────────────────────────
router.patch('/:id/stop', protect, authorize('doctor'), asyncHandler(async (req, res) => {
  const treatment = await Treatment.findOneAndUpdate(
    { _id: req.params.id, doctor: req.user._id },
    { status: 'stopped' },
    { new: true }
  );
  if (!treatment) throw new ApiError(404, 'Traitement introuvable');

  await MedicalRecord.findOneAndUpdate(
    { patient: treatment.patient, doctor: req.user._id },
    {
      $push: {
        timeline: {
          date:        new Date(),
          type:        'treatment',
          title:       `Traitement arrêté : ${treatment.name}`,
          description: `Par Dr. ${req.user.firstName} ${req.user.lastName}`
        }
      }
    }
  );

  res.json({ treatment });
}));

// ── Delete treatment ──────────────────────────────────────
router.delete('/:id', protect, authorize('doctor', 'patient'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role === 'patient') {
    filter.patient = req.user._id;
  } else if (req.user.role === 'doctor') {
    filter.doctor = req.user._id;
  }

  const treatment = await Treatment.findOneAndDelete(filter);
  if (!treatment) throw new ApiError(404, 'Traitement introuvable ou accès refusé');
  
  res.json({ message: 'Traitement supprimé' });
}));

// ── Log adherence (patient) ───────────────────────────────
router.post('/:id/adherence', protect, authorize('patient'), asyncHandler(async (req, res) => {
  const treatment = await Treatment.findOne({ _id: req.params.id, patient: req.user._id });
  if (!treatment) throw new ApiError(404, 'Traitement introuvable');

  treatment.adherence.push({
    date:   new Date(),
    status: req.body.status === 'missed' ? 'missed' : 'taken',
    note:   req.body.note
  });
  await treatment.save();

  res.json({ treatment });
}));

// ── Helper: Professional Prescription PDF ────────────────
async function generatePrescriptionPDF(res, { doctor, patient, treatments, date = new Date() }) {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="ordonnance-${patient.lastName}-${date.getTime()}.pdf"`);
  doc.pipe(res);

  // Layout constants
  const leftCol = 50;
  const rightCol = 350;

  // Header / Hospital Info
  const hospital = doctor.doctorProfile?.hospital || 'Centre Hospitalier Universitaire — CancerCare';
  doc.fillColor('#1e293b').fontSize(16).text(hospital.toUpperCase(), { align: 'center' });
  doc.fontSize(8).fillColor('#64748b').text('Plateforme Médicale Connectée CancerCare', { align: 'center' });
  doc.moveDown(2);

  // Line separator
  doc.moveTo(50, 100).lineTo(545, 100).strokeColor('#e2e8f0').lineWidth(1).stroke();
  doc.moveDown(1.5);

  // Doctor & Date Info
  doc.fillColor('#1e293b').fontSize(11).text('MÉDECIN PRESCRIPTEUR', leftCol, 120, { underline: true });
  doc.fontSize(10).text(`Dr. ${doctor.firstName} ${doctor.lastName}`, leftCol, 140);
  if (doctor.doctorProfile?.specialty) doc.text(doctor.doctorProfile.specialty, leftCol, 155);
  if (doctor.doctorProfile?.rppsNumber) doc.text(`N° RPPS : ${doctor.doctorProfile.rppsNumber}`, leftCol, 170);
  
  doc.fontSize(11).text('DATE DE L\'ORDONNANCE', rightCol, 120, { underline: true });
  doc.fontSize(10).text(date.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }), rightCol, 140);
  doc.moveDown(3.5);

  // Patient Info
  doc.rect(50, 200, 495, 60).fillAndStroke('#f8fafc', '#e2e8f0');
  doc.fillColor('#1e293b').fontSize(11).text('PATIENT', 65, 210, { underline: true });
  doc.fontSize(12).text(`${patient.firstName} ${patient.lastName}`, 65, 230, { bold: true });
  if (patient.patientProfile?.birthDate) {
    const dob = new Date(patient.patientProfile.birthDate).toLocaleDateString('fr-FR');
    doc.fontSize(10).text(`Né(e) le : ${dob}`, rightCol, 230);
  }
  doc.moveDown(3);

  // Prescription Content
  doc.fillColor('#1e293b').fontSize(14).text('PRESCRIPTION', 50, 290, { align: 'center', characterSpacing: 2 });
  doc.moveDown(1);

  treatments.forEach((t, i) => {
    const y = doc.y;
    doc.fillColor('#1e293b').fontSize(11).text(`${i + 1}. ${t.name.toUpperCase()}`, 60, y, { bold: true });
    doc.fontSize(10).fillColor('#475569').text(`   Posologie : ${t.dosage || 'Selon protocole'}`, 60, y + 15);
    doc.text(`   Fréquence : ${t.frequency || 'Non précisé'}`, 60, y + 30);
    if (t.instructions) doc.text(`   Instructions : ${t.instructions}`, 60, y + 45);
    doc.moveDown(4.5);
  });

  // Bottom Area (Signature)
  const bottomY = 650;
  doc.moveTo(350, bottomY).lineTo(530, bottomY).strokeColor('#94a3b8').stroke();
  doc.fontSize(9).fillColor('#64748b').text('Cachet et signature du médecin :', 350, bottomY + 10);
  doc.fontSize(10).fillColor('#1e293b').text(`Dr. ${doctor.firstName} ${doctor.lastName}`, 350, bottomY + 50, { align: 'right' });

  // Footer
  doc.fontSize(8).fillColor('#94a3b8').text(
    'Cette ordonnance est sécurisée et générée via CancerCare. Validité : 3 mois sauf mention contraire.',
    50, 780, { align: 'center' }
  );

  doc.end();
}

// ── Generate single prescription PDF ──────────────────────
router.get('/:id/prescription.pdf', protect, asyncHandler(async (req, res) => {
  const treatment = await Treatment.findById(req.params.id)
    .populate('patient', 'firstName lastName patientProfile phone')
    .populate('doctor', 'firstName lastName doctorProfile');

  if (!treatment) throw new ApiError(404, 'Traitement introuvable');

  // Check access: must be the doctor or the patient
  if (req.user.role === 'patient' && String(treatment.patient._id) !== String(req.user._id)) {
    throw new ApiError(403, 'Accès refusé');
  }
  if (req.user.role === 'doctor' && String(treatment.doctor._id) !== String(req.user._id)) {
    throw new ApiError(403, 'Accès refusé');
  }

  await generatePrescriptionPDF(res, {
    doctor: treatment.doctor,
    patient: treatment.patient,
    treatments: [treatment]
  });

  // Save reference if it's new
  MedicalRecord.findOneAndUpdate(
    { patient: treatment.patient._id },
    { $push: { prescriptions: { title: `Ordonnance — ${treatment.name}`, issuedAt: new Date() } } }
  ).catch(() => undefined);
}));

// ── Generate full prescription PDF (All active) ───────────
router.get('/full-prescription.pdf', protect, asyncHandler(async (req, res) => {
  const patientId = req.user.role === 'patient' ? req.user._id : req.query.patientId;
  if (!patientId) throw new ApiError(400, 'Patient ID requis');

  const treatments = await Treatment.find({ patient: patientId, status: 'active' })
    .populate('doctor', 'firstName lastName doctorProfile')
    .populate('patient', 'firstName lastName patientProfile');

  if (!treatments.length) throw new ApiError(404, 'Aucun traitement actif trouvé');

  // In this simplified version, we use the first treatment's doctor as the "prescribing doctor" for the header
  const doctor = treatments[0].doctor;
  const patient = treatments[0].patient;

  await generatePrescriptionPDF(res, {
    doctor,
    patient,
    treatments
  });
}));

// ── Send prescription PDF to patient by notification ─────
router.post('/:id/send-prescription', protect, authorize('doctor'), asyncHandler(async (req, res) => {
  const treatment = await Treatment.findOne({ _id: req.params.id, doctor: req.user._id })
    .populate('patient', 'firstName lastName email');
  if (!treatment) throw new ApiError(404, 'Traitement introuvable');

  await createNotification({
    user:  treatment.patient._id,
    title: 'Ordonnance disponible',
    body:  `Dr. ${req.user.firstName} ${req.user.lastName} vous a envoyé une ordonnance pour : ${treatment.name}. Téléchargez-la depuis votre espace patient.`,
    data:  { treatmentId: String(treatment._id), action: 'download_prescription' }
  });

  res.json({ message: 'Ordonnance envoyée au patient avec succès' });
}));

export default router;
