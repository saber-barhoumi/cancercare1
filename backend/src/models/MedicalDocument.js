import mongoose from 'mongoose';

const medicalDocumentSchema = new mongoose.Schema(
  {
    patient:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    uploadedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    documentType: {
      type: String,
      enum: ['prescription', 'mri', 'ct_scan', 'analysis', 'other'],
      default: 'other',
      index: true
    },
    originalName:           { type: String, required: true },
    fileUrl:                { type: String, required: true },
    mimeType:               { type: String, default: 'application/octet-stream' },
    size:                   { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['uploaded', 'ocr_pending', 'ocr_done', 'analysis_done', 'failed'],
      default: 'uploaded',
      index: true
    },
    extractedTextEncrypted: { type: String, default: null },
    analysisEncrypted:      { type: String, default: null },
    riskLevel: {
      type: String,
      enum: ['normal', 'warning', 'urgent'],
      default: 'normal'
    },
    medicalComments: [
      {
        author:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        body:      { type: String },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    doctorAlertStatus: {
      type: String,
      enum: ['in_progress', 'handled'],
      default: 'in_progress',
      index: true
    },
    doctorAlertHandledAt: { type: Date, default: null },
    doctorAlertHandledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    medications: [
      {
        name: String,
        dosage: String,
        frequency: String
      }
    ],
    error: { type: String, default: null }
  },
  { timestamps: true }
);

export const MedicalDocument = mongoose.model('MedicalDocument', medicalDocumentSchema);
