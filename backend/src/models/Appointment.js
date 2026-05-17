import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startsAt: { type: Date, required: true, index: true },
    endsAt: Date,
    type: { type: String, enum: ['first', 'follow_up', 'urgent'], default: 'follow_up' },
    status: { type: String, enum: ['requested', 'confirmed', 'cancelled', 'refused', 'done'], default: 'requested' },
    reason: String,
    notes: String
  },
  { timestamps: true }
);

export const Appointment = mongoose.model('Appointment', appointmentSchema);

