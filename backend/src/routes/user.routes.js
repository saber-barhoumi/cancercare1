import express from 'express';
import { z } from 'zod';
import { authorize, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/doctors', protect, asyncHandler(async (req, res) => {
  const doctors = await User.find({ role: 'doctor', status: 'active' }).select('firstName lastName doctorProfile email phone');
  res.json({ doctors });
}));

router.get('/search', protect, asyncHandler(async (req, res) => {
  const { email } = req.query;
  if (!email) return res.json({ users: [] });

  const targetRole = req.user.role === 'patient' ? 'doctor' : 'patient';
  const users = await User.find({ 
    role: targetRole, 
    email: new RegExp(email, 'i'),
    status: 'active'
  }).select('firstName lastName email role avatarUrl');

  res.json({ users });
}));

router.patch(
  '/me',
  protect,
  validate(
    z.object({
      body: z.object({
        firstName: z.string().min(2).optional(),
        lastName: z.string().min(2).optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        cancerType: z.string().optional(),
        diagnosisDate: z.string().optional(),
        allergies: z.array(z.string()).optional()
      })
    })
  ),
  asyncHandler(async (req, res) => {
    const data = req.validated.body;
    Object.assign(req.user, {
      firstName: data.firstName ?? req.user.firstName,
      lastName: data.lastName ?? req.user.lastName,
      phone: data.phone ?? req.user.phone,
      address: data.address ?? req.user.address
    });
    if (req.user.role === 'patient') {
      req.user.patientProfile = {
        ...req.user.patientProfile,
        cancerType: data.cancerType ?? req.user.patientProfile?.cancerType,
        diagnosisDate: data.diagnosisDate ?? req.user.patientProfile?.diagnosisDate,
        allergies: data.allergies ?? req.user.patientProfile?.allergies
      };
    }
    await req.user.save();
    res.json({ user: req.user });
  })
);

router.patch(
  '/me/password',
  protect,
  validate(z.object({ body: z.object({ oldPassword: z.string(), newPassword: z.string().min(8) }) })),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select('+passwordHash');
    const ok = await user.comparePassword(req.validated.body.oldPassword);
    if (!ok) throw new ApiError(401, 'Ancien mot de passe incorrect');
    await user.setPassword(req.validated.body.newPassword);
    user.tokenVersion += 1;
    await user.save();
    res.json({ message: 'Mot de passe modifié' });
  })
);

router.delete('/me', protect, asyncHandler(async (req, res) => {
  req.user.status = 'suspended';
  await req.user.save();
  res.json({ message: 'Compte désactivé' });
}));

router.get('/', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { role, status, q } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (q) filter.$or = [{ email: new RegExp(q, 'i') }, { firstName: new RegExp(q, 'i') }, { lastName: new RegExp(q, 'i') }];
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json({ users });
}));

export default router;

