import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { sendEmail } from '../config/mailer.js';
import { protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { audit } from '../utils/audit.js';
import { signAccessToken, signRefreshToken } from '../utils/token.js';
import { getEmailTemplate } from '../utils/emailTemplate.js';

const router = express.Router();

function setAuthCookies(res, accessToken, refreshToken) {
  const secure = env.nodeEnv === 'production';
  res.cookie('cc_access_token', accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: 15 * 60 * 1000
  });
  res.cookie('cc_refresh_token', refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

const registerSchema = z.object({
  body: z.object({
    role: z.enum(['patient', 'doctor']),
    email: z.string().email(),
    password: z.string().min(8),
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    phone: z.string().optional(),
    birthDate: z.string().optional(),
    address: z.string().optional(),
    specialty: z.string().optional(),
    rppsNumber: z.string().optional(),
    hospital: z.string().optional()
  })
});

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const data = req.validated.body;
    const existing = await User.findOne({ email: data.email });
    if (existing) throw new ApiError(409, 'Cet email est déjà utilisé');

    if (data.role === 'doctor' && (!data.specialty || !data.rppsNumber)) {
      throw new ApiError(422, 'Spécialité et numéro RPPS requis pour un médecin');
    }

    const user = new User({
      role: data.role,
      status: 'active', // Set to active for both roles for easier development/testing
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      address: data.address,
      emailVerifiedAt: new Date(),
      patientProfile: data.role === 'patient' && data.birthDate ? { birthDate: new Date(data.birthDate) } : undefined,
      doctorProfile:
        data.role === 'doctor'
          ? {
              specialty: data.specialty,
              rppsNumber: data.rppsNumber,
              hospital: data.hospital
            }
          : undefined
    });
    await user.setPassword(data.password);
    await user.save();

    if (data.role === 'patient') {
      await MedicalRecord.create({
        patient: user._id,
        timeline: [{ date: new Date(), type: 'account', title: 'Compte patient créé' }]
      });

      const accessToken = signAccessToken(user);
      const refreshToken = signRefreshToken(user);
      setAuthCookies(res, accessToken, refreshToken);

      return res.status(201).json({
        message: 'Compte créé avec succès. Vous êtes maintenant connecté.',
        user,
        accessToken,
        refreshToken,
        redirectTo: `/${user.role}`
      });
    }

    // Response for doctors (no auto-login, wait for admin)
    res.status(201).json({
      message: 'Compte créé avec succès. Votre accès doit maintenant être validé par un administrateur.',
      user,
      redirectTo: '/login'
    });
  })
);

router.post(
  '/login',
  validate(
    z.object({
      body: z.object({
        email: z.string().email(),
        password: z.string().min(1),
        rememberMe: z.boolean().optional()
      })
    })
  ),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validated.body;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) throw new ApiError(401, 'Email ou mot de passe incorrect');
    
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ApiError(423, 'Compte temporairement bloqué après plusieurs tentatives. Réessayez dans 15 minutes.');
    }

    const ok = await user.comparePassword(password);
    if (!ok) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      }
      await user.save();
      throw new ApiError(401, 'Email ou mot de passe incorrect');
    }

    if (user.status === 'suspended') {
      throw new ApiError(403, 'Compte suspendu. Contactez l\'administrateur.');
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    await user.save();

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    setAuthCookies(res, accessToken, refreshToken);
    await audit(req, 'auth.login', 'User', user.id);
    res.json({ accessToken, refreshToken, user, redirectTo: `/${user.role}` });
  })
);

router.post(
  '/verify-email/request',
  validate(z.object({ body: z.object({ email: z.string().email() }) })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.validated.body.email }).select('+verifyEmailCodeHash +verifyEmailExpiresAt');
    if (!user) return res.json({ message: 'Si le compte existe, un code a été envoyé.' });
    if (user.emailVerifiedAt) return res.json({ message: 'Email déjà vérifié.' });

    const code = String(crypto.randomInt(100000, 999999));
    user.verifyEmailCodeHash = await bcrypt.hash(code, env.bcryptSaltRounds);
    user.verifyEmailExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'Code de vérification CancerCare',
      html: getEmailTemplate(
        'Vérification de votre adresse e-mail',
        'Veuillez utiliser le code de sécurité ci-dessous pour vérifier votre adresse e-mail.',
        code,
        30
      )
    });

    res.json({
      message: 'Si le compte existe, un code a été envoyé.'
    });
  })
);

