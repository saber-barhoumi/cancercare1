import express from 'express';
import fs from 'fs/promises';
import multer from 'multer';
import path from 'path';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authorize, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { MedicalDocument } from '../models/MedicalDocument.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { askCancerCareBot, detectUrgency } from '../utils/chatbot.js';
import { decryptText, encryptText } from '../utils/crypto.js';
import { createNotification } from '../utils/notify.js';
import { User } from '../models/User.js';

const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const TEXT_EXTRACTABLE_MIMES = ['application/pdf', 'text/plain', DOCX_MIME, ...IMAGE_MIMES];
const ALLOWED_MIMES = [
  ...TEXT_EXTRACTABLE_MIMES,
  'application/msword',
  'application/dicom',
  'application/octet-stream'
];
const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.jfif', '.png', '.webp', '.txt', '.doc', '.docx', '.dcm', '.dicom'];

const TYPE_LABELS = {
  prescription: 'Ordonnance',
  mri: 'IRM',
  ct_scan: 'Scanner CT',
  analysis: 'Analyse medicale',
  other: 'Rapport / autre'
};

const FRIENDLY_EXTRACTION_FAILURE =
  'Unable to read this file automatically. This file needs advanced processing, please try another clearer PDF/image or contact your medical team.';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: env.maxUploadMb * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();

    // Normalize MIME by extension — browsers/OS sometimes send wrong MIME types
    if (IMAGE_EXTENSIONS.includes(ext)) file.mimetype = 'image/jpeg';
    if (ext === '.png')               file.mimetype = 'image/png';
    if (ext === '.webp')              file.mimetype = 'image/webp';
    if (ext === '.pdf')               file.mimetype = 'application/pdf';
    if (ext === '.txt')               file.mimetype = 'text/plain';
    if (ext === '.docx')              file.mimetype = DOCX_MIME;
    if (ext === '.dcm' || ext === '.dicom') file.mimetype = 'application/dicom';

    if (ALLOWED_MIMES.includes(file.mimetype) || ALLOWED_EXTENSIONS.includes(ext)) {
      return cb(null, true);
    }
    return cb(new ApiError(422, 'Accepted formats: PDF, JPG, JFIF, PNG, WEBP, TXT, DOC, DOCX and DICOM.'), false);
  }
});

function uploadSingle(req, res, next) {
  upload.single('document')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE' ? `File too large. Maximum ${env.maxUploadMb} MB.` : error.message;
      return next(new ApiError(422, message));
    }
    return next(error instanceof ApiError ? error : new ApiError(422, 'Unable to upload this file. Please verify the file format.'));
  });
}

function resolveFilePath(fileUrl) {
  return path.resolve(env.uploadDir, fileUrl.split('/').pop());
}

