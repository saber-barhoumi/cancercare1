import express from 'express';
import multer from 'multer';
import PDFDocument from 'pdfkit';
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
const auth = [protect, authorize('patient')];
const upload = multer({ dest: env.uploadDir, limits: { fileSize: 5 * 1024 * 1024 } });

// ── Dashboard ─────────────────────────────────────────────
router.get('/dashboard', ...auth, asyncHandler(async (req, res) => {
  const [record, treatments, nextAppointment, unreadMessages] = await Promise.all([
    MedicalRecord.findOne({ patient: req.user._id }),
    Treatment.find({ patient: req.user._id, status: 'active' }).limit(5),
    Appointment.findOne({ patient: req.user._id, startsAt: { $gte: new Date() }, status: { $in: ['requested','confirmed'] } })
      .sort({ startsAt: 1 }).populate('doctor', 'firstName lastName'),
    Message.countDocuments({ receiver: req.user._id, readAt: null })
  ]);
  res.json({
    profile: req.user,
    stats: { activeTreatments: treatments.length, timelineItems: record?.timeline?.length || 0, analyses: record?.analyses?.length || 0, unreadMessages },
    record, treatments, nextAppointment
  });
}));

// ── Profile CRUD ──────────────────────────────────────────
router.get('/profile', ...auth, asyncHandler(async (req, res) => {
  res.json({ user: req.user });
}));

router.patch('/profile', ...auth,
  validate(z.object({ body: z.object({ firstName: z.string().optional(), lastName: z.string().optional(), phone: z.string().optional(), address: z.string().optional(), birthDate: z.string().optional(), cancerType: z.string().optional() }) })),
  asyncHandler(async (req, res) => {
    const { firstName, lastName, phone, address, birthDate, cancerType } = req.validated.body;
    if (firstName) req.user.firstName = firstName;
    if (lastName)  req.user.lastName  = lastName;
    if (phone)     req.user.phone     = phone;
    if (address)   req.user.address   = address;
    if (birthDate) req.user.patientProfile.birthDate = new Date(birthDate);
    if (cancerType) req.user.patientProfile.cancerType = cancerType;
    await req.user.save();
    res.json({ user: req.user });
  })
);

router.patch('/profile/password', ...auth,
  validate(z.object({ body: z.object({ currentPassword: z.string(), newPassword: z.string().min(8) }) })),
  asyncHandler(async (req, res) => {
    const ok = await req.user.comparePassword(req.validated.body.currentPassword);
    if (!ok) throw new ApiError(401, 'Mot de passe actuel incorrect');
    await req.user.setPassword(req.validated.body.newPassword);
    req.user.tokenVersion += 1;
    await req.user.save();
    res.json({ message: 'Mot de passe modifié' });
  })
);

router.post('/profile/avatar', ...auth, upload.single('avatar'), asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(422, 'Aucun fichier reçu');
  req.user.avatarUrl = `/${env.uploadDir}/${req.file.filename}`;
  await req.user.save();
  res.json({ user: req.user });
}));

router.delete('/profile', ...auth, asyncHandler(async (req, res) => {
  req.user.status = 'suspended';
  await req.user.save();
  res.json({ message: 'Compte désactivé' });
}));

// ── Medical Record ────────────────────────────────────────
router.get('/medical-record', ...auth, asyncHandler(async (req, res) => {
  const [record, documents] = await Promise.all([
    MedicalRecord.findOne({ patient: req.user._id }).populate('doctor', 'firstName lastName doctorProfile'),
    MedicalDocument.find({ patient: req.user._id }).populate('uploadedBy', 'firstName lastName role').sort({ createdAt: -1 }).limit(50)
  ]);
  res.json({ record, documents, recentDocuments: documents.slice(0, 6) });
}));

