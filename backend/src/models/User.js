import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';

const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['patient', 'doctor', 'admin'], required: true, index: true },
    status: {
      type: String,
      enum: ['pending_email', 'pending_admin', 'active', 'suspended'],
      default: 'pending_email',
      index: true
    },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    avatarUrl: String,
    tokenVersion: { type: Number, default: 0 },
    resetPasswordCodeHash: { type: String, select: false },
    resetPasswordExpiresAt: { type: Date, select: false },
    verifyEmailCodeHash: { type: String, select: false },
    verifyEmailExpiresAt: { type: Date, select: false },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: Date,
    emailVerifiedAt: Date,
    fcmTokens: [String],
    patientProfile: {
      birthDate: Date,
      cancerType: String,
      diagnosisDate: Date,
      allergies: [String],
      treatingDoctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    },
    doctorProfile: {
      specialty: String,
      rppsNumber: String,
      hospital: String,
      validatedAt: Date,
      availability: [
        {
          dayOfWeek: Number,
          start: String,
          end: String
        }
      ]
    }
  },
  { timestamps: true }
);

userSchema.virtual('fullName').get(function fullName() {
  return `${this.firstName} ${this.lastName}`;
});

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
};

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
  virtuals: true
});

export const User = mongoose.model('User', userSchema);
