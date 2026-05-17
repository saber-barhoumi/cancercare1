import express from 'express';
import { z } from 'zod';
import { authorize, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { Appointment } from '../models/Appointment.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';

const router = express.Router();

router.get('/', protect, asyncHandler(async (req, res) => {
  const filter = req.user.role === 'doctor' ? { doctor: req.user._id } : { patient: req.user._id };
  const appointments = await Appointment.find(filter).populate('patient doctor', 'firstName lastName email doctorProfile').sort({ startsAt: 1 });
  res.json({ appointments });
}));

router.post(
  '/',
  protect,
  authorize('patient'),
  validate(
    z.object({
      body: z.object({
        doctorId: z.string(),
        startsAt: z.string(),
        type: z.enum(['first', 'follow_up', 'urgent', 'consultation', 'analysis_review', 'emergency']).default('follow_up'),
        reason: z.string().optional()
      })
    })
  ),
  asyncHandler(async (req, res) => {
    const doctor = await User.findOne({ _id: req.validated.body.doctorId, role: 'doctor', status: 'active' });
    if (!doctor) throw new ApiError(404, 'Médecin introuvable ou non validé');
    const startsAt = new Date(req.validated.body.startsAt);
    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctor._id,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 30 * 60 * 1000),
      type: req.validated.body.type,
      reason: req.validated.body.reason,
      status: 'requested'
    });
    await createNotification({
      user: doctor._id,
      title: 'Nouvelle demande de rendez-vous',
      body: `${req.user.firstName} ${req.user.lastName} a demandé un rendez-vous.`,
      channels: ['in_app', 'email'],
      data: { appointmentId: appointment.id, email: doctor.email }
    });
    res.status(201).json({ appointment });
  })
);

router.patch('/:id/status', protect, authorize('doctor', 'patient'), asyncHandler(async (req, res) => {
  const allowed = ['confirmed', 'cancelled', 'refused', 'done'];
  if (!allowed.includes(req.body.status)) throw new ApiError(422, 'Statut invalide');
  const appointment = await Appointment.findById(req.params.id).populate('doctor patient', 'firstName lastName email');
  if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');
  appointment.status = req.body.status;
  await appointment.save();

  const isDoctor = req.user.role === 'doctor';
  const targetUser = isDoctor ? appointment.patient : appointment.doctor;
  const statusLabels = { confirmed: 'confirmé', refused: 'refusé', done: 'terminé', cancelled: 'annulé' };

  await createNotification({
    user: targetUser._id,
    title: 'Mise à jour de rendez-vous',
    body: `Le rendez-vous du ${appointment.startsAt.toLocaleDateString('fr-FR')} a été ${statusLabels[req.body.status]}.`,
    channels: ['in_app', 'email'],
    data: { appointmentId: String(appointment._id), email: targetUser.email }
  });

  res.json({ appointment });
}));

router.delete('/:id', protect, authorize('doctor', 'admin'), asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id).populate('doctor patient', 'firstName lastName email');
  if (!appointment) throw new ApiError(404, 'Rendez-vous introuvable');
  
  // Only doctor who owns the appointment or admin can delete
  if (req.user.role === 'doctor' && String(appointment.doctor._id) !== String(req.user._id)) {
    throw new ApiError(403, 'Accès refusé');
  }

  await Appointment.findByIdAndDelete(req.params.id);

  // Notify patient
  await createNotification({
    user: appointment.patient._id,
    title: 'Rendez-vous supprimé',
    body: `Votre rendez-vous du ${appointment.startsAt.toLocaleDateString('fr-FR')} a été supprimé.`,
    channels: ['in_app', 'email'],
    data: { email: appointment.patient.email }
  });

  res.json({ message: 'Rendez-vous supprimé avec succès' });
}));

export default router;