router.get('/medical-record/pdf', ...auth, asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findOne({ patient: req.user._id });
  const doc = new PDFDocument({ margin: 48 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="dossier-medical.pdf"');
  doc.pipe(res);
  doc.fontSize(20).text('CancerCare — Dossier médical', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Patient: ${req.user.fullName}`).text(`Email: ${req.user.email}`)
    .text(`Cancer: ${record?.cancerType || req.user.patientProfile?.cancerType || 'Non renseigné'}`);
  doc.moveDown();
  doc.fontSize(14).text('Timeline');
  (record?.timeline || []).forEach(item => doc.fontSize(10).text(`${item.date?.toISOString?.().slice(0,10) || ''} — ${item.title}: ${item.description || ''}`));
  doc.end();
}));

// ── Appointments CRUD ─────────────────────────────────────
router.get('/appointments', ...auth, asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patient: req.user._id }).populate('doctor', 'firstName lastName').sort({ startsAt: -1 });
  res.json({ appointments });
}));

router.post('/appointments', ...auth,
  validate(z.object({ 
    body: z.object({ 
      doctorId: z.string(), 
      startsAt: z.string(), 
      type: z.enum(['first','follow_up','urgent']).default('follow_up'), 
      location: z.enum(['cabinet', 'teleconsultation']).default('cabinet'),
      reason: z.string().optional(),
      notes: z.string().optional()
    }) 
  })),
  asyncHandler(async (req, res) => {
    const doctor = await User.findOne({ _id: req.validated.body.doctorId, role: 'doctor', status: 'active' });
    if (!doctor) throw new ApiError(404, 'Médecin introuvable');
    const startsAt = new Date(req.validated.body.startsAt);
    
    // Check if the slot is blocked by doctor absence
    const isBlocked = await Appointment.findOne({
      doctor: doctor._id,
      patient: doctor._id,
      status: 'cancelled',
      startsAt: { $lte: startsAt },
      endsAt: { $gte: startsAt }
    });
    
    if (isBlocked) {
      throw new ApiError(422, `Le médecin est indisponible à cette date : ${isBlocked.reason || 'Congés'}`);
    }

    const appointment = await Appointment.create({
      patient: req.user._id, 
      doctor: doctor._id, 
      startsAt, 
      endsAt: new Date(startsAt.getTime() + 30*60000),
      type: req.validated.body.type,
      location: req.validated.body.location,
      reason: req.validated.body.reason,
      notes: req.validated.body.notes
    });
    await createNotification({ user: doctor._id, title: 'Nouvelle demande de rendez-vous', body: `${req.user.fullName} a demandé un rendez-vous.`, data: { appointmentId: appointment.id } });
    res.status(201).json({ appointment });
  })
);

router.patch('/appointments/:id', ...auth,
  validate(z.object({ body: z.object({ startsAt: z.string().optional(), reason: z.string().optional() }) })),
  asyncHandler(async (req, res) => {
    const update = {};
    if (req.validated.body.startsAt) {
      update.startsAt = new Date(req.validated.body.startsAt);
      update.endsAt   = new Date(update.startsAt.getTime() + 30*60000);
    }
    if (req.validated.body.reason) update.reason = req.validated.body.reason;
    const appointment = await Appointment.findOneAndUpdate({ _id: req.params.id, patient: req.user._id }, update, { new: true }).populate('doctor', 'firstName lastName');
    if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');
    res.json({ appointment });
  })
);

router.delete('/appointments/:id', ...auth, asyncHandler(async (req, res) => {
  const appointment = await Appointment.findOneAndUpdate({ _id: req.params.id, patient: req.user._id }, { status: 'cancelled' }, { new: true });
  if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');
  res.json({ appointment });
}));

// ── Treatments ────────────────────────────────────────────
router.get('/treatments', ...auth, asyncHandler(async (req, res) => {
  const treatments = await Treatment.find({ patient: req.user._id }).populate('doctor', 'firstName lastName').sort({ createdAt: -1 });
  res.json({ treatments });
}));

router.post('/treatments/:id/adherence', ...auth, asyncHandler(async (req, res) => {
  const treatment = await Treatment.findOne({ _id: req.params.id, patient: req.user._id });
  if (!treatment) throw new ApiError(404, 'Traitement introuvable');
  treatment.adherence.push({ date: new Date(), status: req.body.status === 'missed' ? 'missed' : 'taken', note: req.body.note });
  await treatment.save();
  res.json({ treatment });
}));

// ── Messages ──────────────────────────────────────────────
router.get('/messages', ...auth, asyncHandler(async (req, res) => {
  const messages = await Message.find({ $or: [{ sender: req.user._id }, { receiver: req.user._id }] })
    .populate('sender receiver', 'firstName lastName role').sort({ createdAt: -1 }).limit(100);
  res.json({ messages });
}));

router.post('/messages', ...auth, upload.array('attachments', 3),
  validate(z.object({ body: z.object({ receiverId: z.string(), body: z.string().min(1) }) })),
  asyncHandler(async (req, res) => {
    const receiver = await User.findById(req.validated.body.receiverId);
    if (!receiver) throw new ApiError(404, 'Destinataire introuvable');
    const message = await Message.create({
      sender: req.user._id, receiver: receiver._id, body: req.validated.body.body,
      attachments: (req.files || []).map(f => ({ fileUrl: `/${env.uploadDir}/${f.filename}`, mimeType: f.mimetype, originalName: f.originalname }))
    });
    await createNotification({ user: receiver._id, title: 'Nouveau message', body: `${req.user.fullName} vous a envoyé un message.`, data: { messageId: message.id } });
    res.status(201).json({ message });
  })
);

// ── Documents ─────────────────────────────────────────────
router.delete('/documents/:id', ...auth, asyncHandler(async (req, res) => {
  const doc = await MedicalDocument.findOneAndDelete({ _id: req.params.id, patient: req.user._id });
  if (!doc) throw new ApiError(404, 'Document introuvable');
  res.json({ message: 'Document supprimé' });
}));

// ── Doctors list ──────────────────────────────────────────
router.get('/doctors', ...auth, asyncHandler(async (req, res) => {
  const doctors = await User.find({ role: 'doctor', status: 'active' }).select('firstName lastName email doctorProfile').lean();
  res.json({ doctors });
}));

router.get('/doctors/:id/planning', ...auth, asyncHandler(async (req, res) => {
  const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' }).select('doctorProfile');
  if (!doctor) throw new ApiError(404, 'Médecin introuvable');
  
  const blocks = await Appointment.find({
    doctor: doctor._id,
    patient: doctor._id,
    status: 'cancelled'
  }).select('startsAt endsAt reason').lean();
  
  res.json({
    availability: doctor.doctorProfile?.availability || [],
    blocks: blocks.map(b => ({
      startsAt: b.startsAt,
      endsAt: b.endsAt,
      reason: b.reason || 'Indisponible'
    }))
  });
}));

export default router;