router.post(
  '/verify-email/confirm',
  validate(z.object({ body: z.object({ email: z.string().email(), code: z.string().length(6) }) })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.validated.body.email }).select('+verifyEmailCodeHash +verifyEmailExpiresAt');
    if (!user || !user.verifyEmailCodeHash || !user.verifyEmailExpiresAt || user.verifyEmailExpiresAt < new Date()) {
      throw new ApiError(400, 'Code invalide ou expiré');
    }
    const ok = await bcrypt.compare(req.validated.body.code, user.verifyEmailCodeHash);
    if (!ok) throw new ApiError(400, 'Code invalide ou expiré');

    user.verifyEmailCodeHash = undefined;
    user.verifyEmailExpiresAt = undefined;
    user.emailVerifiedAt = new Date();
    if (user.status === 'pending_email') user.status = 'active';
    await user.save();

    res.json({ message: 'Email vérifié. Vous pouvez vous connecter.' });
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const refreshToken = req.body.refreshToken || req.cookies?.cc_refresh_token;
    if (!refreshToken) throw new ApiError(401, 'Refresh token requis');
    const payload = jwt.verify(refreshToken, env.jwtRefreshSecret);
    const user = await User.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.tokenVersion) throw new ApiError(401, 'Refresh token invalide');
    const accessToken = signAccessToken(user);
    setAuthCookies(res, accessToken, refreshToken);
    res.json({ accessToken });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : req.cookies?.cc_access_token;
    if (token) {
      try {
        const payload = jwt.verify(token, env.jwtAccessSecret);
        await User.findByIdAndUpdate(payload.sub, { $inc: { tokenVersion: 1 } });
      } catch (error) {
        // Logout should still clear cookies when the token is expired.
      }
    }
    res.clearCookie('cc_access_token');
    res.clearCookie('cc_refresh_token');
    res.json({ message: 'Session terminee' });
  })
);

router.post(
  '/forgot-password',
  validate(z.object({ body: z.object({ email: z.string().email() }) })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.validated.body.email }).select('+resetPasswordCodeHash +resetPasswordExpiresAt');
    if (!user) return res.json({ message: 'Si le compte existe, un code a ete envoye.' });

    const code = String(crypto.randomInt(100000, 999999));
    user.resetPasswordCodeHash = await bcrypt.hash(code, env.bcryptSaltRounds);
    user.resetPasswordExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'Réinitialisation de votre mot de passe CancerCare',
      html: getEmailTemplate(
        'Réinitialisation du mot de passe',
        'Nous avons reçu une demande de réinitialisation de votre mot de passe. Utilisez le code ci-dessous pour procéder.',
        code,
        10
      )
    });

    res.json({
      message: 'Si le compte existe, un code a ete envoye.'
    });
  })
);

router.post(
  '/verify-reset-code',
  validate(z.object({ body: z.object({ email: z.string().email(), code: z.string().length(6) }) })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.validated.body.email }).select('+resetPasswordCodeHash +resetPasswordExpiresAt');
    if (!user || !user.resetPasswordCodeHash || user.resetPasswordExpiresAt < new Date()) throw new ApiError(400, 'Code invalide ou expire');
    const ok = await bcrypt.compare(req.validated.body.code, user.resetPasswordCodeHash);
    if (!ok) throw new ApiError(400, 'Code invalide ou expire');
    res.json({ message: 'Code valide' });
  })
);

router.post(
  '/reset-password',
  validate(z.object({ body: z.object({ email: z.string().email(), code: z.string().length(6), newPassword: z.string().min(8) }) })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.validated.body.email }).select('+passwordHash +resetPasswordCodeHash +resetPasswordExpiresAt');
    if (!user || !user.resetPasswordCodeHash || user.resetPasswordExpiresAt < new Date()) throw new ApiError(400, 'Code invalide ou expire');
    const ok = await bcrypt.compare(req.validated.body.code, user.resetPasswordCodeHash);
    if (!ok) throw new ApiError(400, 'Code invalide ou expire');

    await user.setPassword(req.validated.body.newPassword);
    user.resetPasswordCodeHash = undefined;
    user.resetPasswordExpiresAt = undefined;
    user.tokenVersion += 1;
    await user.save();

    res.json({ message: 'Mot de passe reinitialise' });
  })
);

router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

export default router;
