import mongoose from 'mongoose';

const medicalRecordSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    diagnosis: String,
    cancerType: String,
    stage: String,
    notes: String,
    vigilance: { type: String, enum: ['stable', 'monitoring', 'urgent'], default: 'stable' },
    status: { type: String, enum: ['active', 'remission', 'deceased'], default: 'active' },
    analyses: [
      {
        title: String,
        result: String,
        date: Date,
        fileUrl: String,
        bloodPressure: String,
        heartRate: String,
        temperature: String,
        bloodSugar: String,
        weight: String
      }
    ],
    prescriptions: [
      {
        title: String,
        fileUrl: String,
        issuedAt: Date
      }
    ],
    timeline: [
      new mongoose.Schema(
        {
          date: { type: Date, default: Date.now },
          type: { type: String },
          title: { type: String },
          description: { type: String }
        },
        { _id: false }
      )
    ],
    attachments: [
      new mongoose.Schema(
        {
          label: { type: String },
          fileUrl: { type: String },
          mimeType: { type: String },
          uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
        },
        { _id: false }
      )
    ]
  },
  { timestamps: true }
);

export const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);

