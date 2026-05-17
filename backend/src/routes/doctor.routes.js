import express from 'express';
import multer from 'multer';
import path from 'path';
import PDFDocument from 'pdfkit';
import XLSX from 'xlsx';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authorize, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { Appointment } from '../models/Appointment.js';
import { MedicalDocument } from '../models/MedicalDocument.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { Message } from '../models/Message.js';
import { Treatment } from '../models/Treatment.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';

const router = express.Router();
const auth = [protect, authorize('doctor')];

// ── Multer setup ──────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB max
});

// ── Dashboard ─────────────────────────────────────────────
router.get('/', protect, asyncHandler(async (req, res) => {
  const doctors = await User.find({ role: 'doctor' })
    .select('firstName lastName email phone doctorProfile avatarUrl')
    .sort({ lastName: 1, firstName: 1 });
  res.json({ doctors });
}));

router.get('/dashboard', ...auth, asyncHandler(async (req, res) => {
  const doctorId = req.user._id;
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayEnd   = new Date(now); todayEnd.setHours(23, 59, 59, 999);
  const weekAgo    = new Date(now - 7  * 86400000);
  const monthAgo   = new Date(now - 30 * 86400000);

  // Get patient IDs assigned to this doctor for alert filtering
  const assignedPatientIds = (
    await MedicalRecord.find({ doctor: doctorId }).select('patient').lean()
  ).map(r => r.patient);

  const [
    patientCount,
    todayAppointments,
    weekCount,
    monthCount,
    pendingAppointments,
    urgentDocs
  ] = await Promise.all([
    MedicalRecord.countDocuments({ doctor: doctorId, status: 'active' }),
    Appointment.find({ doctor: doctorId, startsAt: { $gte: todayStart, $lte: todayEnd } })
      .populate('patient', 'firstName lastName avatarUrl')
      .sort({ startsAt: 1 }),
    Appointment.countDocuments({ doctor: doctorId, startsAt: { $gte: weekAgo }, status: 'done' }),
    Appointment.countDocuments({ doctor: doctorId, startsAt: { $gte: monthAgo }, status: 'done' }),
    Appointment.find({ doctor: doctorId, status: 'requested' })
      .populate('patient', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 })
      .limit(10),
    MedicalDocument.find({
      patient: { $in: assignedPatientIds },
      riskLevel: { $in: ['urgent', 'warning'] },
      doctorAlertStatus: 'in_progress'
    })
      .populate('patient', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(10)
  ]);

  res.json({
    stats: {
      activePatients: patientCount,
      todayAppointmentsCount: todayAppointments.length,
      weekConsultations: weekCount,
      monthConsultations: monthCount,
      pendingRequests: pendingAppointments.length,
      urgentAlerts: urgentDocs.length
    },
    todayAppointments,
    pendingAppointments,
    urgentAlerts: urgentDocs
  });
}));

// ── Patients list (search + filter) ──────────────────────
router.get('/patients', ...auth, asyncHandler(async (req, res) => {
  const { status, search } = req.query;

  // Validate status if provided
  if (status && !['active', 'remission', 'deceased'].includes(status)) {
    throw new ApiError(422, 'Statut invalide. Valeurs acceptées : active, remission, deceased');
  }

  const filter = { doctor: req.user._id };
  if (status) filter.status = status;

  let records = await MedicalRecord.find(filter)
    .populate('patient', 'firstName lastName email phone patientProfile avatarUrl')
    .sort({ updatedAt: -1 });

  // Search by name, email or record number
  if (search) {
    const term = search.toLowerCase();
    records = records.filter(r => {
      const p = r.patient;
      if (!p) return false;
      return (
        p.firstName?.toLowerCase().includes(term) ||
        p.lastName?.toLowerCase().includes(term) ||
        p.email?.toLowerCase().includes(term) ||
        String(r._id).includes(term)
      );
    });
  }

  res.json({ patients: records, total: records.length });
}));

// Search any patient by email or phone
router.get('/patients/search', ...auth, asyncHandler(async (req, res) => {
  const { query } = req.query;
  if (!query) throw new ApiError(400, 'Requête de recherche vide');

  const patients = await User.find({
    role: 'patient',
    $or: [
      { email: { $regex: query, $options: 'i' } },
      { phone: { $regex: query, $options: 'i' } },
      { firstName: { $regex: query, $options: 'i' } },
      { lastName: { $regex: query, $options: 'i' } }
    ]
  }).sort({ lastName: 1, firstName: 1 }).limit(5);

  res.json({ patients });
}));

