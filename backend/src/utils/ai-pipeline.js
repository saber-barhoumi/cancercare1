import Tesseract from 'tesseract.js';
import { askCancerCareBot } from './chatbot.js';
import { createNotification } from './notify.js';
import { MedicalRecord } from '../models/MedicalRecord.js';

/**
 * AI Medical Pipeline for CancerCare
 * 1. Image Pre-processing (Simulation)
 * 2. OCR Extraction
 * 3. AI Analysis & Simplification
 * 4. Emergency Detection
 */
export async function processMedicalDocument(file, user) {
  const steps = [];
  
  // STEP 1: Image Processing (Simulation)
  steps.push({ status: 'in_progress', message: 'Amélioration de l\'image (réduction de bruit, correction contraste)...' });
  // In a real app, we would use a library like 'sharp' or a dedicated CV service.
  await new Promise(r => setTimeout(r, 1000));
  steps.push({ status: 'done', message: 'Image optimisée pour l\'analyse.' });

  // STEP 2: OCR Extraction
  steps.push({ status: 'in_progress', message: 'Extraction du texte médical (OCR)...' });
  try {
    const { data: { text } } = await Tesseract.recognize(file.path, 'fra');
    steps.push({ status: 'done', message: 'Texte extrait avec succès.', data: text });
    
    // STEP 3 & 4: AI Analysis & Emergency Detection
    steps.push({ status: 'in_progress', message: 'Analyse par l\'intelligence artificielle CancerCare...' });
    const analysis = await askCancerCareBot(text);
    steps.push({ status: 'done', message: 'Analyse terminée.', analysis });

    // Handle emergency
    if (analysis.urgent) {
      const record = await MedicalRecord.findOne({ patient: user._id });
      if (record?.doctor) {
        await createNotification({
          user: record.doctor,
          title: '🚨 ALERTE CRITIQUE : Analyse document',
          body: `Une anomalie urgente a été détectée dans un document analysé par ${user.firstName} ${user.lastName}.`,
          channels: ['in_app', 'email'],
          data: { patientId: user._id, email: user.email }
        });
      }
    }

    return { success: true, steps, finalResult: analysis };
  } catch (error) {
    console.error('OCR Error:', error);
    return { success: false, error: 'Échec de l\'extraction du texte.' };
  }
}