function cleanExtractedText(text = '') {
  return String(text)
    .replace(/\u0000/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.jfif', '.png', '.webp'];
const EXTRACTABLE_EXTENSIONS = ['.pdf', '.txt', '.docx', ...IMAGE_EXTENSIONS];

function isExtractable(document) {
  const ext = path.extname(document.originalName || '').toLowerCase();
  return TEXT_EXTRACTABLE_MIMES.includes(document.mimeType) || EXTRACTABLE_EXTENSIONS.includes(ext);
}

async function runTesseract(filePath) {
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('fra+eng');
    try {
      const result = await worker.recognize(filePath);
      return cleanExtractedText(result.data.text || '');
    } finally {
      await worker.terminate();
    }
  } catch {
    return '';
  }
}

async function extractText(document) {
  const filePath = resolveFilePath(document.fileUrl);
  const ext = path.extname(document.originalName || '').toLowerCase();

  if (document.mimeType === 'text/plain' || ext === '.txt') {
    return cleanExtractedText(await fs.readFile(filePath, 'utf8').catch(() => ''));
  }

  if (document.mimeType === DOCX_MIME || ext === '.docx') {
    try {
      const mammoth = await import('mammoth');
      const result = await mammoth.extractRawText({ path: filePath });
      return cleanExtractedText(result.value || '');
    } catch {
      return '';
    }
  }

  if (document.mimeType === 'application/pdf' || ext === '.pdf') {
    let text = '';
    try {
      const pdfModule = await import('pdf-parse');
      const pdfParse = pdfModule.default || pdfModule;
      const buffer = await fs.readFile(filePath);
      const parsed = await pdfParse(buffer);
      text = cleanExtractedText(parsed.text || '');
    } catch {
      text = '';
    }

    if (!text) {
      // Scanned PDFs need page rendering before OCR. Tesseract may fail on raw PDFs,
      // but this fallback is safe and never crashes the request.
      text = await runTesseract(filePath);
    }
    return text;
  }

  if (IMAGE_MIMES.includes(document.mimeType) || IMAGE_EXTENSIONS.includes(ext)) {
    return runTesseract(filePath);
  }

  if (document.mimeType === 'application/dicom' || ['.dcm', '.dicom'].includes(ext)) {
    throw new ApiError(422, 'This file needs advanced DICOM processing, please wait for a specialist imaging module.');
  }

  throw new ApiError(422, 'This file needs advanced processing, please wait or upload a clearer PDF/image/TXT/DOCX file.');
}

async function canAccess(user, document) {
  if (user.role === 'admin') return true;
  if (String(document.patient) === String(user._id)) return true;
  if (user.role === 'doctor') {
    const record = await MedicalRecord.findOne({ patient: document.patient, doctor: user._id }).select('_id').lean();
    return Boolean(record);
  }
  return false;
}

const router = express.Router();

router.get(
  '/',
  protect,
  authorize('patient', 'doctor', 'admin'),
  asyncHandler(async (req, res) => {
    const filter =
      req.user.role === 'patient' ? { patient: req.user._id } : req.query.patientId ? { patient: req.query.patientId } : {};

    const documents = await MedicalDocument.find(filter)
      .sort({ createdAt: -1 })
      .select('-extractedTextEncrypted -analysisEncrypted')
      .lean();

    res.json({
      documents: documents.map((document) => ({
        ...document,
        typeLabel: TYPE_LABELS[document.documentType] || document.documentType,
        ocrSupported: isExtractable(document)
      }))
    });
  })
);

router.post(
  '/upload',
  protect,
  authorize('patient', 'doctor'),
  uploadSingle,
  validate(
    z.object({
      body: z.object({
        documentType: z.enum(['prescription', 'mri', 'ct_scan', 'analysis', 'other']).default('other'),
        patientId: z.string().optional()
      })
    })
  ),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(422, 'No file received. Use the "document" field.');

    const patientId = req.user.role === 'patient' ? req.user._id : req.validated.body.patientId;
    if (!patientId) throw new ApiError(422, 'patientId is required for doctor uploads.');

    if (req.user.role === 'doctor') {
      const record = await MedicalRecord.findOne({ patient: patientId, doctor: req.user._id }).select('_id').lean();
      if (!record) throw new ApiError(403, 'This patient is not assigned to this doctor.');
    }

    const documentType = req.validated.body.documentType || 'other';
    const fileUrl = `/${env.uploadDir}/${req.file.filename}`;
    const document = await MedicalDocument.create({
      patient: patientId,
      uploadedBy: req.user._id,
      documentType,
      originalName: req.file.originalname,
      fileUrl,
      mimeType: req.file.mimetype,
      size: req.file.size
    });

    MedicalRecord.findOneAndUpdate(
      { patient: patientId },
      {
        $setOnInsert: { patient: patientId },
        $push: {
          attachments: {
            label: req.file.originalname,
            fileUrl,
            mimeType: req.file.mimetype,
            uploadedBy: req.user._id
          },
          timeline: {
            date: new Date(),
            type: 'document',
            title: `${TYPE_LABELS[documentType] || 'Document'} uploaded`,
            description: req.file.originalname
          }
        }
      },
      { upsert: true, new: true }
    ).catch(() => undefined);

    const ocrSupported = isExtractable(document);

    // Notify patient if it's a prescription from a doctor
    if (documentType === 'prescription' && req.user.role === 'doctor') {
      await createNotification({
        user: patientId,
        title: 'Nouvelle ordonnance disponible',
        body: `Dr. ${req.user.firstName} ${req.user.lastName} a ajouté une nouvelle ordonnance à votre dossier.`,
        channels: ['in_app', 'email'],
        data: { documentId: String(document._id), type: 'prescription' }
      }).catch(err => console.error('Notification error:', err));
    }

    res.status(201).json({
      document: { ...document.toJSON(), typeLabel: TYPE_LABELS[documentType] || documentType, ocrSupported },
      ocrSupported,
      message: ocrSupported
        ? 'Document uploaded. OCR/text extraction is ready.'
        : 'Document stored safely. This file needs advanced processing before AI analysis.'
    });
  })
);

