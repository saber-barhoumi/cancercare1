import express from 'express';
import { authorize, protect } from '../middlewares/auth.js';
import { Appointment } from '../models/Appointment.js';
import { MedicalDocument } from '../models/MedicalDocument.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { Treatment } from '../models/Treatment.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/', protect, asyncHandler(async (req, res) => {
  if (req.user.role === 'patient') {
    const [record, treatments, appointments, documents] = await Promise.all([
      MedicalRecord.findOne({ patient: req.user._id }),
      Treatment.find({ patient: req.user._id }).sort({ createdAt: -1 }).limit(20),
      Appointment.find({ patient: req.user._id }).sort({ startsAt: -1 }).limit(20).populate('doctor', 'firstName lastName doctorProfile'),
      MedicalDocument.find({ patient: req.user._id }).sort({ createdAt: -1 }).select('-extractedTextEncrypted -analysisEncrypted')
    ]);
    return res.json({ user: req.user, record, treatments, appointments, documents });
  }

  if (req.user.role === 'doctor') {
    const [patients, appointments] = await Promise.all([
      MedicalRecord.find({ doctor: req.user._id }).populate('patient', 'firstName lastName email phone patientProfile'),
      Appointment.find({ doctor: req.user._id }).sort({ startsAt: -1 }).limit(30).populate('patient', 'firstName lastName')
    ]);
    return res.json({ user: req.user, patients, appointments });
  }

  const [users, pendingDoctors] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'doctor', status: 'pending_admin' })
  ]);
  return res.json({ user: req.user, stats: { users, pendingDoctors } });
}));

router.patch('/', protect, asyncHandler(async (req, res) => {
  const { firstName, lastName, phone, address, avatarUrl, patientProfile, doctorProfile } = req.body;

  if (firstName) req.user.firstName = firstName;
  if (lastName) req.user.lastName = lastName;
  if (phone) req.user.phone = phone;
  if (address) req.user.address = address;
  if (avatarUrl) req.user.avatarUrl = avatarUrl;

  if (req.user.role === 'patient' && patientProfile) {
    req.user.patientProfile = { ...req.user.patientProfile, ...patientProfile };
  }

  if (req.user.role === 'doctor' && doctorProfile) {
    req.user.doctorProfile = { ...req.user.doctorProfile, ...doctorProfile };
  }

  await req.user.save();
  res.json({ user: req.user });
}));

export default router;

