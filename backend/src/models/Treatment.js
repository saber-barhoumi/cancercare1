import mongoose from 'mongoose';

const treatmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    dosage: String,
    frequency: String,
    startsAt: Date,
    endsAt: Date,
    duration: String,
    instructions: String,
    reminderHours: [String],
    status: { type: String, enum: ['active', 'stopped', 'completed'], default: 'active' },
    adherence: [
      {
        date: Date,
        status: { type: String, enum: ['taken', 'missed'] },
        note: String
      }
    ]
  },
  { timestamps: true }
);

export const Treatment = mongoose.model('Treatment', treatmentSchema);