router.post(
  '/:id/ocr',
  protect,
  authorize('patient', 'doctor'),
  asyncHandler(async (req, res) => {
    const document = await MedicalDocument.findById(req.params.id);
    if (!document || !(await canAccess(req.user, document))) throw new ApiError(404, 'Document not found.');
    if (!isExtractable(document)) throw new ApiError(422, 'This file needs advanced processing, please wait...');

    document.status = 'ocr_pending';
    document.error = null;
    await document.save();

    let extractedText = '';
    try {
      extractedText = cleanExtractedText(await extractText(document));
    } catch (error) {
      document.status = 'failed';
      document.error = error instanceof ApiError ? error.message : FRIENDLY_EXTRACTION_FAILURE;
      await document.save();
      throw error instanceof ApiError ? error : new ApiError(422, FRIENDLY_EXTRACTION_FAILURE);
    }

    if (!extractedText) {
      document.status = 'failed';
      document.error = 'Unable to read file, trying alternative method did not find readable text.';
      await document.save();
      throw new ApiError(422, 'Unable to read file, trying alternative method did not find readable text.');
    }

    document.extractedTextEncrypted = encryptText(extractedText);
    document.status = 'ocr_done';
    document.error = null;
    await document.save();

    res.json({
      document: { ...document.toJSON(), typeLabel: TYPE_LABELS[document.documentType] || document.documentType, ocrSupported: true },
      extractedText,
      hasText: true,
      message: 'OCR/text extraction completed. You can now analyze with AI.'
    });
  })
);

router.post(
  '/:id/analyze',
  protect,
  authorize('patient', 'doctor'),
  asyncHandler(async (req, res) => {
    const document = await MedicalDocument.findById(req.params.id);
    if (!document || !(await canAccess(req.user, document))) throw new ApiError(404, 'Document not found.');

    if (!['ocr_done', 'analysis_done'].includes(document.status)) {
      throw new ApiError(422, 'Run OCR/text extraction before AI analysis.');
    }

    const extractedText = document.extractedTextEncrypted ? cleanExtractedText(decryptText(document.extractedTextEncrypted)) : '';
    if (!extractedText) throw new ApiError(422, 'Run OCR/text extraction before AI analysis.');

    const question = (req.body.question || '').trim() || 'Explain this medical document in simple patient-friendly language.';
    const prompt = [
      `Document type: ${TYPE_LABELS[document.documentType] || document.documentType}`,
      'Explain this medical document in simple language for a patient.',
      'Rules:',
      '- No diagnosis.',
      '- No prescription changes.',
      '- Educational explanation only.',
      '- If danger is detected, start with "ALERTE".',
      '- Always recommend consulting a doctor.',
      `Patient question: ${question}`,
      `Extracted text:\n${extractedText.slice(0, 9000)}`
    ].join('\n\n');

    const result = await askCancerCareBot(prompt);
    const urgent = result.urgent || detectUrgency(result.answer) || result.answer.trimStart().toUpperCase().startsWith('ALERTE');

    document.analysisEncrypted = encryptText(result.answer);
    document.riskLevel = urgent ? 'urgent' : 'normal';
    document.status = 'analysis_done';
    document.error = null;
    await document.save();

    if (urgent) {
      const record = await MedicalRecord.findOne({ patient: document.patient }).select('doctor').lean();
      const doctorId = record?.doctor;
      if (doctorId) {
        const doctor = await User.findById(doctorId).select('email').lean();
        await createNotification({
          user: doctorId,
          title: 'Alerte IA — document urgent',
          body: 'Un document patient a été signalé comme urgent par l’IA. Veuillez le consulter dès que possible.',
          type: 'ai_alert',
          channel: 'in_app',
          data: { patientId: String(document.patient), documentId: String(document._id), riskLevel: 'urgent' }
        });
        // Optional email if SMTP configured (createNotification checks mailer availability)
        if (doctor?.email) {
          await createNotification({
            user: doctorId,
            title: 'CancerCare — Alerte IA urgente',
            body: 'Un document patient a été signalé comme urgent. Connectez-vous à CancerCare pour le consulter.',
            type: 'ai_alert',
            channel: 'email',
            data: { email: doctor.email, patientId: String(document.patient), documentId: String(document._id) }
          });
        }
      }
    }

    res.json({
      analysis: result.answer,
      urgent,
      hasExtractedText: true,
      document: { ...document.toJSON(), typeLabel: TYPE_LABELS[document.documentType] || document.documentType, ocrSupported: true }
    });
  })
);

router.post(
  '/:id/comments',
  protect,
  authorize('doctor'),
  validate(z.object({ body: z.object({ body: z.string().min(2) }) })),
  asyncHandler(async (req, res) => {
    const document = await MedicalDocument.findById(req.params.id);
    if (!document || !(await canAccess(req.user, document))) throw new ApiError(404, 'Document not found.');
    document.medicalComments.push({ author: req.user._id, body: req.validated.body.body });
    await document.save();
    res.json({ document: document.toJSON() });
  })
);

router.get(
  '/:id',
  protect,
  authorize('patient', 'doctor', 'admin'),
  asyncHandler(async (req, res) => {
    const document = await MedicalDocument.findById(req.params.id);
    if (!document || !(await canAccess(req.user, document))) throw new ApiError(404, 'Document not found.');
    res.json({
      document: { ...document.toJSON(), typeLabel: TYPE_LABELS[document.documentType] || document.documentType, ocrSupported: isExtractable(document) },
      extractedText: document.extractedTextEncrypted ? decryptText(document.extractedTextEncrypted) : '',
      analysis: document.analysisEncrypted ? decryptText(document.analysisEncrypted) : ''
    });
  })
);