// ── Assign / add patient by email ────────────────────────
router.post('/patients', ...auth,
  validate(z.object({
    body: z.object({
      email: z.string().email(),
      diagnosis: z.string().optional(),
      cancerType: z.string().optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const patient = await User.findOne({ email: req.validated.body.email, role: 'patient' });
    if (!patient) throw new ApiError(404, 'Patient introuvable avec cet email');

    // Find if record exists (even if it belongs to another doctor)
    let record = await MedicalRecord.findOne({ patient: patient._id });

    if (record) {
      if (record.doctor && String(record.doctor) === String(req.user._id)) {
        throw new ApiError(409, 'Ce patient est déjà assigné à vous');
      }
      // Reassign to current doctor
      record.doctor = req.user._id;
      if (req.validated.body.diagnosis) record.diagnosis = req.validated.body.diagnosis;
      if (req.validated.body.cancerType) record.cancerType = req.validated.body.cancerType;
      record.timeline.push({
        date: new Date(),
        type: 'doctor',
        title: 'Nouveau médecin traitant assigné',
        description: `Dr. ${req.user.firstName} ${req.user.lastName}`
      });
      await record.save();
    } else {
      record = await MedicalRecord.create({
        patient: patient._id,
        doctor: req.user._id,
        diagnosis: req.validated.body.diagnosis,
        cancerType: req.validated.body.cancerType,
        timeline: [{
          date: new Date(),
          type: 'doctor',
          title: 'Médecin traitant assigné',
          description: `Dr. ${req.user.firstName} ${req.user.lastName}`
        }]
      });
    }

    if (!patient.patientProfile) patient.patientProfile = {};
    patient.patientProfile.treatingDoctor = req.user._id;
    await patient.save();

    await createNotification({
      user: patient._id,
      title: 'Médecin traitant assigné',
      body: `Dr. ${req.user.firstName} ${req.user.lastName} est maintenant votre médecin traitant.`,
      channels: ['in_app', 'email'],
      data: { doctorId: String(req.user._id) }
    });

    res.status(201).json({ record });
  })
);

// ── Get full patient record ───────────────────────────────
router.get('/patients/:patientId/record', ...auth, asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findOne({
    patient: req.params.patientId,
    doctor: req.user._id
  }).populate('patient', 'firstName lastName email phone patientProfile avatarUrl');

  if (!record) throw new ApiError(404, 'Dossier introuvable');

  const [treatments, appointments, documents] = await Promise.all([
    Treatment.find({ patient: req.params.patientId, doctor: req.user._id }).sort({ createdAt: -1 }),
    Appointment.find({ patient: req.params.patientId, doctor: req.user._id })
      .sort({ startsAt: -1 })
      .limit(20),
    MedicalDocument.find({ patient: req.params.patientId })
      .select('-extractedTextEncrypted -analysisEncrypted')
      .sort({ createdAt: -1 })
  ]);

  res.json({ record, treatments, appointments, documents });
}));

// ── Update patient info ───────────────────────────────────
router.patch('/patients/:patientId', ...auth,
  validate(z.object({
    body: z.object({
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      phone: z.string().optional(),
      address: z.string().optional(),
      birthDate: z.string().optional(),
      allergies: z.array(z.string()).optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const record = await MedicalRecord.findOne({ patient: req.params.patientId, doctor: req.user._id });
    if (!record) throw new ApiError(404, 'Patient non assigné');

    const patient = await User.findById(req.params.patientId);
    if (!patient) throw new ApiError(404, 'Patient introuvable');

    const { firstName, lastName, phone, address, birthDate, allergies } = req.validated.body;
    if (firstName) patient.firstName = firstName;
    if (lastName) patient.lastName = lastName;
    if (phone) patient.phone = phone;
    if (address) patient.address = address;
    if (birthDate || allergies) {
      if (!patient.patientProfile) patient.patientProfile = {};
      if (birthDate) patient.patientProfile.birthDate = new Date(birthDate);
      if (allergies) patient.patientProfile.allergies = allergies;
    }
    await patient.save();

    res.json({ patient });
  })
);

// ── Delete patient assignment ─────────────────────────────
router.delete('/patients/:patientId', ...auth, asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findOneAndDelete({ patient: req.params.patientId, doctor: req.user._id });
  if (!record) throw new ApiError(404, 'Patient non assigné');

  await createNotification({
    user: req.params.patientId,
    title: 'Médecin traitant retiré',
    body: `Dr. ${req.user.firstName} ${req.user.lastName} n'est plus votre médecin traitant.`,
    data: {}
  });

  res.json({ message: 'Patient retiré avec succès' });
}));

// ── Update medical record ─────────────────────────────────
router.patch('/patients/:patientId/record', ...auth,
  validate(z.object({
    body: z.object({
      diagnosis: z.string().optional(),
      cancerType: z.string().optional(),
      status: z.enum(['active', 'remission', 'deceased']).optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const record = await MedicalRecord.findOneAndUpdate(
      { patient: req.params.patientId, doctor: req.user._id },
      {
        ...req.validated.body,
        $push: {
          timeline: {
            date: new Date(),
            type: 'update',
            title: 'Dossier mis à jour',
            description: `Par Dr. ${req.user.firstName} ${req.user.lastName}`
          }
        }
      },
      { new: true }
    ).populate('patient', 'firstName lastName email');

    if (!record) throw new ApiError(404, 'Dossier introuvable');
    res.json({ record });
  })
);

// ── Add analysis to record ────────────────────────────────
router.post('/patients/:patientId/record/analyses', ...auth,
  validate(z.object({
    body: z.object({
      title: z.string().min(1),
      result: z.string().min(1),
      date: z.string().optional(),
      fileUrl: z.string().optional(),
      bloodPressure: z.string().optional(),
      heartRate: z.string().optional(),
      temperature: z.string().optional(),
      bloodSugar: z.string().optional(),
      weight: z.string().optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const record = await MedicalRecord.findOne({
      patient: req.params.patientId,
      doctor: req.user._id
    });
    if (!record) throw new ApiError(404, 'Dossier introuvable');

    const analysis = {
      title: req.validated.body.title,
      result: req.validated.body.result,
      date: req.validated.body.date ? new Date(req.validated.body.date) : new Date(),
      fileUrl: req.validated.body.fileUrl,
      bloodPressure: req.validated.body.bloodPressure,
      heartRate: req.validated.body.heartRate,
      temperature: req.validated.body.temperature,
      bloodSugar: req.validated.body.bloodSugar,
      weight: req.validated.body.weight
    };

    record.analyses.push(analysis);
    record.timeline.push({
      date: new Date(),
      type: 'analysis',
      title: `Analyse ajoutée : ${analysis.title}`,
      description: `Par Dr. ${req.user.firstName} ${req.user.lastName}`
    });
    await record.save();

    res.status(201).json({ record });
  })
);

// ── Upload medical attachment to record ───────────────────
router.post('/patients/:patientId/record/attachments', ...auth,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(422, 'Aucun fichier reçu. Utilisez le champ "file".');

    const record = await MedicalRecord.findOne({
      patient: req.params.patientId,
      doctor: req.user._id
    });
    if (!record) throw new ApiError(404, 'Dossier introuvable');

    const fileUrl = `/uploads/${req.file.filename}`;
    const label = req.body.label || req.file.originalname;

    record.attachments.push({
      label,
      fileUrl,
      mimeType: req.file.mimetype,
      uploadedBy: req.user._id
    });
    record.timeline.push({
      date: new Date(),
      type: 'document',
      title: `Fichier médical ajouté : ${label}`,
      description: `Par Dr. ${req.user.firstName} ${req.user.lastName}`
    });
    await record.save();

    // Also create a MedicalDocument entry
    const docType = req.body.documentType || 'other';
    const document = await MedicalDocument.create({
      patient: req.params.patientId,
      uploadedBy: req.user._id,
      documentType: ['prescription', 'mri', 'ct_scan', 'analysis', 'other'].includes(docType) ? docType : 'other',
      originalName: req.file.originalname,
      fileUrl,
      mimeType: req.file.mimetype,
      size: req.file.size
    });

    // Notify patient
    await createNotification({
      user: req.params.patientId,
      title: 'Nouveau document médical partagé',
      body: `Dr. ${req.user.firstName} ${req.user.lastName} a partagé avec vous : ${label}`,
      channels: ['in_app', 'email'],
      data: { documentId: String(document._id) }
    });

    res.status(201).json({ record, document });
  })
);

// ── Patient treatments history ────────────────────────────
router.get('/patients/:patientId/treatments', ...auth, asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findOne({ patient: req.params.patientId, doctor: req.user._id });
  if (!record) throw new ApiError(404, 'Patient non assigné');

  const treatments = await Treatment.find({ patient: req.params.patientId, doctor: req.user._id }).sort({ createdAt: -1 });
  res.json({ treatments });
}));

// ── Create treatment prescription ─────────────────────────
router.post('/patients/:patientId/treatments', ...auth,
  validate(z.object({
    body: z.object({
      name: z.string().min(1),
      dosage: z.string().min(1),
      frequency: z.string().min(1),
      duration: z.string().optional(),
      startsAt: z.string().optional(),
      endsAt: z.string().optional(),
      reminderHours: z.array(z.string()).optional(),
      instructions: z.string().optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const record = await MedicalRecord.findOne({ patient: req.params.patientId, doctor: req.user._id });
    if (!record) throw new ApiError(404, 'Patient non assigné');

    const treatment = await Treatment.create({
      patient: req.params.patientId,
      doctor: req.user._id,
      name: req.validated.body.name,
      dosage: req.validated.body.dosage,
      frequency: req.validated.body.frequency,
      startsAt: req.validated.body.startsAt ? new Date(req.validated.body.startsAt) : new Date(),
      endsAt: req.validated.body.endsAt ? new Date(req.validated.body.endsAt) : undefined,
      reminderHours: req.validated.body.reminderHours || [],
      status: 'active'
    });

    record.timeline.push({
      date: new Date(),
      type: 'treatment',
      title: `Traitement prescrit : ${treatment.name}`,
      description: `${treatment.dosage} - ${treatment.frequency}`
    });
    await record.save();

    const patient = await User.findById(req.params.patientId);
    await createNotification({
      user: req.params.patientId,
      title: 'Nouveau traitement prescrit',
      body: `Dr. ${req.user.firstName} ${req.user.lastName} vous a prescrit : ${treatment.name}`,
      channels: ['in_app', 'email'],
      data: { treatmentId: String(treatment._id) }
    });

    // Generate prescription PDF
    const doc = new PDFDocument({ margin: 48 });
    const chunks = [];
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', async () => {
      const pdfBuffer = Buffer.concat(chunks);
      const filename = `ordonnance-${Date.now()}.pdf`;
      const fs = await import('fs/promises');
      await fs.writeFile(path.join(env.uploadDir, filename), pdfBuffer);

      // Create medical document entry
      await MedicalDocument.create({
        patient: req.params.patientId,
        uploadedBy: req.user._id,
        documentType: 'prescription',
        originalName: filename,
        fileUrl: `/uploads/${filename}`,
        mimeType: 'application/pdf',
        size: pdfBuffer.length
      });

      res.status(201).json({ treatment, prescriptionUrl: `/uploads/${filename}` });
    });

    doc.fontSize(20).text('ORDONNANCE MÉDICALE', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12)
      .text(`Dr. ${req.user.firstName} ${req.user.lastName}`, { align: 'left' })
      .text(`${req.user.doctorProfile?.specialty || 'Médecin'}`, { align: 'left' })
      .text(`RPPS: ${req.user.doctorProfile?.rppsNumber || 'N/A'}`, { align: 'left' })
      .text(`${req.user.doctorProfile?.hospital || ''}`, { align: 'left' });
    doc.moveDown();
    doc.text(`Date : ${new Date().toLocaleDateString('fr-FR')}`);
    doc.moveDown();
    doc.fontSize(14).text('PATIENT', { underline: true });
    doc.fontSize(12)
      .text(`Nom : ${patient.firstName} ${patient.lastName}`)
      .text(`Email : ${patient.email}`);
    doc.moveDown();
    doc.fontSize(14).text('PRESCRIPTION', { underline: true });
    doc.fontSize(12)
      .text(`Médicament : ${treatment.name}`)
      .text(`Dosage : ${treatment.dosage}`)
      .text(`Fréquence : ${treatment.frequency}`);
    if (req.validated.body.duration) doc.text(`Durée : ${req.validated.body.duration}`);
    if (req.validated.body.instructions) {
      doc.moveDown();
      doc.text(`Instructions : ${req.validated.body.instructions}`);
    }
    doc.moveDown(2);
    doc.fontSize(10).text(`Signature : Dr. ${req.user.firstName} ${req.user.lastName}`, { align: 'right' });
    doc.end();
  })
);

// ── Update treatment ──────────────────────────────────────
router.patch('/patients/:patientId/treatments/:treatmentId', ...auth,
  validate(z.object({
    body: z.object({
      name: z.string().optional(),
      dosage: z.string().optional(),
      frequency: z.string().optional(),
      status: z.enum(['active', 'stopped', 'completed']).optional(),
      endsAt: z.string().optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const record = await MedicalRecord.findOne({ patient: req.params.patientId, doctor: req.user._id });
    if (!record) throw new ApiError(404, 'Patient non assigné');

    const treatment = await Treatment.findOneAndUpdate(
      { _id: req.params.treatmentId, patient: req.params.patientId, doctor: req.user._id },
      req.validated.body,
      { new: true }
    );
    if (!treatment) throw new ApiError(404, 'Traitement introuvable');

    await createNotification({
      user: req.params.patientId,
      title: 'Traitement modifié',
      body: `Votre traitement ${treatment.name} a été mis à jour`,
      data: { treatmentId: String(treatment._id) }
    });

    res.json({ treatment });
  })
);

// ── Delete treatment ──────────────────────────────────────
router.delete('/patients/:patientId/treatments/:treatmentId', ...auth, asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findOne({ patient: req.params.patientId, doctor: req.user._id });
  if (!record) throw new ApiError(404, 'Patient non assigné');

  const treatment = await Treatment.findOneAndDelete({
    _id: req.params.treatmentId,
    patient: req.params.patientId,
    doctor: req.user._id
  });
  if (!treatment) throw new ApiError(404, 'Traitement introuvable');

  await createNotification({
    user: req.params.patientId,
    title: 'Traitement supprimé',
    body: `Le traitement ${treatment.name} a été supprimé`,
    data: {}
  });

  res.json({ message: 'Traitement supprimé avec succès' });
}));

// ── Appointments (planning) ───────────────────────────────
router.get('/appointments', ...auth, asyncHandler(async (req, res) => {
  const { status, from, to } = req.query;

  if (status && !['requested', 'confirmed', 'cancelled', 'refused', 'done'].includes(status)) {
    throw new ApiError(422, 'Statut invalide. Valeurs acceptées : requested, confirmed, cancelled, refused, done');
  }

  const filter = { doctor: req.user._id };
  if (status) filter.status = status;
  if (from || to) {
    filter.startsAt = {};
    if (from) filter.startsAt.$gte = new Date(from);
    if (to)   filter.startsAt.$lte = new Date(to);
  }

  const appointments = await Appointment.find(filter)
    .populate('patient', 'firstName lastName email avatarUrl')
    .sort({ startsAt: 1 });

  res.json({ appointments });
}));

// Create appointment (doctor initiated)
router.post('/appointments', ...auth,
  validate(z.object({
    body: z.object({
      patientId: z.string(),
      startsAt: z.string(),
      type: z.enum(['consultation', 'follow_up', 'analysis_review', 'emergency']).default('consultation'),
      notes: z.string().optional(),
      status: z.enum(['confirmed', 'requested']).optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const startsAt = new Date(req.validated.body.startsAt);
    const endsAt   = new Date(startsAt.getTime() + 30 * 60000); // 30 min default

    const appointment = await Appointment.create({
      doctor: req.user._id,
      patient: req.validated.body.patientId,
      startsAt,
      endsAt,
      status: req.validated.body.status || 'confirmed', // Auto confirmed if doctor creates it
      type: req.validated.body.type,
      notes: req.validated.body.notes
    });

    const patient = await User.findById(req.validated.body.patientId);
    if (patient) {
      await createNotification({
        user: patient._id,
        title: 'Nouveau rendez-vous fixé',
        body: `Dr. ${req.user.firstName} ${req.user.lastName} a fixé un rendez-vous pour vous le ${startsAt.toLocaleDateString('fr-FR')} à ${startsAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`,
        channels: ['in_app', 'email'],
        data: { 
          appointmentId: String(appointment._id),
          email: patient.email 
        }
      });
    }

    res.status(201).json({ appointment });
  })
);

// ── Update appointment (reschedule + details) ─────────────
router.patch('/appointments/:id', ...auth,
  validate(z.object({
    body: z.object({
      startsAt: z.string().optional(),
      type: z.enum(['consultation', 'follow_up', 'analysis_review', 'emergency']).optional(),
      notes: z.string().optional(),
      status: z.enum(['confirmed', 'requested']).optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const updateData = { ...req.validated.body };
    if (updateData.startsAt) {
      updateData.startsAt = new Date(updateData.startsAt);
      updateData.endsAt = new Date(updateData.startsAt.getTime() + 30 * 60000);
    }

    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user._id },
      updateData,
      { new: true }
    ).populate('patient', 'firstName lastName email');

    if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');

    if (updateData.startsAt) {
      await createNotification({
        user: appointment.patient._id,
        title: 'Rendez-vous modifié',
        body: `Votre rendez-vous a été modifié au ${appointment.startsAt.toLocaleDateString('fr-FR')} à ${appointment.startsAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`,
        channels: ['in_app', 'email'],
        data: { 
          appointmentId: String(appointment._id),
          email: appointment.patient.email
        }
      });
    }

    res.json({ appointment });
  })
);

// ── Validate / refuse appointment ────────────────────────
router.patch('/appointments/:id/status', ...auth, asyncHandler(async (req, res) => {
  const allowed = ['confirmed', 'refused', 'done', 'cancelled'];
  if (!allowed.includes(req.body.status)) throw new ApiError(422, 'Statut invalide');

  const appointment = await Appointment.findOneAndUpdate(
    { _id: req.params.id, doctor: req.user._id },
    { status: req.body.status, ...(req.body.notes ? { notes: req.body.notes } : {}) },
    { new: true }
  ).populate('patient', 'firstName lastName email');

  if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');

  // Notify patient
  const statusLabels = {
    confirmed: 'confirmé',
    refused: 'refusé',
    done: 'terminé',
    cancelled: 'annulé'
  };
  await createNotification({
    user: appointment.patient._id,
    title: 'Mise à jour de votre rendez-vous',
    body: `Votre rendez-vous du ${appointment.startsAt.toLocaleDateString('fr-FR')} a été ${statusLabels[req.body.status] || req.body.status}.`,
    channels: ['in_app', 'email'],
    data: { 
      appointmentId: String(appointment._id),
      email: appointment.patient.email
    }
  });

  res.json({ appointment });
}));

// ── Reschedule appointment ────────────────────────────────
router.patch('/appointments/:id/reschedule', ...auth,
  validate(z.object({ body: z.object({ startsAt: z.string() }) })),
  asyncHandler(async (req, res) => {
    const startsAt = new Date(req.validated.body.startsAt);
    if (startsAt <= new Date()) throw new ApiError(422, 'La date de reprogrammation doit être dans le futur');

    const endsAt = new Date(startsAt.getTime() + 30 * 60000);
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user._id },
      { startsAt, endsAt, status: 'confirmed' },
      { new: true }
    ).populate('patient', 'firstName lastName email');

    if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');

    await createNotification({
      user: appointment.patient._id,
      title: 'Rendez-vous reprogrammé',
      body: `Votre rendez-vous a été reprogrammé au ${startsAt.toLocaleDateString('fr-FR')} à ${startsAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`,
      channels: ['in_app', 'email'],
      data: { 
        appointmentId: String(appointment._id),
        email: appointment.patient.email
      }
    });

    res.json({ appointment });
  })
);

// ── Delete appointment ────────────────────────────────────
router.delete('/appointments/:id', ...auth, asyncHandler(async (req, res) => {
  const appointment = await Appointment.findOneAndDelete({
    _id: req.params.id,
    doctor: req.user._id
  }).populate('patient', 'firstName lastName email');

  if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');

  // Notify patient
  await createNotification({
    user: appointment.patient._id,
    title: 'Rendez-vous supprimé',
    body: `Votre rendez-vous du ${appointment.startsAt.toLocaleDateString('fr-FR')} a été supprimé par Dr. ${req.user.firstName} ${req.user.lastName}.`,
    channels: ['in_app', 'email'],
    data: { 
      email: appointment.patient.email
    }
  });

  res.json({ message: 'Rendez-vous supprimé avec succès' });
}));

// ── Availability ──────────────────────────────────────────
router.patch('/availability', ...auth,
  validate(z.object({
    body: z.object({
      availability: z.array(z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        start: z.string().regex(/^\d{2}:\d{2}$/, 'Format HH:MM requis'),
        end: z.string().regex(/^\d{2}:\d{2}$/, 'Format HH:MM requis')
      }))
    })
  })),
  asyncHandler(async (req, res) => {
    // Validate start < end for each slot
    for (const slot of req.validated.body.availability) {
      if (slot.start >= slot.end) {
        throw new ApiError(422, `Créneau invalide (jour ${slot.dayOfWeek}) : l'heure de fin doit être après l'heure de début`);
      }
    }

    req.user.doctorProfile = req.user.doctorProfile || {};
    req.user.doctorProfile.availability = req.validated.body.availability;
    await req.user.save();

    res.json({ availability: req.user.doctorProfile.availability });
  })
);

router.get('/availability', ...auth, asyncHandler(async (req, res) => {
  res.json({ availability: req.user.doctorProfile?.availability || [] });
}));

router.delete('/availability/:dayOfWeek', ...auth, asyncHandler(async (req, res) => {
  const day = parseInt(req.params.dayOfWeek);
  if (req.user.doctorProfile?.availability) {
    req.user.doctorProfile.availability = req.user.doctorProfile.availability.filter(a => a.dayOfWeek !== day);
    await req.user.save();
  }
  res.json({ availability: req.user.doctorProfile?.availability || [] });
}));

router.post('/availability', ...auth,
  validate(z.object({
    body: z.object({
      dayOfWeek: z.number().int().min(0).max(6),
      start: z.string().regex(/^\d{2}:\d{2}$/),
      end: z.string().regex(/^\d{2}:\d{2}$/)
    })
  })),
  asyncHandler(async (req, res) => {
    if (!req.user.doctorProfile) req.user.doctorProfile = {};
    if (!req.user.doctorProfile.availability) req.user.doctorProfile.availability = [];
    
    // Remove existing for same day to avoid duplicates
    req.user.doctorProfile.availability = req.user.doctorProfile.availability.filter(a => a.dayOfWeek !== req.validated.body.dayOfWeek);
    req.user.doctorProfile.availability.push(req.validated.body);
    await req.user.save();
    
    res.status(201).json({ availability: req.user.doctorProfile.availability });
  })
);

// ── Block time slot ───────────────────────────────────────
router.post('/blocks', ...auth,
  validate(z.object({
    body: z.object({
      startsAt: z.string(),
      endsAt: z.string(),
      reason: z.string().optional()
    })
  })),
  asyncHandler(async (req, res) => {
    const startsAt = new Date(req.validated.body.startsAt);
    const endsAt   = new Date(req.validated.body.endsAt);
    if (endsAt <= startsAt) throw new ApiError(422, 'La date de fin doit être après la date de début');

    const blocked = await Appointment.create({
      doctor: req.user._id,
      patient: req.user._id,
      startsAt,
      endsAt,
      status: 'cancelled',
      type: 'follow_up',
      reason: req.validated.body.reason || 'Bloqué'
    });

    res.status(201).json({ blocked });
  })
);

router.get('/blocks', ...auth, asyncHandler(async (req, res) => {
  const blocks = await Appointment.find({
    doctor: req.user._id,
    patient: req.user._id, // Filter for self-appointments (blocked slots)
    status: 'cancelled'
  }).sort({ startsAt: 1 });
  
  res.json({ blocks: blocks.map(b => ({
    _id: b._id,
    startsAt: b.startsAt,
    endsAt: b.endsAt,
    reason: b.reason || 'Bloqué'
  })) });
}));

router.delete('/blocks/:id', ...auth, asyncHandler(async (req, res) => {
  const block = await Appointment.findOneAndDelete({
    _id: req.params.id,
    doctor: req.user._id,
    patient: req.user._id
  });
  if (!block) throw new ApiError(404, 'Absence introuvable');
  res.json({ message: 'Absence annulée' });
}));

// ── Alerts ────────────────────────────────────────────────
router.get('/alerts', ...auth, asyncHandler(async (req, res) => {
  const patientIds = (
    await MedicalRecord.find({ doctor: req.user._id }).select('patient').lean()
  ).map(r => r.patient);

  const alerts = await MedicalDocument.find({
    patient: { $in: patientIds },
    riskLevel: { $in: ['urgent', 'warning'] }
  })
    .populate('patient', 'firstName lastName avatarUrl')
    .sort({ createdAt: -1 });

  res.json({ alerts });
}));

// ── Update alert status ───────────────────────────────────
router.patch('/alerts/:id', ...auth,
  validate(z.object({
    body: z.object({
      status: z.enum(['in_progress', 'handled'])
    })
  })),
  asyncHandler(async (req, res) => {
    const patientIds = (
      await MedicalRecord.find({ doctor: req.user._id }).select('patient').lean()
    ).map(r => String(r.patient));

    const alert = await MedicalDocument.findById(req.params.id);
    if (!alert || !patientIds.includes(String(alert.patient))) {
      throw new ApiError(403, 'Accès refusé à cette alerte');
    }

    alert.doctorAlertStatus = req.validated.body.status;
    if (req.validated.body.status === 'handled') {
      alert.doctorAlertHandledAt = new Date();
      alert.doctorAlertHandledBy = req.user._id;
    }
    await alert.save();

    res.json({ alert });
  })
);

// ── Messages ──────────────────────────────────────────────
router.get('/messages', ...auth, asyncHandler(async (req, res) => {
  const messages = await Message.find({
    $or: [{ sender: req.user._id }, { receiver: req.user._id }]
  })
    .populate('sender receiver', 'firstName lastName role avatarUrl')
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({ messages });
}));

// ── Exports ───────────────────────────────────────────────

// Export patients list as Excel
router.get('/exports/patients.xlsx', ...auth, asyncHandler(async (req, res) => {
  const records = await MedicalRecord.find({ doctor: req.user._id })
    .populate('patient', 'firstName lastName email phone patientProfile')
    .lean();

  const rows = records.map(r => ({
    'Prénom':              r.patient?.firstName || '',
    'Nom':                 r.patient?.lastName  || '',
    'Email':               r.patient?.email     || '',
    'Téléphone':           r.patient?.phone     || '',
    'Statut':              r.status             || '',
    'Type de cancer':      r.cancerType || r.patient?.patientProfile?.cancerType || '',
    'Date création dossier': r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : ''
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Patients');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="patients.xlsx"');
  res.send(buf);
}));

// Export patients list as PDF
router.get('/exports/patients.pdf', ...auth, asyncHandler(async (req, res) => {
  const records = await MedicalRecord.find({ doctor: req.user._id })
    .populate('patient', 'firstName lastName email phone patientProfile')
    .lean();

  const doc = new PDFDocument({ margin: 48 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="patients.pdf"');
  doc.pipe(res);

  doc.fontSize(18).text('CancerCare — Liste des patients', { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(10).text(`Dr. ${req.user.firstName} ${req.user.lastName}  |  Généré le ${new Date().toLocaleDateString('fr-FR')}`, { align: 'center' });
  doc.moveDown();

  if (records.length === 0) {
    doc.fontSize(12).text('Aucun patient assigné.');
  } else {
    records.forEach((r, i) => {
      doc.fontSize(11).text(
        `${i + 1}. ${r.patient?.firstName || ''} ${r.patient?.lastName || ''} — ${r.patient?.email || ''} — Statut: ${r.status || ''} — Cancer: ${r.cancerType || r.patient?.patientProfile?.cancerType || 'N/A'}`
      );
    });
  }

  doc.end();
}));

// Export monthly activity report as PDF
router.get('/exports/activity.pdf', ...auth, asyncHandler(async (req, res) => {
  const now = new Date();
  const monthAgo = new Date(now - 30 * 86400000);

  const [patientCount, monthConsultations, records] = await Promise.all([
    MedicalRecord.countDocuments({ doctor: req.user._id }),
    Appointment.countDocuments({ doctor: req.user._id, startsAt: { $gte: monthAgo }, status: 'done' }),
    MedicalRecord.find({ doctor: req.user._id }).populate('patient', 'firstName lastName').lean()
  ]);

  const doc = new PDFDocument({ margin: 48 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="rapport-activite.pdf"');
  doc.pipe(res);

  doc.fontSize(20).text('CancerCare — Rapport d\'activité mensuel', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12)
    .text(`Médecin : Dr. ${req.user.firstName} ${req.user.lastName}`)
    .text(`Date de génération : ${now.toLocaleDateString('fr-FR')}`);
  doc.moveDown();
  doc.fontSize(14).text('Statistiques');
  doc.fontSize(12)
    .text(`Patients suivis (total) : ${patientCount}`)
    .text(`Consultations effectuées (30 derniers jours) : ${monthConsultations}`);
  doc.moveDown();
  doc.fontSize(14).text('Liste des patients');
  records.forEach(r =>
    doc.fontSize(11).text(`- ${r.patient?.firstName || ''} ${r.patient?.lastName || ''} (${r.status})`)
  );
  doc.end();
}));

// Export full patient medical record as PDF
router.get('/patients/:id/medical-record/pdf', ...auth, asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findOne({ patient: req.params.id, doctor: req.user._id })
    .populate('patient', 'firstName lastName email phone patientProfile');
  if (!record) throw new ApiError(404, 'Dossier introuvable');

  const treatments = await Treatment.find({ patient: req.params.id, doctor: req.user._id }).lean();

  const doc = new PDFDocument({ margin: 48 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="dossier-patient.pdf"');
  doc.pipe(res);

  doc.fontSize(20).text('CancerCare — Dossier médical patient', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12)
    .text(`Patient : ${record.patient.firstName} ${record.patient.lastName}`)
    .text(`Email : ${record.patient.email}`)
    .text(`Téléphone : ${record.patient.phone || 'N/A'}`)
    .text(`Statut : ${record.status}`)
    .text(`Diagnostic : ${record.diagnosis || 'Non renseigné'}`)
    .text(`Type de cancer : ${record.cancerType || record.patient.patientProfile?.cancerType || 'Non renseigné'}`);

  doc.moveDown();
  doc.fontSize(14).text('Timeline médicale');
  if (record.timeline?.length) {
    record.timeline.forEach(item =>
      doc.fontSize(10).text(
        `${item.date ? new Date(item.date).toLocaleDateString('fr-FR') : ''} — ${item.title || ''}: ${item.description || ''}`
      )
    );
  } else {
    doc.fontSize(10).text('Aucun événement enregistré.');
  }

  if (treatments.length) {
    doc.moveDown();
    doc.fontSize(14).text('Traitements');
    treatments.forEach(t =>
      doc.fontSize(10).text(
        `- ${t.name} | Dosage: ${t.dosage || 'N/A'} | Fréquence: ${t.frequency || 'N/A'} | Statut: ${t.status}`
      )
    );
  }

  doc.end();
}));

export default router;
