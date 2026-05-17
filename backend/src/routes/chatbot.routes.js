import express from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { authorize, protect } from '../middlewares/auth.js';
import { ChatSession } from '../models/ChatSession.js';
import { MedicalRecord } from '../models/MedicalRecord.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { askCancerCareBot } from '../utils/chatbot.js';
import { processMedicalDocument } from '../utils/ai-pipeline.js';
import { createNotification } from '../utils/notify.js';

const upload = multer({ dest: env.uploadDir, limits: { fileSize: env.maxUploadMb * 1024 * 1024 } });
const router = express.Router();

router.get('/history', protect, authorize('patient'), asyncHandler(async (req, res) => {
  const sessions = await ChatSession.find({ patient: req.user._id }).sort({ updatedAt: -1 }).limit(20);
  res.json({ sessions });
}));

router.post('/ask', protect, authorize('patient'), upload.single('document'), asyncHandler(async (req, res) => {
  const { message } = req.body;
  const file = req.file;

  let pipelineResult = null;
  if (file) {
    pipelineResult = await processMedicalDocument(file, req.user);
  }

  const prompt = file 
    ? `Contenu extrait du document: ${pipelineResult?.steps?.[1]?.data || ''}\n\nQuestion du patient: ${message}`
    : message;

  const result = await askCancerCareBot(prompt);

  const session =
    (await ChatSession.findOne({ patient: req.user._id }).sort({ updatedAt: -1 })) ||
    (await ChatSession.create({ patient: req.user._id, messages: [] }));

  session.messages.push({ 
    role: 'user', 
    content: message || (file ? 'Analyse de document' : ''),
    documentUrl: file ? `/uploads/${file.filename}` : null
  });

  session.messages.push({ 
    role: 'assistant', 
    content: result.answer, 
    urgent: result.urgent,
    pipelineSteps: pipelineResult?.steps
  });

  await session.save();

  if (result.urgent) {
    const record = await MedicalRecord.findOne({ patient: req.user._id });
    if (record?.doctor) {
      await createNotification({
        user: record.doctor,
        title: '🚨 Alerte Chatbot : ' + (file ? 'Analyse Document' : 'Message Urgent'),
        body: `Le patient ${req.user.firstName} ${req.user.lastName} a reçu une alerte urgente de l'IA.`,
        channels: ['in_app', 'email'],
        data: { patientId: req.user.id }
      });
    }
  }

  res.json({ 
    answer: result.answer, 
    urgent: result.urgent, 
    pipelineSteps: pipelineResult?.steps,
    session 
  });
}));

export default router;