router.get(
  '/:id/download-pdf',
  protect,
  authorize('patient', 'doctor', 'admin'),
  asyncHandler(async (req, res) => {
    const document = await MedicalDocument.findById(req.params.id)
      .populate('patient', 'firstName lastName patientProfile')
      .populate('uploadedBy', 'firstName lastName role doctorProfile');

    if (!document || !(await canAccess(req.user, document))) throw new ApiError(404, 'Document introuvable.');

    const filePath = resolveFilePath(document.fileUrl);
    const ext = path.extname(document.originalName || '').toLowerCase();

    // If it's already a PDF, just serve it with a nice name
    if (document.mimeType === 'application/pdf' || ext === '.pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="Document_${document.originalName || 'medical'}"`);
      return res.sendFile(filePath);
    }

    // For images, wrap them in a professional PDF
    if (IMAGE_MIMES.includes(document.mimeType) || IMAGE_EXTENSIONS.includes(ext)) {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const fileName = `Rapport_${document.originalName.replace(/\.[^/.]+$/, "")}.pdf`;
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      doc.pipe(res);

      // Header
      const doctor = document.uploadedBy?.role === 'doctor' ? document.uploadedBy : null;
      const hospital = doctor?.doctorProfile?.hospital || 'Centre Hospitalier CancerCare';
      
      doc.fillColor('#1e293b').fontSize(16).text(hospital.toUpperCase(), { align: 'center' });
      doc.fontSize(8).fillColor('#64748b').text('DOCUMENT MÉDICAL OFFICIEL — CancerCare', { align: 'center' });
      doc.moveDown(2);
      doc.moveTo(50, 90).lineTo(545, 90).strokeColor('#e2e8f0').lineWidth(1).stroke();
      doc.moveDown(1.5);

      // Info Grid
      doc.fillColor('#1e293b').fontSize(10).text('PATIENT', 50, 110, { underline: true });
      doc.fontSize(11).text(`${document.patient.firstName} ${document.patient.lastName}`, 50, 125, { bold: true });
      
      doc.fontSize(10).text('DATE DU DOCUMENT', 350, 110, { underline: true });
      doc.fontSize(11).text(new Date(document.createdAt).toLocaleDateString('fr-FR'), 350, 125);

      doc.moveDown(2);
      doc.fontSize(10).text('TYPE DE DOCUMENT', 50, 155, { underline: true });
      doc.fontSize(11).text(TYPE_LABELS[document.documentType] || document.documentType, 50, 170);

      if (doctor) {
        doc.fontSize(10).text('MÉDECIN RÉFÉRENT', 350, 155, { underline: true });
        doc.fontSize(11).text(`Dr. ${doctor.firstName} ${doctor.lastName}`, 350, 170);
      }

      doc.moveDown(3);
      doc.moveTo(50, 200).lineTo(545, 200).strokeColor('#e2e8f0').lineWidth(0.5).stroke();
      doc.moveDown(2);

      // Image
      try {
        doc.image(filePath, {
          fit: [495, 450],
          align: 'center',
          valign: 'center'
        });
      } catch (err) {
        doc.fontSize(12).fillColor('#ef4444').text('Erreur lors de l\'intégration de l\'image au PDF.', { align: 'center' });
      }

      // Footer
      doc.fontSize(8).fillColor('#94a3b8').text(
        'Ce document est un duplicata numérique généré par la plateforme CancerCare.',
        50, 780, { align: 'center' }
      );

      doc.end();
      return;
    }

    // Default: serve the file
    res.download(filePath, document.originalName);
  })
);

router.delete(
  '/:id',
  protect,
  authorize('patient', 'doctor', 'admin'),
  asyncHandler(async (req, res) => {
    const document = await MedicalDocument.findById(req.params.id);
    if (!document) throw new ApiError(404, 'Document introuvable.');

    if (!(await canAccess(req.user, document))) {
      throw new ApiError(403, 'Accès refusé pour la suppression de ce document.');
    }

    // Optional: remove file from disk
    const filePath = resolveFilePath(document.fileUrl);
    await fs.unlink(filePath).catch(() => undefined);

    await MedicalDocument.findByIdAndDelete(req.params.id);

    // Also remove from MedicalRecord attachments if needed
    await MedicalRecord.findOneAndUpdate(
      { patient: document.patient },
      { $pull: { attachments: { fileUrl: document.fileUrl } } }
    ).catch(() => undefined);

    res.json({ message: 'Document supprimé avec succès.' });
  })
);

export default router;

